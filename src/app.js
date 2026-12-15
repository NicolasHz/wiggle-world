{
const { h, render } = preact;
const { useState, useEffect, useLayoutEffect, useRef, useMemo, useContext, useErrorBoundary } = preactHooks;
const html = htm.bind(h);
const D = DATA;
const { COLORS, FRUITS, ANIMALS, SHAPES, COUNT_ITEMS, PARTS, VEHICLES, DRESS_ANIMALS, BATH_ANIMALS, SHADOWS, P, L, cap } = D;

/* ================= helpers ================= */
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickNot = (arr, x) => pick(arr.filter((a) => a !== x));
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (arr, n) => shuffle(arr).slice(0, n);
const arr = (x) => (Array.isArray(x) ? x : [x]);
const praise = () => pick(P.praise);
let _uid = 0; const uid = () => ++_uid;
const center = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* pacing (ux.md 4.6): nothing in a game loop waits longer than 2.5 s */
const PACE = {
  pick: 1600,      // correct choice -> next prompt
  party: 300,      // round complete -> confetti + yay
  round: 2500,     // round complete -> next round on screen
  finale: 2500,    // last round complete -> back on the map
  firstHint: 1900, // first demo hand: about 1.5 s after the items have popped in
};
function useTimers() {
  const t = useRef([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  return (fn, ms) => { const id = setTimeout(fn, ms); t.current.push(id); return id; };
}

/* ================= saved mastery (educator.md section 4) =================
   One record per game in localStorage 'ww-mastery': { [gameId]: { lv, best, streak, at } }.
   Without storage (private mode, quota, blocked) it keeps working for this page session.
   - A run is RUN_ROUNDS rounds, all at the saved level: the level never changes inside a run.
   - Clean run (every round: at most 1 wrong try and no demo hand needed) -> up one level after UP_AFTER clean runs in a row.
   - A run that needed the demo hand in every round -> down one level. A run never moves more than one level.
   - Back after WARMUP_MS or more: the first round of the run is a warm-up one level lower (educator.md 4).
   - Leaving early (back button) records nothing.
   Games use it through useRun() below; the grown-up panel calls Mastery.reset(). */
const RUN_ROUNDS = 3, UP_AFTER = 2, WARMUP_MS = 20 * 3600e3; // educator.md 4: up after 2 clean runs in a row
const Mastery = (() => {
  const KEY = 'ww-mastery';
  let mem = {};
  try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); if (v && typeof v === 'object') mem = v; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
  const rec = (id) => ({ lv: 0, best: 0, streak: 0, at: 0, ...(mem[id] || {}) });
  const clampLv = (lv, levels) => Math.max(0, Math.min((levels || 1) - 1, lv | 0));
  return {
    level: (id, levels) => clampLv(rec(id).lv, levels),
    /* start a run: { lv, warm } (warm = level of the first round) */
    start(id, levels) {
      const r = rec(id), lv = clampLv(r.lv, levels), now = Date.now();
      const warm = r.at && now - r.at > WARMUP_MS && lv > 0 ? lv - 1 : lv;
      if (id) { mem[id] = { ...r, at: now }; save(); }
      return { lv, warm };
    },
    /* finish a run: rounds = [{ wrong, help }] -> { from, to } */
    finish(id, levels, rounds) {
      const r = rec(id), from = clampLv(r.lv, levels);
      const clean = rounds.length > 0 && rounds.every((x) => x.wrong <= 1 && !x.help);
      const struggled = rounds.length > 0 && rounds.every((x) => x.help > 0);
      let to = from, streak = clean ? r.streak + 1 : 0;
      if (clean && streak >= UP_AFTER) { to = clampLv(from + 1, levels); streak = 0; }
      else if (struggled) to = clampLv(from - 1, levels);
      if (id) { mem[id] = { lv: to, best: Math.max(r.best, to), streak, at: Date.now() }; save(); }
      return { from, to, clean, struggled };
    },
    reset(id) { if (id) delete mem[id]; else mem = {}; save(); },
    all: () => JSON.parse(JSON.stringify(mem)),
  };
})();

/* the game being played: { id, end() }. Provided by the app shell around every game. */
const GameCtx = preact.createContext({ id: null, end: () => {} });

/* useRun: a game's link to Mastery and to the end of the run.
     const run = useRun({ levels: 3 });          // levels this game's make() understands (0-based)
     run.level        level for the current round (fixed for the run; round 0 may be a warm-up)
     run.round        index of the current round (0 .. rounds-1)
     run.wrong()      count a wrong try in this round
     run.help()       the demo hand had to help in this round (idle, repeated taps, second wrong try)
     run.roundDone()  call when a round is complete. Returns true when it was the last round:
                      the run is saved and the shell celebrates and returns to the map by itself. */
function useRun({ levels = 3, rounds = RUN_ROUNDS } = {}) {
  const ctx = useContext(GameCtx) || {};
  const R = useRef(null);
  if (!R.current) R.current = { ...Mastery.start(ctx.id, levels), i: 0, log: [], cur: { wrong: 0, help: 0 }, over: false };
  const st = R.current;
  return useMemo(() => ({
    get level() { return st.i === 0 ? st.warm : st.lv; },
    get round() { return st.i; },
    rounds,
    wrong() { st.cur.wrong++; },
    help() { st.cur.help++; },
    roundDone() {
      if (st.over) return true;
      st.log.push(st.cur); st.cur = { wrong: 0, help: 0 }; st.i++;
      if (st.i < rounds) return false;
      st.over = true; st.result = Mastery.finish(ctx.id, levels, st.log);
      if (ctx.end) ctx.end();
      return true;
    },
  }), []);
}

/* ================= audio engine ================= */
let actx = null, sfxBus = null, voiceBus = null;
/* Calm mode (grown-up gear, saved as ww-calm): no music, no confetti, quieter effects. For the evening or a tired child. */
const Calm = (() => {
  let on = false; try { on = localStorage.getItem('ww-calm') === '1'; } catch (e) {}
  const show = () => { try { document.documentElement.classList.toggle('calm', on); } catch (e) {} };
  show();
  return { get on() { return on; }, set(v) { on = !!v; try { localStorage.setItem('ww-calm', on ? '1' : '0'); } catch (e) {} show(); if (sfxBus) sfxBus.gain.value = on ? 0.4 : 0.8; Theme.apply(); } };
})();
let muted = false;
const voiceOn = !!(window.VOICE && Object.keys(window.VOICE).length); // the build ships no voice: games explain themselves with pictures and wiggles
try { muted = localStorage.getItem('ww-muted') === '1'; } catch (e) {}
function ac() {
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      sfxBus = actx.createGain(); sfxBus.gain.value = Calm.on ? 0.4 : 0.8; sfxBus.connect(actx.destination);
      voiceBus = actx.createGain(); voiceBus.gain.value = 1; voiceBus.connect(actx.destination);
      const b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0);
    }
    if (actx.state !== 'running') { const r = actx.resume(); if (r && r.catch) r.catch(() => {}); }
  } catch (e) {}
  return actx;
}
let wakeLock = null;
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) {}
}
/* A tablet left alone: after Idle.ms without a touch the screen may dim again and the music fades out. The next touch brings both back. */
const Idle = { ms: 2 * 60e3, on: false, t: 0,
  touch() {
    clearTimeout(Idle.t); Idle.on = false;
    Idle.t = setTimeout(() => { Idle.on = true; if (wakeLock) wakeLock.release().catch(() => {}); Theme.apply(); }, Idle.ms);
  } };
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // iOS: play even with the silent switch on
  Idle.touch(); ac(); keepAwake(); Theme.apply();
}
/* Background theme: one quiet loop (window.MUSIC, injected by the build from assets/music/theme.mp3). It starts on the first
   touch, plays softer inside a game than on the map, and is silent in the games that make music or animal calls themselves.
   Grown-ups switch it in the gear panel (saved as ww-music); the Sound switch silences it too. */
const Theme = (() => {
  const VOL = { map: 0.2, game: 0.11, off: 0 }, QUIET = ['musicbars', 'music', 'animals'];
  let on = true, where = 'map', src = null, gain = null, loading = false;
  try { on = localStorage.getItem('ww-music') !== '0'; } catch (e) {}
  const level = () => (on && !muted && !Calm.on && !Idle.on ? VOL[where] : 0);
  const edges = (buf) => { // an mp3 decodes with a few ms of silence at each end: loop between the first and the last real sample
    const d = buf.getChannelData(0), n = d.length; let a = 0, b = n - 1;
    while (a < n && Math.abs(d[a]) < 2e-4) a++; while (b > a && Math.abs(d[b]) < 2e-4) b--;
    return [a / buf.sampleRate, (b + 1) / buf.sampleRate];
  };
  function apply() {
    const c = actx; if (!c || !window.MUSIC) return;
    if (level() > 0 && !src && !loading) {
      loading = true;
      decodeB64('m:theme', window.MUSIC).then((buf) => {
        loading = false; if (!buf || src) return;
        try {
          const [a, b] = edges(buf);
          gain = c.createGain(); gain.gain.value = 0; gain.connect(c.destination);
          src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = a; src.loopEnd = b; src.connect(gain); src.start(0, a);
          apply();
        } catch (e) { src = null; }
      });
    }
    if (gain) { try { gain.gain.cancelScheduledValues(c.currentTime); gain.gain.setTargetAtTime(level(), c.currentTime, 0.35); } catch (e) { gain.gain.value = level(); } }
  }
  return { get on() { return on; }, set(v) { on = !!v; try { localStorage.setItem('ww-music', on ? '1' : '0'); } catch (e) {} apply(); },
    at(gameId, rest) { where = rest ? 'off' : !gameId ? 'map' : QUIET.includes(gameId) ? 'off' : 'game'; apply(); }, apply, level };
})();
function tone(f, d = 0.25, type = 'sine', v = 0.25, at = 0, f2 = null) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + 0.05);
}
function noise(d = 0.2, v = 0.2, at = 0, freq = 1000) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + at, b = c.createBuffer(1, Math.floor(c.sampleRate * d), c.sampleRate), data = b.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b;
  const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq;
  const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(t);
}
/* recorded / instrument samples (window.SFX, base64 mp3 injected by the build) */
function playSfx(name, rate = 1, vol = 1, at = 0) {
  if (muted) return; const b64 = (window.SFX || {})[name]; if (!b64) return;
  const c = ac(); if (!c) return;
  decodeB64('s:' + name, b64).then((buf) => {
    if (!buf) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(sfxBus); s.start(c.currentTime + at);
  });
}
const XYLO = [[1, 1176.9], [2, 1327.7], [3, 1408.4], [4, 1575.3]];
function xylo(f, vol = 1) { // real xylophone bars, pitched to the note (an octave up, near where they were recorded)
  const t = f * 2, [n, f0] = XYLO.reduce((a, b) => (Math.abs(Math.log(b[1] / t)) < Math.abs(Math.log(a[1] / t)) ? b : a));
  playSfx('xylo' + n, t / f0, vol);
}
const sfx = {
  pop() { playSfx('pop', rand(0.92, 1.12), 0.9); },
  tap() { playSfx('pop', 1.35, 0.45); },
  boing() { playSfx('wiggle', 0.85, 0.7); },
  oops() { playSfx('oops', 1, 0.6); },   // never louder than plunk (ux.md 6.2); the files share one loudness
  yay() { playSfx('yay', 1, 0.9); },
  chomp() { playSfx('chomp', 1, 1); playSfx('chomp', 1.08, 0.8, 0.3); },
  sparkle() { playSfx('snap', 1.5, 0.6); },
  plunk() { playSfx('snap', 1, 0.9); },
  wiggle() { playSfx('wiggle', rand(0.95, 1.08), 0.8); },
  note(f) { xylo(f, 0.95); },
  whoosh() { noise(0.35, 0.14, 0, 1400); },
  water() { noise(0.7, 0.08, 0, 3500); for (let i = 0; i < 5; i++) playSfx('pop', rand(1.2, 1.7), 0.35, i * 0.11); },
};

/* voice + recordings: pre-rendered clips (VOICE / RECS are injected by the build as base64 mp3) */
const bufCache = new Map();
function decodeB64(key, b64) {
  if (bufCache.has(key)) return bufCache.get(key);
  const p = new Promise((res) => {
    try {
      const bin = atob(b64), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const ok = (b) => res(b), bad = () => res(null);
      const r = ac().decodeAudioData(u.buffer, ok, bad);
      if (r && r.then) r.then(ok, bad);
    } catch (e) { res(null); }
  });
  bufCache.set(key, p); return p;
}
const missing = new Set();
let voiceSrcs = [], sayTok = 0;
function hush() { sayTok++; voiceSrcs.forEach((s) => { try { s.stop(); } catch (e) {} }); voiceSrcs = []; }
async function say(lines, delay = 0) {
  hush(); const tok = sayTok;
  if (muted || !voiceOn) return;
  if (delay) await new Promise((r) => setTimeout(r, delay));
  if (tok !== sayTok) return;
  const c = ac(); if (!c) return;
  let t = c.currentTime + 0.03;
  for (const line of arr(lines)) {
    const b64 = (window.VOICE || {})[line];
    if (!b64) { missing.add(line); console.warn('[voice] missing line:', line); continue; }
    const buf = await decodeB64('v:' + line, b64);
    if (tok !== sayTok) return;
    if (!buf) continue;
    const s = c.createBufferSource(); s.buffer = buf; s.connect(voiceBus);
    t = Math.max(t, c.currentTime + 0.02); s.start(t); voiceSrcs.push(s); t += buf.duration + 0.14;
  }
}
window.__missingLines = missing;
async function playRec(name) { // resolves with duration (s)
  if (muted) return 0; const b64 = (window.RECS || {})[name]; if (!b64) return 0;
  const c = ac(); const buf = await decodeB64('r:' + name, b64); if (!buf) return 0;
  const s = c.createBufferSource(); s.buffer = buf; s.connect(sfxBus); s.start(); return buf.duration;
}
const synthAnimal = {
  lion() { noise(0.9, 0.3, 0, 260); tone(110, 0.9, 'sawtooth', 0.07, 0, 70); },
  frog() { tone(220, 0.08, 'square', 0.08, 0, 160); tone(260, 0.1, 'square', 0.08, 0.12, 180); },
};
async function animalSound(a) {
  if (a.rec) return playRec(a.rec);
  (synthAnimal[a.n] || sfx.boing)(); return 0.9;
}
const vehicleSnd = {
  car() { playSfx('horn', 1, 0.9); },
  bus() { playSfx('horn', 0.8, 0.9); },
  train() { playSfx('train', 1, 1); },
  'fire truck'() { for (let i = 0; i < 4; i++) tone(i % 2 ? 900 : 600, 0.35, 'sine', 0.12, i * 0.35, i % 2 ? 600 : 900); },
  airplane() { noise(1.3, 0.14, 0, 700); tone(220, 1.3, 'sawtooth', 0.025, 0, 120); },
  helicopter() { for (let i = 0; i < 12; i++) noise(0.05, 0.2, i * 0.08, 300); },
  boat() { playSfx('horn', 0.55, 0.8); },
  tractor() { for (let i = 0; i < 6; i++) tone(85, 0.08, 'square', 0.1, i * 0.14); },
  bike() { xylo(1046.5, 0.8); setTimeout(() => xylo(1046.5, 0.8), 200); },
  rocket() { noise(1.5, 0.22, 0, 400); tone(90, 1.5, 'sawtooth', 0.05, 0, 700); },
};

const MOVES = {
  jump: [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-16%) scale(1.08,.94)' }, { transform: 'translateY(0) scale(.94,1.06)' }, { transform: 'translateY(0) scale(1)' }],
  press: [{ transform: 'scale(1)' }, { transform: 'scale(.93,1.04) translateY(3%)' }, { transform: 'scale(1)' }],
  shake: [{ transform: 'translateX(0)' }, { transform: 'translateX(-9%) rotate(-4deg)' }, { transform: 'translateX(8%) rotate(4deg)' }, { transform: 'translateX(-5%)' }, { transform: 'translateX(0)' }],
  wiggle: [{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg) scale(1.1)' }, { transform: 'rotate(10deg) scale(1.1)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }],
  squish: [{ transform: 'scale(1)' }, { transform: 'scale(1.25,.8)' }, { transform: 'scale(.9,1.12)' }, { transform: 'scale(1)' }],
  blink: [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }],
  drive: [{ transform: 'translateX(0)' }, { transform: 'translateX(-10%) rotate(-3deg)' }, { transform: 'translateX(14%) rotate(2deg)' }, { transform: 'translateX(0)' }],
};
/* little Web-Animations "boops" that retrigger on every tap. An element with an inner .lift layer
   (draggable items) gets the animation on that layer, so the hop never fights the drag position. */
function boop(el, kind = 'jump', ms = 480) {
  if (!el || !el.animate) return;
  const t = (el.querySelector && el.querySelector(':scope > .lift')) || el;
  t.animate(MOVES[kind], { duration: ms, easing: 'ease-out' });
}

/* ================= drag engine =================
   dragStart(e, opts) from an onPointerDown handler. One engine for every drag in the app
   (ux.md 4.1 and educator.md section 4):
   - the item follows the finger at once; pickup = lift 10% + scale 1.12 in 80 ms, drop shadow, soft tap sound
   - one drag at a time: other fingers, and a second finger on the held item, are ignored
   - at least half of the item always stays on screen
   - pointercancel (a system gesture took over) -> back to where it was picked up in 200 ms, no sound, no miss
   - release after less than 8 px of movement is a tap -> opts.onTap(el)
   - release after a move -> opts.onDrop(pt, el); pt = centre of what the child sees. onDrop returns:
       false           wrong target: springs back to where it was picked up (450 ms)
       'stay'          sticky drop: it stays where it was released, nudged clear of the screen edges,
                       the 48 px bottom margin and the back-button corner
       { to, then }    accepted: glides 180 ms onto `to` (an element or {x,y}), then then() runs
       { rest: {x,y} } moves to that point on screen and stays there (e.g. a wrong piece slides to the board edge)
       true            accepted, no glide (older games: the item is reset at once)
   opts.onTap(el) may return the same kinds of answer (a game where a tap gives the item), else nothing.
   opts.onMove(pt) while moving, opts.onPick(el) at pickup.
   Markup: <div class="drag-me" onPointerDown=...><div class="lift">art</div></div>: the outer box moves,
   the inner .lift takes lift, scale and hop/wiggle animations. Items without .lift still work. */
let drag = null; // the one drag in progress
const trace = (ev) => { const W = window.WW; if (W && W.tracing) W.trace.push(ev); }; // test hook: off unless WW.tracing
const isDragging = () => !!(drag && drag.el.isConnected && performance.now() - drag.last < 4000);
const resting = new Set(); // items left where the child put them (sticky drops)
addEventListener('resize', () => { resting.forEach((el) => { el._rest = null; el.style.transition = 'none'; el.style.transform = ''; el.style.zIndex = ''; }); resting.clear(); });
let insetProbe = null;
function insets() { // env(safe-area-inset-*) in px
  if (!insetProbe) {
    insetProbe = document.createElement('div');
    insetProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(insetProbe);
  }
  const cs = getComputedStyle(insetProbe), n = (v) => parseFloat(v) || 0;
  return { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
}
const SAFE = { side: 24, top: 24, bottom: 48, corner: 112 }; // interaction-free margins (ux.md 3.4)
function restSpot(cx, cy, w, h) { // nearest centre where a w x h item may rest
  const s = insets(), W = innerWidth, H = innerHeight;
  const l = s.l + SAFE.side + w / 2, r = W - s.r - SAFE.side - w / 2, t = s.t + SAFE.top + h / 2, b = H - s.b - SAFE.bottom - h / 2;
  let x = Math.min(Math.max(cx, l), Math.max(l, r)), y = Math.min(Math.max(cy, t), Math.max(t, b));
  const cr = s.l + SAFE.corner + w / 2, cb = s.t + SAFE.corner + h / 2; // keep out of the back button's corner
  if (x < cr && y < cb) { if (cr - x < cb - y) x = cr; else y = cb; }
  return { x, y };
}
/* A held or gliding piece must paint above the whole scene, but its z-index only counts inside its tray, and the tray
   (.lay-items, z-index 2) is its own stacking layer: a scene layer with a higher z-index (Shape Box's holes) painted over
   the piece in the child's hand. So the tray rides at 70 while one of its pieces is held or glides; the back button and
   the hint hand stay above at 80. Counted per tray, so two pieces in flight do not leave it raised. */
const lifted = new Map();
const liftTray = (el) => { if (el._tray) return; const t = el.closest && el.closest('.lay-items'); if (!t) return; el._tray = t; lifted.set(t, (lifted.get(t) || 0) + 1); t.style.zIndex = 70; };
const dropTray = (el) => { const t = el._tray; if (!t) return; el._tray = null; const n = (lifted.get(t) || 1) - 1; if (n > 0) lifted.set(t, n); else { lifted.delete(t); t.style.zIndex = ''; } };
function dragStart(e, opts = {}) {
  const el = e.currentTarget;
  if (!el || (e.button != null && e.button > 0)) return;
  e.preventDefault(); e.stopPropagation();
  if (isDragging() || el._gliding) return;
  const { onDrop, onTap, onMove, onPick } = opts, pid = e.pointerId, lift = el.querySelector(':scope > .lift');
  try { el.setPointerCapture(pid); } catch (er) {}
  [el, lift].forEach((x) => { if (x && x.getAnimations) x.getAnimations().forEach((a) => { try { a.cancel(); } catch (er) {} }); }); // stop pop-in / hop
  // freeze the item where it is on screen (it may still be springing back) and work out its untransformed centre
  let cur = { x: 0, y: 0 };
  try { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); cur = { x: m.m41, y: m.m42 }; } catch (er) {}
  const rest0 = el._rest || { x: 0, y: 0 }, r0 = el.getBoundingClientRect();
  const base = { x: r0.left + r0.width / 2 - cur.x, y: r0.top + r0.height / 2 - cur.y, w: r0.width, h: r0.height };
  const sx = e.clientX, sy = e.clientY, area = (el.closest('.stage') || document.body).getBoundingClientRect();
  let x = cur.x, y = cur.y, moved = false, over = false;
  const put = () => { el.style.transform = `translate(${x}px,${y}px)` + (lift ? '' : ` translateY(${-0.1 * base.h}px) scale(1.12)`); };
  drag = { el, last: performance.now() };
  el.style.transition = 'none'; el.style.zIndex = 60; liftTray(el); el.classList.add('dragging'); put();
  sfx.tap();
  if (onPick) onPick(el);
  const move = (ev) => {
    if (ev.pointerId !== pid || over) return;
    drag.last = performance.now();
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > 8) moved = true;
    // keep the centre on the play area, so at least half of the item stays visible
    x = Math.min(Math.max(cur.x + dx, area.left - base.x), area.right - base.x);
    y = Math.min(Math.max(cur.y + dy, area.top - base.y), area.bottom - base.y);
    put();
    if (moved && onMove) onMove(center(lift || el));
  };
  const settle = (p, ms, ease) => { // animate the outer box to rest offset p
    el._rest = p.x || p.y ? p : null;
    if (el._rest) resting.add(el); else resting.delete(el);
    el.style.transition = `transform ${ms}ms ${ease}`;
    el.style.transform = el._rest ? `translate(${p.x}px,${p.y}px)` : '';
    setTimeout(() => { if (drag && drag.el === el) return; el.style.zIndex = el._rest ? 5 : ''; dropTray(el); }, ms);
  };
  const finish = (kind, ev) => {
    if (over || (ev && ev.pointerId !== pid)) return;
    over = true; if (drag && drag.el === el) drag = null;
    ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'].forEach((n, i) => el.removeEventListener(n, [move, up, cancel, cancel][i]));
    try { el.releasePointerCapture(pid); } catch (er) {}
    el.classList.remove('dragging');
    if (kind === 'cancel') { trace('cancel'); return settle(rest0, 200, 'ease-out'); }
    if (!moved) { // a tap: back to rest; onTap may answer like onDrop (give-by-tap games)
      trace('tap'); settle(rest0, 120, 'ease-out');
      const tr = onTap ? onTap(el) : undefined;
      if (tr && typeof tr === 'object') apply(tr);
      return;
    }
    const res = onDrop ? onDrop(center(lift || el), el) : false;
    trace(res === 'stay' ? 'stay' : res && res.rest ? 'moved' : res ? 'right' : 'back');
    apply(res);
  };
  const apply = (res) => {
    if (res === 'stay' || (res && res.rest)) { // stay where it is, or move to res.rest ({x,y} on screen) and stay there
      const p = res === 'stay' ? { x: base.x + x, y: base.y + y } : res.rest, spot = restSpot(p.x, p.y, base.w, base.h);
      settle({ x: spot.x - base.x, y: spot.y - base.y }, res === 'stay' ? 200 : 350, 'cubic-bezier(.2,.8,.2,1)');
    } else if (res && typeof res === 'object') { // accepted: glide onto res.to, then res.then()
      const c = res.to && res.to.getBoundingClientRect ? center(res.to) : res.to || { x: base.x + x, y: base.y + y };
      el._gliding = true; el.style.zIndex = 60; liftTray(el);
      el.style.transition = 'transform 180ms cubic-bezier(.2,.8,.2,1)';
      el.style.transform = `translate(${c.x - base.x}px,${c.y - base.y}px)`;
      setTimeout(() => { el._gliding = false; resting.delete(el); if (res.then) res.then(); dropTray(el); }, 180);
    } else if (res) { el._rest = null; resting.delete(el); el.style.transition = 'none'; el.style.transform = ''; el.style.zIndex = ''; dropTray(el); }
    else settle(rest0, 450, 'cubic-bezier(.3,1.6,.5,1)');
  };
  const up = (ev) => finish('up', ev), cancel = (ev) => finish('cancel', ev);
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', cancel); el.addEventListener('lostpointercapture', cancel);
}

