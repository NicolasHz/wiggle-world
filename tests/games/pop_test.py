"""Play-through for src/games/pop.js (Pop!): release1-plan.md DoD 8.
Pop! is a tap game (no DropGame), so this script has its own solver: it taps the balloons and bubbles that are up in
the sky until the run ends and the shell is back on the map. Every level at 1180x820 and 390x844 with zero page
errors; level 1 and top-level screenshots (mid-run, so parachutes and landed Wiggles show) at 1180x820, 820x1180, 844x390.
Also checks, per level: how many balloons are up at once, bubbles and the basket (level 3), two sizes (level 4);
a missed tap only ripples; the idle hand; two clean runs move the level up; balloons keep clear of the back button.
Run: cd tests/games && python3 pop_test.py"""
import sys, time
from ww_test import Session, VIEWPORTS
GAME, LEVELS = 'pop', 4
UP = {0: 4, 1: 6, 2: 6, 3: 6}   # balloons up at once (release1-plan.md: L1 4, L2 6)

SKY = """() => { const hill = document.querySelector('.pop-hill'); if (!hill) return [];
  const ht = hill.getBoundingClientRect().top, out = [];
  document.querySelectorAll('.pop-f:not(.pop-away)').forEach((e) => { const b = e.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height * .42;
    if (cy > 30 && cy < ht - 24 && cx > 0 && cx < innerWidth) out.push({ x: cx, y: cy, w: b.width, k: e.dataset.kind, small: e.classList.contains('small') }); });
  return out; }"""
STATE = """() => { const st = document.querySelector('.pop'); const fl = [...document.querySelectorAll('.pop-f:not(.pop-away)')];
  return { pops: st ? +st.dataset.pops : null, level: st ? +st.dataset.level : null, up: fl.length,
    kinds: fl.map((e) => e.dataset.kind), small: fl.filter((e) => e.classList.contains('small')).length,
    sizes: fl.map((e) => Math.round(e.getBoundingClientRect().width)), basket: !!document.querySelector('.pop-basket'),
    fruit: document.querySelectorAll('.pop-in').length, landed: document.querySelectorAll('.pop-w.landed').length,
    hand: document.querySelectorAll('.hinthand').length, ripples: document.querySelectorAll('.pop-rip').length }; }"""
LAYOUT = """() => { const H = innerHeight, out = [];
  document.querySelectorAll('.pop-f').forEach((e) => { const b = e.getBoundingClientRect();
    if (b.left < 112) out.push('balloon in the back-button column'); if (b.width < 96) out.push('balloon under 96 px'); });
  document.querySelectorAll('.pop-w.landed .pop-rider').forEach((e) => { const b = e.getBoundingClientRect();
    if (b.bottom > H - 48 + 1) out.push('Wiggle within 48 px of the bottom'); });
  return [...new Set(out)]; }"""

def st(pg): return pg.evaluate(STATE)

def reopen(pg, game):
    """From the map, open the game again through the shell's #play route (a hash change, no reload)."""
    pg.evaluate("(id) => { location.hash = '#map'; setTimeout(() => { location.hash = '#play=' + id; }, 60); }", game)
    pg.wait_for_timeout(700)

def solve(pg, prefer_bubble=False, limit=90, upto=None):
    """Tap balloons until the run is over (back on the map) or `upto` pops. Returns (taps, max pops seen, back_on_map)."""
    taps, last, t0 = 0, 0, time.time()
    while time.time() - t0 < limit:
        if not pg.locator('.screen.game').count(): break
        s = st(pg)
        if s['pops'] is not None: last = max(last, s['pops'])
        if upto is not None and last >= upto: break
        if last >= 15: pg.wait_for_timeout(200); continue   # the run is over; wait for the map
        sky = pg.evaluate(SKY)
        if not sky: pg.wait_for_timeout(150); continue
        b = [f for f in sky if f['k'] == 'bubble'] if prefer_bubble else []
        f = (b or sky)[0]
        pg.mouse.click(f['x'], f['y']); taps += 1
        pg.wait_for_timeout(260)
    t1 = time.time()
    while pg.locator('.screen.game').count() and time.time() - t1 < 7: pg.wait_for_timeout(100)
    return taps, last, pg.locator('.screen.game').count() == 0

fails = []
def check(name, ok, info=''):
    print(f'{GAME} {name}: {"PASS" if ok else "FAIL"} {info}')
    if not ok: fails.append(name)

