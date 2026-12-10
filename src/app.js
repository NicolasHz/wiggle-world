{
const { h, render } = preact;
const { useState, useEffect, useRef, useMemo } = preactHooks;
const html = htm.bind(h);
const D = DATA;
const { COLORS, FRUITS, ANIMALS, SHAPES, COUNT_ITEMS, PARTS, VEHICLES, FEELINGS, DRESS_ANIMALS, BATH_ANIMALS, SHADOWS, P, L, cap } = D;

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
function useTimers() {
  const t = useRef([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  return (fn, ms) => { const id = setTimeout(fn, ms); t.current.push(id); return id; };
}

/* ================= audio engine ================= */
let actx = null, sfxBus = null, voiceBus = null;
let muted = false;
const voiceOn = !!(window.VOICE && Object.keys(window.VOICE).length); // the build ships no voice: games explain themselves with pictures and wiggles
try { muted = localStorage.getItem('ww-muted') === '1'; } catch (e) {}
function ac() {
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      sfxBus = actx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(actx.destination);
      voiceBus = actx.createGain(); voiceBus.gain.value = 1; voiceBus.connect(actx.destination);
      const b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0);
    }
    if (actx.state !== 'running') actx.resume();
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
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // iOS: play even with the silent switch on
  ac(); keepAwake();
}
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
  oops() { playSfx('oops', 1, 0.8); },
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

/* little Web-Animations "boops" that retrigger on every tap */
const MOVES = {
  jump: [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-16%) scale(1.08,.94)' }, { transform: 'translateY(0) scale(.94,1.06)' }, { transform: 'translateY(0) scale(1)' }],
  press: [{ transform: 'scale(1)' }, { transform: 'scale(.93,1.04) translateY(3%)', filter: 'brightness(1.3)' }, { transform: 'scale(1)' }],
  shake: [{ transform: 'translateX(0)' }, { transform: 'translateX(-9%) rotate(-4deg)' }, { transform: 'translateX(8%) rotate(4deg)' }, { transform: 'translateX(-5%)' }, { transform: 'translateX(0)' }],
  wiggle: [{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg) scale(1.1)' }, { transform: 'rotate(10deg) scale(1.1)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }],
  squish: [{ transform: 'scale(1)' }, { transform: 'scale(1.25,.8)' }, { transform: 'scale(.9,1.12)' }, { transform: 'scale(1)' }],
  blink: [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }],
  drive: [{ transform: 'translateX(0)' }, { transform: 'translateX(-10%) rotate(-3deg)' }, { transform: 'translateX(14%) rotate(2deg)' }, { transform: 'translateX(0)' }],
};
function boop(el, kind = 'jump', ms = 480) { if (el && el.animate) el.animate(MOVES[kind], { duration: ms, easing: 'ease-out' }); }

/* drag helper: tap (no move) → onTap; drop → onDrop(center) returns true to keep, false to bounce back */
function dragStart(e, { onDrop, onTap, onMove }) {
  const el = e.currentTarget; e.preventDefault(); e.stopPropagation();
  try { el.setPointerCapture(e.pointerId); } catch (er) {}
  const sx = e.clientX, sy = e.clientY; let moved = false;
  el.style.transition = 'none'; el.style.zIndex = 60; el.classList.add('dragging');
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (Math.hypot(dx, dy) > 8) moved = true;
    el.style.transform = `translate(${dx}px,${dy}px) scale(1.1)`;
    if (moved && onMove) onMove(center(el));
  };
  const up = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    el.classList.remove('dragging');
    const back = () => { el.style.transition = 'transform .45s cubic-bezier(.3,1.6,.5,1)'; el.style.transform = ''; setTimeout(() => { el.style.zIndex = ''; }, 450); };
    if (!moved) { back(); onTap && onTap(el); return; }
    const ok = onDrop(center(el), el);
    if (ok) { el.style.transition = 'none'; el.style.transform = ''; el.style.zIndex = ''; } else back();
  };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* ================= art ================= */