/* ================= art bridge: the artist's drawing set (src/art.js -> window.ART) =================
   art(name, props) -> ART.obj[name](props); a soft grey rounded box when that drawing is missing or throws.
   hasArt(name)     -> true when ART.obj[name] exists (lets a game pick a fallback).
   <${Art} name="cow" .../> is the same as art('cow', props).
   Works when art.js is absent, still a stub, or failed to load (window.ART undefined). Never emoji, never text.
   Expected shape of a drawing: a complete <svg> that fills its box (width/height 100%). */
const artWarned = new Set();
const artWarn = (what, name, e) => { const k = what + name; if (!artWarned.has(k)) { artWarned.add(k); console.warn('[art] ' + what + ' failed:', name, e); } };
const artSet = () => { const A = window.ART; return A && typeof A === 'object' && A.obj ? A : null; };
const artFn = (A, name) => A && (typeof A.obj[name] === 'function' ? A.obj[name] : A.alias && typeof A.obj[A.alias[name]] === 'function' ? A.obj[A.alias[name]] : null); // older names via ART.alias
const hasArt = (name) => !!artFn(artSet(), name);
const artMissing = (name) => html`<svg class="art-missing" viewBox="0 0 100 100" data-art=${name} aria-hidden="true"><rect x="5" y="5" width="90" height="90" rx="24" fill="#e7e3ee" stroke="#cfc8dc" stroke-width="4"/></svg>`;
function art(name, props = {}) {
  const f = artFn(artSet(), name);
  if (f) { try { const v = f(props); if (v != null && v !== false) return v; } catch (e) { artWarn('drawing', name, e); } }
  return artMissing(name);
}
const Art = (p) => art(p.name, p);
/* the rest of the art set, equally tolerant (see review/art-manifest.md for names and options):
   critter(kind, opts)  ART.critter: <svg viewBox="0 -34 200 304">, moods, sizes, worn clothes; falls back to the app's Critter
   artG(name, props)    ART.g: the drawing as an svg <g> in a 100 box, for composing inside your own <svg>
   vehicle(name)        ART.vehicles[name] ({ viewBox, parts, whole, build, part }) or null
   shelf(shapes)        ART.shelf(shapes) ({ viewBox, slots, whole }) or null
   artScene(kind, opts) ART.scene: a full-bleed backdrop <svg> or null */
function critter(kind, opts = {}) {
  const A = artSet();
  if (A && typeof A.critter === 'function') { try { const v = A.critter(kind, opts); if (v) return v; } catch (e) { artWarn('critter', kind, e); } }
  return html`<${Critter} kind=${DRESS_LOOK[kind] ? kind : 'bear'}/>`;
}
const artG = (name, props = {}) => { const A = artSet(); if (A && typeof A.g === 'function') { try { return A.g(name, props); } catch (e) { artWarn('g', name, e); } } return null; };
const houseArt = (o) => { const v = vehicle('house'); return v ? v.whole(o) : art('house'); };
const vehicle = (name) => { const A = artSet(); return (A && A.vehicles && A.vehicles[name]) || null; };
const shelf = (shapes) => { const A = artSet(); if (A && typeof A.shelf === 'function') { try { return A.shelf(shapes); } catch (e) { artWarn('shelf', String(shapes), e); } } return null; };

/* ================= art ================= */
const Icon = {
  back: html`<svg viewBox="0 0 48 48"><path d="M7 24 L25 7.5 V16.5 H36.5 Q41 16.5 41 21 V27 Q41 31.5 36.5 31.5 H25 V40.5 Z" fill="#3a9dff" stroke="#2b2140" stroke-width="3.6" stroke-linejoin="round"/></svg>`,
  home: html`<svg viewBox="0 0 48 48"><path d="M6 23 L24 7 L42 23" fill="none" stroke="#ff4d5a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 21 V40 a2 2 0 0 0 2 2 H35 a2 2 0 0 0 2 -2 V21" fill="#ffd23d"/><rect x="20" y="29" width="8" height="13" rx="3" fill="#9d6bff"/></svg>`,
  soundOn: html`<svg viewBox="0 0 48 48"><path d="M8 18 H16 L27 9 V39 L16 30 H8Z" fill="#9d6bff"/><path d="M33 17 q5 7 0 14 M38 12 q9 12 0 24" fill="none" stroke="#3a9dff" stroke-width="4" stroke-linecap="round"/></svg>`,
  soundOff: html`<svg viewBox="0 0 48 48"><path d="M8 18 H16 L27 9 V39 L16 30 H8Z" fill="#b9b0cc"/><path d="M33 18 l10 12 M43 18 l-10 12" stroke="#ff4d5a" stroke-width="4" stroke-linecap="round"/></svg>`,
  full: html`<svg viewBox="0 0 48 48" fill="none" stroke="#3a9dff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 18 V8 H18 M30 8 H40 V18 M40 30 V40 H30 M18 40 H8 V30"/></svg>`,
  ear: html`<svg viewBox="0 0 48 48"><path d="M8 18 H16 L27 9 V39 L16 30 H8Z" fill="#2b2140"/><path d="M33 17 q5 7 0 14" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/></svg>`,
  star: html`<svg viewBox="0 0 48 48"><path d="M24 4 L29.6 17.2 L44 18.4 L33 27.8 L36.4 42 L24 34.4 L11.6 42 L15 27.8 L4 18.4 L18.4 17.2Z" fill="#ffb21f" stroke="#e68a00" stroke-width="2" stroke-linejoin="round"/><circle cx="19.5" cy="24" r="2.2" fill="#2b2140"/><circle cx="28.5" cy="24" r="2.2" fill="#2b2140"/><path d="M20 29 q4 4 8 0" stroke="#2b2140" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`,
  trash: html`<svg viewBox="0 0 48 48"><path d="M10 14 H38" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/><path d="M19 14 V9 H29 V14" fill="none" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/><path d="M13 18 L15 41 H33 L35 18Z" fill="#3a9dff"/><path d="M21 23 V36 M27 23 V36" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
  question: html`<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#9d6bff"/><path d="M18 19 a6 6 0 1 1 9 5 c-2 1.4 -3 2.6 -3 5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><circle cx="24" cy="35.5" r="3" fill="#fff"/></svg>`,
  replay: html`<svg viewBox="0 0 48 48" fill="none" stroke="#2b2140" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><path d="M38 24 a14 14 0 1 1 -5 -10.7"/><path d="M35 5 V14 H26"/></svg>`,
  gear: html`<svg viewBox="0 0 48 48"><g fill="#8a80a6"><circle cx="24" cy="24" r="13"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => html`<rect x="20.5" y="4" width="7" height="10" rx="2.5" transform=${`rotate(${a} 24 24)`}/>`)}</g><circle cx="24" cy="24" r="5.5" fill="#fff"/></svg>`,
  wind: html`<svg viewBox="0 0 48 48" fill="none" stroke="#3a9dff" stroke-width="4.5" stroke-linecap="round"><path d="M6 18 H30 a6 6 0 1 0 -6 -6"/><path d="M6 27 H38 a6 6 0 1 1 -6 6"/><path d="M10 36 H22"/></svg>`,
  can: html`<svg viewBox="0 0 64 64"><path d="M14 26 H42 V52 a4 4 0 0 1 -4 4 H18 a4 4 0 0 1 -4 -4Z" fill="#3a9dff"/><path d="M42 32 L58 18" stroke="#3a9dff" stroke-width="6" stroke-linecap="round"/><ellipse cx="58" cy="17" rx="4" ry="6" fill="#2b7fd6" transform="rotate(-40 58 17)"/><path d="M20 26 Q28 12 36 26" fill="none" stroke="#2b7fd6" stroke-width="4"/><circle cx="24" cy="40" r="3" fill="#fff" opacity=".6"/></svg>`,
  sun: html`<svg viewBox="0 0 64 64"><g stroke="#ffb21f" stroke-width="5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => html`<line x1="32" y1="5" x2="32" y2="12" transform=${`rotate(${a} 32 32)`}/>`)}</g><circle cx="32" cy="32" r="16" fill="#ffd23d"/><circle cx="27" cy="30" r="2" fill="#2b2140"/><circle cx="37" cy="30" r="2" fill="#2b2140"/><path d="M27 37 q5 4 10 0" stroke="#2b2140" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`,
};

