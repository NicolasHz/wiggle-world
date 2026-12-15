"""Offline + install + update test for the service worker (docs/sw.js, written by tools/build.py).

Serves two builds of the app from http://127.0.0.1:<port> (a secure context, so boot.js registers the service
worker there), the way GitHub Pages does (Cache-Control: max-age=600), and checks:
  1. first visit: the worker installs, takes control and fills its cache
  2. offline (server stopped AND the browser set offline): reload, map with every island, two games open, every
     embedded sound decodes, no failed request except the Google Fonts ones
  3. update: a new build is published; the next open shows what it shows, the one after shows the new build,
     and the old cache is gone, with no user action
  4. an update that arrives while a game is open does not disturb the game
  5. a partial install (one core file missing) leaves the app working online and installs at the next visit
It builds its own copies of the app in a temp folder (src + tools copied, assets and node_modules linked), so it
never touches docs/.  Usage: python offline_test.py"""
import asyncio, functools, http.server, os, shutil, subprocess, sys, tempfile, threading
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chrome

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FONT_HOSTS = ('fonts.googleapis.com', 'fonts.gstatic.com')
# the fonts are blocked by name (they are never reachable in a test); 127.0.0.1 stays open
ARGS = ['--disable-background-networking', '--no-first-run', '--host-resolver-rules=' + ', '.join('MAP %s ~NOTFOUND' % h for h in FONT_HOSTS)]
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)

def build_copy(dst, tweak=None, mtime=0):
    """Build the app from the current sources into dst/docs; tweak (optional) appends a comment to src/boot.js so the version changes."""
    os.makedirs(dst)
    for d in ('src', 'tools'): shutil.copytree(f'{ROOT}/{d}', f'{dst}/{d}')
    for d in ('assets', 'node_modules', 'package.json'): os.symlink(f'{ROOT}/{d}', f'{dst}/{d}')
    if tweak:
        with open(f'{dst}/src/boot.js', 'a') as f: f.write(f'\n// {tweak}\n')
    subprocess.check_call([sys.executable, f'{dst}/tools/build.py'], stdout=subprocess.DEVNULL)
    os.makedirs(f'{dst}/docs', exist_ok=True)
    for f in os.listdir(f'{ROOT}/docs'):   # the static files the build does not write (the icons)
        if f.endswith('.png'): shutil.copy(f'{ROOT}/docs/{f}', f'{dst}/docs/{f}')
    t = 1.7e9 + mtime   # distinct, well separated file times: http.server answers If-Modified-Since with 304 when the times are within a second
    for f in os.listdir(f'{dst}/docs'): os.utime(f'{dst}/docs/{f}', (t, t))
    return f'{dst}/docs'

class Site:
    """http.server on 127.0.0.1 that can swap its folder, stop and restart on the same port, hide files (404)."""
    def __init__(self, root):
        self.root, self.hidden, self.srv, self.port = root, set(), None, 0
        self.start()
    def start(self):
        site = self
        class H(http.server.SimpleHTTPRequestHandler):
            def __init__(s, *a, **k): super().__init__(*a, directory=site.root, **k)
            def log_message(s, fmt, *a):
                if os.environ.get('WW_DEBUG'): print('   [server %d]' % site.port, s.command, s.path, a[1:2], flush=True)
            def end_headers(s): s.send_header('Cache-Control', 'max-age=600'); super().end_headers()   # as GitHub Pages
            def do_GET(s):
                if s.path.split('?')[0].lstrip('/') in site.hidden: return s.send_error(404)
                super().do_GET()
        self.srv = http.server.ThreadingHTTPServer(('127.0.0.1', self.port), H)
        self.port = self.srv.server_address[1]
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
    def stop(self): self.srv.shutdown(); self.srv.server_close()
    @property
    def url(self): return f'http://127.0.0.1:{self.port}/'

