"""Drag layer (added Dec 14 with the owner bug report; expected to FAIL until the fix lands): while a child drags a piece over its target, the piece must be drawn on top of the target.
For every game with draggable pieces: pick up the first piece, hold it over the middle of each target in turn,
and ask the page what is drawn at that point (document.elementFromPoint). It must be the dragged piece.
A screenshot of the first hover goes to /tmp/ww-shots/drag-<id>-<size>.png.
Usage: python3 drag_layer_test.py [WxH ...]   (default: 1180x820 820x1180 844x390)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from chrome import chrome, ARGS

ROOT = os.environ.get('WW_ROOT', os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')))
URL = 'file://' + ROOT + '/docs/index.html'
SHOTS = '/tmp/ww-shots'; os.makedirs(SHOTS, exist_ok=True)
SIZES = sys.argv[1:] or ['1180x820', '820x1180', '844x390']

PROBE = """async ([n]) => {
  const items = [...document.querySelectorAll('.ditem:not(.empty)')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  const targets = [...document.querySelectorAll('[data-target]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  if (!items.length || !targets.length) return null;
  const c = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  return { item: c(items[0]), targets: targets.slice(0, n).map((t) => ({ key: t.getAttribute('data-target'), ...c(t) })) };
}"""
# Scene layers have pointer-events:none, so plain hit-testing skips them and reports the piece as on top even when a
# hole is drawn over it. Turn pointer events on everywhere for the probe, so elementFromPoint follows paint order.
ON_TOP = """([x, y]) => { const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  const e = document.elementFromPoint(x, y); st.remove(); const d = document.querySelector('.ditem.dragging');
  return { ok: !!(d && e && (e === d || d.contains(e))), hit: e ? (e.className && e.className.baseVal != null ? e.className.baseVal : e.className) || e.tagName : null }; }"""

bad, checked, skipped = [], 0, []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome(), args=ARGS)
    for size in SIZES:
        w, h = map(int, size.split('x'))
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("try{sessionStorage.setItem('ww-nudged','1')}catch(e){}")
        pg.goto(URL); pg.wait_for_timeout(800)
        ids = pg.evaluate("() => WW.games().map((g) => g.id).filter((id) => id[0] !== '_')")
        for gid in ids:
            pg.goto('about:blank'); pg.goto(URL + '#play=' + gid); pg.wait_for_timeout(2600)   # past the entry and the first-round demo start
            info = pg.evaluate(PROBE, [4])
            if not info: skipped.append(gid) if size == SIZES[0] else None; continue
            it = info['item']; pg.mouse.move(it['x'], it['y']); pg.mouse.down(); pg.mouse.move(it['x'], it['y'] - 20, steps=3)
            fails = []
            for i, t in enumerate(info['targets']):
                pg.mouse.move(t['x'], t['y'], steps=8); pg.wait_for_timeout(120)
                if i == 0: pg.screenshot(path=f'{SHOTS}/drag-{gid}-{size}.png')
                r = pg.evaluate(ON_TOP, [t['x'], t['y']])
                if not r['ok']: fails.append(f"{t['key']} (on top: {r['hit']})")
            pg.mouse.move(it['x'], it['y'], steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
            checked += 1
            print(f"{gid:12} {size:9} {'PASS' if not fails else 'FAIL under ' + ', '.join(fails)}")
            if fails: bad.append((gid, size))
        if errs: print('page errors:', errs[:3]); bad.append(('page errors', size))
        ctx.close()
    b.close()
print('no draggable pieces (skipped):', ', '.join(skipped) or 'none')
print(f'RESULT: {"PASS" if not bad else "FAIL"} ({checked} game checks, {len(bad)} failing)')
sys.exit(1 if bad else 0)
