"""Silhouette test: every object drawn with shadow: true must contain only ink and background pixels
(antialiased blends of the two are allowed). Reports objects with stray colour."""
import json
from playwright.sync_api import sync_playwright
from PIL import Image
HTML = """<!doctype html><html><head><style>body{margin:0;background:#fff}#g{display:grid;grid-template-columns:repeat(10,120px)}
.c{width:120px;height:120px;display:flex;align-items:center;justify-content:center}.c svg{width:100px;height:100px}</style></head><body><div id="g"></div>
<script src="file://node_modules/preact/dist/preact.min.umd.js"></script>
<script src="file://node_modules/preact/hooks/dist/hooks.umd.js"></script>
<script src="file://node_modules/htm/dist/htm.umd.js"></script>
<script src="file://src/art.js"></script>
<script>const html=htm.bind(preact.h);const A=ART;preact.render(html`${A.list.map((n)=>html`<div class="c">${A.obj[n]({shadow:true})}</div>`)}`,document.getElementById('g'));document.title='done';</script></body></html>"""
open('/tmp/sil.html', 'w').write(HTML)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1200, 'height': 900})
    pg.goto('file:///tmp/sil.html'); pg.wait_for_function('document.title==="done"')
    names = pg.evaluate('ART.list'); pg.screenshot(path='/tmp/sil.png', full_page=True); b.close()
im = Image.open('/tmp/sil.png').convert('RGB'); px = im.load()
INK = (0x2b, 0x21, 0x40)
bad = []
for i, n in enumerate(names):
    cx, cy = (i % 10) * 120, (i // 10) * 120
    stray = 0
    for y in range(cy, cy + 120):
        for x in range(cx, cx + 120):
            r, g, b_ = px[x, y]
            # distance from the white-to-ink line
            t = (255 - g) / (255 - INK[1]) if g < 255 else 0
            er, eb = 255 + (INK[0] - 255) * t, 255 + (INK[2] - 255) * t
            if abs(r - er) > 14 or abs(b_ - eb) > 14: stray += 1
    if stray > 3: bad.append((n, stray))
print(len(names), 'silhouettes;', json.dumps(bad))
