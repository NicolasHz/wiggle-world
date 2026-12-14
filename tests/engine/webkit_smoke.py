"""WebKit (Safari on iPad) smoke test for Wiggle World. Python Playwright, sync API, one page per check.

    python webkit_smoke.py                       # WebKit (needs: python -m playwright install webkit)
    python webkit_smoke.py --browser chromium    # same script on Chrome: proves the script itself, not Safari
    python webkit_smoke.py --quick               # fewer games, landscape only

What it does, with an iPad-like context (Playwright's 'iPad Pro 11' descriptor, viewport overridden, touch, mobile, DSF 2):
  1. map + islands, at 1180x820 and 820x1180: opens every island, pokes it, goes back; collects page errors and console
     errors (the blocked web-font request is ignored). Also checks that a game screen carries no leftover clip-path
     once the wipe is over, and survives a rotation (viewport swap) while a game is open.
  2. full runs of six DropGame games with different layouts (glow probe, as tests/games/ww_test.py), plus a Pop! run;
     each must return to the map by itself.
Input: taps (island, back button, balloons, poke) are REAL touch input, page.touchscreen.tap. Playwright has no touch drag,
so drags are PointerEvents with pointerType 'touch' dispatched on the dragged element (down, 6 moves, up). Those are
untrusted events: they exercise the app's drag code but not the browser's own touch-to-pointer path or its
pointer capture (setPointerCapture on a synthetic id throws and the engine ignores that on purpose).
Prints PASS/FAIL lines; exit code 1 when any FAIL."""
import argparse, os, sys, time
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.environ.get('WW_ROOT', os.path.abspath(os.path.join(HERE, '..', '..')))
URL = f'file://{ROOT}/docs/index.html'
LAND, PORT = (1180, 820), (820, 1180)
DROP_GAMES = ['shapebox', 'yummy', 'snack', 'picnic', 'dressup', 'buildit']   # six different layouts
FONT_NOISE = ('fonts.googleapis', 'fonts.gstatic', 'ERR_NAME_NOT_RESOLVED', 'Failed to load resource', 'due to access control',
              'Origin null is not allowed')   # WebKit refuses the file:// manifest fetch (CORS from origin null); a harness effect of file://, not served over https
POKES = ['.opt', '.acard', '.citem', '.bar', '.spot', '.floater', '.part', '.cakewrap', '.toolbtn.can', '.sky-orb', '.ditem', '.piece', '.garment', '.pop-f']

results = []
def report(ok, name, why=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + ((' :: ' + why) if why and not ok else ''), flush=True)

class Rig:
    def __init__(self, pw, browser):
        self.pw, self.name = pw, browser
        if browser == 'webkit':
            self.browser = pw.webkit.launch()
        else:
            from chrome import chrome, ARGS
            self.browser = pw.chromium.launch(executable_path=chrome(), args=ARGS)
        self.errors = []
        d = dict(pw.devices['iPad Pro 11'])
        d.pop('default_browser_type', None)
        self.dev = d

    def page(self, size, tag):
        kw = dict(self.dev); kw['viewport'] = {'width': size[0], 'height': size[1]}
        kw['screen'] = {'width': size[0], 'height': size[1]}
        ctx = self.browser.new_context(**kw)
        ctx.add_init_script("try{sessionStorage.setItem('ww-nudged','1')}catch(e){}")
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())   # no network: web font blocked
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: self.errors.append(f'{tag}: PAGEERR {e}'))
        def con(m):
            if m.type == 'error' and not any(n in m.text for n in FONT_NOISE): self.errors.append(f'{tag}: console.error {m.text[:160]}')
        pg.on('console', con)
        return pg

    def take_errors(self):
        e, self.errors = self.errors, []
        return e

    def close(self): self.browser.close()

# ---------- touch helpers ----------
def tap(pg, loc_or_box):
    b = loc_or_box.bounding_box() if hasattr(loc_or_box, 'bounding_box') else loc_or_box
    if not b: return False
    pg.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
    return True

