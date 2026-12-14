/* src/games/picpuzzle.js: Picture Puzzle (educator.md 3, game 20; release1-plan.md, Engineer C).
   Skill: put parts together to make a whole picture. A picture on the easel in the meadow fell apart; fix it and it
   comes alive. Pictures are composed from the art set: a scene crop plus an animal and objects, with something
   different in each quarter (never one centred face). Drag the pieces from the tray onto the board.
   Levels: L1 2 pieces (left, right) onto a faint copy; L2 3 strips of one standing critter (head, body, legs) onto a
   faint copy; L3 2x2 onto a faint copy; L4 2x2 of one object around its dark silhouette (no faint picture);
   L5 two critters side by side, 6 strips (head, body, legs of each). The tray shows 3 pieces and refills.
   Wrong try: the piece slides to the board edge (not back to the tray) and its own slot pulses.
   Payoff: the seams vanish and the picture comes alive for 2 s (the animal hops and calls, the boat bobs).
   Layout `assemble`: the easel board in the middle, the pieces in a band at the bottom. */
(function () {
  const { html, h, useMemo, useState, useEffect, DropGame, art, artG, artScene, ART, Mini, uid, shuffle, pickNot, sfx, playRec, vehicleSnd, registerGame } = WW;

  const W = 400, H = 300;                       // picture box: 4:3, the shape of the easel's board
  const CROP = '160 60 1280 960';               // a 4:3 window on the 1600x1000 scenes: sky above, ground below
  const INK = '#2b2140', PAPER = '#fffaf3';
  const bgOf = (kind) => { const s = artScene(kind); return s && s.props ? h('svg', { width: W, height: H, viewBox: CROP, preserveAspectRatio: 'xMidYMid slice' }, s.props.children) : html`<rect width=${W} height=${H} fill="#dff1ff"/>`; };
  const obj = (name, cx, cy, size, props) => html`<g transform=${`translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 100})`}>${artG(name, props || {})}</g>`;
  const act = (g) => html`<g class="pz-act">${g}</g>`; // the part that comes alive in the payoff

  // L1 and L3: scenes, one thing per quarter (top-left, top-right, bottom-left, bottom-right); `who` hops and calls
  const SCENES = [
    { bg: 'farm', who: 'cow', rec: 'cow', q: [['bird', 96, 70, 72], ['sun', 304, 72, 92], ['cow', 100, 222, 140], ['hay', 300, 238, 100]] },
    { bg: 'pond', who: 'duck', rec: 'duck', q: [['cloud', 100, 66, 112], ['rainbow', 300, 78, 118], ['duck', 100, 226, 124], ['boat', 300, 230, 122]] },
    { bg: 'meadow', who: 'sheep', rec: 'sheep', q: [['kite', 100, 72, 102], ['butterfly', 300, 72, 84], ['sheep', 100, 224, 132], ['flower', 300, 236, 96]] },
    { bg: 'beach', who: 'dog', rec: 'dog', q: [['bird', 100, 66, 72], ['sun', 300, 70, 92], ['beachball', 100, 240, 94], ['dog', 300, 224, 132]] },
    { bg: 'garden', who: 'chicken', rec: 'chicken', q: [['bee', 96, 70, 70], ['sun', 304, 70, 92], ['flower', 96, 236, 100], ['chicken', 300, 224, 132]] },
    { bg: 'farm', who: 'pig', rec: 'pig', q: [['cloud', 100, 64, 112], ['bird', 300, 70, 72], ['pig', 100, 226, 132], ['basket', 300, 236, 100, { fill: 'apples' }]] },
  ];
  const scenePic = (S) => () => html`${bgOf(S.bg)}${S.q.map(([n, x, y, s, p]) => (n === S.who || n === 'boat' ? act(obj(n, x, y, s, p)) : obj(n, x, y, s, p)))}`;

  // L2 and L5: standing critters (grown-up proportions: head, body and legs are about a third each).
  // Critter units map to the picture with y - 8, so the cuts sit at the neck (136 -> 128) and the hips (235 -> 227).
  const CRIT = [['bear'], ['puppy', 'dog'], ['penguin'], ['monkey'], ['pig', 'pig'], ['kitty', 'cat'], ['mouse'], ['owl', 'owl'], ['lion']];
  const ALIKE = [['kitty', 'lion', 'puppy', 'monkey', 'bear'], ['mouse', 'owl', 'penguin']]; // warm brown or orange coats; grey or dark ones: two of a kind give look-alike strips (qa-r1 E20)
  const CUTS = [0, 128, 227, 300];
  const critterAt = (kind, x0, mood) => { const A = ART(); return A && A.critterG ? html`<g transform=${`translate(${x0} -8)`}>${A.critterG(kind, { size: 'big', mood })}</g>` : obj(kind, x0 + 100, 150, 220); };
  const critterPic = (kinds, done) => () => html`${bgOf('meadow')}${kinds.map((k, i) => act(critterAt(k, kinds.length === 1 ? 100 : i * 200, done ? 'open' : 'happy')))}`;

  // L4: one big object on paper; the board shows its dark silhouette. Objects that fill a 4:3 frame (so every quarter
  // holds a real part of it), with their drawn box in the 100 box measured from the art (x, y, w, h; strokes excluded).
  // The bus and the car are out: their front and back halves look alike, so the quarters were matched by luck (qa-r1 E19).
  const OBJECTS = [['toyTrain', 'train', [3.8, 41.8, 93.4, 54.6]], ['toyTruck', 'car', [3.6, 46.2, 91.1, 48.8]],
    ['teddy', null, [7.5, 6, 85, 90]], ['duckToy', null, [5, 14, 85.6, 72]], ['cake', null, [4, 2, 92, 94]]]; // (the boat left a near-empty quarter)
  const fitted = ([name, , [bx, by, bw, bh]], props) => { // the object's own box centred in the frame, 20 units clear of the edges
    const k = Math.min((W - 40) / bw, (H - 40) / bh);
    return html`<g transform=${`translate(${W / 2 - (bx + bw / 2) * k} ${H / 2 - (by + bh / 2) * k}) scale(${k})`}>${artG(name, props)}</g>`; };
  const objectPic = (O, shadow) => () => html`<rect width=${W} height=${H} fill=${PAPER}/>${shadow ? fitted(O, { shadow: '#5a4d7a' }) : act(fitted(O, {}))}`;

  const QUARTERS = [['tl', 0, 0], ['tr', 200, 0], ['bl', 0, 150], ['br', 200, 150]].map(([key, x, y]) => ({ key, box: [x, y, 200, 150] }));
  const STRIPS = (cols) => cols.flatMap((x, c) => ['head', 'body', 'legs'].map((part, j) => ({ key: part + c, box: [x, CUTS[j], 200, CUTS[j + 1] - CUTS[j]] })));
  const BOX = [[18, 26], [30, 17], [26, 20], [26, 20], [30, 17]]; // tray box per level (vmin): pieces keep their shape inside

  function make(level, prev) {
    let pic, base, slots, statics = [], call, src;
    if (level === 0 || level === 2) {
      const S = src = pickNot(SCENES, prev && prev.src); pic = scenePic(S); call = () => playRec(S.rec);
      slots = level === 0 ? [{ key: 'left', box: [0, 0, 200, 300] }, { key: 'right', box: [200, 0, 200, 300] }] : QUARTERS;
    } else if (level === 1 || level === 4) {
      const n = level === 1 ? 1 : 2, used = prev && prev.src ? [].concat(prev.src) : [];
      let picks = shuffle(CRIT.filter((c) => !used.includes(c))).slice(0, n);
      if (n === 2 && ALIKE.some((a) => a.includes(picks[0][0]) && a.includes(picks[1][0]))) picks = [picks[0], CRIT.find((c) => !used.includes(c) && c !== picks[0] && !ALIKE.some((a) => a.includes(picks[0][0]) && a.includes(c[0])))];
      src = picks;
      pic = critterPic(picks.map((c) => c[0]), false);
      const rec = (picks.find((c) => c[1]) || [])[1]; call = () => (rec ? playRec(rec) : sfx.boing());
      slots = STRIPS(n === 1 ? [100] : [0, 200]);
      if (n === 1) statics = [[0, 0, 100, 300], [300, 0, 100, 300]]; // the meadow beside the critter is not a piece
      pic.done = critterPic(picks.map((c) => c[0]), true);
    } else {
      const O = src = pickNot(OBJECTS, prev && prev.src); pic = objectPic(O, false); base = objectPic(O, true);
      call = () => (O[1] && vehicleSnd[O[1]] ? vehicleSnd[O[1]]() : sfx.sparkle());
      slots = QUARTERS;
    }
    const [bw, bh] = BOX[level];
    const style = `width:clamp(96px,min(${bw}vmin,calc((100vw - 110px) / 3 - 8vmin)),300px);height:clamp(96px,${bh}vmin,240px)`;
    const items = shuffle(slots.map((s, i) => ({ id: uid(), slot: s.key, box: s.box, label: 'piece ' + (i + 1), style })));
    return {
      id: uid(), level, src, pic, base, slots, statics, items,
      targets: slots.map((s) => ({ key: s.key, cap: 1, accepts: (it) => it.slot === s.key })),
      itemView: (it) => Piece(pic, it.box),
      onWrong: (it, t, n, el) => { const p = edgeSpot(it, el); if (bus.pulse) bus.pulse(it.slot); return p ? { rest: p } : undefined; },
      onDone: () => setTimeout(call, 350),
    };
  }
  const bus = {};

  // a tray piece: its part of the picture with an ink edge and a drawn shadow, keeping its shape inside the tray box
  function Piece(pic, [x, y, w, hh]) {
    const sw = Math.max(w, hh) * 0.03, id = 'pzp' + uid();
    return html`<svg class="pz-piece" viewBox=${`${x} ${y} ${w} ${hh}`} preserveAspectRatio="xMidYMid meet">
      <defs><clipPath id=${id}><rect x=${x} y=${y} width=${w} height=${hh}/></clipPath></defs>
      <rect x=${x + sw} y=${y + sw * 1.6} width=${w} height=${hh} fill=${INK} opacity=".18"/>
      <g clip-path=${`url(#${id})`}><rect x=${x} y=${y} width=${w} height=${hh} fill=${PAPER}/>${pic()}</g>
      <rect x=${x} y=${y} width=${w} height=${hh} fill="none" stroke=${INK} stroke-width=${sw} stroke-linejoin="round"/></svg>`;
  }

  // the wrong try: the piece slides to the edge of the board on its slot's side (below the board if there is no room)
  function edgeSpot(it, el) {
    const q = (s) => document.querySelector(s), ew = q('.pz-board'), slot = q(`.pz [data-target="${it.slot}"]`), tray = q('.pz .dtray');
    if (!ew || !el || !slot) return null;
    const E = ew.getBoundingClientRect(), P = el.getBoundingClientRect(), S = slot.getBoundingClientRect(), T = tray ? tray.getBoundingClientRect() : { top: innerHeight };
    const left = S.left + S.width / 2 < E.left + E.width / 2, room = left ? E.left : innerWidth - E.right;
    if (room >= P.width * 0.75) return { x: left ? E.left - P.width / 2 - 8 : E.right + P.width / 2 + 8, y: S.top + S.height / 2 };
    return { x: S.left + S.width / 2, y: Math.min(E.bottom + P.height / 2 - 10, T.top - P.height / 2 - 6) };
  }

  const pct = ([x, y, w, hh]) => `left:${(x / W) * 100}%;top:${(y / H) * 100}%;width:${(w / W) * 100}%;height:${(hh / H) * 100}%`;
  function Board({ round: r, placed, done, tref }) {
    const cid = useMemo(() => 'pzclip' + uid(), []);
    const [pulse, setPulse] = useState(null);
    bus.pulse = (key) => { setPulse(key); setTimeout(() => bus.pulse && setPulse((p) => (p === key ? null : p)), 1300); };
    useEffect(() => () => { bus.pulse = null; }, []);
    const isOn = (s) => r.items.some((i) => i.slot === s.key && placed[i.id] === s.key);
    const shown = r.slots.filter(isOn).map((s) => s.box).concat(r.statics);
    const full = done && r.pic.done ? r.pic.done : r.pic;
    return html`<div class="pz-room"><div class="pz-easel-wrap">
      <svg class="pz-easel" viewBox="9 5 82 68" aria-hidden="true">${artG('easel')}</svg>
      <div class=${'pz-board' + (done ? ' done' : '')}>
        <svg class="pz-pic" viewBox=${`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs><clipPath id=${cid}>${shown.map(([x, y, w, hh]) => html`<rect x=${x} y=${y} width=${w} height=${hh}/>`)}</clipPath></defs>
          ${r.base ? r.base() : html`<g opacity=".3">${r.pic()}</g>`}
          ${done ? full() : shown.length ? html`<g clip-path=${`url(#${cid})`}>${full()}</g>` : null}
          ${!done && r.slots.map((s) => { const [x, y, w, hh] = s.box; return isOn(s)
            ? html`<rect x=${x + 1} y=${y + 1} width=${w - 2} height=${hh - 2} fill="none" stroke="#fff" stroke-width="2.5" opacity=".9"/>`
            : html`<rect x=${x + 3} y=${y + 3} width=${w - 6} height=${hh - 6} rx="6" fill="none" stroke=${INK} stroke-width="3" stroke-dasharray="12 9" opacity=".45"/>`; })}
        </svg>
        ${r.slots.map((s) => html`<div class=${'pz-slot' + (pulse === s.key && !isOn(s) ? ' pulse' : '')} key=${s.key} ref=${tref(s.key)} style=${pct(s.box)}></div>`)}
      </div></div></div>`;
  }

  // island: a 2x2 puzzle of the farm picture with one piece lifted off
  function mini() {
    const S = SCENES[0], pic = scenePic(S);
    return Mini([[0, 0, 100, html`<svg viewBox="-12 -40 424 350">
      <rect x="-6" y="-6" width="412" height="312" rx="10" fill=${PAPER} stroke=${INK} stroke-width="10"/>
      <svg x="0" y="0" width="400" height="300" viewBox="0 0 400 300">${pic()}<rect x="200" y="0" width="200" height="150" fill=${PAPER}/>
        <rect x="203" y="3" width="194" height="144" fill="none" stroke=${INK} stroke-width="5" stroke-dasharray="14 10" opacity=".5"/></svg>
      <g transform="translate(236 -36) rotate(8 100 75)"><rect x="6" y="10" width="200" height="150" fill=${INK} opacity=".18"/>
        <svg width="200" height="150" viewBox="200 0 200 150">${pic()}</svg><rect width="200" height="150" fill="none" stroke=${INK} stroke-width="8"/></g></svg>`]]);
  }

  registerGame({
    id: 'picpuzzle', name: 'Picture Puzzle', order: 'Picture Puzzle', scene: 'meadow', land: 'grass', replaces: ['puzzle'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Board} levels=${5} layout="assemble" cls="pz"/>`,
  });
})();
