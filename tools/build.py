"""Builds docs/ (the GitHub Pages site): one self-contained index.html + PWA files.
Usage: npm install && python3 tools/build.py"""
import re, json, base64, hashlib, os, subprocess, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = f'{ROOT}/src', f'{ROOT}/docs'
os.makedirs(OUT, exist_ok=True)
def lib(p): return re.sub(r'//# sourceMappingURL=.*', '', open(f'{ROOT}/node_modules/{p}').read())
def key(t): return hashlib.md5(t.encode()).hexdigest()[:12]
lines = json.loads(subprocess.check_output(['node', '-e', "process.stdout.write(JSON.stringify(require('./src/data.js').allLines()))"], cwd=ROOT))
EMBED_VOICE = os.environ.get('WW_VOICE') == '1'  # talking is off: games explain themselves with pictures and wiggles
voice, miss = {}, []
for t in (lines if EMBED_VOICE else []):
    p = f'{ROOT}/assets/voice/{key(t)}.mp3'
    if os.path.exists(p): voice[t] = base64.b64encode(open(p, 'rb').read()).decode()
    else: miss.append(t)
sfx = {n[:-4]: base64.b64encode(open(f'{ROOT}/assets/sfx/{n}', 'rb').read()).decode() for n in sorted(os.listdir(f'{ROOT}/assets/sfx')) if n.endswith('.mp3')}
recs = {n[:-4]: base64.b64encode(open(f'{ROOT}/assets/animals/{n}', 'rb').read()).decode() for n in sorted(os.listdir(f'{ROOT}/assets/animals')) if n.endswith('.mp3')}
css, js, data = (open(f'{SRC}/{f}').read() for f in ('style.css', 'app.js', 'data.js'))
# the artist's drawing set (global ART); optional: the app shows grey placeholders for anything missing
art = open(f'{SRC}/art.js').read() if os.path.exists(f'{SRC}/art.js') else ''
# games in their own files: src/games/*.js run after app.js has defined window.WW and before src/boot.js renders;
# src/games/*.css is appended to the page styles. Both sorted by file name.
GAMES_DIR = f'{SRC}/games'
gfiles = sorted(os.listdir(GAMES_DIR)) if os.path.isdir(GAMES_DIR) else []
games_js = [(f, open(f'{GAMES_DIR}/{f}').read()) for f in gfiles if f.endswith('.js')]
games_css = ''.join(f'\n/* ---- games/{f} ---- */\n' + open(f'{GAMES_DIR}/{f}').read() for f in gfiles if f.endswith('.css'))
boot = open(f'{SRC}/boot.js').read()
def tag(code, name=''):  # one <script> per file: an error in one game file cannot stop the others
    return f'<script>{"/* " + name + " */" if name else ""}\n' + code.replace('</script', '<\\/script') + '\n</script>\n'
art_tag = tag(art, 'art.js') if art else ''
games_tags = ''.join(tag(code, f'games/{f}') for f, code in games_js)
ver = hashlib.md5((css + games_css + js + data + art + boot + ''.join(c for _, c in games_js) + str(sorted(voice))).encode()).hexdigest()[:8]
page = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Wiggle World">
<meta name="theme-color" content="#8fd6ff">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<title>Wiggle World</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<style>{css}{games_css.replace('</style', '')}</style></head><body><div id="app"></div>
<script>window.BUILD={json.dumps({'ver': ver, 'date': datetime.date.today().isoformat()})};window.VOICE={json.dumps(voice, separators=(',', ':'))};window.RECS={json.dumps(recs, separators=(',', ':'))};window.SFX={json.dumps(sfx, separators=(',', ':'))};</script>
<script>{lib('preact/dist/preact.min.umd.js')}</script>
<script>{lib('preact/hooks/dist/hooks.umd.js')}</script>
<script>{lib('htm/dist/htm.umd.js')}</script>
{art_tag}<script>{data}</script>
<script>{js}</script>
{games_tags}<script>{boot}</script>
</body></html>'''
open(f'{OUT}/index.html', 'w').write(page)
open(f'{OUT}/manifest.webmanifest', 'w').write(json.dumps({"name": "Wiggle World", "short_name": "Wiggle World", "start_url": "./", "scope": "./", "display": "standalone", "orientation": "any", "background_color": "#8fd6ff", "theme_color": "#8fd6ff", "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}, indent=1))
open(f'{OUT}/sw.js', 'w').write(f'''// offline cache — version changes on every build so updates roll out
const CACHE='wiggle-{ver}';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)));self.skipWaiting();}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();}});
self.addEventListener('fetch',e=>{{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{{ignoreSearch:true}}).then(hit=>{{
    const net=fetch(e.request).then(res=>{{if(res&&(res.ok||res.type==='opaque')){{const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}}return res;}}).catch(()=>hit);
    return hit||net;
  }}));
}});
''')
open(f'{OUT}/.nojekyll', 'w').write('')
print(f'built docs/ v{ver}: {len(page)/1e6:.2f} MB, {len(voice)} voice clips, {len(recs)} animal sounds, {len(sfx)} sound effects, {len(miss)} missing, art.js {"inlined (%d KB)" % (len(art) // 1024) if art else "absent"}, {len(games_js)} game file(s): {", ".join(f for f, _ in games_js) or "none"}')
if miss: print('missing (run tools/gen_voice.py):', miss[:8])
