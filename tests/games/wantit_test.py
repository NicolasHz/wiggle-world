"""Play-through for src/games/wantit.js (What Do I Want?): release1-plan.md DoD 8.
A DropGame game (layout 'give'), so the harness's glow-probe solver plays every level: only the right choice makes the friend glow.
Also checks, every round: the number of choices; different kinds (levels 1-2) or one kind (levels 3 and 5); the wish is among the
choices exactly once; the grey wish (level 5); the hall scene for item rounds; the garden rounds at level 4 (three plants in a soil
bed, the basket shows one of them, never beet with turnip, the garden backdrop). And: the wrong-try ladder counted per round (tilt,
the hand on the 2nd wrong try, wrong choices fade on the 3rd while the friend stays bright); a tap gives a choice in item rounds but
never pulls a plant; two clean runs move the level up; sizes and margins. Screenshots: levels 1, 4 and 5 at 1180x820, 820x1180, 844x390.
Run: cd tests/games && python3 wantit_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'wantit', 5
KIND = {'beanie': 'hat', 'sunHat': 'hat', 'cap': 'hat', 'boots': 'feet', 'shoes': 'feet', 'sandals': 'feet', 'ball': 'toy', 'teddy': 'toy',
        'balloon': 'toy', 'glasses': 'eyes', 'mittens': 'hands', 'banana': 'food', 'apple': 'food', 'cookie': 'food', 'umbrella': 'rain'}
STATE = """() => { const tray = [...document.querySelectorAll('.dtray .ditem:not(.empty) .want-it')].map((e) => e.dataset.name);
  const wish = document.querySelector('.want-wish'), basket = document.querySelector('.want-basket'), bg = document.querySelector('.scenebg svg');
  return { tray, wish: wish ? wish.dataset.name : null, grey: wish ? wish.dataset.grey : null, garden: !!document.querySelector('.want-garden'),
    basket: basket ? basket.dataset.name : null, veg: document.querySelectorAll('.dtray .want-veg').length, soil: !!document.querySelector('.dtray.want-soil'),
    scene: bg ? bg.getAttribute('class') : '', gardenBg: !!document.querySelector('.want-bg .scene-garden'), done: !!document.querySelector('.dgame.done') }; }"""

def st(pg): return pg.evaluate(STATE)

def rule(lv, x):
    """The level's rule for one round; returns a list of problems."""
    p = []
    if lv == 3:
        if not (x['garden'] and x['soil'] and x['gardenBg'] and x['veg'] == 3 and len(x['tray']) == 3): p.append('no garden round')
        if x['tray'].count(x['basket']) != 1: p.append('basket vegetable not among the plants once')
        if x['wish'] != x['basket']: p.append(f'garden: the thought bubble shows {x["wish"]}, not the wanted vegetable')
        if 'beet' in x['tray'] and 'turnip' in x['tray']: p.append('beet and turnip together')
        return p
    n = 2 if lv == 0 else 3
    if x['garden'] or 'scene-hall' not in x['scene']: p.append('not a hall item round')
    if len(x['tray']) != n: p.append(f'{len(x["tray"])} choices, want {n}')
    if x['tray'].count(x['wish']) != 1: p.append('wish not among the choices once')
    kinds = {KIND[t] for t in x['tray']}
    if lv in (0, 1) and len(kinds) != n: p.append('choices share a kind')
    if lv in (2, 4) and (len(kinds) != 1 or len(set(x['tray'])) != 3): p.append('choices not three shapes of one kind')
    if x['grey'] != ('1' if lv == 4 else '0'): p.append('wish grey state wrong')
    return p

def drag(pg, el, to):
    b, t = el.bounding_box(), to.bounding_box()
    pg.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); pg.mouse.down()
    pg.mouse.move(t['x'] + t['width'] / 2, t['y'] + t['height'] / 2, steps=8); pg.wait_for_timeout(60); pg.mouse.up()

def tap(pg, el):
    b = el.bounding_box(); pg.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)

