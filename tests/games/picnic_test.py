"""Play-through for src/games/picnic.js (Picnic for Two), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: strawberries per friend (1, 2, 3 on levels 1-3; 1 to 3 after), spots on levels 1-3 only, one plate
starting with a strawberry on level 5 only, the friends swap sides every round, and both plates hold the same at the end.
And: a strawberry dropped on a full plate stops half-way to the other plate (a wrong try) and can be given from there;
the friend with fewer holds its plate out (level 4); both eat and the cups clink.
Run: cd tests/games && python3 picnic_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'picnic', 5
STATE = """() => { const seats = [...document.querySelectorAll('.pic-seat')];
  return { who: seats.map((e) => e.dataset.who), n: seats.map((e) => +e.querySelector('.pic-plate').dataset.n),
    spots: seats.map((e) => e.querySelectorAll('.pic-spot').length), ghosts: document.querySelectorAll('.pic-ghost').length,
    offer: seats.map((e) => e.querySelector('.pic-plate').classList.contains('offer')), cups: document.querySelectorAll('.pic-cup').length }; }"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

def rule(lv, x):
    p, k = [], x['spots'][0]
    if x['spots'][0] != x['spots'][1]: p.append(f'plates differ in size {x["spots"]}')
    if lv <= 2 and k != lv + 1: p.append(f'{k} each')
    if lv == 4 and k < 2: p.append(f'{k} each at the top level')
    if x['ghosts'] != (2 * k if lv <= 2 else 0): p.append(f'{x["ghosts"]} spots drawn')
    if sorted(x['n']) != ([0, 1] if lv == 4 else [0, 0]): p.append(f'plates start with {x["n"]}')
    return p

def drag(s, pg, el, to):
    pg.mouse.move(*s._centre(el)); pg.mouse.down(); pg.mouse.move(*s._centre(to), steps=8); pg.wait_for_timeout(60); pg.mouse.up()

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen, ends = s.layout(pg), [], []
            def on_round(p, i):
                if i: ends.append(None)
                seen.append(p.evaluate(STATE))
            res = s.play_run(pg, on_round=on_round)
            rec = s.record(pg, GAME)
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(seen) for q in rule(lv, x)]
            sides = [x['who'][0] for x in seen]
            if any(a == b for a, b in zip(sides, sides[1:])): probs.append(f'the friends did not swap sides {sides}')
            gave = [2 * x['spots'][0] - sum(x['n']) for x in seen]
            if [r['placed'] for r in res['rounds']] != gave: probs.append(f'placed {[r["placed"] for r in res["rounds"]]}, expected {gave}')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # a full plate: the third strawberry stops half-way to the other plate; from there it can be given; both end with the same
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=1); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    plates = pg.query_selector_all('[data-target]')
    for _ in range(2): drag(s, pg, pg.query_selector('.dtray .ditem:not(.empty)'), plates[0]); pg.wait_for_timeout(500)
    third = pg.query_selector('.dtray .ditem:not(.empty)'); drag(s, pg, third, plates[0]); pg.wait_for_timeout(700)
    tr = pg.evaluate('() => WW.trace.slice()'); c = s._centre(third); a, b = s._centre(plates[0]), s._centre(plates[1])
    mid = abs(c[0] - (a[0] + b[0]) / 2) < 30
    check('a full plate: the strawberry stops half-way to the other plate', 'wrong1' in tr and third.evaluate('e => e.isConnected') and mid, f'trace={tr} item x={c[0]:.0f} plates x={a[0]:.0f},{b[0]:.0f}')
    drag(s, pg, third, plates[1]); pg.wait_for_timeout(500)
    x = pg.evaluate(STATE); check('from half-way it can be given to the other plate', x['n'] == [2, 1], str(x['n']))
    s.solve_round(pg); x = pg.evaluate(STATE)
    check('both plates hold the same when the round is done', x['n'] == [2, 2] and pg.locator('.dgame.done').count() == 1, str(x['n']))
    pg.wait_for_timeout(1500); x2 = pg.evaluate(STATE); s.shot(pg, f'{GAME}-payoff-ipadL')
    check('payoff: both eat, then the cups clink', x2['n'] == [0, 0] and x2['cups'] == 2, str(x2))
    pg.context.close()

    # level 4: after one strawberry, the friend with fewer holds its plate out
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=3); pg.wait_for_timeout(300)
    for _ in range(6):
        if pg.evaluate(STATE)['spots'][0] >= 2: break
        pg.context.close(); pg = s.open(GAME, VIEWPORTS['ipadL'], level=3); pg.wait_for_timeout(300)
    drag(s, pg, pg.query_selector('.dtray .ditem:not(.empty)'), pg.query_selector('[data-target]')); pg.wait_for_timeout(500)
    x = pg.evaluate(STATE); check('level 4: the friend with fewer holds its plate out', x['n'] == [1, 0] and x['offer'] == [False, True], str(x))
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, 2, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
