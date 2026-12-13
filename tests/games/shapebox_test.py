"""Play-through for src/games/shapebox.js (Shape Box), modelled on _example_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks: holes per level, one piece colour at the top level, a wrong drop runs the ladder (piece back, counted),
the lid opens at the end of a round.
Run: cd tests/games && python3 shapebox_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'shapebox', 4
HOLES = [2, 3, 3, 4]
fails = []

def wrong_drop(s, pg):
    """Drop the first tray piece on a hole that does not glow for it. True when the piece came back and the try was counted."""
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    item = pg.query_selector('.dtray .ditem:not(.empty)')
    c = s._centre(item); pg.mouse.move(*c); pg.mouse.down()
    wrong = None
    for t in pg.query_selector_all('[data-target]'):
        pg.mouse.move(*s._centre(t), steps=4); pg.wait_for_timeout(40)
        if not t.evaluate("e => e.classList.contains('near')"): wrong = t; break
    pg.mouse.up(); pg.wait_for_timeout(700)
    tr = pg.evaluate('() => WW.trace.slice()')
    pg.evaluate('() => { WW.tracing = false; }')
    return wrong is not None and 'wrong1' in tr and item.evaluate('e => e.isConnected')

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            holes = pg.locator('[data-target]').count()
            cols = pg.evaluate("() => [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map(e => ['#ffd23d','#3fca74','#3a9dff','#9d6bff','#ff78c4','#ff9a1f'].filter(c => e.innerHTML.toLowerCase().includes(c)).join())")
            extra = []
            if holes != HOLES[lv]: extra.append(f'holes {holes} != {HOLES[lv]}')
            if (len(set(cols)) == 1) != (lv == 3): extra.append(f'piece colours {cols}')
            if lv == 0 and not wrong_drop(s, pg): extra.append('wrong drop did not run the ladder')
            ended = {}
            def on_round(p, i):
                if i == 1: ended['lid'] = p.locator('.sbx-box.done').count() == 0  # a fresh, closed box each round
            res = s.play_run(pg, on_round=on_round)
            if not ended.get('lid'): extra.append('round 2 did not start with a closed box')
            rec = s.record(pg, GAME)   # one clean run (a single wrong try per round is still clean): the level stays, streak 1
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not problems and not extra and rec['lv'] == lv and rec['streak'] == 1
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} saved={rec} layout={problems or "ok"} checks={extra or "ok"}')
            if not ok: fails.append((vp, lv))
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                ok2 = res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0
                print(f'{GAME} two clean runs in a row {vp}: {"PASS" if ok2 else "FAIL"} saved={rec2}')
                if not ok2: fails.append((vp, 'two runs'))
            pg.context.close()
    # the payoff: the lid opens and the Wiggle jumps out within the round pause
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0)
    s.solve_round(pg); pg.wait_for_timeout(1200)
    done_ok = pg.locator('.sbx-box.done').count() == 1
    s.shot(pg, f'{GAME}-payoff-ipadL')
    print(f'{GAME} payoff (lid open, Wiggle out): {"PASS" if done_ok else "FAIL"}')
    if not done_ok: fails.append(('payoff',))
    pg.context.close()
    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