async def new_page(b, errs, fails_req):
    ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, has_touch=True)
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append('console.%s: %s' % (m.type, m.text)) if m.type == 'error' and 'ERR_NAME_NOT_RESOLVED' not in m.text and 'ERR_INTERNET_DISCONNECTED' not in m.text and 'Failed to load resource' not in m.text else None)
    pg.on('requestfailed', lambda r: fails_req.append(r.url) if not any(h in r.url for h in FONT_HOSTS) else None)
    return ctx, pg

async def controlled(pg, timeout=15000):
    await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=timeout)
async def cache_keys(pg): return await pg.evaluate("caches.keys()")
async def only_cache(pg, v, secs=15):   # wait until the new worker is active and the old cache is deleted
    for _ in range(secs * 5):
        if await cache_keys(pg) == ['wiggle-' + v]: return
        await pg.wait_for_timeout(200)
    raise TimeoutError('cache never became wiggle-' + v)
async def ver(pg): return await pg.evaluate("window.WW && window.WW.version")
async def wait_islands(pg, n=None):
    await pg.wait_for_selector('.island', timeout=10000)
    await pg.wait_for_timeout(400)
    return await pg.locator('.island').count()

async def open_game(pg, idx):
    """open the idx-th island, return the game screen count; go back to the map"""
    isl = pg.locator('.island').nth(idx)
    name = await isl.get_attribute('aria-label')
    await isl.evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
    await pg.wait_for_timeout(1300)
    ok = await pg.locator('.screen.game').count() > 0
    svgs = await pg.locator('.screen.game svg').count()
    return name, ok, svgs

