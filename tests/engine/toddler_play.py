"""toddler_play.py: a bot that plays Wiggle World the way a 2.5-year-old does (imprecise, impatient, distracted).

    python toddler_play.py play <game id> --seed 1 --secs 80     one game, one seed
    python toddler_play.py free --seed 1 --secs 180              starts on the map and wanders (opens games, leaves them, swipes, taps the sea ...)
    python toddler_play.py all --seeds 1,2 --secs 80             the 25 games one after another, then two free sessions
    python toddler_play.py summary                               tables from the saved logs

Output (default /tmp/ww-toddler/<tag>/): log.json (every action with what changed), film.png (a filmstrip, one tile every
few seconds, red dots = taps, blue lines = drags, yellow rings = holds), summary.json. Run games one after another, never in parallel.

INPUT. Real touch through the Chrome DevTools protocol (Input.dispatchTouchEvent): Chrome turns it into trusted pointer events with
pointerType 'touch' and the touch id as pointerId, so the app sees the same pointerdown/move/up/cancel a finger would produce, including
two or three simultaneous touches (the flat hand) and Chrome's own touch-action / scroll handling on the map. Limits: no palm, no iPadOS
gesture layer (edge swipes, multitasking, Guided Access), no real finger-contact shape (a fixed 12 px radius is sent), no hover, no
multi-finger system gestures, no Safari quirks.

WHAT IT MEASURES. A spy script is added before the app loads: it counts every Web Audio / media start (a sound), every DOM mutation, the
help hand (.hinthand) appearing, the round end (.dgame gaining .done), the run's finale (.finale) and marks every element that was given
a pointerdown/click listener (so the bot can tell "interactive" from "scenery", the way a toddler's eyes cannot). WW.tracing gives the
engine's own verdict on each drop: right / back (a wrong drop) / tap (an item tapped, not dragged) / stay / moved / cancel.
A tap or drag "responded" when a 118x82 grey picture of the screen changed by more than the idle noise (animations that run anyway) in the
450 ms after it, or when a sound started. The "dead stretch" is the longest run of consecutive actions (gaps under 10 s) with no
visible response.

BEHAVIOUR MIX (weights per step while in a game; the weights are my call, a rough guess at a 2.5-year-old):
    aimed tap (colourful / big / moving thing, up to 40 px off)   22   burst of 3-6 fast taps on one spot      12
    tap on scenery (anything non-interactive)                      8   tap on the character's face            6
    flat hand (2-3 touches at once)                                5   hold without moving 1-4 s              4
    short drag, let go early                                      10   drag past the target and off the edge  6
    drag onto the nearest / wrong thing (run policy below)        10   drag onto the character's face         4
    slow drag with pauses                                          6   drag something that cannot be dragged  5
    scribble / rub (circles for 2-5 s)                             4   stare 5-15 s (does the game invite?)   5
    accidental back-button tap (top-left)                          2
Run policy for "which target": screen_order (left to right, cycling) | same (the same one again and again) | nearest. Chosen by the seed.
Special reflexes: after 3 actions without a visible response a child bangs the same spot 5-10 times (50%); when a round ends it keeps
tapping for about 3 s (70%); when the help hand shows it copies it after it has finished (45%); in a free session a child who has had
nothing for 10 s leaves with the back button (40%). On the map: tap an island off-centre 30, swipe sideways or diagonally 22, tap the
same island again and again while it opens 12, tap the sea 10, hold near the top-right corner 1-5 s 6 (opens the grown-up panel at 3 s),
stare 5."""
import argparse, glob, json, math, os, random, statistics, sys, time
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from chrome import chrome, ARGS
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
URL = f'file://{ROOT}/docs/index.html'
OUT = '/tmp/ww-toddler'
VIEW = (1180, 820)
GAMES = ['pop', 'wantit', 'shapebox', 'colortrain', 'musicbars', 'yummy', 'biglittle', 'shapeshelf', 'shadowmatch', 'fingerpaint', 'snack', 'tidyup',
         'picpuzzle', 'buildit', 'dressup', 'picnic', 'peek', 'animals', 'bath', 'bears', 'sort', 'flower', 'face', 'cake', 'daynight']
W_GAME = {'aimed': 22, 'burst': 12, 'scenery': 8, 'face': 6, 'flat': 5, 'hold': 4, 'drag_short': 10, 'drag_over': 6, 'drag_wrong': 10, 'drag_face': 4,
          'drag_slow': 6, 'drag_nondrag': 5, 'scribble': 4, 'stare': 5, 'back_acc': 2}
W_MAP = {'island': 30, 'swipe': 22, 'island_repeat': 12, 'sea': 10, 'gear': 6, 'stare': 5}
TILE = (236, 164)

SPY = r"""(() => {
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) {
    if (t === 'pointerdown' || t === 'click' || t === 'touchstart' || t === 'mousedown') { try { this.__ww = (this.__ww || 0) + 1; } catch (e) {} }
    return add.call(this, t, f, o);
  };
  window.__aud = 0; window.__mut = 0; window.__hh = 0; window.__done = 0; window.__fin = 0; window.__errs = [];
  for (const C of [window.AudioBufferSourceNode, window.OscillatorNode]) if (C) { const s = C.prototype.start; C.prototype.start = function () { window.__aud++; return s.apply(this, arguments); }; }
  if (window.HTMLMediaElement) { const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__aud++; return p.apply(this, arguments); }; }
  const hasC = (n, c) => n.nodeType === 1 && n.classList && n.classList.contains(c);
  const start = () => new MutationObserver((ms) => { for (const m of ms) { window.__mut++;
      if (m.type === 'childList') for (const n of m.addedNodes) { if (n.nodeType !== 1) continue;
        if (hasC(n, 'hinthand') || (n.querySelector && n.querySelector('.hinthand'))) window.__hh++;
        if (hasC(n, 'finale') || (n.querySelector && n.querySelector('.finale'))) window.__fin++; }
      else if (m.type === 'attributes' && hasC(m.target, 'dgame') && m.target.classList.contains('done') && !/\bdone\b/.test(m.oldValue || '')) window.__done++; } })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
})();"""