function Blob({ color = '#9d6bff', ears = null, mood = 'happy', cls = '', look = 0 }) {
  const ink = '#2b2140';
  const openEyes = (big, dy = 0) => html`<g class="eyes">
    <ellipse cx="36" cy="55" rx=${big ? 10.5 : 8.5} ry=${big ? 12 : 9.5} fill="#fff"/><ellipse cx="64" cy="55" rx=${big ? 10.5 : 8.5} ry=${big ? 12 : 9.5} fill="#fff"/>
    <circle cx=${37 + look} cy=${57 + dy} r=${big ? 3.6 : 5} fill=${ink}/><circle cx=${65 + look} cy=${57 + dy} r=${big ? 3.6 : 5} fill=${ink}/>
    <circle cx=${39 + look} cy=${54.5 + dy} r="1.8" fill="#fff"/><circle cx=${67 + look} cy=${54.5 + dy} r="1.8" fill="#fff"/></g>`;
  let eyes;
  if (mood === 'sleepy') eyes = html`<g stroke=${ink} stroke-width="3.2" fill="none" stroke-linecap="round"><path d="M28 56 Q36 63 44 56"/><path d="M56 56 Q64 63 72 56"/></g>`;
  else if (mood === 'silly') eyes = html`<g><path d="M28 58 Q36 50 44 58" stroke=${ink} stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="64" cy="55" rx="8.5" ry="9.5" fill="#fff"/><circle cx="62" cy="58" r="5" fill=${ink}/><circle cx="64" cy="55.5" r="1.8" fill="#fff"/></g>`;
  else eyes = openEyes(mood === 'surprised' || mood === 'wow', mood === 'sad' ? 2 : 0);
  return html`<svg class=${'blob ' + cls} viewBox="0 0 100 100">
    ${ears === 'bunny' && html`<g><ellipse cx="33" cy="20" rx="8" ry="19" fill=${color}/><ellipse cx="67" cy="20" rx="8" ry="19" fill=${color}/><ellipse cx="33" cy="22" rx="3.5" ry="12" fill="#ffc3dc"/><ellipse cx="67" cy="22" rx="3.5" ry="12" fill="#ffc3dc"/></g>`}
    ${ears === 'cat' && html`<g><path d="M18 46 L24 12 L44 30Z" fill=${color}/><path d="M82 46 L76 12 L56 30Z" fill=${color}/><path d="M25 34 L27 20 L36 30Z" fill="#ffc3dc"/><path d="M75 34 L73 20 L64 30Z" fill="#ffc3dc"/></g>`}
    ${ears === 'antenna' && html`<g><path d="M44 26 Q40 12 32 8" stroke=${color} stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M56 26 Q60 12 68 8" stroke=${color} stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="31" cy="7" r="5" fill="#ffd23d"/><circle cx="69" cy="7" r="5" fill="#ffd23d"/></g>`}
    ${ears === 'round' && html`<g><circle cx="24" cy="32" r="12" fill=${color}/><circle cx="76" cy="32" r="12" fill=${color}/><circle cx="24" cy="32" r="6" fill="#ffc3dc"/><circle cx="76" cy="32" r="6" fill="#ffc3dc"/></g>`}
    ${ears === 'horns' && html`<g><path d="M28 32 Q20 14 30 6 Q30 20 40 28Z" fill="#fff4c2"/><path d="M72 32 Q80 14 70 6 Q70 20 60 28Z" fill="#fff4c2"/></g>`}
    <path d="M50 22 C79 22 93 42 93 64 C93 85 74 95 50 95 C26 95 7 85 7 64 C7 42 21 22 50 22Z" fill=${color}/>
    <path d="M50 95 C26 95 7 85 7 64 C7 74 26 88 50 88 C74 88 93 74 93 64 C93 85 74 95 50 95Z" fill="#000" opacity=".1"/>
    <ellipse cx="32" cy="36" rx="10" ry="5.5" fill="#fff" opacity=".4" transform="rotate(-18 32 36)"/>
    ${mood === 'sad' && html`<g stroke=${ink} stroke-width="3" stroke-linecap="round"><path d="M27 44 L43 39"/><path d="M73 44 L57 39"/></g>`}
    ${eyes}
    <ellipse cx="23" cy="70" rx="6" ry="3.6" fill="#ff6fa0" opacity="${mood === 'sad' ? 0.2 : 0.5}"/><ellipse cx="77" cy="70" rx="6" ry="3.6" fill="#ff6fa0" opacity="${mood === 'sad' ? 0.2 : 0.5}"/>
    ${mood === 'happy' && html`<path d="M40 71 Q50 81 60 71" stroke=${ink} stroke-width="3.2" fill="none" stroke-linecap="round"/>`}
    ${mood === 'open' && html`<g><path d="M36 70 Q50 92 64 70Z" fill=${ink}/><ellipse cx="50" cy="80" rx="7" ry="4" fill="#ff6f91"/></g>`}
    ${mood === 'chew' && html`<path d="M38 74 q4 -4 8 0 t8 0 t8 0" stroke=${ink} stroke-width="3.2" fill="none" stroke-linecap="round"/>`}
    ${(mood === 'wow' || mood === 'surprised') && html`<ellipse cx="50" cy="77" rx="6" ry="7.5" fill=${ink}/>`}
    ${mood === 'sad' && html`<g><path d="M41 79 Q50 71 59 79" stroke=${ink} stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M29 64 q-3 6 0 8 q3 -2 0 -8Z" fill="#7fd0ff"/></g>`}
    ${mood === 'sleepy' && html`<g><ellipse cx="50" cy="76" rx="4" ry="3" fill=${ink}/><text x="74" y="30" font-size="14" font-weight="700" fill="#fff" stroke=${ink} stroke-width=".8">z</text><text x="84" y="18" font-size="10" font-weight="700" fill="#fff" stroke=${ink} stroke-width=".6">z</text></g>`}
    ${mood === 'silly' && html`<g><path d="M38 70 Q50 82 62 70" stroke=${ink} stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M45 75 Q50 90 56 75Z" fill="#ff6f91"/></g>`}
  </svg>`;
}

function starPoints(cx, cy, R, r) {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; p += (cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1) + ' '; }
  return p;
}
function Shape({ type, color = '#3a9dff', outline = false, hole = false, face = true, slot = false }) {
  const a = slot ? { fill: 'rgba(16,70,90,.28)', stroke: '#fff', 'stroke-width': 5, 'stroke-linejoin': 'round' } : hole ? { fill: '#3b2a1a', stroke: '#2a1c10', 'stroke-width': 3, 'stroke-linejoin': 'round' }
    : outline ? { fill: 'rgba(43,33,64,.06)', stroke: '#2b2140', 'stroke-width': 4.5, 'stroke-dasharray': '9 7', 'stroke-linejoin': 'round' }
    : { fill: color, stroke: 'rgba(0,0,0,.14)', 'stroke-width': 3, 'stroke-linejoin': 'round' };
  let el, ey = 48;
  if (type === 'circle') el = html`<circle cx="50" cy="52" r="42" ...${a}/>`;
  else if (type === 'square') el = html`<rect x="10" y="12" width="80" height="80" rx="12" ...${a}/>`;
  else if (type === 'triangle') { el = html`<path d="M50 8 Q53 8 55 12 L94 84 Q96 90 89 90 H11 Q4 90 6 84 L45 12 Q47 8 50 8Z" ...${a}/>`; ey = 62; }
  else if (type === 'star') { el = html`<polygon points=${starPoints(50, 54, 46, 21)} ...${a}/>`; ey = 52; }
  else { el = html`<path d="M50 90 C18 68 5 52 5 33 C5 18 16 8 29 8 C39 8 46 14 50 22 C54 14 61 8 71 8 C84 8 95 18 95 33 C95 52 82 68 50 90Z" ...${a}/>`; ey = 40; }
  return html`<svg class="shape-svg" viewBox="0 0 100 100">${el}
    ${face && !outline && !hole && !slot && html`<g class="eyes" style="transform-box:fill-box;transform-origin:center;animation:blink 5s infinite"><circle cx="40" cy=${ey} r="4.5" fill="#2b2140"/><circle cx="60" cy=${ey} r="4.5" fill="#2b2140"/><circle cx="41.5" cy=${ey - 1.5} r="1.5" fill="#fff"/><circle cx="61.5" cy=${ey - 1.5} r="1.5" fill="#fff"/></g>
    <path d=${`M43 ${ey + 10} Q50 ${ey + 16} 57 ${ey + 10}`} stroke="#2b2140" stroke-width="3" fill="none" stroke-linecap="round"/>`}
  </svg>`;
}

function Balloon({ c }) {
  return html`<svg viewBox="0 0 60 96">
    <path d="M30 2 C47 2 57 15 57 31 C57 47 43 59 30 63 C17 59 3 47 3 31 C3 15 13 2 30 2Z" fill=${c}/>
    <path d="M30 63 C17 59 3 47 3 31 C3 42 15 55 30 58 C45 55 57 42 57 31 C57 47 43 59 30 63Z" fill="#000" opacity=".12"/>
    <ellipse cx="19" cy="18" rx="5" ry="9" fill="#fff" opacity=".5" transform="rotate(-25 19 18)"/>
    <circle cx="23" cy="31" r="2.6" fill="#2b2140"/><circle cx="37" cy="31" r="2.6" fill="#2b2140"/>
    <path d="M24 39 Q30 45 36 39" stroke="#2b2140" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M26 63 H34 L30 68Z" fill=${c}/><path d="M30 68 Q24 76 30 83 T30 96" stroke="#fff" stroke-width="1.6" fill="none"/>
  </svg>`;
}
function Bush() {
  return html`<svg viewBox="0 0 100 64" preserveAspectRatio="none">
    <circle cx="20" cy="42" r="20" fill="#2ea85a"/><circle cx="80" cy="42" r="20" fill="#2ea85a"/>
    <circle cx="50" cy="32" r="28" fill="#3cbf6a"/><circle cx="32" cy="48" r="18" fill="#3cbf6a"/><circle cx="68" cy="48" r="18" fill="#3cbf6a"/>
    <rect x="0" y="48" width="100" height="16" fill="#3cbf6a"/>
    <circle cx="40" cy="20" r="7" fill="#5fd486" opacity=".8"/><circle cx="16" cy="34" r="5" fill="#5fd486" opacity=".8"/>
    <g fill="#fff"><circle cx="30" cy="40" r="2.6"/><circle cx="66" cy="28" r="2.6"/><circle cx="80" cy="46" r="2.6"/></g>
    <g fill="#ffd23d"><circle cx="30" cy="40" r="1.1"/><circle cx="66" cy="28" r="1.1"/><circle cx="80" cy="46" r="1.1"/></g>
  </svg>`;
}
function Confetti() {
  useEffect(() => {
    document.querySelectorAll('.stage .blob, .stage .critter').forEach((el, i) => setTimeout(() => boop(el, 'wiggle', 700), 300 + i * 60));
  }, []);
  const bits = useMemo(() => Array.from({ length: 48 }, (_, i) => ({ x: rand(-55, 55), y: rand(-60, -25), r: rand(-720, 720), c: pick(COLORS).c, d: rand(0, 0.25), s: rand(0.7, 1.4), round: i % 3 === 0 })), []);
  return html`<div class="confetti">
    ${bits.map((b) => html`<i style=${`--x:${b.x}vw;--y:${b.y}vh;--r:${b.r}deg;--s:${b.s};background:${b.c};animation-delay:${b.d}s;border-radius:${b.round ? '50%' : '4px'}`}></i>`)}
    <div class="bigstar">${Icon.star}</div></div>`;
}
function Burst({ x, y, c }) {
  return html`<div class="burst" style=${`left:${x}px;top:${y}px;--c:${c}`}>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => html`<i style=${`--a:${a}deg`}></i>`)}</div>`;
}
function Party({ n }) { return n > 0 ? html`<${Confetti} key=${n}/>` : null; }

/* ================= "pick the right one" engine =================
   <${Choose} make=${makeX} levels=${2} picks=${5}/>   make(prevRound, level) -> { id, answer, show, options: [{ key, view }] }
   A run is `picks` correct picks at the saved level (ux.md 2.4: 5). Wrong-try ladder per round (educator.md 4):
   1 the option shakes, soft oops, the right one wiggles; 2 a hand taps the right one; 3 the wrong ones fade to 40%
   and stop responding. Idle 7 s: the right one wiggles (sound on the first 3 nudges only); the 2nd nudge brings the hand. */
function Choose({ make, mascot = '#9d6bff', ears = 'round', levels = 2, picks = 5 }) {
  const run = useRun({ levels, rounds: picks });
  const [round, setRound] = useState(() => make(null, run.level));
  const [right, setRight] = useState(null);
  const [faded, setFaded] = useState(false);
  const [hand, setHand] = useState(null);
  const [party, setParty] = useState(0);
  const stage = useRef(null), lock = useRef(false), optEls = useRef([]), nudge = useRef(null), nudges = useRef(0), wrongs = useRef(0), later = useTimers();
  const rightEl = () => optEls.current[round.options.findIndex((o) => o.key === round.answer)];
  const showHand = () => { const el = rightEl(), h = handFor(stage.current, el, el, 2); if (h && !lock.current) { run.help(); setHand(h); } };
  const armNudge = () => { // stuck? the right answer gives a little wiggle
    clearInterval(nudge.current);
    nudge.current = setInterval(() => {
      if (lock.current) return;
      const n = ++nudges.current; boop(rightEl(), 'wiggle', 700);
      if (n <= 3) sfx.wiggle(); // an abandoned iPad must not chirp forever
      if (n === 2) showHand();
    }, 7000);
  };
  useEffect(() => { lock.current = false; wrongs.current = 0; setFaded(false); say(round.prompt, 350); armNudge(); return () => clearInterval(nudge.current); }, [round]);
  const choose = (o, i, e) => {
    if (lock.current) return; setHand(null); armNudge();
    if (o.key === round.answer) {
      lock.current = true; setRight(i); sfx.yay(); round.onWin && round.onWin();
      say([praise(), ...arr(round.praise)], 250); setParty((p) => p + 1);
      if (run.roundDone()) return; // last pick: the shell celebrates and returns to the map
      later(() => { setRight(null); setRound(make(round, run.level)); }, PACE.pick);
    } else {
      if (faded) return;
      const n = ++wrongs.current; run.wrong();
      boop(e.currentTarget, 'shake', 500); sfx.oops(); say(o.hint || P.tryAgain);
      later(() => boop(rightEl(), 'wiggle', 600), 300);
      if (n === 2) later(showHand, 600);
      if (n >= 3) setFaded(true);
    }
  };
  return html`<div class="stage choose" ref=${stage}>
    <button class="prompt" aria-label="Hear it again" onPointerDown=${() => { sfx.tap(); say(round.prompt); }}>
      <${Blob} color=${mascot} ears=${ears} cls="bob" mood=${right !== null ? 'open' : 'happy'}/>
      <div class="bubble">${round.show}${voiceOn && html`<span class="ear">${Icon.ear}</span>`}</div>
    </button>
    <div class="options">
      ${round.options.map((o, i) => html`<button key=${round.id + '-' + i} aria-label=${o.key} ref=${(el) => (optEls.current[i] = el)}
        class=${'opt' + (right === i ? ' win' : '') + (right !== null && right !== i ? ' fade' : '') + (faded && o.key !== round.answer && right === null ? ' faded' : '')}
        style=${'animation:pop-in .45s ' + i * 0.08 + 's backwards'} onPointerDown=${(e) => choose(o, i, e)}>${o.view}</button>`)}
    </div>
    ${hand && html`<${HintHand} h=${hand} key=${hand.k} onDone=${() => setHand(null)}/>`}
    <${Party} n=${party}/>
  </div>`;
}
const EARS = ['bunny', 'cat', 'antenna', 'round', 'horns'];
const COLOR_BASICS = COLORS.filter((c) => ['red', 'blue', 'yellow', 'green'].includes(c.n));
const ck = (lv) => (lv > 0 ? 3 : 2); // level 0: 2 choices; level 1: 3 choices
const FARM = ANIMALS.filter((a) => ['cow', 'pig', 'dog', 'cat', 'duck'].includes(a.n));
function makeFind(prev, lv = 1) {
  const pool = lv > 0 ? ANIMALS : FARM;
  const ans = pickNot(pool, prev && prev.obj), opts = shuffle([ans, ...sample(pool.filter((a) => a !== ans), ck(lv) - 1)]);
  return { id: uid(), obj: ans, answer: ans.n, prompt: L.where(ans.n), praise: L.says(ans), onWin: () => setTimeout(() => animalSound(ans), 350),
    show: voiceOn ? html`<span class="word">${ans.n}?</span>` : html`<span class="emo small">${ans.e}</span>`,
    options: opts.map((a) => ({ key: a.n, view: html`<span class="emo">${a.e}</span>`, hint: [L.thatsThe(a.n), L.where(ans.n)] })) };
}
function makeShadow(prev, lv = 1) {
  const ans = pickNot(SHADOWS, prev && prev.obj);
  const others = shuffle(['animal', 'food', 'vehicle'].filter((c) => c !== ans.cat)).slice(0, ck(lv) - 1).map((c) => pick(SHADOWS.filter((x) => x.cat === c)));
  const opts = shuffle([ans, ...others]);
  return { id: uid(), obj: ans, answer: ans.n, prompt: P.shadowQ, praise: L.itsThe(ans.n), show: html`<span class="emo shadow">${ans.e}</span>`,
    options: opts.map((a) => ({ key: a.n, view: html`<span class="emo">${a.e}</span>`, hint: P.shadowHint })) };
}

/* ================= floaters: balloons & bubbles ================= */
function Floaters({ kind }) {
  const [items, setItems] = useState([]);
  const [bursts, setBursts] = useState([]);
  useEffect(() => {
    const add = () => setItems((a) => (a.length > 7 ? a : [...a, { id: uid(), x: rand(3, 82), dur: rand(7, 11), sway: rand(1.6, 3), col: pick(COLORS), fruit: pick(FRUITS) }]));
    add(); const t1 = setTimeout(add, 500); const t = setInterval(add, 1100);
    return () => { clearInterval(t); clearTimeout(t1); };
  }, []);
  const remove = (id) => setItems((a) => a.filter((i) => i.id !== id));
  const popIt = (b, e) => {
    const r = e.currentTarget.getBoundingClientRect(); sfx.pop();
    say(L.name(kind === 'balloon' ? b.col.n : b.fruit.n));
    const bid = uid();
    setBursts((x) => [...x, { id: bid, x: r.left + r.width / 2, y: r.top + r.width / 2, c: kind === 'balloon' ? b.col.c : '#bfe9ff' }]);
    setTimeout(() => setBursts((x) => x.filter((i) => i.id !== bid)), 700);
    remove(b.id);
  };
  const clouds = useMemo(() => [{ t: 10, w: 22, d: 60, del: -20 }, { t: 28, w: 14, d: 45, del: -5 }, { t: 52, w: 18, d: 70, del: -40 }], []);
  return html`<div class="stage">
    ${kind === 'balloon' && clouds.map((c) => html`<div class="cloud" style=${`top:${c.t}%;width:${c.w}vmin;height:${c.w * 0.35}vmin;animation-duration:${c.d}s;animation-delay:${c.del}s`}></div>`)}
    ${kind === 'bubble' && html`<div><div class="seabed"></div><div class="weed" style="left:8%"></div><div class="weed" style="left:13%;height:15vmin;animation-delay:-1s"></div><div class="weed" style="right:10%;animation-delay:-2s"></div>
      <div class="diver"><${Blob} color="#ff9a1f" ears="round" mood="wow" cls="bob"/></div></div>`}
    ${items.map((b) => html`<div key=${b.id} class="floater" style=${`left:${b.x}%;--dur:${b.dur}s;--sway:${b.sway}s`}
        onAnimationEnd=${(e) => { if (e.animationName === 'rise') remove(b.id); }} onPointerDown=${(e) => popIt(b, e)}>
        <div class="inner">${kind === 'balloon' ? html`<${Balloon} c=${b.col.c}/>` : html`<div class="bubf">${b.fruit.e}</div>`}</div>
      </div>`)}
    ${bursts.map((p) => html`<${Burst} key=${p.id} x=${p.x} y=${p.y} c=${p.c}/>`)}
  </div>`;
}

/* ================= tap boards: animals & vehicles ================= */
function Board({ items, onTap, move = 'jump', cls = '' }) {
  const [act, setAct] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tap = (it, i, e) => {
    boop(e.currentTarget, move, 700); setAct(i); onTap(it);
    clearTimeout(timer.current); timer.current = setTimeout(() => setAct(null), 2400);
  };
  return html`<div class=${'stage animals ' + cls}>
    ${items.map((it, i) => html`<button class="acard" aria-label=${it.n} style=${'animation:pop-in .45s ' + i * 0.04 + 's backwards'} onPointerDown=${(e) => tap(it, i, e)}>
      ${it.art ? art(it.art) : it.e}
    </button>`)}
  </div>`;
}
function Animals() {
  const items = useMemo(() => ANIMALS.filter((a) => a.rec).map((a) => ({ ...a, art: a.n, bubble: a.s + '!' })), []); // real recordings only (educator.md 4): the lion's synthesized roar is out
  return html`<${Board} items=${items} onTap=${async (a) => {
    hush(); const d = await animalSound(a);
    say(a.rec ? L.says(a) : [L.sound(a), L.says(a)], Math.min(d, 2.2) * 1000 + 150);
  }}/>`;
}
function Vehicles() {
  const items = useMemo(() => VEHICLES.map((v) => ({ ...v, bubble: v.line.split('! ')[1] || v.n })), []);
  return html`<${Board} items=${items} move="drive" cls="vehicles" onTap=${(v) => { (vehicleSnd[v.n] || sfx.boing)(); say(v.line, 500); }}/>`;
}

/* ================= counting ================= */
const COUNT_RAMP = [[1, 2], [2, 3], [2, 3], [3, 4]];
function newCount(prev, rnd = 0) { const [a, b] = COUNT_RAMP[Math.min(rnd, 3)]; let n; do { n = randInt(a, b); } while (prev && n === prev.n && a !== b); return { id: uid(), n, item: pickNot(COUNT_ITEMS, prev && prev.item) }; }
function Counting({ onEnd }) {
  const [r, setR] = useState(() => newCount(null));
  const [tapped, setTapped] = useState([]);
  const [party, setParty] = useState(0);
  const later = useTimers(), rounds = useRef(0);
  useEffect(() => { say([L.countThe(r.item), P.tapEach], 300); }, [r]);
  const tap = (i, e) => {
    if (tapped.includes(i) || tapped.length >= r.n) return;
    const k = tapped.length + 1;
    setTapped([...tapped, i]); boop(e.currentTarget, 'squish'); sfx.note([523.25, 587.33, 659.25, 698.46, 783.99][k - 1]); say(L.num(k));
    if (k === r.n) {
      later(() => { sfx.yay(); setParty((p) => p + 1); say([L.counted(r.n), praise()]); }, PACE.party);
      rounds.current++;
      if (rounds.current >= 3 && onEnd) onEnd();
      else later(() => { setTapped([]); setR(newCount(r, rounds.current)); }, PACE.round);
    }
  };
  return html`<div class="stage count">
    <div class="counter">${tapped.length > 0 && html`<span key=${tapped.length}>${tapped.length}</span>`}</div>
    <div class="citems" key=${r.id}>
      ${Array.from({ length: r.n }, (_, i) => { const at = tapped.indexOf(i);
        return html`<button class=${'citem' + (at >= 0 ? ' done' : '')} aria-label=${r.item.one} style=${`animation-delay:${-i * 0.4}s`} onPointerDown=${(e) => tap(i, e)}>
          ${r.item.e}${at >= 0 && html`<span class="badge">${at + 1}</span>`}</button>`; })}
    </div>
    <${Party} n=${party}/>
  </div>`;
}

/* ================= hungry monster ================= */
function Feed({ onEnd }) {
  const [want, setWant] = useState(null);
  const [opts, setOpts] = useState([]);
  const [fly, setFly] = useState(null);
  const [mood, setMood] = useState('open');
  const [fed, setFed] = useState(0);
  const [party, setParty] = useState(0);
  const mouth = useRef(null), lock = useRef(false), meals = useRef(0), later = useTimers();
  const newRound = (prev) => {
    const w = pickNot(FRUITS, prev);
    setWant(w); setOpts(shuffle([w, ...sample(FRUITS.filter((f) => f !== w), meals.current < 2 ? 1 : 2)])); setMood('open'); setFly(null); lock.current = false;
    say([P.hungry, L.want(w.n)], 350);
  };
  useEffect(() => { newRound(null); }, []);
  const tap = (f, i, e) => {
    if (lock.current) return;
    if (f === want) {
      lock.current = true; meals.current++;
      const a = e.currentTarget.getBoundingClientRect(), m = mouth.current.getBoundingClientRect();
      setFly({ i, dx: m.left + m.width / 2 - (a.left + a.width / 2), dy: m.top + m.height * 0.74 - (a.top + a.height / 2) });
      sfx.whoosh();
      later(() => {
        sfx.chomp(); setMood('chew'); boop(mouth.current, 'squish', 600); say([P.yum, L.name(f.n)]);
        setFed((n) => { const nn = n + 1; if (nn % 5 === 0) { later(() => { sfx.yay(); setParty((p) => p + 1); say(P.full); }, PACE.party); if (onEnd) onEnd(); } return nn; });
      }, 650);
      later(() => newRound(f), 1800); // the food flies 650 ms and is chewed before the next wish
    } else { boop(e.currentTarget, 'shake'); sfx.oops(); boop(mouth.current, 'wiggle'); say([L.thatsThe(f.n), L.want(want.n)]); }
  };
  return html`<div class="stage feed">
    <div>
      <div class="monster" ref=${mouth}>
        <${Blob} color="#3fca74" ears="horns" mood=${mood}/>
        ${want && mood === 'open' && html`<div class="think" key=${want.n} onPointerDown=${() => say(L.want(want.n))}>${want.e}</div>`}
      </div>
    </div>
    <div class="options">
      ${opts.map((f, i) => html`<button key=${want.n + f.n} aria-label=${f.n} class=${'opt' + (fly && fly.i === i ? ' fly' : '') + (fly && fly.i !== i ? ' fade' : '')}
        style=${fly && fly.i === i ? `transform:translate(${fly.dx}px,${fly.dy}px) scale(.25);opacity:0` : `animation:pop-in .45s ${i * 0.08}s backwards`}
        onPointerDown=${(e) => tap(f, i, e)}><span class="emo">${f.e}</span></button>`)}
    </div>
    <${Party} n=${party}/>
  </div>`;
}

/* ================= music bars ================= */
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
const BAR_COLORS = ['#ff4d5a', '#ff9a1f', '#ffd23d', '#3fca74', '#2ec4c4', '#3a9dff', '#9d6bff', '#ff78c4'];
const TWINKLE = [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0];
function Music() {
  const bars = useRef([]), dancer = useRef(null), later = useTimers();
  const [notes, setNotes] = useState([]);
  const [lit, setLit] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const hit = (i) => {
    sfx.note(SCALE[i]); boop(bars.current[i], 'press', 300); boop(dancer.current, i % 2 ? 'wiggle' : 'jump', 400);
    const el = bars.current[i];
    if (el) {
      const r = el.getBoundingClientRect(), p = el.parentNode.parentNode.getBoundingClientRect(), id = uid();
      setNotes((n) => [...n.slice(-10), { id, x: r.left - p.left + r.width / 2, c: BAR_COLORS[i] }]);
      setTimeout(() => setNotes((n) => n.filter((x) => x.id !== id)), 1300);
    }
  };
  const playSong = () => {
    if (playing) return; setPlaying(true); say(P.twinkle);
    TWINKLE.forEach((n, k) => later(() => { if (n >= 0) { hit(n); setLit(n); } else setLit(-1); }, 300 + k * 480));
    later(() => { setLit(-1); setPlaying(false); }, 300 + TWINKLE.length * 480 + 300);
  };
  return html`<div class="stage music">
    <div class="music-top">
      <div ref=${dancer}><${Blob} color="#ff78c4" ears="bunny" mood="open"/></div>
      <button class=${'twinkle' + (playing ? ' on' : '')} aria-label="Play a song" onPointerDown=${playSong}>${Icon.star}</button>
    </div>
    <div class="xylo">
      ${SCALE.map((f, i) => html`<button ref=${(el) => (bars.current[i] = el)} class=${'bar' + (lit === i ? ' lit' : '')} aria-label=${'note ' + (i + 1)}
        style=${`--c:${BAR_COLORS[i]};--h:${100 - i * 6}%`} onPointerDown=${() => hit(i)}></button>`)}
    </div>
    ${notes.map((n) => html`<svg class="note" key=${n.id} viewBox="0 0 40 48" style=${`left:${n.x - 15}px`}><path d="M14 36 V6 L34 2 V30" stroke=${n.c} stroke-width="5" fill="none" stroke-linejoin="round"/><ellipse cx="9" cy="37" rx="8" ry="6.5" fill=${n.c}/><ellipse cx="29" cy="31" rx="8" ry="6.5" fill=${n.c}/></svg>`)}
  </div>`;
}

/* ================= peekaboo ================= */
const FRIENDS = [
  { c: '#ff78c4', ears: 'bunny', n: 'pink' }, { c: '#3a9dff', ears: 'cat', n: 'blue' }, { c: '#ff9a1f', ears: 'antenna', n: 'orange' },
  { c: '#3fca74', ears: 'round', n: 'green' }, { c: '#9d6bff', ears: 'bunny', n: 'purple' }, { c: '#ff4d5a', ears: 'cat', n: 'red' }, { c: '#ffd23d', ears: 'round', n: 'yellow' },
];
/* a Wiggle (art set) for the older games; falls back to the old Blob if art.js is missing */
const wig = (c, o = {}) => { const A = artSet(); if (A && typeof A.wiggle === 'function') { try { const v = A.wiggle(c, o); if (v) return v; } catch (e) { artWarn('wiggle', c, e); } } return html`<${Blob} color=${c} ears=${o.ears} mood=${o.mood}/>`; };
function Peekaboo() {
  const [who, setWho] = useState(() => sample(FRIENDS, 3));
  const [open, setOpen] = useState([false, false, false]);
  const later = useTimers();
  const tap = (i, e) => {
    if (open[i]) { boop(e.currentTarget.querySelector('.friend'), 'jump'); sfx.boing(); say(L.hi(who[i].n)); return; }
    sfx.whoosh(); boop(e.currentTarget.querySelector('.bush'), 'wiggle', 450);
    setOpen((o) => o.map((v, k) => (k === i ? true : v)));
    later(() => { sfx.boing(); say(L.peek(who[i].n)); }, 220);
    later(() => {
      setOpen((o) => o.map((v, k) => (k === i ? false : v)));
      later(() => setWho((w) => { const n = [...w]; n[i] = pick(FRIENDS.filter((f) => !w.includes(f))); return n; }), 600);
    }, 2500);
  };
  return html`<div class="stage peek">
    ${who.map((f, i) => html`<button class=${'spot' + (open[i] ? ' open' : '')} aria-label="Bush" onPointerDown=${(e) => tap(i, e)}>
      <div class="friend">${wig(f.c, { ears: f.ears, mood: open[i] ? 'open' : 'happy' })}</div>
      <div class="bush">${art('bush')}</div></button>`)}
  </div>`;
}

/* ================= my face ================= */
const PART_MOVE = { eyes: 'blink', nose: 'wiggle', mouth: 'squish', ears: 'wiggle', hair: 'jump', cheeks: 'squish' };
const PART_SND = {
  eyes: () => sfx.sparkle(), nose: () => { playSfx('pop', 0.7, 0.8); playSfx('pop', 0.7, 0.8, 0.2); },
  mouth: () => sfx.boing(), ears: () => xylo(880), hair: () => sfx.wiggle(), cheeks: () => playSfx('pop', 0.8, 0.9),
};
function Face() {
  const [label, setLabel] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [party, setParty] = useState(0);
  const refs = useRef({}), later = useTimers();
  const ask = () => { const q = pickNot(PARTS.map((p) => p.n), quiz); setQuiz(q); setLabel({ t: q + '?', k: uid() }); say([L.where(q), P.tapIt]); };
  const tap = (name, e) => {
    e.stopPropagation();
    const p = PARTS.find((x) => x.n === name); PART_SND[name](); boop(refs.current[name], PART_MOVE[name], 600);
    if (quiz) {
      if (quiz === name) { sfx.yay(); setParty((n) => n + 1); say([praise(), p.line]); setQuiz(null); setLabel({ t: name, k: uid() }); later(ask, 2500); }
      else { sfx.oops(); say([L.thatsThe(name), L.where(quiz)]); }
      return;
    }
    say(p.line); setLabel({ t: name, k: uid() });
  };
  const part = (name, children) => html`<g class="part" ref=${(el) => (refs.current[name] = el)} onPointerDown=${(e) => tap(name, e)}>${children}</g>`;
  return html`<div class="stage face">
    <svg viewBox="0 1 100 98" aria-hidden="true">${artSet() && artSet().kidFace ? artSet().kidFace(part) : null}</svg>
    ${voiceOn && html`<button class="iconbtn qbtn" aria-label="Ask me" onPointerDown=${() => { sfx.tap(); ask(); }}>${wig('#9d6bff', { mood: 'open' })}</button>`}
    <${Party} n=${party}/>
  </div>`;
}

/* ================= finger paint ================= */
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
function Paint() {
  const cv = useRef(null), wrap = useRef(null), ctxRef = useRef(null);
  const [col, setCol] = useState('rainbow');
  const colRef = useRef(col); colRef.current = col;
  useEffect(() => {
    const c = cv.current, w = wrap.current, ctx = c.getContext('2d'); ctxRef.current = ctx;
    let hue = 0, lastSnd = 0; const pts = new Map();
    const fit = () => {
      const r = w.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      let tmp = null;
      if (c.width > 1 && c.height > 1) { tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; tmp.getContext('2d').drawImage(c, 0, 0); }
      c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (tmp) ctx.drawImage(tmp, 0, 0, r.width, r.height);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    };
    fit(); const ro = new ResizeObserver(fit); ro.observe(w);
    const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, h: r.height, w: r.width }; };
    const stroke = () => { if (colRef.current === 'rainbow') { hue = (hue + 4) % 360; return `hsl(${hue},90%,58%)`; } return colRef.current; };
    const down = (e) => {
      e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (er) {}
      const p = pos(e); pts.set(e.pointerId, p);
      ctx.fillStyle = stroke(); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(12, Math.min(p.w, p.h) * 0.028), 0, Math.PI * 2); ctx.fill();
      xylo(PENTA[Math.min(7, Math.floor((1 - p.y / p.h) * 8))], 0.45);
    };
    const move = (e) => {
      const last = pts.get(e.pointerId); if (!last) return;
      const p = pos(e);
      ctx.strokeStyle = stroke(); ctx.lineWidth = Math.max(24, Math.min(p.w, p.h) * 0.056);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); pts.set(e.pointerId, p);
      const now = performance.now(); if (now - lastSnd > 260) { lastSnd = now; xylo(PENTA[Math.min(7, Math.floor((1 - p.y / p.h) * 8))], 0.3); }
    };
    const up = (e) => pts.delete(e.pointerId);
    const evs = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', up]];
    evs.forEach(([n, f]) => c.addEventListener(n, f));
    return () => { ro.disconnect(); evs.forEach(([n, f]) => c.removeEventListener(n, f)); };
  }, []);
  const choose = (c, e) => { setCol(c.c || 'rainbow'); boop(e.currentTarget, 'jump'); sfx.tap(); say(c.n ? L.name(c.n) : P.rainbow); };
  const armed = useRef(0);
  const clear = (e) => { // two taps: one accidental tap must not wipe a picture (educator.md 2, ux.md 3.5)
    boop(e.currentTarget, 'wiggle');
    if (performance.now() - armed.current > 2500) { armed.current = performance.now(); sfx.tap(); return; }
    armed.current = 0; const c = cv.current; ctxRef.current.clearRect(0, 0, c.width, c.height); sfx.whoosh(); say(P.paintClean);
  };
  return html`<div class="stage paint">
    <div class="canvas-wrap" ref=${wrap}><canvas ref=${cv}></canvas></div>
    <div class="palette">
      <button class=${'swatch rain' + (col === 'rainbow' ? ' on' : '')} aria-label="rainbow" onPointerDown=${(e) => choose({}, e)}></button>
      ${COLORS.map((c) => html`<button class=${'swatch' + (col === c.c ? ' on' : '')} aria-label=${c.n} style=${'--c:' + c.c} onPointerDown=${(e) => choose(c, e)}></button>`)}
    </div>
    <button class="swatch clear" aria-label="clear" onPointerDown=${clear}>${Icon.trash}</button>
  </div>`;
}

/* ================= shape sorter: shapes into the toy box (DropGame) ================= */
function makeSorter(lv) { // level 0: circle + square; 1: + triangle; 2: a star or a heart joins
  let set;
  if (lv === 0) set = shuffle(['circle', 'square']);
  else if (lv === 1) set = shuffle(['circle', 'square', 'triangle']);
  else set = shuffle([pick(['star', 'heart']), ...sample(['circle', 'square', 'triangle'], 2)]);
  const cols = sample(COLORS, 3);
  return {
    id: uid(), set,
    items: shuffle(set.map((s, i) => ({ id: uid(), s, c: cols[i].c, label: s }))),
    targets: set.map((s) => ({ key: s, cap: 1, accepts: (it) => it.s === s })),
    itemView: (it) => html`<${Shape} type=${it.s} color=${it.c}/>`,
    placed: (it) => L.name(it.s), tap: (it) => L.name(it.s), wrong: (it) => L.hole(it.s), doneLine: P.sorterDone,
  };
}
function SorterScene({ round, placed, done, tref }) {
  return html`<div class="toybox">
    <div class="lid">${round.set.map((s) => { const it = round.items.find((i) => placed[i.id] === s);
      return html`<div class="hole" ref=${tref(s)}><${Shape} type=${s} hole/>${it && html`<div class="in"><${Shape} type=${s} color=${it.c}/></div>`}</div>`; })}</div>
    <div class="boxfront"><${Blob} color="#ffd23d" ears="round" cls="bob" mood=${done ? 'open' : 'happy'}/></div>
  </div>`;
}

/* ================= NEW: dress up ================= */
const DRESS_LOOK = {
  bear: { c: '#c98b55', light: '#f1d2ae', ears: 'round' },
  bunny: { c: '#f4dcef', light: '#fff6fb', ears: 'long' },
  kitty: { c: '#ffb25a', light: '#ffe5c4', ears: 'pointy' },
  puppy: { c: '#f2c48d', light: '#fff3e0', ears: 'floppy', ear: '#b07a45' },
  penguin: { c: '#3b4a6b', light: '#ffffff', ears: 'none', feet: '#ff9a1f' },
};
const ITEMS = [
  { n: 'crown', slot: 'head', box: '58 0 84 48' }, { n: 'party hat', slot: 'head', box: '68 -30 64 74' },
  { n: 'glasses', slot: 'eyes', box: '54 62 92 46' }, { n: 'bow tie', slot: 'neck', box: '72 124 56 40' },
  { n: 'scarf', slot: 'neck', box: '50 124 100 80' }, { n: 'shirt', slot: 'body', box: '36 118 128 112' },
  { n: 'boots', slot: 'feet', box: '42 226 116 42' }, { n: 'balloon', slot: 'hand', box: '140 -30 60 220' },
];
function itemArt(n, shirtC) {
  switch (n) {
    case 'crown': return html`<g><path d="M64 46 L62 12 L82 28 L100 4 L118 28 L138 12 L136 46 Z" fill="#ffd23d" stroke="#e0a400" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="32" r="6" fill="#ff4d5a"/><circle cx="78" cy="36" r="4" fill="#3a9dff"/><circle cx="122" cy="36" r="4" fill="#3fca74"/></g>`;
    case 'party hat': return html`<g><path d="M100 -16 L74 40 Q100 48 126 40 Z" fill="#9d6bff"/><path d="M88 10 L112 10 M82 24 L118 24" stroke="#ffd23d" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="-18" r="9" fill="#ff78c4"/></g>`;
    case 'glasses': return html`<g><circle cx="78" cy="86" r="17" fill="rgba(90,200,255,.45)" stroke="#ff4d5a" stroke-width="5"/><circle cx="122" cy="86" r="17" fill="rgba(90,200,255,.45)" stroke="#ff4d5a" stroke-width="5"/><path d="M95 84 Q100 78 105 84" stroke="#ff4d5a" stroke-width="5" fill="none"/><ellipse cx="72" cy="80" rx="5" ry="3" fill="#fff" opacity=".7"/><ellipse cx="116" cy="80" rx="5" ry="3" fill="#fff" opacity=".7"/></g>`;
    case 'bow tie': return html`<g><path d="M100 144 L76 130 Q72 144 76 158 Z" fill="#ff4d5a"/><path d="M100 144 L124 130 Q128 144 124 158 Z" fill="#ff4d5a"/><circle cx="100" cy="144" r="7" fill="#d93342"/><g fill="#fff"><circle cx="84" cy="140" r="2.5"/><circle cx="86" cy="150" r="2.5"/><circle cx="116" cy="140" r="2.5"/><circle cx="114" cy="150" r="2.5"/></g></g>`;
    case 'scarf': return html`<g><path d="M54 134 Q100 156 146 134 L146 150 Q100 172 54 150 Z" fill="#3a9dff"/><rect x="112" y="148" width="20" height="50" rx="6" fill="#3a9dff" transform="rotate(-8 122 150)"/><path d="M60 140 Q100 160 140 140" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="8 8"/><path d="M114 196 l2 8 M120 196 l1 8 M126 195 l0 8" stroke="#2b7fd6" stroke-width="3" stroke-linecap="round" transform="rotate(-8 122 150)"/></g>`;
    case 'shirt': return html`<g><path d="M60 136 Q100 124 140 136 L162 160 L148 176 L140 168 L140 214 Q100 228 60 214 L60 168 L52 176 L38 160 Z" fill=${shirtC} stroke="rgba(0,0,0,.12)" stroke-width="2" stroke-linejoin="round"/><path d="M84 132 Q100 146 116 132" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/><path d="M100 196 C88 186 84 178 90 173 C94 170 98 172 100 176 C102 172 106 170 110 173 C116 178 112 186 100 196Z" fill="#fff" opacity=".9"/></g>`;
    case 'boots': return html`<g><path d="M48 236 Q48 228 58 228 H84 Q94 228 96 240 Q98 262 72 262 Q46 262 48 236Z" fill="#ffd23d" stroke="#e0a400" stroke-width="3"/><path d="M104 240 Q106 228 116 228 H142 Q152 228 152 236 Q154 262 128 262 Q102 262 104 240Z" fill="#ffd23d" stroke="#e0a400" stroke-width="3"/><rect x="52" y="226" width="40" height="8" rx="4" fill="#ff9a1f"/><rect x="108" y="226" width="40" height="8" rx="4" fill="#ff9a1f"/></g>`;
    case 'balloon': return html`<g><path d="M162 184 Q176 120 168 50" stroke="#2b2140" stroke-width="2" fill="none"/><ellipse cx="170" cy="14" rx="24" ry="30" fill="#ff4d5a"/><path d="M164 44 h12 l-6 7z" fill="#ff4d5a"/><ellipse cx="161" cy="2" rx="5" ry="9" fill="#fff" opacity=".5" transform="rotate(-20 161 2)"/></g>`;
  }
  return null;
}
function Critter({ kind, worn = {}, shirtC, onPart = () => {}, cls = '' }) {
  const k = DRESS_LOOK[kind], ink = '#2b2140', pen = kind === 'penguin';
  const slotOrder = ['body', 'feet', 'neck', 'hand', 'eyes', 'head'];
  return html`<svg class=${'critter ' + cls} viewBox="0 -34 200 304">
    ${k.ears === 'round' && html`<g><circle cx="52" cy="46" r="22" fill=${k.c}/><circle cx="148" cy="46" r="22" fill=${k.c}/><circle cx="52" cy="46" r="11" fill=${k.light}/><circle cx="148" cy="46" r="11" fill=${k.light}/></g>`}
    ${k.ears === 'long' && html`<g><ellipse cx="74" cy="10" rx="15" ry="44" fill=${k.c} transform="rotate(-10 74 10)"/><ellipse cx="126" cy="10" rx="15" ry="44" fill=${k.c} transform="rotate(10 126 10)"/><ellipse cx="74" cy="14" rx="7" ry="30" fill="#ffc3dc" transform="rotate(-10 74 14)"/><ellipse cx="126" cy="14" rx="7" ry="30" fill="#ffc3dc" transform="rotate(10 126 14)"/></g>`}
    ${k.ears === 'pointy' && html`<g><path d="M46 70 L52 18 L86 44Z" fill=${k.c}/><path d="M154 70 L148 18 L114 44Z" fill=${k.c}/><path d="M56 54 L58 32 L74 44Z" fill="#ffc3dc"/><path d="M144 54 L142 32 L126 44Z" fill="#ffc3dc"/></g>`}
    <ellipse cx="72" cy="246" rx="24" ry="15" fill=${k.feet || k.c}/><ellipse cx="128" cy="246" rx="24" ry="15" fill=${k.feet || k.c}/>
    <ellipse cx="44" cy="172" rx="16" ry="34" fill=${k.c} transform="rotate(24 44 172)"/><ellipse cx="156" cy="172" rx="16" ry="34" fill=${k.c} transform="rotate(-24 156 172)"/>
    <ellipse cx="100" cy="182" rx="56" ry="62" fill=${k.c}/><ellipse cx="100" cy="192" rx="34" ry="40" fill=${k.light}/>
    <circle cx="100" cy="88" r="58" fill=${k.c}/>
    ${k.ears === 'floppy' && html`<g><ellipse cx="46" cy="98" rx="19" ry="40" fill=${k.ear} transform="rotate(16 46 98)"/><ellipse cx="154" cy="98" rx="19" ry="40" fill=${k.ear} transform="rotate(-16 154 98)"/></g>`}
    ${pen ? html`<g><ellipse cx="100" cy="98" rx="44" ry="40" fill="#fff"/><path d="M86 106 Q100 100 114 106 L100 122Z" fill="#ff9a1f"/></g>`
      : html`<g><ellipse cx="100" cy="112" rx="25" ry="18" fill=${k.light}/><ellipse cx="100" cy="104" rx="9" ry="6.5" fill=${ink}/>
    <path d="M100 110 V116 M90 118 Q100 126 110 118" stroke=${ink} stroke-width="3" fill="none" stroke-linecap="round"/></g>`}
    <g class="eyes"><circle cx="78" cy="84" r="8" fill=${ink}/><circle cx="122" cy="84" r="8" fill=${ink}/><circle cx="81" cy="81" r="2.8" fill="#fff"/><circle cx="125" cy="81" r="2.8" fill="#fff"/></g>
    <ellipse cx="62" cy="106" rx="9" ry="5" fill="#ff7fa0" opacity=".5"/><ellipse cx="138" cy="106" rx="9" ry="5" fill="#ff7fa0" opacity=".5"/>
    ${kind === 'kitty' && html`<g stroke=${ink} stroke-width="2" stroke-linecap="round"><path d="M70 112 L44 108 M70 118 L46 122"/><path d="M130 112 L156 108 M130 118 L154 122"/></g>`}
    ${kind === 'bunny' && html`<g><rect x="94" y="118" width="6" height="8" rx="1.5" fill="#fff" stroke=${ink} stroke-width="1"/><rect x="100" y="118" width="6" height="8" rx="1.5" fill="#fff" stroke=${ink} stroke-width="1"/></g>`}
    ${slotOrder.map((slot) => worn[slot] && html`<g class="worn" key=${slot + worn[slot]} onPointerDown=${(e) => onPart(slot, e)}>${itemArt(worn[slot], shirtC)}</g>`)}
  </svg>`;
}
function Dress() {
  const [kind, setKind] = useState('bear');
  const [worn, setWorn] = useState({});
  const [shirtC, setShirtC] = useState(COLORS[4]);
  const [sparks, setSparks] = useState(0);
  const body = useRef(null), count = useRef(0);
  useEffect(() => { say(L.dress(kind), 300); }, [kind]);
  const wear = (it) => {
    const nw = { ...worn };
    let line = L.name(it.n);
    if (it.n === 'shirt') { const c = worn.body === 'shirt' ? pickNot(COLORS, shirtC) : shirtC; setShirtC(c); line = L.shirt(c.n); }
    nw[it.slot] = it.n; setWorn(nw); setSparks((s) => s + 1);
    sfx.sparkle(); boop(body.current, 'jump', 600); count.current++;
    say(count.current % 4 === 0 ? [line, P.soCute] : line);
    return true;
  };
  const drop = (it, pt) => { const r = body.current.getBoundingClientRect(); if (pt.x > r.left && pt.x < r.right && pt.y > r.top && pt.y < r.bottom) return wear(it); sfx.boing(); return false; };
  const takeOff = (slot, e) => { e.stopPropagation(); const nw = { ...worn }; delete nw[slot]; setWorn(nw); sfx.whoosh(); say(P.byeBye); };
  return html`<div class="stage dress">
    <div class="dress-left">
      <div class="body" ref=${body}><${Critter} kind=${kind} worn=${worn} shirtC=${shirtC.c} onPart=${takeOff}/>${sparks > 0 && html`<div class="sparks" key=${sparks}>${[0, 1, 2, 3, 4, 5].map((i) => html`<i style=${`--a:${i * 60}deg`}></i>`)}</div>`}</div>
    </div>
    <div class="wardrobe">
      ${ITEMS.map((it) => html`<div class=${'garment' + (worn[it.slot] === it.n ? ' on' : '')} aria-label=${it.n}
        onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => drop(it, pt), onTap: () => wear(it) })}>
        <svg viewBox=${it.box}>${itemArt(it.n, it.n === 'shirt' ? shirtC.c : null)}</svg></div>`)}
    </div>
    <div class="who">${DRESS_ANIMALS.map((a) => html`<button class=${'whobtn' + (kind === a ? ' on' : '')} aria-label=${a} onPointerDown=${() => { sfx.tap(); setKind(a); }}>
      <svg viewBox="0 -34 200 170"><${CritterHead} kind=${a}/></svg></button>`)}</div>
  </div>`;
}
function CritterHead({ kind }) {
  const k = DRESS_LOOK[kind];
  return html`<g>
    ${k.ears === 'round' && html`<g><circle cx="52" cy="46" r="22" fill=${k.c}/><circle cx="148" cy="46" r="22" fill=${k.c}/></g>`}
    ${k.ears === 'long' && html`<g><ellipse cx="74" cy="10" rx="15" ry="44" fill=${k.c} transform="rotate(-10 74 10)"/><ellipse cx="126" cy="10" rx="15" ry="44" fill=${k.c} transform="rotate(10 126 10)"/></g>`}
    ${k.ears === 'pointy' && html`<g><path d="M46 70 L52 18 L86 44Z" fill=${k.c}/><path d="M154 70 L148 18 L114 44Z" fill=${k.c}/></g>`}
    <circle cx="100" cy="88" r="58" fill=${k.c}/><ellipse cx="100" cy="112" rx="25" ry="18" fill=${k.light}/>
    <ellipse cx="100" cy="104" rx="9" ry="6.5" fill="#2b2140"/><circle cx="78" cy="84" r="8" fill="#2b2140"/><circle cx="122" cy="84" r="8" fill="#2b2140"/>
  </g>`;
}

/* ================= puzzles: pieces onto the board (DropGame) ================= */
const PUZ_BG = ['#ffe08a', '#bfe9ff', '#ffd1e8', '#c9f2c4', '#e3d6ff'];
function PuzzlePic({ r }) {
  return html`<div class="pzpic" style=${'background:' + r.bg}><span>${r.a.e}</span></div>`;
}
const pzSize = (r) => `width:calc(var(--S) / ${r.cols});height:calc(var(--S) / ${r.rows})`;
const pzShift = (r, p) => `left:calc(var(--S) * ${-p.col / r.cols});top:calc(var(--S) * ${-p.row / r.rows})`;
function makePuzzle(lv, prev) { // level 0: two halves; level 1: four quarters. Pieces are the size of their slots.
  const a = pickNot(ANIMALS, prev && prev.a), cols = 2, rows = lv > 0 ? 2 : 1;
  const pieces = Array.from({ length: cols * rows }, (_, i) => ({ id: uid(), i, col: i % cols, row: Math.floor(i / cols), rot: rand(-5, 5), label: 'puzzle piece' }));
  const r = { id: uid(), a, cols, rows, bg: pick(PUZ_BG), pieces, trayMax: pieces.length, trayCls: 'pzgrid',
    items: shuffle(pieces), targets: pieces.map((p) => ({ key: 'p' + p.i, cap: 1, accepts: (it) => it.i === p.i })),
    onDone: () => animalSound(a), doneLine: L.made(a.n) };
  r.itemView = (p) => html`<div class="pzpiece" style=${pzSize(r) + `;--rot:${p.rot}deg`}><div class="pzin" style=${pzShift(r, p)}><${PuzzlePic} r=${r}/></div></div>`;
  return r;
}
function PuzzleScene({ round: r, placed, done, tref }) {
  return html`<div class=${'pzboard' + (done ? ' done' : '')}>
    <div class="ghost"><${PuzzlePic} r=${r}/></div>
    ${r.pieces.map((p) => html`<div class="slot" ref=${tref('p' + p.i)} style=${pzSize(r) + `;left:calc(var(--S) * ${p.col / r.cols});top:calc(var(--S) * ${p.row / r.rows})`}>
      ${placed[p.id] && html`<div class="pzin" style=${pzShift(r, p)}><${PuzzlePic} r=${r}/></div>`}</div>`)}
  </div>`;
}

/* ================= color sort: things into the basket of their colour (DropGame, containers layout) ================= */
function makeSort(lv, prev) { // level 0: two basic colours, all round; 1: three of each, shapes vary; 2: three colours
  const nc = lv < 2 ? 2 : 3, per = lv === 1 ? 3 : 2;
  const redGreen = (p) => p.some((c) => c.n === 'red') && p.some((c) => c.n === 'green'); // never side by side: the commonest colour-vision confusion
  let pair; do { pair = sample(lv === 0 ? COLOR_BASICS : COLORS, nc); } while (redGreen(pair) || (prev && pair.some((c) => prev.pair.includes(c)) && Math.random() < 0.7));
  return {
    id: uid(), pair,
    items: shuffle(pair.flatMap((c) => Array.from({ length: per }, () => ({ id: uid(), c, s: lv === 0 ? 'circle' : pick(SHAPES), label: c.n })))),
    targets: pair.map((c) => ({ key: c.n, accepts: (it) => it.c === c })),
    itemView: (it) => art('shapePiece', { type: it.s, c: it.c.c }),
    placed: (it) => L.name(it.c.n), tap: (it) => L.name(it.c.n), wrong: (it) => L.basket(it.c.n), doneLine: P.sortDone,
  };
}
function Basket({ c }) { // the basket plus a big disc of its colour on the front, so the colour reads from far away
  return html`<div class="bk">${art('basket', { c })}<div class="bkdot">${art('shapePiece', { type: 'circle', c })}</div></div>`;
}
function SortScene({ round, placed, tref }) {
  return html`<div class="baskets">${round.pair.map((c) => html`<div class="basket" ref=${tref(c.n)}>
    <div class="inbasket">${placedAt(round, placed, c.n).map((it) => html`<div class="popin">${art('shapePiece', { type: it.s, c: it.c.c })}</div>`)}</div>
    <${Basket} c=${c.c}/></div>`)}</div>`;
}

/* ================= NEW: bath time (rub) ================= */
const BATH = BATH_ANIMALS.map((n) => ANIMALS.find((a) => a.n === n));
function newMud(prev) {
  const a = pickNot(BATH, prev && prev.a);
  const spots = Array.from({ length: 7 }, (_, i) => ({ id: i, x: rand(22, 78), y: rand(18, 58), s: rand(15, 24), r: rand(0, 360) }));
  return { id: uid(), a, spots };
}
function Bath({ onEnd }) {
  const [r, setR] = useState(() => newMud(null));
  const [left, setLeft] = useState(7);
  const [bubbles, setBubbles] = useState([]);
  const [sponge, setSponge] = useState(null);
  const [party, setParty] = useState(0);
  const op = useRef({}), spotEls = useRef({}), active = useRef(false), last = useRef({ b: 0, s: 0, said: false }), later = useTimers(), done = useRef(false), washed = useRef(0);
  useEffect(() => { op.current = {}; done.current = false; last.current.said = false; setLeft(r.spots.length); say(L.muddy(r.a.n), 350); }, [r]);
  const rub = (e) => {
    const x = e.clientX, y = e.clientY, now = performance.now(), stage = e.currentTarget.getBoundingClientRect();
    setSponge({ x: x - stage.left, y: y - stage.top });
    if (now - last.current.b > 70) {
      last.current.b = now; const id = uid();
      setBubbles((b) => [...b.slice(-24), { id, x: x - stage.left + rand(-30, 30), y: y - stage.top + rand(-30, 30), s: rand(16, 44) }]);
      setTimeout(() => setBubbles((b) => b.filter((q) => q.id !== id)), 1100);
    }
    if (now - last.current.s > 160) { last.current.s = now; noise(0.12, 0.07, 0, rand(1800, 3200)); }
    if (!last.current.said) { last.current.said = true; say(P.scrub); }
    let cleaned = 0;
    r.spots.forEach((s) => {
      const el = spotEls.current[s.id]; if (!el) return;
      const o = op.current[s.id] ?? 1; if (o <= 0) { cleaned++; return; }
      const c = center(el);
      if (dist({ x, y }, c) < c.w * 0.75) {
        const no = Math.max(0, o - 0.09); op.current[s.id] = no; el.style.opacity = no;
        if (no === 0) { cleaned++; playSfx('pop', rand(1.2, 1.5), 0.6); }
      }
    });
    setLeft(r.spots.length - cleaned);
    if (cleaned === r.spots.length && !done.current) {
      done.current = true; active.current = false; setSponge(null);
      later(async () => { sfx.sparkle(); sfx.yay(); setParty((p) => p + 1); const d = await animalSound(r.a); say([P.clean, praise()], Math.min(d, 2) * 1000 + 100); }, PACE.party);
      washed.current++;
      if (washed.current >= 2 && onEnd) onEnd();
      else later(() => setR(newMud(r)), PACE.round);
    }
  };
  const down = (e) => { if (done.current) return; e.preventDefault(); active.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} rub(e); };
  const move = (e) => { if (active.current && !done.current) rub(e); };
  const up = () => { active.current = false; setSponge(null); };
  return html`<div class="stage bath" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}>
    <div class="tub-wrap">
      <div class=${'bathpet' + (left === 0 ? ' shiny' : '')} key=${r.id}>
        <span class="pet">${art(r.a.n)}</span>
        ${r.spots.map((s) => html`<div class="mud" ref=${(el) => (spotEls.current[s.id] = el)} style=${`left:${s.x}%;top:${s.y}%;width:${s.s}%;height:${s.s}%;transform:translate(-50%,-50%) rotate(${s.r}deg)`}>${art('mud')}</div>`)}
      </div>
      <svg class="tub" viewBox="0 8 100 88" aria-hidden="true">${artG('bathtub', { foam: left === 0 })}</svg>
    </div>
    ${bubbles.map((b) => html`<i class="soap" key=${b.id} style=${`left:${b.x}px;top:${b.y}px;width:${b.s}px;height:${b.s}px`}></i>`)}
    ${sponge && html`<div class="sponge" style=${`left:${sponge.x}px;top:${sponge.y}px`}>${art('sponge')}</div>`}
    <${Party} n=${party}/>
  </div>`;
}

/* ================= NEW: grow a flower ================= */
const STEM_H = [0, 22, 50, 80, 105, 112];
function Flower() {
  const [stage, setStage] = useState(0);
  const [color, setColor] = useState(COLORS[6]);
  const [rain, setRain] = useState(0);
  const [shine, setShine] = useState(0);
  const [party, setParty] = useState(0);
  const later = useTimers();
  const grow = () => setStage((s) => {
    const n = Math.min(5, s + 1);
    if (n !== s) {
      if (n === 5) later(() => { sfx.yay(); setParty((p) => p + 1); say(P.flower); }, 900);
      else if (n === 3) later(() => say(P.grow), 1200);
    }
    return n;
  });
  const water = (e) => { boop(e.currentTarget, 'wiggle'); sfx.water(); setRain((x) => x + 1); say(P.water); later(grow, 700); };
  const sun = (e) => { boop(e.currentTarget, 'jump'); sfx.sparkle(); setShine((x) => x + 1); say(P.sun); later(grow, 700); };
  const tapFlower = () => { if (stage < 5) return; sfx.whoosh(); setStage(0); setColor(pickNot(COLORS, color)); say(P.another); };
  const h = STEM_H[stage], top = 186 - h;
  return html`<div class="stage flower">
    <button class="toolbtn can" aria-label="Water" onPointerDown=${water}>${art('wateringCan')}</button>
    <button class=${'toolbtn sunb' + (shine ? ' shining' : '')} key=${'s' + shine} aria-label="Sun" onPointerDown=${sun}>${art('sun')}</button>
    ${rain > 0 && html`<div class="raindrops" key=${rain}>${Array.from({ length: 14 }, (_, i) => html`<i style=${`left:${40 + rand(0, 20)}%;animation-delay:${rand(0, 0.5)}s`}></i>`)}</div>`}
    <svg class="plant" viewBox="0 0 200 270" onPointerDown=${tapFlower}>
      ${stage >= 1 && html`<rect x="96" y=${top} width="8" height=${h + 14} rx="4" fill="#3cbf6a" stroke="#2b2140" stroke-width="3.2" style="transition:all .6s"/>`}
      ${stage >= 1 && html`<g style="transition:all .6s" transform=${`translate(0 ${Math.max(top, 126) + 10})`}><g class="popin"><g transform="translate(97 0) scale(.5) translate(-73 -90)">${artG('leaf')}</g></g><g class="popin"><g transform="translate(103 0) scale(-.5 .5) translate(-73 -90)">${artG('leaf')}</g></g></g>`}
      ${stage >= 3 && html`<g class="popin"><g transform="translate(97 168) scale(.64) translate(-73 -90)">${artG('leaf')}</g><g transform="translate(103 146) scale(-.64 .64) translate(-73 -90)">${artG('leaf')}</g></g>`}
      ${stage === 4 && html`<g class="popin" style=${`transform-origin:100px ${top + 20}px`}><g transform=${`translate(76 ${top - 36}) scale(.48)`}>${artG('bud', { c: color.c })}</g></g>`}
      ${stage === 5 && html`<g class="bloom" style=${`transform-origin:100px ${top}px`}><g transform=${`translate(32 ${top - 68}) scale(1.36)`}>${artG('bloom', { c: color.c })}</g></g>`}
      <g transform="translate(35 148) scale(1.3)">${artG('pot')}</g>
      ${stage === 0 && html`<g class="popin" style="transform-origin:100px 180px"><g transform="translate(80 154) scale(.4)">${artG('seed')}</g></g>`}
    </svg>
    ${stage === 5 && html`<div class="flutter">${art('butterfly')}</div>`}
    <${Party} n=${party}/>
  </div>`;
}

/* ================= NEW: birthday cake ================= */
const HB = [[392, .75], [392, .25], [440, 1], [392, 1], [523.25, 1], [493.88, 2], [392, .75], [392, .25], [440, 1], [392, 1], [587.33, 1], [523.25, 2],
  [392, .75], [392, .25], [783.99, 1], [659.25, 1], [523.25, 1], [493.88, 1], [440, 2], [698.46, .75], [698.46, .25], [659.25, 1], [523.25, 1], [587.33, 1], [523.25, 2]];
function Cake() {
  const [n, setN] = useState(0);
  const [lit, setLit] = useState(true);
  const [busy, setBusy] = useState(false);
  const [party, setParty] = useState(0);
  const cakeRef = useRef(null), later = useTimers();
  const add = () => {
    if (busy) return;
    if (n >= 5) { blow({ currentTarget: cakeRef.current }); return; }   // five candles: the cake itself is the blow target (a child keeps poking the cake, not the button)
    const k = n + 1; setN(k); setLit(true); boop(cakeRef.current, 'squish', 400);
    sfx.note([523.25, 587.33, 659.25, 698.46, 783.99][k - 1]); say(k === 5 ? [L.num(k), P.blow] : L.num(k));
  };
  const blow = (e) => {
    if (busy || n === 0 || !lit) return;
    boop(e.currentTarget, 'squish'); setBusy(true); sfx.whoosh(); noise(0.8, 0.12, 0.1, 900); setLit(false);
    later(() => { sfx.yay(); setParty((p) => p + 1); say([P.hbd, P.wish]); }, 700);
    let t = 1200; HB.forEach(([f, b]) => { later(() => xylo(f, 0.9), t); t += b * 450; }); // the song is the one allowed long sequence
    later(() => { setN(0); setLit(true); setBusy(false); say(P.moreCandles); }, t + 600);
  };
  const xs = [50, 30, 70, 40, 60].slice(0, n).sort((a, b) => a - b);
  return html`<div class="stage cake">
    <div class="cakewrap" ref=${cakeRef} onPointerDown=${add}>
      <svg viewBox="0 0 100 100">
        ${artG('cake', { candles: false })}
        ${xs.map((x, i) => html`<g key=${x} class="popin"><g class=${lit ? 'lit' : ''}><g transform=${`translate(${x - 16} 16) scale(.32)`}>${artG('candle', { c: COLORS[(i * 2) % 7].c, lit })}</g></g>
          ${!lit && html`<path class="smoke" d=${`M${x} 14 q2 -3 0 -6 q-2 -3 0 -6`} stroke="#b9b3c9" stroke-width="1.6" stroke-linecap="round" fill="none"/>`}</g>`)}
      </svg>
    </div>
    <div class=${'cakeguest' + (busy ? ' cheer' : '')}>${wig('#ff9a1f', { ears: 'bunny', mood: busy ? 'open' : 'happy' })}</div>
    <button class=${'toolbtn blow' + (n > 0 && lit && !busy ? ' ready' : '')} aria-label="Blow" onPointerDown=${blow}>${wig('#8cc8ff', { mood: 'wow' })}</button>
    <${Party} n=${party}/>
  </div>`;
}

/* ================= NEW: day & night ================= */
function DayNight() {
  const [night, setNight] = useState(false);
  const [lights, setLights] = useState(true);
  const stars = useMemo(() => {
    const out = []; let tries = 0;
    while (out.length < 8 && tries++ < 800) {
      const st = { x: rand(3, 86), y: rand(4, 40), k: rand(0.55, 1) };
      if (st.x > 50 && st.y < 36) continue; // keep clear of the moon
      if (out.some((o) => Math.abs(o.x - st.x) < 12 && Math.abs(o.y - st.y) < 14)) continue;
      out.push(st);
    }
    return out;
  }, []);
  const toggle = (e) => {
    boop(e.currentTarget, 'jump', 600);
    const n = !night; setNight(n); setLights(true);
    if (n) { [784, 659, 523, 392].forEach((f, i) => setTimeout(() => xylo(f, 0.6), i * 300)); say(P.night, 300); }
    else { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => xylo(f, 0.8), i * 110)); say(P.morning, 300); }
  };
  const star = (e) => { e.stopPropagation(); boop(e.currentTarget, 'wiggle', 600); sfx.sparkle(); say(P.twinkleStar); };
  const perch = (e) => {
    boop(e.currentTarget, 'jump');
    if (night) { playRec('owl'); say(L.sound(ANIMALS.find((a) => a.n === 'owl')), 1800); }
    else { for (let i = 0; i < 5; i++) tone(rand(2400, 3400), 0.08, 'sine', 0.08, i * 0.1, rand(2800, 3800)); say(P.tweet, 600); }
  };
  const house = (e) => {
    boop(e.currentTarget, 'squish');
    if (night) { const l = !lights; setLights(l); sfx.tap(); say(l ? P.lightsOn : P.lightsOff); } else { sfx.boing(); say(P.hello); }
  };
  const lit = night && lights;
  return html`<div class=${'stage daynight' + (night ? ' night' : '')}>
    <div class="nightsky"></div>
    ${stars.map((s) => html`<button class="nstar" style=${`left:${s.x}%;top:${s.y}%;--k:${s.k}`} aria-label="star" onPointerDown=${star}>${art('star')}</button>`)}
    <button class="sky-orb" aria-label=${night ? 'Moon' : 'Sun'} onPointerDown=${toggle}>${art(night ? 'moon' : 'sun')}</button>
    <div class="house" onPointerDown=${house}>
      ${houseArt()}
      <div class=${'hwin' + (night ? (lit ? ' lit' : ' dark') : '')}>${lit && wig('#3a9dff', { mood: 'sleepy' })}</div>
    </div>
    <div class="treebox" onPointerDown=${perch}>
      ${art('tree')}
      <div class="treepal">${night ? critter('owl') : art('bird')}</div>
    </div>
    ${!night && html`<div class="friend-out">${wig('#ff9a1f', { ears: 'round', mood: 'happy' })}</div>`}
  </div>`;
}
/* ================= helping hand =================
   handFor(stageEl, fromEl, toEl, passes) -> description for <HintHand>; fromEl === toEl makes it a tap.
   A drag demo carries a 40% ghost of the item (ux.md 4.3), so the child sees what moves where. */
function handFor(stageEl, fromEl, toEl, passes = 2) {
  if (!stageEl || !fromEl || !toEl) return null;
  const s = stageEl.getBoundingClientRect(), a = center(fromEl), b = center(toEl), tap = fromEl === toEl;
  const look = fromEl.querySelector && fromEl.querySelector(':scope > .lift');
  return { k: uid(), fx: a.x - s.left, fy: a.y - s.top, tx: b.x - s.left, ty: b.y - s.top, passes, tap, ghost: tap ? null : look || fromEl, gw: a.w, gh: a.h };
}
const HAND = 'M30 8 a8 8 0 0 1 16 0 V40 l4 -1 a7 7 0 0 1 9 5 l1 1 a7 7 0 0 1 10 5 l0 1 a7 7 0 0 1 10 6 V70 q0 22 -24 22 H40 q-14 0 -22 -12 L6 60 a8 8 0 0 1 12 -10 l12 12Z';
function HintHand({ h, onDone }) {
  const ref = useRef(null), gref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el || !el.animate) return;
    if (h.ghost && gref.current && !gref.current.firstChild) { const c = h.ghost.cloneNode(true); c.removeAttribute('style'); gref.current.appendChild(c); }
    const dx = h.tx - h.fx, dy = h.ty - h.fy, at = (x, y, s) => `translate(${x}px,${y}px) scale(${s})`;
    const frames = h.tap
      ? [{ transform: at(0, 0, 1), opacity: 0 }, { transform: at(0, 0, 1), opacity: 1, offset: 0.2 }, { transform: at(0, 0, 0.8), opacity: 1, offset: 0.4 },
        { transform: at(0, 0, 1), opacity: 1, offset: 0.6 }, { transform: at(0, 0, 1), opacity: 0 }]
      : [{ transform: at(0, 0, 1), opacity: 0 }, { transform: at(0, 0, 1), opacity: 1, offset: 0.12 }, { transform: at(0, 0, 0.8), opacity: 1, offset: 0.24 },
        { transform: at(dx, dy, 0.8), opacity: 1, offset: 0.78 }, { transform: at(dx, dy, 1), opacity: 1, offset: 0.88 }, { transform: at(dx, dy, 1), opacity: 0 }];
    const a = el.animate(frames, { duration: h.tap ? 1000 : 1750, iterations: h.passes || 2, easing: 'ease-in-out', fill: 'forwards' });
    a.onfinish = () => onDone && onDone();
    return () => { try { a.cancel(); } catch (e) {} };
  }, [h.k]);
  return html`<div class="hinthand" ref=${ref} style=${`left:${h.fx}px;top:${h.fy}px`} aria-hidden="true">
    ${h.ghost && html`<div class="ghost" ref=${gref} style=${`width:${h.gw}px;height:${h.gh}px`}></div>`}
    <svg class="hand" viewBox="0 0 84 102"><g transform="translate(3 6)" fill="#2b2140" opacity=".18"><path d=${HAND}/></g><path d=${HAND} fill="#fff" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/></svg>
  </div>`;
}
/* useIdleHint(stageRef, getPair, isActive, delay, onShow): after `delay` ms without arm() the hand shows the move
   getPair() -> [fromEl, toEl] (the same element twice = a tap). Call hint.arm() on every touch; render ${hint.hint && <HintHand>}.
   onShow(pair) runs when the hand appears (pass () => run.help() so the help counts for mastery). */
function useIdleHint(stageRef, getPair, isActive, delay = 6000, onShow) {
  const [hint, setHint] = useState(null);
  const timer = useRef(null), gp = useRef(getPair), act = useRef(isActive);
  gp.current = getPair; act.current = isActive;
  const show = () => {
    const pair = gp.current();
    if (!act.current() || !pair) return;
    const h = handFor(stageRef.current, pair[0], pair[1], 2); if (!h) return;
    setHint(h); boop(pair[0], 'wiggle', 600); if (onShow) onShow(pair);
    timer.current = setTimeout(() => { setHint(null); arm(); }, 3700);
  };
  const arm = () => { clearTimeout(timer.current); setHint(null); timer.current = setTimeout(show, delay); };
  const now = (ms = 900) => { clearTimeout(timer.current); setHint(null); timer.current = setTimeout(show, ms); };
  useEffect(() => () => clearTimeout(timer.current), []);
  return { hint, arm, now };
}

/* ================= wrong-try ladder for games without DropGame (tap games, custom drags) =================
   const ladder = useLadder(stageRef, run);
   ladder.wrong(n, { el, right, from, to, fade })   n = wrong tries so far (on this item or in this round)
     1: soft oops, `el` shakes, `right` wiggles; 2: the hand shows the move once (from -> to; a tap on `right` if no from/to);
     3+: fade() runs (give the wrong choices data-faded: 40%). Counts run.wrong(), and run.help() when the hand shows.
   ladder.show(from, to, passes)   the hand on demand (from === to: a tap); ladder.clear()
   ${ladder.hand}                  render it inside the stage */
function useLadder(stageRef, run) {
  const [h, setH] = useState(null), later = useTimers();
  const show = (from, to, passes = 1, counts = true) => { const x = handFor(stageRef.current, from, to || from, passes); if (!x) return; if (counts && run) run.help(); setH(x); };
  const wrong = (n, o = {}) => {
    if (run) run.wrong(); sfx.oops();
    if (o.el) boop(o.el, 'shake', 500);
    if (o.right) later(() => boop(o.right, 'wiggle', 480), 150);
    if (n === 2) later(() => show(o.from || o.right, o.to || o.right, 1), 650);
    if (n >= 3 && o.fade) o.fade();
  };
  return { wrong, show, clear: () => setH(null), hand: h && html`<${HintHand} h=${h} key=${h.k} onDone=${() => setH(null)}/>` };
}

/* ================= drag-and-drop game engine (story games; the base for new drag games) =================
   <${DropGame} make=${makeX} Scene=${XScene} levels=${3} layout="rows" cls="xg"/>   (see dev-notes.md for a full example)
   make(level, prevRound) -> round:
     items     [{ id: uid(), label, ...data }]        what the child drags. Any number: the tray shows 3 and refills.
     targets   [{ key, accepts(item) -> bool, cap }]  where items go (cap: how many fit; omit for no limit)
     itemView(item) -> vnode                          how an item looks, e.g. art('banana')
     isDone?(placed) -> bool                          default: every item placed
     trayMax?, trayCls?                               items on screen at once (default 3); extra class on the tray
     onPlace?(item, target, placed)                   reaction when an item lands (host hops, a note plays...)
     onWrong?(item, target, tries, el) -> answer?     reaction to a wrong drop (the animal sniffs and turns away). el is the dragged element.
                                                      Return { holdMs } (alone or with rest) to start the ladder's wiggle and hand later,
                                                      and { quiet: true } when the wrong try should make no "oops" sound (a full plate).
                                                      Return nothing to spring back, or a dragStart answer such as
                                                      { rest: {x, y} } (slide to the board edge) or 'stay'.
     tapTo?: key | (item) -> key                      a tap gives the item to that target (give-by-tap games)
     onDone?()                                        payoff when the round is complete (the train leaves...)
     wrong?(item, target), tap?(item), placed?(...), intro, doneLine   (voice hooks; silent in this build)
   Scene({ round, placed, done, tref, unplace }) draws the targets: put ref=${tref(target.key)} on each target element.
     finishRound() ends the round from the scene when `isDone` cannot say it (a round that ends when the child stops).
     placed = { [itemId]: targetKey }; placedAt(round, placed, key) lists the items on one target;
     unplace(item or itemId) takes a placed item back off (Dress Up: tap a worn item) and returns it to the tray.
   Host (optional) draws the character in the host zone: Host({ round, placed, done, unplace }).
   The engine does the rest: sizes and margins, pickup, one drag at a time, sticky drops, glide on accept,
   wrong-try ladder (slide back + right target wiggles / demo hand / wrong targets fade to 40%), idle help
   (next item hops at 5 s, demo hand at 10 s), first-round demo, saved level, 3 rounds per run,
   A wrong *item* (one that no target accepts: the other choices in a give game) gets the same ladder counted per round and
   pointed at the right item: the right item wiggles / the hand gives it / the wrong items fade to 40%. Idle help, the
   first-round demo and the two-tap hand always use the first tray item that has somewhere to go, wherever it sits.
   round celebration, and the end of the run (the shell then celebrates and returns to the map). */
const TRAY_MAX = 3; // items on screen at a time (addendum A3 rule 8)
const REACH = 1.1;   // glow and magnet: a release on open scene within 1.1 x the target's largest side of its centre goes in (a toddler drops short; was 0.85)
const IDLE = { hop: 5000, hand: 10000, maxHands: 3 };
const placedAt = (round, placed, key) => round.items.filter((i) => placed[i.id] === key);
const hitTarget = (el, pt, slop = 0.2) => { // the target rect grown by 20% per side (educator.md 4)
  if (!el) return false; const r = el.getBoundingClientRect(), px = r.width * slop, py = r.height * slop;
  return pt.x > r.left - px && pt.x < r.right + px && pt.y > r.top - py && pt.y < r.bottom + py;
};
function DropGame({ make, Scene, Host = null, cls = '', levels = 3, layout = 'rows' }) {
  const run = useRun({ levels });
  const later = useTimers();
  const stage = useRef(null), tRefs = useRef({}), iRefs = useRef({}), slotsRef = useRef([]), S = useRef(null);
  const trayOf = (r) => r.items.slice(0, r.trayMax || TRAY_MAX).map((i) => i.id); // round.trayMax: more at once (puzzles)
  const fresh = (r) => ({ r, placed: {}, shown: new Set(trayOf(r)), wrongs: {}, misses: 0, stays: 0, taps: 0, done: false, idle: [], hands: 0, touched: false });
  if (!S.current) S.current = fresh(make(run.level, null));
  const G = () => S.current;
  const [round, setRound] = useState(S.current.r);
  const [placed, setPlaced] = useState({});
  const [slots, setSlots] = useState(() => trayOf(S.current.r));
  const [done, setDone] = useState(false);
  const [party, setParty] = useState(0);
  const [hand, setHand] = useState(null);
  slotsRef.current = slots;
  const valid = (it, pl) => G().r.targets.filter((t) => t.accepts(it) && (t.cap == null || Object.values(pl).filter((k) => k === t.key).length < t.cap));
  const targetEl = (it) => { const t = it && valid(it, G().placed)[0]; return t ? tRefs.current[t.key] : null; };
  const stray = (it) => !G().r.targets.some((t) => t.accepts(it)); // a wrong *item*: no target takes it (the choices in give games)
  const nextItem = () => { // the item the help shows: the first one in the tray that has somewhere to go
    const g = G(), its = slotsRef.current.filter((x) => x && !g.placed[x]).map((id) => g.r.items.find((i) => i.id === id)).filter(Boolean);
    return its.find((it) => valid(it, g.placed).length) || its[0] || null;
  };
  const clearGlow = () => Object.values(tRefs.current).forEach((el) => el && el.classList.remove('near'));
  const unfade = () => [...Object.values(tRefs.current), ...Object.values(iRefs.current)].forEach((el) => el && el.removeAttribute('data-faded'));
  const showHand = (it, passes, counts = true) => {
    const h = it && handFor(stage.current, iRefs.current[it.id], targetEl(it), passes); if (!h || G().done) return;
    if (counts) run.help();
    setHand(h);
  };
  const clearIdle = () => { G().idle.forEach(clearTimeout); G().idle = []; };
  const armIdle = () => {
    clearIdle(); const g = G(); if (g.done) return;
    g.idle.push(setTimeout(() => { const it = nextItem(); if (it) boop(iRefs.current[it.id], 'wiggle', 600); }, IDLE.hop));
    g.idle.push(setTimeout(() => { if (g !== G() || g.hands >= IDLE.maxHands) return; g.hands++; showHand(nextItem(), 2); armIdle(); }, IDLE.hand));
  };
  useEffect(() => {
    const g = G(); say(round.intro, 350); armIdle();
    if (run.round === 0) later(() => { if (!g.touched && g === G()) showHand(nextItem(), 2, false); }, PACE.firstHint); // first-round demo, not counted as help
    return clearIdle;
  }, [round]);
  const touch = () => { const g = G(); g.touched = true; setHand(null); armIdle(); };
  const nearest = (it, pt, reach) => { // the closest target that would take the item now, within `reach` x its largest side
    let best = null, bd = Infinity;
    valid(it, G().placed).forEach((t) => { const el = tRefs.current[t.key]; if (!el) return; const c = center(el), d = dist(pt, c); if (d < Math.max(c.w, c.h) * reach && d < bd) { best = t; bd = d; } });
    return best;
  };
  const aim = (it, pt, placed) => { // where a drop at pt would land: a target under the piece wins (the right one, or none); the magnet only works over the open scene
    const ok = valid(it, placed), hits = G().r.targets.filter((t) => hitTarget(tRefs.current[t.key], pt));
    return { hits, t: hits.find((x) => ok.includes(x)) || (hits.length ? null : nearest(it, pt, REACH)) };
  };
  const glow = (it, pt) => { clearGlow(); const { t } = aim(it, pt, G().placed); if (t) tRefs.current[t.key].classList.add('near'); }; // glow = "a drop here is right": never while the piece is over a wrong target (qa-r2 V1)
  const tapItem = (it, el) => { // a tap never places (unless round.tapTo): the item hops and its target glows; two taps bring the hand
    clearGlow();
    const g0 = G(), to = typeof g0.r.tapTo === 'function' ? g0.r.tapTo(it) : g0.r.tapTo, tel = to != null && tRefs.current[to];
    if (tel) { const res = tryDrop(it, center(tel)); if (res === false) boop(el, 'shake', 500); return res; } // give by tap
    boop(el, 'jump');
    const t = targetEl(it); if (t) { t.classList.add('near'); later(() => t.classList.remove('near'), 700); }
    const g = G(); if (g.r.tap) say(g.r.tap(it));
    if (++g.taps >= 2) { g.taps = 0; later(() => showHand(stray(it) ? nextItem() : it, 1), 300); }
  };
  const finish = () => {
    const g = G(); clearIdle(); setHand(null); unfade(); setDone(true);
    later(() => { sfx.yay(); setParty((p) => p + 1); say([praise(), ...arr(g.r.doneLine)]); g.r.onDone && g.r.onDone(); }, PACE.party);
    if (run.roundDone()) return; // that was the last round: the shell celebrates and returns to the map
    later(() => {
      const nr = make(run.level, g.r); S.current = fresh(nr);
      setPlaced({}); setDone(false); setSlots(trayOf(nr)); setRound(nr);
    }, PACE.round);
  };
  const tryDrop = (it, pt) => {
    clearGlow();
    const g = G(); if (g.done) return false;
    const { hits, t } = aim(it, pt, g.placed); // magnet: open scene only, a drop on another target is a wrong try
    if (t) { // right: glide in, squash, refill the tray
      g.taps = 0; g.stays = 0; g.placed = { ...g.placed, [it.id]: t.key }; sfx.plunk(); setHand(null);
      const fin = g.r.isDone ? g.r.isDone(g.placed) : g.r.items.every((i) => g.placed[i.id]);
      if (fin) g.done = true;
      if (g.wrongs[it.id] >= 3 || g.misses >= 3) unfade();
      const tel = tRefs.current[t.key];
      return { to: tel, then: () => {
        if (g !== G()) return;
        boop(tel, 'squish', 220); setPlaced(g.placed); say(g.r.placed ? g.r.placed(it, t, g.placed) : null);
        if (g.r.onPlace) g.r.onPlace(it, t, g.placed);
        setSlots((sl) => {
          const j = sl.indexOf(it.id); if (j < 0) return sl;
          const nx = g.done ? null : g.r.items.find((i) => !g.shown.has(i.id) && !g.placed[i.id]);
          if (nx) g.shown.add(nx.id);
          const out = [...sl]; out[j] = nx ? nx.id : null; return out;
        });
        if (fin) finish();
      } };
    }
    if (hits.length) { // wrong target: the ladder (educator.md 4)
      const odd = stray(it); // a wrong item has no right target, so its ladder is counted per round and points at the right item
      run.wrong(); const n = odd ? ++g.misses : (g.wrongs[it.id] || 0) + 1; if (!odd) g.wrongs[it.id] = n; trace('wrong' + n);
      say(g.r.wrong ? g.r.wrong(it, hits[0]) : P.tryAgain);
      let own = g.r.onWrong ? g.r.onWrong(it, hits[0], n, iRefs.current[it.id]) : undefined;
      let hold = 0, quiet = false; // onWrong may return { holdMs } so its own reaction (a try-on) finishes before the ladder starts, and { quiet } for no oops sound
      if (own && typeof own === 'object' && ('holdMs' in own || 'quiet' in own)) { const { holdMs, quiet: q, ...rest } = own; hold = +holdMs || 0; quiet = !!q; own = Object.keys(rest).length ? rest : undefined; }
      if (!quiet) sfx.oops();
      if (odd) {
        const good = nextItem(), gel = good && !stray(good) && iRefs.current[good.id];
        if (gel) later(() => { if (g === G() && !g.done) boop(gel, 'wiggle', 480); }, 150 + hold);                 // 1: back it goes, the right item wiggles
        if (n === 2) later(() => { if (g === G()) showHand(nextItem(), 1); }, 650 + hold);                         // 2: the hand gives the right item once
        if (n >= 3) later(() => { if (g === G()) slotsRef.current.forEach((id) => { const x = id && g.r.items.find((i) => i.id === id), el = x && iRefs.current[id]; if (el && stray(x)) el.setAttribute('data-faded', ''); }); }, hold); // 3: the wrong items fade
        return own === undefined ? false : own;
      }
      const right = targetEl(it); later(() => boop(right, 'wiggle', 480), 150 + hold);   // 1: back it goes, the right one wiggles
      if (n === 2) later(() => showHand(it, 1), 650 + hold);                            // 2: the hand shows the move once
      if (n >= 3) later(() => g.r.targets.forEach((x) => { const el = tRefs.current[x.key]; if (el && !x.accepts(it)) el.setAttribute('data-faded', ''); }), hold); // 3: wrong ones fade
      return own === undefined ? false : own;
    }
    if (++g.stays >= 2 && !stray(it)) { g.stays = 0; later(() => { if (g === G() && !g.done) showHand(it, 1); }, 700); } // two drops that reached nothing: show the move now, not after 10 s idle (qa-r2 T4)
    return 'stay'; // dropped on the scene: it stays where it was put
  };
  const tref = (k) => (el) => { tRefs.current[k] = el; if (el) el.setAttribute('data-target', k); };
  const finishRound = () => { const g = G(); if (!g.done) { g.done = true; finish(); } }; // for a round whose end the game decides (Snack Time: the child stops by itself)
  const unplace = (itemOrId) => { // a placed item goes back to the tray (first free spot, else it queues)
    const g = G(), want = String(itemOrId && itemOrId.id != null ? itemOrId.id : itemOrId), it = g.r.items.find((i) => String(i.id) === want);
    if (!it || g.done || !g.placed[it.id]) return;
    const id = it.id; // the item's own id (keys of `placed` are strings)
    const np = { ...g.placed }; delete np[id]; g.placed = np; setPlaced(np);
    setSlots((sl) => { const j = sl.indexOf(null); if (j < 0) { g.shown.delete(id); return sl; } const out = [...sl]; out[j] = id; return out; });
  };
  return html`<div class=${'stage dgame lay ' + layout + (Host ? ' has-host' : '') + ' ' + cls + (done ? ' done' : '')} ref=${stage} onPointerDownCapture=${touch}>
    ${Host && html`<div class="lay-host"><${Host} round=${round} placed=${placed} done=${done} unplace=${unplace} finishRound=${finishRound}/></div>`}
    <div class="lay-targets dscene" key=${'s' + round.id}><${Scene} round=${round} placed=${placed} done=${done} tref=${tref} unplace=${unplace} finishRound=${finishRound}/></div>
    <div class=${'lay-items dtray ' + (round.trayCls || '')} key=${'t' + round.id}>
      ${slots.map((id, j) => {
        const it = id && round.items.find((i) => i.id === id);
        if (!it) return html`<div class="ditem empty" key=${'e' + j} aria-hidden="true"></div>`;
        return html`<div class="ditem" key=${id} ref=${(el) => { iRefs.current[id] = el; }} aria-label=${it.label || 'item'} style=${it.style || ''}
          onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => tryDrop(it, pt), onMove: (pt) => glow(it, pt), onTap: (el) => tapItem(it, el) })}>
          <div class="lift" style=${`animation:pop-in .4s ${j * 0.06}s backwards`}>${round.itemView(it)}</div></div>`;
      })}
    </div>
    ${hand && html`<${HintHand} h=${hand} key=${hand.k} onDone=${() => setHand(null)}/>`}
    <${Party} n=${party}/>
  </div>`;
}

/* --- Bear Family (size) --- */
const { SIZES, FEEDERS, EATERS, TIDY } = D;
const Bowl = () => html`<svg viewBox="0 0 120 84"><path d="M40 14 q-6 -8 0 -14 M60 16 q-6 -8 0 -14 M80 14 q-6 -8 0 -14" stroke="#c9c1dc" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="60" cy="34" rx="52" ry="10" fill="#fff3d6"/><path d="M8 34 H112 Q108 78 60 80 Q12 78 8 34Z" fill="#3a9dff"/><path d="M8 34 H112 Q111 46 107 54 Q60 64 13 54 Q9 46 8 34Z" fill="#fff" opacity=".18"/><circle cx="34" cy="58" r="4" fill="#fff" opacity=".7"/><circle cx="60" cy="64" r="4" fill="#fff" opacity=".7"/><circle cx="86" cy="58" r="4" fill="#fff" opacity=".7"/></svg>`;
const Chair = () => html`<svg viewBox="0 0 100 120"><rect x="18" y="4" width="64" height="58" rx="12" fill="#c98b55"/><rect x="28" y="14" width="44" height="38" rx="8" fill="#ff78c4"/><rect x="10" y="60" width="80" height="16" rx="6" fill="#a86c3c"/><rect x="16" y="74" width="10" height="42" rx="4" fill="#8a5a2b"/><rect x="74" y="74" width="10" height="42" rx="4" fill="#8a5a2b"/></svg>`;
function makeBears(lv, prev) {
  const sizes = lv === 0 ? [SIZES[0], SIZES[2]] : SIZES, kinds = lv === 1 ? ['bowl'] : ['bowl', 'chair'];
  const items = shuffle(sizes.flatMap((z) => kinds.map((k) => ({ id: uid(), size: z, kind: k, label: z.n + ' ' + k }))));
  return {
    id: uid(), lv, items, firstHint: !prev, intro: lv === 2 ? P.bearsIntro2 : P.bearsIntro,
    targets: sizes.map((z) => ({ key: z.n, size: z, cap: kinds.length, accepts: (it) => it.size === z })),
    itemView: (it) => html`<div class="bsitem" style=${`--s:${it.size.s}`}>${it.kind === 'bowl' ? art('bowl') : art('chair')}</div>`,
    placed: (it) => L.sizeFor(it.kind, it.size.n), tap: (it) => L.name(it.size.n),
    wrong: (it, t) => (it.size.s > t.size.s ? P.tooBig : P.tooSmall), doneLine: P.bearsDone,
  };
}
function BearsScene({ round, placed, done, tref }) {
  return html`<div class="bears">${round.targets.map((t) => html`<div class=${'bearcol' + (done ? ' happy' : '')} ref=${tref(t.key)} style=${`--s:${t.size.s}`}>
    ${critter('bear', { mood: done ? 'happy' : undefined })}
    <div class="mat">${placedAt(round, placed, t.key).map((it) => html`<div class="bsplaced">${it.kind === 'bowl' ? art('bowl') : art('chair')}</div>`)}</div>
  </div>`)}</div>`;
}

/* --- Color Train (color) --- */
function makeTrain(lv, prev) {
  const byN = (n) => COLORS.find((c) => c.n === n), per = 2;
  let cols;
  if (lv === 0) cols = sample(COLOR_BASICS, 2);
  else if (lv === 1) cols = sample(COLOR_BASICS, 3);
  else { const pair = pick([['red', 'pink'], ['blue', 'purple'], ['orange', 'yellow']]).map(byN); cols = shuffle([...pair, pick(COLORS.filter((c) => !pair.includes(c) && c.n !== 'orange'))]); }
  const items = shuffle(cols.flatMap((c) => Array.from({ length: per }, () => ({ id: uid(), c, ears: pick(EARS), label: c.n }))));
  return {
    id: uid(), lv, items, firstHint: !prev, intro: P.trainIntro,
    targets: cols.map((c) => ({ key: c.n, c, cap: per, accepts: (it) => it.c === c })),
    itemView: (it) => html`<${Blob} color=${it.c.c} ears=${it.ears}/>`,
    placed: (it) => L.name(it.c.n), tap: (it) => L.name(it.c.n), wrong: (it) => L.car(it.c.n),
    doneLine: P.allAboard, onDone: () => vehicleSnd.train(),
  };
}
const ENGINE = html`<svg viewBox="0 0 160 120"><rect x="20" y="40" width="80" height="56" rx="10" fill="#ff4d5a"/><rect x="88" y="14" width="56" height="82" rx="10" fill="#3a9dff"/><rect x="98" y="24" width="36" height="28" rx="6" fill="#bfe9ff"/><rect x="34" y="14" width="22" height="30" rx="4" fill="#2b2140"/><rect x="28" y="8" width="34" height="10" rx="4" fill="#2b2140"/><circle cx="110" cy="38" r="3.4" fill="#2b2140"/><circle cx="124" cy="38" r="3.4" fill="#2b2140"/><path d="M110 45 q7 5 14 0" stroke="#2b2140" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M4 96 L20 76 V96Z" fill="#ffd23d"/><circle cx="46" cy="100" r="15" fill="#2b2140"/><circle cx="112" cy="100" r="15" fill="#2b2140"/><circle cx="46" cy="100" r="6" fill="#ddd"/><circle cx="112" cy="100" r="6" fill="#ddd"/></svg>`;
function TrainScene({ round, placed, done, tref }) {
  return html`<div class="rail"><div class=${'trainset' + (done ? ' leave' : '')}>
    ${round.targets.map((t) => html`<div class="tcar" ref=${tref(t.key)} style=${'--c:' + t.c.c}>
      <div class="riders">${placedAt(round, placed, t.key).map((it) => html`<div class="rider"><${Blob} color=${it.c.c} ears=${it.ears} mood=${done ? 'open' : 'happy'}/></div>`)}</div>
      <div class="cbody"></div><i class="wh"></i><i class="wh r"></i></div>`)}
    <div class="engine">${ENGINE}
      ${done && html`<div class="puff"></div><div class="puff p2"></div>`}</div>
  </div><div class="track"></div></div>`;
}

