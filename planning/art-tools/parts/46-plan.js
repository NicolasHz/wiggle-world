
  /* ================= RELEASE 1 PROPS NAMED IN THE BUILD PLAN ================= */
  // Shape Box pieces: same outlines as the Shape component and the shelf/box holes, no face
  def('shape', 'shapePiece', { type: "'circle' (default) | 'square' | 'triangle' | 'star' | 'heart'", c: 'blue (default) or any colour' }, (p) => {
    const t = SHAPE_D[p.type] ? p.type : 'circle', c = pick(p, 'c', PAL.blue), d = SHAPE_D[t]();
    return P(d, c, { o: [40, 38], k: 0.9, hl: t === 'triangle' ? [41, 40, 3, 9, 28] : t === 'heart' ? [26, 26, 6, 3.4, -40] : [32, 32, 7, 3.6, -40] });
  });
  def('room', 'easel', { board: 'drawing area inside the board: box [17, 13, 66, 50] of the 100 box' }, () => html`<g>
    ${BAR('M50 10L82 90', dk(PAL.wood, 0.12), 5)}${BAR('M50 10L18 90', PAL.wood, 5)}${BAR('M50 10V90', dk(PAL.wood, 0.2), 4)}
    ${P(rr(13, 9, 74, 58, 4), PAL.white, { hl: false, sc: '#e6e0d4', k: 0.97 })}
    ${P(rr(9, 65, 82, 8, 4), PAL.wood, { hl: false })}${P(circ(50, 9, 4), dk(PAL.wood, 0.1), { hl: false })}
  </g>`);
  def('toy', 'xylophone', {}, () => {
    const cols = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.teal, PAL.blue, PAL.purple];
    return html`<g>
      ${P('M6 34L92 44V52L6 46Z', PAL.wood, { hl: false })}${P('M6 70L92 62V70L6 82Z', PAL.wood, { hl: false })}
      ${cols.map((c, i) => { const x = 10 + i * 11.4, h = 56 - i * 4.4, y = 58 - h / 2 + i * 0.6; return P(rr(x, y, 9.4, h, 4), c, { hl: [x + 3, y + 8, 1.4, 4, 0] }, html`${dot(x + 4.7, y + 5, 1.6, '#fff', 0.8)}${dot(x + 4.7, y + h - 5, 1.6, '#fff', 0.8)}`); })}
      ${BAR('M62 91L84 74', PAL.wood, 4)}${P(circ(87, 71, 6.5), PAL.red, { hl: [85, 69, 1.8, 1.2] })}
    </g>`;
  });

  /* ----- Shape Box: a toy box whose front has shape holes, with a lid that flips open -----
     ART.shapeBox(['circle','square','triangle'], { c }) -> { viewBox, slots: [{ id, box, view(), glow() }], lid: { box, view() }, whole({ glow, open, lid }) }
     Slot boxes match the Shape / shapePiece outlines (a piece svg placed on a slot box sits in its hole).
     whole({ open: true }) shows the lid up and the dark opening a Wiggle can jump out of; whole({ lid: false }) leaves the lid
     to be drawn on top from lid.view() so it can be animated (hinge: back edge, centre top of lid.box). */
  function shapeBox(shapes = ['circle', 'square', 'triangle'], o = {}) {
    const n = shapes.length, cw = 112, W = n * cw + 56, H = 236, c = o.c || PAL.red, top = 64;
    const box = (i) => [28 + i * cw + 6, top + 44, 100, 100];
    const hole = (t, i, glow) => { const [x, y] = box(i), d = (SHAPE_D[t] || SHAPE_D.circle)(); return html`<g transform=${`translate(${x} ${y})`}>
      ${glow && html`<path d=${d} fill="none" stroke=${PAL.yellow} stroke-width="16" stroke-linejoin="round" opacity=".85"/>`}
      <path d=${d} fill="#4b3a5e"/><path d=${d} fill="#6b5a80" transform=${about(50, 30, 0.86)}/>
      <path d=${d} fill="none" stroke=${lt(c, 0.55)} stroke-width="7" stroke-linejoin="round"/>
      <path d=${d} fill="none" stroke=${INK} stroke-width=${VW * 0.8} stroke-linejoin="round"/></g>`; };
    const lidView = () => withStroke(VW, () => html`<g>${P(rr(10, top - 22, W - 20, 30, 12), lt(c, 0.12), { hl: [40, top - 15, 30, 3, 0] })}${P(rr(W / 2 - 26, top - 32, 52, 14, 6), PAL.yellow, { hl: false })}</g>`);
    const body = (opt) => withStroke(VW, () => html`<g>
      ${opt.open && html`${P(`M20 ${top}L30 ${top - 60}H${W - 30}L${W - 20} ${top}Z`, lt(c, 0.12), { hl: false }, Q(`M34 ${top - 8}L41 ${top - 50}H${W - 41}L${W - 34} ${top - 8}Z`, dk(c, 0.2)))}${P(ell(W / 2, top + 2, W / 2 - 22, 10), '#4b3a5e', { hl: false })}`}
      ${P(rr(14, top - 4, W - 28, 176, 18), c, { o: [W * 0.3, top + 30], k: 0.96, hl: [36, top + 40, 4, 30, 0] }, html`
        ${Q(rr(14, top - 4, W - 28, 22, 10).d, dk(c, 0.14))}${L(`M14 ${top + 18}H${W - 14}`)}
        ${[[36, top + 158], [W - 36, top + 158]].map(([x, y]) => P(rp(starPts(x, y, 9, 4.2), 1.5), PAL.yellow, { hl: false, w: DW }))}`)}
      ${opt.open && P(rr(26, top - 2, W - 52, 14, 7), '#4b3a5e', { hl: false })}
      ${shapes.map((t, i) => hole(t, i, (opt.glow || []).includes(t)))}
      ${!opt.open && opt.lid !== false && lidView()}</g>`);
    return {
      viewBox: `0 0 ${W} ${H}`,
      slots: shapes.map((t, i) => ({ id: t, box: box(i), view: () => withStroke(VW, () => hole(t, i, false)), glow: () => withStroke(VW, () => hole(t, i, true)) })),
      lid: { box: [4, top - 38, W - 8, 52], view: lidView },
      whole: (opt = {}) => html`<svg class=${'art shapebox' + (opt.cls ? ' ' + opt.cls : '')} viewBox=${`0 0 ${W} ${H}`}>${body(opt)}</svg>`,
    };
  }