SNAP = r"""() => {
  if (window.WW && !WW.tracing) { WW.tracing = true; }
  const W = innerWidth, H = innerHeight, out = { inGame: !!document.querySelector('.screen.game'), panel: !!document.querySelector('.panel'), done: !!document.querySelector('.dgame.done'),
    fin: !!document.querySelector('.finale'), dragging: !!document.querySelector('.dragging'), canvas: !!document.querySelector('.screen.game canvas'),
    aud: window.__aud, mut: window.__mut, hh: window.__hh, rounds: window.__done, fins: window.__fin, trace: (window.WW && WW.trace) ? WW.trace.length : 0, inter: [], drag: [], targets: [], hand: null, islands: [], face: null };
  const cn = (e) => ((e.className && e.className.baseVal !== undefined) ? e.className.baseVal : e.className) + '';
  const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, c: cn(e).slice(0, 40) }; };
  const vis = (e, anyPe) => { const r = e.getBoundingClientRect(); if (r.width < 10 || r.height < 10 || r.right < 4 || r.bottom < 4 || r.left > W - 4 || r.top > H - 4) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && (anyPe || cs.pointerEvents !== 'none'); };
  const root = document.querySelector('.panelwrap') || document.querySelector('.screen.game') || document.body;
  const all = root.querySelectorAll('*');
  for (const e of all) { if (!e.__ww || !vis(e)) continue; const r = rect(e); if (r.w * r.h > 0.5 * W * H) continue;
    const el = document.elementFromPoint(Math.min(Math.max(r.x, 1), W - 1), Math.min(Math.max(r.y, 1), H - 1)); if (el && (e === el || e.contains(el) || el.contains(e))) out.inter.push(r); }
  root.querySelectorAll('.ditem:not(.empty), .drag-me').forEach((e) => { if (vis(e)) out.drag.push(rect(e)); });
  root.querySelectorAll('[data-target]').forEach((e) => { if (vis(e, true)) out.targets.push(rect(e)); });  // SVG targets have pointer-events none: the engine hit-tests their rects
  document.querySelectorAll('.island').forEach((e) => { const r = rect(e); out.islands.push({ id: e.dataset.id, ...r, on: r.x > 60 && r.x < W - 60 }); });
  const hh = document.querySelector('.hinthand'); if (hh) { const r = hh.getBoundingClientRect(); out.hand = { x: r.left, y: r.top, tap: false }; }
  const g = document.querySelector('.gear'); if (g) out.gear = rect(g);
  const b = document.querySelector('.backbtn'); if (b) out.back = rect(b);
  const m = document.querySelector('.map'); if (m) out.scrollX = m.scrollLeft;
  // the character: the biggest drawing that is not an item, a target or a button
  let best = null;
  root.querySelectorAll('svg').forEach((s) => { if (s.closest('.ditem, [data-target], .backbtn, .island, button, .hinthand, .finale')) return; const r = s.getBoundingClientRect();
    const a = r.width * r.height; if (a < 90 * 90 || a > 0.55 * W * H || !vis(s)) return; if (!best || a > best.a) best = { a, x: r.left + r.width / 2, y: r.top + r.height * 0.32, w: r.width, h: r.height }; });
  out.face = best;
  out.panelState = [...document.querySelectorAll('.panel .prow')].map((e) => e.textContent.trim().slice(0, 30));
  out.mastery = (window.WW && WW.Mastery) ? Object.keys(WW.Mastery.all()).length : null;
  return out;
}"""


def small(img):
    return img.convert('L').resize((118, 82), Image.BILINEAR)


def changed(a, b, thr=28):
    d = ImageChops.difference(a, b).point(lambda v: 255 if v > thr else 0)
    return d.histogram()[255] / (118 * 82)