/* --- Build a House (shape) --- */
const HOUSE = [
  { key: 'roof', s: 'triangle', c: '#ff4d5a', box: [10, 4, 80, 34], stretch: true },
  { key: 'wall', s: 'square', c: '#ffd23d', box: [18, 37, 64, 58], stretch: true },
  { key: 'window', s: 'circle', c: '#3a9dff', box: [27, 49, 22, 22] },
  { key: 'star', s: 'star', c: '#ffb21f', box: [78, 0, 20, 20] },
  { key: 'heart', s: 'heart', c: '#ff78c4', box: [55, 52, 20, 20] },
];
function makeHouse(lv, prev) {
  const slots = HOUSE.slice(0, 3 + lv);
  return {
    id: uid(), lv, firstHint: !prev, intro: P.houseIntro, slots,
    items: shuffle(slots.map((sl) => ({ id: uid(), sl, label: sl.s }))),
    targets: slots.map((sl) => ({ key: sl.key, sl, cap: 1, accepts: (it) => it.sl === sl })),
    itemView: (it) => html`<${Shape} type=${it.sl.s} color=${it.sl.c}/>`,
    placed: (it) => L.name(it.sl.s), tap: (it) => L.name(it.sl.s), wrong: () => P.otherSpot, doneLine: P.houseDone,
  };
}
function HouseScene({ round, placed, done, tref }) {
  const filled = (key) => round.items.some((i) => placed[i.id] === key);
  return html`<div class="houseyard"><div class="housebox">
    ${round.slots.map((sl) => html`<div class=${'hslot ' + sl.key + (filled(sl.key) ? ' full' : '')} ref=${tref(sl.key)} style=${`left:${sl.box[0]}%;top:${sl.box[1]}%;width:${sl.box[2]}%;height:${sl.box[3]}%`}>
      ${filled(sl.key) ? html`<${ShapeFill} sl=${sl}/>` : html`<${ShapeFill} sl=${sl} ghost/>`}</div>`)}
    ${done && html`<div class="door"></div>`}
  </div>${done && html`<div class="guest"><${Critter} kind="penguin"/></div>`}</div>`;
}
function ShapeFill({ sl, ghost }) { // stretched shape for the house parts
  const svg = html`<${Shape} type=${sl.s} color=${sl.c} outline=${!!ghost} face=${false}/>`;
  return html`<div class=${'sfill' + (sl.stretch ? ' stretch' : '') + (ghost ? ' ghost' : ' popin')}>${svg}</div>`;
}

