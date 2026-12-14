"""perf_measure.py [--quick] : start-up and runtime cost on a throttled CPU (CDP Emulation.setCPUThrottlingRate).
  1. page weight split of docs/index.html (bytes per <script> / <style> block, grouped)
  2. cold and warm (service-worker cache) start-up at 1x, 4x, 6x: time until the map's 25 islands are painted, long tasks
  3. frame times (requestAnimationFrame deltas) at 4x: map idle, map scrolling, and a drag in two games; DOM node counts
  4. the same scenes with the CSS animations switched off, to show what the animations cost
Serves docs/ on http://127.0.0.1 (the test Chrome blocks every host by name). Prints tables; measures only, asserts nothing.
Headless Chrome paints in software, so absolute frame times are not an iPad's: compare the rows with each other."""
import asyncio, sys, os, re, json, threading, http.server, statistics, time
from playwright.async_api import async_playwright
import chrome
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOCS = f'{ROOT}/docs'
QUICK = '--quick' in sys.argv
ARGS = ['--disable-background-networking', '--no-first-run', '--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND, MAP fonts.gstatic.com ~NOTFOUND']

def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=DOCS, **k)
        def log_message(s, *a): pass
        def end_headers(s): s.send_header('Cache-Control', 'max-age=600'); super().end_headers()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/'

def weight_table():
    """build.py writes, in this order: <style>, window.BUILD/VOICE/RECS/SFX, preact, hooks, htm, art.js, data, app, games..., boot"""
    page = open(f'{DOCS}/index.html', encoding='utf-8').read()
    total = len(page.encode()); groups = {}
    def add(g, n): groups[g] = groups.get(g, 0) + n
    blocks = [(m.group(1), m.group(2)) for m in re.finditer(r'<(script|style)[^>]*>(.*?)</\1>', page, re.S)]
    unnamed = ['audio', 'lib', 'lib', 'lib', 'data', 'app', 'boot']
    ui = 0
    for tag, body in blocks:
        n = len(body.encode())
        name = (re.match(r'\s*/\* (.*?) \*/', body[:80]) or [None, ''])[1]
        if tag == 'style': add('CSS (app + games)', n)
        elif name == 'art.js': add('art.js (SVG art)', n)
        elif name.startswith('games/'): add('games (js)', n)
        else:
            k = unnamed[ui] if ui < len(unnamed) else 'other'; ui += 1
            if k == 'audio':
                audio = sum(len(x.encode()) for x in re.findall(r'"[A-Za-z0-9+/=]{2000,}"', body)); add('audio (base64 in window.SFX/RECS/VOICE)', audio); add('page glue (window.BUILD etc.)', n - audio)
            else: add({'lib': 'libraries (preact, hooks, htm)', 'data': 'data.js (levels, scenes)', 'app': 'app.js (engine + UI)', 'boot': 'boot.js'}.get(k, 'other'), n)
    rest = total - sum(groups.values()); add('html markup', rest)
    return total, groups

JS_INIT = """
(() => {
  window.__lt = []; window.__t = {};
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({type: 'longtask', buffered: true}); } catch (e) {}
  const mark = () => {
    if (window.__t.map) return;
    if (document.querySelectorAll('.island').length >= 25) { window.__t.map = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => { window.__t.mapPaint = performance.now(); })); }
  };
  new MutationObserver(mark).observe(document, {childList: true, subtree: true});
  document.addEventListener('DOMContentLoaded', () => { window.__t.dcl = performance.now(); mark(); });
  window.__fs = null;
  window.frameStart = () => { const d = [], lt = []; let last = null, run = true;
    let po = null; try { po = new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(e.duration))); po.observe({type: 'longtask'}); } catch (e) {}
    const f = t => { if (last !== null) d.push(t - last); last = t; if (run) requestAnimationFrame(f); }; requestAnimationFrame(f);
    window.__fs = {stop: () => { run = false; if (po) po.disconnect(); return {d, lt}; }}; };
  window.frameStop = () => window.__fs.stop();
})();
"""

async def ctx_page(b, rate, w=1180, h=820):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=True)
    pg = await ctx.new_page()
    await pg.add_init_script(JS_INIT)
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate}); await cdp.send('Performance.enable'); pg._cdp = cdp
    return ctx, pg, cdp

def med(xs): return statistics.median(xs) if xs else 0

