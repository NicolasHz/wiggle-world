"""Play-through for src/games/_example.js: the model for every phase-2 game's test (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Run: python3 review/tests/_example_test.py   (after python3 tools/build.py)"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = '_example', 2
fails = []
with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            problems = s.layout(pg)
            res = s.play_run(pg)
            rec = s.record(pg, GAME)   # one clean run: the level stays, the clean streak is 1
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not problems and rec['lv'] == lv and rec['streak'] == 1
            print(f'{GAME} L{lv + 1} {vp}: {"PASS" if ok else "FAIL"} {res} saved={rec} layout={problems or "ok"}')
            if not ok: fails.append((vp, lv))
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                ok2 = res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0
                print(f'{GAME} two clean runs in a row {vp}: {"PASS" if ok2 else "FAIL"} saved={rec2}')
                if not ok2: fails.append((vp, 'two runs'))
            pg.context.close()
    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
sys.exit(1 if fails or s.errors else 0)