const Icon = {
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

/* ================= generic "choose the right one" ================= */
function Choose({ make, mascot = '#9d6bff', ears = 'round', onEnd }) {
  const [round, setRound] = useState(() => make(null, 0));
  const [right, setRight] = useState(null);
  const [party, setParty] = useState(0);
  const lock = useRef(false), wins = useRef(0), optEls = useRef([]), nudge = useRef(null); const later = useTimers();
  const armNudge = () => { // stuck? the right answer gives a little wiggle
    clearInterval(nudge.current);
    nudge.current = setInterval(() => { if (lock.current) return; const i = round.options.findIndex((o) => o.key === round.answer); boop(optEls.current[i], 'wiggle', 700); sfx.wiggle(); }, 7000);
  };
  useEffect(() => { lock.current = false; say(round.prompt, 350); armNudge(); return () => clearInterval(nudge.current); }, [round]);
  const choose = (o, i, e) => {
    if (lock.current) return; armNudge();
    if (o.key === round.answer) {
      lock.current = true; setRight(i); sfx.yay(); round.onWin && round.onWin();
      say([praise(), ...arr(round.praise)], 250); setParty((p) => p + 1);
      if (++wins.current >= 5 && onEnd) later(onEnd, 2600);
      else later(() => { setRight(null); setRound(make(round, wins.current)); }, 3000);
    } else { boop(e.currentTarget, 'shake', 500); sfx.oops(); say(o.hint || P.tryAgain); }
  };
  return html`<div class="stage choose">
    <button class="prompt" aria-label="Hear it again" onPointerDown=${() => { sfx.tap(); say(round.prompt); }}>
      <${Blob} color=${mascot} ears=${ears} cls="bob" mood=${right !== null ? 'open' : 'happy'}/>
      <div class="bubble">${round.show}${voiceOn && html`<span class="ear">${Icon.ear}</span>`}</div>
    </button>
    <div class="options">
      ${round.options.map((o, i) => html`<button key=${round.id + '-' + i} aria-label=${o.key} ref=${(el) => (optEls.current[i] = el)}
        class=${'opt' + (right === i ? ' win' : '') + (right !== null && right !== i ? ' fade' : '')}
        style=${'animation:pop-in .45s ' + i * 0.08 + 's backwards'} onPointerDown=${(e) => choose(o, i, e)}>${o.view}</button>`)}
    </div>
    <${Party} n=${party}/>
  </div>`;
}
const EARS = ['bunny', 'cat', 'antenna', 'round', 'horns'];
const COLOR_BASICS = COLORS.filter((c) => ['red', 'blue', 'yellow', 'green'].includes(c.n));
const ck = (step) => (step < 2 ? 2 : 3); // Bimi Boo-style ramp: 2 choices first, then 3
function makeColors(prev, step = 9) {
  const pool = step < 2 ? COLOR_BASICS : COLORS;
  const ans = pickNot(pool, prev && prev.obj), opts = shuffle([ans, ...sample(pool.filter((c) => c !== ans), ck(step) - 1)]), ears = sample(EARS, 3);
  return { id: uid(), obj: ans, answer: ans.n, prompt: L.find(ans.n), praise: L.thatsColor(ans.n),
    show: html`<div class="splat" style=${'background:' + ans.c}></div>`,
    options: opts.map((c, i) => ({ key: c.n, view: html`<${Blob} color=${c.c} ears=${ears[i]} look=${i - 1}/>`, hint: [L.thatsColor(c.n), L.find(ans.n)] })) };
}
function makeShapes(prev, step = 9) {
  const pool = step < 3 ? ['circle', 'square', 'triangle'] : SHAPES;
  const ans = pickNot(pool, prev && prev.answer), opts = shuffle([ans, ...sample(pool.filter((s) => s !== ans), ck(step) - 1)]), cols = sample(COLORS, 3);
  return { id: uid(), answer: ans, prompt: L.findShape(ans), praise: L.name(ans), show: html`<${Shape} type=${ans} outline/>`,
    options: opts.map((s, i) => ({ key: s, view: html`<${Shape} type=${s} color=${cols[i].c}/>`, hint: [L.aShape(s), L.findShape(ans)] })) };
}
function makeBig(prev) {
  const it = pick([...FRUITS, ...ANIMALS]);
  const want = prev ? (Math.random() < 0.65 ? (prev.answer === 'big' ? 'small' : 'big') : prev.answer) : pick(['big', 'small']);
  return { id: uid(), answer: want, prompt: want === 'big' ? P.bigQ : P.smallQ, praise: want === 'big' ? P.bigYes : P.smallYes,
    show: html`<span class=${'bs ' + want + ' inbubble'}>${it.e}</span>`,
    options: shuffle(['big', 'small']).map((s) => ({ key: s, view: html`<span class=${'bs ' + s}>${it.e}</span>`, hint: [s === 'big' ? P.bigThat : P.smallThat, want === 'big' ? P.findBig : P.findSmall] })) };
}
const FARM = ANIMALS.filter((a) => ['cow', 'pig', 'dog', 'cat', 'duck'].includes(a.n));
function makeFind(prev, step = 9) {
  const pool = step < 2 ? FARM : ANIMALS;
  const ans = pickNot(pool, prev && prev.obj), opts = shuffle([ans, ...sample(pool.filter((a) => a !== ans), ck(step) - 1)]);
  return { id: uid(), obj: ans, answer: ans.n, prompt: L.where(ans.n), praise: L.says(ans), onWin: () => setTimeout(() => animalSound(ans), 350),
    show: voiceOn ? html`<span class="word">${ans.n}?</span>` : html`<span class="emo small">${ans.e}</span>`,
    options: opts.map((a) => ({ key: a.n, view: html`<span class="emo">${a.e}</span>`, hint: [L.thatsThe(a.n), L.where(ans.n)] })) };
}
function makeFeelings(prev, step = 9) {
  const pool = step < 2 ? FEELINGS.filter((f) => f.n === 'happy' || f.n === 'sad') : FEELINGS;
  const ans = pickNot(pool, prev && prev.obj);
  const opts = shuffle([ans, ...sample(pool.filter((f) => f !== ans), ck(step) - 1)]);
  const cols = sample(COLORS, 3), ears = sample(EARS, 3);
  return { id: uid(), obj: ans, answer: ans.n, prompt: L.who(ans.n), praise: ans.line,
    show: voiceOn ? html`<span class="word">${ans.n}?</span>` : html`<div class="feelshow"><${Blob} color="#c9c1dc" mood=${ans.n}/></div>`,
    options: opts.map((f, i) => ({ key: f.n, view: html`<${Blob} color=${cols[i].c} ears=${ears[i]} mood=${f.n}/>`, hint: [L.thatsFeel(f.n), L.who(ans.n)] })) };
}
function makeShadow(prev, step = 9) {
  const ans = pickNot(SHADOWS, prev && prev.obj);
  const others = shuffle(['animal', 'food', 'vehicle'].filter((c) => c !== ans.cat)).slice(0, ck(step) - 1).map((c) => pick(SHADOWS.filter((x) => x.cat === c)));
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
      ${it.e}${act === i && html`<span class="say">${it.bubble}</span>`}
    </button>`)}
  </div>`;
}
function Animals() {
  const items = useMemo(() => ANIMALS.map((a) => ({ ...a, bubble: a.s + '!' })), []);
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
      later(() => { sfx.yay(); setParty((p) => p + 1); say([L.counted(r.n), praise()]); }, 800);
      rounds.current++;
      if (rounds.current >= 4 && onEnd) later(onEnd, 3200);
      else later(() => { setTapped([]); setR(newCount(r, rounds.current)); }, 3800);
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
        setFed((n) => { const nn = n + 1; if (nn % 5 === 0) { later(() => { sfx.yay(); setParty((p) => p + 1); say(P.full); }, 1500); if (onEnd) later(onEnd, 4200); } return nn; });
      }, 650);
      later(() => newRound(f), 3000);
    } else { boop(e.currentTarget, 'shake'); sfx.oops(); boop(mouth.current, 'wiggle'); say([L.thatsThe(f.n), L.want(want.n)]); }
  };
  return html`<div class="stage feed">
    <div>
      <div class="monster" ref=${mouth}>
        <${Blob} color="#3fca74" ears="horns" mood=${mood}/>
        ${want && mood === 'open' && html`<div class="think" key=${want.n} onPointerDown=${() => say(L.want(want.n))}>${want.e}</div>`}
      </div>
      <div class="meter">${[0, 1, 2, 3, 4].map((i) => html`<i class=${i < fed % 5 || (fed > 0 && fed % 5 === 0 && mood === 'chew') ? 'on' : ''}></i>`)}</div>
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
    TWINKLE.forEach((n, k) => later(() => { if (n >= 0) { hit(n); setLit(n); } else setLit(-1); }, 2200 + k * 480));
    later(() => { setLit(-1); setPlaying(false); }, 2200 + TWINKLE.length * 480 + 300);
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
    }, 3200);
  };
  return html`<div class="stage peek">
    <div class="sunball"></div>
    ${who.map((f, i) => html`<button class=${'spot' + (open[i] ? ' open' : '')} aria-label="Bush" onPointerDown=${(e) => tap(i, e)}>
      <div class="friend"><${Blob} color=${f.c} ears=${f.ears} mood=${open[i] ? 'open' : 'happy'}/></div>
      <div class="bush"><${Bush}/></div></button>`)}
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
      if (quiz === name) { sfx.yay(); setParty((n) => n + 1); say([praise(), p.line]); setQuiz(null); setLabel({ t: name, k: uid() }); later(ask, 3600); }
      else { sfx.oops(); say([L.thatsThe(name), L.where(quiz)]); }
      return;
    }
    say(p.line); setLabel({ t: name, k: uid() });
  };
  const part = (name, children) => html`<g class="part" ref=${(el) => (refs.current[name] = el)} onPointerDown=${(e) => tap(name, e)}>${children}</g>`;
  return html`<div class="stage face">
    <div class="plabel">${label && html`<span key=${label.k} style="text-transform:capitalize">${label.t}</span>`}</div>
    <svg viewBox="0 0 220 220">
      ${part('ears', html`<circle cx="34" cy="118" r="20" fill="#f6b47e"/><circle cx="186" cy="118" r="20" fill="#f6b47e"/><circle cx="34" cy="118" r="9" fill="#e8955a"/><circle cx="186" cy="118" r="9" fill="#e8955a"/>`)}
      <circle cx="110" cy="118" r="78" fill="#ffc994"/>
      <path d="M110 196 C60 196 32 160 32 118 C40 160 70 186 110 186 C150 186 180 160 188 118 C188 160 160 196 110 196Z" fill="#000" opacity=".06"/>
      ${part('hair', html`<path d="M38 104 C34 50 76 26 110 28 C146 26 188 50 182 104 C170 84 158 74 140 70 C146 78 146 86 140 92 C128 74 104 68 86 74 C90 80 88 88 82 92 C72 82 60 86 38 104Z" fill="#8a4b2a"/><circle cx="110" cy="30" r="12" fill="#8a4b2a"/>`)}
      ${part('eyes', html`<ellipse cx="80" cy="116" rx="14" ry="16" fill="#fff"/><ellipse cx="140" cy="116" rx="14" ry="16" fill="#fff"/><circle cx="82" cy="119" r="8.5" fill="#2b2140"/><circle cx="142" cy="119" r="8.5" fill="#2b2140"/><circle cx="85" cy="115" r="3" fill="#fff"/><circle cx="145" cy="115" r="3" fill="#fff"/>`)}
      ${part('cheeks', html`<ellipse cx="62" cy="148" rx="13" ry="8" fill="#ff7fa0" opacity=".55"/><ellipse cx="158" cy="148" rx="13" ry="8" fill="#ff7fa0" opacity=".55"/>`)}
      ${part('nose', html`<ellipse cx="110" cy="140" rx="11" ry="8" fill="#f09a6a"/><ellipse cx="106" cy="137" rx="3.5" ry="2.2" fill="#fff" opacity=".5"/>`)}
      ${part('mouth', html`<path d="M84 160 Q110 188 136 160 Q110 170 84 160Z" fill="#c2334f"/><path d="M98 172 Q110 180 122 172 Q110 168 98 172Z" fill="#ff7f96"/>`)}
    </svg>
    ${voiceOn && html`<button class="iconbtn qbtn" aria-label="Ask me" onPointerDown=${() => { sfx.tap(); ask(); }}>${Icon.question}</button>`}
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
  const clear = (e) => { const c = cv.current; ctxRef.current.clearRect(0, 0, c.width, c.height); boop(e.currentTarget, 'wiggle'); sfx.whoosh(); say(P.paintClean); };
  return html`<div class="stage paint">
    <div class="canvas-wrap" ref=${wrap}><canvas ref=${cv}></canvas></div>
    <div class="palette">
      <button class=${'swatch rain' + (col === 'rainbow' ? ' on' : '')} aria-label="rainbow" onPointerDown=${(e) => choose({}, e)}></button>
      ${COLORS.map((c) => html`<button class=${'swatch' + (col === c.c ? ' on' : '')} aria-label=${c.n} style=${'--c:' + c.c} onPointerDown=${(e) => choose(c, e)}></button>`)}
      <button class="swatch clear" aria-label="clear" onPointerDown=${clear}>${Icon.trash}</button>
    </div>
  </div>`;
}

/* ================= NEW: shape sorter (drag) ================= */
function newSorter(prev, rnd = 0) {
  let set;
  if (rnd === 0) set = shuffle(['circle', 'square']);
  else if (rnd === 1) set = shuffle(['circle', 'square', 'triangle']);
  else set = shuffle([pick(['star', 'heart']), ...sample(['circle', 'square', 'triangle'], 2)]);
  const cols = sample(COLORS, 3);
  return { id: uid(), set, tray: shuffle(set).map((s, i) => ({ s, c: cols[i].c })) };
}
function Sorter({ onEnd }) {
  const [r, setR] = useState(() => newSorter(null));
  const [placed, setPlaced] = useState({});
  const [party, setParty] = useState(0);
  const holes = useRef({}), pieces = useRef({}), stage = useRef(null), placedRef = useRef({}), rounds = useRef(0), later = useTimers();
  placedRef.current = placed;
  const hint = useIdleHint(stage, () => { const it = r.tray.find((t) => !placedRef.current[t.s]); return it && [pieces.current[it.s], holes.current[it.s]]; }, () => Object.keys(placedRef.current).length < r.set.length);
  useEffect(() => { if (rounds.current === 0) hint.now(3000); else hint.arm(); }, [r]);
  const drop = (item, pt) => {
    let best = null, bd = 1e9;
    r.set.forEach((s) => { const el = holes.current[s]; if (!el || placed[s]) return; const c = center(el), d = dist(pt, c); if (d < bd && d < c.w * 0.85) { bd = d; best = s; } });
    if (!best) { sfx.boing(); return false; }
    if (best !== item.s) { sfx.oops(); boop(holes.current[item.s], 'wiggle'); say(L.hole(item.s)); hint.now(1800); return false; }
    sfx.plunk(); say(L.name(item.s)); hint.arm();
    const np = { ...placed, [item.s]: item.c }; setPlaced(np);
    if (Object.keys(np).length === r.set.length) {
      later(() => { sfx.yay(); setParty((p) => p + 1); say([praise(), P.sorterDone]); }, 900);
      if (++rounds.current >= 3 && onEnd) later(onEnd, 3800);
      else later(() => { setPlaced({}); setR(newSorter(r, rounds.current)); }, 4300);
    }
    return true;
  };
  return html`<div class="stage sorter" ref=${stage} onPointerDownCapture=${() => hint.arm()}>
    <div class="toybox">
      <div class="lid">${r.set.map((s) => html`<div class="hole" ref=${(el) => (holes.current[s] = el)}>
        <${Shape} type=${s} hole/>${placed[s] && html`<div class="in"><${Shape} type=${s} color=${placed[s]}/></div>`}</div>`)}</div>
      <div class="boxfront"><${Blob} color="#ffd23d" ears="round" cls="bob" mood=${Object.keys(placed).length === r.set.length ? 'open' : 'happy'}/></div>
    </div>
    <div class="tray" key=${r.id}>
      ${r.tray.map((it, i) => !placed[it.s] && html`<div class="piece" ref=${(el) => (pieces.current[it.s] = el)} style=${'animation:pop-in .45s ' + i * 0.1 + 's backwards'}
        onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => drop(it, pt), onTap: (el) => { boop(el, 'jump'); say(L.name(it.s)); boop(holes.current[it.s], 'wiggle'); } })}>
        <${Shape} type=${it.s} color=${it.c}/></div>`)}
    </div>
    ${hint.hint && html`<${HintHand} h=${hint.hint} key=${hint.hint.k}/>`}
    <${Party} n=${party}/>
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
      <div class="who">${DRESS_ANIMALS.map((a) => html`<button class=${'whobtn' + (kind === a ? ' on' : '')} aria-label=${a} onPointerDown=${() => { sfx.tap(); setKind(a); }}>
        <svg viewBox="0 -34 200 170"><${CritterHead} kind=${a}/></svg></button>`)}</div>
      <div class="body" ref=${body}><${Critter} kind=${kind} worn=${worn} shirtC=${shirtC.c} onPart=${takeOff}/>${sparks > 0 && html`<div class="sparks" key=${sparks}>${[0, 1, 2, 3, 4, 5].map((i) => html`<i style=${`--a:${i * 60}deg`}></i>`)}</div>`}</div>
    </div>
    <div class="wardrobe">
      ${ITEMS.map((it) => html`<div class=${'garment' + (worn[it.slot] === it.n ? ' on' : '')} aria-label=${it.n}
        onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => drop(it, pt), onTap: () => wear(it) })}>
        <svg viewBox=${it.box}>${itemArt(it.n, it.n === 'shirt' ? shirtC.c : null)}</svg></div>`)}
    </div>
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