/* --- Feed My Friend (how many) --- */
function makeFeedN(lv, prev) {
  const range = [[1, 2], [2, 3], [3, 4]][lv];
  let n; do { n = randInt(range[0], range[1]); } while (prev && n === prev.n);
  const f = pickNot(FEEDERS, prev && prev.f);
  return {
    id: uid(), lv, n, f, firstHint: !prev, intro: L.wantNum(n), trayCls: 'pile',
    items: Array.from({ length: Math.min(6, n + 2) }, () => ({ id: uid(), label: 'food' })),
    targets: [{ key: 'plate', cap: n, accepts: () => true }],
    isDone: (pl) => Object.keys(pl).length >= n,
    itemView: () => html`<span class="foodemo">${f.food}</span>`,
    placed: (it, t, np) => L.num(Object.keys(np).length), doneLine: [L.counted(n), P.yum],
    onDone: () => { setTimeout(sfx.chomp, 400); },
  };
}
function FeedNScene({ round, placed, done, tref }) {
  const got = Object.keys(placed).length;
  return html`<div class="feedn">
    <div class=${'friend' + (done ? ' eating' : '')}><${Critter} kind=${round.f.kind}/></div>
    <div class="feedright">
      <div class="sign"><b>${round.n}</b><div class="dots">${Array.from({ length: round.n }, (_, i) => html`<i class=${i < got ? 'on' : ''}></i>`)}</div></div>
      <div class="plate" ref=${tref('plate')}>${Object.keys(placed).map((k, i) => html`<span class=${'foodemo onplate' + (done ? ' gone' : '')} style=${`--i:${i}`}>${round.f.food}</span>`)}</div>
    </div>
  </div>`;
}

