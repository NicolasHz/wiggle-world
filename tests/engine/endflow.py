"""endflow.py WxH game : play one story game through, screenshot the finale and the map after the automatic return."""
import asyncio, sys, time
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from play import solve_item, URL
from playwright.async_api import async_playwright
async def main():
    w,h=(int(x) for x in sys.argv[1].split('x')); name=sys.argv[2]; tag=sys.argv[3] if len(sys.argv)>3 else 'flow'
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        pg=await b.new_page(viewport={'width':w,'height':h}, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.locator(f'.island[aria-label="{name}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
        await pg.wait_for_timeout(330); await pg.screenshot(path=f'/tmp/{tag}-wipe.png')
        await pg.wait_for_timeout(700)
        t_last=None
        for rnd in range(3):
            await pg.wait_for_timeout(400)
            for _ in range(30):
                if await pg.locator('.dgame.done').count(): break
                items=await pg.query_selector_all('.dtray .ditem:not(.empty)')
                if not items: break
                await solve_item(pg, items[0]); t_last=time.time()
            if rnd<2: await pg.wait_for_timeout(2600)
        await pg.wait_for_timeout(900); await pg.screenshot(path=f'/tmp/{tag}-finale.png')
        print('finale balloons:', await pg.locator('.finale .fb').count())
        while await pg.locator('.screen.game').count() and time.time()-t_last<8: await pg.wait_for_timeout(50)
        print(f'last drop -> map: {time.time()-t_last:.2f}s (includes ~0.42s test wait after the drop)')
        await pg.wait_for_timeout(1700); await pg.screenshot(path=f'/tmp/{tag}-back.png')
        print('nextup:', await pg.locator('.island.nextup').evaluate_all('e=>e.map(x=>x.dataset.id)'), 'landed:', await pg.locator('.island.landed').evaluate_all('e=>e.map(x=>x.dataset.id)'))
        print('mastery', await pg.evaluate("()=>JSON.stringify(WW.Mastery.all())"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
