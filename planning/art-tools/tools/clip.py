"""Pixel test: draw every object at 100px with overflow visible in a 160px cell; any non-background pixel
outside the 100px square means the art would be clipped by its viewBox."""
import json, sys
from playwright.sync_api import sync_playwright
from PIL import Image
HTML = """<!doctype html><html><head><style>body{margin:0;background:#fff}#g{display:grid;grid-template-columns:repeat(10,160px)}
.c{width:160px;height:160px;display:flex;align-items:center;justify-content:center}.c svg{width:100px;height:100px;overflow:visible}</style></head><body><div id="g"></div>
<script src="file://node_modules/preact/dist/preact.min.umd.js"></script>
<script src="file://node_modules/preact/hooks/dist/hooks.umd.js"></script>
<script src="file://node_modules/htm/dist/htm.umd.js"></script>
<script src="file://src/art.js"></script>
<script>const html=htm.bind(preact.h);const A=ART;preact.render(html`${A.list.map((n)=>html`<div class="c">${A.obj[n]()}</div>`)}`,document.getElementById('g'));document.title='done';</script></body></html>"""
open('/tmp/clip.html', 'w').write(HTML)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1600, 'height': 900})
    pg.goto('file:///tmp/clip.html'); pg.wait_for_function('document.title==="done"')
    names = pg.evaluate('ART.list')
    pg.screenshot(path='/tmp/clip.png', full_page=True)
    b.close()
im = Image.open('/tmp/clip.png').convert('RGB'); px = im.load()
bad = []
for i, n in enumerate(names):
    cx, cy = (i % 10) * 160, (i // 10) * 160
    over = 0
    for y in range(cy, cy + 160):
        for x in range(cx, cx + 160):
            if cx + 30 <= x < cx + 130 and cy + 30 <= y < cy + 130: continue
            r, g, b_ = px[x, y]
            if r < 245 or g < 245 or b_ < 245: over += 1
    if over: bad.append((n, over))
print(json.dumps(bad))