with Session() as s:
    for vp in (VIEWPORTS['ipadL'], VIEWPORTS['phoneP']):
        for lv in range(LEVELS):
            pg = s.open(GAME, vp, level=lv, wait=600)
            pg.wait_for_timeout(2900)                       # untouched: the balloons fill the sky (the first demo hand shows)
            s0 = st(pg); problems = s.layout(pg) + pg.evaluate(LAYOUT)
            feat = s0['level'] == lv and s0['up'] == UP[lv]
            if lv == 0: feat = feat and min(s0['sizes']) >= 128 and s0['small'] == 0 and not s0['basket']
            if lv == 1: feat = feat and 'bubble' not in s0['kinds'] and not s0['basket']
            if lv >= 2: feat = feat and s0['basket']
            seen_bubble, seen_small, fruit = 'bubble' in s0['kinds'], s0['small'] > 0, 0
            if lv >= 2:   # play until a bubble's fruit has gone into the basket (and at level 4 a small balloon was up)
                t0 = time.time()
                while time.time() - t0 < 25 and (fruit == 0 or (lv == 3 and not seen_small)):
                    solve(pg, prefer_bubble=True, upto=st(pg)['pops'] + 1)
                    pg.wait_for_timeout(900); x = st(pg)
                    seen_bubble = seen_bubble or 'bubble' in x['kinds'] or x['fruit'] > 0; seen_small = seen_small or x['small'] > 0; fruit = x['fruit']
                feat = feat and fruit > 0 and (lv < 3 or seen_small)
            problems += pg.evaluate(LAYOUT)
            taps, pops, home = solve(pg)
            rec = s.record(pg, GAME)
            ok = home and pops == 15 and feat and not problems and rec['lv'] == lv and rec['streak'] == 1
            check(f'L{lv + 1} {vp}', ok, f'taps={taps} pops={pops} map={home} start={s0} fruit={fruit} small={seen_small} saved={rec} layout={problems or "ok"}')
            if vp == VIEWPORTS['ipadL'] and lv == 0:   # a second clean run in a row moves the level up (educator.md 4)
                # back in through the shell's #play route, not s.again(): its reload sometimes re-applies the forced start
                # level (the saved streak reads 0 straight after the reload; seen in 3 of 8 runs), which is a harness race
                reopen(pg, GAME); back = s.record(pg, GAME)
                pg.wait_for_timeout(1500); taps2, pops2, home2 = solve(pg); rec2 = s.record(pg, GAME)
                stored = pg.evaluate("() => JSON.parse(localStorage.getItem('ww-mastery') || '{}').pop || null")
                check(f'two clean runs in a row {vp}', home2 and pops2 == 15 and rec2['lv'] == 1 and rec2['streak'] == 0 and stored and stored['lv'] == 1,
                      f'pops={pops2} map={home2} before run 2={back} saved={rec2} in localStorage={stored}')
            pg.context.close()

    # a missed tap only ripples; idle help: a balloon waits and the hand taps it (counted, so that run is not clean)
    pg = s.open(GAME, VIEWPORTS['ipadL'], level=0, wait=600)
    pg.wait_for_timeout(2600)
    # tap a spot in the sky that no balloon is near (a fixed spot hit a rising balloon about one run in four)
    spot = pg.evaluate("""() => { const fl = [...document.querySelectorAll('.pop-f')].map((e) => e.getBoundingClientRect()), y = innerHeight * 0.08;
      for (const fx of [0.5, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6, 0.9]) { const x = innerWidth * fx;
        if (fl.every((b) => x < b.left - 30 || x > b.right + 30 || y < b.top - 30 || y > b.bottom + 30)) return [x, y]; }
      return [innerWidth * 0.5, y]; }""")
    before = st(pg)['pops']; pg.mouse.click(*spot); pg.wait_for_timeout(90); a = st(pg)
    check('missed tap ripples, no pop', a['ripples'] >= 1 and a['pops'] == before, f'{a}')
    pg.wait_for_timeout(10400)          # 10 s untouched after the miss
    b = st(pg); paused = pg.evaluate("() => [...document.querySelectorAll('.pop-f')].some((e) => e.style.animationPlayState === 'paused')")
    check('idle hand at 10 s on a waiting balloon', b['hand'] >= 1 and paused, f'hand={b["hand"]} paused={paused}')
    taps, pops, home = solve(pg); rec = s.record(pg, GAME)
    check('idle help counts (run not clean)', home and pops == 15 and rec['lv'] == 0 and rec['streak'] == 0, f'saved={rec}')
    pg.context.close()

    for name, vp in (('ipadL', VIEWPORTS['ipadL']), ('ipadP', VIEWPORTS['ipadP']), ('phoneL', VIEWPORTS['phoneL'])):
        for lv in (0, LEVELS - 1):
            pg = s.open(GAME, vp, level=lv, wait=600); pg.wait_for_timeout(2500)
            solve(pg, prefer_bubble=True, upto=4); pg.wait_for_timeout(450)
            probs = pg.evaluate(LAYOUT) + s.layout(pg)
            if probs: check(f'layout {name} L{lv + 1}', False, probs)
            s.shot(pg, f'{GAME}-L{lv + 1}-{name}'); pg.context.close()
    print('page errors:', s.errors or 'none')
sys.exit(1 if fails or s.errors else 0)
