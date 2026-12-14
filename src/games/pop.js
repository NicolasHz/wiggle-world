/* src/games/pop.js: Pop! (educator.md 1; release1-plan.md "Pop!"). Replaces Balloon Pop and Fruit Bubbles.
   Balloons drift up from behind a hill in the meadow; a tap pops one. Each pop frees a tiny Wiggle that floats down on a
   parachute, lands on the hill and waves. A run is 3 rounds of 5 pops (the card's 15 pops). The rounds flow on without a
   pause: after 5 and 10 pops the Wiggles on the hill cheer; after 15 they all cheer and useRun ends the run (the shell
   celebrates and returns to the map).
   Levels (0-based): 0 four big slow balloons; 1 six at normal speed; 2 every third floater is a bubble with a fruit that
   drops into a basket on the hill; 3 two balloon sizes, the small ones rise faster.
   No wrong tries: a tap on the sky or the hill makes a small ripple and nothing else.
   Help: the first-round demo hand taps a balloon (not counted); when idle, a balloon wiggles at 5 s, and at 10 s it stops
   and waits while the hand taps it (counted as help, at most 3 per round).
   Balloons keep their left edge at least 120 px from the left side, so none ever passes under the back button; the basket
   stands in that strip, on the hill at the left. */
(function () {
  const { html, useState, useEffect, useRef, useRun, useLadder, useTimers, art, artG, ART, Mini, Burst, Party, boop, sfx, uid, pick, pickNot, rand, PACE, IDLE, registerGame } = WW;

  const PAL = ['#ff4d5a', '#3a9dff', '#ffd23d', '#3fca74', '#9d6bff', '#ff78c4', '#ff9a1f'];
  const EARS = ['bunny', 'cat', 'round', 'antenna', null];
  const FRUIT = ['apple', 'strawberry', 'orange', 'pear', 'banana', 'grapes'];
  const POPS = 5; // pops per round; 3 rounds = the card's 15
  const LV = [ // n on screen; dur: seconds to rise from below the hill to off the top
    { n: 4, dur: 13.5, big: true },
    { n: 6, dur: 9.5 },
    { n: 6, dur: 9.5, bubbles: true },
    { n: 6, dur: 9.5, bubbles: true, sizes: true },
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const vmin = () => Math.min(innerWidth, innerHeight) / 100;
  const sizeOf = (k) => { const v = vmin(); return k === 'big' ? clamp(30 * v, 130, 260) : k === 'small' ? clamp(17 * v, 96, 150) : clamp(26 * v, 120, 230); };
  const chuteP = () => clamp(22 * vmin(), 88, 180); // parachute canopy width
  const riderR = () => clamp(14 * vmin(), 56, 130); // freed Wiggle size
  const wig = (c, o) => { const A = ART(); return A && A.wiggle ? A.wiggle(c, o) : art('wiggle'); };
  const HILL = html`<svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 200V92C120 44 300 10 500 10C700 10 880 44 1000 92V200Z" fill="#93d176"/>
    <path d="M0 200V104C120 58 300 26 500 26C700 26 880 58 1000 104V200Z" fill="#a3dc86"/>
    <path d="M0 200V150C260 126 740 126 1000 150V200Z" fill="#9ad87c"/></svg>`;

  /* a balloon or bubble rising through the sky (CSS animation pop-rise; the inner .lift takes hops, .pop-sway the sway) */
  function Floater({ f, onPop, onGone }) {
    return html`<div class=${'pop-f pop-' + f.kind + (f.small ? ' small' : '') + (f.away ? ' pop-away' : '')} data-kind=${f.kind}
        style=${`left:${f.x}%;width:${f.w}px;height:${f.w}px;--dur:${f.dur}s;animation-delay:${f.delay}s`}
        onPointerDown=${(e) => onPop(f, e)} onAnimationEnd=${(e) => { if (e.animationName === 'pop-rise' && e.target === e.currentTarget) onGone(f); }}>
      <div class="lift"><div class="pop-sway" style=${`animation-duration:${f.sw}s`}>${f.kind === 'bubble' ? art('bubble', { fruit: f.fruit }) : art('balloon', { c: f.c })}</div></div>
    </div>`;
  }

  /* a freed Wiggle: parachutes from the pop down to its spot on the hill, then stands there and waves.
     The element is a zero-size anchor at its feet; the fall is a Web Animation from the pop point to the anchor. */
  function Friend({ w, onLand, onTap }) {
    const mv = useRef(null), rider = useRef(null);
    useEffect(() => {
      const el = mv.current, done = () => onLand(w, rider.current);
      if (!el || !el.animate) { done(); return undefined; }
      const a = el.animate([{ transform: `translate(${w.dx}px,${w.dy}px)` }, { transform: 'translate(0px,0px)' }], { duration: w.ms, easing: 'cubic-bezier(.3,.55,.5,1)', fill: 'both' });
      a.onfinish = done;
      return () => { try { a.cancel(); } catch (e) { /* gone */ } };
    }, []);
    const mood = w.cheer || !w.landed ? 'open' : 'happy';
    return html`<div class=${'pop-w' + (w.landed ? ' landed' : '') + (w.cheer === 'all' ? ' cheer' : '')}
        style=${`left:${w.x}%;bottom:${w.b}px;z-index:${w.landed ? w.z : 400};--p:${w.p}px;--r:${w.r}px;--d:${w.d}s`}>
      <i class="pop-shadow"></i>
      <div class="pop-mv" ref=${mv}><div class="pop-swing">
        <div class="pop-canopy">${art('parachute', { c: w.c, c2: '#fff3dc' })}</div>
        <div class="pop-rider" ref=${rider} onPointerDown=${(e) => onTap(e, w, rider.current)}>${wig(w.rc, { ears: w.ears, mood })}</div>
      </div></div>
    </div>`;
  }

  /* a bubble's fruit: arcs from the pop into the basket's mouth (the anchor), shrinking to fit */
  function FlyFruit({ fr, onIn }) {
    const ref = useRef(null);
    useEffect(() => {
      const el = ref.current, done = () => onIn(fr);
      if (!el || !el.animate) { done(); return undefined; }
      const a = el.animate([
        { transform: `translate(${fr.dx}px,${fr.dy}px) scale(1)`, easing: 'ease-out' },
        { transform: `translate(${fr.dx * 0.55}px,${Math.min(fr.dy, 0) - fr.up}px) scale(.9)`, offset: 0.35, easing: 'ease-in' },
        { transform: 'translate(0px,0px) scale(.6)' }], { duration: 780, fill: 'both' });
      a.onfinish = done;
      return () => { try { a.cancel(); } catch (e) { /* gone */ } };
    }, []);
    return html`<div class="pop-fly" style=${`left:${fr.x}px;top:${fr.y}px;--s:${fr.s}px`}><div ref=${ref}>${art(fr.name)}</div></div>`;
  }

  function Pop() {
    const run = useRun({ levels: LV.length });
    const stage = useRef(null), hillRef = useRef(null), basketRef = useRef(null);
    const later = useTimers(), ladder = useLadder(stage, run);
    const [, tick] = useState(0);
    const [party, setParty] = useState(0);
    const redraw = () => tick((n) => n + 1);
    const G = useRef(null);
    if (!G.current) G.current = { fl: [], ws: [], fly: [], got: [], rips: [], bursts: [], pops: 0, spawned: 0, lanes: {}, lastLane: -1, lastAt: 0, lastCol: null, over: false, touched: false, hands: 0, cheer: false, idle: [] };
    const g = G.current;
    const lv = () => LV[run.level] || LV[0];
    const basketOn = () => !!lv().bubbles || g.got.length > 0;

    /* ---- the balloons ---- */
    const spawn = (centre) => { // centre (0..1): start already up in the sky with the body centre at this height
      const st = stage.current; if (!st || g.over) return false;
      const L = lv(), W = st.clientWidth, H = st.clientHeight, i = g.spawned;
      const bubble = !!L.bubbles && i % 3 === 1, small = !!L.sizes && !bubble && i % 2 === 0;
      const w = sizeOf(L.big ? 'big' : small ? 'small' : 'norm');
      const dur = L.dur * (small ? 0.68 : 1) * rand(0.94, 1.06), travel = innerHeight + w, speed = travel / dur;
      const bk = basketOn() && basketRef.current ? basketRef.current.getBoundingClientRect().right - st.getBoundingClientRect().left + 8 : 0;
      const x0 = Math.max(120, W * 0.1, bk), x1 = Math.max(x0, W - Math.max(16, W * 0.06) - w); // clear of the back button and the basket
      const nl = Math.max(1, Math.floor((x1 - x0) / (w * 0.95)) + 1), now = performance.now();
      const top0 = H - 0.5 * (hillRef.current ? hillRef.current.clientHeight : 0.26 * H); // .pop-f starts with its top half-way up the hill
      const p = centre == null ? 0 : clamp((top0 + 0.42 * w - centre * H) / travel, 0, 0.9);
      let free = []; for (let k = 0; k < nl; k++) if (!(g.lanes[k] > now)) free.push(k);
      if (!free.length) { if (centre == null) return false; free = Array.from({ length: nl }, (_, k) => k); }
      if (free.length > 1) free = free.filter((k) => k !== g.lastLane);
      const lane = pick(free);
      const x = clamp((nl === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * lane) / (nl - 1)) + rand(-0.06, 0.06) * w, x0, x1);
      g.lanes[lane] = now + (1.3 * w / speed - p * dur) * 1000; // the lane is busy until this balloon is clear of the hill
      g.lastLane = lane; g.spawned++; g.lastAt = now;
      const c = pickNot(PAL, g.lastCol); g.lastCol = c;
      g.fl.push({ id: uid(), kind: bubble ? 'bubble' : 'balloon', c, fruit: bubble ? pick(FRUIT) : null, small, w, dur: +dur.toFixed(2),
        x: +((x / W) * 100).toFixed(2), delay: -(p * dur).toFixed(2), sw: +rand(2.2, 3.2).toFixed(2), rc: pick(PAL), ears: pick(EARS) });
      return true;
    };
    useEffect(() => { // a few balloons are already up in the sky; the rest rise from behind the hill
      const k = Math.ceil(lv().n / 2);
      for (let j = 0; j < k; j++) spawn(0.62 - (j * 0.34) / Math.max(1, k - 1));
      redraw();
      const t = setInterval(() => {
        if (g.over || !stage.current) return;
        if (g.fl.filter((f) => !f.away).length < lv().n && performance.now() - g.lastAt > 700 && spawn()) redraw();
      }, 250);
      return () => clearInterval(t);
    }, []);
    const gone = (f) => { g.fl = g.fl.filter((x) => x !== f); redraw(); };

    /* ---- help: idle wiggle at 5 s, the hand at 10 s (the balloon waits for it), first-round demo ---- */
    const bestEl = () => { // the balloon nearest the middle of the sky
      const st = stage.current; if (!st) return null;
      const r = st.getBoundingClientRect(), hill = hillRef.current ? hillRef.current.getBoundingClientRect().top : r.bottom;
      let best = null, bd = 1e9;
      st.querySelectorAll('.pop-f:not(.pop-away)').forEach((el) => {
        const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height * 0.42;
        if (cy < r.top + r.height * 0.16 || cy > Math.min(hill - 20, r.top + r.height * 0.72) || cx < r.left || cx > r.right) return;
        const d = Math.abs(cx - (r.left + r.width / 2)) + Math.abs(cy - (r.top + r.height * 0.42));
        if (d < bd) { bd = d; best = el; }
      });
      return best;
    };
    const hold = (el, ms) => { el.style.animationPlayState = 'paused'; later(() => { if (el.isConnected) el.style.animationPlayState = ''; }, ms); };
    const demo = (counts) => { const el = bestEl(); if (!el || g.over) return; hold(el, 3400); ladder.show(el, el, 2, counts); };
    const clearIdle = () => { g.idle.forEach(clearTimeout); g.idle = []; };
    const armIdle = () => {
      clearIdle(); if (g.over) return;
      g.idle.push(setTimeout(() => { const el = bestEl(); if (el) boop(el, 'wiggle', 600); }, IDLE.hop));
      g.idle.push(setTimeout(() => { if (g.hands < IDLE.maxHands) { g.hands++; demo(true); } armIdle(); }, IDLE.hand));
    };
    useEffect(() => {
      armIdle();
      later(() => { if (!g.touched) demo(false); }, PACE.firstHint); // the first-round demo does not count as help
      return clearIdle;
    }, []);
    const touch = () => { g.touched = true; ladder.clear(); armIdle(); };

    /* ---- popping ---- */
    const spotOnHill = (x0) => { // where a freed Wiggle lands: on the hill face, spread out, clear of the basket and the bottom 48 px
      const st = stage.current, W = st.clientWidth, hh = hillRef.current ? hillRef.current.clientHeight : 120, R = riderR();
      const lo = Math.max(W * 0.06, R * 0.7), hi = Math.min(W * 0.94, W - R * 0.7), taken = g.ws.map((w) => (w.x / 100) * W);
      let bl = null, br = null;
      if (basketOn() && basketRef.current) { const sr = st.getBoundingClientRect(), b = basketRef.current.getBoundingClientRect(); bl = b.left - sr.left - R * 0.6; br = b.right - sr.left + R * 0.6; }
      let best = null, bs = -1;
      for (let k = 0; k < 12; k++) { // the parachute drifts a little: pick the free-est of a few spots near the pop
        const x = clamp(x0 + rand(-0.35, 0.35) * W, lo, hi);
        if (bl != null && x > bl && x < br) continue;
        const sp = Math.min(W, ...taken.map((t) => Math.abs(t - x)));
        if (sp > bs) { bs = sp; best = x; }
      }
      if (best == null) best = clamp(bl != null ? bl - R : x0, lo, hi);
      const u = best / W, crest = hh * (0.54 + 0.41 * (1 - (2 * u - 1) ** 2)); // the hill's top line above the bottom edge
      return { x: best, b: rand(54, Math.max(58, crest - 0.14 * hh)) };
    };
    const popIt = (f, e) => {
      e.stopPropagation();
      if (g.over || f.popped || f.away) return;
      touch(); f.popped = true; sfx.pop();
      const st = stage.current, sr = st.getBoundingClientRect(), r = e.currentTarget.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height * (f.kind === 'bubble' ? 0.5 : 0.41);
      g.fl = g.fl.filter((x) => x !== f);
      const bid = uid(); g.bursts.push({ id: bid, x: cx, y: cy, c: f.kind === 'bubble' ? '#bfe9ff' : f.c });
      later(() => { g.bursts = g.bursts.filter((b) => b.id !== bid); redraw(); }, 700);
      g.pops++;
      const last = g.pops >= POPS * run.rounds;
      if (f.kind === 'bubble' && basketRef.current) { // the fruit drops into the basket
        const b = basketRef.current.getBoundingClientRect(), mx = b.left - sr.left + b.width / 2, my = b.top - sr.top + b.height * 0.36;
        g.fly.push({ id: uid(), name: f.fruit, x: mx, y: my, dx: cx - sr.left - mx, dy: cy - sr.top - my, up: Math.max(30, 0.08 * sr.height), s: r.width * 0.56 });
      } else { // a tiny Wiggle parachutes down to the hill
        const x0 = cx - sr.left, y0 = cy - sr.top, spot = spotOnHill(x0), P = chuteP(), R = riderR();
        const sy = y0 + 0.76 * R + 0.46 * P, dy = sy - (sr.height - spot.b), dx = x0 - spot.x;
        const ms = last ? 1000 : clamp(700 + Math.hypot(dx, dy) * 2.2, 1300, 2300);
        g.ws.push({ id: uid(), x: +((spot.x / sr.width) * 100).toFixed(2), b: Math.round(spot.b), z: 100 + Math.round(300 - spot.b), dx: Math.round(dx), dy: Math.round(dy), ms: Math.round(ms),
          p: Math.round(P), r: Math.round(R), d: +rand(0, 0.3).toFixed(2), c: f.c, rc: f.rc, ears: f.ears, landed: false, cheer: false });
      }
      if (g.pops % POPS === 0) { if (run.roundDone()) finale(); else cheer(); }
      redraw();
    };
    const landed = (w, riderEl) => {
      if (!stage.current) return;
      w.landed = true; if (g.cheer) w.cheer = g.cheer; redraw(); sfx.tap();
      later(() => boop(riderEl, 'wiggle', 700), 120); // and waves
    };
    const tapFriend = (e, w, el) => { e.stopPropagation(); if (!w.landed) return; touch(); sfx.tap(); boop(el, 'jump', 480); };
    const fruitIn = (fr) => {
      g.fly = g.fly.filter((x) => x !== fr); g.got.push({ id: fr.id, name: fr.name });
      if (basketRef.current) boop(basketRef.current, 'squish', 260);
      sfx.plunk(); redraw();
    };
    const cheer = () => { // the end of a round (5 and 10 pops): the Wiggles on the hill cheer; the balloons keep coming
      g.hands = 0;
      later(() => {
        sfx.yay(); g.cheer = true; g.ws.forEach((w) => { if (w.landed) w.cheer = true; }); redraw();
        if (stage.current) stage.current.querySelectorAll('.pop-w.landed .pop-rider').forEach((el, i) => later(() => boop(el, 'jump', 480), i * 70));
        later(() => { g.cheer = false; g.ws.forEach((w) => { w.cheer = false; }); redraw(); }, 1300);
      }, PACE.party);
    };
    const finale = () => { // 15 pops: every Wiggle cheers; useRun has ended the run, the shell celebrates and goes home
      g.over = true; clearIdle(); ladder.clear();
      g.fl.forEach((f) => { f.away = true; });
      later(() => { g.fl = []; redraw(); }, 500);
      later(() => { sfx.yay(); setParty((n) => n + 1); g.cheer = 'all'; g.ws.forEach((w) => { w.cheer = 'all'; }); redraw(); }, PACE.party);
    };
    const miss = (e) => { // no wrong tries: a tap on the sky or the hill makes a small ripple
      if (g.over || !stage.current) return;
      const r = stage.current.getBoundingClientRect(), id = uid();
      g.rips.push({ id, x: e.clientX - r.left, y: e.clientY - r.top }); redraw();
      later(() => { g.rips = g.rips.filter((q) => q.id !== id); redraw(); }, 420);
    };

    const showBasket = basketOn();
    return html`<div class="stage pop" ref=${stage} data-pops=${g.pops} data-level=${run.level} onPointerDownCapture=${touch} onPointerDown=${miss}>
      ${g.fl.map((f) => html`<${Floater} key=${f.id} f=${f} onPop=${popIt} onGone=${gone}/>`)}
      <div class="pop-hill" ref=${hillRef}>${HILL}</div>
      ${showBasket && html`<div class="pop-basket" ref=${basketRef}>
        ${g.got.slice(-3).map((q, i) => html`<div class=${'pop-in pop-in' + i} key=${q.id}>${art(q.name)}</div>`)}
        <div class="pop-bk">${art('basket', { c: '#3a9dff' })}</div></div>`}
      ${g.ws.map((w) => html`<${Friend} key=${w.id} w=${w} onLand=${landed} onTap=${tapFriend}/>`)}
      ${g.fly.map((fr) => html`<${FlyFruit} key=${fr.id} fr=${fr} onIn=${fruitIn}/>`)}
      ${g.rips.map((q) => html`<i class="pop-rip" key=${q.id} style=${`left:${q.x}px;top:${q.y}px`}></i>`)}
      ${g.bursts.map((b) => html`<${Burst} key=${b.id} x=${b.x} y=${b.y} c=${b.c}/>`)}
      ${ladder.hand}
      <${Party} n=${party}/>
    </div>`;
  }

  /* island: two balloons rising from a little hill, a Wiggle floating down beside them */
  const mini = () => Mini([[3, 0, 100, html`<svg viewBox="0 0 160 130" aria-hidden="true">
    <g transform="translate(2 -4) scale(1.02)">${artG('balloon', { c: '#ff4d5a' })}</g>
    <g transform="translate(64 16) scale(.84)">${artG('balloon', { c: '#3a9dff' })}</g>
    <g transform="translate(112 2) scale(.46)">${artG('parachute', { c: '#ffd23d', c2: '#fff3dc', rider: '#3fca74', ears: 'bunny' })}</g>
    <path d="M6 130C14 104 44 92 80 92C116 92 146 104 154 130Z" fill="#93d176"/><path d="M14 130C22 110 48 100 80 100C112 100 138 110 146 130Z" fill="#a3dc86"/></svg>`]]);

  registerGame({
    id: 'pop', name: 'Pop!', order: 'Pop!', scene: 'meadow', land: 'grass', replaces: ['balloons', 'bubbles'], hidden: false,
    mini, comp: () => html`<${Pop}/>`,
  });
})();
