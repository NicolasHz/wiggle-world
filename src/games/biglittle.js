/* src/games/biglittle.js: Big and Little (educator.md 3, game 10; release1-plan.md, Engineer C).
   Skill: big goes with big, little with little. It is snowing; Big Bear and Little Bunny each need their own hat,
   scarf and boots from the coat rack by the door. Drag a piece of clothing onto an animal (the whole animal is the
   target); each animal shows a faint outline where its things go.
   Levels: L1 hats only (2 items); L2 hat + scarf (4); L3 hat + scarf + boots (6); L4 as L3, but the animals swap
   sides every round and the little things are closer in size (72% instead of 52%).
   Right: the item goes on and the animal twirls. Wrong (the one game where the error is shown): the item is tried on
   for 1 s (a big hat over Bunny's eyes, a little hat perched on Bear), both giggle, then it slides back to the rack.
   Payoff: the door opens onto the snow and both walk out. Layout `pair`: animals left and centre, rack at the right. */
(function () {
  const { html, h, useState, useRef, useEffect, useLayoutEffect, useMemo, DropGame, art, artG, critter, artScene, Mini, uid, shuffle, sample, pick, playSfx, registerGame } = WW;

  const KINDS = [{ k: 'hat', n: 'beanie', at: 0.25 }, { k: 'scarf', n: 'scarf', at: 0.55 }, { k: 'boots', n: 'boots', at: 0.9 }];
  const PER_LEVEL = [1, 2, 3, 3];                 // kinds of clothing per level
  const LITTLE = [0.52, 0.52, 0.52, 0.72];        // little item size in the rack (big = 1); L4: closer sizes
  const COLS = ['#ff4d5a', '#ff9a1f', '#ffd23d', '#3fca74', '#2ec4c4', '#3a9dff', '#9d6bff', '#ff78c4'];
  const WHO = { big: 'bear', little: 'bunny' };
  const ARCH = 'M18 92V42Q18 8 50 8Q82 8 82 42V92Z'; // the door's opening (art door, 100 box), cut at the sill
  const bus = {};                                  // round hooks -> the mounted scene (one game on screen at a time)

  function make(level, prev) {
    const kinds = shuffle(KINDS.slice(0, PER_LEVEL[level]));
    const used = prev ? prev.items.map((i) => i.c) : [];
    const fresh = COLS.filter((c) => !used.includes(c)), cols = sample(fresh.length >= kinds.length ? fresh : COLS, kinds.length);
    const items = [];
    kinds.forEach((K, j) => {
      const c = cols[j], c2 = pick(['#fff3dc', '#ffd23d', '#fffaf3']), pat = K.k === 'hat' ? pick(['plain', 'stripes', 'dots']) : undefined;
      shuffle(['big', 'little']).forEach((size) => items.push({ id: uid(), k: K.k, n: K.n, at: K.at, size, c, c2: c2 === c ? '#fff3dc' : c2, pat, label: size + ' ' + K.k }));
    });
    const flip = level >= 3 ? !(prev && prev.flip) : false; // L4: little on the left in the first round, then swap
    const cap = kinds.length;
    return {
      id: uid(), level, kinds, flip, items,
      targets: [{ key: 'big', cap, accepts: (it) => it.size === 'big' }, { key: 'little', cap, accepts: (it) => it.size === 'little' }],
      itemView: (it) => html`<span class=${'bl-z' + (level >= 3 ? ' near' : '')}>${art(it.n, { size: it.size === 'big' ? 1 : LITTLE[level], c: it.c, c2: it.c2, pat: it.pat })}</span>`,
      onPlace: (it, t) => bus.twirl && bus.twirl(t.key),
      // the try-on lasts 1 s; holdMs makes the ladder (right animal wiggles, hand on the 2nd try) start after it
      onWrong: (it, t, n, el) => { const p = bus.wearAt && bus.wearAt(t.key, it.at); return p ? { to: p, then: () => tryOn(it, t.key, el), holdMs: 1000 } : undefined; },
      onDone: () => bus.out && bus.out(),
    };
  }

  // the wrong try: the item is worn by the wrong animal for 1 s (drawn too big or too small), both giggle, then it
  // reappears there and springs back to its place on the rack
  function tryOn(it, key, el) {
    if (el) { el.style.visibility = 'hidden'; el._gliding = true; }
    if (bus.tryOn) bus.tryOn(key, it);
    playSfx('wiggle', 1.55, 0.5); playSfx('wiggle', 1.75, 0.45, 0.2); // a soft "hee-hee"
    setTimeout(() => {
      if (bus.tryOn) bus.tryOn(null);
      if (!el || !el.isConnected) return;
      el.style.visibility = ''; el._rest = null;
      el.style.transition = 'transform 450ms cubic-bezier(.3,1.6,.5,1)'; el.style.transform = '';
      setTimeout(() => { el._gliding = false; el.style.zIndex = ''; }, 460);
    }, 1000);
  }

  const TWIRL = [{ transform: 'none' }, { transform: 'translateY(-5%) scaleX(.15)' }, { transform: 'translateY(-7%) scaleX(-1)' }, { transform: 'translateY(-5%) scaleX(.15)' }, { transform: 'none' }];
  const GIGGLE = [{ transform: 'none' }, { transform: 'translateY(-3%) rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'translateY(-2%) rotate(-3deg)' }, { transform: 'none' }];

  // the coat rack: the art's top (knob and hooks) and feet at their own shape, the pole between them stretched to fit
  const RackPart = ({ y0, y1, cls }) => html`<svg class=${'bl-rk ' + cls} viewBox=${`0 ${y0} 100 ${y1 - y0}`} preserveAspectRatio=${cls === 'mid' ? 'none' : 'xMidYMid meet'} aria-hidden="true">${artG('coatRack')}</svg>`;
  const Rack = () => html`<div class="bl-rack" aria-hidden="true"><${RackPart} y0=${0} y1=${52} cls="top"/><${RackPart} y0=${52} y1=${76} cls="mid"/><${RackPart} y0=${76} y1=${100} cls="foot"/></div>`;

  // the door on the back wall; open, it shows the snowy outdoors (the art set's snowy scene, clipped to the arch)
  function Door({ open }) {
    const cid = useMemo(() => 'blarch' + uid(), []);
    const snow = useMemo(() => { const s = artScene('snowy'); return s && s.props ? s.props.children : null; }, []);
    if (!open) return html`<svg class="bl-doorsvg" viewBox="0 0 100 100">${artG('door', { c: '#f3d9b8' })}</svg>`;
    return html`<svg class="bl-doorsvg" viewBox="0 0 100 100">
      <defs><clipPath id=${cid}><path d=${ARCH}/></clipPath></defs>
      ${artG('door', { c: '#f3d9b8', open: true })}
      <g clip-path=${`url(#${cid})`}>${h('svg', { x: 18, y: 8, width: 64, height: 84, viewBox: '420 240 760 760', preserveAspectRatio: 'xMidYMax slice' }, snow)}</g>
      <path d=${ARCH} fill="none" stroke="#2b2140" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
  }

  function Room({ round, placed, done, tref }) {
    const [trying, setTrying] = useState(null);
    const [out, setOut] = useState(false);
    const els = useRef({}), door = useRef(null);
    bus.tryOn = (key, it) => setTrying(key ? { key, it } : null);
    bus.out = () => setOut(true);
    bus.wearAt = (key, at) => { const el = els.current[key]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * at }; };
    bus.twirl = (key) => { const el = els.current[key]; if (el && el.animate) el.animate(TWIRL, { duration: 560, easing: 'ease-in-out' }); };
    useEffect(() => () => { ['tryOn', 'out', 'wearAt', 'twirl'].forEach((k) => { bus[k] = null; }); }, []);
    useEffect(() => { // both giggle while something is tried on
      if (!trying) return;
      Object.values(els.current).forEach((el, i) => el && el.animate && el.animate(GIGGLE, { duration: 520, delay: i * 90, easing: 'ease-in-out' }));
    }, [trying]);
    useLayoutEffect(() => { // payoff: the door opens, the two walk out into the snow (within the 2.5 s round pause)
      if (!out || !door.current) return;
      const d = door.current.getBoundingClientRect(), dx = d.left + d.width / 2, dy = d.top + d.height * 0.9;
      Object.values(els.current).forEach((el, i) => {
        if (!el || !el.animate) return;
        const r = el.getBoundingClientRect(), tx = dx - (r.left + r.width / 2), ty = dy - r.bottom;
        el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-6%)', opacity: 1, offset: 0.12 }, { transform: 'none', opacity: 1, offset: 0.24 },
          { transform: `translate(${tx * 0.8}px,${ty * 0.8}px) scale(.5)`, opacity: 1, offset: 0.78 }, { transform: `translate(${tx}px,${ty}px) scale(.38)`, opacity: 0 }],
        { duration: 1700, delay: 150 + i * 150, easing: 'ease-in-out', fill: 'forwards' });
      });
    }, [out]);
    const worn = (key) => round.kinds.map((K) => {
      const it = round.items.find((i) => i.k === K.k && i.size === key);
      if (trying && trying.key === key && trying.it.k === K.k) return { n: K.n, size: trying.it.size, c: it.c, c2: it.c2, pat: it.pat };
      return { n: K.n, size: key, c: it.c, c2: it.c2, pat: it.pat, ghost: placed[it.id] !== key };
    });
    const mood = () => (done ? 'open' : 'happy');
    const who = (key) => html`<div class=${'bl-who ' + key + (trying && trying.key === key ? ' trying' : '')} key=${key} ref=${(el) => { els.current[key] = el; tref(key)(el); }}>
      ${critter(WHO[key], { size: key, mood: mood(key), worn: worn(key), ground: true })}</div>`;
    const [a, b] = round.flip ? ['little', 'big'] : ['big', 'little'];
    return html`<div class=${'bl-room' + (round.flip ? ' flip' : '')}>
      <svg class="bl-wall" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g transform="translate(882 78) scale(3.66)">${artG('window', { weather: 'snow' })}</g></svg>
      <${Rack}/>
      <div class="bl-row">${who(a)}<div class=${'bl-door' + (out ? ' open' : '')} ref=${door}><${Door} open=${out}/></div>${who(b)}</div>
    </div>`;
  }

  registerGame({
    id: 'biglittle', name: 'Big and Little', order: 'Big and Little', scene: 'kidsroom', land: 'candy', hidden: false,
    // island: Big Bear and Little Bunny in matching hats on the kids' room's lilac rug, the snowy window behind them
    mini: () => Mini([[58, 52, 44, art('window', { weather: 'snow' })], [-2, -30, 84, art('rug', { c: '#b993e6', c2: '#e9ddf5' })],
      [0, 0, 100, critter('bear', { size: 'big', mood: 'happy', worn: [{ n: 'beanie', size: 'big', c: '#3a9dff' }] })],
      [50, 0, 68, critter('bunny', { size: 'little', mood: 'open', worn: [{ n: 'beanie', size: 'little', c: '#3a9dff' }] })]]),
    comp: () => html`<${DropGame} make=${make} Scene=${Room} levels=${4} layout="pair" cls="bl"/>`,
  });
})();