/* ================= NEW: puzzles (drag) ================= */
const PUZ_BG = ['#ffe08a', '#bfe9ff', '#ffd1e8', '#c9f2c4', '#e3d6ff'];
function newPuzzle(prev, n) {
  const a = pickNot(ANIMALS, prev && prev.a), cols = n === 2 ? 2 : 2, rows = n === 2 ? 1 : 2;
  const pieces = Array.from({ length: cols * rows }, (_, i) => ({ i, col: i % cols, row: Math.floor(i / cols) }));
  return { id: uid(), a, cols, rows, bg: pick(PUZ_BG), pieces, tray: shuffle(pieces).map((p) => ({ ...p, rot: rand(-7, 7) })) };
}
function PuzzlePic({ r }) {
  return html`<div class="pzpic" style=${'background:' + r.bg}><span>${r.a.e}</span></div>`;
}
function Puzzle({ onEnd }) {
  const round = useRef(0);
  const [r, setR] = useState(() => newPuzzle(null, 2));
  const [placed, setPlaced] = useState({});
  const [party, setParty] = useState(0);
  const slots = useRef({}), pcs = useRef({}), stage = useRef(null), placedRef = useRef({}), later = useTimers();
  placedRef.current = placed;
  const hint = useIdleHint(stage, () => { const p = r.tray.find((q) => !placedRef.current[q.i]); return p && [pcs.current[p.i], slots.current[p.i]]; }, () => Object.keys(placedRef.current).length < r.pieces.length);
  useEffect(() => { if (round.current === 0) hint.now(3000); else hint.arm(); }, [r]);
  const drop = (p, pt) => {
    const el = slots.current[p.i]; const c = center(el);
    if (dist(pt, c) < Math.min(c.w, c.h) * 0.6) {
      sfx.plunk(); const np = { ...placed, [p.i]: true }; setPlaced(np);
      if (Object.keys(np).length === r.pieces.length) {
        later(async () => { sfx.yay(); setParty((x) => x + 1); const d = await animalSound(r.a); say([L.made(r.a.n), praise()], Math.min(d, 2) * 1000 + 100); }, 500);
        round.current++;
        if (round.current >= 4 && onEnd) later(onEnd, 4600);
        else later(() => { setPlaced({}); setR(newPuzzle(r, round.current % 4 < 2 ? 2 : 4)); }, 5200);
      }
      return true;
    }
    const b = center(el.parentNode); if (Math.abs(pt.x - b.x) < b.w / 2 && Math.abs(pt.y - b.y) < b.h / 2) { sfx.oops(); say(P.notThere); } else sfx.boing();
    return false;
  };
  const pieceStyle = (p) => `width:calc(var(--S) / ${r.cols});height:calc(var(--S) / ${r.rows})`;
  const innerStyle = (p) => `left:calc(var(--S) * ${-p.col / r.cols});top:calc(var(--S) * ${-p.row / r.rows})`;
  const done = Object.keys(placed).length === r.pieces.length;
  return html`<div class="stage puzzle" key=${r.id} ref=${stage} onPointerDownCapture=${() => hint.arm()}>
    <div class=${'pzboard' + (done ? ' done' : '')}>
      <div class="ghost"><${PuzzlePic} r=${r}/></div>
      ${r.pieces.map((p) => html`<div class="slot" ref=${(el) => (slots.current[p.i] = el)} style=${pieceStyle(p) + `;left:calc(var(--S) * ${p.col / r.cols});top:calc(var(--S) * ${p.row / r.rows})`}>
        ${placed[p.i] && html`<div class="pzin" style=${innerStyle(p)}><${PuzzlePic} r=${r}/></div>`}</div>`)}
    </div>
    <div class="pztray">
      ${r.tray.map((p, k) => !placed[p.i] && html`<div class="pzpiece" ref=${(el) => (pcs.current[p.i] = el)} style=${pieceStyle(p) + `;--rot:${p.rot}deg;animation:pop-in .45s ${k * 0.1}s backwards`}
        onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => drop(p, pt), onTap: (el) => { boop(el, 'wiggle'); boop(slots.current[p.i], 'jump'); } })}>
        <div class="pzin" style=${innerStyle(p)}><${PuzzlePic} r=${r}/></div></div>`)}
    </div>
    ${hint.hint && html`<${HintHand} h=${hint.hint} key=${hint.hint.k}/>`}
    <${Party} n=${party}/>
  </div>`;
}