STARTUP_JS = """() => { const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime, lt = window.__lt;
    return {fcp, dcl: __t.dcl, map: __t.map, mapPaint: __t.mapPaint, n: lt.length, sum: lt.reduce((a, x) => a + x[1], 0), max: Math.max(0, ...lt.map(x => x[1])), block: lt.reduce((a, x) => a + Math.max(0, x[1] - 50), 0)}; }"""

async def startup(b, url, rate, n):
    cold, warm = [], []
    for i in range(n):
        ctx, pg, cdp = await ctx_page(b, rate)
        await pg.goto(url, wait_until='commit')
        await pg.wait_for_function('window.__t && window.__t.mapPaint', timeout=120000)
        await pg.wait_for_timeout(500)
        cold.append(await pg.evaluate(STARTUP_JS))
        try: await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=60000)   # the page now comes from the worker cache
        except Exception: pass
        await pg.reload(wait_until='commit')
        await pg.wait_for_function('window.__t && window.__t.mapPaint', timeout=120000)
        await pg.wait_for_timeout(500)
        warm.append(await pg.evaluate(STARTUP_JS))
        await ctx.close()
    def agg(rs): return {k: round(med([r[k] for r in rs if r.get(k) is not None])) for k in rs[0]}
    return agg(cold), agg(warm)

