"""Play-through for src/games/yummy.js (Yummy!), modelled on colortrain_test.py (release1-plan.md DoD 8).
Every level at 1180x820 and 390x844 with zero page errors; level 1 and top-level screenshots at 1180x820, 820x1180, 844x390.
Game checks, every round: the animals per level (bunny and monkey on level 1; three, three, four, three after that), the foods
(one each; a spare food and the basket on level 3; five foods on level 5), every food has its eater on screen except the spare.
And: a wrong drop makes the animal turn away and runs the ladder; a right drop is munched; two clean runs move the level up.
Run: cd tests/games && python3 yummy_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'yummy', 5
EATS = {'bunny': ['carrot', 'lettuce'], 'monkey': ['banana'], 'kitty': ['fish', 'milk'], 'mouse': ['cheese', 'cheeseWedge'], 'puppy': ['bone']}
ANIMALS = [2, 3, 3, 4, 3]
STATE = """() => ({ who: [...document.querySelectorAll('.yum-who')].map((e) => e.dataset.who), basket: !!document.querySelector('.yum-basket'),
  tray: [...document.querySelectorAll('.dtray .ditem:not(.empty)')].map((e) => e.getAttribute('aria-label')) })"""
fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

def rule(lv, x, i=1):
    p = []
    if len(x['who']) != ANIMALS[lv]: p.append(f'{len(x["who"])} animals')
    if lv == 0 and set(x['who']) != {'bunny', 'monkey'}: p.append(f'level 1 animals {x["who"]}')
    if x['basket'] != (lv == 2): p.append('basket ' + ('missing' if lv == 2 else 'shown'))
    wanted = [f for k in x['who'] for f in (EATS[k] if lv == 4 else EATS[k][:1])]
    spare = [f for f in x['tray'] if f not in wanted]
    if lv != 2 and spare: p.append(f'food for nobody {spare}')
    if lv == 2 and x['tray'] and (x['tray'][0] in spare) != (i == 0): p.append('the spare food is first in the tray' if i else 'first round of the run: the spare food is not first (the first-round hand must show the basket)')
    if lv == 4 and len(wanted) != 5: p.append(f'{len(wanted)} foods at the top level')
    return p

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv)
            layout, seen = s.layout(pg), []
            def on_round(p, i): seen.append(p.evaluate(STATE))
            res = s.play_run(pg, on_round=on_round)
            rec = s.record(pg, GAME)
            probs = [f'round {i + 1}: {q}' for i, x in enumerate(seen) for q in rule(lv, x, i)]
            orders = [','.join(x['who']) for x in seen]
            if any(a == b for a, b in zip(orders, orders[1:])): probs.append(f'same animals in the same places twice {orders}')
            ok = res['back_on_map'] and all(r['done'] for r in res['rounds']) and not layout and not probs and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'{res} saved={rec} layout={layout or "ok"} rule={probs or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                s.again(pg, GAME); res2 = s.play_run(pg); rec2 = s.record(pg, GAME)
                check(f'two clean runs in a row {vp}', res2['back_on_map'] and rec2['lv'] == 1 and rec2['streak'] == 0, f'saved={rec2}')
            pg.context.close()

    # wrong try: carrot to the monkey -> the monkey turns away, the carrot comes back, the try is counted; then the right drop is munched
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0); pg.wait_for_timeout(400)
    pg.evaluate('() => { WW.tracing = true; WW.trace.length = 0; }')
    carrot = pg.query_selector('.dtray .ditem[aria-label="carrot"]'); monkey = pg.query_selector('[data-target="monkey"]'); bunny = pg.query_selector('[data-target="bunny"]')
    def drag(el, to):
        pg.mouse.move(*s._centre(el)); pg.mouse.down(); pg.mouse.move(*s._centre(to), steps=8); pg.wait_for_timeout(60); pg.mouse.up()
    drag(carrot, monkey); pg.wait_for_timeout(250)
    no = pg.locator('[data-target="monkey"] .yum-body.no').count(); pg.wait_for_timeout(600)
    tr = pg.evaluate('() => WW.trace.slice()')
    check('wrong try: the animal turns away, the food comes back', no == 1 and 'wrong1' in tr and carrot.evaluate('e => e.isConnected'), f'no={no} trace={tr}')
    pg.wait_for_timeout(700); drag(carrot, bunny); pg.wait_for_timeout(450)
    eat = pg.locator('[data-target="bunny"] .yum-bite').count(); fed = bunny.get_attribute('data-fed')
    s.shot(pg, f'{GAME}-eat-ipadL')
    check('right: the animal munches its food', eat == 1 and fed == '1', f'bite={eat} fed={fed}')
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, 2, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv); lay = s.layout(pg)
            if lay: check(f'layout {name} L{lv + 1}', False, lay)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
print('RESULT:', 'PASS' if not fails and not s.errors else f'FAIL {fails}')
sys.exit(1 if fails or s.errors else 0)
