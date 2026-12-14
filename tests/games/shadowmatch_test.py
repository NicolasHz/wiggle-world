"""Play-through for src/games/shadowmatch.js (Shadow Match), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: shadows per level (2, 3, 4, 3, 3); the first round of level 1 is the ball and the giraffe; level 4 is
the car, the bus and the truck; exactly one turned shadow on level 5 and none below; new toys every round (levels 1-3 and 5).
And: a wrong drop runs the ladder; a right drop lights the shadow up; the lamp light comes on when the round is done.
Run: cd tests/games && python3 shadowmatch_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'shadowmatch', 5
SHADOWS = [2, 3, 4, 3, 3]
STATE = """() => ({ spots: [...document.querySelectorAll('.shm-spot')].map((e) => [e.dataset.target, +e.dataset.rot]),
  tray: [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map((e) => e.getAttribute('aria-label')) })"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

def rule(lv, i, x):
    p, names, turned = [], [s[0] for s in x['spots']], [s for s in x['spots'] if s[1]]
    if len(names) != SHADOWS[lv]: p.append(f'{len(names)} shadows')
    if lv == 0 and i == 0 and set(names) != {'ball', 'giraffe'}: p.append(f'first round {names}')
    if lv == 3 and set(names) != {'toyCar', 'bus', 'toyTruck'}: p.append(f'level 4 toys {names}')
    if lv != 3 and {'toyCar', 'bus', 'toyTruck'} & set(names): p.append('a look-alike toy below level 4')
    if len(turned) != (1 if lv == 4 else 0) or any(abs(t[1]) != 30 or t[0] == 'ball' for t in turned): p.append(f'turned shadows {turned}')
    return p

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen = s.layout(pg), []
            res = s.play_run(pg, on_round=lambda p, i: seen.append(p.evaluate(STATE)))
            rec = s.record(pg, GAME)
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(seen) for q in rule(lv, i, x)]
            sets = [sorted(n for n, _ in x['spots']) for x in seen]
            if lv != 3 and any(set(a) & set(b) for a, b in zip(sets, sets[1:])): probs.append(f'a toy repeats in the next round {sets}')
            orders = [','.join(n for n, _ in x['spots']) for x in seen]
            if any(a == b for a, b in zip(orders, orders[1:])): probs.append(f'same shadows in the same places twice {orders}')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # wrong try, then right: the giraffe on the ball's shadow comes back; on its own shadow it lights up; the lamp comes on at the end
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    def drag(el, to):
        pg.mouse.move(*s._centre(el)); pg.mouse.down(); pg.mouse.move(*s._centre(to), steps=8); pg.wait_for_timeout(60); pg.mouse.up()
    gir = pg.query_selector('.dtray .ditem[aria-label="giraffe"]')
    drag(gir, pg.query_selector('[data-target="ball"]')); pg.wait_for_timeout(700)
    tr = pg.evaluate('() => WW.trace.slice()')
    check('wrong try: the toy comes back, the ladder starts', 'wrong1' in tr and gir.evaluate('e => e.isConnected'), f'trace={tr}')
    dusk0 = pg.evaluate("() => [getComputedStyle(document.querySelector('.shm-dusk')).opacity, getComputedStyle(document.querySelector('.shm-light')).opacity]")
    drag(gir, pg.query_selector('[data-target="giraffe"]')); pg.wait_for_timeout(500)
    lit = pg.locator('[data-target="giraffe"].lit .shm-toy').count()
    check('right: the shadow lights up in the toy\'s colours', lit == 1 and pg.locator('.shm-spot.lit').count() == 1)
    s.solve_round(pg); pg.wait_for_timeout(1100)
    dusk1 = pg.evaluate("() => [getComputedStyle(document.querySelector('.shm-dusk')).opacity, getComputedStyle(document.querySelector('.shm-light')).opacity]")
    s.shot(pg, f'{GAME}-payoff-ipadL')
    check('payoff: the dusk lifts and the lamp light comes on', dusk0 == ['1', '0'] and dusk1 == ['0', '1'], f'{dusk0} -> {dusk1}')
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, 2, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
