"""Screenshot the art preview, one section (or section chunk) per PNG.
usage: python3 shoot.py SECTION[,SECTION] [extra query] [--chunk 900] [--width 1300]
"""
import sys, os, json
from playwright.sync_api import sync_playwright

secs = sys.argv[1] if len(sys.argv) > 1 else 'obj96'
extra = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else ''
chunk = 900
width = 1300
tag = ''
for i, a in enumerate(sys.argv):
    if a == '--chunk': chunk = int(sys.argv[i + 1])
    if a == '--width': width = int(sys.argv[i + 1])
    if a == '--tag': tag = sys.argv[i + 1]
out = 'planning/art-tools/shots'
os.makedirs(out, exist_ok=True)
url = 'file://planning/art-tools/preview.html?sec=' + secs + ('&' + extra if extra else '')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': width, 'height': 900})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
    pg.on('pageerror', lambda e: logs.append('pageerror: ' + str(e)))
    pg.goto(url)
    pg.wait_for_function('document.title === "done"', timeout=20000)
    errs = pg.evaluate('window.__errs')
    h = pg.evaluate('document.body.scrollHeight')
    files = []
    y = 0; n = 0
    name = (tag or secs.replace(',', '_'))
    while y < h:
        hh = min(chunk, h - y)
        f = f'{out}/{name}_{n}.png'
        pg.screenshot(path=f, clip={'x': 0, 'y': y, 'width': width, 'height': hh}, full_page=True)
        files.append(f); y += hh; n += 1
    b.close()
print(json.dumps({'errors': errs, 'console': logs[:20], 'height': h, 'files': files}, indent=1))
