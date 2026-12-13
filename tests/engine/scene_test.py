import asyncio
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        pg=await b.new_page(viewport={'width':1180,'height':820}, has_touch=True); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(600)
        r=await pg.evaluate("""()=>{
          WW.registerGame({id:'_probe', name:'probe', hidden:true, scene:'meadow', comp:()=>WW.html`<div class="stage"></div>`});
          WW.registerGame({id:'_probe2', name:'probe2', hidden:true, scene:{kind:'meadow', night:true}, comp:()=>WW.html`<div class="stage"></div>`});
          WW.registerGame({id:'_probe3', name:'probe3', hidden:true, scene:'room', comp:()=>WW.html`<div class="stage"></div>`});
          const hat=WW.art('hat'), cap=WW.art('cap'), miss=WW.art('no-such-thing');
          return {hat: hat.props.class, cap: cap.props.class, missing: miss.props.class, critter: WW.critter('monkey',{mood:'happy'}).props.class,
                  vehicle: !!WW.vehicle('car'), shelf: !!WW.shelf(['circle','square'])};}""")
        print(r)
        for gid in ['_probe','_probe2','_probe3','animals']:
            await pg.goto('about:blank'); await pg.goto(URL); await pg.wait_for_timeout(400)
            if not gid.startswith('_'):
                await pg.locator('.island[data-id="animals"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
            else:
                await pg.evaluate("""(id)=>{WW.registerGame({id:'_probe', name:'probe', hidden:true, scene:'meadow', comp:()=>WW.html`<div class="stage"></div>`});
                  WW.registerGame({id:'_probe2', name:'probe2', hidden:true, scene:{kind:'meadow', night:true}, comp:()=>WW.html`<div class="stage"></div>`});
                  WW.registerGame({id:'_probe3', name:'probe3', hidden:true, scene:'room', comp:()=>WW.html`<div class="stage"></div>`}); location.hash='#play='+id;}""", gid)
            await pg.wait_for_timeout(1200)
            cls=await pg.evaluate("()=>{const s=document.querySelector('.scenebg svg'); return s? (s.getAttribute('class')||'(old app scene)') : 'none'}")
            await pg.screenshot(path=f'/tmp/scene-{gid}.png'); print(gid, '->', cls)
        print(errs or 'no page errors'); await b.close()
asyncio.run(main())
