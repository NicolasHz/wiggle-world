"""Play-through for src/games/buildit.js (Build It, DropGame `assemble` layout, 5 levels).
DoD 8: every level at 1180x820 and 390x844 with zero page errors (glow-probe solver, 3 rounds, back on the map, level
saved); two clean runs in a row move the level up. Game checks:
  - parts per round: 2 (car wheels) / 3 (wheel, wheel, roof) / 4 (truck) / 5 (train, boat or house) / 5 + 1 odd part
  - L1: the two wheels fit either wheel spot
  - while a part is held, its outline on the vehicle pulses (`.bi-ghost`)
  - the wrong try: a wheel dropped on the roof's spot springs back to the tray (not placed)
  - L5: the part from another build goes back in Bear's toolbox (`.bi-in` shows it there)
  - payoff: the friend climbs in and the vehicle drives off (both animating)
  - the island is on the map and the old `house` and `vehicles` islands are gone
Screenshots (shots/): buildit-L1-<vp>, buildit-L5-<vp> at ipadL, ipadP, phoneL; buildit-L2/L3/L4-ipadL; buildit-held-ipadL;
buildit-done-ipadL.
Run: cd tests/games && python3 buildit_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'buildit', 5
PARTS = [2, 3, 4, 5, 6]
fails = []
def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok: fails.append(what)

def centre(loc):
    b = loc.bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

def drag(pg, src, dst, steps=14):
    pg.mouse.move(*centre(src)); pg.mouse.down(); pg.mouse.move(*centre(dst), steps=steps); pg.mouse.up()

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            res = s.play_run(pg)
            rec = s.record(pg, GAME)
            ok = res['back_on_map'] and all(r['done'] and r['placed'] == PARTS[lv] for r in res['rounds']) and not problems and rec['lv'] == lv and rec['streak'] == 1
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} saved={rec} layout={problems or "ok"}')
            if not ok: fails.append((vp, lv))
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'{GAME} two clean runs in a row {vp}: saved={rec2}')
            if vp == VIEWPORTS['ipadL'] and lv == 4:
                on_map = pg.evaluate("() => ['buildit', 'house', 'vehicles'].map((id) => !!document.querySelector(`.island[data-id=\"${id}\"]`))")
                check(on_map == [True, False, False], f'island on the map, old house and vehicles islands gone {on_map}')
            pg.context.close()

    # L1: either wheel fits either spot (drop the first wheel on the second spot)
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0)
    w = pg.locator('.ditem[aria-label="part 1"]')   # L1 items are the two wheels: part 1 = wheel1, part 2 = wheel2
    drag(pg, w, pg.locator('[data-target="wheel2"]')); pg.wait_for_timeout(500)
    check(w.count() == 0, 'L1: a wheel fits the other wheel spot too')
    pg.context.close()

    # L2: the held part's outline pulses; a wheel dropped on the roof's spot is a wrong try and springs back
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=1)
    wl = 'part 2'   # labels follow the car's part order before the shuffle: part 1 = roof (cab), parts 2 and 3 = wheels
    wheel = pg.locator(f'.ditem[aria-label="{wl}"]')
    pg.mouse.move(*centre(wheel)); pg.mouse.down(); pg.mouse.move(600, 300, steps=8); pg.wait_for_timeout(200)
    pulsing = pg.locator('.bi-ghost').count()
    s.shot(pg, f'{GAME}-held-ipadL')
    pg.mouse.move(*centre(pg.locator('[data-target="cab"]')), steps=8); pg.mouse.up(); pg.wait_for_timeout(700)
    check(pulsing >= 1, f'L2: while a wheel is held, its outline pulses ({pulsing} outline(s))')
    back = wheel.evaluate("e => e.isConnected && (!e.style.transform || e.style.transform === 'none' || e.style.transform === '')")
    check(back and pg.locator('.dgame.done').count() == 0, f'L2: a wheel on the roof spot springs back to the tray ({back})')
    pg.context.close()

    # L5: the odd part goes back in the toolbox; the round completes; the friend climbs in and it drives off
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=4)
    s.solve_round(pg); pg.wait_for_timeout(900)
    check(pg.locator('.bi-in').count() == 1, 'L5: the part from another build is in the toolbox')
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