PTR = ("(e,a)=>e.dispatchEvent(new PointerEvent(a.t,{bubbles:true,cancelable:true,composed:true,pointerId:7,pointerType:'touch',"
       "isPrimary:true,clientX:a.x,clientY:a.y,button:a.t==='pointermove'?-1:0,buttons:a.t==='pointerup'?0:1,width:20,height:20,pressure:a.t==='pointerup'?0:0.5}))")
def ptr(h, t, x, y): h.evaluate(PTR, {'t': t, 'x': x, 'y': y})
def centre(h):
    b = h.bounding_box()
    return (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2) if b else None

def drag_to_right_target(pg, item):
    """Glow probe: hold the item over each [data-target]; drop where only the right one glows (.near)."""
    c = centre(item)
    if not c: return False
    ptr(item, 'pointerdown', *c)
    chosen = None
    for t in pg.query_selector_all('[data-target]'):
        tc = centre(t)
        if not tc: continue
        for k in range(1, 7):
            ptr(item, 'pointermove', c[0] + (tc[0] - c[0]) * k / 6, c[1] + (tc[1] - c[1]) * k / 6)
        pg.wait_for_timeout(40)
        if t.evaluate("e => e.classList.contains('near')"): chosen = tc; break
    if chosen is None:
        ptr(item, 'pointermove', *c); ptr(item, 'pointerup', *c); pg.wait_for_timeout(120); return False
    ptr(item, 'pointerup', *chosen); pg.wait_for_timeout(420)
    return not item.evaluate('e => e.isConnected')

def solve_round(pg, max_moves=40):
    placed = 0
    for _ in range(max_moves):
        if pg.locator('.dgame.done').count(): break
        items = pg.query_selector_all('.dtray .ditem:not(.empty)')
        if not items or not any(drag_to_right_target(pg, it) for it in items): break
        placed += 1
    return placed

def wait_map(pg, secs):
    t0 = time.time()
    while pg.locator('.screen.game').count() and time.time() - t0 < secs: pg.wait_for_timeout(100)
    return pg.locator('.screen.game').count() == 0, round(time.time() - t0, 1)

def start(rig, size, game, tag):
    pg = rig.page(size, tag)
    pg.goto(f'{URL}#play={game}'); pg.wait_for_timeout(1500)
    return pg

# ---------- checks ----------
def check_map_and_islands(rig, size):
    tag = f'map {size[0]}x{size[1]}'
    pg = rig.page(size, tag)
    pg.goto(URL); pg.wait_for_timeout(1200)
    names = pg.locator('.island').evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))')
    report(len(names) >= 6, f'{tag}: map shows islands ({len(names)})', 'too few islands')
    bad = []
    for nm in names:
        isl = pg.locator(f'.island[aria-label="{nm}"]')
        if not isl.count():
            bad.append(f'{nm}: island missing'); pg.goto(URL); pg.wait_for_timeout(1000); continue
        isl.evaluate("e=>e.scrollIntoView({inline:'center'})"); pg.wait_for_timeout(250)
        tap(pg, isl); pg.wait_for_timeout(1400)
        if not pg.locator('.screen.game').count(): bad.append(f'{nm}: did not open by touch tap'); continue
        clip = pg.evaluate("()=>getComputedStyle(document.querySelector('.screen.game')).clipPath")
        if clip not in ('none', ''): bad.append(f'{nm}: leftover clip-path after wipe: {clip}')
        for sel in POKES:
            if pg.locator(sel).count():
                try: tap(pg, pg.locator(sel).first)
                except Exception as e: bad.append(f'{nm}: poke {sel}: {str(e)[:80]}')
                pg.wait_for_timeout(250); break
        pg.wait_for_timeout(500)
        tap(pg, pg.locator('.backbtn')); pg.wait_for_timeout(1000)
        if pg.locator('.screen.game').count(): bad.append(f'{nm}: back button did not return to the map')
    report(not bad, f'{tag}: every island opens, pokes, goes back ({len(names)})', '; '.join(bad))
    errs = rig.take_errors()
    report(not errs, f'{tag}: no page or console errors', ' | '.join(errs[:4]))
    pg.context.close()