async def main():
    tmp = tempfile.mkdtemp(prefix='ww-offline-')
    try:
        v1 = build_copy(f'{tmp}/a'); v2 = build_copy(f'{tmp}/b', 'offline_test: version 2', 1000); v3 = build_copy(f'{tmp}/c', 'offline_test: version 3', 2000)
        site = Site(v1)
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=chrome.chrome(), args=ARGS)
            errs, freq = [], []

            # ---- 1. first visit
            ctx, pg = await new_page(b, errs, freq)
            await pg.goto(site.url)
            n_online = await wait_islands(pg)
            await controlled(pg)
            ver1 = await ver(pg)
            keys = await cache_keys(pg)
            check(keys == ['wiggle-' + ver1], f'1 first visit: worker controls the page, one cache {keys} (build {ver1})')
            ents = await pg.evaluate("caches.open(%r).then(c=>c.keys()).then(ks=>ks.map(k=>k.url.replace(location.origin,'')))" % keys[0])
            print('  cache entries:', sorted(ents))
            check(n_online == 25, f'1 map shows {n_online} islands online (25 expected)')

            # ---- 2. offline
            site.stop(); await ctx.set_offline(True)
            freq.clear(); errs.clear()
            await pg.reload()
            n_off = await wait_islands(pg)
            check(n_off == n_online, f'2 offline reload: map shows {n_off} islands')
            check(await ver(pg) == ver1, '2 offline reload: same build')
            for idx in (0, 7):
                name, ok, svgs = await open_game(pg, idx)
                check(ok and svgs >= 1, f'2 offline: game "{name}" (island {idx}) opened, {svgs} svgs')
                await pg.locator('.backbtn').click(); await pg.wait_for_timeout(900)
                check(await pg.locator('.island').count() == n_online, '2 offline: back on the map')
            r = await pg.evaluate("""async () => {
                const ac = new (window.AudioContext || window.webkitAudioContext)(), out = {ok: 0, bad: []};
                for (const [grp, o] of [['SFX', window.SFX], ['RECS', window.RECS]]) for (const k in o) {
                    try { const bin = atob(o[k]), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
                          const buf = await ac.decodeAudioData(u.buffer); if (buf.duration > 0) out.ok++; else out.bad.push(grp + '.' + k); }
                    catch (e) { out.bad.push(grp + '.' + k); } }
                const t = []; window.WW.playSfx('pop'); window.WW.playSfx('yay', 1, 1, 0.1); window.WW.playRec('cow'); await new Promise(r => setTimeout(r, 400));
                return out; }""")
            check(not r['bad'] and r['ok'] >= 20, f'2 offline: {r["ok"]} embedded sounds decode, bad: {r["bad"]}; WW.playSfx / playRec ran')
            fonts = await pg.evaluate("({fontSheetLoaded: !!(document.querySelector('link[href*=fonts]') || {}).sheet, faces: document.fonts.size, family: getComputedStyle(document.body).fontFamily})")
            print('  offline fonts:', fonts)
            check(not freq, f'2 offline: no failed requests except the font hosts: {freq[:4]}')
            check(not errs, f'2 offline: no page errors: {errs[:3]}')

            # ---- 3. update
            site.root = v2; site.start(); await ctx.set_offline(False)
            errs.clear(); freq.clear()
            await pg.reload()                                  # open number 1 after publishing
            await wait_islands(pg)
            shown1 = await ver(pg)
            ver2 = None
            m = open(f'{v2}/sw.js').read().split("CACHE='wiggle-")[1].split("'")[0]; ver2 = m
            check(ver2 != ver1, f'3 the second build has another version ({ver1} -> {ver2})')
            print(f'  first open after publishing shows build {shown1} ({"old, cached" if shown1 == ver1 else "new"})')
            try:
                await only_cache(pg, ver2)
                ok = True
            except Exception: ok = False
            keys = await cache_keys(pg)
            check(ok, f'3 new worker took over and the old cache is deleted: {keys}')
            html_ver = await pg.evaluate("caches.open('wiggle-%s').then(c=>c.match('./index.html')).then(r=>r.text()).then(t=>(t.match(/\"ver\": ?\"(\\w+)\"/)||[])[1])" % ver2)
            check(html_ver == ver2, f'3 the new cache holds the new index.html (its build is {html_ver})')
            await pg.reload(); await wait_islands(pg)          # open number 2
            check(await ver(pg) == ver2, f'3 second open shows the new build ({await ver(pg)})')
            site.stop(); await ctx.set_offline(True)
            await pg.reload(); n = await wait_islands(pg)
            check(await ver(pg) == ver2 and n == n_online, '3 the new build also works offline')
            check(not errs, f'3 no page errors: {errs[:3]}')
            site.start(); await ctx.set_offline(False)

            # ---- 4. an update arrives while a game is open
            site.root = v3
            await pg.reload(); await wait_islands(pg)
            name, ok, _ = await open_game(pg, 3)
            await pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")   # what the browser does on its own
            ver3 = open(f'{v3}/sw.js').read().split("CACHE='wiggle-")[1].split("'")[0]
            try: await only_cache(pg, ver3); sw3 = True
            except Exception: sw3 = False
            await pg.wait_for_timeout(500)
            check(sw3, f'4 the third build was installed while the game was open: {await cache_keys(pg)}')
            check(ok and await pg.locator('.screen.game').count() == 1, f'4 game "{name}" still open and not reloaded (page build {await ver(pg)})')
            await pg.locator('.backbtn').click(); await pg.wait_for_timeout(900)
            check(await pg.locator('.island').count() == n_online, '4 back on the map, still fine')
            await open_game(pg, 2); await pg.locator('.backbtn').click(); await pg.wait_for_timeout(500)
            await ctx.close()

            # ---- 5. partial install
            site.root = v1; site.hidden = {'icon-512.png'}
            ctx, pg = await new_page(b, errs, freq)
            await pg.goto(site.url); n = await wait_islands(pg)
            await pg.wait_for_timeout(2500)
            has = await pg.evaluate("navigator.serviceWorker.controller ? 'controlled' : 'uncontrolled'")
            keys = await cache_keys(pg)
            check(n == 25 and has == 'uncontrolled', f'5 one core file missing: app works online ({n} islands), no worker took control, caches {keys}')
            site.hidden = set()
            await pg.reload(); await wait_islands(pg); await controlled(pg)
            check(await cache_keys(pg) == ['wiggle-' + ver1], '5 next visit installs the worker')
            await ctx.close()
            await b.close()
        site.stop()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print('\n' + ('offline test: no failures' if not fails else 'offline test: %d FAILED: %s' % (len(fails), '; '.join(fails))))
    sys.exit(1 if fails else 0)
asyncio.run(main())