def reopen(pg, game):
    """From the map, open the game again through the shell's #play route (a hash change, no reload)."""
    pg.evaluate("(id) => { location.hash = '#map'; setTimeout(() => { location.hash = '#play=' + id; }, 60); }", game)
    pg.wait_for_timeout(700)

fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv, wait=600)
            rounds = []
            def on_round(p, i):
                p.wait_for_timeout(700); x = st(p); rounds.append(x)
                if i == 0: rounds.append({'layout': s.layout(p)})
            res = s.play_run(pg, on_round=on_round)
            rec = s.record(pg, GAME)
            lay = [r['layout'] for r in rounds if 'layout' in r][0]
            per = [r for r in rounds if 'layout' not in r]
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(per) for q in rule(lv, x)]
            wishes = [x['basket'] if lv == 3 else x['wish'] for x in per]
            if any(a == b for a, b in zip(wishes, wishes[1:])): probs.append(f'same wish twice in a row {wishes}')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not probs and not lay and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} wishes={wishes} rule={probs or "ok"} saved={rec} layout={lay or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                reopen(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                stored = pg.evaluate("() => JSON.parse(localStorage.getItem('ww-mastery') || '{}').wantit || null")
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0 and stored and stored['lv'] == 1, f'saved={rec2} stored={stored}')
            pg.context.close()

    # the wrong-try ladder, counted per round: two different wrong choices bring the hand; a third fades the wrong ones
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=1, wait=600); pg.wait_for_timeout(1500)
    who = pg.query_selector('[data-target]'); items = pg.query_selector_all('.dtray .ditem:not(.empty)')
    wish = st(pg)['wish']; names = [e.eval_on_selector('.want-it', 'e => e.dataset.name') for e in items]
    right = items[names.index(wish)]; wrong = [e for e, n in zip(items, names) if n != wish]
    drag(pg, wrong[0], who); pg.wait_for_timeout(200); huh = pg.locator('.want-who.huh').count()
    pg.wait_for_timeout(700); back = wrong[0].evaluate('e => e.isConnected && !e.style.transform')
    check('wrong 1: tilt, item back in the tray', huh == 1 and back and not st(pg)['done'], f'huh={huh} back={back}')
    drag(pg, wrong[1], who); pg.wait_for_timeout(1000); hand = pg.locator('.hinthand').count()
    check('wrong 2 (another item): the hand shows the right one', hand >= 1, f'hand={hand}')
    pg.wait_for_timeout(1400)
    drag(pg, wrong[0], who); pg.wait_for_timeout(600)
    faded = [e.evaluate("e => e.hasAttribute('data-faded')") for e in wrong]; rf = right.evaluate("e => e.hasAttribute('data-faded')")
    op = who.evaluate('e => getComputedStyle(e).opacity')
    check('wrong 3: wrong choices fade, the friend stays bright', all(faded) and not rf and op == '1', f'faded={faded} right={rf} friend opacity={op}')
    tap(pg, right); pg.wait_for_timeout(500)
    check('a tap gives the right choice', st(pg)['done'])
    pg.context.close()

    # garden rounds: a tap does not pull a plant; a drag up into the basket does
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=3, wait=600); pg.wait_for_timeout(1500)
    x = st(pg); items = pg.query_selector_all('.dtray .ditem:not(.empty)')
    names = [e.eval_on_selector('.want-it', 'e => e.dataset.name') for e in items]; right = items[names.index(x['basket'])]
    tap(pg, right); pg.wait_for_timeout(500); tapped = st(pg)['done']
    drag(pg, right, pg.query_selector('[data-target]')); pg.wait_for_timeout(500); pulled = st(pg)['done']
    check('garden: a tap never pulls a plant, a drag does', not tapped and pulled, f'tap done={tapped} drag done={pulled}')
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, 3, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv, wait=600); pg.wait_for_timeout(1300)
            lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
sys.exit(1 if fails or s.errors else 0)
