"""audit.py [vp...] [--max] : open every game at 5 viewports, check layout rules, save screenshots + contact sheets.
--max sets every saved level to its highest first (hardest layouts)."""
import asyncio, json, sys
from playwright.async_api import async_playwright
from PIL import Image
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
VPS={'ipadL':(1180,820),'ipadP':(820,1180),'mini':(1133,744),'phoneP':(390,844),'phoneL':(844,390)}
args=[a for a in sys.argv[1:] if not a.startswith('--')]; MAX='--max' in sys.argv
only=args or list(VPS); OUT='/tmp/ww-shots'
CHECK=r'''() => {
  const W=innerWidth, H=innerHeight, vmin=Math.min(W,H), out=[], phone=vmin<500;
  const vis=(e)=>{const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.opacity!=='0';};
  const name=(e)=>((e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className)||e.tagName).toString().split(' ').slice(0,2).join('.');
  const drags=[...document.querySelectorAll('.stage .ditem:not(.empty), .stage .garment')].filter(vis);
  const targets=[...document.querySelectorAll('.stage [data-target]')].filter(vis);
  const buttons=[...document.querySelectorAll('.stage button')].filter(vis);
  for(const e of drags){const r=e.getBoundingClientRect();
    if(r.bottom>H-48+1) out.push(`BOTTOM48 ${name(e)} bottom=${r.bottom|0}`);
    if(Math.min(r.width,r.height)<96-1 && e.classList.contains('ditem') && !e.closest('.puzzleg')) out.push(`SMALL-DRAG ${name(e)} ${r.width|0}x${r.height|0}`);
    if(r.left<-1||r.right>W+1||r.top<-1) out.push(`OFFSCREEN ${name(e)}`);}
  for(const e of targets){const r=e.getBoundingClientRect();
    if(Math.max(r.width,r.height)<0.26*vmin-1) out.push(`SMALL-TARGET ${name(e)} ${r.width|0}x${r.height|0} (<26vmin=${0.26*vmin|0})`);
    if(r.right>W+2||r.left<-2||r.bottom>H+2||r.top<-2) out.push(`TARGET-OFF ${name(e)} [${r.left|0},${r.top|0},${r.right|0},${r.bottom|0}]`);}
  for(const e of buttons){const r=e.getBoundingClientRect(); const fl=phone?64:88;
    if(Math.min(r.width,r.height)<fl-1 && !e.closest('.lay-host')) out.push(`SMALL-BTN ${name(e)} ${r.width|0}x${r.height|0}`);
    if(r.bottom>H-48+1 && !e.classList.contains('floater')) out.push(`BTN-BOTTOM48 ${name(e)} bottom=${r.bottom|0}`);
    if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1) out.push(`BTN-OFF ${name(e)}`);}
  for(const e of [...drags,...targets,...buttons]){const r=e.getBoundingClientRect(); if(r.left<112&&r.top<112) out.push(`CORNER ${name(e)} [${r.left|0},${r.top|0}]`);}
  // text a child could see (3+ letters)
  const tw=document.createTreeWalker(document.querySelector('.screen.game')||document.body, NodeFilter.SHOW_TEXT);
  let n; while((n=tw.nextNode())){const t=n.textContent.trim(); if(/[A-Za-z]{3,}/.test(t)&&n.parentElement&&vis(n.parentElement)&&!n.parentElement.closest('.panel')) out.push(`TEXT "${t.slice(0,20)}"`);}
  if(document.querySelector('.topbar,.gtitle,.levels,.endcard,.homebar')) out.push('OLD-CHROME');
  const sw=document.querySelector('.stage-wrap'); if(sw){const r=sw.getBoundingClientRect(); if(Math.abs(r.width-W)>2||Math.abs(r.height-H)>2) out.push(`STAGE-NOT-FULL ${r.width|0}x${r.height|0}`);}
  const b=document.querySelector('.backbtn'); if(b){const r=b.getBoundingClientRect(); if(r.width<88||r.height<88) out.push('BACK-HIT<88');}
  return [...new Set(out)];
}'''
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        report={}
        for vp in only:
            w,h=VPS[vp]
            ctx=await br.new_context(viewport={'width':w,'height':h}, has_touch=True, device_scale_factor=1)
            if MAX: await ctx.add_init_script("try{const ids=['shapehunt','bears','train','house','feedn','eats','tidy','sorter','puzzle','sort','find','shadow','_example'];const m={};ids.forEach(i=>m[i]={lv:9,best:9,streak:0,at:Date.now()});localStorage.setItem('ww-mastery',JSON.stringify(m));sessionStorage.setItem('ww-nudged','1')}catch(e){}")
            else: await ctx.add_init_script("try{sessionStorage.setItem('ww-nudged','1')}catch(e){}")
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(900)
            tag=vp+('-max' if MAX else '')
            await pg.screenshot(path=f'{OUT}/{tag}-00-map.png')
            home=await pg.evaluate(CHECK)
            if home: report.setdefault(vp,{})['map']=home
            ids=await pg.evaluate("()=>WW.games().map(g=>[g.id,g.name])")
            shots=[f'{OUT}/{tag}-00-map.png']
            for i,(gid,gname) in enumerate(ids):
                await pg.locator(f'.island[data-id="{gid}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1250)
                f=f'{OUT}/{tag}-{i+1:02d}-{gid}.png'; await pg.screenshot(path=f); shots.append(f)
                issues=await pg.evaluate(CHECK)
                if issues: report.setdefault(vp,{})[gid]=issues
                await pg.locator('.backbtn').click(); await pg.wait_for_timeout(650)
                if await pg.locator('.screen.game').count(): report.setdefault(vp,{}).setdefault(gid,[]).append('NO-RETURN'); await pg.goto(URL); await pg.wait_for_timeout(800)
            if errs: report.setdefault(vp,{})['errors']=errs
            cols=6; tw=300; th=int(tw*h/w)
            S=Image.new('RGB',(cols*tw,((len(shots)+cols-1)//cols)*th),'white')
            for k,f in enumerate(shots): S.paste(Image.open(f).resize((tw,th)),((k%cols)*tw,(k//cols)*th))
            S.save(f'{OUT}/sheet-{tag}.png'); await ctx.close()
        print(json.dumps(report,indent=1) if report else 'ALL CLEAN')
        await br.close()
asyncio.run(main())
