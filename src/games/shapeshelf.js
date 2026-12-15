/* src/games/shapeshelf.js: Shape Shelf (educator.md 7; release1-plan.md "Shape Shelf"). Replaces Shape Hunt.
   Skill: see the shape inside an everyday thing. Kitty's hall is a mess: her shelf has cubbies shaped like a circle, a square,
   a triangle and a star, and her things lie on the rug. Each thing goes into the cubby with its outline.
   Levels (0-based): 0 circle + square cubbies, a ball and a gift (other round and square things after the first round);
   1 + the triangle cubby and a watermelon slice; 2 three
   cubbies, five things (two cubbies take two); 3 + the star cubby, six things; 4 three cubbies and Kitty's bed: one thing
   (the teddy) fits no cubby and goes on the bed.
   Payoff: Kitty hops down onto the tidy rug and lies down for a nap.
   Engine: DropGame (rows layout). The cubbies are SVG <g> targets laid on ART.shelf's slot boxes; a cubby's hit area is its
   whole compartment (120 x 136 shelf units), so the magnet (0.85 x 136 = 116 units) stays inside the 124-unit pitch.
   Layout is computed in JS (useLay): landscape = Kitty, the bed (top level) and the shelf side by side on the floor, 5vmin inside the screen; portrait = the shelf
   across the screen with Kitty sitting on top of it and the bed below. */
