"""Smoke test: open every island, poke it, go back. Reports page errors. Usage: python3 smoke.py [WxH]"""
import asyncio, sys
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
async def main():
    w,h=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '1180x820').split('x'))
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('chrome').chrome(), args=__import__('chrome').ARGS)
        pg=await b.new_page(viewport={'width':w,'height':h}, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append('console.'+m.type+': '+m.text) if m.type in ('error',) and 'ERR_NAME_NOT_RESOLVED' not in m.text else None)   # the web font is blocked on purpose (chrome.ARGS)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        names=await pg.locator('.island').evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))')
        print(len(names),'islands:',', '.join(names))
        for nm in names:
            isl=pg.locator(f'.island[aria-label="{nm}"]')
            if not await isl.count(): errs.append(f'{nm}: island missing (map not shown?)'); await pg.goto(URL); await pg.wait_for_timeout(800)
            await isl.evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1300)
            if not await pg.locator('.screen.game').count(): errs.append(f'{nm}: game screen did not open'); continue
            for sel in ['.opt','.acard','.citem','.bar','.spot','.floater','.part','.cakewrap','.toolbtn.can','.sky-orb','.ditem','.piece','.garment']:
                c=await pg.locator(sel).count()
                if c:
                    try:
                        await pg.locator(sel).first.dispatch_event('pointerdown',{'pointerId':1,'clientX':10,'clientY':10,'isPrimary':True})
                        await pg.wait_for_timeout(60)
                        if await pg.locator(sel).count(): await pg.locator(sel).first.dispatch_event('pointerup',{'pointerId':1,'clientX':10,'clientY':10,'isPrimary':True})
                    except Exception as e: errs.append(f'{nm}:{sel}:{e}')
                    await pg.wait_for_timeout(200); break
            await pg.wait_for_timeout(700)
            await pg.locator('.backbtn').click(); await pg.wait_for_timeout(900)
            if await pg.locator('.screen.game').count(): errs.append(f'{nm}: did not return to map')
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
