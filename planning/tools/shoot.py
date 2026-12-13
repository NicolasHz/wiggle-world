import json, sys
from playwright.sync_api import sync_playwright
URL='file://docs/index.html'
OUT='planning/pictures/ux-review/'
VPS={'ipadL':(1180,820),'ipadP':(820,1180),'phoneP':(390,844),'phoneL':(844,390)}
GAMES=['Shape Hunt','Bear Family','Color Train','Build a House','Feed My Friend','Tidy Up','Who Eats What','Dress Up','Puzzles','Shapes','Animal Sounds','Finger Paint','Balloon Pop','Shape Sorter','Color Sort','Let\'s Count','Music Bars','Bath Time','Big and Small','Peekaboo','Hungry Monster','Colors','Stop and Go','Birthday Cake']
MEAS="""()=>{const q=(s)=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]});
const o={};for(const s of ['.backbtn','.gtitle','.levels','.ditem','.dtray','.dscene','.island','.islico','.homebar','.gear','.stage button','.stage [onpointerdown]','.tile','.bigbtn','.endbox','.topbar','.stage-wrap','.map']){const v=q(s);if(v.length)o[s]=v.slice(0,8).concat(v.length>8?['n='+v.length]:[])}
o.emoji=[...document.querySelectorAll('.stage *')].filter(e=>e.children.length==0&&/\\p{Extended_Pictographic}/u.test(e.textContent||'')).length;
o.svg=document.querySelectorAll('.stage svg').length;
o.text=[...document.querySelectorAll('.screen *')].filter(e=>e.children.length==0&&/[A-Za-z]{3,}/.test(e.textContent||'')&&!e.closest('svg')).map(e=>e.textContent.trim()).slice(0,6);
return o}"""
res={}
which=sys.argv[1:] or list(VPS)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vn in which:
        w,h=VPS[vn]
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True,device_scale_factor=1)
        pg=ctx.new_page(); pg.goto(URL); pg.wait_for_selector('.island'); pg.wait_for_timeout(800)
        pg.screenshot(path=f'{OUT}{vn}-home.png'); res[f'{vn}-home']=pg.evaluate(MEAS)
        res[f'{vn}-home']['scroll']=pg.evaluate("()=>{const m=document.querySelector('.map');return [m.scrollWidth,m.clientWidth,m.scrollHeight,m.clientHeight,document.querySelectorAll('.island').length]}")
        pg.evaluate("()=>{const m=document.querySelector('.map');m.scrollLeft=m.scrollWidth}"); pg.wait_for_timeout(300)
        pg.screenshot(path=f'{OUT}{vn}-home-end.png')
        games=GAMES if vn=='ipadL' else GAMES[:13]
        for g in games:
            try:
                pg.locator(f'.island[aria-label="{g}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
                pg.wait_for_selector('.backbtn',timeout=3000); pg.wait_for_timeout(1500)
                k=f"{vn}-{g.lower().replace(' ','-').replace(chr(39),'')}"
                pg.screenshot(path=f'{OUT}{k}.png'); res[k]=pg.evaluate(MEAS)
                pg.locator('.backbtn').evaluate("e=>e.click()"); pg.wait_for_selector('.island'); pg.wait_for_timeout(300)
            except Exception as e:
                res[f'{vn}-{g}']='ERR '+str(e)[:200]
                pg.goto(URL); pg.wait_for_selector('.island')
        ctx.close()
    b.close()
json.dump(res,open(f'planning/tools/meas-{"-".join(which)}.json','w'))
for k,v in res.items(): print(k, json.dumps(v)[:1500])