def check_rotation(rig, game='shapebox'):
    tag = f'rotate {game}'
    pg = start(rig, LAND, game, tag)
    ok = pg.locator('.screen.game').count() > 0
    pg.set_viewport_size({'width': PORT[0], 'height': PORT[1]}); pg.wait_for_timeout(700)
    b = pg.evaluate("()=>{const r=document.querySelector('.screen.game').getBoundingClientRect();return [r.width,r.height,innerWidth,innerHeight,getComputedStyle(document.querySelector('.screen.game')).clipPath]}")
    ok = ok and abs(b[0] - b[2]) < 2 and abs(b[1] - b[3]) < 2 and b[4] in ('none', '')
    pg.set_viewport_size({'width': LAND[0], 'height': LAND[1]}); pg.wait_for_timeout(500)
    report(ok and not rig.errors, f'{tag}: game screen fills the viewport after landscape -> portrait -> landscape, no clip left', f'{b} {rig.take_errors()[:2]}')
    rig.take_errors(); pg.context.close()

def check_drop_run(rig, size, game):
    tag = f'run {game} {size[0]}x{size[1]}'
    pg = start(rig, size, game, tag)
    if not pg.locator('.screen.game').count():
        report(False, tag, 'game did not open'); pg.context.close(); return
    if not pg.locator('.dgame').count():
        report(False, tag, 'not a DropGame (no .dgame)'); pg.context.close(); return
    log = []
    for i in range(3):
        pg.wait_for_timeout(500)
        n = solve_round(pg); log.append((n, pg.locator('.dgame.done').count() > 0))
        if i < 2: pg.wait_for_timeout(2700)
    back, secs = wait_map(pg, 7)
    errs = rig.take_errors()
    report(back and not errs and all(d for _, d in log), f'{tag}: 3 rounds {log}, back on map in {secs}s', f'back={back} rounds={log} {errs[:2]}')
    pg.context.close()

def check_pop_run(rig, size):
    tag = f'run pop {size[0]}x{size[1]}'
    pg = start(rig, size, 'pop', tag)
    if not pg.locator('.screen.game').count():
        report(False, tag, 'game did not open'); pg.context.close(); return
    taps, t0 = 0, time.time()
    while pg.locator('.screen.game').count() and time.time() - t0 < 120:
        for f in pg.query_selector_all('.pop-f:not(.pop-away)'):
            b = f.bounding_box()
            # fully on screen only (the game keeps balloons 120 px clear of the back button itself)
            if b and b['y'] > 20 and b['y'] + b['height'] < size[1] - 20:
                tap(pg, b); taps += 1; break
        pg.wait_for_timeout(450)
    back, secs = wait_map(pg, 3)
    errs = rig.take_errors()
    report(back and not errs, f'{tag}: {taps} touch taps, back on map after {round(time.time() - t0)}s', f'back={back} taps={taps} {errs[:2]}')
    pg.context.close()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--browser', default='webkit', choices=['webkit', 'chromium'])
    ap.add_argument('--quick', action='store_true')
    a = ap.parse_args()
    with sync_playwright() as pw:
        try: rig = Rig(pw, a.browser)
        except Exception as e:
            print(f'FAIL launch {a.browser}: {str(e)[:300]}'); sys.exit(1)
        print(f'engine: {a.browser} {rig.browser.version}; context: iPad Pro 11 descriptor, DSF 2, touch, mobile', flush=True)
        try:
            for size in ([LAND] if a.quick else [LAND, PORT]): check_map_and_islands(rig, size)
            check_rotation(rig)
            for g in (DROP_GAMES[:3] if a.quick else DROP_GAMES): check_drop_run(rig, LAND, g)
            check_pop_run(rig, LAND)
            if not a.quick:
                for g in DROP_GAMES[:3]: check_drop_run(rig, PORT, g)
                check_pop_run(rig, PORT)
        finally:
            rig.close()
    bad = results.count(False)
    print(f'{results.count(True)} passed, {bad} failed')
    sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
