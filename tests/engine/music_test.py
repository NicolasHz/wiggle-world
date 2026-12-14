"""music_test.py: the background theme. It starts on the first touch, is quieter inside a game, silent in Music Bars and
Animal Sounds, follows the Sound switch, and the Music switch is remembered. (Levels only: a test cannot hear it.)"""
import asyncio, sys
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('chrome').chrome(), args=__import__('chrome').ARGS)
        pg=await b.new_page(viewport={'width':1180,'height':820}, has_touch=True); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        res=[]
        def check(n, c, info=''): res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n, info)
        lv=lambda: pg.evaluate('()=>WW.Theme.level()')
        touch=lambda: pg.evaluate("()=>{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}")   # a first touch that opens nothing
        async def go(h):   # the #play route opens a game from the map only: leave with the back button first
            if await pg.locator('.screen.game').count(): await pg.wait_for_timeout(700); await pg.locator('.backbtn').click(); await pg.wait_for_timeout(900)
            await pg.evaluate("()=>{location.hash='#map'}")
            if h != '#map': await pg.evaluate(f"()=>{{location.hash='{h}'}}"); await pg.wait_for_timeout(1000)
        await pg.goto(URL); await pg.wait_for_timeout(700)
        check('the build carries the theme', await pg.evaluate('()=>typeof MUSIC==="string" && MUSIC.length>1000'))
        await touch(); await pg.wait_for_timeout(1200)
        st=await pg.evaluate('()=>({on:WW.Theme.on, level:WW.Theme.level()})')
        check('on the map after the first touch: on, map level', st['on'] and abs(st['level']-0.2)<1e-6, str(st))
        await go('#play=shapebox'); a=await lv(); check('inside a game: quieter', 0 < a < 0.2, str(a))
        await go('#play=musicbars'); a=await lv(); check('Music Bars: silent', a == 0, str(a))
        await go('#play=animals'); a=await lv(); check('Animal Sounds: silent', a == 0, str(a))
        await go('#map'); a=await lv(); check('back on the map: map level', abs(a-0.2)<1e-6, str(a))
        await pg.evaluate('()=>WW.Theme.set(false)'); a=await lv()
        saved=await pg.evaluate("()=>localStorage.getItem('ww-music')")
        check('Music off: level 0 and remembered', a == 0 and saved == '0', f'{a} {saved}')
        await pg.reload(); await pg.wait_for_timeout(700); await touch(); await pg.wait_for_timeout(500)
        check('still off after a reload', not await pg.evaluate('()=>WW.Theme.on') and await lv() == 0)
        await pg.evaluate('()=>WW.Theme.set(true)'); check('on again', abs(await lv()-0.2)<1e-6)
        print(errs or 'no page errors'); bad=res.count(False); print(f'{res.count(True)} passed, {bad} failed')
        await b.close(); sys.exit(1 if bad or errs else 0)
asyncio.run(main())
