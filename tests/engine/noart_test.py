"""noart_test.py: the built page with the art.js <script> removed: map, games and the example must still work (grey placeholders)."""
import asyncio, re, sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from play import solve_item
from playwright.async_api import async_playwright
src = open(__import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html').read()
i = src.index('<script>/* art.js */'); j = src.index('</script>', i) + len('</script>')
open('/tmp/ww-noart.html', 'w').write(src[:i] + src[j:])
URL = 'file:///tmp/ww-noart.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking', '--no-first-run'])
        pg = await b.new_page(viewport={'width': 1180, 'height': 820}, has_touch=True); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        print('ART defined:', await pg.evaluate('() => typeof window.ART'), '| islands:', await pg.locator('.island').count())
        await pg.screenshot(path='/tmp/ww-shots/noart-map.png')
        for gid in ['train', 'animals', 'bears']:
            await pg.locator(f'.island[data-id="{gid}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1200)
            print(gid, 'opened:', await pg.locator('.screen.game').count() == 1)
            await pg.locator('.backbtn').click(); await pg.wait_for_timeout(700)
        await pg.goto('about:blank'); await pg.goto(URL + '#play=_example'); await pg.wait_for_timeout(1300)
        print('example placeholders:', await pg.locator('.art-missing').count())
        await pg.screenshot(path='/tmp/ww-shots/noart-example.png')
        for rnd in range(3):
            await pg.wait_for_timeout(500)
            for _ in range(20):
                if await pg.locator('.dgame.done').count(): break
                its = await pg.query_selector_all('.dtray .ditem:not(.empty)')
                if not its: break
                await solve_item(pg, its[0])
            await pg.wait_for_timeout(2700 if rnd < 2 else 3200)
        print('example run back on the map without art:', not await pg.locator('.screen.game').count())
        print(errs or 'no page errors'); await b.close()
asyncio.run(main())