/* ================= NEW: color sort (drag) ================= */
function newSort(prev, rnd = 0) {
  const nc = rnd < 2 ? 2 : 3, per = rnd === 0 ? 2 : rnd === 1 ? 3 : 2;
  let pair; do { pair = sample(rnd === 0 ? COLOR_BASICS : COLORS, nc); } while (prev && pair.some((c) => prev.pair.includes(c)) && Math.random() < 0.7);
  const items = shuffle(pair.flatMap((_, k) => Array(per).fill(k))).map((k, i) => ({ id: uid(), c: pair[k], s: pick(SHAPES), x: 6 + (i % 3) * 31 + rand(0, 10), y: 6 + Math.floor(i / 3) * 44 + rand(0, 10) }));
  return { id: uid(), pair, items };
}
function Basket({ c, n }) {
  return html`<svg viewBox="0 0 160 120">
    <path d="M20 40 Q80 -8 140 40" stroke="#b27a3c" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M8 44 H152 L138 112 Q136 118 128 118 H32 Q24 118 22 112 Z" fill="#d79a52"/>
    ${[56, 72, 88, 104].map((y) => html`<path d=${`M14 ${y} H146`} stroke="#b27a3c" stroke-width="3" opacity=".7"/>`)}
    <rect x="4" y="38" width="152" height="16" rx="8" fill=${c}/>
    <circle cx="80" cy="84" r="20" fill=${c} stroke="#fff" stroke-width="5"/>
    ${n > 0 && html`<text x="80" y="92" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">${n}</text>`}
  </svg>`;
}
function ColorSort({ onEnd }) {
  const [r, setR] = useState(() => newSort(null));
  const [inB, setInB] = useState({});
  const [party, setParty] = useState(0);
  const baskets = useRef([]), balls = useRef({}), stage = useRef(null), inRef = useRef({}), rounds = useRef(0), later = useTimers();
  inRef.current = inB;
  const hint = useIdleHint(stage, () => { const it = r.items.find((i) => !inRef.current[i.id]); return it && [balls.current[it.id], baskets.current[r.pair.indexOf(it.c)]]; }, () => Object.keys(inRef.current).length < r.items.length);
  useEffect(() => { if (rounds.current === 0) hint.now(3000); else hint.arm(); }, [r]);
  const counts = r.pair.map((c) => r.items.filter((it) => inB[it.id] && it.c === c).length);
  const drop = (it, pt) => {
    const hitIdx = baskets.current.findIndex((el) => { if (!el) return false; const b = el.getBoundingClientRect(); return pt.x > b.left - 20 && pt.x < b.right + 20 && pt.y > b.top - 30 && pt.y < b.bottom + 20; });
    if (hitIdx < 0) { sfx.boing(); return false; }
    if (r.pair[hitIdx] !== it.c) { sfx.oops(); boop(baskets.current[r.pair.indexOf(it.c)], 'wiggle'); say(L.basket(it.c.n)); hint.now(1800); return false; }
    sfx.plunk(); boop(baskets.current[hitIdx], 'squish'); say(L.name(it.c.n));
    const nb = { ...inB, [it.id]: true }; setInB(nb);
    if (Object.keys(nb).length === r.items.length) {
      later(() => { sfx.yay(); setParty((p) => p + 1); say([P.sortDone, praise()]); }, 800);
      if (++rounds.current >= 3 && onEnd) later(onEnd, 3600);
      else later(() => { setInB({}); setR(newSort(r, rounds.current)); }, 4000);
    }
    return true;
  };
  return html`<div class="stage csort" key=${r.id} ref=${stage} onPointerDownCapture=${() => hint.arm()}>
    <div class="field">
      ${r.items.map((it, k) => !inB[it.id] && html`<div class="ball" ref=${(el) => (balls.current[it.id] = el)} style=${`left:${it.x}%;top:${it.y}%;animation:pop-in .4s ${k * 0.06}s backwards`}
        onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => drop(it, pt), onTap: (el) => { boop(el, 'jump'); say(L.name(it.c.n)); } })}>
        <${Shape} type=${it.s} color=${it.c.c}/></div>`)}
    </div>
    <div class="baskets">${r.pair.map((c, i) => html`<div class="basket" ref=${(el) => (baskets.current[i] = el)}><${Basket} c=${c.c} n=${counts[i]}/></div>`)}</div>
    ${hint.hint && html`<${HintHand} h=${hint.hint} key=${hint.hint.k}/>`}
    <${Party} n=${party}/>
  </div>`;
}

/* ================= NEW: bath time (rub) ================= */
const BATH = BATH_ANIMALS.map((n) => ANIMALS.find((a) => a.n === n));
function newMud(prev) {
  const a = pickNot(BATH, prev && prev.a);
  const spots = Array.from({ length: 7 }, (_, i) => ({ id: i, x: rand(22, 78), y: rand(22, 78), s: rand(15, 24), r: rand(0, 360) }));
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
      later(async () => { sfx.sparkle(); sfx.yay(); setParty((p) => p + 1); const d = await animalSound(r.a); say([P.clean, praise()], Math.min(d, 2) * 1000 + 100); }, 300);
      washed.current++;
      if (washed.current >= 2 && onEnd) later(onEnd, 5000);
      else later(() => setR(newMud(r)), 5500);
    }
  };
  const down = (e) => { if (done.current) return; e.preventDefault(); active.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} rub(e); };
  const move = (e) => { if (active.current && !done.current) rub(e); };
  const up = () => { active.current = false; setSponge(null); };
  return html`<div class="stage bath" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up}>
    <div class="tub-wrap">
      <div class=${'bathpet' + (left === 0 ? ' shiny' : '')} key=${r.id}>
        <span class="pet">${r.a.e}</span>
        ${r.spots.map((s) => html`<div class="mud" ref=${(el) => (spotEls.current[s.id] = el)} style=${`left:${s.x}%;top:${s.y}%;width:${s.s}%;height:${s.s}%;transform:translate(-50%,-50%) rotate(${s.r}deg)`}></div>`)}
      </div>
      <svg class="tub" viewBox="0 0 300 120" preserveAspectRatio="none"><path d="M0 20 H300 V40 Q300 112 230 112 H70 Q0 112 0 40Z" fill="#fff"/><path d="M0 20 H300 V34 H0Z" fill="#e8f4ff"/><g fill="#fff" stroke="#d6ecff" stroke-width="2"><circle cx="40" cy="18" r="16"/><circle cx="66" cy="12" r="12"/><circle cx="240" cy="16" r="15"/><circle cx="262" cy="10" r="10"/><circle cx="150" cy="14" r="12"/></g><rect x="60" y="110" width="14" height="10" rx="4" fill="#9db7cc"/><rect x="226" y="110" width="14" height="10" rx="4" fill="#9db7cc"/></svg>
    </div>
    ${bubbles.map((b) => html`<i class="soap" key=${b.id} style=${`left:${b.x}px;top:${b.y}px;width:${b.s}px;height:${b.s}px`}></i>`)}
    ${sponge && html`<div class="sponge" style=${`left:${sponge.x}px;top:${sponge.y}px`}></div>`}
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
  const h = STEM_H[stage], top = 200 - h;
  return html`<div class="stage flower">
    <button class="toolbtn can" aria-label="Water" onPointerDown=${water}>${Icon.can}</button>
    <button class=${'toolbtn sunb' + (shine ? ' shining' : '')} key=${'s' + shine} aria-label="Sun" onPointerDown=${sun}>${Icon.sun}</button>
    ${rain > 0 && html`<div class="raindrops" key=${rain}>${Array.from({ length: 14 }, (_, i) => html`<i style=${`left:${40 + rand(0, 20)}%;animation-delay:${rand(0, 0.5)}s`}></i>`)}</div>`}
    <svg class="plant" viewBox="0 0 200 270" onPointerDown=${tapFlower}>
      ${stage >= 1 && html`<rect x="96" y=${top} width="8" height=${h} rx="4" fill="#3cbf6a" style="transition:all .6s"/>`}
      ${stage >= 1 && html`<g style="transition:all .6s" transform=${`translate(0 ${Math.max(top, 130) - 184})`}><path d="M100 196 Q80 176 70 186 Q82 200 100 196Z" fill="#4cd07d" class="popin"/><path d="M100 196 Q120 176 130 186 Q118 200 100 196Z" fill="#4cd07d" class="popin"/></g>`}
      ${stage >= 3 && html`<g class="popin"><path d="M100 170 Q72 150 58 162 Q76 180 100 170Z" fill="#3fca74"/><path d="M100 150 Q128 130 142 142 Q124 160 100 150Z" fill="#3fca74"/></g>`}
      ${stage === 4 && html`<ellipse cx="100" cy=${top} rx="12" ry="16" fill=${color.c} class="popin"/>`}
      ${stage === 5 && html`<g class="bloom" style=${`transform-origin:100px ${top}px`}>
        ${[0, 60, 120, 180, 240, 300].map((a) => html`<ellipse cx="100" cy=${top - 26} rx="16" ry="24" fill=${color.c} transform=${`rotate(${a} 100 ${top})`}/>`)}
        <circle cx="100" cy=${top} r="20" fill="#ffd23d"/><circle cx="93" cy=${top - 3} r="3" fill="#2b2140"/><circle cx="107" cy=${top - 3} r="3" fill="#2b2140"/>
        <path d=${`M92 ${top + 6} Q100 ${top + 13} 108 ${top + 6}`} stroke="#2b2140" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`}
      <path d="M50 196 H150 L138 262 Q136 268 128 268 H72 Q64 268 62 262Z" fill="#e0703a"/><rect x="44" y="190" width="112" height="18" rx="7" fill="#f08a4b"/><ellipse cx="100" cy="194" rx="50" ry="5" fill="#6b4423"/>
      ${stage === 0 && html`<ellipse cx="100" cy="192" rx="9" ry="6" fill="#8a5a2b" class="popin"/>`}<circle cx="84" cy="236" r="4" fill="#2b2140"/><circle cx="116" cy="236" r="4" fill="#2b2140"/><path d="M90 246 Q100 254 110 246" stroke="#2b2140" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>
    ${stage === 5 && html`<div class="flutter">🦋</div>`}
    <div class="growbar">${[1, 2, 3, 4, 5].map((i) => html`<i class=${i <= stage ? 'on' : ''}></i>`)}</div>
    <${Party} n=${party}/>
  </div>`;
}