def stats(d):
    s = sorted(d); n = len(s)
    return {'frames': n, 'p50': round(s[n // 2], 1), 'p95': round(s[int(n * .95)], 1), 'max': round(s[-1], 1),
            'over16.7': round(100 * sum(1 for x in d if x > 16.9) / n), 'over33': round(100 * sum(1 for x in d if x > 33.5) / n),
            'fps': round(1000 * n / sum(d), 1)}

async def metrics(cdp): return {m['name']: m['value'] for m in (await cdp.send('Performance.getMetrics'))['metrics']}

async def scene(pg, name, act, secs):
    cdp = pg._cdp
    await pg.evaluate('frameStart()')
    m0 = await metrics(cdp); t0 = time.time()
    await act(secs)
    m1 = await metrics(cdp); wall = time.time() - t0
    r = await pg.evaluate('frameStop()')
    st = stats(r['d']); st['longtasks'] = len(r['lt']); st['lt_ms'] = round(sum(r['lt'])); st['scene'] = name
    d = lambda k: 100 * (m1[k] - m0[k]) / wall   # main-thread busy time as % of wall time (the throttle makes script/layout cost 4x longer, so this is the load on a slow device)
    st['busy'] = round(d('TaskDuration')); st['script'] = round(d('ScriptDuration')); st['layout'] = round(d('LayoutDuration')); st['style'] = round(d('RecalcStyleDuration'))
    return st

async def dom(pg): return await pg.evaluate("() => ({nodes: document.getElementsByTagName('*').length, svg: document.querySelectorAll('svg').length, svgNodes: document.querySelectorAll('svg *').length, animations: document.getAnimations().length})")

async def drag(pg, secs):
    item = pg.locator('.dtray .ditem:not(.empty)').first
    bb = await item.bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    tg = [await t.bounding_box() for t in await pg.query_selector_all('[data-target]')]
    pts = [(t['x'] + t['width'] / 2, t['y'] + t['height'] / 2) for t in tg if t] or [(600, 300)]
    await pg.mouse.move(cx, cy); await pg.mouse.down()
    t0 = time.time(); k = 0
    while time.time() - t0 < secs:        # sweep over each target and back
        a = pts[k % len(pts)]
        for s in list(range(1, 21)) + list(range(19, -1, -1)):
            await pg.mouse.move(cx + (a[0] - cx) * s / 20, cy + (a[1] - cy) * s / 20); await pg.wait_for_timeout(14)
        k += 1
    await pg.mouse.move(cx, cy); await pg.mouse.up(); await pg.wait_for_timeout(300)

async def scroll_map(pg, secs):
    await pg.evaluate("""secs => new Promise(res => { const m = document.querySelector('.map'), max = m.scrollWidth - m.clientWidth, t0 = performance.now();
        const f = t => { const p = Math.min(1, (t - t0) / (secs * 1000)); m.scrollLeft = (p < .5 ? p * 2 : 2 - p * 2) * max; p < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); })""", secs)

async def open_island(pg, label):
    await pg.locator(f'.island[aria-label="{label}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
    await pg.wait_for_timeout(1500)

async def back(pg):
    await pg.locator('.backbtn').click(); await pg.wait_for_timeout(1200)

async def runtime(b, url, rate, noanim=False, secs=3):
    ctx, pg, cdp = await ctx_page(b, rate)
    await pg.goto(url, wait_until='commit')
    await pg.wait_for_function('window.__t && window.__t.mapPaint', timeout=120000)
    if noanim: await pg.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
    await pg.wait_for_timeout(800)
    out, doms = [], {}
    async def idle(s): await pg.wait_for_timeout(int(s * 1000))
    doms['map'] = await dom(pg)
    out.append(await scene(pg, 'map idle', idle, secs))
    out.append(await scene(pg, 'map scrolling', lambda s: scroll_map(pg, s), secs))
    await pg.evaluate("document.querySelector('.map').scrollLeft=0")
    for label, key in (('Yummy!', 'yummy'), ('Tidy Up', 'tidyup')):
        await open_island(pg, label)
        if key == 'tidyup':       # a run alternates room and pond rounds: leave and come back until the pond shows
            for _ in range(3):
                if await pg.locator('.tdy-pond').count(): break
                await back(pg); await open_island(pg, label)
        await pg.wait_for_selector('.dtray .ditem', timeout=8000)
        sc = (' pond' if await pg.locator('.tdy-pond').count() else ' room') if key == 'tidyup' else ''
        doms[key + sc] = await dom(pg)
        out.append(await scene(pg, f'{key}{sc} idle', idle, secs))
        out.append(await scene(pg, f'{key}{sc} drag', lambda s: drag(pg, s), secs))
        await back(pg)
    await ctx.close()
    return out, doms

def row(*c): return '| ' + ' | '.join(str(x) for x in c) + ' |'

async def main():
    srv, url = serve()
    total, groups = weight_table()
    print(f'## page weight: docs/index.html {total/1024:.0f} KB')
    for g, n in sorted(groups.items(), key=lambda x: -x[1]): print(row(g, f'{n/1024:.0f} KB', f'{100*n/total:.0f}%'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=chrome.chrome(), args=ARGS)
        pgx = await b.new_page(); await pgx.goto(url); await pgx.wait_for_selector('.island')
        sz = await pgx.evaluate("() => { const L = o => { const k = Object.keys(o || {}); return [k.length, Math.round(k.reduce((a, x) => a + o[x].length, 0) / 1024)]; }; return {SFX: L(window.SFX), RECS: L(window.RECS), VOICE: L(window.VOICE)}; }")
        print('## audio [clips, KB of base64]:', json.dumps(sz)); await pgx.close()
        n = 2 if QUICK else 3
        print('\n## start-up, median of %d runs, ms from navigation start; cold = empty caches, warm = reload served by the service worker' % n)
        print(row('throttle', 'FCP', 'DOMContentLoaded', 'map built', 'map painted', 'long tasks', 'long task total', 'longest', 'blocking (over 50 ms)'))
        for rate in (1, 4, 6):
            c, w = await startup(b, url, rate, n)
            for lab, r in (('cold', c), ('warm', w)):
                print(row(f'{rate}x {lab}', r['fcp'], r['dcl'], r['map'], r['mapPaint'], r['n'], r['sum'], r['max'], r['block']))
        print('\n## frame times at 4x (ms between animation frames; 60 fps = 16.7)')
        for rate, noanim in ((4, False), (4, True), (8, False)):
            out, doms = await runtime(b, url, rate, noanim, 2 if QUICK else 3)
            print(f'\n### {rate}x, CSS animations {"OFF (measurement only)" if noanim else "as shipped"}')
            print(row('scene', 'frames', 'fps', 'p50', 'p95', 'max', '% >16.7', '% >33', 'long tasks (n, ms)', 'main thread busy %', 'of it script / layout / style %'))
            for s in out: print(row(s['scene'], s['frames'], s['fps'], s['p50'], s['p95'], s['max'], s['over16.7'], s['over33'], f"{s['longtasks']}, {s['lt_ms']}", s['busy'], f"{s['script']} / {s['layout']} / {s['style']}"))
            if rate == 4 and not noanim:
                print('\nDOM:')
                for k, v in doms.items(): print(' ', k, json.dumps(v))
        await b.close()
    srv.shutdown()

if __name__ == '__main__':
    asyncio.run(main())
