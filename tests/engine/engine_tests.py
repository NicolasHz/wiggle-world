"""engine_tests.py : assertions for the drag engine, back-button guards, gear gate, mastery persistence."""
import asyncio, sys, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from play import solve_item, URL
from playwright.async_api import async_playwright
OK=[]; BAD=[]
def check(name, cond, info=''):
    (OK if cond else BAD).append(f'{name} {info}'); print(('PASS ' if cond else 'FAIL ')+name, info)
async def open_game(pg, name, wait=1100):
    await pg.locator(f'.island[aria-label="{name}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(wait)
async def ctr(h):
    b=await h.bounding_box(); return (b['x']+b['width']/2, b['y']+b['height']/2)
async def back_home(pg):
    for _ in range(10):
        if not await pg.locator('.screen.game').count(): return
        await pg.locator('.backbtn').click(); await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('chrome').chrome(), args=__import__('chrome').ARGS)
        ctx=await b.new_context(viewport={'width':1180,'height':820}, has_touch=True)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.evaluate("()=>{WW.tracing=true}")
        # ---- 1. pointercancel mid-drag: back to its spot, no wrong, no drop
        await open_game(pg, 'Color Train', 2500)
        items=await pg.query_selector_all('.dtray .ditem:not(.empty)'); a=items[0]; c=await ctr(a)
        await pg.mouse.move(*c); await pg.mouse.down(); await pg.mouse.move(c[0]+40, c[1]-200, steps=5)
        check('pickup adds .dragging', await a.evaluate("e=>e.classList.contains('dragging')"))
        lift=await a.evaluate("e=>getComputedStyle(e.querySelector('.lift')).transform")
        check('pickup lifts and scales the art', lift not in ('none',''), lift)
        # ---- 2. one drag at a time: a second pointer on another item is ignored
        bitem=items[1]
        await bitem.evaluate("e=>e.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,bubbles:true,cancelable:true,clientX:5,clientY:5,isPrimary:false,pointerType:'touch'}))")
        check('second item ignored while dragging', not await bitem.evaluate("e=>e.classList.contains('dragging')"))
        # ---- 3. back button ignored during a drag
        await pg.locator('.backbtn').dispatch_event('click')
        await pg.wait_for_timeout(400)
        check('back ignored during drag', await pg.locator('.screen.game').count()==1)
        await a.evaluate("e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true}))")
        await pg.mouse.up(); await pg.wait_for_timeout(350)
        tr=await pg.evaluate("()=>WW.trace.splice(0)")
        tf=await a.evaluate("e=>e.style.transform")
        check('pointercancel: no drop, no wrong', 'cancel' in tr and not any(t.startswith('wrong') or t in ('right','back','stay') for t in tr), str(tr))
        check('pointercancel: item back home', tf in ('', 'none'), repr(tf))
        # ---- 4. sticky drop on empty scene, kept clear of edges
        items=await pg.query_selector_all('.dtray .ditem:not(.empty)'); a=items[0]; c=await ctr(a)
        await pg.mouse.move(*c); await pg.mouse.down(); await pg.mouse.move(1000, 520, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(400)
        bb=await a.bounding_box(); tr=await pg.evaluate("()=>WW.trace.splice(0)")
        check('sticky: stays where dropped', 'stay' in tr and abs(bb['x']+bb['width']/2-1000)<40 and abs(bb['y']+bb['height']/2-520)<60, f"{tr} centre=({bb['x']+bb['width']/2:.0f},{bb['y']+bb['height']/2:.0f})")
        c=await ctr(a); await pg.mouse.move(*c); await pg.mouse.down(); await pg.mouse.move(1170, 815, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(400)
        bb=await a.bounding_box()
        check('sticky: nudged out of the bottom 48 px and the side margin', bb['y']+bb['height']<=820-48+1 and bb['x']+bb['width']<=1180-24+1, f"bottom={bb['y']+bb['height']:.0f} right={bb['x']+bb['width']:.0f}")
        c=await ctr(a); await pg.mouse.move(*c); await pg.mouse.down(); await pg.mouse.move(30, 30, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(400)
        bb=await a.bounding_box()
        check('sticky: kept out of the back-button corner', bb['x']>=112-1 or bb['y']>=112-1, f"left={bb['x']:.0f} top={bb['y']:.0f}")
        # the sticky item can be picked up again and placed
        r=await solve_item(pg, a)
        check('sticky item can still be placed', r=='placed', r)
        # ---- 5. wrong-try ladder on one item
        await pg.evaluate("()=>WW.trace.splice(0)")
        items=await pg.query_selector_all('.dtray .ditem:not(.empty)'); a=items[0]
        async def wrong_drop():
            c=await ctr(a); await pg.mouse.move(*c); await pg.mouse.down()
            wrong=None
            for t in await pg.query_selector_all('[data-target]'):
                tc=await ctr(t); await pg.mouse.move(*tc, steps=4); await pg.wait_for_timeout(30)
                if not await t.evaluate("e=>e.classList.contains('near')"): wrong=t; break
            await pg.mouse.up(); await pg.wait_for_timeout(700)
            return wrong
        w1=await wrong_drop()
        if w1 is None: check('ladder setup (needs a wrong target)', False)
        else:
            tr=await pg.evaluate("()=>WW.trace.splice(0)")
            check('ladder 1: springs back, counted wrong', 'wrong1' in tr and 'back' in tr, str(tr))
            await wrong_drop(); await pg.wait_for_timeout(300)
            check('ladder 2: demo hand shows the move', await pg.locator('.hinthand').count()>0)
            await pg.wait_for_timeout(1500)
            await wrong_drop()
            faded=await pg.evaluate("()=>document.querySelectorAll('[data-target][data-faded]').length")
            check('ladder 3: wrong targets fade', faded>=1, f'faded={faded}')
            op=await pg.evaluate("()=>getComputedStyle(document.querySelector('[data-faded]')).opacity")
            check('ladder 3: faded to 40%', abs(float(op)-0.4)<0.01, op)
            await solve_item(pg, a)
            check('ladder: fade cleared once placed', await pg.evaluate("()=>document.querySelectorAll('[data-faded]').length")==0)
        # ---- 6. tap: hop, no placement; two taps bring the hand
        await pg.wait_for_timeout(2000)
        items=await pg.query_selector_all('.dtray .ditem:not(.empty)')
        if items:
            a=items[0]; c=await ctr(a)
            await pg.mouse.click(*c); await pg.wait_for_timeout(250); await pg.mouse.click(*c); await pg.wait_for_timeout(500)
            check('two taps: demo hand', await pg.locator('.hinthand').count()>0)
            check('tap does not place', await a.evaluate('e=>e.isConnected'))
        await back_home(pg)
        # ---- 7. back button ignored for 600 ms after entry
        await pg.locator('.island[aria-label="Peekaboo"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
        await pg.wait_for_timeout(200+150)   # hop 200 ms, then 150 ms into the game
        await pg.locator('.backbtn').dispatch_event('click'); await pg.wait_for_timeout(300)
        check('back ignored in the first 600 ms', await pg.locator('.screen.game').count()==1)
        await pg.wait_for_timeout(400); await pg.locator('.backbtn').click(); await pg.wait_for_timeout(600)
        check('back works after 600 ms (one tap)', await pg.locator('.screen.game').count()==0)
        # back button hit area
        await open_game(pg, 'Peekaboo')
        bb=await pg.locator('.backbtn').bounding_box(); vb=await pg.locator('.backbtn .bv').bounding_box()
        check('back hit area >= 88x88', bb['width']>=88 and bb['height']>=88, f"{bb['width']:.0f}x{bb['height']:.0f}, visual {vb['width']:.0f}")
        await back_home(pg)
        # ---- 8. gear: 2.5 s hold does not open, 3.2 s does, moving cancels, short tap silent
        g=await ctr(pg.locator('.gear'))
        await pg.mouse.move(*g); await pg.mouse.down(); await pg.wait_for_timeout(300)
        check('gear: no feedback in the first 600 ms', not await pg.locator('.gear.holding').count())
        await pg.wait_for_timeout(2200); await pg.mouse.up(); await pg.wait_for_timeout(200)
        check('gear: 2.5 s hold does not open', not await pg.locator('.panel').count())
        await pg.mouse.down(); await pg.wait_for_timeout(1000); await pg.mouse.move(g[0]+20, g[1]+5, steps=3); await pg.wait_for_timeout(2600); await pg.mouse.up()
        check('gear: moving 20 px cancels', not await pg.locator('.panel').count())
        await pg.mouse.move(*g); await pg.mouse.down(); await pg.wait_for_timeout(3200); await pg.mouse.up(); await pg.wait_for_timeout(300)
        check('gear: 3.2 s hold opens', await pg.locator('.panel').count()==1)
        gb=await pg.locator('.gear').bounding_box(); check('gear hit area 64', gb['width']>=64, f"{gb['width']}")
        await pg.locator('.prow.done').click(); await pg.wait_for_timeout(200)
        # ---- 9. mastery persists across reload; reset in the panel
        async def clean_run():
            await open_game(pg, 'Color Train', 900)
            n=await pg.locator('[data-target]').count()
            for rnd in range(3):
                await pg.wait_for_timeout(500)
                for _ in range(30):
                    if await pg.locator('.dgame.done').count(): break
                    its=await pg.query_selector_all('.dtray .ditem:not(.empty)')
                    if not its: break
                    await solve_item(pg, its[0])
                await pg.wait_for_timeout(2700 if rnd<2 else 3500)
            return n
        n0=await clean_run()
        m=(await pg.evaluate("()=>WW.Mastery.all()")).get('colortrain',{})
        check('one clean run: level stays, clean streak 1', m.get('lv')==0 and m.get('streak')==1, json.dumps(m))
        await clean_run()
        m=(await pg.evaluate("()=>WW.Mastery.all()")).get('colortrain',{})
        check('two clean runs in a row move the level up (UP_AFTER = 2)', m.get('lv')==1 and m.get('streak')==0, json.dumps(m))
        await pg.reload(); await pg.wait_for_timeout(900)
        await open_game(pg, 'Color Train', 900)
        n1=await pg.locator('[data-target]').count()
        check('saved level survives reload (more cars)', n1>n0, f'cars {n0} -> {n1}')
        await back_home(pg); await pg.wait_for_timeout(300)
        g=await ctr(pg.locator('.gear')); await pg.mouse.move(*g); await pg.mouse.down(); await pg.wait_for_timeout(3200); await pg.mouse.up(); await pg.wait_for_timeout(300)
        rows=pg.locator('.prow'); txts=await rows.all_inner_texts(); idx=[i for i,t in enumerate(txts) if 'level' in t.lower()][0]
        await rows.nth(idx).click(); await pg.wait_for_timeout(100); await rows.nth(idx).click(); await pg.wait_for_timeout(200)
        check('panel reset: a double tap does not reset (the second tap must come a second later)', bool(await pg.evaluate("()=>Object.keys(WW.Mastery.all()).length")))
        await pg.wait_for_timeout(1000); await rows.nth(idx).click(); await pg.wait_for_timeout(200)
        check('panel reset clears levels', await pg.evaluate("()=>Object.keys(WW.Mastery.all()).length")==0)
        await pg.locator('.prow.done').click()
        # ---- 10. storage blocked: the app still runs
        ctx2=await b.new_context(viewport={'width':1180,'height':820}, has_touch=True)
        await ctx2.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked')}});")
        pg2=await ctx2.new_page(); e2=[]; pg2.on('pageerror', lambda e: e2.append(str(e)))
        await pg2.goto(URL); await pg2.wait_for_timeout(900)
        await open_game(pg2, 'Color Train', 1200)
        check('no storage: game still opens', await pg2.locator('.dgame').count()==1 and not e2, str(e2))
        print(errs or 'no page errors')
        print(f'{len(OK)} passed, {len(BAD)} failed'); [print('  FAILED:', x) for x in BAD]
        await b.close()
asyncio.run(main())
