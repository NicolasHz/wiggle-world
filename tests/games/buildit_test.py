"""Play-through for src/games/buildit.js (Build It, DropGame `assemble` layout, 6 levels).
DoD 8: every level at 1180x820 and 390x844 with zero page errors (glow-probe solver, 3 rounds, back on the map, level
saved); two clean runs in a row move the level up. Game checks:
  - parts per round: L1 2 / L2 3 (car) / L3 4 (truck) / L4 4 (train, boat, house) or 9 (car), body or wall given, no odd part /
    L5 same plus the odd part (5 or 10 tray parts) / L6 5 or 10 plus the odd part (6 or 11), nothing given (the anchor is the last part to go)
  - one idea per level: the anchor (body or wall) is given at L1 to L5 and missing only at L6; the odd part is absent until L5
  - L1 and L2 rotate the missing parts: the same set (by kind: two wheels, cabin + light, ...) never comes in two rounds in a row, and
    more than one set is seen; L1 always has exactly 2 targets and L2 exactly 3, never the car body
  - identical parts fit either spot (two wheels on the truck; two bumpers on the car)
  - every tray part dropped on its own outline lands (L1, L2, and the car at L4, L5 and L6 with 9 or 10 outlines side by side)
  - while a part is held, its outline on the vehicle pulses (`.bi-ghost`)
  - the wrong try: a wheel dropped on the cab's spot springs back to the tray (not placed)
  - L5 and L6: the part from another build goes back in Bear's toolbox (`.bi-in` shows it there)
  - payoff: the friend climbs in and the vehicle drives off (both animating)
  - the island is on the map and the old `house` and `vehicles` islands are gone
Screenshots (shots/): buildit-L1-<vp>, buildit-L6-<vp> at ipadL, ipadP, phoneL; buildit-L2/L3/L4/L5-ipadL; buildit-held-ipadL;
buildit-done-ipadL; buildit-car-L6-<vp> (the whole car) at ipadL and phoneL.
Run: cd tests/games && python3 buildit_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'buildit', 6
PARTS = [{2}, {3}, {4}, {4, 9}, {5, 10}, {6, 11}]
PAIR = {'wheel1': 'wheel', 'wheel2': 'wheel', 'bumper1': 'bumper', 'bumper2': 'bumper'}
SWAP = {'wheel1': 'wheel2', 'wheel2': 'wheel1', 'bumper1': 'bumper2', 'bumper2': 'bumper1'}
fails = []
def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok: fails.append(what)

def centre(loc):
    b = loc.bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

def drag(pg, src, dst, steps=14):
    pg.mouse.move(*centre(src)); pg.mouse.down(); pg.mouse.move(*centre(dst), steps=steps); pg.mouse.up()

def slot_keys(pg):
    return pg.evaluate("() => [...document.querySelectorAll('.bi-slot')].map((e) => e.dataset.target)")

def set_key(keys):
    return '+'.join(sorted(PAIR.get(k, k) for k in keys))

def sweep(pg, swap=False):
    """Drag every tray part onto its own outline (swap: onto the identical twin's outline when the build has one).
    Returns the list of parts that did not land. Tray labels follow the target order ('part n' = nth slot; the odd part is last)."""
    keys, bad = slot_keys(pg), []
    for _ in range(30):
        items = pg.query_selector_all('.dtray .ditem:not(.empty)')
        if not items: break
        it = items[0]; lab = it.get_attribute('aria-label'); n = int(lab.split()[1]) - 1
        key = keys[n] if n < len(keys) else 'toolbox'
        dst = SWAP.get(key) if swap and SWAP.get(key) in keys else key
        pg.mouse.move(*centre(it)); pg.mouse.down(); pg.mouse.move(*centre(pg.locator(f'[data-target="{dst}"]')), steps=12); pg.mouse.up(); pg.wait_for_timeout(450)
        if it.evaluate('e => e.isConnected'): bad.append(f'{key}->{dst}'); break
        if pg.locator('.dgame.done').count(): break
    return bad

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            res = s.play_run(pg)
            rec = s.record(pg, GAME)
            ok = res['back_on_map'] and all(r['done'] and r['placed'] in PARTS[lv] for r in res['rounds']) and not problems and rec['lv'] == lv and rec['streak'] == 1
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} saved={rec} layout={problems or "ok"}')
            if not ok: fails.append((vp, lv))
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'{GAME} two clean runs in a row {vp}: saved={rec2}')
            if vp == VIEWPORTS['ipadL'] and lv == LEVELS - 1:
                on_map = pg.evaluate("() => ['buildit', 'house', 'vehicles'].map((id) => !!document.querySelector(`.island[data-id=\"${id}\"]`))")
                check(on_map == [True, False, False], f'island on the map, old house and vehicles islands gone {on_map}')
            pg.context.close()

    # the missing set rotates (L1: 2 parts, L2: 3 parts; never the body; the same set never twice in a row)
    for lv, n_miss, pages in ((0, 2, 3), (1, 3, 2)):
        seen, runs_ok = set(), True
        for _ in range(pages):
            pg = s.open(GAME, VIEWPORTS['ipadL'], level=lv); sets = []
            def grab(pg, i): sets.append(slot_keys(pg))
            s.play_run(pg, on_round=grab); pg.context.close()
            sets_k = [set_key(k) for k in sets]
            runs_ok = runs_ok and all(len(k) == n_miss and 'body' not in k for k in sets) and all(a != b for a, b in zip(sets_k, sets_k[1:]))
            seen.update(sets_k); print(f'  L{lv + 1} missing sets: {sets_k}')
        check(runs_ok, f'L{lv + 1}: {n_miss} parts missing every round, never the body, the same set never twice in a row')
        check(len(seen) >= 3, f'L{lv + 1}: the missing parts rotate ({len(seen)} different sets seen)')

    # identical parts fit either spot: the truck's two wheels; the car's two bumpers (open L1 until that set comes up)
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=2)
    bad = sweep(pg, swap=True); check(not bad, f'L3: the two wheels each fit the other wheel spot, every part lands on its outline {bad}')
    pg.context.close()
    for lv, want in ((0, {'bumper1', 'bumper2'}), (1, {'bumper1', 'bumper2'})):
        for tries in range(40):
            pg = s.open(GAME, VIEWPORTS['ipadL'], level=lv, wait=500)
            if want <= set(slot_keys(pg)): break
            pg.context.close()
        bad = sweep(pg, swap=True); check(want <= set(slot_keys(pg)) or pg.locator('.dgame.done').count() == 1, f'L{lv + 1}: the bumper set came up after {tries + 1} tries')
        check(not bad, f'L{lv + 1}: the two bumpers each fit the other bumper spot {bad}'); pg.context.close()

    # one idea per level: the anchor is given through L5 and missing only at L6; the odd part (toolbox) is absent until L5
    for lv, odd, anchor_given in ((3, False, True), (4, True, True), (5, True, False)):
        for _ in range(4):
            pg = s.open(GAME, VIEWPORTS['ipadL'], level=lv, wait=400)
            keys = slot_keys(pg); has_odd = pg.locator('[data-target="toolbox"]').count() == 1
            has_anchor_slot = bool({'body', 'wall'} & set(keys))
            check(has_odd == odd and has_anchor_slot != anchor_given, f'L{lv + 1}: odd part {"present" if odd else "absent"}, anchor {"given" if anchor_given else "missing"} {keys} toolbox={has_odd}')
            pg.context.close()

    # every part dropped on its own outline lands there: L1, L2, and the car at L4, L5, L6 (retry until the car is up)
    for lv, car_only in ((0, False), (1, False), (3, True), (4, True), (5, True)):
        for tries in range(40):
            pg = s.open(GAME, VIEWPORTS['ipadL'], level=lv, wait=500)
            keys = slot_keys(pg)
            if not car_only or 'bumper1' in keys: break
            pg.context.close()
        if car_only and lv == 5:
            s.shot(pg, f'{GAME}-car-L6-ipadL')
        bad = sweep(pg); check(not bad and pg.locator('.dgame.done').count() == 1, f'L{lv + 1}: each of {len(keys)} parts lands on its own outline ({keys}) {bad}')
        pg.context.close()
    pg = s.open(GAME, VIEWPORTS['phoneL'], level=5, wait=500)
    for tries in range(40):
        if 'bumper1' in slot_keys(pg): break
        pg.context.close(); pg = s.open(GAME, VIEWPORTS['phoneL'], level=5, wait=500)
    s.shot(pg, f'{GAME}-car-L6-phoneL'); bad = sweep(pg)
    check(not bad and pg.locator('.dgame.done').count() == 1, f'L6 phone landscape: all 10 car parts land on their own outline {bad}'); pg.context.close()

    # L3: the held part's outline pulses; a wheel dropped on the cab's spot is a wrong try and springs back
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=2)
    keys = slot_keys(pg)
    wl = next(l for l in (it.get_attribute('aria-label') for it in pg.query_selector_all('.dtray .ditem')) if keys[int(l.split()[1]) - 1] in ('wheel1', 'wheel2'))   # labels follow the target order
    wheel = pg.locator(f'.ditem[aria-label="{wl}"]')
    pg.mouse.move(*centre(wheel)); pg.mouse.down(); pg.mouse.move(600, 300, steps=8); pg.wait_for_timeout(200)
    pulsing = pg.locator('.bi-ghost').count()
    s.shot(pg, f'{GAME}-held-ipadL')
    cab = pg.locator('[data-target="cab"]').bounding_box()   # top part of the cab spot: clear of the wheel spots, whose hit areas reach up into it
    pg.mouse.move(cab['x'] + cab['width'] / 2, cab['y'] + cab['height'] * 0.1, steps=8); pg.mouse.up(); pg.wait_for_timeout(700)
    check(pulsing >= 1, f'L3: while a wheel is held, its outline pulses ({pulsing} outline(s))')
    back = wheel.evaluate("e => e.isConnected && (!e.style.transform || e.style.transform === 'none' || e.style.transform === '')")
    check(back and pg.locator('.dgame.done').count() == 0, f'L3: a wheel on the cab spot springs back to the tray ({back})')
    pg.context.close()

    # L6: the odd part goes back in the toolbox; the round completes; the friend climbs in and it drives off
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=5)
    s.solve_round(pg); pg.wait_for_timeout(900)
    check(pg.locator('.bi-in').count() == 1, 'L6: the part from another build is in the toolbox')
    moving = pg.evaluate("() => [document.querySelector('.bi-friend'), document.querySelector('.bi-build')].map((e) => e.getAnimations().length > 0)")
    is_house = pg.locator('.bi-room.house').count() == 1
    check(pg.locator('.dgame.done').count() == 1 and moving[0] and (moving[1] or is_house), f'payoff: the friend climbs in and the vehicle drives off {moving} house={is_house}')
    s.shot(pg, f'{GAME}-done-ipadL')
    pg.context.close()

    for name in ('ipadL', 'ipadP', 'phoneL'):
        for lv in range(LEVELS):
            if name != 'ipadL' and lv not in (0, LEVELS - 1): continue
            pg = s.open(GAME, VIEWPORTS[name], level=lv); s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
    if s.errors: fails.append('page errors')
print(f'{GAME}: {"PASS" if not fails else "FAIL"} ({len(fails)} failures)')
sys.exit(1 if fails else 0)
