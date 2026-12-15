"""Play-through for src/games/dressup.js (Dress Up), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: things in the wardrobe (3, 5, 4, 5, 8); the weather levels (3 and 4) open the door on the sun or the
snow, repaint the window, alternate the weather and offer 1 or 2 things for the other weather; one friend for the whole run.
And: a wrong-weather thing is tried on for a second (the friend puffs or shivers), comes back to the tray and counts as a wrong
try; a tap on a worn thing takes it off; in the free wardrobe a second hat swaps with the first; the friend walks out of the door.
Run: cd tests/games && python3 dressup_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'dressup', 5
SLOT = {'cap': 'head', 'partyHat': 'head', 'crown': 'head', 'sunHat': 'head', 'beanie': 'head', 'glasses': 'eyes', 'scarf': 'neck', 'bowTie': 'neck',
        'tshirt': 'body', 'shirt': 'body', 'dress': 'body', 'coat': 'body', 'pants': 'legs', 'shoes': 'feet', 'sandals': 'feet', 'boots': 'feet', 'socks': 'feet'}
WEAR = {'meadow': {'sunHat', 'tshirt', 'sandals'}, 'snowy': {'beanie', 'coat', 'boots'}}
TRAY = [3, 3, 3, 3, 3]            # on screen at once; the totals are checked through what gets placed
TOTAL = [3, 5, 3, 3, None]        # right things per round (the free wardrobe has no fixed number)
STATE = """() => { const d = document.querySelector('.dru-door'), w = document.querySelector('.dru-who');
  return { who: w.dataset.who, view: d.dataset.view, wall: !!document.querySelector('.dru-wall'), worn: +w.dataset.worn,
    slots: [...document.querySelectorAll('.dru-zone')].map((e) => e.dataset.slot),
    tray: [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map((e) => e.getAttribute('aria-label')) }; }"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

def drag(s, pg, el, to):
    pg.mouse.move(*s._centre(el)); pg.mouse.down(); pg.mouse.move(*s._centre(to), steps=8); pg.wait_for_timeout(60); pg.mouse.up()

def free_round(s, pg):
    """The free wardrobe: put on, each time, the first thing in the tray whose body part is still bare. When every thing on
    show is for a dressed part, swap one (the first): that brings the next thing out of the wardrobe."""
    n = 0
    for _ in range(16):
        if pg.locator('.dgame.done').count(): break
        x = pg.evaluate(STATE); who = pg.query_selector('[data-target]'); els = pg.query_selector_all('.dtray .ditem:not(.empty)')
        if not els: break
        el = next((e for e in els if SLOT[e.get_attribute('aria-label')] not in x['slots']), els[0])
        drag(s, pg, el, who); pg.wait_for_timeout(450); n += 1
    return n

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen = s.layout(pg), []
            if lv < 4: res = s.play_run(pg, on_round=lambda p, i: seen.append(p.evaluate(STATE)))
            else:
                log = []
                for i in range(3):
                    pg.wait_for_timeout(500); seen.append(pg.evaluate(STATE)); n = free_round(s, pg)
                    log.append({'round': i + 1, 'placed': n, 'done': pg.locator('.dgame.done').count() > 0})
                    if i < 2: pg.wait_for_timeout(2700)
                for _ in range(60):
                    if not pg.locator('.screen.game').count(): break
                    pg.wait_for_timeout(100)
                res = {'rounds': log, 'back_on_map': pg.locator('.screen.game').count() == 0}
            rec = s.record(pg, GAME); probs = []
            for i, x in enumerate(seen):
                if len(x['tray']) != 3: probs.append(f'round {i + 1}: {len(x["tray"])} things on show')
                if (x['view'] != '') != (lv in (2, 3)) or x['wall'] != (lv in (2, 3)): probs.append(f'round {i + 1}: weather shown wrongly (door {x["view"]!r}, window {x["wall"]})')
            if len({x['who'] for x in seen}) != 1: probs.append('the friend changed within a run')
            if lv in (2, 3):
                views = [x['view'] for x in seen]
                if any(a == b for a, b in zip(views, views[1:])): probs.append(f'the weather did not change {views}')
            if TOTAL[lv] and [r['placed'] for r in res['rounds']] != [TOTAL[lv]] * 3: probs.append(f'placed {[r["placed"] for r in res["rounds"]]}')
            if lv == 4 and any(not 5 <= r['placed'] <= 8 for r in res['rounds']): probs.append(f'free wardrobe: placed {[r["placed"] for r in res["rounds"]]} (5 body parts, 8 things)')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # weather level: the wardrobe holds the three right things and one for the other weather; that one is tried on and handed back
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=2); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    who = pg.query_selector('[data-target]'); view = pg.evaluate(STATE)['view']; other = 'snowy' if view == 'meadow' else 'meadow'
    first = pg.evaluate(STATE)['tray']
    for _ in range(4):   # put on right things until the other-weather thing is on show
        el = next((e for e in pg.query_selector_all('.dtray .ditem:not(.empty)') if e.get_attribute('aria-label') in WEAR[other]), None)
        if el: break
        s.drag_to_right_target(pg, pg.query_selector('.dtray .ditem:not(.empty)')); pg.wait_for_timeout(200)
    check('weather level: the first thing on show is a right one', first[0] in WEAR[view], f'{first} for {view}')
    name = el.get_attribute('aria-label'); drag(s, pg, el, who); pg.wait_for_timeout(450)
    react = pg.evaluate("() => document.querySelector('.dru-who').className"); hidden = el.evaluate("e => e.style.visibility")
    pg.wait_for_timeout(1400); tr = pg.evaluate('() => WW.trace.slice()')
    back = el.evaluate("e => e.isConnected && e.style.visibility !== 'hidden'")
    want = 'hot' if view == 'meadow' else 'cold'
    check('wrong weather: tried on for a second, the friend reacts, the thing comes back', want in react and hidden == 'hidden' and back and any(t.startswith('wrong') for t in tr), f'{name} in {view}: class={react!r} trace={tr}')
    s.shot(pg, f'{GAME}-weather-ipadL')
    s.solve_round(pg); pg.wait_for_timeout(1700)
    op = pg.evaluate("() => getComputedStyle(document.querySelector('.dru-who')).opacity"); s.shot(pg, f'{GAME}-payoff-ipadL')
    check('payoff: the friend walks out of the open door', pg.locator('.dru-door.open').count() == 1 and float(op) < 1, f'opacity {op}')
    pg.context.close()

    # level 2: the friend is three targets (head, body, feet). A right thing on the wrong part slides back and the right part lights up
    BAND = {'head': 'head', 'eyes': 'head', 'neck': 'body', 'body': 'body', 'legs': 'feet', 'feet': 'feet'}
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=1); pg.wait_for_timeout(300)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    keys = pg.evaluate("() => [...document.querySelectorAll('[data-target]')].map((e) => e.dataset.target)")
    el = pg.query_selector('.dtray .ditem:not(.empty)'); right = BAND[SLOT[el.get_attribute('aria-label')]]; wrong = next(k for k in ('feet', 'head', 'body') if k != right)
    drag(s, pg, el, pg.query_selector(f'[data-target="{wrong}"]')); pg.wait_for_timeout(300)
    lit = pg.evaluate("() => [...document.querySelectorAll('.dru-band.hint')].map((e) => e.dataset.target)"); pg.wait_for_timeout(500)
    tr = pg.evaluate('() => WW.trace.slice()'); x = pg.evaluate(STATE)
    check('level 2: three targets; a right thing on the wrong part slides back and the right part lights up',
          sorted(keys) == ['body', 'feet', 'head'] and lit == [right] and 'wrong1' in tr and x['worn'] == 0 and el.evaluate('e => e.isConnected'), f'targets={keys} {el.get_attribute("aria-label")}: on {wrong}, lit={lit} trace={tr}')
    pg.context.close()

    # a tap on a worn thing takes it off
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=1); pg.wait_for_timeout(300)
    s.drag_to_right_target(pg, pg.query_selector('.dtray .ditem:not(.empty)')); pg.wait_for_timeout(200)
    a = pg.evaluate(STATE); z = pg.query_selector('.dru-zone'); c = s._centre(z); pg.mouse.click(*c); pg.wait_for_timeout(400); b = pg.evaluate(STATE)
    check('a tap on a worn thing takes it off', a['worn'] == 1 and b['worn'] == 0 and len(b['tray']) == 3, f'worn {a["worn"]} -> {b["worn"]}, tray {b["tray"]}')
    pg.context.close()

    # free wardrobe: a second thing for the same body part swaps with the first, which goes back to the wardrobe
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=4); pg.wait_for_timeout(300); who = pg.query_selector('[data-target]'); swapped = None
    for _ in range(10):
        x = pg.evaluate(STATE)
        el = next((e for e in pg.query_selector_all('.dtray .ditem:not(.empty)') if SLOT[e.get_attribute('aria-label')] in x['slots']), None)
        if el:
            name = el.get_attribute('aria-label'); drag(s, pg, el, who); pg.wait_for_timeout(500); y = pg.evaluate(STATE)
            swapped = y['worn'] == x['worn'] and not pg.locator('.dgame.done').count(); break
        drag(s, pg, pg.query_selector('.dtray .ditem:not(.empty)'), who); pg.wait_for_timeout(500)
        if pg.locator('.dgame.done').count(): break
    check('free wardrobe: a second thing for the same body part swaps with the first', swapped is True, f'swapped={swapped}')
    s.shot(pg, f'{GAME}-free-ipadL'); pg.context.close()
    # ... and swapping never hides the rest of the wardrobe: always taking the first thing on show still brings out all eight
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=4); pg.wait_for_timeout(300); who = pg.query_selector('[data-target]'); shown = set()
    for _ in range(12):
        shown |= set(pg.evaluate(STATE)['tray'])
        if pg.locator('.dgame.done').count(): break
        drag(s, pg, pg.query_selector('.dtray .ditem:not(.empty)'), who); pg.wait_for_timeout(450)
    check('free wardrobe: every thing comes out, whatever is swapped', len(shown) == 8 or pg.locator('.dgame.done').count() == 1, f'{len(shown)} of 8 seen: {sorted(shown)}')
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, 2, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
