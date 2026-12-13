"""snap.py WxH out.png [island label] [wait ms] : screenshot the map or a game."""
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    w,h=(int(x) for x in sys.argv[1].split('x')); out=sys.argv[2]
    label=sys.argv[3] if len(sys.argv)>3 and sys.argv[3] else None; wait=int(sys.argv[4]) if len(sys.argv)>4 else 1400
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        pg=await b.new_page(viewport={'width':w,'height':h}, has_touch=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'); await pg.wait_for_timeout(900)
        if label:
            await pg.locator(f'.island[aria-label="{label}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
        await pg.wait_for_timeout(wait)
        await pg.screenshot(path=out); print(errs or 'ok')
        await b.close()
asyncio.run(main())
