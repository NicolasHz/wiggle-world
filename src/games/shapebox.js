/* src/games/shapebox.js: Shape Box (educator.md 6; release1-plan.md "Engineer A").
   A Wiggle lives in the toy box and holds the lid up with its head. Shape pieces lie on the rug; each goes into the hole of
   the same shape on the box front. When all are in, the lid flips open and the Wiggle jumps out and waves.
   Levels (0-based): 0 circle + square; 1 + triangle; 2 three pieces, one a star or a heart; 3 four holes, all pieces one colour.
   Engine: DropGame (rows layout). The holes are SVG <g> targets laid exactly on ART.shapeBox's slot boxes. Each hole's hit
   area is 112 x 124 box units: the engine's magnet reaches 0.85 x a target's largest side (105 units), less than the
   112-unit hole pitch, so a piece dropped on a neighbouring hole is a wrong try, not pulled into the right hole. */
(function () {
  const { h, html, useRef, useMemo, useState, useLayoutEffect, DropGame, art, artG, ART, Mini, uid, shuffle, sample, pick, boop, playSfx, registerGame } = WW;

  const BOX_C = '#ff4d5a';                                                            // the toy box (art palette red)
  const PIECE_C = ['#ffd23d', '#3fca74', '#3a9dff', '#9d6bff', '#ff78c4', '#ff9a1f']; // pieces never share the box's red
  const WIG = { c: '#ffd23d', ears: 'round' };                                        // the Wiggle who lives in the box
  const HEAD = 70;                     // room above the box drawing (box units) for the Wiggle, the propped lid and the jump
  const WIG_S = 100, WIG_Y = -24;      // Wiggle size and top in box units: eyes and smile just above the rim (y 60)
  const LID_UP = -68;                  // the lid rests on the Wiggle's head

  function shapesFor(level) {
    if (level <= 0) return ['circle', 'square'];
    if (level === 1) return ['circle', 'square', 'triangle'];
    if (level === 2) return [pick(['star', 'heart']), ...sample(['circle', 'square', 'triangle'], 2)];
    return [pick(['star', 'heart']), 'circle', 'square', 'triangle'];
  }
  let wigEl = null; // the peeking Wiggle (hops when it catches a piece)
  function make(level, prev) {
    let shapes = shuffle(shapesFor(level));
    if (prev && shapes.join() === prev.shapes.join()) shapes = [...shapes.slice(1), shapes[0]]; // a new hole order every round
    const one = level >= 3 ? pick(PIECE_C) : null, cols = shuffle(PIECE_C);
    return {
      id: uid(), shapes,
      items: shuffle(shapes.map((t, i) => ({ id: uid(), t, c: one || cols[i], label: t }))),
      targets: shapes.map((t) => ({ key: t, cap: 1, accepts: (it) => it.t === t })),
      itemView: (it) => art('shapePiece', { type: it.t, c: it.c }),
      onPlace: () => { if (wigEl) boop(wigEl, 'jump', 420); },      // the Wiggle inside catches it
      onDone: () => playSfx('wiggle', 1.25, 0.55, 0.3),                // boing as the Wiggle jumps out (yay plays now)
    };
  }

  /* largest w x h box that fits the element. Landscape: at most 86% of its width, so the outer strips stay scenery.
     Portrait: the drawing's transparent side margins (`side` units each) may overflow, so the box body spans the width. */
  function useFit(ref, w, h, side) {
    const [s, setS] = useState(null);
    useLayoutEffect(() => {
      const el = ref.current; if (!el) return;
      const fit = () => {
        const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
        const k = Math.min(W > H ? 0.86 * W / w : (W >= 600 ? 0.92 : 1) * W / (w - 2 * side), H / h); // portrait: phones use the full width (the holes need it), tablets keep a margin (qa-r2 V3)
        setS((o) => (o && Math.abs(o.k - k) < 1e-3 ? o : { k, w: w * k, h: h * k }));
      };
      fit();
      const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
      if (ro) ro.observe(el); else addEventListener('resize', fit);
      return () => { if (ro) ro.disconnect(); else removeEventListener('resize', fit); };
    }, [w, h]);
    return s;
  }

  function BoxScene({ round, placed, done, tref }) {
    const A = ART(), B = useMemo(() => A && A.shapeBox && A.shapeBox(round.shapes, { c: BOX_C }), [round.id]);
    const zone = useRef(null);
    const W = B ? +B.viewBox.split(' ')[2] : 1, H = B ? +B.viewBox.split(' ')[3] : 1, TH = H + HEAD;
    const fit = useFit(zone, W, TH, 14);
    const vb = `0 ${-HEAD} ${W} ${TH}`, pc = (v, of) => (v / of) * 100 + '%';
    const lidBox = B ? B.lid.box : [0, 0, 0, 0]; // [x, y, w, h]; the lid flips about its left end
    const inHole = (key) => round.items.find((i) => placed[i.id] === key);
    return html`<div class="sbx-zone" ref=${zone}>${B && fit && html`
      <div class=${'sbx-box' + (done ? ' done' : '')} style=${`width:${fit.w}px;height:${fit.h}px`}>
        <div class="sbx-open" style=${`top:${pc(HEAD, TH)};height:${pc(H, TH)}`}>${B.whole({ open: true })}</div>
        <div class="sbx-wig" ref=${(el) => { wigEl = el; }}
          style=${`left:${pc((W - WIG_S) / 2, W)};top:${pc(WIG_Y + HEAD, TH)};width:${pc(WIG_S, W)};height:${pc(WIG_S, TH)}`}>
          <div class="sbx-wigin">${A.wiggle(WIG.c, { ears: WIG.ears, mood: done ? 'open' : 'happy' })}</div></div>
        <div class="sbx-body" style=${`top:${pc(HEAD, TH)};height:${pc(H, TH)}`}>${B.whole({ lid: false })}</div>
        <svg class="sbx-lid" viewBox=${vb} style=${`--lx:${pc(lidBox[0] + 6, W)};--ly:${pc(lidBox[1] + lidBox[3] + HEAD, TH)};--up:${pc(LID_UP, TH)}`}>
          ${B.lid.view()}</svg>
        <svg class="sbx-slots" viewBox=${vb}>${B.slots.map((s) => { const [x, y] = s.box, it = inHole(s.id);
          return html`<g class="sbx-slot" ref=${tref(s.id)}>
            <rect x=${x - 6} y=${y - 12} width="112" height="124" fill="#000" opacity="0"/>
            <rect class="sbx-patch" x=${x + 1} y=${y + 3} width="98" height="96" rx="16" fill=${BOX_C}/>
            <g class="sbx-hole">${s.view()}</g><g class="sbx-glow">${s.glow()}</g>
            ${it && html`<g class="sbx-in" transform=${`translate(${x} ${y})`}><g class="sbx-drop">${artG('shapePiece', { type: it.t, c: it.c })}</g></g>`}
          </g>`; })}</svg>
      </div>`}</div>`;
  }

  /* island: the toy box with the Wiggle peeking out under the lid, and a circle piece on the rug (one svg; `at` places an
     art <svg> inside it by giving it x, y, width and height) */
  const at = (v, x, y, w, hh) => (v && v.props ? h(v.type, { ...v.props, x, y, width: w, height: hh }) : null);
  function mini() {
    const A = ART(); if (!A || !A.shapeBox) return null;
    const B = A.shapeBox(['circle', 'square'], { c: BOX_C });
    return Mini([[4, 0, 100, html`<svg viewBox="-4 -44 334 286">
      ${at(A.wiggle(WIG.c, { ears: WIG.ears, mood: 'happy' }), 90, WIG_Y, WIG_S, WIG_S)}
      ${at(B.whole({ lid: false }), 0, 0, 280, 236)}
      <g transform=${`translate(0 ${LID_UP}) rotate(-3 16 72)`}>${B.lid.view()}</g>
      ${at(art('shapePiece', { type: 'circle', c: '#3a9dff' }), 236, 150, 92, 92)}
    </svg>`]]);
  }

  registerGame({
    id: 'shapebox', name: 'Shape Box', order: 'Shape Box', replaces: ['sorter'], scene: 'bedroom', land: 'sand', hidden: false,
    mini,
    comp: () => html`<${DropGame} make=${make} Scene=${BoxScene} levels=${4} layout="rows" cls="sbx"/>`,
  });
})();
