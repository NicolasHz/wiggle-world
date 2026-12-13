"""Play-through for src/games/picpuzzle.js (Picture Puzzle, DropGame `assemble` layout, 5 levels).
DoD 8: every level at 1180x820 and 390x844 with zero page errors (glow-probe solver, 3 rounds, back on the map, level
saved); two clean runs in a row move the level up. Game checks:
  - pieces per round: 2 (halves) / 3 (strips) / 4 (2x2) / 4 (2x2 round a silhouette) / 6 (two critters, strips)
  - the wrong try: a piece dropped on another slot slides to the edge of the board (it stays out of the tray, its
    centre outside the board) and its own slot pulses; from there it can be placed
  - payoff: the seams vanish (`.pz-board.done`) and the picture comes alive (`.pz-act` animating)
  - the island is on the map and the old `puzzle` island is gone
Screenshots (shots/): picpuzzle-L1-<vp>, picpuzzle-L5-<vp> at ipadL, ipadP, phoneL; picpuzzle-L2/L3/L4-ipadL;
picpuzzle-wrong-ipadL (piece at the board edge, slot pulsing); picpuzzle-done-ipadL (payoff).
Run: cd tests/games && python3 picpuzzle_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'picpuzzle', 5
PIECES = [2, 3, 4, 4, 6]
fails = []
def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok: fails.append(what)

def drag(pg, src, dst, steps=14):
    a, b = src.bounding_box(), dst.bounding_box()
    pg.mouse.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); pg.mouse.down()
    pg.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, steps=steps); pg.mouse.up()

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            slots = pg.evaluate("() => document.querySelectorAll('.pz-slot').length")
            res = s.play_run(pg)
            rec = s.record(pg, GAME)
            ok = res['back_on_map'] and all(r['done'] and r['placed'] == PIECES[lv] for r in res['rounds']) and not problems and rec['lv'] == lv and rec['streak'] == 1 and slots == PIECES[lv]
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} slots={slots} saved={rec} layout={problems or "ok"}')
            if not ok: fails.append((vp, lv))
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'{GAME} two clean runs in a row {vp}: saved={rec2}')
            if vp == VIEWPORTS['ipadL'] and lv == 4:
                on_map = pg.evaluate("() => [!!document.querySelector('.island[data-id=\"picpuzzle\"]'), !!document.querySelector('.island[data-id=\"puzzle\"]')]")
                check(on_map == [True, False], f'island on the map, old puzzle island gone {on_map}')
            pg.context.close()

    # the wrong try (L3, 2x2): a piece dropped on another slot slides to the board edge; its own slot pulses
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=2)
    keys = ['tl', 'tr', 'bl', 'br']
    label = pg.locator('.dtray .ditem:not(.empty)').first.get_attribute('aria-label')
    piece = pg.locator(f'.ditem[aria-label="{label}"]')   # pinned by its label (a .first locator would move on to the next piece)
    own = keys[int(label.split()[-1]) - 1]
    wrong = keys[(keys.index(own) + 3) % 4]
    drag(pg, piece, pg.locator(f'[data-target="{wrong}"]')); pg.wait_for_timeout(250)
    pulsing = pg.locator(f'.pz-slot.pulse[data-target="{own}"]').count() == 1
    pg.wait_for_timeout(450)
    s.shot(pg, f'{GAME}-wrong-ipadL')
    board = pg.locator('.pz-board').bounding_box(); pb = piece.bounding_box()
    cx, cy = pb['x'] + pb['width'] / 2, pb['y'] + pb['height'] / 2
    outside = not (board['x'] < cx < board['x'] + board['width'] and board['y'] < cy < board['y'] + board['height'])
    tray = pg.locator('.dtray').bounding_box()
    check(piece.count() == 1 and outside and cy < tray['y'] + 10, f'wrong try: the piece rests at the board edge ({cx:.0f},{cy:.0f}), outside the board and the tray')
    check(pulsing, f'wrong try: its own slot ({own}) pulses')
    check(pg.locator('.dgame.done').count() == 0, 'wrong try: the round goes on')
    drag(pg, piece, pg.locator(f'[data-target="{own}"]')); pg.wait_for_timeout(500)
    check(piece.count() == 0, 'the piece can then be placed from the board edge')
    s.solve_round(pg)
    pg.wait_for_timeout(700)
    alive = pg.evaluate("() => [...document.querySelectorAll('.pz-board.done .pz-act')].some((g) => g.getAnimations().length > 0)")
    check(pg.locator('.pz-board.done').count() == 1 and alive, f'payoff: seams vanish and the picture comes alive ({alive})')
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
