"""Play-through for src/games/shapeshelf.js (Shape Shelf), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: the cubbies per level (circle + square; + triangle; three; four with the star; three and the bed),
the things in the tray (ball and gift on level 1, + watermelon on level 2, the teddy only on level 5 and never first),
a new cubby order every round. And: a wrong drop runs the ladder; two things share a cubby (the earlier one peeks out behind);
the teddy goes on the bed; Kitty lies down on the rug at the end; cubbies at least 26vmin at five viewports.
Run: cd tests/games && python3 shapeshelf_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'shapeshelf', 5
CUBBIES = [2, 3, 3, 4, 3]
STATE = """() => ({ targets: [...document.querySelectorAll('[data-target]')].map((e) => e.dataset.target),
  tray: [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map((e) => e.getAttribute('aria-label')) })"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

ROUND = {'ball', 'clock', 'cookie', 'orange'}; SQUARE = {'gift', 'frame', 'block', 'cushion'}; TRI = {'watermelon', 'partyHat', 'cheeseWedge', 'pizza'}
def rule(lv, x, i=0):
    p, cub = [], [t for t in x['targets'] if t != 'bed']
    if len(cub) != CUBBIES[lv]: p.append(f'{len(cub)} cubbies')
    if ('bed' in x['targets']) != (lv == 4): p.append('bed ' + ('missing' if lv == 4 else 'shown'))
    t = set(x['tray'])   # levels 1 and 2: the first round of a run is ball, gift (and watermelon); later rounds take one thing from each shape's set
    if lv == 0 and (set(cub) != {'circle', 'square'} or len(t) != 2 or len(t & ROUND) != 1 or len(t & SQUARE) != 1 or (i == 0 and t != {'ball', 'gift'})): p.append(f'level 1 round {cub} {x["tray"]}')
    if lv == 1 and (len(t) != 3 or len(t & ROUND) != 1 or len(t & SQUARE) != 1 or len(t & TRI) != 1 or (i == 0 and t != {'ball', 'gift', 'watermelon'})): p.append(f'level 2 things {x["tray"]}')
    if lv == 3 and 'star' not in cub: p.append('no star cubby')
    if x['tray'] and x['tray'][0] == 'teddy': p.append('the teddy is first in the tray')
    if lv != 4 and 'teddy' in x['tray']: p.append('teddy below the top level')
    return p

def drag(s, pg, el, to):
    pg.mouse.move(*s._centre(el)); pg.mouse.down(); pg.mouse.move(*s._centre(to), steps=8); pg.wait_for_timeout(60); pg.mouse.up()

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen, back = s.layout(pg), [], []
            def on_round(p, i):
                seen.append(p.evaluate(STATE))
            res = s.play_run(pg, on_round=on_round)
            rec = s.record(pg, GAME)
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(seen) for q in rule(lv, x, i)]
            orders = [','.join(x['targets']) for x in seen]
            if any(a == b for a, b in zip(orders, orders[1:])): probs.append(f'same cubby order twice {orders}')
            want = [2, 3, 5, 6, 6][lv]
            ok = res['back_on_map'] and all(r['done'] and r['placed'] == want for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # wrong try: the ball on the square cubby comes back and the try is counted
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    ball = pg.query_selector('.dtray .ditem[aria-label="ball"]')
    drag(s, pg, ball, pg.query_selector('[data-target="square"]')); pg.wait_for_timeout(700)
    tr = pg.evaluate('() => WW.trace.slice()')
    check('wrong try: the thing comes back, the ladder starts', 'wrong1' in tr and ball.evaluate('e => e.isConnected'), f'trace={tr}')
    # payoff: Kitty lies down on the rug (below the shelf zone) within the round pause
    s.solve_round(pg); pg.wait_for_timeout(2000)
    k = pg.evaluate("""() => { const e = document.querySelector('.shf-kit'), z = document.querySelector('.shf-zone').getBoundingClientRect(), b = e.getBoundingClientRect();
      return { done: e.classList.contains('done'), below: b.bottom > z.bottom + 20, sleepy: true }; }""")
    s.shot(pg, f'{GAME}-payoff-ipadL')
    check('payoff: Kitty lies down on the rug', k['done'] and k['below'], str(k))
    pg.context.close()

    # two things in one cubby (level 3): the earlier one moves back; the teddy goes on the bed (level 5)
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=2); s.solve_round(pg); pg.wait_for_timeout(300)
    two = pg.evaluate("() => [...document.querySelectorAll('.shf-slot')].map((e) => [e.querySelectorAll('.shf-in').length, e.querySelectorAll('.shf-in.back').length])")
    check('two things share a cubby, the earlier one behind', sorted(two) == [[1, 0], [2, 1], [2, 1]], str(two))
    pg.context.close()
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=4); s.solve_round(pg); pg.wait_for_timeout(300)
    check('the teddy goes on the bed', pg.locator('.shf-bed .shf-teddy').count() == 1)
    pg.context.close()

    for name, vp in VIEWPORTS.items():   # cubbies at least 26vmin and on screen at the top levels, five viewports
        for lv in (3, 4):
            pg = s.open(GAME, vp, level=lv, wait=900)
            r = pg.evaluate("() => [...document.querySelectorAll('[data-target]')].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })")
            vmin = min(vp); bad = [[round(v) for v in b] for b in r if max(b[2] - b[0], b[3] - b[1]) < 0.26 * vmin - 1 or b[0] < -2 or b[2] > vp[0] + 2 or b[1] < 0 or b[3] > vp[1]]
            lay = s.layout(pg)
            if bad or lay: check(f'targets {name} L{lv + 1}', False, f'{bad} {lay}')
            pg.context.close()
    check('targets at least 26vmin and on screen at five viewports', not any(f.startswith('targets ') for f in fails))

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
