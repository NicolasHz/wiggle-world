"""Play-through for src/games/fingerpaint.js (Finger Paint: a toy, no levels, no end; the child leaves with the back button).
At 1180x820 and 390x844 (the DoD viewports) plus 820x1180 and 844x390:
  - opens through #play=fingerpaint with zero page errors; 5 paint pots (red, yellow, blue, green, rainbow) and a bin
  - a stroke on the easel page paints (canvas pixels) and plays soft xylophone notes (WW.xylo spy)
  - a tap on a pot picks its colour: the pot stands up (.on) and the next stroke is that colour
  - the bin: the first tap only shakes it (the picture stays); a second tap within 2.5 s clears the page;
    a second tap after 2.5 s only shakes it again
  - layout: nothing interactive in the 112 px back-button corner or the bottom 48 px, pots and bin big enough, no text
  - the back button returns to the map; the island is on the map and the old `paint` island is gone
Screenshots (shots/): fingerpaint-L1-<vp> (the toy, with a painted page) at ipadL, ipadP, phoneL.
Run: cd tests/games && python3 fingerpaint_test.py"""
import sys
from ww_test import Session, VIEWPORTS
GAME = 'fingerpaint'
SPY = """() => { window.__notes = []; const o = WW.xylo; WW.xylo = (f, v) => { window.__notes.push(f); return o(f, v); }; }"""
PIXELS = """() => { const c = document.querySelector('.fp-page canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++; return n; }"""
COLOUR_AT = """([fx, fy]) => { const c = document.querySelector('.fp-page canvas'); const d = c.getContext('2d').getImageData(Math.round(c.width * fx), Math.round(c.height * fy), 1, 1).data; return [d[0], d[1], d[2], d[3]]; }"""
LAYOUT = """() => { const W = innerWidth, H = innerHeight, out = [], r = (e) => e.getBoundingClientRect();
  document.querySelectorAll('.fp-pot, .fp-bin, .fp-page').forEach((e) => { const b = r(e), n = e.className.split(' ')[0];
    if (b.bottom > H - 48 + 1) out.push(n + ' within 48 px of the bottom');
    if (b.left < 112 && b.top < 112) out.push(n + ' in the back-button corner');
    if (b.right > W + 1 || b.left < -1 || b.top < -1) out.push(n + ' off screen'); });
  document.querySelectorAll('.fp-pot, .fp-bin').forEach((e) => { const b = r(e); if (Math.min(b.width, b.height) < 63) out.push('control under 64 px'); });
  const p = r(document.querySelector('.fp-page')); if (p.width < 240 || p.height < 180) out.push('page too small ' + (p.width | 0) + 'x' + (p.height | 0));
  return out; }"""
fails = []
def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok: fails.append(what)

def stroke(pg, a, b, steps=24):
    box = pg.locator('.fp-page').bounding_box()
    at = lambda f: (box['x'] + box['width'] * f[0], box['y'] + box['height'] * f[1])
    pg.mouse.move(*at(a)); pg.mouse.down(); pg.mouse.move(*at(b), steps=steps); pg.mouse.up()

def tap(pg, sel, i=0):
    b = pg.locator(sel).nth(i).bounding_box(); pg.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)

with Session() as s:
    for name in ('ipadL', 'phoneP', 'ipadP', 'phoneL'):
        pg = s.open(GAME, VIEWPORTS[name])
        pg.evaluate(SPY)
        check(pg.locator('.fp-pot').count() == 5 and pg.locator('.fp-bin').count() == 1 and pg.locator('.fp-page canvas').count() == 1, f'{name}: 5 pots, a bin and a page')
        problems = pg.evaluate(LAYOUT) + s.layout(pg)
        check(not problems, f'{name}: layout {problems or "ok"}')
        check(pg.locator('.fp-pot').nth(4).evaluate("e => e.classList.contains('on')"), f'{name}: rainbow is picked at the start')
        # a stroke paints and plays notes
        stroke(pg, (0.2, 0.7), (0.8, 0.3), steps=30); pg.wait_for_timeout(200)
        px, notes = pg.evaluate(PIXELS), pg.evaluate('() => window.__notes.length')
        check(px > 50 and notes >= 1, f'{name}: a stroke paints ({px} px) and plays notes ({notes})')
        # pick red: the pot stands up, the next stroke is red
        tap(pg, '.fp-pot', 0); pg.wait_for_timeout(250)
        on = [pg.locator('.fp-pot').nth(i).evaluate("e => e.classList.contains('on')") for i in range(5)]
        check(on == [True, False, False, False, False], f'{name}: a tap on the red pot picks red {on}')
        stroke(pg, (0.15, 0.2), (0.45, 0.2), steps=12); pg.wait_for_timeout(150)
        rgba = pg.evaluate(COLOUR_AT, [0.3, 0.2])
        check(rgba[0] > 200 and rgba[1] < 120 and rgba[3] > 200, f'{name}: the stroke is red {rgba}')
        tap(pg, '.fp-pot', 2); pg.wait_for_timeout(200)
        stroke(pg, (0.55, 0.85), (0.85, 0.85), steps=12); pg.wait_for_timeout(150)
        if name in ('ipadL', 'ipadP', 'phoneL'): s.shot(pg, f'{GAME}-L1-{name}')
        # the bin: one tap shakes it only; a second tap within 2.5 s clears the page
        before = pg.evaluate(PIXELS)
        tap(pg, '.fp-bin'); pg.wait_for_timeout(500)
        after1 = pg.evaluate(PIXELS)
        check(after1 == before and pg.locator('.fp-bin.armed').count() == 1, f'{name}: the first bin tap keeps the picture ({after1} px)')
        tap(pg, '.fp-bin'); pg.wait_for_timeout(700)
        check(pg.evaluate(PIXELS) == 0, f'{name}: the second bin tap clears the page')
        # a second tap after the 2.5 s window only shakes the bin again
        stroke(pg, (0.3, 0.5), (0.7, 0.5)); pg.wait_for_timeout(150)
        tap(pg, '.fp-bin'); pg.wait_for_timeout(2800); tap(pg, '.fp-bin'); pg.wait_for_timeout(600)
        check(pg.evaluate(PIXELS) > 50, f'{name}: two bin taps 2.8 s apart do not clear the page')
        # back to the map
        pg.wait_for_timeout(300); pg.locator('.backbtn').click(); pg.wait_for_timeout(900)
        check(pg.locator('.screen.game').count() == 0, f'{name}: the back button returns to the map')
        on_map = pg.evaluate("() => [!!document.querySelector('.island[data-id=\"fingerpaint\"]'), !!document.querySelector('.island[data-id=\"paint\"]')]")
        check(on_map == [True, False], f'{name}: island on the map, old paint island gone {on_map}')
        pg.context.close()
    print('page errors:', s.errors or 'none')
    if s.errors: fails.append('page errors')
print(f'{GAME}: {"PASS" if not fails else "FAIL"} ({len(fails)} failures)')
sys.exit(1 if fails else 0)
