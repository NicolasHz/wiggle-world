"""hooks_test.py: DropGame hooks (tapTo, onWrong {rest}, onPlace, unplace) and useLadder, via probe games registered at runtime."""
import asyncio
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
PROBES = r"""() => {
  const { html, DropGame, art, uid, registerGame, useRun, useLadder, useRef, useState } = WW;
  window.__log = [];
  // 1. give by tap: one character (target 'friend') wants the ball; a tap on an item gives it
  const mk1 = () => { const items = [{ id: uid(), n: 'ball', label: 'ball' }, { id: uid(), n: 'apple', label: 'apple' }];
    return { id: uid(), items, tapTo: 'friend', targets: [{ key: 'friend', cap: 1, accepts: (it) => it.n === 'ball' }],
      itemView: (it) => art(it.n), isDone: (pl) => Object.keys(pl).length >= 1,
      onPlace: (it) => window.__log.push('place:' + it.n), onWrong: (it, t, n) => { window.__log.push('wrong:' + it.n + n); } }; };
  const S1 = ({ tref }) => html`<div ref=${tref('friend')} style="width:240px;height:240px">${WW.critter('bunny')}</div>`;
  registerGame({ id: '_tap', name: 'tap probe', hidden: true, comp: () => html`<${DropGame} make=${mk1} Scene=${S1} levels=${1} layout="give"/>` });
  // 2. custom wrong answer {rest}, and unplace
  const mk2 = () => { const items = [{ id: uid(), k: 'a', label: 'a' }, { id: uid(), k: 'b', label: 'b' }];
    return { id: uid(), items, targets: ['a', 'b'].map((k) => ({ key: k, cap: 1, accepts: (it) => it.k === k })),
      itemView: (it) => art(it.k === 'a' ? 'ball' : 'gift'),
      onWrong: (it, t, n) => ({ rest: { x: innerWidth * 0.8, y: innerHeight * 0.45 } }) }; };
  const S2 = ({ round, placed, tref, unplace }) => { window.__unplace = unplace; window.__placed = placed;
    return html`<div style="display:flex;gap:60px">${['a', 'b'].map((k) => html`<div ref=${tref(k)} style="width:220px;height:220px;background:#fff3"></div>`)}</div>`; };
  registerGame({ id: '_wrong', name: 'wrong probe', hidden: true, comp: () => html`<${DropGame} make=${mk2} Scene=${S2} levels=${1}/>` });
  // 3. a tap game on useLadder: two buttons, the right one is 'yes'
  function TapGame() {
    const run = useRun({ levels: 1, rounds: 1 }), stage = useRef(null), ladder = useLadder(stage, run), n = useRef(0), [faded, setFaded] = useState(false);
    const tap = (ok, e) => { if (ok) { window.__log.push('right'); run.roundDone(); } else ladder.wrong(++n.current, { el: e.currentTarget, right: document.querySelector('#yes'), fade: () => setFaded(true) }); };
    return html`<div class="stage" ref=${stage} style="display:flex;gap:80px;align-items:center;justify-content:center">
      <button id="yes" style="width:150px;height:150px" onPointerDown=${(e) => tap(true, e)}>${art('ball')}</button>
      <button id="no" data-faded=${faded ? '' : null} style="width:150px;height:150px" onPointerDown=${(e) => tap(false, e)}>${art('gift')}</button>${ladder.hand}</div>`;
  }
  registerGame({ id: '_ladder', name: 'ladder probe', hidden: true, comp: TapGame });
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        pg=await b.new_page(viewport={'width':1180,'height':820}, has_touch=True); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        res=[]
        def check(n, c, info=''): res.append(c); print(('PASS ' if c else 'FAIL ')+n, info)
        async def go(gid):
            await pg.goto('about:blank'); await pg.goto(URL); await pg.wait_for_timeout(400)
            await pg.evaluate(PROBES); await pg.evaluate(f"()=>{{location.hash='#play={gid}'}}"); await pg.wait_for_timeout(1200)
        # 1. tap gives
        await go('_tap')
        items=await pg.query_selector_all('.dtray .ditem:not(.empty)')
        labels=[await i.get_attribute('aria-label') for i in items]
        wrong=items[labels.index('apple')]; right=items[labels.index('ball')]
        await wrong.click(); await pg.wait_for_timeout(500)
        check('tapTo: a wrong tap is a wrong try (onWrong called, item stays)', 'wrong:apple1' in await pg.evaluate('()=>__log') and await wrong.evaluate('e=>e.isConnected'))
        await right.click(); await pg.wait_for_timeout(600)
        log=await pg.evaluate('()=>__log')
        check('tapTo: a right tap gives the item (glide + onPlace)', 'place:ball' in log and not await right.evaluate('e=>e.isConnected'), str(log))
        for rnd in range(2):   # a run is 3 rounds
            await pg.wait_for_timeout(2800)
            for i in await pg.query_selector_all('.dtray .ditem:not(.empty)'):
                if await i.get_attribute('aria-label')=='ball': await i.click(); break
        await pg.wait_for_timeout(3200)
        check('tap probe run ends on the map', not await pg.locator('.screen.game').count())
        # 2. onWrong {rest} and unplace
        await go('_wrong')
        items=await pg.query_selector_all('.dtray .ditem:not(.empty)'); it=items[0]
        lab=await it.get_attribute('aria-label'); wrongkey='b' if lab=='a' else 'a'
        c=await it.bounding_box(); t=await pg.locator(f'[data-target="{wrongkey}"]').bounding_box()
        await pg.mouse.move(c['x']+c['width']/2, c['y']+c['height']/2); await pg.mouse.down()
        await pg.mouse.move(t['x']+t['width']/2, t['y']+t['height']/2, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(600)
        bb=await it.bounding_box()
        check('onWrong {rest}: the item moves to the given spot and stays', abs(bb['x']+bb['width']/2-1180*0.8)<30 and abs(bb['y']+bb['height']/2-820*0.45)<30, f"centre=({bb['x']+bb['width']/2:.0f},{bb['y']+bb['height']/2:.0f})")
        t=await pg.locator(f'[data-target="{lab}"]').bounding_box(); c=await it.bounding_box()
        await pg.mouse.move(c['x']+c['width']/2, c['y']+c['height']/2); await pg.mouse.down()
        await pg.mouse.move(t['x']+t['width']/2, t['y']+t['height']/2, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(500)
        n_before=await pg.locator('.dtray .ditem:not(.empty)').count()
        pid=await pg.evaluate("()=>Object.keys(__placed)[0]")
        await pg.evaluate("(id)=>__unplace(id)", pid); await pg.wait_for_timeout(500)
        n_after=await pg.locator('.dtray .ditem:not(.empty)').count()
        check('unplace: the item goes back to the tray', n_after==n_before+1 and await pg.evaluate("()=>Object.keys(__placed).length")==0, f'{n_before} -> {n_after}')
        # 3. useLadder in a tap game
        await go('_ladder')
        await pg.locator('#no').click(); await pg.wait_for_timeout(300)
        await pg.locator('#no').click(); await pg.wait_for_timeout(900)
        check('useLadder 2: the hand taps the right one', await pg.locator('.hinthand').count()==1)
        await pg.locator('#no').click(force=True); await pg.wait_for_timeout(300)
        check('useLadder 3: wrong choice faded', await pg.locator('#no[data-faded]').count()==1)
        await pg.locator('#yes').click(); await pg.wait_for_timeout(3200)
        check('useRun in a tap game: run ends on the map', not await pg.locator('.screen.game').count())
        m=await pg.evaluate("()=>WW.Mastery.all()._ladder")
        check('tap run recorded (3 wrong + help -> not clean, level stays)', m and m['lv']==0, str(m))
        print(errs or 'no page errors'); print(f'{sum(res)}/{len(res)} passed')
        await b.close()
if __name__ == "__main__": asyncio.run(main())
