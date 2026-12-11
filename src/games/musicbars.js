/* src/games/musicbars.js: Music Bars (educator.md 3, game 3; release1-plan.md, Engineer C).
   A toy: no levels, no wrong tries, no end; the child leaves with the back button.
   Bunny stands in her nursery (the mint room) beside a big xylophone. Tap a bar, or swipe across the bars, and each bar plays its
   note (low on the left / at the bottom, high on the right / at the top), presses down and sparkles, and Bunny dances.
   The star button plays a short tune while the bars light up one by one (Bunny dances along).
   Replaces the old `music` game (src/app.js Music), keeping its behaviour on the art set and the new chrome. */
(function () {
  const { html, useState, useRef, useEffect, critter, art, Mini, sfx, useTimers, useIdleHint, HintHand, Burst, uid, registerGame } = WW;

  const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]; // C major, one octave
  const COLS = ['#ff4d5a', '#ff9a1f', '#ffd23d', '#3fca74', '#2ec4c4', '#3a9dff', '#9d6bff', '#ff78c4'];
  const TUNE = [0, 0, 4, 4, 5, 5, 4, -1, 3, 3, 2, 2, 1, 1, 0]; // twinkle twinkle, first line (-1 = rest)
  const STEP = 480;
  const dark = (hex, t = 0.16) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
  const DANCE = [ // Bunny's moves, alternating: a hop, a sway left, a hop, a sway right (transform only)
    [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-9%) scale(1.04,.97)' }, { transform: 'translateY(0) scale(.97,1.03)' }, { transform: 'none' }],
    [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg) translateX(-3%)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }],
    [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-9%) scale(1.04,.97)' }, { transform: 'translateY(0) scale(.97,1.03)' }, { transform: 'none' }],
    [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg) translateX(3%)' }, { transform: 'rotate(-3deg)' }, { transform: 'none' }],
  ];
  const PRESS = [{ transform: 'none' }, { transform: 'scale(.95)' }, { transform: 'none' }];

  // the wooden frame under the bars: two rails that follow the bar ends (bars shrink by 6% per note, rails at 18% / 82%)
  const railY = (i, at) => 3 * i + at * (100 - 6 * i); // % of the bar area, bar i (centre at x = (i + .5) / 8)
  const rail = (at, w) => { const a = railY(-0.5, at), b = railY(7.5, at); return `M0 ${a - w}L100 ${b - w}L100 ${b + w}L0 ${a + w}Z`; };
  const Frame = ({ cls, flip }) => html`<svg class=${'mb-frame ' + cls} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <g transform=${flip ? 'translate(0 100) rotate(-90)' : ''}>${[0.18, 0.82].map((at) => html`<path d=${rail(at, 3.2)} fill="#d79a5a" stroke="#2b2140" stroke-width="4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`)}</g></svg>`;

  function MusicBars() {
    const stage = useRef(null), dancer = useRef(null), bars = useRef([]), star = useRef(null), fingers = useRef(new Map()), later = useTimers();
    const [mood, setMood] = useState('happy');
    const [lit, setLit] = useState(-1);
    const [playing, setPlaying] = useState(false);
    const [bursts, setBursts] = useState([]);
    const st = useRef({ step: 0, moodT: 0, touched: false, hands: 0 });
    const hint = useIdleHint(stage, () => { const b = bars.current[3]; return b ? [b, b] : null; }, () => !st.current.touched && st.current.hands < 2, 6000, () => { st.current.hands++; });
    useEffect(() => { hint.arm(); }, []);

    const dance = () => {
      const s = st.current, el = dancer.current;
      if (el && el.animate) el.animate(DANCE[s.step++ % DANCE.length], { duration: 420, easing: 'ease-out' });
      setMood('open'); clearTimeout(s.moodT); s.moodT = setTimeout(() => setMood('happy'), 650);
    };
    useEffect(() => () => clearTimeout(st.current.moodT), []);
    const hit = (i) => {
      const el = bars.current[i]; if (!el) return;
      sfx.note(SCALE[i]);
      if (el.animate) el.animate(PRESS, { duration: 200, easing: 'ease-out' });
      el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 260);
      const r = el.getBoundingClientRect(), port = r.width > r.height, id = uid();
      setBursts((b) => [...b.slice(-6), { id, x: port ? r.right - r.height / 2 : r.left + r.width / 2, y: port ? r.top + r.height / 2 : r.top + r.width / 2, c: COLS[i] }]);
      later(() => setBursts((b) => b.filter((x) => x.id !== id)), 700);
      dance();
    };
    // the bar under a finger: bars are grown by a few px so a tap in a gap still plays the nearest bar
    const barAt = (x, y) => {
      let best = -1, bd = 1e9;
      bars.current.forEach((el, i) => {
        if (!el) return; const r = el.getBoundingClientRect();
        const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy);
        if (d < 14 && d < bd) { bd = d; best = i; }
      });
      return best;
    };
    const down = (e) => { // tap or start of a swipe; several fingers may play at once (it is an instrument)
      e.preventDefault(); st.current.touched = true;
      const i = barAt(e.clientX, e.clientY); fingers.current.set(e.pointerId, i);
      if (i >= 0) hit(i);
    };
    const move = (e) => {
      if (!fingers.current.has(e.pointerId)) return;
      const i = barAt(e.clientX, e.clientY);
      if (i !== fingers.current.get(e.pointerId)) { fingers.current.set(e.pointerId, i); if (i >= 0) hit(i); }
    };
    const up = (e) => { fingers.current.delete(e.pointerId); };
    const playTune = (e) => {
      e.preventDefault(); st.current.touched = true;
      if (star.current && star.current.animate) star.current.animate(PRESS, { duration: 200, easing: 'ease-out' });
      if (playing) return;
      setPlaying(true);
      TUNE.forEach((n, k) => later(() => { if (n >= 0) { hit(n); setLit(n); } else setLit(-1); }, 250 + k * STEP));
      later(() => { setLit(-1); setPlaying(false); }, 250 + TUNE.length * STEP + 250);
    };
    const tapBunny = () => { st.current.touched = true; sfx.wiggle(); dance(); };

    return html`<div class="stage mb" ref=${stage} onPointerDownCapture=${() => hint.arm()}>
      <div class="mb-bunny" ref=${dancer} onPointerDown=${tapBunny}>${critter('bunny', { mood, ground: true })}</div>
      <div class="mb-xylo" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} onLostPointerCapture=${up}>
        <${Frame} cls="land"/><${Frame} cls="port" flip/>
        ${SCALE.map((f, i) => html`<div class=${'mb-bar' + (lit === i ? ' lit' : '')} key=${i} ref=${(el) => { bars.current[i] = el; }}
          style=${`--c:${COLS[i]};--d:${dark(COLS[i])};--i:${i}`} aria-label=${'bar ' + (i + 1)}><i class="mb-hl"></i><i class="mb-nail a"></i><i class="mb-nail b"></i></div>`)}
      </div>
      <button class=${'mb-star' + (playing ? ' on' : '')} ref=${star} aria-label="Play a tune" onPointerDown=${playTune}>${art('star')}</button>
      ${bursts.map((b) => html`<${Burst} key=${b.id} x=${b.x} y=${b.y} c=${b.c}/>`)}
      ${hint.hint && html`<${HintHand} h=${hint.hint} key=${hint.hint.k}/>`}
    </div>`;
  }

  registerGame({
    id: 'musicbars', name: 'Music Bars', order: 'Music Bars', scene: 'nursery', land: 'mint', replaces: ['music'], hidden: false,
    // island: Bunny and her xylophone on the nursery's mint rug
    mini: () => Mini([[-2, -30, 84, art('rug', { c: '#7fd1a8', c2: '#d9f0e3' })], [0, 2, 100, critter('bunny', { mood: 'open' })], [38, 0, 62, art('xylophone')]]),
    comp: MusicBars,
  });
})();
