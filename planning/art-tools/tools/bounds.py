"""Report objects whose drawing (plus half the outline) leaves the 0..100 box, and critter/vehicle overflow."""
import json
from playwright.sync_api import sync_playwright
JS = r"""
() => {
  const A = window.ART, out = [], host = document.createElement('div');
  document.body.appendChild(host);
  const check = (label, vnode, vb) => {
    preact.render(vnode, host);
    const svg = host.querySelector('svg'); if (!svg) { out.push([label, 'no svg']); return; }
    const b = svg.getBBox();
    const [x0, y0, w, h] = vb;
    const m = 1.8;  // about half an outline
    const bad = b.x < x0 + m - 2 || b.y < y0 + m - 2 || b.x + b.width > x0 + w - m + 2 || b.y + b.height > y0 + h - m + 2;
    if (bad) out.push([label, [b.x, b.y, b.x + b.width, b.y + b.height].map((v) => Math.round(v * 10) / 10)]);
  };
  A.list.forEach((n) => check(n, A.obj[n](), [0, 0, 100, 100]));
  A.kinds.forEach((k) => ['mid', 'big', 'little'].forEach((s) => A.moods.forEach((m) => check(k + ' ' + s + ' ' + m, A.critter(k, { size: s === 'mid' ? undefined : s, mood: m }), [0, -34, 200, 304]))));
  Object.keys(A.vehicles).forEach((v) => { const V = A.vehicles[v]; check('veh ' + v, V.whole(), V.viewBox.split(' ').map(Number)); });
  return out;
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page()
    pg.goto('file://planning/art-tools/preview.html?sec=none')
    pg.wait_for_function('document.title === "done"')
    res = pg.evaluate(JS)
    b.close()
print(json.dumps(res, indent=0))