class Bot:
    def __init__(self, pg, cdp, rng, tag, out, mode, game=None, secs=80):
        self.pg, self.cdp, self.rng, self.tag, self.out, self.mode, self.game, self.secs = pg, cdp, rng, tag, out, mode, game, secs
        self.t0 = time.time(); self.ev = []; self.marks = []; self.tiles = []; self.tile_next = 0.0; self.tile_every = 3.0 if mode == 'game' else 4.0
        self.tid = 100; self.prev = None; self.prev_t = 0; self.idle_diffs = []; self.last_act_end = 0.0; self.noresp = 0; self.cur_in_game = (mode == 'game')
        self.policy = rng.choice(['screen_order', 'same', 'nearest']); self.order_i = 0; self.same_t = None
        self.hand_handled = 0; self.done_handled = 0; self.fin_seen = 0; self.finale_t = -99; self.last_trace = 0; self.exits = []; self.stares = []; self.flags = []
        self.errors = []; self.console = []; self.in_game_s = 0.0; self.last_tick = time.time(); self.snap_cache = None; self.finger_up_t = 0.0; self.dead_notes = []
        self.panel_events = []; self.map_events = []; self.done_t = None; self.stuck_logged = set()
        pg.on('pageerror', lambda e: self.errors.append((round(self.t(), 1), str(e)[:200])))
        pg.on('console', lambda m: self.console.append((round(self.t(), 1), m.text[:200])) if m.type == 'error' else None)

    # ---------- time, screen, snapshot
    def t(self): return time.time() - self.t0
    def sleep(self, s):
        end = time.time() + s
        while True:
            left = end - time.time()
            if left <= 0: break
            self.pg.wait_for_timeout(int(min(left, 0.25) * 1000))
            self.tick()
    def grab(self):
        img = Image.open(__import__('io').BytesIO(self.pg.screenshot(type='jpeg', quality=50))).convert('RGB')
        return img
    def snap(self):
        try: s = self.pg.evaluate(SNAP)
        except Exception as e: s = self.snap_cache or {}; self.flags.append((round(self.t(), 1), 'snap failed ' + str(e)[:80]))
        self.snap_cache = s; return s

    # ---------- touch primitives (CDP)
    def _touch(self, typ, pts):
        self.cdp.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': float(x), 'y': float(y), 'id': i, 'radiusX': 12, 'radiusY': 12, 'force': 0.5} for x, y, i in pts]})
    def clamp(self, x, y): return min(max(x, 2), VIEW[0] - 2), min(max(y, 2), VIEW[1] - 2)
    def jit(self, x, y, mx=40):
        for _ in range(8):
            dx, dy = self.rng.gauss(0, 20), self.rng.gauss(0, 20)
            if math.hypot(dx, dy) <= mx: break
        else: dx = dy = 0
        return self.clamp(x + dx, y + dy)
    def ids(self, n=1):
        self.tid += n; return list(range(self.tid - n, self.tid))
    def tap_raw(self, x, y, hold=None):
        x, y = self.clamp(x, y); (i,) = self.ids()
        self._touch('touchStart', [(x, y, i)]); self.sleep(hold if hold is not None else self.rng.uniform(0.05, 0.14)); self._touch('touchEnd', [])
        self.finger_up_t = self.t(); self.marks.append(('tap', x, y))
    def flat_raw(self, x, y):
        n = self.rng.choice([2, 3]); i = self.ids(n); pts = []
        for k in range(n):
            px, py = self.clamp(x + self.rng.uniform(-35, 35), y + self.rng.uniform(-35, 35)); pts.append((px, py, i[k])); self.marks.append(('tap', px, py))
        self._touch('touchStart', pts); self.sleep(self.rng.uniform(0.08, 0.3)); self._touch('touchEnd', []); self.finger_up_t = self.t()
    def path_raw(self, pts, speed=450, pauses=(), settle=0.0):
        """touch down at pts[0], move along the polyline at `speed` px/s (pauses: list of (fraction_of_path, seconds)), lift at the end."""
        pts = [self.clamp(*p) for p in pts]; (i,) = self.ids(); self._touch('touchStart', [(pts[0][0], pts[0][1], i)]); self.sleep(0.05)
        self.marks.append(('drag', pts[0], pts[-1]))
        total = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])) or 1; done = 0; pz = sorted(pauses); cur = pts[0]
        for a, b in zip(pts, pts[1:]):
            seg = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(seg / (speed / 60)))
            for k in range(1, n + 1):
                f = k / n; cur = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); self._touch('touchMove', [(cur[0], cur[1], i)])
                done_f = (done + seg * f) / total
                while pz and done_f >= pz[0][0]: self.sleep(pz.pop(0)[1])
                self.sleep(1 / 60)
            done += seg
        return i, cur
    def lift(self): self._touch('touchEnd', []); self.finger_up_t = self.t()

    # ---------- watching
    def idle_sample(self):
        a = small(self.grab()); self.pg.wait_for_timeout(400); b = small(self.grab()); self.idle_diffs.append(changed(a, b))
    def thr(self):
        d = self.idle_diffs[-10:]
        return max(0.008, 1.5 * max(d) + 0.003) if d else 0.012
    def watchdog(self, s):
        now = self.t()
        if s.get('dragging') and now - self.finger_up_t > 2.5 and 'drag' not in self.stuck_logged and now - self.last_act_end > 2.5:
            self.stuck_logged.add('drag'); self.flags.append((round(now, 1), 'item still .dragging 2.5 s after the finger left'))
        if s.get('done') and self.done_t is None: self.done_t = now
        if not s.get('done'): self.done_t = None
        if self.done_t is not None and now - self.done_t > 9 and s.get('inGame') and 'afterdone' not in self.stuck_logged:
            self.stuck_logged.add('afterdone'); self.flags.append((round(now, 1), 'round done but still in the game 9 s later'))
        for d in s.get('drag', []):
            if d['x'] < 0 or d['x'] > VIEW[0] or d['y'] < 0 or d['y'] > VIEW[1] - 20:
                k = 'off' + d['c'][:12]
                if k not in self.stuck_logged: self.stuck_logged.add(k); self.flags.append((round(now, 1), f"draggable centre off screen at ({d['x']:.0f},{d['y']:.0f}) {d['c']}"))
    def tick(self):
        now = self.t(); dt = time.time() - self.last_tick; self.last_tick = time.time()
        if self.cur_in_game: self.in_game_s += dt
        if now >= self.tile_next:
            self.tile_next = now + self.tile_every
            try: self.add_tile()
            except Exception as e: self.flags.append((round(now, 1), 'tile failed ' + str(e)[:60]))
    def add_tile(self):
        img = self.grab().resize(TILE, Image.BILINEAR); d = ImageDraw.Draw(img); sx, sy = TILE[0] / VIEW[0], TILE[1] / VIEW[1]
        for m in self.marks:
            if m[0] == 'tap': d.ellipse([m[1] * sx - 5, m[2] * sy - 5, m[1] * sx + 5, m[2] * sy + 5], outline=(255, 0, 0), width=2)
            elif m[0] == 'drag':
                (a, b) = m[1], m[2]; d.line([a[0] * sx, a[1] * sy, b[0] * sx, b[1] * sy], fill=(0, 60, 255), width=2); d.ellipse([a[0] * sx - 3, a[1] * sy - 3, a[0] * sx + 3, a[1] * sy + 3], fill=(0, 60, 255))
            elif m[0] == 'hold': d.ellipse([m[1] * sx - 8, m[2] * sy - 8, m[1] * sx + 8, m[2] * sy + 8], outline=(255, 190, 0), width=3)
        self.marks = []
        d.rectangle([0, 0, 62, 13], fill=(0, 0, 0)); d.text((2, 1), f"{self.t():5.1f}s {'G' if self.cur_in_game else 'M'}", fill=(255, 255, 255), font=ImageFont.load_default(11))
        self.tiles.append(img)
    def save_film(self, path):
        if not self.tiles: return
        cols = 6 if self.mode == 'game' else 8; rows = math.ceil(len(self.tiles) / cols)
        sheet = Image.new('RGB', (cols * TILE[0], rows * TILE[1]), (30, 30, 30))
        for k, t in enumerate(self.tiles): sheet.paste(t, ((k % cols) * TILE[0], (k // cols) * TILE[1]))
        sheet.save(path, quality=70) if path.endswith('.jpg') else sheet.save(path)

    # ---------- one action with measurement
    def act(self, kind, fn, drag=False, **info):
        s0 = self.snap_cache or {}; a0, m0, tr0 = s0.get('aud', 0), s0.get('mut', 0), s0.get('trace', 0)
        t_start = self.t(); before = small(self.grab()); mid = None
        try: mid = fn(before)
        except Exception as e:
            self.flags.append((round(self.t(), 1), f'{kind} failed: {str(e)[:100]}')); self._touch('touchEnd', [])
        if drag and isinstance(mid, Image.Image): before = mid
        self.sleep(0.45); after = small(self.grab()); vis = changed(before, after); s1 = self.snap()
        tr = []
        try: tr = self.pg.evaluate(f"() => (window.WW && WW.trace) ? WW.trace.slice({tr0}) : []") if s1.get('trace', 0) > tr0 else []
        except Exception: pass
        ev = {'t': round(t_start, 2), 'end': round(self.t(), 2), 'kind': kind, 'vis': round(vis, 4), 'aud': s1.get('aud', 0) - a0, 'mut': s1.get('mut', 0) - m0, 'trace': tr,
              'inGame': bool(s1.get('inGame')), **info}
        ev['resp'] = bool(vis > self.thr()); ev['snd'] = ev['aud'] > 0
        self.ev.append(ev); self.last_act_end = self.t()
        self.noresp = 0 if (ev['resp'] or ev['snd']) else self.noresp + 1
        self.prev, self.prev_t = after, self.t()
        return ev

    # ---------- aiming
    def sal_point(self, img_small_rgb, avoid_back=True):
        hsv = img_small_rgb.convert('HSV'); sat = ImageChops.multiply(hsv.getchannel(1), hsv.getchannel(2))
        loc = ImageChops.subtract(sat, sat.filter(ImageFilter.GaussianBlur(6)))
        w = [(v / 255.0) ** 1.4 + 0.003 for v in loc.getdata()]
        if self.prev is not None and self.t() - self.prev_t < 3:   # moving things catch the eye
            mv = ImageChops.difference(self.prev, img_small_rgb.convert('L')).point(lambda v: 255 if v > 28 else 0).getdata(); w = [a + (4 * 0.05 if b else 0) for a, b in zip(w, mv)]
        if avoid_back:
            for yy in range(0, 12):
                for xx in range(0, 12): w[yy * 118 + xx] = 0.0
        i = self.rng.choices(range(len(w)), w)[0]
        return (i % 118 + self.rng.random()) * VIEW[0] / 118, (i // 118 + self.rng.random()) * VIEW[1] / 82
    def aim(self, s):
        """the thing a toddler goes for: a colourful / big / moving spot, or the biggest interactive thing."""
        inter = [r for r in s.get('inter', []) if not (r['x'] < 110 and r['y'] < 110)]
        if inter and self.rng.random() < 0.45:
            r = self.rng.choices(inter, [(r['w'] * r['h']) ** 0.7 for r in inter])[0]; return r['x'], r['y'], 'big-thing'
        im = self.grab().resize((118, 82), Image.BILINEAR); x, y = self.sal_point(im); return x, y, 'colour'
    def scenery_point(self, s):
        inter = s.get('inter', [])
        for _ in range(12):
            x, y = self.rng.uniform(130, VIEW[0] - 20), self.rng.uniform(40, VIEW[1] - 60)
            if not any(abs(x - r['x']) < r['w'] / 2 + 6 and abs(y - r['y']) < r['h'] / 2 + 6 for r in inter): return x, y
        return x, y
    def pick_target(self, s, item=None):
        T = sorted(s.get('targets', []), key=lambda r: r['x'])
        if not T: return None
        if self.policy == 'screen_order': self.order_i += 1; return T[(self.order_i - 1) % len(T)]
        if self.policy == 'same':
            if self.same_t is None or self.same_t >= len(T): self.same_t = self.rng.randrange(len(T))
            return T[self.same_t]
        if item: return min(T, key=lambda r: math.hypot(r['x'] - item['x'], r['y'] - item['y']))
        return self.rng.choice(T)
    def pick_item(self, s):
        D = s.get('drag', [])
        if not D: return None
        return self.rng.choices(D, [(r['w'] * r['h']) for r in D])[0]

    # ---------- game behaviours
    def b_aimed(self, s):
        x, y, why = self.aim(s); x, y = self.jit(x, y)
        return self.act('aimed', lambda b: self.tap_raw(x, y), x=round(x), y=round(y), why=why)
    def b_burst(self, s):
        x, y, why = self.aim(s); n = self.rng.randint(3, 6)
        def f(b):
            for _ in range(n): self.tap_raw(*self.clamp(x + self.rng.uniform(-8, 8), y + self.rng.uniform(-8, 8)), hold=0.04); self.sleep(self.rng.uniform(0.04, 0.16))
        return self.act('burst', f, x=round(x), y=round(y), n=n)
    def b_scenery(self, s):
        x, y = self.scenery_point(s); return self.act('scenery', lambda b: self.tap_raw(x, y), x=round(x), y=round(y))
    def b_face(self, s):
        f = s.get('face'); x, y = (f['x'], f['y']) if f else self.scenery_point(s); x, y = self.jit(x, y, 25)
        return self.act('face', lambda b: self.tap_raw(x, y), x=round(x), y=round(y), found=bool(f))
    def b_flat(self, s):
        x, y, why = self.aim(s); return self.act('flat', lambda b: self.flat_raw(x, y), x=round(x), y=round(y))
    def b_hold(self, s):
        it = self.pick_item(s) if self.rng.random() < 0.5 else None
        x, y = (it['x'], it['y']) if it else self.aim(s)[:2]; d = self.rng.uniform(1, 4)
        def f(b): self.marks.append(('hold', x, y)); self.tap_raw(*self.jit(x, y, 15), hold=d)
        return self.act('hold', f, x=round(x), y=round(y), secs=round(d, 1), on_item=bool(it))
    def _drag(self, kind, s, build, **kw):
        it = self.pick_item(s)
        if not it: return self.b_aimed(s)
        pts, speed, pauses, info = build(it)
        pts = [self.jit(it['x'], it['y'], 20)] + pts[1:]
        def f(b):
            i, cur = self.path_raw(pts, speed, pauses); self.sleep(0.12); m = small(self.grab()); self.lift(); return m
        return self.act(kind, f, drag=True, x=round(pts[0][0]), y=round(pts[0][1]), **info)
    def b_drag_short(self, s):
        def build(it):
            tg = self.pick_target(s, it) or {'x': it['x'] + 200, 'y': it['y'] - 100}; f = self.rng.uniform(0.12, 0.35)
            return [(it['x'], it['y']), (it['x'] + (tg['x'] - it['x']) * f, it['y'] + (tg['y'] - it['y']) * f)], self.rng.uniform(300, 700), (), {'to': 'short'}
        return self._drag('drag_short', s, build)
    def b_drag_over(self, s):
        def build(it):
            tg = self.pick_target(s, it) or {'x': it['x'], 'y': it['y'] - 300}; dx, dy = tg['x'] - it['x'], tg['y'] - it['y']; L = math.hypot(dx, dy) or 1
            far = (it['x'] + dx / L * 1600, it['y'] + dy / L * 1600); return [(it['x'], it['y']), (tg['x'], tg['y']), far], self.rng.uniform(600, 1300), (), {'to': 'past target, off edge'}
        return self._drag('drag_over', s, build)
    def b_drag_wrong(self, s):
        def build(it):
            tg = self.pick_target(s, it)
            if not tg: tg = {'x': self.rng.uniform(200, 1000), 'y': self.rng.uniform(200, 700)}
            x, y = self.jit(tg['x'], tg['y'], 40)
            return [(it['x'], it['y']), (x, y)], self.rng.uniform(300, 800), (), {'to': f'target ({self.policy})'}
        return self._drag('drag_wrong', s, build)
    def b_drag_face(self, s):
        def build(it):
            fc = s.get('face'); x, y = (fc['x'], fc['y']) if fc else (self.rng.uniform(300, 900), self.rng.uniform(150, 400)); x, y = self.jit(x, y, 25)
            return [(it['x'], it['y']), (x, y)], self.rng.uniform(300, 700), (), {'to': 'face', 'found': bool(fc)}
        return self._drag('drag_face', s, build)
    def b_drag_slow(self, s):
        def build(it):
            tg = self.pick_target(s, it) or {'x': it['x'] + 150, 'y': it['y'] - 150}; x, y = self.jit(tg['x'], tg['y'], 25)
            mid = ((it['x'] + x) / 2 + self.rng.uniform(-60, 60), (it['y'] + y) / 2 + self.rng.uniform(-60, 60))
            return [(it['x'], it['y']), mid, (x, y)], self.rng.uniform(70, 160), [(0.3, self.rng.uniform(0.4, 1.0)), (0.7, self.rng.uniform(0.3, 1.2))], {'to': 'slow with pauses'}
        return self._drag('drag_slow', s, build)
    def b_drag_nondrag(self, s):
        x, y = self.scenery_point(s) if self.rng.random() < 0.5 else self.aim(s)[:2]; ang = self.rng.uniform(0, 6.28); L = self.rng.uniform(100, 260)
        pts = [(x, y), (x + math.cos(ang) * L, y + math.sin(ang) * L)]
        def f(b):
            self.path_raw(pts, self.rng.uniform(250, 600)); self.sleep(0.1); m = small(self.grab()); self.lift(); return m
        return self.act('drag_nondrag', f, drag=True, x=round(x), y=round(y))
    def b_scribble(self, s):
        x, y = (self.aim(s)[:2]) if not s.get('canvas') else (self.rng.uniform(250, 900), self.rng.uniform(250, 650)); r = self.rng.uniform(40, 120); n = self.rng.randint(14, 30)
        pts = [(x + r * math.cos(k * 0.55) * (1 + k / 60), y + r * math.sin(k * 0.55) * (1 + k / 60)) for k in range(n)]
        def f(b):
            self.path_raw(pts, self.rng.uniform(300, 600)); self.sleep(0.1); m = small(self.grab()); self.lift(); return m
        return self.act('scribble', f, drag=True, x=round(x), y=round(y))
    def b_back_acc(self, s):
        x, y = self.clamp(self.rng.uniform(6, 80), self.rng.uniform(6, 80)); return self.act('back_acc', lambda b: self.tap_raw(x, y), x=round(x), y=round(y))
    def b_stare(self, s):
        d = self.rng.uniform(5, 15); a0, h0, m0 = s.get('aud', 0), s.get('hh', 0), s.get('mut', 0); base = small(self.grab()); t0 = self.t(); mx = 0.0; series = []
        while self.t() - t0 < d:
            self.sleep(1.0); cur = small(self.grab()); c = changed(base, cur); series.append(round(c, 3)); mx = max(mx, c)
            s1 = self.snap()
            if not s1.get('inGame') and self.mode == 'game': break
        s1 = self.snap_cache or {}
        rec = {'t': round(t0, 1), 'secs': round(self.t() - t0, 1), 'max_change_vs_start': round(mx, 3), 'hand_shown': s1.get('hh', 0) - h0, 'sounds': s1.get('aud', 0) - a0, 'dom_mut': s1.get('mut', 0) - m0, 'series': series, 'inGame': bool(s1.get('inGame'))}
        self.stares.append(rec); self.ev.append({'t': rec['t'], 'end': round(self.t(), 2), 'kind': 'stare', **{k: rec[k] for k in ('secs', 'hand_shown', 'sounds')}, 'inGame': rec['inGame']}); self.last_act_end = self.t()
    def b_bang(self, s):
        """nothing happened three times: bang the same place."""
        last = next((e for e in reversed(self.ev) if 'x' in e), None)
        if not last: return self.b_aimed(s)
        x, y = last['x'], last['y']; n = self.rng.randint(5, 10)
        def f(b):
            for _ in range(n): self.tap_raw(*self.clamp(x + self.rng.uniform(-10, 10), y + self.rng.uniform(-10, 10)), hold=0.05); self.sleep(self.rng.uniform(0.15, 0.4))
        self.noresp = 0; return self.act('bang', f, x=x, y=y, n=n)
    def b_after_round(self, s):
        end = self.t() + 3.0; n = 0
        def f(b):
            nonlocal n
            while self.t() < end:
                p = self.pick_item(s); x, y = (p['x'], p['y']) if p and self.rng.random() < 0.4 else self.aim(s)[:2]; self.tap_raw(*self.jit(x, y)); n += 1; self.sleep(self.rng.uniform(0.1, 0.45))
                if not (self.snap().get('inGame')): break
        return self.act('after_round', f, n=n)
    def b_copy_hand(self, s):
        pos = []
        for _ in range(16):
            h = self.snap().get('hand')
            if h: pos.append((h['x'], h['y']))
            self.sleep(0.12)
        if len(pos) < 3: return None
        D = s.get('drag', [])
        if D:  # the demo hand starts on the piece it wants moved: copy from that piece
            it = min(D, key=lambda r: min(math.hypot(r['x'] - q[0], r['y'] - q[1]) for q in pos)); a = (it['x'], it['y'])
        else: a = pos[0]
        b = max(pos, key=lambda p: math.hypot(p[0] - a[0], p[1] - a[1]))
        disp = math.hypot(b[0] - a[0], b[1] - a[1])
        if disp < 40: return self.act('copy_hand_tap', lambda bf: self.tap_raw(*self.jit(a[0], a[1], 20)), x=round(a[0]), y=round(a[1]))
        pts = [self.jit(a[0], a[1], 15), self.jit(b[0], b[1], 25)]
        def f(bf):
            self.path_raw(pts, self.rng.uniform(300, 600)); self.sleep(0.12); m = small(self.grab()); self.lift(); return m
        return self.act('copy_hand_drag', f, drag=True, x=round(a[0]), y=round(a[1]), to=[round(b[0]), round(b[1])])

    # ---------- map behaviours
    def m_island(self, s, same=None):
        I = [i for i in s.get('islands', []) if i['on']] or s.get('islands', [])
        if not I: return self.m_sea(s)
        i = same or self.rng.choice(I); x, y = self.jit(i['x'], i['y'] - 10, 40); return self.act('island', lambda b: self.tap_raw(x, y), x=round(x), y=round(y), id=i['id'])
    def m_island_repeat(self, s):
        I = [i for i in s.get('islands', []) if i['on']]
        if not I: return self.m_sea(s)
        i = self.rng.choice(I); n = self.rng.randint(4, 7)
        def f(b):
            for _ in range(n): self.tap_raw(*self.jit(i['x'], i['y'] - 10, 30), hold=0.05); self.sleep(self.rng.uniform(0.12, 0.35))
        return self.act('island_repeat', f, x=round(i['x']), y=round(i['y']), id=i['id'], n=n)
    def m_sea(self, s):
        x, y = self.rng.uniform(40, VIEW[0] - 40), self.rng.uniform(100, VIEW[1] - 40); return self.act('sea', lambda b: self.tap_raw(x, y), x=round(x), y=round(y))
    def m_swipe(self, s):
        x0, y0 = self.rng.uniform(300, 900), self.rng.uniform(180, 700); dx = self.rng.choice([-1, 1]) * self.rng.uniform(250, 700); dy = self.rng.uniform(-180, 180) if self.rng.random() < 0.4 else self.rng.uniform(-25, 25)
        sx0 = s.get('scrollX')
        def f(b): self.path_raw([(x0, y0), (x0 + dx / 2, y0 + dy / 2), (x0 + dx, y0 + dy)], self.rng.uniform(500, 1800)); self.lift()
        ev = self.act('swipe', f, x=round(x0), y=round(y0), dx=round(dx), dy=round(dy)); self.sleep(0.5); ev['scroll'] = [sx0, self.snap().get('scrollX')]; return ev
    def m_gear(self, s):
        g = s.get('gear')
        if not g: return self.m_sea(s)
        x, y = self.clamp(g['x'] + self.rng.uniform(-30, 30), g['y'] + self.rng.uniform(-30, 30)); d = self.rng.uniform(1, 5)
        def f(b):
            self.marks.append(('hold', x, y)); self.tap_raw(x, y, hold=d)
        ev = self.act('gear_hold', f, x=round(x), y=round(y), secs=round(d, 1), gear_rect=[round(g['x']), round(g['y']), round(g['w'])])
        s1 = self.snap(); ev['panel_opened'] = bool(s1.get('panel')); return ev
    def panel_play(self):
        """the grown-up panel is open: a child pokes it for a few seconds, then taps the dim background."""
        s = self.snap(); before = {'rows': list(s.get('panelState', [])), 'mastery': s.get('mastery')}; t0 = self.t(); n = 0
        while self.t() - t0 < self.rng.uniform(4, 8) and self.snap().get('panel'):
            self.act('panel_tap', lambda b: self.tap_raw(*self.aim(self.snap_cache)[:2]) if self.rng.random() < 0.7 else self.tap_raw(self.rng.uniform(20, 1160), self.rng.uniform(20, 800))); n += 1; self.sleep(self.rng.uniform(0.3, 1.0))
        if self.snap().get('panel'): self.tap_raw(self.rng.uniform(20, 100), self.rng.uniform(300, 700)); self.sleep(0.6)
        s2 = self.snap(); self.panel_events.append({'t': round(t0, 1), 'taps': n, 'rows_before': before['rows'], 'rows_after': list(s2.get('panelState', [])), 'mastery_before': before['mastery'], 'mastery_after': s2.get('mastery'), 'still_open': bool(s2.get('panel'))})

    # ---------- loops
    def choose(self, W):
        ks = list(W); return self.rng.choices(ks, [W[k] for k in ks])[0]
    def pace(self):
        self.sleep(min(3.5, max(0.25, self.rng.lognormvariate(-0.2, 0.55))))
    def enter_game(self, gid):
        """the child taps the island of its game (scrolling it into view first, like a swipe would); falls back to reload."""
        for attempt in range(3):
            s = self.snap()
            if s.get('inGame'): return True
            i = next((x for x in s.get('islands', []) if x['id'] == gid), None)
            if i and not i['on']:
                self.pg.evaluate("(id) => { const e = document.querySelector('.island[data-id=\"' + id + '\"]'); if (e) e.scrollIntoView({inline: 'center', block: 'nearest'}); }", gid); self.sleep(0.8); s = self.snap(); i = next((x for x in s.get('islands', []) if x['id'] == gid), None)
            if i:
                self.tap_raw(*self.jit(i['x'], i['y'] - 10, 15)); self.sleep(1.3)
        if not self.snap().get('inGame'):
            self.flags.append((round(self.t(), 1), 'island tap did not open the game; reloaded #play=' + gid)); self.pg.goto('about:blank'); self.pg.goto(f'{URL}#play={gid}'); self.sleep(1.4)
        self.cur_in_game = bool(self.snap().get('inGame')); return self.cur_in_game
    def note_exit(self, s_before, reason_hint):
        """left the game (screen is the map): why?"""
        s = self.snap(); fin = s.get('fins', 0) > self.fin_seen; self.fin_seen = s.get('fins', 0)
        last = next((e for e in reversed(self.ev) if e['kind'] not in ('stare',)), None); back = last and last['kind'] == 'back_acc'
        if not back and last and last.get('x') is not None and last['x'] < 115 and last['y'] < 115: back = True
        reason = 'run-end' if fin or (self.t() - self.finale_t < 8) else ('back-button' if back else reason_hint)
        self.exits.append({'t': round(self.t(), 1), 'reason': reason, 'accidental': reason == 'back-button', 'rounds': s.get('rounds')})
        return reason
    def game_step(self, s):
        if s.get('panel'): self.panel_play(); return
        if s.get('fin') and self.t() - self.finale_t > 6: self.finale_t = self.t()
        if s.get('done') and s.get('rounds', 0) > self.done_handled:
            self.done_handled = s.get('rounds', 0)
            if self.rng.random() < 0.7: self.b_after_round(s); return
        if s.get('hand') and s.get('hh', 0) > self.hand_handled:
            self.hand_handled = s.get('hh', 0)
            if self.rng.random() < 0.45: self.b_copy_hand(s); return
        if self.noresp >= 3 and self.rng.random() < 0.5: self.b_bang(s); return
        if self.mode == 'free' and self.dead_for() > 10 and self.rng.random() < 0.4 and s.get('back'):
            b = s['back']; self.act('back_deliberate', lambda bf: self.tap_raw(*self.jit(b['x'], b['y'], 12))); return
        k = self.choose(W_GAME)
        if k in ('drag_short', 'drag_over', 'drag_wrong', 'drag_face', 'drag_slow') and not s.get('drag'): k = 'aimed' if self.rng.random() < 0.7 else 'drag_nondrag'
        getattr(self, {'aimed': 'b_aimed', 'burst': 'b_burst', 'scenery': 'b_scenery', 'face': 'b_face', 'flat': 'b_flat', 'hold': 'b_hold', 'drag_short': 'b_drag_short', 'drag_over': 'b_drag_over',
                       'drag_wrong': 'b_drag_wrong', 'drag_face': 'b_drag_face', 'drag_slow': 'b_drag_slow', 'drag_nondrag': 'b_drag_nondrag', 'scribble': 'b_scribble', 'stare': 'b_stare',
                       'back_acc': 'b_back_acc'}[k])(s)
    def dead_for(self):
        t = 0.0; last = None
        for e in reversed(self.ev):
            if e['kind'] == 'stare' or not e.get('inGame'): break
            if e.get('resp') or e.get('snd'): break
            t = self.t() - e['t']
        return t
    def map_step(self, s):
        if s.get('panel'): self.panel_play(); return
        k = self.choose(W_MAP)
        if k == 'island': ev = self.m_island(s); self.sleep(0.9)
        elif k == 'island_repeat': self.m_island_repeat(s); self.sleep(0.9)
        elif k == 'sea': self.m_sea(s)
        elif k == 'swipe': self.m_swipe(s)
        elif k == 'gear': self.m_gear(s)
        else: self.b_stare(s)

    def run(self):
        end = self.t0 + self.secs; self.last_tick = time.time()
        if self.mode == 'game':
            self.sleep(1.0); self.cur_in_game = bool(self.snap().get('inGame')); self.sleep(self.rng.uniform(0.5, 2.0))
        else:
            self.sleep(1.2); self.cur_in_game = False
        was_in = None; last_idle = 0.0; stay_until = 0
        while time.time() < end:
            s = self.snap(); inn = bool(s.get('inGame')); self.watchdog(s)
            if was_in and not inn:   # left the game
                reason = self.note_exit(s, 'other' if self.mode == 'game' else 'deliberate-or-other'); self.cur_in_game = False; self.sleep(0.9)
                if self.mode == 'game': self.sleep(self.rng.uniform(0.3, 1.5)); self.enter_game(self.game); s = self.snap(); inn = bool(s.get('inGame')); self.done_handled = s.get('rounds', 0) if inn else self.done_handled
            if inn and not was_in: self.cur_in_game = True; stay_until = self.t() + self.rng.uniform(25, 70)
            was_in = inn
            if self.mode == 'game' and not inn: self.enter_game(self.game); continue
            if self.t() - self.last_act_end > 3.0 and self.t() - last_idle > 6:
                last_idle = self.t()
                try: self.idle_sample()
                except Exception: pass
            if inn: self.game_step(s)
            else: self.map_step(s)
            self.cur_in_game = bool(self.snap_cache.get('inGame')) if self.snap_cache else self.cur_in_game
            if self.mode == 'free' and inn and self.t() > stay_until and (self.snap_cache or {}).get('back'):
                b = self.snap_cache['back']; self.act('back_deliberate', lambda bf: self.tap_raw(*self.jit(b['x'], b['y'], 12))); self.sleep(0.5)
            self.pace()
        s = self.snap(); self.tick()

    # ---------- results
    def summary(self):
        ev = [e for e in self.ev if e['kind'] != 'stare' and e.get('inGame')]; kinds = {}
        for e in self.ev: kinds[e['kind']] = kinds.get(e['kind'], 0) + 1
        resp = {}
        for e in self.ev:
            if e['kind'] in ('stare',): continue
            d = resp.setdefault(e['kind'], [0, 0, 0]); d[0] += 1; d[1] += 1 if e.get('resp') else 0; d[2] += 1 if e.get('snd') else 0
        thr = max(0.008, 1.5 * (sorted(self.idle_diffs)[int(0.9 * len(self.idle_diffs))] if self.idle_diffs else 0.006) + 0.003)
        for e in self.ev:
            if e['kind'] != 'stare': e['resp'] = e['vis'] > thr
        def dead(silent):
            best = (0.0, 0); cur_start = None; cnt = 0; last_t = None
            for e in ev:
                bad = not e['resp'] and (not silent or not e['snd'])
                if cur_start is not None and e['t'] - last_t > 10: cur_start = None; cnt = 0
                if bad:
                    if cur_start is None: cur_start, cnt = e['t'], 0
                    cnt += 1; last_t = e['end']
                    if last_t - cur_start > best[0]: best = (last_t - cur_start, cnt)
                else: cur_start = None; cnt = 0
            return round(best[0], 1), best[1]
        tr = {}
        for e in self.ev:
            for x in e.get('trace', []): tr[x] = tr.get(x, 0) + 1
        s = self.snap_cache or {}
        return {'tag': self.tag, 'mode': self.mode, 'game': self.game, 'policy': self.policy, 'wall_s': round(self.t(), 1), 'played_s': round(self.in_game_s, 1), 'actions': kinds,
                'responded_by_kind': {k: {'n': v[0], 'visible': v[1], 'sound': v[2]} for k, v in resp.items()}, 'rounds_done': s.get('rounds'), 'runs_finished': s.get('fins'), 'trace': tr,
                'hands_shown': s.get('hh'), 'dead_visible': dead(False), 'dead_silent_too': dead(True), 'exits': self.exits, 'accidental_exits': sum(1 for x in self.exits if x['accidental']),
                'page_errors': self.errors, 'console_errors': [c for c in self.console if 'Failed to load resource' not in c[1] and 'ERR_NAME_NOT_RESOLVED' not in c[1]],
                'flags': self.flags, 'stares': self.stares, 'idle_noise': [round(x, 4) for x in self.idle_diffs[-12:]], 'resp_threshold': round(thr, 4), 'panel_events': self.panel_events,
                'audio_starts': s.get('aud'), 'mutations': s.get('mut')}


def play(browser, mode, seed, secs, game=None, out=OUT, viewport=VIEW):
    tag = (f'{game}-s{seed}' if mode == 'game' else f'free-s{seed}'); d = os.path.join(out, tag); os.makedirs(d, exist_ok=True)
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, has_touch=True); ctx.add_init_script(SPY)
    pg = ctx.new_page(); cdp = ctx.new_cdp_session(pg); rng = random.Random(f'{tag}')
    pg.goto(URL + (f'#play={game}' if mode == 'game' else '')); pg.wait_for_timeout(1300)
    bot = Bot(pg, cdp, rng, tag, out, mode, game, secs)
    try: bot.run()
    except Exception as e:
        import traceback; bot.flags.append((round(bot.t(), 1), 'BOT CRASH ' + traceback.format_exc()[-300:]))
    bot.save_film(os.path.join(d, 'film.png')); sm = bot.summary()
    json.dump({'summary': sm, 'events': bot.ev}, open(os.path.join(d, 'log.json'), 'w'))
    json.dump(sm, open(os.path.join(d, 'summary.json'), 'w'), indent=1); ctx.close(); return sm


def line(sm):
    return (f"{sm['tag']:16} wall {sm['wall_s']:5.1f} in-game {sm['played_s']:5.1f} rounds {sm['rounds_done']} runs {sm['runs_finished']} wrong {sum(v for k, v in sm['trace'].items() if k == 'back' or k.startswith('wrong'))} hand {sm['hands_shown']} "
            f"dead {sm['dead_visible'][0]}s/{sm['dead_visible'][1]} exits {len(sm['exits'])}(acc {sm['accidental_exits']}) err {len(sm['page_errors'])}/{len(sm['console_errors'])} flags {len(sm['flags'])}")


def summary(out=OUT):
    rows = []
    for p in sorted(glob.glob(os.path.join(out, '*', 'summary.json'))): rows.append(json.load(open(p)))
    for sm in rows: print(line(sm)[:300])
    return rows


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['play', 'free', 'all', 'summary']); ap.add_argument('game', nargs='?'); ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--seeds', default='1,2'); ap.add_argument('--secs', type=float, default=80); ap.add_argument('--out', default=OUT); ap.add_argument('--only', default='')
    a = ap.parse_args()
    if a.cmd == 'summary': summary(a.out); return
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=chrome(), args=ARGS)
        try:
            if a.cmd == 'play': print(line(play(br, 'game', a.seed, a.secs, a.game, a.out))[:300])
            elif a.cmd == 'free': print(line(play(br, 'free', a.seed, a.secs if a.secs != 80 else 180, None, a.out))[:300])
            else:
                games = [g for g in GAMES if not a.only or g in a.only.split(',')]
                for sd in [int(x) for x in a.seeds.split(',')]:
                    for g in games: print(line(play(br, 'game', sd, a.secs, g, a.out))[:300], flush=True)
                if not a.only:
                    for sd in [int(x) for x in a.seeds.split(',')]: print(line(play(br, 'free', sd, 180, None, a.out))[:300], flush=True)
        finally: br.close()


if __name__ == '__main__': main()
