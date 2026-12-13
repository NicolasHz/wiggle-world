"""Play-through for src/games/colortrain.js (Color Train), modelled on _example_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks: wagons per level and their colours (basic four below the top level, a look-alike pair at the top level),
one rider look per round on levels 1-2, wagons >= 26vmin in iPad portrait, a wrong drop runs the ladder, the train leaves.
Run: cd tests/games && python3 colortrain_test.py"""
import re, sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'colortrain', 4
WAGONS = [2, 3, 3, 3]
BASIC = {'red', 'blue', 'yellow', 'green'}
fails = []

def wrong_drop(s, pg):
    """Drop the first tray rider on a wagon that does not glow for it: the rider comes back and the try is counted."""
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

def looks(pg):
    """Tray riders' drawings with every colour removed: equal strings = the same ears and face."""
    html = pg.evaluate("() => [...document.querySelectorAll('.dtray .ditem:not(.empty) svg')].map(e => e.innerHTML)")
    return [re.sub(r'#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)', '', x) for x in html]

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            cols = pg.evaluate("() => [...document.querySelectorAll('[data-target]')].map(e => e.dataset.target)")
            extra = []
            if len(cols) != WAGONS[lv]: extra.append(f'wagons {cols}')
            if lv < 3 and not set(cols) <= BASIC: extra.append(f'non-basic colours {cols}')
            if lv == 3 and not ({'red', 'pink'} <= set(cols) or {'blue', 'purple'} <= set(cols)): extra.append(f'no look-alike pair {cols}')
            if lv < 2 and len(set(looks(pg))) != 1: extra.append('riders differ in look on a plain level')
            if lv == 0 and not wrong_drop(s, pg): extra.append('wrong drop did not run the ladder')
            res = s.play_run(pg)
            rec = s.record(pg, GAME)   # one clean run: the level stays, the clean streak is 1
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not problems and not extra and rec['lv'] == lv and rec['streak'] == 1
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} saved={rec} layout={problems or "ok"} checks={extra or "ok"}')
            if not ok: fails.append((vp, lv))
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                ok2 = res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0
                print(f'{GAME} two clean runs in a row {vp}: {"PASS" if ok2 else "FAIL"} saved={rec2}')
                if not ok2: fails.append((vp, 'two runs'))
            pg.context.close()
    # portrait iPad, three wagons: every wagon fully on screen and at least 26vmin wide (the engine may run off the edge)
    pg = s.open(GAME, VIEWPORTS['ipadP'], level=1)
    r = pg.evaluate("() => [...document.querySelectorAll('[data-target]')].map(e => { const b = e.getBoundingClientRect(); return [b.left, b.right, b.width]; })")
    big = all(w >= 0.26 * 820 - 1 and l >= 0 and rt <= 820 for l, rt, w in r)
    print(f'{GAME} iPad portrait wagons >= 26vmin and on screen: {"PASS" if big else "FAIL"} {[[round(x) for x in b] for b in r]}')
    if not big: fails.append(('portrait wagons',))
    pg.context.close()
    # the payoff: the train leaves within the round pause
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0)
    s.solve_round(pg); pg.wait_for_timeout(1100)
    go = pg.locator('.ctr-train.go').count() == 1
    s.shot(pg, f'{GAME}-payoff-ipadL')
    print(f'{GAME} payoff (the train drives off): {"PASS" if go else "FAIL"}')
    if not go: fails.append(('payoff',))
    pg.context.close()
    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
