"""Play-through for src/games/snack.js (Snack Time), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: the number wanted (1-2 on level 1, 1-3 after, never the same twice in a row), spots shown on levels 1-3
and a dots card instead on level 4, the pile (exact on levels 1-2, two spare on levels 3-4), a new friend every round.
And: the top-level spots appear after 5 s; a spare piece dropped on the full plate slides back without a wrong try; the friend
eats the pieces one at a time; no numerals or text.
Run: cd tests/games && python3 snack_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'snack', 4
STATE = """() => { const p = document.querySelector('.snk-plate'), c = document.querySelector('.snk-card');
  return { n: +p.dataset.n, ghosts: document.querySelectorAll('.snk-ghost').length, card: c ? +c.dataset.dots : 0,
    pile: document.querySelectorAll('.dtray .ditem:not(.empty)').length, who: document.querySelector('.snk-critter svg').getAttribute('class') }; }"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

def rule(lv, x):
    p, n = [], x['n']
    if not (1 <= n <= (2 if lv == 0 else 3)): p.append(f'wants {n}')
    if lv < 3 and (x['ghosts'] != n or x['card']): p.append(f'spots {x["ghosts"]} card {x["card"]}')
    if lv == 3 and (x['ghosts'] or x['card'] != n): p.append(f'top level: spots {x["ghosts"]} card {x["card"]}')
    if x['pile'] != min(3, n + (2 if lv >= 2 else 0)): p.append(f'pile shows {x["pile"]}')
    return p

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen = s.layout(pg), []
            def on_round(p, i):
                seen.append(p.evaluate(STATE))
                if lv == 3 and i > 0: pass
            if lv < 3: res = s.play_run(pg, on_round=on_round)
            else:   # top level: the round ends 2 s after the child stops with the right number on the plate
                log = []
                for i in range(3):
                    pg.wait_for_timeout(500); on_round(pg, i); n = s.solve_round(pg); early = pg.locator('.dgame.done').count()
                    pg.wait_for_timeout(2500); log.append({'round': i + 1, 'placed': n, 'done': pg.locator('.dgame.done').count() > 0 and not early})
                    if i < 2: pg.wait_for_timeout(2700)
                for _ in range(60):
                    if not pg.locator('.screen.game').count(): break
                    pg.wait_for_timeout(100)
                res = {'rounds': log, 'back_on_map': pg.locator('.screen.game').count() == 0}
            rec = s.record(pg, GAME)
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(seen) for q in rule(lv, x)]
            ns, who = [x['n'] for x in seen], [x['who'] for x in seen]
            if any(a == b for a, b in zip(ns, ns[1:])): probs.append(f'same number twice in a row {ns}')
            if any(a == b for a, b in zip(who, who[1:])): probs.append('same friend twice in a row')
            if [r['placed'] for r in res['rounds']] != ns: probs.append(f'placed {[r["placed"] for r in res["rounds"]]} for {ns}')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} wanted={ns} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # top level: no spots at first, they appear after 5 s without a piece landing
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=3); x0 = pg.evaluate(STATE)
    pg.wait_for_timeout(4600); x1 = pg.evaluate(STATE)
    check('top level: the spots appear as a hint after 5 s', x0['ghosts'] == 0 and x1['ghosts'] == x1['n'], f'{x0} -> {x1}')
    # top level: the round does not end by itself; one piece too many is a quiet wrong try and slides back; 2 s after stopping, the friend eats
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    s.solve_round(pg); n = x1['n']; plate = pg.query_selector('[data-target="plate"]')
    still = pg.locator('.dgame.done').count() == 0
    spare = pg.query_selector('.dtray .ditem:not(.empty)')
    pg.mouse.move(*s._centre(spare)); pg.mouse.down(); pg.mouse.move(*s._centre(plate), steps=8); pg.wait_for_timeout(60); pg.mouse.up(); pg.wait_for_timeout(700)
    tr = pg.evaluate('() => WW.trace.slice()'); on_plate = int(plate.get_attribute('data-got'))
    check('top level: one too many is a wrong try, the piece slides back, the round is still open', still and 'wrong1' in tr and spare.evaluate('e => e.isConnected') and on_plate == n and pg.locator('.dgame.done').count() == 0, f'trace={tr} on the plate {on_plate} of {n}')
    faded1 = pg.locator('.dtray .ditem[data-faded]').count()
    spare = pg.query_selector('.dtray .ditem:not(.empty)')
    pg.mouse.move(*s._centre(spare)); pg.mouse.down(); pg.mouse.move(*s._centre(plate), steps=8); pg.wait_for_timeout(60); pg.mouse.up(); pg.wait_for_timeout(700)
    faded2 = pg.locator('.dtray .ditem[data-faded]').count()
    check('top level: the second piece too many fades the pieces left in the pile', faded1 == 0 and faded2 == 2 and pg.locator('.dgame.done').count() == 0, f'faded {faded1} then {faded2}')
    pg.wait_for_timeout(2300)
    check('top level: 2 s after the child stops, the round is done', pg.locator('.dgame.done').count() == 1)
    pg.context.close()
    # level 3: the plate is full at the right number, the round is done at once, and a spare piece slides back with no wrong try
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=2); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    s.solve_round(pg); plate = pg.query_selector('[data-target="plate"]'); spare = pg.query_selector('.dtray .ditem:not(.empty)')
    pg.mouse.move(*s._centre(spare)); pg.mouse.down(); pg.mouse.move(*s._centre(plate), steps=8); pg.wait_for_timeout(60); pg.mouse.up(); pg.wait_for_timeout(600)
    tr = pg.evaluate('() => WW.trace.slice()')
    check('level 3: a spare piece slides back off the full plate, no wrong try', spare.evaluate('e => e.isConnected') and not any(t.startswith('wrong') for t in tr), f'trace={tr}')
    pg.context.close()
    for _ in range(6):   # a round that wants 2 or 3: the pieces go one at a time
        pg = s.open(GAME, VIEWPORTS['ipadL'], level=1); n = pg.evaluate(STATE)['n']
        if n >= 2: break
        pg.context.close()
    plate = pg.query_selector('[data-target="plate"]'); s.solve_round(pg); left = []
    for _ in range(14): left.append(int(plate.get_attribute('data-got'))); pg.wait_for_timeout(150)
    s.shot(pg, f'{GAME}-payoff-ipadL')
    check('payoff: the friend eats the pieces one at a time', n >= 2 and left[0] == n and left[-1] == 0 and sorted(set(left), reverse=True) == list(range(n, -1, -1)), f'on the plate over time: {left} of {n}')
    pg.context.close()

    # three pieces: the spots on the plate never overlap, at any size (r1-layout-b U26)
    SPOTS = """() => [...document.querySelectorAll('.snk-spot')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; })"""
    for name in ('ipadL', 'ipadP', 'phoneP', 'phoneL'):
        for _ in range(12):
            pg = s.open(GAME, VIEWPORTS[name], level=2); sp = pg.evaluate(SPOTS)
            if len(sp) == 3: break
            pg.context.close()
        sp.sort()
        check(f'three spots do not overlap {name}', len(sp) == 3 and all(b[0] >= a[1] - 1 for a, b in zip(sp, sp[1:])), f'{[(round(a), round(b)) for a, b in sp]}')
        pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, 1, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