/* --- Who Eats What (matching) --- */
function makeEats(lv, prev) {
  const familiar = EATERS.slice(0, 5), newer = EATERS.slice(5);
  const pairs = lv < 2 ? sample(familiar, lv + 2) : shuffle([...sample(familiar, 3), pick(newer)]);
  return {
    id: uid(), lv, firstHint: !prev, intro: P.eatIntro, pairs,
    items: shuffle(pairs.map((p) => ({ id: uid(), p, label: p.fn }))),
    targets: pairs.map((p) => ({ key: p.n, p, cap: 1, accepts: (it) => it.p === p })),
    itemView: (it) => html`<span class="foodemo">${it.p.f}</span>`,
    placed: (it) => L.eats(it.p), tap: (it) => L.name(it.p.fn), wrong: (it, t) => L.wantsElse(t.p.n), doneLine: P.allFull,
  };
}
function EatsScene({ round, placed, tref }) {
  return html`<div class="eaters">${round.targets.map((t) => { const got = placedAt(round, placed, t.key).length > 0;
    return html`<div class=${'eater' + (got ? ' fed' : '')} ref=${tref(t.key)}><span class="eatemo">${t.p.a}</span>${got && html`<span class="foodemo ate">${t.p.f}</span>`}</div>`; })}</div>`;
}

/* --- Tidy Up (categories) --- */
const ToyBox = () => html`<svg viewBox="0 0 160 130"><path d="M14 30 L146 30 L136 4 L24 4Z" fill="#ff7a6e"/><rect x="10" y="40" width="140" height="86" rx="14" fill="#ff4d5a"/><rect x="10" y="40" width="140" height="18" rx="8" fill="#ffd23d"/><circle cx="40" cy="96" r="7" fill="#fff" opacity=".5"/><circle cx="120" cy="96" r="7" fill="#fff" opacity=".5"/></svg>`;
const Closet = () => html`<svg viewBox="0 0 160 130"><rect x="22" y="2" width="116" height="122" rx="12" fill="#9d6bff"/><rect x="30" y="10" width="48" height="106" rx="7" fill="#b593ff"/><rect x="82" y="10" width="48" height="106" rx="7" fill="#b593ff"/><circle cx="72" cy="64" r="4" fill="#ffd23d"/><circle cx="88" cy="64" r="4" fill="#ffd23d"/></svg>`;
function makeTidy(lv, prev) {
  const cats = lv < 2 ? TIDY.slice(0, 2) : TIDY, count = [4, 6, 6][lv];
  const per = Math.ceil(count / cats.length);
  const items = shuffle(cats.flatMap((t) => sample(t.items, per).map(([n, e]) => ({ id: uid(), t, n, e, label: n })))).slice(0, count);
  return {
    id: uid(), lv, items, firstHint: !prev, intro: P.tidyIntro,
    targets: cats.map((t) => ({ key: t.k, t, accepts: (it) => it.t === t })),
    itemView: (it) => html`<span class="foodemo">${it.e}</span>`,
    placed: (it) => L.name(it.n), tap: (it) => L.name(it.n), wrong: (it) => L.goes(it.t), doneLine: P.tidy,
  };
}
function TidyScene({ round, placed, tref }) {
  return html`<div class="bins">${round.targets.map((tg) => html`<div class="bin" ref=${tref(tg.key)}>
    <div class="binitems">${placedAt(round, placed, tg.key).map((it) => html`<span class="popin">${it.e}</span>`)}</div>
    ${tg.key === 'toys' ? ToyBox() : tg.key === 'food' ? html`<${Basket} c="#3fca74" n=${0}/>` : Closet()}
    <span class="binlabel">${tg.t.items[0][1]}</span>
  </div>`)}
  <div class="helper"><${Critter} kind="puppy"/></div></div>`;
}
/* --- Shape Hunt: everyday things into shape outlines --- */
const INK = '#2b2140';
const THINGS = {
  circle: [
    ['ball', html`<g><circle cx="50" cy="50" r="44" fill="#fff"/><path d="M50 6 A44 44 0 0 1 94 50 Q66 44 50 6Z" fill="#3a9dff"/><path d="M6 50 A44 44 0 0 1 50 6 Q36 30 6 50Z" fill="#ff4d5a"/><path d="M50 94 A44 44 0 0 1 6 50 Q34 56 50 94Z" fill="#ffd23d"/><path d="M94 50 A44 44 0 0 1 50 94 Q62 68 94 50Z" fill="#3fca74"/><circle cx="50" cy="50" r="44" fill="none" stroke=${INK} stroke-width="3"/><circle cx="50" cy="50" r="6" fill="#fff" stroke=${INK} stroke-width="2"/></g>`],
    ['orange', html`<g><circle cx="50" cy="54" r="40" fill="#ff9a1f" stroke=${INK} stroke-width="3"/><path d="M50 16 Q64 2 78 10 Q66 22 50 16Z" fill="#3fca74" stroke=${INK} stroke-width="2.5"/><g fill="#e07c00"><circle cx="34" cy="46" r="2.4"/><circle cx="62" cy="62" r="2.4"/><circle cx="46" cy="72" r="2.4"/></g><ellipse cx="36" cy="38" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-30 36 38)"/></g>`],
    ['clock', html`<g><circle cx="50" cy="50" r="42" fill="#fff" stroke="#ff4d5a" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke=${INK} stroke-width="2.5"/><path d="M50 50 V24 M50 50 L68 60" stroke=${INK} stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill=${INK}/>${[0, 90, 180, 270].map((d) => html`<rect x="48" y="14" width="4" height="8" rx="2" fill=${INK} transform=${`rotate(${d} 50 50)`}/>`)}</g>`],
    ['cookie', html`<g><circle cx="50" cy="50" r="42" fill="#e0a35a" stroke=${INK} stroke-width="3"/><g fill="#6b3f1f"><circle cx="34" cy="36" r="5"/><circle cx="62" cy="30" r="4"/><circle cx="56" cy="58" r="5.5"/><circle cx="32" cy="64" r="4"/><circle cx="72" cy="66" r="4"/></g></g>`],
  ],
  square: [
    ['crate', html`<g><rect x="8" y="8" width="84" height="84" rx="6" fill="#d39556" stroke=${INK} stroke-width="3"/><rect x="18" y="18" width="64" height="64" fill="#e2aa6c" stroke="#8a5a2b" stroke-width="3"/><path d="M20 78 L78 20" stroke="#8a5a2b" stroke-width="10"/><path d="M20 78 L78 20" stroke="#d39556" stroke-width="5"/></g>`],
    ['gift', html`<g><rect x="10" y="18" width="80" height="74" rx="6" fill="#ff4d5a" stroke=${INK} stroke-width="3"/><rect x="44" y="18" width="12" height="74" fill="#ffd23d"/><rect x="10" y="46" width="80" height="12" fill="#ffd23d"/><path d="M50 18 Q30 0 28 14 Q30 22 50 18 Q70 22 72 14 Q70 0 50 18Z" fill="#ffd23d" stroke=${INK} stroke-width="2.5"/></g>`],
    ['window', html`<g><rect x="8" y="8" width="84" height="84" rx="8" fill="#fff" stroke=${INK} stroke-width="3"/><rect x="16" y="16" width="30" height="30" rx="4" fill="#9fdcff"/><rect x="54" y="16" width="30" height="30" rx="4" fill="#9fdcff"/><rect x="16" y="54" width="30" height="30" rx="4" fill="#9fdcff"/><rect x="54" y="54" width="30" height="30" rx="4" fill="#9fdcff"/><path d="M20 40 L32 22" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`],
  ],
  triangle: [
    ['tree', html`<g><rect x="42" y="80" width="16" height="16" fill="#8a5a2b"/><path d="M50 6 L92 84 H8Z" fill="#3fca74" stroke=${INK} stroke-width="3" stroke-linejoin="round"/><path d="M30 60 Q50 70 72 56 M40 38 Q52 46 62 36" stroke="#ff78c4" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="50" cy="8" r="6" fill="#ffd23d" stroke=${INK} stroke-width="2"/></g>`],
    ['pizza', html`<g><path d="M50 8 L92 86 H8Z" fill="#ffd36b" stroke=${INK} stroke-width="3" stroke-linejoin="round"/><path d="M8 86 H92 L88 78 H12Z" fill="#d9933f"/><path d="M8 86 H92" stroke=${INK} stroke-width="3"/><g fill="#ff4d5a"><circle cx="50" cy="42" r="7"/><circle cx="36" cy="66" r="7"/><circle cx="64" cy="66" r="7"/></g></g>`],
    ['party hat', html`<g><path d="M50 8 L88 90 H12Z" fill="#9d6bff" stroke=${INK} stroke-width="3" stroke-linejoin="round"/><path d="M40 30 L60 30 M30 52 L70 52 M22 72 L78 72" stroke="#ffd23d" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="8" r="8" fill="#ff78c4" stroke=${INK} stroke-width="2"/></g>`],
  ],
  star: [
    ['starfish', html`<g><polygon points=${starPoints(50, 54, 46, 21)} fill="#ff9a1f" stroke=${INK} stroke-width="3" stroke-linejoin="round"/><g fill="#ffd23d"><circle cx="50" cy="28" r="3"/><circle cx="30" cy="48" r="3"/><circle cx="70" cy="48" r="3"/></g><circle cx="44" cy="54" r="3.5" fill=${INK}/><circle cx="56" cy="54" r="3.5" fill=${INK}/><path d="M44 63 Q50 68 56 63" stroke=${INK} stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`],
    ['gold star', html`<g><polygon points=${starPoints(50, 54, 46, 21)} fill="#ffd23d" stroke=${INK} stroke-width="3" stroke-linejoin="round"/><polygon points=${starPoints(50, 54, 30, 14)} fill="#ffe98a"/></g>`],
  ],
};
function makeHunt(lv, prev) {
  const shapes = lv < 2 ? ['circle', 'square', 'triangle'] : ['circle', 'square', 'triangle', 'star'];
  let picks = shapes.flatMap((sh) => sample(THINGS[sh], lv === 1 ? 2 : 1).map((t) => ({ sh, t })));
  if (lv === 2) picks = picks.concat(sample(shapes, 2).map((sh) => ({ sh, t: pick(THINGS[sh]) })));
  return {
    id: uid(), lv, firstHint: !prev, intro: P.houseIntro, shapes,
    items: shuffle(picks.map(({ sh, t }) => ({ id: uid(), sh, t, label: t[0] }))),
    targets: shapes.map((sh) => ({ key: sh, sh, accepts: (it) => it.sh === sh })),
    itemView: (it) => html`<svg viewBox="0 0 100 100">${it.t[1]}</svg>`,
    placed: (it) => L.name(it.sh), tap: (it) => L.name(it.sh), wrong: () => P.otherSpot, doneLine: P.houseDone,
  };
}
function HuntScene({ round, placed, tref }) {
  return html`<div class="hunt" style=${'--n:' + round.shapes.length}>${round.shapes.map((sh) => html`<div class="hslot2" ref=${tref(sh)}>
    <${Shape} type=${sh} slot/>
    <div class="inslot">${placedAt(round, placed, sh).map((it) => html`<svg class="popin" viewBox="0 0 100 100">${it.t[1]}</svg>`)}</div>
  </div>`)}</div>`;
}
const Story = (make, Scene, cls, opts = {}) => () => html`<${DropGame} make=${make} Scene=${Scene} cls=${cls} ...${opts}/>`;

/* ================= end of a run: 2.5 s celebration, then back to the map by itself (ux.md 2.4, 4.7) =================
   The game's own round celebration (confetti, yay) is already playing; this adds balloons rising through the
   scene (pop on touch; popping never delays the return) and a rising 4-note xylophone phrase. */
function Finale() {
  const later = useTimers();
  const balloons = useMemo(() => shuffle(COLORS).slice(0, 6).map((c, i) => ({ id: i, x: 6 + i * 15 + rand(-3, 3), del: rand(0, 0.45), dur: rand(2.3, 2.9), c: c.c })), []);
  const [gone, setGone] = useState({});
  const [bursts, setBursts] = useState([]);
  useEffect(() => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => later(() => sfx.note(f), 900 + i * 150)); }, []);
  const pop = (b, e) => {
    e.stopPropagation(); sfx.pop();
    const r = e.currentTarget.getBoundingClientRect();
    setBursts((x) => [...x, { id: uid(), x: r.left + r.width / 2, y: r.top + r.width / 2, c: b.c }]);
    setGone((g) => ({ ...g, [b.id]: true }));
  };
  return html`<div class="finale" aria-hidden="true">
    ${balloons.map((b) => !gone[b.id] && html`<div class="fb" key=${b.id} style=${`left:${b.x}%;--dur:${b.dur}s;animation-delay:${b.del}s`} onPointerDown=${(e) => pop(b, e)}><${Balloon} c=${b.c}/></div>`)}
    ${bursts.map((p) => html`<${Burst} key=${p.id} x=${p.x} y=${p.y} c=${p.c}/>`)}
  </div>`;
}

/* ================= grown-ups gear: on the map only, hold 3 s to open (ux.md 2.5) =================
   No feedback for the first 600 ms, then a thin ring fills over the remaining 2.4 s. Moving more than
   12 px cancels. A short tap does nothing at all. Panel: sound, full screen, tips, levels reset, build. */
const GATE = { hold: 3000, quiet: 600, slop: 12 };
/* "Things to say" (grown-up panel only; qa-r2 H10): the app is wordless, so the parent brings the words.
   Per game: a few words to say while playing, and one thing to do together afterwards. */
const TALK = {
  pop: ['Up, up... pop! Down it comes.', 'Count the parachutes together.'],
  wantit: ['Hat. Ball. Which one does she want? In the garden: pull, pull! A carrot.', 'Name the thing in the bubble before your child gives it.'],
  shapebox: ['Circle. Square. Star. In it goes!', 'Trace the hole with a finger first.'],
  colortrain: ['Red. Blue. The same!', 'Find something red in the room.'],
  musicbars: ['High. Low. Loud. Soft.', 'Take turns: you play two notes, your child copies.'],
  yummy: ['Hungry! Carrot. Yum. Nobody eats this one: back in the basket.', 'Ask "who eats the banana?" and wait.'],
  biglittle: ['Big. Little. Too big!', 'Put your hands together: big hand, little hand.'],
  shapeshelf: ['Round, like a ball.', 'Find a round thing nearby.'],
  shadowmatch: ['Shadow. The same shape.', 'Make hand shadows on the wall afterwards.'],
  fingerpaint: ['Line. Dot. Round and round.', 'Name the colour your child picks.'],
  snack: ['One. Two. That is enough. Now she eats!', 'Count the pieces as they land. With the dots card: count the dots first, then stop together.'],
  tidyup: ['Toys here. Clothes there. Milk in the fridge.', 'Tidy three real toys together afterwards.'],
  picpuzzle: ['Where does this piece go? Head. Tummy. Legs.', 'Say what is missing before the last piece.'],
  buildit: ['Wheel. Door. Roof.', 'Ask "what does the car need?"'],
  dressup: ['Hat on the head. Shirt on the tummy. Shoes on the feet. Cold! Warm.', 'Look out of the window: what is the weather today?'],
  picnic: ['One for you, one for you. The same! Who has fewer?', 'Share a real snack the same way.'],
  peek: ['Where is it? There!', 'Play peekaboo with your hands.'],
  animals: ['Cow: moo. Duck: quack.', 'Make the sounds together.'],
  bath: ['Muddy. Wash, wash. Clean!', 'Name the body parts at bath time.'],
  bears: ['Big bowl. Little bowl.', 'Line up two spoons by size.'],
  sort: ['Red with red.', 'Sort socks by colour together.'],
  flower: ['Water. Sun. It grows!', 'Look at a real plant.'],
  face: ['Eyes. Nose. Mouth.', 'Touch your own nose, then your child\'s.'],
  cake: ['One candle. Two candles. Blow!', 'Sing the birthday song.'],
  daynight: ['Day. Night. Sleep.', 'Say good night to the moon.'],
};
function ParentGear({ isMuted, toggleMute, musicOn, toggleMusic, toggleCalm, toggleRest }) {
  const [tips, setTips] = useState(false);
  const openedAt = useRef(0), armedAt = useRef(0);
  const [open, setOpen] = useState(false), [holding, setHolding] = useState(false), [armed, setArmed] = useState(false), [note, setNote] = useState('');
  const t = useRef([]), start = useRef(null);
  const stop = () => { t.current.forEach(clearTimeout); t.current = []; start.current = null; setHolding(false); };
  const down = (e) => {
    e.preventDefault(); stop(); start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {}
    t.current.push(setTimeout(() => setHolding(true), GATE.quiet));
    t.current.push(setTimeout(() => { stop(); openedAt.current = performance.now(); setOpen(true); setArmed(false); setNote(''); sfx.tap(); }, GATE.hold));
  };
  const move = (e) => { const s = start.current; if (s && e.pointerId === s.id && Math.hypot(e.clientX - s.x, e.clientY - s.y) > GATE.slop) stop(); };
  useEffect(() => stop, []);
  const full = () => { try { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen).call(d); else document.exitFullscreen(); } catch (e) {} };
  const saved = Object.keys(Mastery.all()).length;
  const resetLevels = () => { // two taps: the first asks, the second resets
    if (!armed) { armedAt.current = performance.now(); setArmed(true); setNote(''); return; }
    if (performance.now() - armedAt.current < 1000) return;   // a second tap within a second is a double tap, not a decision
    Mastery.reset(); setArmed(false); setNote('Levels reset. Every game starts from the beginning.');
  };
  const B = window.BUILD || {};
  return html`<div class="gearwrap">
    <button class=${'gear' + (holding ? ' holding' : '')} aria-label="Grown-ups: press and hold for 3 seconds"
      onPointerDown=${down} onPointerMove=${move} onPointerUp=${stop} onPointerCancel=${stop} onLostPointerCapture=${stop} onContextMenu=${(e) => e.preventDefault()}
      onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') setOpen(true); }}>
      <span class="gv">${Icon.gear}</span><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/></svg></button>
    ${open && html`<div class="panelwrap" onClick=${(e) => { if (e.target === e.currentTarget && performance.now() - openedAt.current > 700) setOpen(false); }}><div class="panel" role="dialog" aria-label="Grown-up settings">
      <h2>For grown-ups</h2>
      <button class="prow" onClick=${toggleMute}><span>Sound</span><b class=${isMuted ? '' : 'on'}>${isMuted ? 'Off' : 'On'}</b></button>
      ${window.MUSIC && html`<button class="prow" onClick=${toggleMusic}><span>Music</span><b class=${musicOn && !isMuted ? 'on' : ''}>${musicOn ? 'On' : 'Off'}</b></button>`}
      <button class="prow" onClick=${toggleCalm}><span>Calm mode</span><b class=${Calm.on ? 'on' : ''}>${Calm.on ? 'On' : 'Off'}</b></button>
      <button class="prow" onClick=${toggleRest}><span>Rest cue after ${REST_AFTER} games</span><b class=${Rest.on ? 'on' : ''}>${Rest.on ? 'On' : 'Off'}</b></button>
      ${CAN_FULL && html`<button class="prow" onClick=${full}><span>Full screen</span><b>Toggle</b></button>`}
      <button class=${'prow' + (armed ? ' warn' : '')} onClick=${resetLevels}><span>${armed ? 'Tap again to reset' : 'Game levels'}</span><b>${armed ? 'Reset' : saved ? saved + ' saved' : 'None yet'}</b></button>
      <button class="prow" onClick=${() => setTips(!tips)}><span>Things to say while playing</span><b>${tips ? 'Hide' : 'Show'}</b></button>
      ${tips && html`<div class="ptips">${GAMES.filter((g) => TALK[g.id]).map((g) => html`<p><b>${g.name}${/[!?.]$/.test(g.name) ? '' : '.'}</b> ${TALK[g.id][0]} <i>${TALK[g.id][1]}</i></p>`)}</div>`}
      ${note && html`<p class="pnote">${note}</p>`}
      <p>Turn the iPad's silent switch off for sound. Settings → Accessibility → Guided Access keeps your toddler inside the app. Guided Access also disables the bottom-edge swipe, which is the main cause of accidental exits.</p>
      <p class="credits">Each game remembers how far your child got and moves up after two smooth runs in a row. Sounds and music: CC0 recordings (list in the project's assets/sfx/README.md); the duck, the owl and the munch are from GCompris, © Bruno Coudoin (GPL-3.0).${B.date ? ` Build ${B.ver} (${B.date}).` : ''}</p>
      <button class="prow done" onClick=${() => setOpen(false)}><span>Done</span></button>
    </div></div>`}
  </div>`;
}

