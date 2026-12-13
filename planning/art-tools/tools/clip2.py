"""Pixel clip test for critters (all kinds x sizes x moods, plus outfits), Wiggles and Build It whole views."""
import json
from playwright.sync_api import sync_playwright
from PIL import Image
HTML = """<!doctype html><html><head><style>body{margin:0;background:#fff}#g{display:grid;grid-template-columns:repeat(12,150px)}
.c{width:150px;height:200px;display:flex;align-items:center;justify-content:center}.c svg{width:100px;height:152px;overflow:visible}
.c.w svg{width:100px;height:100px}.c.v svg{width:120px;height:80px}.c.h svg{width:120px;height:96px}</style></head><body><div id="g"></div>
<script src="file://node_modules/preact/dist/preact.min.umd.js"></script>
<script src="file://node_modules/preact/hooks/dist/hooks.umd.js"></script>
<script src="file://node_modules/htm/dist/htm.umd.js"></script>
<script src="file://src/art.js"></script>
<script>const html=htm.bind(preact.h);const A=ART;const items=[];
const outfits=[{head:'party hat',neck:'bow tie',hand:'balloon'},['beanie','scarf','boots'],['sunHat','sunglasses','tshirt','sandals'],['crown','bowTie','dress','shoes'],['cap','coat','mittens','pants','boots'],['partyHat','shirt','socks'],[{n:'beanie',size:'big'}],[{n:'sunHat',size:'big'}]];
A.kinds.forEach((k)=>['mid','big','little'].forEach((s)=>{A.moods.forEach((m)=>items.push(['c',k+' '+s+' '+m,A.critter(k,{size:s==='mid'?undefined:s,mood:m})]));outfits.forEach((w,i)=>items.push(['c',k+' '+s+' outfit'+i,A.critter(k,{size:s==='mid'?undefined:s,mood:'open',worn:w})]));}));
['bunny','cat','antenna','round','horns',null].forEach((e)=>['happy','open','silly'].forEach((m)=>items.push(['c w','wiggle '+e+' '+m,A.wiggle('#3a9dff',{ears:e,mood:m})])));
Object.keys(A.vehicles).forEach((v)=>items.push(['c '+(v==='house'?'h':'v'),'build '+v,A.vehicles[v].whole()]));
window.__names=items.map((x)=>[x[0],x[1]]);
preact.render(html`${items.map((x)=>html`<div class=${x[0]}>${x[2]}</div>`)}`,document.getElementById('g'));document.title='done';</script></body></html>"""
open('/tmp/clip2.html', 'w').write(HTML)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1800, 'height': 900})
    pg.goto('file:///tmp/clip2.html'); pg.wait_for_function('document.title==="done"')
    names = pg.evaluate('window.__names')
    rects = pg.evaluate('[...document.querySelectorAll(".c svg")].map((s)=>{const r=s.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})')
    pg.screenshot(path='/tmp/clip2.png', full_page=True)
    b.close()
im = Image.open('/tmp/clip2.png').convert('RGB'); px = im.load()
bad = []
for i, (cls, n) in enumerate(names):
    cx, cy = (i % 12) * 150, (i // 12) * 200
    x0, y0, w, h = rects[i]
    over = 0
    for y in range(cy, cy + 200):
        for x in range(cx, cx + 150):
            if x0 - 0.5 <= x < x0 + w + 0.5 and y0 - 0.5 <= y < y0 + h + 0.5: continue
            r, g, b_ = px[x, y]
            if r < 240 or g < 240 or b_ < 240: over += 1
    if over > 2: bad.append((n, over))
print(len(names), 'drawn;', json.dumps(bad))
