"""Play-through for src/games/musicbars.js (Music Bars: a toy, no levels, no end; the child leaves with the back button).
At 1180x820 and 390x844 (the DoD viewports) plus 820x1180 and 844x390:
  - opens through #play=musicbars with zero page errors
  - a tap on each bar plays that bar's note (sfx.note spy) and Bunny dances
  - a swipe across all 8 bars plays them in order (tap or swipe, educator.md game 3)
  - the star plays the tune with the bars lighting up; Bunny dances along
  - layout: nothing interactive in the 112 px back-button corner or the bottom 48 px, bars and star big enough, no text
  - the back button returns to the map; the island is on the map and the old `music` island is gone
Screenshots (shots/): musicbars-L1-<vp> (the toy) and musicbars-tune-<vp> (bars lit during the tune).
Run: cd tests/games && python3 musicbars_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME = 'musicbars'
SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]
TUNE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]
SPY = """() => { window.__notes = []; const o = WW.sfx.note; WW.sfx.note = (f) => { window.__notes.push(f); return o(f); }; }"""
LAYOUT = """() => { const W = innerWidth, H = innerHeight, out = [], r = (e) => e.getBoundingClientRect();
  document.querySelectorAll('.mb-bar, .mb-star, .mb-bunny').forEach((e) => { const b = r(e), n = e.className.split(' ')[0];
    if (b.bottom > H - 48 + 1) out.push(n + ' within 48 px of the bottom');
    if (b.left < 112 && b.top < 112) out.push(n + ' in the back-button corner');
    if (b.right > W + 1 || b.left < -1 || b.top < -1) out.push(n + ' off screen'); });
  document.querySelectorAll('.mb-bar').forEach((e) => { const b = r(e); if (Math.max(b.width, b.height) < 96 || Math.min(b.width, b.height) < 36) out.push('bar too small ' + (b.width | 0) + 'x' + (b.height | 0)); });
  const s = document.querySelector('.mb-star'); if (!s || r(s).width < 88) out.push('star button under 88 px');
  return out; }"""

def centre(pg, sel, i=0):
    b = pg.locator(sel).nth(i).bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

def notes(pg): return pg.evaluate('() => window.__notes.map((f) => [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5].indexOf(f))')

fails = []
def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok: fails.append(what)

with Session() as s:
    for name in ('ipadL', 'phoneP', 'ipadP', 'phoneL'):
        vp = VIEWPORTS[name]
        pg = s.open(GAME, vp)
        pg.evaluate(SPY)
        check(pg.locator('.mb-bar').count() == 8 and pg.locator('.mb-star').count() == 1, f'{name}: 8 bars and a star button')
        problems = pg.evaluate(LAYOUT) + s.layout(pg)
        check(not problems, f'{name}: layout {problems or "ok"}')
        if name in ('ipadL', 'ipadP', 'phoneL'): s.shot(pg, f'{GAME}-L1-{name}')
        # taps: each bar plays its own note, and Bunny dances
        danced = 0
        for i in range(8):
            pg.mouse.click(*centre(pg, '.mb-bar', i)); pg.wait_for_timeout(60)
            danced += pg.evaluate("() => document.querySelector('.mb-bunny').getAnimations().length > 0")
            pg.wait_for_timeout(200)
        n = notes(pg)
        check(n == list(range(8)), f'{name}: a tap on each bar plays its note {n}')
        check(danced == 8, f'{name}: Bunny dances on every note ({danced}/8)')
        # a swipe across the bars plays every bar once, in order
        pg.evaluate('() => { window.__notes = []; }')
        a, b = centre(pg, '.mb-bar', 0), centre(pg, '.mb-bar', 7)
        pg.mouse.move(*a); pg.mouse.down(); pg.mouse.move(*b, steps=40); pg.mouse.up(); pg.wait_for_timeout(300)
        n = notes(pg)
        check(n == list(range(8)), f'{name}: a swipe plays the bars in order {n}')
        # a tap in the gap between two bars still plays one of them (no dead taps)
        pg.evaluate('() => { window.__notes = []; }')
        b2, b3 = pg.locator('.mb-bar').nth(2).bounding_box(), pg.locator('.mb-bar').nth(3).bounding_box()
        port = b2['width'] > b2['height']
        gx, gy = ((b2['x'] + b2['width'] / 2, (b2['y'] + b3['y'] + b3['height']) / 2) if port else ((b2['x'] + b2['width'] + b3['x']) / 2, b3['y'] + b3['height'] / 2))
        pg.mouse.click(gx, gy); pg.wait_for_timeout(150)
        n = notes(pg)
        check(len(n) == 1 and n[0] in (2, 3), f'{name}: a tap between two bars plays one of them {n}')
        # the star plays the tune; the bars light up in turn
        pg.wait_for_timeout(700); pg.evaluate('() => { window.__notes = []; }')
        pg.mouse.click(*centre(pg, '.mb-star'))
        lit, on, shot = set(), False, False
        for k in range(40):
            pg.wait_for_timeout(200)
            on = on or pg.locator('.mb-star.on').count() > 0
            for i in range(8):
                if pg.locator('.mb-bar').nth(i).evaluate("e => e.classList.contains('lit')"): lit.add(i)
            if not shot and k >= 4 and 4 in lit and pg.locator('.mb-bar.lit').count() and name in ('ipadL', 'ipadP', 'phoneL'):
                s.shot(pg, f'{GAME}-tune-{name}'); shot = True
        n = notes(pg)
        check(n == TUNE, f'{name}: the star plays the tune {n}')
        check(lit == {0, 1, 2, 3, 4, 5} and on, f'{name}: bars light up during the tune {sorted(lit)}, star glows {on}')
        check(pg.locator('.mb-star.on').count() == 0 and pg.locator('.mb-bar.lit').count() == 0, f'{name}: lights off after the tune')
        # back to the map
        pg.locator('.backbtn').click(); pg.wait_for_timeout(900)
        check(pg.locator('.screen.game').count() == 0, f'{name}: the back button returns to the map')
        on_map = pg.evaluate("() => [!!document.querySelector('.island[data-id=\"musicbars\"]'), !!document.querySelector('.island[data-id=\"music\"]')]")
        check(on_map == [True, False], f'{name}: island on the map, old music island gone {on_map}')
        pg.context.close()
    print('page errors:', s.errors or 'none')
    if s.errors: fails.append('page errors')
print(f'{GAME}: {"PASS" if not fails else "FAIL"} ({len(fails)} failures)')
sys.exit(1 if fails else 0)