/* ================= NEW: stop & go ================= */
function Car() {
  return html`<svg viewBox="0 0 220 130" class="car">
    <path d="M30 70 Q34 40 70 36 L96 14 Q104 8 116 8 H146 Q160 8 168 20 L184 44 Q206 48 208 70 V88 Q208 96 200 96 H28 Q20 96 20 88 V78 Q20 70 30 70Z" fill="#ff4d5a"/>
    <path d="M100 20 Q106 16 114 16 H142 Q152 16 158 24 L170 44 H86Z" fill="#bfe9ff"/>
    <circle cx="114" cy="32" r="5" fill="#2b2140"/><circle cx="140" cy="32" r="5" fill="#2b2140"/><path d="M118 40 Q127 46 136 40" stroke="#2b2140" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="196" y="62" width="12" height="10" rx="3" fill="#ffd23d"/><rect x="20" y="66" width="8" height="10" rx="3" fill="#ff9a1f"/>
    <path d="M40 60 H190" stroke="#fff" stroke-width="3" opacity=".5"/>
    <g class="wheel" style="transform-origin:62px 96px"><circle cx="62" cy="96" r="22" fill="#2b2140"/><circle cx="62" cy="96" r="9" fill="#ddd"/><path d="M62 78 V114 M44 96 H80" stroke="#555" stroke-width="3"/></g>
    <g class="wheel" style="transform-origin:166px 96px"><circle cx="166" cy="96" r="22" fill="#2b2140"/><circle cx="166" cy="96" r="9" fill="#ddd"/><path d="M166 78 V114 M148 96 H184" stroke="#555" stroke-width="3"/></g>
  </svg>`;
}
function Traffic() {
  const [light, setLight] = useState('red');
  const carRef = useRef(null);
  const setL = (l, e) => {
    boop(e.currentTarget, 'press'); setLight(l);
    if (l === 'red') { xylo(523.25); setTimeout(() => xylo(392), 160); say(P.stop); }
    else if (l === 'yellow') { xylo(659.25); say(P.slow); }
    else { xylo(523.25); setTimeout(() => xylo(783.99), 140); setTimeout(() => playSfx('horn', 1.1, 0.5), 300); say(P.go); }
  };
  const honk = () => { vehicleSnd.car(); boop(carRef.current, 'jump'); say(P.beep, 400); };
  const spd = { red: 0, yellow: 2.2, green: 0.55 }[light];
  return html`<div class=${'stage traffic ' + light} style=${`--spd:${spd || 1}s`}>
    <div class="hills"></div>
    <div class="trees"><div class="strip">${Array.from({ length: 12 }, (_, i) => html`<span style=${`font-size:${i % 2 ? 9 : 12}vmin`}>${i % 3 ? '🌳' : '🌲'}</span>`)}</div></div>
    <div class="road"><div class="lines"></div></div>
    <div class="carwrap" ref=${carRef} onPointerDown=${honk}><${Car}/></div>
    <div class="tlight">${['red', 'yellow', 'green'].map((l) => html`<button class=${'lamp ' + l + (light === l ? ' on' : '')} aria-label=${l} onPointerDown=${(e) => setL(l, e)}></button>`)}</div>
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
    if (n >= 5) { boop(cakeRef.current, 'squish'); say([P.yummyCake, P.blow]); return; }
    const k = n + 1; setN(k); setLit(true); boop(cakeRef.current, 'squish', 400);
    sfx.note([523.25, 587.33, 659.25, 698.46, 783.99][k - 1]); say(k === 5 ? [L.num(k), P.blow] : L.num(k));
  };
  const blow = (e) => {
    if (busy || n === 0 || !lit) return;
    boop(e.currentTarget, 'squish'); setBusy(true); sfx.whoosh(); noise(0.8, 0.12, 0.1, 900); setLit(false);
    later(() => { sfx.yay(); setParty((p) => p + 1); say([P.hbd, P.wish]); }, 700);
    let t = 3600; HB.forEach(([f, b]) => { later(() => xylo(f, 0.9), t); t += b * 450; });
    later(() => { setN(0); setLit(true); setBusy(false); say(P.moreCandles); }, t + 600);
  };
  const xs = [100, 70, 130, 85, 115].slice(0, n).sort((a, b) => a - b);
  return html`<div class="stage cake">
    <div class="cakewrap" ref=${cakeRef} onPointerDown=${add}>
      <svg viewBox="0 0 200 200">
        ${xs.map((x, i) => html`<g key=${x} class="popin"><rect x=${x - 4} y="38" width="8" height="34" rx="3" fill=${COLORS[(i * 2) % 7].c}/><path d=${`M${x - 4} 46 L${x + 4} 42 M${x - 4} 58 L${x + 4} 54`} stroke="#fff" stroke-width="2"/>
          ${lit && html`<path class="flame" d=${`M${x} 20 Q${x + 8} 32 ${x} 38 Q${x - 8} 32 ${x} 20Z`} fill="#ffb21f"/>`}${!lit && html`<path class="smoke" d=${`M${x} 36 q4 -6 0 -12 q-4 -6 0 -12`} stroke="#bbb" stroke-width="2" fill="none"/>`}</g>`)}
        <rect x="30" y="72" width="140" height="56" rx="12" fill="#ff9ccf"/>
        <path d="M30 86 Q30 72 44 72 H156 Q170 72 170 86 V92 Q160 104 150 92 Q140 104 130 92 Q120 104 110 92 Q100 104 90 92 Q80 104 70 92 Q60 104 50 92 Q40 104 30 92Z" fill="#fff"/>
        <rect x="16" y="124" width="168" height="54" rx="12" fill="#9d6bff"/>
        <path d="M16 138 Q16 124 30 124 H170 Q184 124 184 138 V142 Q172 156 160 142 Q148 156 136 142 Q124 156 112 142 Q100 156 88 142 Q76 156 64 142 Q52 156 40 142 Q28 156 16 142Z" fill="#fff"/>
        <g>${[[50, 110, '#ffd23d'], [80, 114, '#3a9dff'], [120, 108, '#3fca74'], [150, 114, '#ff4d5a'], [40, 162, '#ffd23d'], [76, 166, '#ff78c4'], [112, 160, '#3fca74'], [150, 166, '#ff9a1f']].map(([x, y, c]) => html`<rect x=${x} y=${y} width="9" height="4" rx="2" fill=${c} transform=${`rotate(${(x * 7) % 60 - 30} ${x} ${y})`}/>`)}</g>
        <ellipse cx="100" cy="182" rx="96" ry="10" fill="#e9e3f5"/>
        <circle cx="86" cy="150" r="3.4" fill="#2b2140"/><circle cx="114" cy="150" r="3.4" fill="#2b2140"/><path d="M92 158 Q100 165 108 158" stroke="#2b2140" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      </svg>
    </div>
    <button class=${'toolbtn blow' + (n > 0 && lit && !busy ? ' ready' : '')} aria-label="Blow" onPointerDown=${blow}>${Icon.wind}</button>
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
  const critter = (e) => {
    boop(e.currentTarget, 'jump');
    if (night) { playRec('owl'); say(L.sound(ANIMALS.find((a) => a.n === 'owl')), 1800); }
    else { for (let i = 0; i < 5; i++) tone(rand(2400, 3400), 0.08, 'sine', 0.08, i * 0.1, rand(2800, 3800)); say(P.tweet, 600); }
  };
  const house = (e) => {
    boop(e.currentTarget, 'squish');
    if (night) { const l = !lights; setLights(l); sfx.tap(); say(l ? P.lightsOn : P.lightsOff); } else { sfx.boing(); say(P.hello); }
  };
  return html`<div class=${'stage daynight' + (night ? ' night' : '')}>
    <div class="nightsky"></div>
    ${stars.map((s) => html`<button class="nstar" style=${`left:${s.x}%;top:${s.y}%;--k:${s.k}`} aria-label="star" onPointerDown=${star}>${Icon.star}</button>`)}
    <button class="sky-orb" aria-label=${night ? 'Moon' : 'Sun'} onPointerDown=${toggle}>
      ${night ? html`<svg viewBox="0 0 64 64"><path d="M40 6 A26 26 0 1 0 58 44 A20 20 0 1 1 40 6Z" fill="#fff2b0"/><path d="M24 36 q3 3 6 0 M36 40 q3 3 6 0" stroke="#2b2140" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M28 46 q5 3 10 0" stroke="#2b2140" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>` : Icon.sun}
    </button>
    <div class="hill"></div>
    <div class="house" onPointerDown=${house}>
      <svg viewBox="0 0 200 190">
        <path d="M20 86 L100 18 L180 86Z" fill="#ff4d5a"/><rect x="36" y="82" width="128" height="100" rx="6" fill="#fff4dc"/>
        <rect x="88" y="120" width="34" height="62" rx="8" fill="#9d6bff"/><circle cx="114" cy="152" r="3" fill="#ffd23d"/>
        <rect x="46" y="100" width="34" height="34" rx="6" fill=${night ? (lights ? '#ffd23d' : '#3b3560') : '#bfe9ff'} stroke="#fff" stroke-width="4"/>
        <rect x="130" y="100" width="26" height="26" rx="6" fill=${night ? (lights ? '#ffd23d' : '#3b3560') : '#bfe9ff'} stroke="#fff" stroke-width="4"/>
        ${night && html`<g transform="translate(49 106) scale(.28)"><${BlobPaths} color="#3a9dff"/></g>`}
      </svg>
    </div>
    <div class="treebox" onPointerDown=${critter}>
      <svg viewBox="0 0 120 200"><rect x="52" y="100" width="18" height="96" rx="6" fill="#8a5a2b"/><circle cx="60" cy="70" r="50" fill=${night ? '#1f6b45' : '#3cbf6a'}/><circle cx="30" cy="96" r="28" fill=${night ? '#1f6b45' : '#3cbf6a'}/><circle cx="92" cy="94" r="28" fill=${night ? '#1f6b45' : '#3cbf6a'}/></svg>
      <span class="critter-emo">${night ? '🦉' : '🐦'}</span>
    </div>
    ${!night && html`<div class="friend-out"><${Blob} color="#ff9a1f" ears="round" cls="bob"/></div>`}
  </div>`;
}
function BlobPaths({ color }) { // sleeping blob, for inside the window
  return html`<g><path d="M50 22 C79 22 93 42 93 64 C93 85 74 95 50 95 C26 95 7 85 7 64 C7 42 21 22 50 22Z" fill=${color}/><path d="M28 56 Q36 63 44 56 M56 56 Q64 63 72 56" stroke="#2b2140" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
}

/* ================= helping hand (shows how to drag when a toddler is stuck) ================= */
function useIdleHint(stageRef, getPair, isActive, delay = 6000) {
  const [hint, setHint] = useState(null);
  const timer = useRef(null), gp = useRef(getPair), act = useRef(isActive);
  gp.current = getPair; act.current = isActive;
  const show = () => {
    const pair = gp.current(), st = stageRef.current;
    if (!act.current() || !pair || !st || !pair[0] || !pair[1]) return;
    const s = st.getBoundingClientRect(), a = center(pair[0]), b = center(pair[1]);
    setHint({ k: uid(), fx: a.x - s.left, fy: a.y - s.top, tx: b.x - s.left, ty: b.y - s.top });
    boop(pair[0], 'wiggle', 600);
    timer.current = setTimeout(() => { setHint(null); arm(); }, 3700);
  };
  const arm = () => { clearTimeout(timer.current); setHint(null); timer.current = setTimeout(show, delay); };
  const now = (ms = 900) => { clearTimeout(timer.current); setHint(null); timer.current = setTimeout(show, ms); };
  useEffect(() => () => clearTimeout(timer.current), []);
  return { hint, arm, now };
}
function HintHand({ h }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el || !el.animate) return;
    const dx = h.tx - h.fx, dy = h.ty - h.fy;
    el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 0 }, { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.12 },
      { transform: 'translate(0,0) scale(.8)', opacity: 1, offset: 0.24 }, { transform: `translate(${dx}px,${dy}px) scale(.8)`, opacity: 1, offset: 0.78 },
      { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1, offset: 0.88 }, { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 0 },
    ], { duration: 1750, iterations: 2, easing: 'ease-in-out', fill: 'forwards' });
  }, [h.k]);
  return html`<div class="hinthand" ref=${ref} style=${`left:${h.fx}px;top:${h.fy}px`}>
    <svg viewBox="0 0 80 96"><path d="M30 8 a8 8 0 0 1 16 0 V40 l4 -1 a7 7 0 0 1 9 5 l1 1 a7 7 0 0 1 10 5 l0 1 a7 7 0 0 1 10 6 V70 q0 22 -24 22 H40 q-14 0 -22 -12 L6 60 a8 8 0 0 1 12 -10 l12 12Z" fill="#fff" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/></svg>
  </div>`;
}

