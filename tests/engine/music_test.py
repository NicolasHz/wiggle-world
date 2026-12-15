"""music_test.py: the background theme, calm mode and the rest cue. It starts on the first touch, is quieter inside a game, silent in Music Bars and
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
        # calm mode: no music, no confetti, remembered
        await pg.evaluate('()=>WW.Calm.set(true)'); a1=await lv()
        calm=await pg.evaluate("()=>[document.documentElement.classList.contains('calm'), localStorage.getItem('ww-calm')]")
        check('Calm mode: music silent, page marked calm, remembered', a1 == 0 and calm == [True, '1'], f'{a1} {calm}')
        await pg.evaluate('()=>WW.Calm.set(false)'); check('Calm mode off: music back', abs(await lv()-0.2)<1e-6)
        # rest cue: after REST_AFTER finished runs the map goes to dusk, the music stops and no island is pointed out
        n=await pg.evaluate('()=>WW.REST_AFTER')
        await pg.evaluate("(n)=>sessionStorage.setItem('ww-runs', JSON.stringify({n:n-1, at:Date.now()}))", n)
        await pg.reload(); await pg.wait_for_timeout(700); await touch(); await pg.wait_for_timeout(300)
        check('one run short of the rest cue: normal map', await pg.locator('.home.rest').count() == 0 and abs(await lv()-0.2)<1e-6)
        await pg.evaluate("(n)=>sessionStorage.setItem('ww-runs', JSON.stringify({n:n, at:Date.now()}))", n)
        await pg.reload(); await pg.wait_for_timeout(700); await touch(); await pg.wait_for_timeout(300)
        r=await pg.evaluate("()=>({rest:document.querySelectorAll('.home.rest').length, moon:document.querySelectorAll('.restmoon').length, islands:document.querySelectorAll('.island').length})")
        check('rest cue: dusk map with the moon, islands still there, music silent', r['rest'] == 1 and r['moon'] == 1 and r['islands'] >= 20 and await lv() == 0, str(r))
        await pg.locator('.island').first.evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1200)
        check('rest cue locks nothing: an island still opens', await pg.locator('.screen.game').count() == 1)
        await pg.evaluate("()=>sessionStorage.setItem('ww-runs', JSON.stringify({n:9, at:Date.now()-21*60e3}))")
        await pg.goto(URL); await pg.wait_for_timeout(700)
        check('after 20 minutes without play the rest cue clears', await pg.locator('.home.rest').count() == 0)
        await pg.evaluate("()=>{sessionStorage.setItem('ww-runs', JSON.stringify({n:9, at:Date.now()})); WW.Rest.set(false)}"); await pg.reload(); await pg.wait_for_timeout(700)
        check('rest cue switched off in the gear: normal map', await pg.locator('.home.rest').count() == 0)
        # a tablet left alone: the music fades and the screen may dim; a touch brings the music back
        await pg.evaluate("()=>{sessionStorage.removeItem('ww-runs'); WW.Rest.set(true)}"); await pg.reload(); await pg.wait_for_timeout(700)
        await pg.evaluate("()=>{WW.Idle.ms=600}"); await touch(); await pg.wait_for_timeout(200); l0=await lv()
        await pg.wait_for_timeout(900); l1=await lv(); await touch(); await pg.wait_for_timeout(200); l2=await lv()
        check('left alone: the music goes silent, a touch brings it back', abs(l0-0.2)<1e-6 and l1 == 0 and abs(l2-0.2)<1e-6, f'{l0} {l1} {l2}')
        print(errs or 'no page errors'); bad=res.count(False); print(f'{res.count(True)} passed, {bad} failed')
        await b.close(); sys.exit(1 if bad or errs else 0)
asyncio.run(main())