(function () {
  const { h, html, useRef, useMemo, useState, useEffect, useLayoutEffect, useTimers, DropGame, art, artG, critter, ART, Mini, uid, shuffle, sample, pick, boop, placedAt, registerGame } = WW;

  const SETS = { circle: ['ball', 'clock', 'cookie', 'orange'], square: ['gift', 'frame', 'block', 'cushion'],
    triangle: ['watermelon', 'partyHat', 'cheeseWedge', 'pizza'], star: ['starfish', 'starCushion'] };
  const COLS = ['#ff4d5a', '#3a9dff', '#3fca74', '#9d6bff', '#ff9a1f', '#ff78c4'];
  const CW = 124, SH = 196;                      // ART.shelf: cubby pitch and shelf height, in shelf units
  const LEVELS = 5;
  let kitEl = null;                              // Kitty (hops when a thing lands in its cubby)

  const thing = (shape, name) => ({ id: uid(), shape, name, label: name, c: name === 'ball' || name === 'gift' ? pick(COLS) : null });
  function make(level, prev) {
    let shapes, items;
    if (level <= 1) { // the first round of a run is the same known things; after it, one thing from each shape's set (qa-r2 SS1: the shape, not the picture)
      shapes = level <= 0 ? ['circle', 'square'] : ['circle', 'square', 'triangle'];
      const was = prev ? prev.items.map((it) => it.name) : [], first = { circle: 'ball', square: 'gift', triangle: 'watermelon' };
      items = shapes.map((s) => thing(s, prev ? pick(SETS[s].filter((n) => !was.includes(n))) : first[s]));
    }
    else {
      shapes = level === 2 ? ['circle', 'square', 'triangle'] : level === 3 ? ['circle', 'square', 'triangle', 'star'] : sample(['circle', 'square', 'triangle', 'star'], 3);
      const two = sample(shapes, 2);              // these cubbies take two things, the others one
      items = shapes.flatMap((s) => sample(SETS[s], two.includes(s) ? 2 : 1).map((n) => thing(s, n)));
      if (level === 4) items.push({ id: uid(), shape: null, name: 'teddy', label: 'teddy' });
    }
    shapes = shuffle(shapes);
    if (prev && shapes.join() === prev.shapes.join()) shapes = [...shapes.slice(1), shapes[0]]; // a new cubby order every round
    let tray = shuffle(items);
    if (!tray[0].shape) tray = [...tray.slice(1), tray[0]];                                      // the demo never starts with the teddy
    const targets = shapes.map((s) => ({ key: s, accepts: (it) => it.shape === s }));
    if (level === 4) targets.push({ key: 'bed', cap: 1, accepts: (it) => !it.shape });
    return {
      id: uid(), shapes, bed: level === 4, items: tray, targets,
      itemView: (it) => art(it.name, it.c ? { c: it.c } : {}),
      onPlace: () => { if (kitEl) boop(kitEl, 'jump', 420); },
    };
  }

  /* where everything stands inside the targets zone (px); k = px per shelf unit */
  function useLay(ref, n, bed) {
    const [g, setG] = useState(null);
    useLayoutEffect(() => {
      const el = ref.current; if (!el) return;
      const fit = () => {
        const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
        const vm = Math.min(innerWidth, innerHeight) / 100, SW = n * CW + 28, gap = Math.max(14, 3 * vm), bs = bed ? 30 * vm : 0;
        const item = Math.max(96, Math.min(22 * vm, 190));
        let k, kit, shelf, bedAt = null;
        if (innerWidth > innerHeight) {
          // pad keeps the whole group 5vmin inside the screen edge (the zone spans the screen)
          const pad = 5 * vm, inner = W - 2 * pad, tail = bed ? gap + bs : 0, kmin = (26.6 * vm) / 136;
          // Kitty first (40-50vmin tall); she gives up height only when the cubbies would fall under the 26vmin floor
          const kh = Math.min((bed ? 42 : 48) * vm, 0.96 * H, (inner - gap - tail - SW * kmin) * 1.9), kw = (kh * 200) / 304, kpack = kw * 0.8; // Kitty's drawing has empty margins
          k = Math.min((inner - kpack - gap - tail) / SW, (0.92 * H) / SH, (34 * vm) / 136);
          const x0 = pad + (inner - (kpack + gap + SW * k + tail)) / 2;
          kit = { x: x0 - kw * 0.1, y: H - kh, w: kw, h: kh };
          if (bed) bedAt = { x: x0 + kpack + gap, y: H - bs, s: bs };            // the bed stands next to Kitty, the shelf beyond it
          shelf = { x: x0 + kpack + gap + (bed ? bs + gap : 0), y: H - SH * k };
        } else {
          k = Math.min((W - 6 * vm) / SW, (34 * vm) / 136);       // 3vmin of wall on each side, unless that would shrink a cubby under 26vmin
          if (k * 136 < 26.5 * vm) k = Math.min(W / SW, (34 * vm) / 136);
          const sh = SH * k, row = bed ? bs + gap : 0, kh = Math.max(20 * vm, Math.min(42 * vm, H - sh - row - 4 * vm)), kw = (kh * 200) / 304;
          shelf = { x: (W - SW * k) / 2, y: H - row - sh };
          kit = { x: Math.max(0, shelf.x) + 2 * vm, y: shelf.y + 9 * k - kh, w: kw, h: kh };
          if (bed) bedAt = { x: (W - bs) / 2, y: H - bs, s: bs };
        }
        // the nap spot on the rug: the middle of the tray row, below this zone
        const nap = { dx: W / 2 - kit.h * 0.42 - (kit.x + kit.w / 2), dy: H + 2 * vm + item * 0.86 - (kit.y + kit.h) };
        const next = { k, kit, shelf, bedAt, nap, sw: SW * k, sh: SH * k };
        setG((o) => (o && JSON.stringify(o) === JSON.stringify(next) ? o : next));
      };
      fit();
      const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
      if (ro) ro.observe(el); else addEventListener('resize', fit);
      return () => { if (ro) ro.disconnect(); else removeEventListener('resize', fit); };
    }, [n, bed]);
    return g;
  }

  const at = (v, x, y, w, hh) => (v && v.props ? h(v.type, { ...v.props, x, y, width: w, height: hh }) : null); // an art <svg> placed inside another svg
  function Hall({ round: r, placed, done, tref }) {
    const A = ART(), S = useMemo(() => A && A.shelf && A.shelf(r.shapes), [r.id]);
    const zone = useRef(null), g = useLay(zone, r.shapes.length, r.bed), later = useTimers();
    const [nap, setNap] = useState(false);
    useEffect(() => { if (done) later(() => setNap(true), 1250); }, [done]);
    const box = (x, y, w, hh) => `left:${x}px;top:${y}px;width:${w}px;height:${hh}px`;
    const onBed = r.bed && placedAt(r, placed, 'bed')[0];
    return html`<div class="shf-zone" ref=${zone}>${S && g && html`
      <svg class="shf-shelf" viewBox=${S.viewBox} style=${box(g.shelf.x, g.shelf.y, g.sw, g.sh)}>
        ${at(S.whole(), 0, 0, r.shapes.length * CW + 28, SH)}
        ${S.slots.map((s) => { const [x, y] = s.box, inside = placedAt(r, placed, s.id);
          return html`<g class="shf-slot" ref=${tref(s.id)}>
            <rect x=${x - 6} y=${y - 8} width="120" height="136" fill="#000" opacity="0"/>
            <g class="shf-glow">${s.glow()}</g>
            ${inside.map((it, i) => html`<g key=${it.id} transform=${`translate(${x} ${y})`}>
              <g class=${'shf-in' + (i < inside.length - 1 ? ' back' : '')}>${artG(it.name, it.c ? { c: it.c } : {})}</g></g>`)}
          </g>`; })}
      </svg>
      ${g.bedAt && html`<div class="shf-bed" ref=${tref('bed')} style=${box(g.bedAt.x, g.bedAt.y, g.bedAt.s, g.bedAt.s)}>${art('bed', { c: '#ff78c4' })}
        ${onBed && html`<div class="shf-teddy">${art('teddy')}</div>`}</div>`}
      <div class=${'shf-kit' + (done ? ' done' : '')} style=${box(g.kit.x, g.kit.y, g.kit.w, g.kit.h) + `;--dx:${g.nap.dx.toFixed(1)}px;--dy:${g.nap.dy.toFixed(1)}px`}>
        <div class="shf-kitin" ref=${(el) => { kitEl = el; }}>${critter('kitty', { mood: nap ? 'sleepy' : done ? 'happy' : 'waiting' })}</div></div>`}</div>`;
  }

  /* island: Kitty beside her shelf, a ball in the round cubby */
  function mini() {
    const A = ART(); if (!A || !A.shelf) return null;
    const S = A.shelf(['circle', 'square']), [bx, by] = S.slots[0].box;
    return Mini([[0, 0, 96, html`<svg viewBox="0 0 424 232">
      ${at(S.whole(), 148, 36, 276, 196)}${at(art('ball', { c: '#ff4d5a' }), 148 + bx, 36 + by, 100, 100)}
      ${at(critter('kitty', { mood: 'happy' }), 0, 0, 152, 231)}</svg>`]]);
  }

  registerGame({
    id: 'shapeshelf', name: 'Shape Shelf', order: 'Shape Shelf', replaces: ['shapehunt'], scene: 'hall', land: 'mint', hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Hall} levels=${LEVELS} layout="rows" cls="shf"/>`,
  });
})();
