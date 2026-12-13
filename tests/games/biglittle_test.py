"""Play-through for src/games/biglittle.js (Big and Little, DropGame `pair` layout, 4 levels).
DoD 8: every level at 1180x820 and 390x844 with zero page errors (glow-probe solver, 3 rounds, back on the map, level
saved); two clean runs in a row move the level up. Game checks:
  - items per level: 2 / 4 / 6 / 6 (hat; + scarf; + boots), each kind once big and once little, same colour
  - the wrong try: the little hat dropped on Big Bear is tried on for about 1 s (item hidden, Bear `.trying`),
    then it is back on the rack; the round is not over; a wrong try is counted (the right animal wiggles: engine)
  - L4: the animals swap sides every round, little on the left first
  - payoff: the door opens (`.bl-door.open`) when both are dressed
Screenshots (shots/): biglittle-L1-<vp>, biglittle-L4-<vp> at ipadL, ipadP, phoneL; biglittle-tryon-ipadL; biglittle-door-ipadL.
Run: cd tests/games && python3 biglittle_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'biglittle', 4
fails = []
def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok: fails.append(what)

def items(pg):
    return pg.evaluate("() => [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map((e) => e.getAttribute('aria-label'))")

def order(pg):
    return pg.evaluate("() => [...document.querySelectorAll('.bl-who')].map((e) => e.getAttribute('data-target'))")

def drag(pg, src, dst, steps=12):
    a, b = src.bounding_box(), dst.bounding_box()
    pg.mouse.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); pg.mouse.down()
    pg.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] * 0.4, steps=steps); pg.mouse.up()

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            total = pg.evaluate("() => document.querySelectorAll('.bl-who').length")
            orders = []
            res = s.play_run(pg, on_round=lambda p, i: orders.append(order(p)))
            rec = s.record(pg, GAME)
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not problems and rec['lv'] == lv and rec['streak'] == 1
            want = [2, 4, 6, 6][lv]
            ok = ok and all(r['placed'] == want for r in res['rounds']) and total == 2
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} saved={rec} layout={problems or "ok"}')
            if not ok: fails.append((vp, lv))
            if lv == 3: check(orders == [['little', 'big'], ['big', 'little'], ['little', 'big']], f'L4 {vp}: animals swap sides every round {orders}')
            else: check(all(o == ['big', 'little'] for o in orders), f'L{lv + 1} {vp}: Big Bear left, Little Bunny right {orders}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'{GAME} two clean runs in a row {vp}: saved={rec2}')
            pg.context.close()

    # the wrong try: the little hat on Big Bear is tried on for a second, then goes back to the rack
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0)
    labels = items(pg)
    check(sorted(labels) == ['big hat', 'little hat'], f'L1 rack holds a big and a little hat {labels}')
    hat = pg.locator('.ditem[aria-label="little hat"]')
    drag(pg, hat, pg.locator('[data-target="big"]'))
    pg.wait_for_timeout(450)
    hidden = hat.evaluate('e => getComputedStyle(e).visibility') == 'hidden'
    trying = pg.locator('.bl-who.big.trying').count() == 1
    s.shot(pg, f'{GAME}-tryon-ipadL')
    check(hidden and trying, f'wrong try: the little hat is tried on by Big Bear (item hidden {hidden}, bear trying {trying})')
    pg.wait_for_timeout(1300)
    back = hat.evaluate("e => getComputedStyle(e).visibility === 'visible' && (!e.style.transform || e.style.transform === 'none')")
    check(back and pg.locator('.bl-who.trying').count() == 0 and items(pg) == labels, f'wrong try: the hat is back on the rack ({back})')
    check(pg.locator('.dgame.done').count() == 0, 'wrong try: the round goes on')
    # the hat can then be placed on Little Bunny, and the big hat on Big Bear: the door opens
    drag(pg, hat, pg.locator('[data-target="little"]')); pg.wait_for_timeout(500)
    drag(pg, pg.locator('.ditem[aria-label="big hat"]'), pg.locator('[data-target="big"]')); pg.wait_for_timeout(900)
    check(pg.locator('.bl-door.open').count() == 1 and pg.locator('.dgame.done').count() == 1, 'payoff: both dressed, the door opens')
    s.shot(pg, f'{GAME}-door-ipadL')
    pg.context.close()

    for name in ('ipadL', 'ipadP', 'phoneL'):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, VIEWPORTS[name], level=lv); s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
    if s.errors: fails.append('page errors')
print(f'{GAME}: {"PASS" if not fails else "FAIL"} ({len(fails)} failures)')
sys.exit(1 if fails else 0)