/* ================= illustrated scenes ================= */
const tree = (x, y, k = 1, dark = '#3cb55e') => html`<g transform=${`translate(${x} ${y}) scale(${k})`}><rect x="-12" y="-10" width="24" height="90" rx="8" fill="#9a6a3a"/><circle cx="0" cy="-40" r="62" fill=${dark}/><circle cx="-40" cy="-6" r="44" fill=${dark}/><circle cx="42" cy="-8" r="46" fill=${dark}/><circle cx="-18" cy="-62" r="22" fill="#fff" opacity=".18"/></g>`;
const pine = (x, y, k = 1) => html`<g transform=${`translate(${x} ${y}) scale(${k})`}><rect x="-9" y="40" width="18" height="40" fill="#8a5a2b"/><path d="M0 -110 L70 0 H30 L80 60 H-80 L-30 0 H-70Z" fill="#2fa86a"/><path d="M0 -110 L18 -82 L6 -84 L28 -50 L-2 -58Z" fill="#fff" opacity=".85"/></g>`;
const cloud = (x, y, k = 1) => html`<g transform=${`translate(${x} ${y}) scale(${k})`} fill="#fff"><ellipse cx="0" cy="0" rx="90" ry="38"/><circle cx="-40" cy="-20" r="36"/><circle cx="20" cy="-34" r="46"/><circle cx="62" cy="-8" r="30"/></g>`;
const flowers = (pts) => pts.map(([x, y, c]) => html`<g><circle cx=${x} cy=${y} r="9" fill=${c}/><circle cx=${x} cy=${y} r="4" fill="#ffd23d"/></g>`);
const SCENES = {
  meadow: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="skyM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd6ff"/><stop offset="1" stop-color="#e2f7ff"/></linearGradient></defs>
    <rect width="1600" height="1000" fill="url(#skyM)"/><circle cx="1430" cy="130" r="64" fill="#fff4a8"/><circle cx="1430" cy="130" r="96" fill="#fff4a8" opacity=".35"/>
    ${cloud(250, 150, 1)}${cloud(900, 110, 0.8)}${cloud(1200, 270, 0.6)}
    <path d="M0 620 Q320 500 640 590 T1240 560 T1600 590 V1000 H0Z" fill="#b5e58c"/>
    ${tree(150, 560, 0.9, '#4cc46e')}${tree(1460, 540, 1.05, '#4cc46e')}
    <path d="M0 740 Q420 640 820 710 T1600 690 V1000 H0Z" fill="#86d65f"/>
    <path d="M0 880 Q520 810 1020 850 T1600 840 V1000 H0Z" fill="#6cc24f"/>
    ${flowers([[120, 900, '#ff78c4'], [260, 940, '#fff'], [1380, 920, '#ff9a1f'], [1500, 960, '#fff'], [700, 960, '#9d6bff']])}
  </svg>`,
  farm: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="skyF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcff"/><stop offset="1" stop-color="#e8f9ff"/></linearGradient></defs>
    <rect width="1600" height="1000" fill="url(#skyF)"/>${cloud(320, 140, 0.9)}${cloud(1120, 120, 0.7)}
    <path d="M0 640 Q400 560 800 620 T1600 600 V1000 H0Z" fill="#a8e07f"/>
    <g transform="translate(1260 380)"><path d="M0 120 L150 20 L300 120 V320 H0Z" fill="#e8453c"/><path d="M-20 130 L150 0 L320 130" stroke="#fff" stroke-width="18" fill="none" stroke-linejoin="round"/><rect x="100" y="190" width="100" height="130" fill="#fff"/><path d="M100 190 L200 320 M200 190 L100 320" stroke="#e8453c" stroke-width="12"/></g>
    <g stroke="#fff" stroke-width="14" stroke-linecap="round">${[60, 220, 380, 540].map((x) => html`<line x1=${x} y1="660" x2=${x} y2="760"/>`)}<line x1="40" y1="690" x2="560" y2="690"/><line x1="40" y1="730" x2="560" y2="730"/></g>
    <path d="M0 780 Q420 700 820 760 T1600 740 V1000 H0Z" fill="#7ccf55"/><path d="M0 900 Q520 840 1020 880 T1600 870 V1000 H0Z" fill="#5cb847"/>
  </svg>`,
  snow: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="skyS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd0c8"/><stop offset="1" stop-color="#c9f3ec"/></linearGradient></defs>
    <rect width="1600" height="1000" fill="url(#skyS)"/>
    <path d="M-40 640 L300 300 L520 520 L760 260 L1120 600 L1320 380 L1680 660 V1000 H-40Z" fill="#e8f3fb"/>
    <path d="M300 300 L360 360 L330 380 L300 350 L265 375 L240 360Z M760 260 L830 330 L790 350 L760 320 L720 345 L700 320Z M1320 380 L1380 440 L1345 455 L1320 430 L1290 450 L1270 435Z" fill="#fff"/>
    ${pine(160, 610, 0.9)}${pine(1440, 600, 1.1)}${pine(1300, 660, 0.7)}
    <path d="M0 760 Q420 680 820 740 T1600 720 V1000 H0Z" fill="#fff"/><path d="M0 760 Q420 680 820 740 T1600 720" stroke="#d6e8f6" stroke-width="10" fill="none"/>
  </svg>`,
  beach: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="skyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8be0ff"/><stop offset="1" stop-color="#ecfbff"/></linearGradient></defs>
    <rect width="1600" height="1000" fill="url(#skyB)"/><circle cx="1400" cy="150" r="70" fill="#ffe66b"/>${cloud(380, 150, 0.8)}
    <rect y="560" width="1600" height="200" fill="#3fb6f0"/><g stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".6"><path d="M120 620 q30 -16 60 0 t60 0"/><path d="M900 660 q30 -16 60 0 t60 0"/><path d="M1300 600 q30 -16 60 0 t60 0"/></g>
    <path d="M0 740 Q420 690 820 730 T1600 710 V1000 H0Z" fill="#ffe3a0"/>
    <g transform="translate(140 760)"><path d="M0 0 Q30 -200 10 -330" stroke="#a8743f" stroke-width="30" fill="none" stroke-linecap="round"/><g fill="#3cbf6a"><path d="M10 -330 Q-120 -380 -200 -300 Q-90 -330 10 -320Z"/><path d="M10 -330 Q140 -390 230 -300 Q110 -330 10 -320Z"/><path d="M10 -330 Q-40 -460 -150 -470 Q-40 -400 10 -320Z"/><path d="M10 -330 Q90 -460 200 -450 Q80 -400 10 -320Z"/></g></g>
    <g transform="translate(1420 900)"><path d="M-60 0 Q0 -110 60 0Z" fill="#ff78c4"/><path d="M0 0 V-100" stroke="#fff" stroke-width="6"/></g>
  </svg>`,
  sky: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="skyP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc2ff"/><stop offset="1" stop-color="#ffe0f0"/></linearGradient></defs>
    <rect width="1600" height="1000" fill="url(#skyP)"/>
    <g fill="none" stroke-width="40" opacity=".55"><path d="M200 1000 A600 600 0 0 1 1400 1000" stroke="#ff9cbf"/><path d="M240 1000 A560 560 0 0 1 1360 1000" stroke="#ffd98a"/><path d="M280 1000 A520 520 0 0 1 1320 1000" stroke="#9fe3b0"/><path d="M320 1000 A480 480 0 0 1 1280 1000" stroke="#9fd3ff"/></g>
    ${cloud(240, 220, 1.2)}${cloud(1300, 180, 1)}${cloud(160, 880, 1.6)}${cloud(1440, 900, 1.5)}${cloud(800, 960, 1.4)}
  </svg>`,
  room: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><pattern id="dots" width="80" height="80" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="6" fill="#ffd1b8"/><circle cx="60" cy="60" r="6" fill="#ffe0a6"/></pattern></defs>
    <rect width="1600" height="1000" fill="#fff0e2"/><rect width="1600" height="740" fill="url(#dots)"/>
    <g transform="translate(1180 120)"><rect width="300" height="260" rx="18" fill="#fff"/><rect x="18" y="18" width="264" height="224" rx="10" fill="#9fdcff"/>${cloud(110, 120, 0.6)}<rect x="142" y="18" width="16" height="224" fill="#fff"/><rect x="18" y="122" width="264" height="16" fill="#fff"/></g>
    <rect y="740" width="1600" height="260" fill="#e2aa6c"/><g stroke="#c98f52" stroke-width="6">${[0, 1, 2, 3].map((i) => html`<line x1="0" y1=${790 + i * 60} x2="1600" y2=${790 + i * 60}/>`)}</g>
    <rect y="728" width="1600" height="20" fill="#d39556"/><ellipse cx="800" cy="900" rx="560" ry="80" fill="#ffb3cf" opacity=".85"/>
  </svg>`,
  bathroom: () => html`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><pattern id="tiles" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="#dff3ff"/><path d="M100 0 V100 H0" stroke="#c4e5f7" stroke-width="6" fill="none"/></pattern></defs>
    <rect width="1600" height="1000" fill="url(#tiles)"/><rect y="760" width="1600" height="240" fill="#b6e0f5"/><rect y="748" width="1600" height="18" fill="#9fd0ea"/>
    ${[[220, 180, 40], [1380, 220, 56], [1250, 120, 26], [360, 300, 22]].map(([x, y, r]) => html`<circle cx=${x} cy=${y} r=${r} fill="#fff" opacity=".7" stroke="#bfe6ff" stroke-width="4"/>`)}
    <g transform="translate(1340 520)"><rect width="140" height="160" rx="20" fill="#fff"/><rect x="20" y="20" width="100" height="70" rx="10" fill="#ffd1e6"/></g>
  </svg>`,
};
const artScene = (kind, opts) => {
  const A = artSet();
  if (A && typeof A.scene === 'function' && (!A.scenes || A.scenes.includes(kind))) { try { return A.scene(kind, opts || {}); } catch (e) { artWarn('scene', kind, e); } }
  return null;
};
/* backdrop of a game: 'bedroom' (an art-set scene; see ART.scenes), { kind: 'meadow', night: true } (with options),
   () => vnode (your own), or 'old:<kind>' (the app's previous backdrops, kept for the games that stay unchanged) */
function SceneBg({ kind }) {
  const opts = kind && typeof kind === 'object' ? kind : null, name = opts ? opts.kind : kind;
  const old = typeof name === 'string' && name.startsWith('old:') ? name.slice(4) : null;
  const flakes = useMemo(() => (old === 'snow' ? Array.from({ length: 22 }, () => ({ x: rand(0, 100), d: rand(6, 14), del: rand(-14, 0), s: rand(0.6, 1.4) })) : []), [old]);
  const pic = typeof name === 'function' ? name() : old ? (SCENES[old] ? SCENES[old]() : null) : artScene(name, opts) || (SCENES[name] ? SCENES[name]() : null);
  return html`<div class="scenebg" aria-hidden="true">${pic}${flakes.map((f) => html`<i class="flake" style=${`left:${f.x}%;animation-duration:${f.d}s;animation-delay:${f.del}s;transform:scale(${f.s})`}></i>`)}</div>`;
}
const SCENE_OF = { animals: 'farm', find: 'farm', vehicles: 'meadow', count: 'meadow', puzzle: 'meadow', sort: 'meadow', train: 'meadow', house: 'meadow', feedn: 'meadow', eats: 'meadow',
  shadow: 'beach', feed: 'beach', music: 'room', face: 'room', paint: 'room', sorter: 'room', dress: 'room', cake: 'room', bears: 'room', tidy: 'room', bath: 'bathroom', shapehunt: 'snow' };

/* backdrops of the games that were re-skinned to the art set (see planning/r1-restyle-notes.md) */
const ART_SCENE_OF = { peek: 'meadow', animals: 'farm', bears: 'kidsroom', bath: 'bathroom', flower: 'garden', cake: 'playroom', face: 'nursery', sort: 'picnic', daynight: 'meadow' };

/* ================= games list ================= */
const mini = {
  bars: html`<svg viewBox="0 0 100 100">${BAR_COLORS.slice(0, 5).map((c, i) => html`<rect x=${4 + i * 19.5} y=${8 + i * 8} width="15" height=${84 - i * 16} rx="6" fill=${c} stroke="#fff" stroke-width="2.5"/>`)}</svg>`,
  paint: html`<svg viewBox="0 0 100 100"><path d="M10 70 C25 30 45 30 50 55 C55 80 78 78 90 30" stroke="#ff4d5a" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M12 86 C30 60 50 64 60 76 C70 88 82 84 90 64" stroke="#ffd23d" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="76" cy="16" r="9" fill="#3a9dff"/></svg>`,
  sorter: html`<svg viewBox="0 0 100 100"><rect x="8" y="30" width="84" height="62" rx="10" fill="#ff4d5a" stroke="#fff" stroke-width="4"/><rect x="4" y="22" width="92" height="20" rx="8" fill="#ffd23d" stroke="#fff" stroke-width="4"/><circle cx="26" cy="32" r="7" fill="#3b2a1a"/><rect x="43" y="25" width="14" height="14" rx="3" fill="#3b2a1a"/><path d="M74 25 L82 39 H66Z" fill="#3b2a1a"/><circle cx="50" cy="12" r="10" fill="#3a9dff" stroke="#fff" stroke-width="3"/></svg>`,
  dress: html`<svg viewBox="0 -40 200 200"><${CritterHead} kind="bear"/><g transform="translate(0 -4)">${itemArt('crown')}</g></svg>`,
  puzzle: html`<svg viewBox="0 0 100 100"><path d="M10 10 H44 Q40 2 50 2 Q60 2 56 10 H90 V44 Q98 40 98 50 Q98 60 90 56 V90 H10Z" fill="#3fca74" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><circle cx="38" cy="46" r="5" fill="#2b2140"/><circle cx="62" cy="46" r="5" fill="#2b2140"/><path d="M40 62 Q50 72 60 62" stroke="#2b2140" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
};
const COMP = {
  balloons: { bg: 'linear-gradient(#7fcfff,#d9f2ff)', tile: '#3a9dff', icon: html`<svg viewBox="0 0 60 96"><${Balloon} c="#ff4d5a"/></svg>`, comp: () => html`<${Floaters} kind="balloon"/>` },
  animals: { bg: 'linear-gradient(#b6e86b,#7ccf55)', tile: '#3fca74', icon: art('cow'), comp: Animals },
  count: { bg: 'linear-gradient(#ffb36b,#ff8a8a)', tile: '#ff9a1f', icon: Icon.star, comp: Counting },
  feed: { bg: 'linear-gradient(#a8f0e0,#58c9c0)', tile: '#2ec4c4', icon: html`<${Blob} color="#3fca74" ears="horns" mood="open"/>`, comp: Feed },
  music: { bg: 'linear-gradient(#ffd6ec,#c9b6ff)', tile: '#ff4d5a', icon: mini.bars, comp: Music },
  peek: { bg: 'linear-gradient(#9fdcff 0,#d6f1ff 62%,#7ccf55 62%,#5cb847 100%)', tile: '#5cb847', icon: wig('#ff78c4', { ears: 'bunny', mood: 'open' }), comp: Peekaboo },
  bubbles: { bg: 'linear-gradient(#4fb8ff,#1f6fd1)', tile: '#1f8ae0', icon: '🍓', comp: () => html`<${Floaters} kind="bubble"/>` },
  find: { bg: 'linear-gradient(#ffe39a,#ffb36b)', tile: '#ffb21f', icon: '🐶', comp: () => html`<${Choose} make=${makeFind} mascot="#ff9a1f" ears="round"/>` },
  face: { bg: 'linear-gradient(#ffe0ec,#ffb3cf)', tile: '#ff6fa0', icon: art('kidFace'), comp: Face },
  paint: { bg: 'linear-gradient(#e6f7ff,#c9e9ff)', tile: '#ff7a3d', icon: mini.paint, comp: Paint },
  sorter: { bg: 'linear-gradient(#d8f3ff,#9fdcff)', tile: '#e8453c', icon: mini.sorter, comp: Story(makeSorter, SorterScene, 'sorterg') },
  dress: { bg: 'linear-gradient(#fff0d6,#ffd1e8)', tile: '#c98b55', icon: mini.dress, comp: Dress },
  puzzle: { bg: 'linear-gradient(#e3fbe0,#a9e6a0)', tile: '#2fb36a', icon: mini.puzzle, comp: Story(makePuzzle, PuzzleScene, 'puzzleg', { levels: 2 }) },
  sort: { bg: 'linear-gradient(#fff5d1,#ffe19a)', tile: '#ffb21f', icon: art('basket', { c: '#ffd23d' }), comp: Story(makeSort, SortScene, 'sortg', { layout: 'containers' }) },
  bath: { bg: 'linear-gradient(#e2f6ff,#a9dcff)', tile: '#55b8f0', icon: art('bathtub', { foam: true }), comp: Bath },
  vehicles: { bg: 'linear-gradient(#cfefff,#9fd7a0)', tile: '#ff7a3d', icon: '🚂', comp: Vehicles },
  shadow: { bg: 'linear-gradient(#fff7e0,#ffd7a8)', tile: '#5a4d7a', icon: html`<span class="shadowtile">🐰</span>`, comp: () => html`<${Choose} make=${makeShadow} mascot="#9d6bff" ears="bunny"/>` },
  flower: { bg: 'linear-gradient(#bfe9ff 0,#e3f6ff 70%,#8fd66b 70%,#6cc24f 100%)', tile: '#ff78c4', icon: art('flower'), comp: Flower },
  cake: { bg: 'linear-gradient(#fff0f7,#ffd0e6)', tile: '#9d6bff', icon: art('cake'), comp: Cake },
  daynight: { bg: '#8fd6ff', tile: '#2b4c9e', icon: houseArt(), comp: DayNight },
  bears: { bg: 'linear-gradient(#fff4dc,#ffd9a8)', tile: '#c98b55', icon: critter('bear'), comp: Story(makeBears, BearsScene, 'bearsg') },
  train: { bg: 'linear-gradient(#bfe9ff,#e8f7ff 62%,#9fdc82 62%)', tile: '#3a9dff', icon: html`<svg viewBox="0 0 160 100"><rect x="4" y="30" width="44" height="40" rx="8" fill="#ff4d5a" stroke="#fff" stroke-width="4"/><rect x="54" y="30" width="44" height="40" rx="8" fill="#ffd23d" stroke="#fff" stroke-width="4"/><rect x="104" y="14" width="50" height="56" rx="8" fill="#3fca74" stroke="#fff" stroke-width="4"/><circle cx="26" cy="78" r="9" fill="#2b2140"/><circle cx="76" cy="78" r="9" fill="#2b2140"/><circle cx="128" cy="78" r="9" fill="#2b2140"/></svg>`, comp: Story(makeTrain, TrainScene, 'traing') },
  house: { bg: 'linear-gradient(#cdeeff,#eef9ff 70%,#8fd66b 70%)', tile: '#ff4d5a', icon: html`<svg viewBox="0 0 100 100"><path d="M8 46 L50 8 L92 46Z" fill="#ff4d5a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><rect x="20" y="44" width="60" height="48" rx="4" fill="#ffd23d" stroke="#fff" stroke-width="4"/><circle cx="38" cy="62" r="9" fill="#3a9dff"/><path d="M64 76 c-6-5-8-8-5-11 2-2 4-1 5 1 1-2 3-3 5-1 3 3 1 6-5 11z" fill="#ff78c4"/></svg>`, comp: Story(makeHouse, HouseScene, 'houseg') },
  feedn: { bg: 'linear-gradient(#e6ffe9,#b8f0c4)', tile: '#ff9a1f', icon: html`<div class="stackico"><svg viewBox="0 -40 200 200"><${CritterHead} kind="bunny"/></svg><span>🥕</span></div>`, comp: Story(makeFeedN, FeedNScene, 'feedng') },
  eats: { bg: 'linear-gradient(#fff6d8,#ffe08a)', tile: '#8a5a2b', icon: html`<div class="stackico"><span class="big">🐵</span><span>🍌</span></div>`, comp: Story(makeEats, EatsScene, 'eatsg') },
  shapehunt: { bg: '#5fd0c8', tile: '#2ec4c4', icon: html`<svg viewBox="0 0 120 100"><g transform="translate(0 10) scale(.6)">${THINGS.circle[0][1]}</g><g transform="translate(40 0) scale(.6)">${THINGS.triangle[0][1]}</g><g transform="translate(66 34) scale(.56)">${THINGS.square[1][1]}</g></svg>`, comp: Story(makeHunt, HuntScene, 'huntg') },
  tidy: { bg: 'linear-gradient(#f3ecff,#dccbff)', tile: '#9d6bff', icon: html`<svg viewBox="0 0 160 130">${ToyBox()}</svg>`, comp: Story(makeTidy, TidyScene, 'tidyg') },
};
/* ================= game registry =================
   WW.registerGame({ id, name, comp, icon, mini, scene, land, order, bg, hidden, replaces })
     id        unique id; also the key of the saved level. Registering an id again replaces that game.
     name      grown-up name: aria-label of the island and the stage (never shown as text to the child)
     comp      the game component; it gets { onEnd }. A drag game returns <${DropGame} .../>
     mini      (game) -> vnode: island picture, a miniature of the game's own scene (preferred)
     icon      vnode: fallback island picture
     scene     backdrop: an art-set scene ('bedroom'; list in ART.scenes), { kind, night }, () => vnode, or 'old:<kind>'
     bg        CSS background when there is no scene
     land      island colour: grass | sand | snow | candy | mint (a neighbour's colour is swapped automatically)
     order     map position from educator.md section 5: its number (9) or its name ('Big and Little')
     tier      0 (default) for new games, 1 for the built-in games: the map shows tier 0 first, so during Release 1
               the new games lead and the old ones follow (release1-plan.md "Map during Release 1")
     hidden    true keeps it off the map; open it with index.html#play=<id>
     replaces  ids of older games it supersedes (they leave the map; their code can stay)
   Registration happens before the first render: app.js registers the built-in games at the end of this file,
   then every src/games/*.js runs (sorted by name), then src/boot.js renders. */
const EDU_ORDER = ['Pop!', 'Peekaboo', 'Farm Hello', 'What Do I Want?', 'Shape Box', 'Color Train', 'Music Bars', 'Yummy!', 'Big and Little', 'Sticker Garden',
  'Bath Time', 'Shape Shelf', 'Shadow Match', 'Door Keys', 'Finger Paint', 'Snack Time', 'Tidy Up', 'Picture Puzzle', 'Build It', 'Dress Up', 'Paint It',
  'Bear Family', 'Rainbow Laundry', 'Egg Nests', 'Sock Pairs', 'Grow a Flower', 'Picnic for Two', 'Find It', 'Funny Face', 'Find My Twin', 'Birthday Cake',
  'Pack the Bag', 'Bedtime', 'Home Path', 'Fix the Bridge'];
const orderOf = (o) => (typeof o === 'number' && isFinite(o) ? o : EDU_ORDER.indexOf(o) >= 0 ? EDU_ORDER.indexOf(o) + 1 : 99);
const REGISTRY = [];
let GAMES = [], MAP_ORDER = []; // the map: registered, not hidden, not replaced; sorted by tier, then order (ties keep registration order)
function registerGame(def) {
  if (!def || typeof def.id !== 'string' || !def.id || typeof def.comp !== 'function') { console.error('[registerGame] needs at least { id, comp }', def); return null; }
  if (def.order != null && orderOf(def.order) === 99) console.warn('[registerGame] unknown order for', def.id, def.order);
  const g = { name: def.id, bg: '#bfe9ff', land: 'grass', tier: 0, ...def, order: orderOf(def.order) };
  const i = REGISTRY.findIndex((x) => x.id === g.id);
  if (i >= 0) REGISTRY.splice(i, 1, g); else REGISTRY.push(g);
  const gone = new Set(REGISTRY.filter((x) => !x.hidden).flatMap((x) => x.replaces || [])); // a hidden game replaces nothing yet
  GAMES = REGISTRY.filter((x) => !x.hidden && !gone.has(x.id)).sort((a, b) => a.tier - b.tier || a.order - b.order);
  MAP_ORDER = GAMES.map((x) => x.id);
  return g;
}
const findGame = (id) => REGISTRY.find((x) => x.id === id);
/* ---- island pictures (addendum A2): mini(game) returns a miniature of the game's own scene, drawn with the
   game's own components, so the island changes with the game's art. Mini([[left%, bottom%, height%, vnode]])
   stands each part on the island's ground line. Games without mini() show their icon. */