/* ================= story sorting engine: drag & drop + 3 levels + hints ================= */
function DropGame({ make, Scene, cls = '', onEnd }) {
  const [lv, setLv] = useState(0);
  const [round, setRound] = useState(() => make(0, null));
  const [placed, setPlaced] = useState({});
  const [done, setDone] = useState(false);
  const [party, setParty] = useState(0);
  const stage = useRef(null), tRefs = useRef({}), iRefs = useRef({}), misses = useRef(0), doneRef = useRef(false), placedRef = useRef({}), later = useTimers();
  const room = (t, pl) => t.cap == null || Object.values(pl).filter((k) => k === t.key).length < t.cap;
  const valid = (it, pl) => round.targets.filter((t) => t.accepts(it) && room(t, pl));
  const hint = useIdleHint(stage, () => {
    const it = round.items.find((i) => !placedRef.current[i.id]); if (!it) return null;
    const t = valid(it, placedRef.current)[0]; return t && [iRefs.current[it.id], tRefs.current[t.key]];
  }, () => !doneRef.current);
  useEffect(() => {
    placedRef.current = {}; doneRef.current = false; misses.current = 0;
    say(round.intro, 350);
    if (round.firstHint) hint.now(3200); else hint.arm();
  }, [round]);
  const clearGlow = () => Object.values(tRefs.current).forEach((el) => el && el.classList.remove('near'));
  const glow = (it, pt) => {
    const t = valid(it, placedRef.current)[0]; clearGlow(); if (!t) return;
    const el = tRefs.current[t.key]; if (!el) return; const c = center(el);
    if (dist(pt, c) < Math.max(c.w, c.h) * 0.9) el.classList.add('near');
  };
  const finish = () => {
    doneRef.current = true; setDone(true);
    later(() => { sfx.yay(); setParty((p) => p + 1); say([praise(), ...arr(round.doneLine)]); round.onDone && round.onDone(); }, 700);
    if (lv >= 2 && onEnd) { later(onEnd, round.finaleMs || 4200); return; }
    later(() => { const n = Math.min(lv + 1, 2); setLv(n); setPlaced({}); setDone(false); setRound(make(n, round)); }, round.finaleMs || 4600);
  };
  const tryDrop = (it, pt) => {
    clearGlow();
    const pl = placedRef.current, ok = valid(it, pl);
    const hits = round.targets.filter((t) => {
      const el = tRefs.current[t.key]; if (!el) return false;
      const r = el.getBoundingClientRect(), px = r.width * 0.18, py = r.height * 0.18;
      return pt.x > r.left - px && pt.x < r.right + px && pt.y > r.top - py && pt.y < r.bottom + py;
    });
    let t = hits.find((x) => ok.includes(x));
    if (!t && ok[0]) { const c = center(tRefs.current[ok[0].key]); if (dist(pt, c) < Math.max(c.w, c.h) * 0.85) t = ok[0]; } // magnet
    if (!t) {
      if (hits.length) {
        sfx.oops(); misses.current++; if (ok[0]) boop(tRefs.current[ok[0].key], 'wiggle');
        say(round.wrong ? round.wrong(it, hits[0]) : P.tryAgain);
        if (misses.current >= 2) { misses.current = 0; hint.now(1600); }
      } else sfx.boing();
      return false;
    }
    misses.current = 0; hint.arm();
    sfx.plunk(); boop(tRefs.current[t.key], 'squish');
    const np = { ...pl, [it.id]: t.key }; placedRef.current = np; setPlaced(np);
    const fin = round.isDone ? round.isDone(np) : round.items.every((i) => np[i.id]);
    say(round.placed(it, t, np));
    if (fin) finish();
    return true;
  };
  return html`<div class=${'stage dgame ' + cls + (done ? ' done' : '')} ref=${stage} onPointerDownCapture=${() => { if (!doneRef.current) hint.arm(); }}>
    <div class="levels" aria-label=${'Level ' + (lv + 1)}>${[0, 1, 2].map((i) => html`<span class=${i < lv + (done ? 1 : 0) ? 'on' : ''}>${Icon.star}</span>`)}</div>
    <div class="dscene" key=${'s' + round.id}><${Scene} round=${round} placed=${placed} done=${done} tref=${(k) => (el) => (tRefs.current[k] = el)}/></div>
    <div class=${'dtray ' + (round.trayCls || '')} key=${'t' + round.id}>
      ${round.items.map((it, k) => !placed[it.id] && html`<div class="ditem" key=${it.id} ref=${(el) => (iRefs.current[it.id] = el)} aria-label=${it.label || 'item'}
        style=${`animation:pop-in .4s ${k * 0.06}s backwards;${it.style || ''}`}
        onPointerDown=${(e) => dragStart(e, { onDrop: (pt) => tryDrop(it, pt), onMove: (pt) => glow(it, pt), onTap: (el) => { clearGlow(); boop(el, 'jump'); if (round.tap) say(round.tap(it)); else sfx.tap(); } })}>
        ${round.itemView(it)}</div>`)}
    </div>
    ${hint.hint && html`<${HintHand} h=${hint.hint} key=${hint.hint.k}/>`}
    <${Party} n=${party}/>
  </div>`;
}
const placedAt = (round, placed, key) => round.items.filter((i) => placed[i.id] === key);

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
    itemView: (it) => html`<div class="bsitem" style=${`--s:${it.size.s}`}>${it.kind === 'bowl' ? Bowl() : Chair()}</div>`,
    placed: (it) => L.sizeFor(it.kind, it.size.n), tap: (it) => L.name(it.size.n),
    wrong: (it, t) => (it.size.s > t.size.s ? P.tooBig : P.tooSmall), doneLine: P.bearsDone,
  };
}
function BearsScene({ round, placed, done, tref }) {
  return html`<div class="bears">${round.targets.map((t) => html`<div class=${'bearcol' + (done ? ' happy' : '')} ref=${tref(t.key)} style=${`--s:${t.size.s}`}>
    <${Critter} kind="bear"/>
    <div class="mat">${placedAt(round, placed, t.key).map((it) => html`<div class="bsplaced">${it.kind === 'bowl' ? Bowl() : Chair()}</div>`)}</div>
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
    id: uid(), lv, items, firstHint: !prev, intro: P.trainIntro, finaleMs: 5600,
    targets: cols.map((c) => ({ key: c.n, c, cap: per, accepts: (it) => it.c === c })),
    itemView: (it) => html`<${Blob} color=${it.c.c} ears=${it.ears}/>`,
    placed: (it) => L.name(it.c.n), tap: (it) => L.name(it.c.n), wrong: (it) => L.car(it.c.n),
    doneLine: P.allAboard, onDone: () => vehicleSnd.train(),
  };
}
function TrainScene({ round, placed, done, tref }) {
  return html`<div class="rail"><div class=${'trainset' + (done ? ' leave' : '')}>
    ${round.targets.map((t) => html`<div class="tcar" ref=${tref(t.key)} style=${'--c:' + t.c.c}>
      <div class="riders">${placedAt(round, placed, t.key).map((it) => html`<div class="rider"><${Blob} color=${it.c.c} ears=${it.ears} mood=${done ? 'open' : 'happy'}/></div>`)}</div>
      <div class="cbody"></div><i class="wh"></i><i class="wh r"></i></div>`)}
    <div class="engine"><svg viewBox="0 0 160 120"><rect x="20" y="40" width="80" height="56" rx="10" fill="#ff4d5a"/><rect x="88" y="14" width="56" height="82" rx="10" fill="#3a9dff"/><rect x="98" y="24" width="36" height="28" rx="6" fill="#bfe9ff"/><rect x="34" y="14" width="22" height="30" rx="4" fill="#2b2140"/><rect x="28" y="8" width="34" height="10" rx="4" fill="#2b2140"/><circle cx="110" cy="38" r="3.4" fill="#2b2140"/><circle cx="124" cy="38" r="3.4" fill="#2b2140"/><path d="M110 45 q7 5 14 0" stroke="#2b2140" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M4 96 L20 76 V96Z" fill="#ffd23d"/><circle cx="46" cy="100" r="15" fill="#2b2140"/><circle cx="112" cy="100" r="15" fill="#2b2140"/><circle cx="46" cy="100" r="6" fill="#ddd"/><circle cx="112" cy="100" r="6" fill="#ddd"/></svg>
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
  return html`<div class="hunt">${round.shapes.map((sh) => html`<div class="hslot2" ref=${tref(sh)}>
    <${Shape} type=${sh} slot/>
    <div class="inslot">${placedAt(round, placed, sh).map((it) => html`<svg class="popin" viewBox="0 0 100 100">${it.t[1]}</svg>`)}</div>
  </div>`)}</div>`;
}
const Story = (make, Scene, cls) => (p) => html`<${DropGame} make=${make} Scene=${Scene} cls=${cls} onEnd=${p.onEnd}/>`;

/* ================= "what's next" card: replay, home, or jump to another game ================= */
function EndCard({ game, onReplay, onHome, onOpen }) {
  const next = useMemo(() => sample(GAMES.filter((x) => x.id !== game.id), 3), [game.id]);
  useEffect(() => { const t = setTimeout(() => say(P.pickGame), 900); return () => clearTimeout(t); }, []);
  return html`<div class="endcard">
    <div class="endbox">
      <div class="endtop"><${Blob} color="#ff78c4" ears="bunny" mood="open" cls="bob"/><div class="endstars">${[0, 1, 2].map((i) => html`<span style=${`animation-delay:${i * 0.15}s`}>${Icon.star}</span>`)}</div></div>
      <div class="endbtns">
        <button class="bigbtn again" aria-label="Play again" onClick=${onReplay}>${Icon.replay}</button>
        <button class="bigbtn home" aria-label="Home" onClick=${onHome}>${Icon.home}</button>
      </div>
      <div class="endnext">${next.map((g) => html`<button class="tile mini" style=${'--c:' + g.tile} aria-label=${g.name} onClick=${() => onOpen(g)}><div class="ico">${g.icon}</div></button>`)}</div>
    </div>
  </div>`;
}

/* ================= grown-ups gear (hold to open): sound, voice, full screen ================= */
function ParentGear({ isMuted, toggleMute }) {
  const [open, setOpen] = useState(false), [holding, setHolding] = useState(false);
  const t = useRef(null);
  const down = (e) => { e.preventDefault(); setHolding(true); clearTimeout(t.current); t.current = setTimeout(() => { setHolding(false); setOpen(true); sfx.tap(); }, 900); };
  const cancel = () => { clearTimeout(t.current); setHolding(false); };
  useEffect(() => () => clearTimeout(t.current), []);
  const full = () => { try { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen).call(d); else document.exitFullscreen(); } catch (e) {} };
  return html`<div class="gearwrap">
    <button class=${'iconbtn gear homebtn' + (holding ? ' holding' : '')} aria-label="Grown-ups: press and hold"
      onPointerDown=${down} onPointerUp=${cancel} onPointerLeave=${cancel} onPointerCancel=${cancel} onContextMenu=${(e) => e.preventDefault()}
      onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') setOpen(true); }}>
      ${Icon.gear}<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/></svg></button>
    ${open && html`<div class="panelwrap" onClick=${(e) => { if (e.target === e.currentTarget) setOpen(false); }}><div class="panel" role="dialog" aria-label="Grown-up settings">
      <h2>For grown-ups</h2>
      <button class="prow" onClick=${toggleMute}><span>Sound</span><b class=${isMuted ? '' : 'on'}>${isMuted ? 'Off' : 'On'}</b></button>
      ${CAN_FULL && html`<button class="prow" onClick=${full}><span>Full screen</span><b>Toggle</b></button>`}
      <p>Turn the iPad's silent switch off for sound. Settings → Accessibility → Guided Access keeps your toddler inside the app.</p>
      <p class="credits">Farm animal sounds: GCompris, © Bruno Coudoin (GPL-3.0).</p>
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
    <g transform="translate(180 170)"><rect width="200" height="150" rx="10" fill="#ffd23d"/><rect x="16" y="16" width="168" height="118" rx="6" fill="#fff"/><circle cx="70" cy="78" r="26" fill="#ff78c4"/><path d="M110 110 L140 60 L170 110Z" fill="#3a9dff"/></g>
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
function SceneBg({ kind }) {
  const flakes = useMemo(() => (kind === 'snow' ? Array.from({ length: 22 }, () => ({ x: rand(0, 100), d: rand(6, 14), del: rand(-14, 0), s: rand(0.6, 1.4) })) : []), [kind]);
  return html`<div class="scenebg" aria-hidden="true">${SCENES[kind]()}${flakes.map((f) => html`<i class="flake" style=${`left:${f.x}%;animation-duration:${f.d}s;animation-delay:${f.del}s;transform:scale(${f.s})`}></i>`)}</div>`;
}
const SCENE_OF = { animals: 'farm', find: 'farm', vehicles: 'meadow', count: 'meadow', puzzle: 'meadow', sort: 'meadow', train: 'meadow', house: 'meadow', feedn: 'meadow', eats: 'meadow',
  shapes: 'sky', colors: 'sky', feelings: 'sky', big: 'beach', shadow: 'beach', feed: 'beach', music: 'room', face: 'room', paint: 'room', sorter: 'room', dress: 'room', cake: 'room', bears: 'room', tidy: 'room', bath: 'bathroom', shapehunt: 'snow' };

/* ================= games list ================= */
const mini = {
  bars: html`<svg viewBox="0 0 100 100">${BAR_COLORS.slice(0, 5).map((c, i) => html`<rect x=${4 + i * 19.5} y=${8 + i * 8} width="15" height=${84 - i * 16} rx="6" fill=${c} stroke="#fff" stroke-width="2.5"/>`)}</svg>`,
  peek: html`<svg viewBox="0 0 100 100"><g transform="translate(18 2) scale(.64)"><path d="M50 22 C79 22 93 42 93 64 C93 85 74 95 50 95 C26 95 7 85 7 64 C7 42 21 22 50 22Z" fill="#ff78c4"/><ellipse cx="33" cy="20" rx="8" ry="19" fill="#ff78c4"/><ellipse cx="67" cy="20" rx="8" ry="19" fill="#ff78c4"/><circle cx="37" cy="55" r="8" fill="#fff"/><circle cx="63" cy="55" r="8" fill="#fff"/><circle cx="38" cy="57" r="4.5" fill="#2b2140"/><circle cx="64" cy="57" r="4.5" fill="#2b2140"/></g><g transform="translate(0 46) scale(1 .84)"><circle cx="20" cy="42" r="20" fill="#2ea85a"/><circle cx="80" cy="42" r="20" fill="#2ea85a"/><circle cx="50" cy="32" r="28" fill="#3cbf6a"/><rect x="0" y="42" width="100" height="22" rx="10" fill="#3cbf6a"/></g></svg>`,
  big: html`<svg viewBox="0 0 100 100"><circle cx="38" cy="56" r="34" fill="#3a9dff" stroke="#fff" stroke-width="4"/><circle cx="84" cy="78" r="13" fill="#ffd23d" stroke="#fff" stroke-width="4"/><circle cx="28" cy="50" r="4" fill="#2b2140"/><circle cx="48" cy="50" r="4" fill="#2b2140"/><path d="M30 64 q8 7 16 0" stroke="#2b2140" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="80" cy="76" r="1.8" fill="#2b2140"/><circle cx="88" cy="76" r="1.8" fill="#2b2140"/></svg>`,
  face: html`<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="40" fill="#ffc994" stroke="#fff" stroke-width="4"/><path d="M14 48 C14 20 36 10 50 12 C66 10 88 22 86 48 C76 38 62 34 50 36 C40 34 26 38 14 48Z" fill="#8a4b2a"/><circle cx="36" cy="56" r="5" fill="#2b2140"/><circle cx="64" cy="56" r="5" fill="#2b2140"/><path d="M38 70 Q50 82 62 70" stroke="#c2334f" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  paint: html`<svg viewBox="0 0 100 100"><path d="M10 70 C25 30 45 30 50 55 C55 80 78 78 90 30" stroke="#ff4d5a" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M12 86 C30 60 50 64 60 76 C70 88 82 84 90 64" stroke="#ffd23d" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="76" cy="16" r="9" fill="#3a9dff"/></svg>`,
  sorter: html`<svg viewBox="0 0 100 100"><rect x="8" y="30" width="84" height="62" rx="10" fill="#ff4d5a" stroke="#fff" stroke-width="4"/><rect x="4" y="22" width="92" height="20" rx="8" fill="#ffd23d" stroke="#fff" stroke-width="4"/><circle cx="26" cy="32" r="7" fill="#3b2a1a"/><rect x="43" y="25" width="14" height="14" rx="3" fill="#3b2a1a"/><path d="M74 25 L82 39 H66Z" fill="#3b2a1a"/><circle cx="50" cy="12" r="10" fill="#3a9dff" stroke="#fff" stroke-width="3"/></svg>`,
  dress: html`<svg viewBox="0 -40 200 200"><${CritterHead} kind="bear"/><g transform="translate(0 -4)">${itemArt('crown')}</g></svg>`,
  puzzle: html`<svg viewBox="0 0 100 100"><path d="M10 10 H44 Q40 2 50 2 Q60 2 56 10 H90 V44 Q98 40 98 50 Q98 60 90 56 V90 H10Z" fill="#3fca74" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><circle cx="38" cy="46" r="5" fill="#2b2140"/><circle cx="62" cy="46" r="5" fill="#2b2140"/><path d="M40 62 Q50 72 60 62" stroke="#2b2140" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
  sort: html`<svg viewBox="0 0 160 130"><circle cx="58" cy="30" r="20" fill="#ff4d5a" stroke="#fff" stroke-width="4"/><circle cx="100" cy="24" r="18" fill="#3a9dff" stroke="#fff" stroke-width="4"/><g transform="translate(0 10)"><${Basket} c="#ffd23d" n=${0}/></g></svg>`,
  traffic: html`<svg viewBox="0 0 60 100"><rect x="14" y="4" width="32" height="84" rx="12" fill="#2b2140" stroke="#fff" stroke-width="4"/><circle cx="30" cy="22" r="9" fill="#ff4d5a"/><circle cx="30" cy="46" r="9" fill="#ffd23d" opacity=".5"/><circle cx="30" cy="70" r="9" fill="#3fca74" opacity=".5"/></svg>`,
  daynight: html`<svg viewBox="0 0 100 100"><circle cx="38" cy="50" r="30" fill="#ffd23d" stroke="#fff" stroke-width="4"/><path d="M70 20 A30 30 0 1 0 92 72 A24 24 0 1 1 70 20Z" fill="#fff2b0" stroke="#fff" stroke-width="3"/></svg>`,
};
const COMP = {
  balloons: { bg: 'linear-gradient(#7fcfff,#d9f2ff)', tile: '#3a9dff', icon: html`<svg viewBox="0 0 60 96"><${Balloon} c="#ff4d5a"/></svg>`, comp: () => html`<${Floaters} kind="balloon"/>` },
  animals: { bg: 'linear-gradient(#b6e86b,#7ccf55)', tile: '#3fca74', icon: '🐮', comp: Animals },
  count: { bg: 'linear-gradient(#ffb36b,#ff8a8a)', tile: '#ff9a1f', icon: Icon.star, comp: Counting },
  shapes: { bg: 'linear-gradient(#c7a8ff,#8f7cff)', tile: '#9d6bff', icon: html`<${Shape} type="triangle" color="#ffd23d"/>`, comp: (p) => html`<${Choose} onEnd=${p.onEnd} make=${makeShapes} mascot="#3a9dff" ears="cat"/>` },
  colors: { bg: 'linear-gradient(#fff1a8,#ffc56b)', tile: '#ff78c4', icon: html`<${Blob} color="#ffd23d" ears="antenna"/>`, comp: (p) => html`<${Choose} onEnd=${p.onEnd} make=${makeColors} mascot="#ff78c4" ears="bunny"/>` },
  feed: { bg: 'linear-gradient(#a8f0e0,#58c9c0)', tile: '#2ec4c4', icon: html`<${Blob} color="#3fca74" ears="horns" mood="open"/>`, comp: Feed },
  music: { bg: 'linear-gradient(#ffd6ec,#c9b6ff)', tile: '#ff4d5a', icon: mini.bars, comp: Music },
  peek: { bg: 'linear-gradient(#9fdcff 0,#d6f1ff 62%,#7ccf55 62%,#5cb847 100%)', tile: '#5cb847', icon: mini.peek, comp: Peekaboo },
  bubbles: { bg: 'linear-gradient(#4fb8ff,#1f6fd1)', tile: '#1f8ae0', icon: '🍓', comp: () => html`<${Floaters} kind="bubble"/>` },
  find: { bg: 'linear-gradient(#ffe39a,#ffb36b)', tile: '#ffb21f', icon: '🐶', comp: (p) => html`<${Choose} onEnd=${p.onEnd} make=${makeFind} mascot="#ff9a1f" ears="round"/>` },
  big: { bg: 'linear-gradient(#bdf0ff,#7fd0ff)', tile: '#7c5cff', icon: mini.big, comp: (p) => html`<${Choose} onEnd=${p.onEnd} make=${makeBig} mascot="#3fca74" ears="antenna"/>` },
  face: { bg: 'linear-gradient(#ffe0ec,#ffb3cf)', tile: '#ff6fa0', icon: mini.face, comp: Face },
  paint: { bg: 'linear-gradient(#e6f7ff,#c9e9ff)', tile: '#ff7a3d', icon: mini.paint, comp: Paint },
  sorter: { bg: 'linear-gradient(#d8f3ff,#9fdcff)', tile: '#e8453c', icon: mini.sorter, comp: Sorter },
  dress: { bg: 'linear-gradient(#fff0d6,#ffd1e8)', tile: '#c98b55', icon: mini.dress, comp: Dress },
  puzzle: { bg: 'linear-gradient(#e3fbe0,#a9e6a0)', tile: '#2fb36a', icon: mini.puzzle, comp: Puzzle },
  sort: { bg: 'linear-gradient(#fff5d1,#ffe19a)', tile: '#ffb21f', icon: mini.sort, comp: ColorSort },
  bath: { bg: 'linear-gradient(#e2f6ff,#a9dcff)', tile: '#55b8f0', icon: '🛁', comp: Bath },
  vehicles: { bg: 'linear-gradient(#cfefff,#9fd7a0)', tile: '#ff7a3d', icon: '🚂', comp: Vehicles },
  feelings: { bg: 'linear-gradient(#ffe6f2,#d8c8ff)', tile: '#ff78c4', icon: html`<${Blob} color="#9d6bff" ears="cat" mood="silly"/>`, comp: (p) => html`<${Choose} onEnd=${p.onEnd} make=${makeFeelings} mascot="#ffd23d" ears="round"/>` },
  shadow: { bg: 'linear-gradient(#fff7e0,#ffd7a8)', tile: '#5a4d7a', icon: html`<span class="shadowtile">🐰</span>`, comp: (p) => html`<${Choose} onEnd=${p.onEnd} make=${makeShadow} mascot="#9d6bff" ears="bunny"/>` },
  flower: { bg: 'linear-gradient(#bfe9ff 0,#e3f6ff 70%,#8fd66b 70%,#6cc24f 100%)', tile: '#ff78c4', icon: '🌻', comp: Flower },
  traffic: { bg: '#bfe9ff', tile: '#3fca74', icon: mini.traffic, comp: Traffic },
  cake: { bg: 'linear-gradient(#fff0f7,#ffd0e6)', tile: '#9d6bff', icon: '🎂', comp: Cake },
  daynight: { bg: '#8fd6ff', tile: '#2b4c9e', icon: mini.daynight, comp: DayNight },
  bears: { bg: 'linear-gradient(#fff4dc,#ffd9a8)', tile: '#c98b55', icon: html`<svg viewBox="0 -40 200 200"><${CritterHead} kind="bear"/></svg>`, comp: Story(makeBears, BearsScene, 'bearsg') },
  train: { bg: 'linear-gradient(#bfe9ff,#e8f7ff 62%,#9fdc82 62%)', tile: '#3a9dff', icon: html`<svg viewBox="0 0 160 100"><rect x="4" y="30" width="44" height="40" rx="8" fill="#ff4d5a" stroke="#fff" stroke-width="4"/><rect x="54" y="30" width="44" height="40" rx="8" fill="#ffd23d" stroke="#fff" stroke-width="4"/><rect x="104" y="14" width="50" height="56" rx="8" fill="#3fca74" stroke="#fff" stroke-width="4"/><circle cx="26" cy="78" r="9" fill="#2b2140"/><circle cx="76" cy="78" r="9" fill="#2b2140"/><circle cx="128" cy="78" r="9" fill="#2b2140"/></svg>`, comp: Story(makeTrain, TrainScene, 'traing') },
  house: { bg: 'linear-gradient(#cdeeff,#eef9ff 70%,#8fd66b 70%)', tile: '#ff4d5a', icon: html`<svg viewBox="0 0 100 100"><path d="M8 46 L50 8 L92 46Z" fill="#ff4d5a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><rect x="20" y="44" width="60" height="48" rx="4" fill="#ffd23d" stroke="#fff" stroke-width="4"/><circle cx="38" cy="62" r="9" fill="#3a9dff"/><path d="M64 76 c-6-5-8-8-5-11 2-2 4-1 5 1 1-2 3-3 5-1 3 3 1 6-5 11z" fill="#ff78c4"/></svg>`, comp: Story(makeHouse, HouseScene, 'houseg') },
  feedn: { bg: 'linear-gradient(#e6ffe9,#b8f0c4)', tile: '#ff9a1f', icon: html`<div class="stackico"><svg viewBox="0 -40 200 200"><${CritterHead} kind="bunny"/></svg><span>🥕</span></div>`, comp: Story(makeFeedN, FeedNScene, 'feedng') },
  eats: { bg: 'linear-gradient(#fff6d8,#ffe08a)', tile: '#8a5a2b', icon: html`<div class="stackico"><span class="big">🐵</span><span>🍌</span></div>`, comp: Story(makeEats, EatsScene, 'eatsg') },
  shapehunt: { bg: '#5fd0c8', tile: '#2ec4c4', icon: html`<svg viewBox="0 0 120 100"><g transform="translate(0 10) scale(.6)">${THINGS.circle[0][1]}</g><g transform="translate(40 0) scale(.6)">${THINGS.triangle[0][1]}</g><g transform="translate(66 34) scale(.56)">${THINGS.square[1][1]}</g></svg>`, comp: Story(makeHunt, HuntScene, 'huntg') },
  tidy: { bg: 'linear-gradient(#f3ecff,#dccbff)', tile: '#9d6bff', icon: html`<svg viewBox="0 0 160 130">${ToyBox()}</svg>`, comp: Story(makeTidy, TidyScene, 'tidyg') },
};
const ORDER = ['balloons', 'animals', 'shapehunt', 'bears', 'train', 'house', 'feedn', 'eats', 'tidy'];
const GAMES = D.GAME_META.map((m) => ({ ...m, ...COMP[m.id] })).sort((a, b) => {
  const ia = ORDER.indexOf(a.id), ib = ORDER.indexOf(b.id);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
});

/* ================= app shell ================= */
const STANDALONE = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const CAN_FULL = !STANDALONE && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const LANDS = {
  grass: ['#8fd66b', '#6cc24f', '#b07a45'], sand: ['#ffe39a', '#f4c862', '#d6964a'],
  snow: ['#ffffff', '#dcefff', '#9cc3df'], candy: ['#ffd1e6', '#ffa8cf', '#d77fa9'], mint: ['#bff3df', '#86e0be', '#3fa88a'],
};
const LAND_OF = { bears: 'sand', train: 'grass', house: 'mint', feedn: 'grass', eats: 'sand', tidy: 'candy', balloons: 'snow', bubbles: 'sand', shapehunt: 'snow', daynight: 'mint', peek: 'grass', animals: 'grass', vehicles: 'sand', cake: 'candy', paint: 'snow', music: 'candy', face: 'candy', flower: 'grass', bath: 'mint', dress: 'candy', sorter: 'sand', puzzle: 'grass', sort: 'sand', traffic: 'grass', feed: 'mint', count: 'sand', shapes: 'snow', colors: 'candy', find: 'grass', big: 'mint', feelings: 'candy', shadow: 'sand' };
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
function Home({ open, scrollRef, gear }) {
  const el = useRef(null);
  const [rows, setRows] = useState(3);
  useEffect(() => {
    const fit = () => setRows(innerHeight < 520 ? 2 : innerHeight > innerWidth * 1.1 ? 4 : 3);
    fit(); addEventListener('resize', fit);
    if (el.current) el.current.scrollLeft = scrollRef.current || 0;
    return () => removeEventListener('resize', fit);
  }, []);
  const tap = (g, e) => { const isle = e.currentTarget; boop(isle, 'jump', 450); setTimeout(() => open(g), 230); };
  return html`<div class="screen home sea">
    <div class="homebar">
      <div class="logo"><${Blob} color="#ff78c4" ears="bunny" cls="bob"/><span>Wiggle World</span></div>
      <div class="corner">${gear}</div>
    </div>
    <div class="map" ref=${el} style=${'--rows:' + rows} onScroll=${(e) => { scrollRef.current = e.currentTarget.scrollLeft; }}>
      ${GAMES.map((g, i) => { const col = Math.floor(i / rows);
        return html`<button class="island" aria-label=${g.name} style=${`--dy:${col % 2 ? 0.5 : 0};--bob:${(i % 5) * -0.7}s`} onClick=${(e) => tap(g, e)}>
          <div class="islico">${g.icon}</div><${IslandArt} land=${LAND_OF[g.id] || 'grass'}/></button>`; })}
    </div>
  </div>`;
}
function App() {
  const [scr, setScr] = useState(null);
  const [ended, setEnded] = useState(false);
  const [run, setRun] = useState(0);
  const [isMuted, setMuted] = useState(muted);
  const homeScroll = useRef(0);
  const g = GAMES.find((x) => x.id === scr);
  useEffect(() => { if (g && g.intro) say([g.name + '!', g.intro], 150); }, [scr, run]);
  const open = (game) => { unlock(); sfx.wiggle(); hush(); setEnded(false); setRun((r) => r + 1); setScr(game.id); };
  const home = () => { hush(); sfx.boing(); setEnded(false); setScr(null); };
  const replay = () => { hush(); sfx.tap(); setEnded(false); setRun((r) => r + 1); };
  const toggleMute = () => {
    muted = !muted; setMuted(muted);
    try { localStorage.setItem('ww-muted', muted ? '1' : '0'); } catch (e) {}
    if (!muted) { unlock(); sfx.yay(); } else hush();
  };
  const gear = html`<${ParentGear} isMuted=${isMuted} toggleMute=${toggleMute}/>`;
  if (!g) return html`<${Home} open=${open} scrollRef=${homeScroll} gear=${gear}/>`;
  const C = g.comp;
  const scene = SCENE_OF[g.id];
  return html`<div class=${'screen game' + (scene ? ' has-scene' : '')} style=${'--bg:' + g.bg}>
    ${scene && html`<${SceneBg} kind=${scene}/>`}
    <div class="topbar"><button class="iconbtn backbtn" aria-label="Home" onClick=${home}>${Icon.home}</button><div class="gtitle">${g.name}</div></div>
    <div class="stage-wrap"><${C} key=${g.id + run} onEnd=${() => setEnded(true)}/></div>
    ${ended && html`<${EndCard} game=${g} onReplay=${replay} onHome=${home} onOpen=${open}/>`}
  </div>`;
}

['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlock, { passive: true }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(); if (actx && actx.state !== 'running') actx.resume().catch(() => {}); } });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
render(html`<${App}/>`, document.getElementById('app'));
}
