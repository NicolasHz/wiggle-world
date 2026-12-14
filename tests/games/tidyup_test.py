"""Play-through for src/games/tidyup.js (Tidy Up with Pond Clean-up rounds), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: room and pond rounds alternate (a fresh page starts with the room); containers per level (2, 2, 3, 3);
things per round (4, 6, 6, 8); a room container shows an example on levels 1-3 and none on level 4, and the example is not among
the things to tidy; the pond has a fish bowl and a bin, and a nest from level 3.
And: a wrong drop runs the ladder; a container's picture changes to the last thing put in; Puppy lies down on the rug after a
room round; the murky pond clears and fish jump after a pond round; the next run starts with a pond round.
Run: cd tests/games && python3 tidyup_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'tidyup', 4
BOXES, THINGS = [2, 2, 3, 3], [4, 6, 6, 8]
STATE = """() => ({ pond: !!document.querySelector('.tdy-pond'), boxes: [...document.querySelectorAll('.tdy-box')].map((e) => [e.dataset.target, e.dataset.show || '']),
  tray: [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map((e) => e.getAttribute('aria-label')) })"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

def rule(lv, i, x):
    p, keys = [], [b[0] for b in x['boxes']]
    if x['pond'] != (i % 2 == 1): p.append('pond round' if x['pond'] else 'room round')
    if len(keys) != BOXES[lv]: p.append(f'{len(keys)} containers')
    if x['pond']:
        if not {'fish', 'junk'} <= set(keys) or ('bank' in keys) != (lv >= 2): p.append(f'pond containers {keys}')
    else:
        shown = [b[1] for b in x['boxes']]
        if lv < 3 and (not all(shown) or set(shown) & set(x['tray'])): p.append(f'examples {shown} tray {x["tray"]}')
        if lv == 3 and any(shown): p.append(f'examples on the top level {shown}')
        if ('food' in keys) != (lv >= 2): p.append(f'room containers {keys}')
    return p

def drag(s, pg, el, to):
    pg.mouse.move(*s._centre(el)); pg.mouse.down(); pg.mouse.move(*s._centre(to), steps=8); pg.wait_for_timeout(60); pg.mouse.up()

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen = s.layout(pg), []
            def on_round(p, i):
                seen.append(p.evaluate(STATE)); lay = s.layout(p)
                if lay: seen[-1]['layout'] = lay
            res = s.play_run(pg, on_round=on_round)
            rec = s.record(pg, GAME)
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(seen) for q in rule(lv, i, x) + x.get('layout', [])]
            if [r['placed'] for r in res['rounds']] != [THINGS[lv]] * 3: probs.append(f'placed {[r["placed"] for r in res["rounds"]]}, expected {THINGS[lv]} each')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # room round: a wrong drop runs the ladder; the picture changes to the last thing put in; Puppy lies down on the rug
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    item = pg.query_selector('.dtray .ditem:not(.empty)'); name = item.get_attribute('aria-label')
    pg.mouse.move(*s._centre(item)); pg.mouse.down(); right = wrong = None
    for t in pg.query_selector_all('[data-target]'):
        pg.mouse.move(*s._centre(t), steps=4); pg.wait_for_timeout(40)
        if t.evaluate("e => e.classList.contains('near')"): right = t
        else: wrong = t
    pg.mouse.move(*s._centre(wrong), steps=4); pg.mouse.up(); pg.wait_for_timeout(700)
    tr = pg.evaluate('() => WW.trace.slice()')
    check('wrong try: the thing comes back, the ladder starts', 'wrong1' in tr and item.evaluate('e => e.isConnected'), f'trace={tr}')
    drag(s, pg, item, right); pg.wait_for_timeout(500)
    check('the container shows the last thing put in', right.get_attribute('data-show') == name, f'{right.get_attribute("data-show")} after {name}')
    s.solve_round(pg); pg.wait_for_timeout(2000)
    nap = pg.evaluate("() => { const e = document.querySelector('.tdy-who'), b = e.getBoundingClientRect(); return { nap: e.classList.contains('nap'), low: b.bottom > innerHeight * 0.75 }; }")
    s.shot(pg, f'{GAME}-nap-ipadL')
    check('payoff (room): Puppy lies down on the rug', nap['nap'] and nap['low'], str(nap))
    # the pond round that follows: murky water, which clears when the round is done, and fish jump
    pg.wait_for_timeout(900); x = pg.evaluate(STATE)
    murk0 = pg.evaluate("() => getComputedStyle(document.querySelector('.tdy-murk')).opacity"); s.shot(pg, f'{GAME}-pond-ipadL')
    s.solve_round(pg); pg.wait_for_timeout(1200)
    murk1 = pg.evaluate("() => getComputedStyle(document.querySelector('.tdy-murk')).opacity"); jump = pg.locator('.tdy-jump').count()
    s.shot(pg, f'{GAME}-pond-done-ipadL')
    check('payoff (pond): the water clears and the fish jump', x['pond'] and murk0 == '1' and float(murk1) < 0.2 and jump == 2, f'murk {murk0} -> {murk1}, jumping fish {jump}')
    # the next run (same page, through the map) starts with a pond round
    s.solve_round(pg) if not pg.locator('.dgame.done').count() else None
    pg.wait_for_timeout(2900); s.solve_round(pg)
    for _ in range(60):
        if not pg.locator('.screen.game').count(): break
        pg.wait_for_timeout(100)
    pg.evaluate("(id) => { location.hash = '#map'; setTimeout(() => { location.hash = '#play=' + id; }, 60); }", GAME); pg.wait_for_timeout(1200)
    check('the next run starts with a pond round', pg.locator('.tdy-pond').count() == 1)
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}')
            s.solve_round(pg); pg.wait_for_timeout(3000); lay = s.layout(pg)     # and the pond round after it
            if lay: check(f'pond layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-pond-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