const Mini = (parts) => html`<div class="mini">${parts.map(([l, b, hgt, v]) => html`<div class="mp" style=${`left:${l}%;bottom:${b}%;height:${hgt}%`}>${v}</div>`)}</div>`;
const withArt = (name, fallback) => () => (hasArt(name) ? Mini([[18, 0, 100, art(name)]]) : null) || fallback;
const MINI = {
  balloons: () => Mini([[8, 16, 92, html`<svg viewBox="0 0 60 96"><${Balloon} c="#ff4d5a"/></svg>`], [44, 4, 70, html`<svg viewBox="0 0 60 96"><${Balloon} c="#3a9dff"/></svg>`]]),
  peek: () => Mini([[22, 26, 66, wig('#ff78c4', { ears: 'bunny', mood: 'open' })], [4, 0, 64, art('bush')]]),
  flower: () => Mini([[28, 0, 100, art('flower')], [0, 0, 50, art('pot', { c: '#e2865a' })]]),
  cake: () => Mini([[4, 0, 88, art('cake')], [64, 0, 40, wig('#ff9a1f', { ears: 'bunny' })]]),
  face: () => Mini([[6, 0, 96, art('kidFace')]]),
  bath: () => Mini([[24, 30, 62, art('dog')], [0, 0, 64, art('bathtub', { foam: true })]]),
  bears: () => Mini([[0, 0, 100, critter('bear')], [44, 0, 62, critter('bear')], [70, 0, 30, art('bowl')]]),
  train: () => Mini([[0, 2, 56, html`<svg viewBox="0 0 120 96"><rect x="6" y="34" width="108" height="44" rx="12" fill="#ffd23d"/><rect x="6" y="66" width="108" height="12" rx="6" fill="#000" opacity=".12"/><circle cx="34" cy="80" r="11" fill="#2b2140"/><circle cx="86" cy="80" r="11" fill="#2b2140"/></svg>`],
    [10, 34, 46, html`<${Blob} color="#3fca74" ears="bunny"/>`], [46, 0, 70, ENGINE]]),
  shapehunt: () => Mini([[0, 0, 62, html`<svg viewBox="0 0 100 100">${THINGS.circle[0][1]}</svg>`], [30, 6, 96, html`<svg viewBox="0 0 100 100">${THINGS.triangle[0][1]}</svg>`], [62, 0, 58, html`<svg viewBox="0 0 100 100">${THINGS.square[1][1]}</svg>`]]),
  tidy: () => Mini([[0, 0, 84, html`<svg viewBox="0 0 160 130">${ToyBox()}</svg>`], [54, 0, 62, html`<${Basket} c="#3fca74" n=${0}/>`]]),
  dress: () => Mini([[22, 0, 100, html`<${Critter} kind="bear" worn=${{ head: 'crown', neck: 'scarf' }} shirtC="#3a9dff"/>`]]),
  feedn: () => Mini([[4, 0, 100, html`<${Critter} kind="bunny"/>`], [52, 0, 30, html`<svg viewBox="0 0 120 50"><ellipse cx="60" cy="30" rx="56" ry="18" fill="#e9e3f5"/><ellipse cx="60" cy="26" rx="44" ry="12" fill="#fff"/></svg>`]]),
  daynight: () => Mini([[2, 52, 44, art('sun')], [54, 52, 44, art('moon')], [14, 0, 60, houseArt()]]),
  sort: () => Mini([[36, 0, 70, art('basket', { c: '#ffd23d' })], [0, 6, 40, art('shapePiece', { type: 'circle', c: '#ff4d5a' })], [4, 50, 34, art('shapePiece', { type: 'square', c: '#3a9dff' })]]),
  animals: () => (hasArt('cow') && hasArt('pig') ? Mini([[0, 22, 74, art('cow')], [40, 0, 60, art('pig')]]) : null), find: withArt('dog', null), vehicles: withArt('bus', null), bubbles: withArt('strawberry', null),
};

/* ================= app shell ================= */
const STANDALONE = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const CAN_FULL = !STANDALONE && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const LANDS = {
  grass: ['#8fd66b', '#6cc24f', '#b07a45'], sand: ['#ffe39a', '#f4c862', '#d6964a'],
  snow: ['#ffffff', '#dcefff', '#9cc3df'], candy: ['#ffd1e6', '#ffa8cf', '#d77fa9'], mint: ['#bff3df', '#86e0be', '#3fa88a'],
};
const LAND_OF = { bears: 'sand', train: 'grass', house: 'mint', feedn: 'grass', eats: 'sand', tidy: 'candy', balloons: 'snow', bubbles: 'sand', shapehunt: 'snow', daynight: 'mint', peek: 'grass', animals: 'grass', vehicles: 'sand', cake: 'candy', paint: 'snow', music: 'candy', face: 'candy', flower: 'grass', bath: 'mint', dress: 'candy', sorter: 'sand', puzzle: 'grass', sort: 'sand', feed: 'mint', count: 'sand', find: 'grass', shadow: 'sand' };
function IslandArt({ land }) {
  const [top, edge, side] = LANDS[land] || LANDS.grass;
  const blob = 'M22 46 C12 30 42 14 82 17 C102 6 152 8 170 17 C212 14 234 30 222 47 C234 62 202 74 162 72 C132 80 92 80 72 73 C32 75 10 62 22 46Z';
  return html`<svg class="isl" viewBox="0 0 244 112" aria-hidden="true">
    <ellipse cx="122" cy="96" rx="112" ry="13" fill="#0b5ea8" opacity=".22"/>
    <path d=${blob} transform="translate(0 16)" fill=${side}/>
    <path d=${blob} transform="translate(0 9)" fill=${edge}/>
    <path d=${blob} fill=${top}/>
    <path d="M40 34 C70 22 120 20 160 24" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".45"/>
    ${land === 'grass' && html`<g fill="#fff"><circle cx="60" cy="52" r="3.4"/><circle cx="186" cy="44" r="3"/><circle cx="150" cy="60" r="3"/></g>`}
    ${land === 'grass' && html`<g fill="#ffd23d"><circle cx="60" cy="52" r="1.4"/><circle cx="186" cy="44" r="1.2"/><circle cx="150" cy="60" r="1.2"/></g>`}
    ${land === 'sand' && html`<g fill="#e8b45a"><circle cx="70" cy="50" r="2.6"/><circle cx="170" cy="56" r="2.2"/><circle cx="120" cy="62" r="2"/></g>`}
  </svg>`;
}

/* ---- home map (ux.md 2.1 + addendum A2): rows of islands on the sea, staggered like bricks ----
   Island i sits in row i % rows, column floor(i / rows), so MAP_ORDER reads left to right, top to bottom.
   Every second row is shifted right by half a column pitch, which always leaves a cropped island at an edge. */
function mapGeom(W, H) {
  const vm = Math.min(W, H) / 100;
  let rows = 3, base = 36 * vm, pitch = 48 * vm;              // tablet landscape
  if (H < 500 && W > H) { rows = 2; base = 46 * vm; pitch = 62 * vm; } // phone landscape
  else if (W < 500) { rows = 4; base = 52 * vm; pitch = 68 * vm; }     // phone portrait
  else if (H > W) rows = 4;                                    // tablet portrait
  const sky = Math.round(H * 0.11), rowh = (H - sky - 2 * vm) / rows, land = (base * 112) / 244;
  return { rows, base, pitch, sky, rowh, land, pic: Math.max(40, Math.min(rowh - land * 0.45, base * 0.86)) };
}
function landColors(games, rows) { // keep each game's land colour unless a neighbour already has it
  const names = Object.keys(LANDS), out = [], pos = (i) => ({ r: i % rows, x: Math.floor(i / rows) + ((i % rows) % 2) * 0.5 });
  games.forEach((g, i) => {
    const p = pos(i), near = new Set();
    for (let j = 0; j < i; j++) { const q = pos(j); if (Math.abs(q.r - p.r) <= 1 && Math.abs(q.x - p.x) <= (q.r === p.r ? 1 : 0.5)) near.add(out[j]); }
    const want = LANDS[g.land] ? g.land : 'grass';
    out.push(near.has(want) ? names.find((n) => !near.has(n)) || want : want);
  });
  return out;
}
const islandPicture = (g) => { // the game's mini() scene if it has one, else its icon
  if (g.mini) { try { const v = g.mini(g); if (v) return v; } catch (e) { console.warn('[mini]', g.id, e); } }
  return g.icon;
};
/* Rest cue (educator.md 4, qa-r2 H1): after REST_AFTER finished runs in one sitting the map turns to dusk, the moon comes out,
   the music stops and no island is highlighted. Nothing is locked: the parent decides. It clears after REST_GAP without play.
   Grown-up gear: on or off (saved as ww-rest). */
const REST_AFTER = 4, REST_GAP = 20 * 60e3;
const Rest = (() => {
  let on = true; try { on = localStorage.getItem('ww-rest') !== '0'; } catch (e) {}
  const read = () => { try { const v = JSON.parse(sessionStorage.getItem('ww-runs') || 'null'); return v && Date.now() - v.at < REST_GAP ? v.n : 0; } catch (e) { return 0; } };
  return { get on() { return on; }, set(v) { on = !!v; try { localStorage.setItem('ww-rest', on ? '1' : '0'); } catch (e) {} },
    runs: read, add() { try { sessionStorage.setItem('ww-runs', JSON.stringify({ n: read() + 1, at: Date.now() })); } catch (e) {} }, due: () => on && read() >= REST_AFTER };
})();
const SS = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
function Home({ open, away, back, gear, rest }) {
  const el = useRef(null), rowsEl = useRef(null), later = useTimers(), idleT = useRef(null), swipes = useRef(0);
  const [geo, setGeo] = useState(() => mapGeom(innerWidth, innerHeight));
  const [fx, setFx] = useState(null);     // { played, next, k }: landing hop + next-island highlight
  const [hand, setHand] = useState(null); // swipe demo after 8 s idle
  useEffect(() => {
    const fit = () => {
      const m = el.current, ratio = m && m.scrollWidth > m.clientWidth ? m.scrollLeft / (m.scrollWidth - m.clientWidth) : 0;
      setGeo(mapGeom(m ? m.clientWidth : innerWidth, m ? m.clientHeight : innerHeight));
      requestAnimationFrame(() => { if (m) m.scrollLeft = ratio * (m.scrollWidth - m.clientWidth); });
    };
    fit(); addEventListener('resize', fit);
    const m = el.current; if (m) m.scrollLeft = +(SS.get('ww-map-x') || 0);
    if (!SS.get('ww-nudged') && m && m.scrollLeft < 4 && rowsEl.current && rowsEl.current.animate && !REDUCED) { // one scroll hint per session
      SS.set('ww-nudged', '1');
      later(() => rowsEl.current && rowsEl.current.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-120px)', offset: 0.5 }, { transform: 'translateX(0)' }], { duration: 1000, easing: 'ease-in-out' }), 1200);
    }
    // islands animate only while on screen
    let io = null;
    if ('IntersectionObserver' in window && m) {
      io = new IntersectionObserver((es) => es.forEach((x) => x.target.classList.toggle('off', !x.isIntersecting)), { root: m });
      m.querySelectorAll('.island').forEach((x) => io.observe(x));
    }
    return () => { removeEventListener('resize', fit); if (io) io.disconnect(); };
  }, []);
  // idle swipe hint: after 8 s without a touch, a hand swipes right to left once; every 12 s; at most 3 times
  const armSwipe = (ms = 8000) => {
    clearTimeout(idleT.current);
    if (swipes.current >= 3 || rest) return;   // resting: the map stops inviting
    idleT.current = setTimeout(() => {
      if (away || !el.current) return;
      const W = el.current.clientWidth, H = el.current.clientHeight;
      if (el.current.scrollLeft >= el.current.scrollWidth - W - 4) return;
      swipes.current++;
      setHand({ k: uid(), fx: W * 0.72, fy: H * 0.78, tx: W * 0.3, ty: H * 0.78, passes: 1 });
      armSwipe(12000);
    }, ms);
  };
  useEffect(() => { if (!away) armSwipe(); else { clearTimeout(idleT.current); setHand(null); } return () => clearTimeout(idleT.current); }, [away]);
  // coming back from a game: centre the next island (or the played one), hop the played one, highlight the next
  useLayoutEffect(() => {
    if (!back || !el.current) return;
    const m = el.current, focus = m.querySelector(`.island[data-id="${back.next || back.played}"]`);
    if (focus) {
      const r = focus.getBoundingClientRect(), mr = m.getBoundingClientRect();
      const visible = r.left >= mr.left && r.right <= mr.right;
      if (back.next || !visible) m.scrollLeft += r.left + r.width / 2 - (mr.left + mr.width / 2);
    }
    setFx(back);
    later(() => setFx((f) => (f === back ? null : f)), 5200);
  }, [back && back.k]);
  const tap = (g, e) => {
    const isle = e.currentTarget; if (isle.animate) isle.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' });
    sfx.wiggle(); const c = center(isle.querySelector('.islico') || isle);
    later(() => open(g, c), 200);
  };
  const lands = useMemo(() => landColors(GAMES, geo.rows), [geo.rows]);
  const rows = Array.from({ length: geo.rows }, (_, r) => GAMES.map((g, i) => [g, i]).filter(([, i]) => i % geo.rows === r));
  const vars = `--rows:${geo.rows};--base:${geo.base}px;--pitch:${geo.pitch}px;--sky:${geo.sky}px;--rowh:${geo.rowh}px;--land:${geo.land}px;--pic:${geo.pic}px`;
  return html`<div class=${'screen home sea' + (away ? ' away' : '') + (rest ? ' rest' : '')} style=${vars} onPointerDownCapture=${() => { setHand(null); armSwipe(); }}>
    ${rest && html`<div class="restsky" aria-hidden="true"><div class="restmoon">${art('moon')}</div>${[[18, 30, 5], [34, 62, 4], [68, 24, 4.5], [84, 58, 5]].map(([x, y, w]) => html`<div class="reststar" style=${`left:${x}%;top:${y}%;width:${w}vmin`}>${art('star')}</div>`)}</div>`}
    <div class="map" ref=${el} onScroll=${(e) => SS.set('ww-map-x', Math.round(e.currentTarget.scrollLeft))}>
      <div class="maprows" ref=${rowsEl}>
        ${rows.map((row, r) => html`<div class=${'maprow' + (r % 2 ? ' shift' : '')}>
          ${row.map(([g, i]) => html`<button class=${'island' + (fx && fx.played === g.id ? ' landed' : '') + (fx && fx.next === g.id ? ' nextup' : '')} key=${g.id} data-id=${g.id} aria-label=${g.name}
              style=${`--bob:${(i % 5) * -0.7}s`} onClick=${(e) => tap(g, e)}>
            <div class="islico">${islandPicture(g)}</div><${IslandArt} land=${lands[i]}/>
            ${fx && fx.played === g.id && html`<div class="sparks" key=${fx.k}>${[0, 1, 2, 3, 4, 5].map((k) => html`<i style=${`--a:${k * 60}deg`}></i>`)}</div>`}
          </button>`)}
        </div>`)}
      </div>
    </div>
    <div class="corner">${gear}</div>
    ${hand && html`<${HintHand} h=${hand} key=${hand.k} onDone=${() => setHand(null)}/>`}
  </div>`;
}

/* circular wipe between the map and a game (ux.md 2.2, 2.3): grows from (or shrinks into) point o */
const CAN_CLIP = !!(window.CSS && CSS.supports && CSS.supports('clip-path', 'circle(10px at 1px 1px)'));
function wipe(el, o, grow, ms) {
  return new Promise((done) => {
    if (!el || !el.animate || !CAN_CLIP || REDUCED) return done();
    const R = Math.hypot(Math.max(o.x, innerWidth - o.x), Math.max(o.y, innerHeight - o.y)) + 24;
    const small = `circle(0px at ${o.x}px ${o.y}px)`, big = `circle(${R}px at ${o.x}px ${o.y}px)`;
    let fin = false; const end = () => { if (!fin) { fin = true; done(); } };
    try {
      const a = el.animate([{ clipPath: grow ? small : big }, { clipPath: grow ? big : small }], { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      a.onfinish = () => { if (grow) { try { a.cancel(); } catch (e) {} } end(); }; a.oncancel = end; // grow: drop the fill, a permanent circle() clip costs iPad paint time and cuts the screen after a rotation
    } catch (e) { end(); }
    setTimeout(end, ms + 150);
  });
}
/* a game that throws while rendering shows a quiet sleepy friend instead; the back button and the map keep working */
function GameGuard({ id, children }) {
  const [err] = useErrorBoundary((e) => console.error('[game ' + id + '] crashed:', e));
  if (err) return html`<div class="stage gameerr" aria-label="Sorry"><div class="sleepy"><${Blob} color="#c9c1dc" mood="sleepy"/></div></div>`;
  return children;
}
/* one stable { id, end } per game visit; end() works once */
const ctxCache = { k: null, v: null };
function ctxFor(id, visit, onEnd) {
  const k = id + ':' + visit;
  if (ctxCache.k !== k) { let ended = false; ctxCache.k = k; ctxCache.v = { id, end: () => { if (!ended) { ended = true; onEnd(); } } }; }
  return ctxCache.v;
}
function App() {
  const [scr, setScr] = useState(null);        // the open game's id
  const [phase, setPhase] = useState('map');   // map | in | game | out
  const [visit, setVisit] = useState(0);
  const [fin, setFin] = useState(false);       // end-of-run celebration showing
  const [back, setBack] = useState(null);      // { played, next, k } for the map's welcome back
  const [isMuted, setMuted] = useState(muted);
  const gameEl = useRef(null), from = useRef(null), openedAt = useRef(0), busy = useRef(false), finT = useRef(null), ph = useRef('map'), scrRef = useRef(null);
  ph.current = phase; scrRef.current = scr;
  const g = findGame(scr);
  useEffect(() => { if (g && g.intro) say([g.name + '!', g.intro], 150); }, [scr, visit]);
  useEffect(() => { // developer route: index.html#play=<id> opens any registered game (hidden ones too)
    const fromHash = () => { const m = /[#&]play=([\w-]+)/.exec(location.hash), dg = m && findGame(m[1]); if (dg && dg.id !== scrRef.current) open(dg); };
    fromHash(); addEventListener('hashchange', fromHash);
    return () => removeEventListener('hashchange', fromHash);
  }, []);
  const open = (game, o) => {
    if (busy.current || ph.current !== 'map') return; // second taps during the transition are ignored
    busy.current = true; unlock(); hush(); clearTimeout(finT.current);
    from.current = o || { x: innerWidth / 2, y: innerHeight / 2 };
    openedAt.current = performance.now();
    setFin(false); setVisit((v) => v + 1); setScr(game.id); setPhase('in');
  };
  useLayoutEffect(() => {
    if (phase === 'in') wipe(gameEl.current, from.current, true, 350).then(() => { busy.current = false; if (ph.current === 'in') setPhase('game'); });
    if (phase === 'out') {
      const isl = document.querySelector(`.island[data-id="${scr}"] .islico`);
      const o = isl ? center(isl) : { x: innerWidth / 2, y: innerHeight / 2 };
      wipe(gameEl.current, o, false, 300).then(() => { setScr(null); setFin(false); setPhase('map'); busy.current = false; });
    }
  }, [phase]);
  const leave = (auto) => {
    if (ph.current === 'out' || !scr) return;
    if (!auto && (performance.now() - openedAt.current < 600 || isDragging())) return; // the back button's two guards (ux.md 2.2, 2.3)
    clearTimeout(finT.current); hush(); busy.current = true;
    if (!auto) sfx.boing();
    const i = MAP_ORDER.indexOf(scr), next = auto && !Rest.due() && i >= 0 && i + 1 < MAP_ORDER.length ? MAP_ORDER[i + 1] : null; // resting: no next island is pointed out
    setBack({ played: scr, next, k: uid() });
    setPhase('out');
  };
  const end = () => { Rest.add(); setFin(true); clearTimeout(finT.current); finT.current = setTimeout(() => leave(true), PACE.finale); };
  useEffect(() => () => clearTimeout(finT.current), []);
  const toggleMute = () => {
    muted = !muted; setMuted(muted);
    try { localStorage.setItem('ww-muted', muted ? '1' : '0'); } catch (e) {}
    if (!muted) { unlock(); sfx.yay(); } else hush();
    Theme.apply();
  };
  const [musicOn, setMusicOn] = useState(Theme.on);
  const toggleMusic = () => { Theme.set(!Theme.on); setMusicOn(Theme.on); unlock(); };
  const rest = Rest.due();
  useEffect(() => { Theme.at(scr, rest); }, [scr, rest]);   // quieter inside a game, silent in the games that make their own music and while resting
  const [prefs, setPrefs] = useState(0);        // re-render after a gear switch
  const toggleCalm = () => { Calm.set(!Calm.on); setPrefs((n) => n + 1); };
  const toggleRest = () => { Rest.set(!Rest.on); setPrefs((n) => n + 1); };
  const gear = html`<${ParentGear} isMuted=${isMuted} toggleMute=${toggleMute} musicOn=${musicOn} toggleMusic=${toggleMusic} toggleCalm=${toggleCalm} toggleRest=${toggleRest}/>`;
  const C = g && g.comp, scene = g && g.scene, ctx = g && ctxFor(g.id, visit, end);
  const o = from.current || { x: 0, y: 0 };
  return html`<${Home} open=${open} away=${phase === 'game'} back=${back} gear=${gear} rest=${rest}/>
    ${g && html`<div class=${'screen game' + (scene ? ' has-scene' : '')} ref=${gameEl} key=${'g' + visit}
        style=${'--bg:' + g.bg + (phase === 'in' && CAN_CLIP && !REDUCED ? `;clip-path:circle(0px at ${o.x}px ${o.y}px)` : '')}>
      ${scene && html`<${SceneBg} kind=${scene}/>`}
      <div class="stage-wrap" aria-label=${g.name}><${GameCtx.Provider} value=${ctx}><${GameGuard} id=${g.id} key=${g.id + visit}><${C} onEnd=${ctx.end}/></${GameGuard}></${GameCtx.Provider}></div>
      ${fin && html`<${Finale}/>`}
      <button class="backbtn" aria-label="Back to the map" onClick=${() => leave(false)}><span class="bv">${Icon.back}</span></button>
    </div>`}`;
}
/* ---- the built-in games. Map numbers come from educator.md section 5; x.5 = a game that will merge into the one before it. */
const BUILTIN_ORDER = { balloons: 1, bubbles: 1.5, peek: 2, animals: 3, feed: 4, find: 4.5, sorter: 5, train: 6, music: 7, eats: 8, bath: 11, shapehunt: 12, shadow: 13,
  paint: 15, feedn: 16, count: 16.5, tidy: 17, puzzle: 18, house: 19, vehicles: 19.5, dress: 20, bears: 22, sort: 23, flower: 26, face: 29, cake: 31, daynight: 33 };
D.GAME_META.forEach((m) => { if (COMP[m.id]) registerGame({ ...m, ...COMP[m.id], mini: MINI[m.id], scene: ART_SCENE_OF[m.id] || (SCENE_OF[m.id] && 'old:' + SCENE_OF[m.id]), land: LAND_OF[m.id], order: BUILTIN_ORDER[m.id] ?? 99, tier: 1 }); });

/* ================= the engine API: window.WW =================
   app.js is one block scope; WW is its only global. Game files (src/games/*.js) take what they need from it:
     const { html, useState, DropGame, art, registerGame } = WW;
   src/boot.js renders WW.App after every game file has run. */
window.WW = Object.assign(window.WW || {}, {
  version: (window.BUILD || {}).ver,
  Calm, Rest, REST_AFTER, Idle, // gear switches: Calm.on / Calm.set(bool); Rest.on, Rest.runs(), Rest.due()
  Theme, // the background theme: Theme.on, Theme.set(bool), Theme.level() (0 when off or muted)
  // preact and hooks
  h, html, render, createContext: preact.createContext, Fragment: preact.Fragment,
  useState, useEffect, useLayoutEffect, useRef, useMemo, useContext, useCallback: preactHooks.useCallback, useReducer: preactHooks.useReducer, useErrorBoundary,
  // small helpers
  rand, randInt, pick, pickNot, shuffle, sample, arr, uid, center, dist, useTimers, PACE,
  // registry and shell
  registerGame, games: () => GAMES, game: findGame, EDU_ORDER, App,
  // saved mastery
  Mastery, mastery: Mastery, useRun, GameCtx, RUN_ROUNDS, UP_AFTER,
  // drag engine and the drag-and-drop game engine
  dragStart, isDragging, restSpot, insets, SAFE, DropGame, placedAt, hitTarget, TRAY_MAX, IDLE,
  // pick-the-right-one engine (older)
  Choose,
  // help and feedback
  HintHand, handFor, useIdleHint, useLadder, boop, MOVES, Party, Confetti, Burst,
  // sound: recorded samples only (release1-plan.md DoD 9: no new synthesized beeps); say() is silent in this build
  sfx, playSfx, xylo, playRec, animalSound, vehicleSnd, say, hush,
  // art: the artist's set through art(); the app's own drawings; backdrops; island pictures
  art, hasArt, Art, artScene, critter, artG, vehicle, shelf, ART: artSet, Icon, Blob, Critter, CritterHead, Shape, Balloon, Bush, Bowl, Chair, Basket, ToyBox, Closet, THINGS, ENGINE, starPoints, INK,
  SceneBg, SCENES, Mini, LANDS,
  // content
  DATA: D, COLORS, COLOR_BASICS, EARS, FRUITS, ANIMALS, SHAPES,
  // test hooks
  tracing: false, trace: [],
});

['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
/* every touch answers: a small ring where the finger lands, also on scenery that does nothing else (qa-r2 T5).
   Not in the games that draw their own touch feedback (Pop!, Finger Paint, Music Bars) or over the grown-up panel. */
function tapRing(e) {
  try {
    const t = e.target; if (!t || !t.closest || !t.closest('.screen') || t.closest('.pop,.fp,.mb,.panelwrap,.gear')) return;
    const r = document.createElement('i'); r.className = 'tapring'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 450);
  } catch (err) {}
}
document.addEventListener('pointerdown', (e) => { unlock(); tapRing(e); }, { capture: true, passive: true }); // the first touch anywhere starts the audio (and the theme), also on the map
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!Idle.on) keepAwake(); if (actx && actx.state !== 'running') actx.resume().catch(() => {}); } });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
}
