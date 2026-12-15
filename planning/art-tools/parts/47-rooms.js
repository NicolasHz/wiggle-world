
  /* ================= ROOM ITEMS AND GAME PROPS ================= */
  def('room', 'coatRack', { hooks: 'hook tips in the 100 box: [24,20] [76,20] [28,40] [72,40]' }, () => html`<g>
    ${BAR('M46 26Q28 28 24 20M54 26Q72 28 76 20M46 44Q32 46 28 40M54 44Q68 46 72 40', '#b9c2d6', 4.5)}
    ${[[24, 20], [76, 20], [28, 40], [72, 40]].map(([x, y]) => P(circ(x, y - 2, 4), '#b9c2d6', { hl: false }))}
    ${BAR('M50 80L25 90M50 80L75 90', dk(PAL.wood, 0.1), 7)}
    ${P(rr(43, 13, 14, 75, 6), PAL.wood, { hl: [47, 30, 1.6, 12, 0] })}
    ${P(circ(50, 11, 7), dk(PAL.wood, 0.1), { hl: [47.8, 8.8, 1.8, 1.3] })}
  </g>`);
  def('room', 'bed', { c: 'blue (default) blanket' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${P(rr(14, 80, 7, 14, 3), dk(PAL.wood, 0.25), { hl: false })}${P(rr(80, 80, 7, 14, 3), dk(PAL.wood, 0.25), { hl: false })}
      ${P(rr(4, 28, 16, 66, 7), PAL.wood, { hl: [9, 38, 1.6, 9, 0] })}${P(circ(12, 26, 6), dk(PAL.wood, 0.1), { hl: false })}
      ${P(rr(12, 58, 82, 24, 8), '#fffaf3', { hl: false, sc: '#e6e0d4' })}
      ${P(ell(30, 54, 15, 9), '#fffaf3', { sc: '#e6e0d4', hl: [26, 50, 4, 2] })}
      ${P('M40 56Q66 50 92 56Q98 58 96 66V82Q96 86 92 86H44Q38 86 38 80V62Q38 57 40 56Z', c, { o: [56, 60], hl: [50, 60, 9, 2, -4] }, html`${dotsIn([[54, 70], [70, 66], [84, 72], [62, 80], [80, 81]], 2.8, lt(c, 0.6))}${L('M44 62Q66 58 92 62', DW, '#fff', 0.5)}`)}
      ${P(rr(84, 46, 12, 48, 6), PAL.wood, { hl: false })}
    </g>`;
  });
  def('room', 'rug', { c: 'pink (default)', c2: 'ring colour' }, (p) => {
    const c = pick(p, 'c', '#ff9cc4'), c2 = pick(p, 'c2', '#8fdada');
    return html`<g>
      ${L('M6 58H3M6 64H3M6 70H3M94 58H97M94 64H97M94 70H97', SW * 0.8, INK, 0.8)}
      ${P(ell(50, 64, 44, 22), c, { o: [40, 56], hl: false, k: 0.95 }, html`${Q(ell(50, 64, 35, 16.5), c2)}${Q(ell(50, 64, 28.5, 12.8), lt(c, 0.5))}${Q(ell(50, 64, 17, 7), c2)}${L(ell(50, 64, 39.5, 19.5).d, DW, '#fff', 0.7)}`)}
    </g>`;
  });
  def('room', 'picnicBlanket', { c: 'red (default) checks' }, (p) => {
    const c = pick(p, 'c', PAL.red), TL = [16, 44], TR = [84, 44], BR = [98, 88], BL = [2, 88];
    const pt = (u, v) => [TL[0] + (TR[0] - TL[0]) * u + ((BL[0] + (BR[0] - BL[0]) * u) - (TL[0] + (TR[0] - TL[0]) * u)) * v, TL[1] + (BL[1] - TL[1]) * v];
    const cells = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) { const a = pt(i / 5, j / 4), b = pt((i + 1) / 5, j / 4), cc = pt((i + 1) / 5, (j + 1) / 4), d = pt(i / 5, (j + 1) / 4); cells.push(Q(`M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}L${f(cc[0])} ${f(cc[1])}L${f(d[0])} ${f(d[1])}Z`, c)); }
    return html`${P(`M${TL}L${TR}L${BR}L${BL}Z`.replace(/,/g, ' '), '#fffaf3', { hl: false, flat: true }, cells)}${P('M2 88L98 88L96 94H4Z', dk(c, 0.2), { hl: false })}${K(`M${TL[0]} ${TL[1]}L${TR[0]} ${TR[1]}L${BR[0]} ${BR[1]}L${BL[0]} ${BL[1]}Z`)}`;
  });
  def('room', 'toolbox', { c: 'red (default)' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      <g transform=${rot(-14, 30, 44)}>${P(rr(25, 20, 9, 44, 4), PAL.wood, { hl: false })}${P(rr(13, 11, 34, 13, 5), '#8d8aa3', { hl: [20, 14, 6, 1.6, 0] })}</g>
      <g transform=${rot(14, 70, 40)}>${P('M65 64V26Q58 22 58 14Q58 8 63 6L64 15H72L73 6Q78 8 78 14Q78 22 71 26V64Z', '#c7cfe0', { hl: false, sc: '#a9b3c9' })}</g>
      ${P('M6 46H94L88 90Q87 94 82 94H18Q13 94 12 90Z', c, { o: [34, 56], hl: [18, 58, 8, 2.4, 0] }, html`${Q('M8 46H92L91 54H9Z', dk(c, 0.16))}${L('M9 54H91')}${F(rr(42, 64, 16, 9, 3), '#c7cfe0', DW)}`)}
      ${BAR('M12 46V36H88V46', '#8d8aa3', 5)}
    </g>`;
  });
  def('pond', 'pondNet', { c: 'yellow (default) rim' }, (p) => {
    const c = pick(p, 'c', PAL.yellow);
    return html`<g>
      ${BAR('M89 91L56 50', PAL.wood, 7)}
      ${P('M10 34Q14 76 36 80Q58 80 60 38Z', '#e6f7ff', { hl: false, sc: '#cfe8f8' }, L('M16 44L44 78M26 40L54 72M38 38L58 58M14 56L30 40M18 68L42 42M28 78L56 46M44 78L58 62', DW * 0.8, '#7fb2d6', 0.9))}
      ${BAR('M8 34A27 16 0 1 1 62 34A27 16 0 1 1 8 34Z', c, 5)}
    </g>`;
  });
  // big flat lily pad lying on the water (3/4 view like plate side) with one pink flower; room on top for a duck and a frog
  def('pond', 'lilyPad', { c: 'green (default) pad' }, (p) => {
    const c = pick(p, 'c', '#3fb566'), rim = dk(c, 0.2), vn = dk(c, 0.3);
    const ray = (a) => { const r = a * Math.PI / 180; return `M50 58L${f(50 + 39 * Math.cos(r))} ${f(58 + 18.5 * Math.sin(r))}`; };
    return html`<g>
      ${P('M4 58Q5 78 50 86Q95 78 96 58Z', rim, { o: [30, 64], hl: false })}
      ${P('M50 58L81 41.6A46 22 0 1 0 95.4 53.2Z', c, { o: [32, 46], k: 0.9, hl: [64, 66, 9, 2.4, -6] },
        L([160, 205, 250, 295, 20, 60, 100, 130].map(ray).join(''), DW * 0.85, vn, 0.5))}
      ${P('M24 54C14 53 11 44 12 38C19 40 25 46 24 54Z', '#f2679a', { o: [18, 48], hl: false, w: DW })}
      ${P('M24 54C34 53 37 44 36 38C29 40 23 46 24 54Z', '#f2679a', { o: [30, 48], hl: false, w: DW })}
      ${P('M24 55C17 49 17 39 24 31C31 39 31 49 24 55Z', '#ff9ec4', { o: [21, 46], hl: false, w: DW })}
      ${dot(24, 53, 2.4, PAL.yellow)}
    </g>`;
  });
  def('room', 'window', { weather: "'sun' (default) | 'snow' | 'night'" }, (p) => {
    const w = p.weather || 'sun', sky = w === 'night' ? '#2f3b78' : w === 'snow' ? '#c9d6ea' : '#9fd8ff';
    let view;
    if (w === 'night') view = html`${P('M66 24A12 12 0 1 0 72 46A10 10 0 1 1 66 24Z', '#fff3a8', { hl: false, w: DW })}${[[26, 28], [40, 22], [30, 44], [56, 58], [72, 66], [24, 66]].map(([x, y]) => P(rp(starPts(x, y, 4, 1.8), 0.6), PAL.yellow, { hl: false, w: DW * 0.6 }))}`;
    else if (w === 'snow') view = html`${Q('M16 72Q36 64 54 70Q70 64 84 70V84H16Z', '#fffaf3')}${L('M16 72Q36 64 54 70Q70 64 84 70', DW, INK, 0.4)}${[[24, 24], [40, 34], [60, 22], [74, 38], [30, 52], [52, 50], [70, 56], [44, 62]].map(([x, y]) => dot(x, y, 2.6, '#fff'))}`;
    else view = html`${P(circ(67, 31, 9), PAL.yellow, { hl: false, w: DW })}${P('M21 74Q20 66 27 66Q30 60 36 63Q42 63 42 69Q45 74 40 76H24Q21 76 21 74Z', '#fffaf3', { hl: false, w: DW })}`;
    return html`<g>
      ${P(rr(8, 8, 84, 84, 6), PAL.white, { hl: false, sc: '#e6e0d4' }, html`${F(rr(16, 16, 68, 68, 3), sky, DW)}${view}`)}
      ${P(rr(47, 15, 6, 70, 2), PAL.white, { hl: false, sc: '#e6e0d4', w: DW })}${P(rr(15, 47, 70, 6, 2), PAL.white, { hl: false, sc: '#e6e0d4', w: DW })}
      ${P(rr(3, 86, 94, 9, 4), PAL.wood, { hl: false })}
    </g>`;
  });
  def('shape', 'block', { c: 'blue (default) or any colour', c2: 'flower colour' }, (p) => {
    const c = pick(p, 'c', PAL.blue), c2 = pick(p, 'c2', PAL.yellow);
    return P(rr(10, 12, 80, 80, 12), c, { o: [34, 34], k: 0.92, hl: [24, 24, 8, 3, -35] }, html`
      ${Q(rr(20, 22, 60, 60, 8).d, lt(c, 0.25))}${L(rr(20, 22, 60, 60, 8).d, DW, dk(c, 0.3), 0.6)}
      ${[0, 90, 180, 270].map((a) => html`<ellipse cx="50" cy="43" rx="6" ry="8" fill=${c2} stroke=${INK} stroke-width=${DW} transform=${rot(a, 50, 52)}/>`)}${F(circ(50, 52, 5), PAL.orange, DW)}`);
  });
  def('game', 'parachute', { c: 'red (default)', c2: 'second panel colour', rider: 'Wiggle colour, or omit for none' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = pick(p, 'c2', PAL.yellow);
    return html`<g>
      ${L('M10 44L50 74M30 44L50 74M70 44L50 74M90 44L50 74', DW * 0.8, INK, 0.8)}
      ${P('M8 44C8 18 28 6 50 6C72 6 92 18 92 44Q81 37 70 44Q60 37 50 44Q40 37 30 44Q19 37 8 44Z', c, { o: [40, 22], hl: [30, 20, 8, 3, -30] }, html`
        ${Q('M50 6C40 16 32 30 30 44Q40 37 50 44Q60 37 70 44Q68 30 60 16Z', c2)}${L('M50 7C40 17 32 30 30 43M50 7C60 17 68 30 70 43', DW * 0.8)}`)}
      ${p.rider ? html`<g transform="translate(36 68) scale(.28)">${withStroke(SW / 0.28, () => wiggleG(p.rider, { mood: 'open', ears: p.ears }))}</g>` : P(circ(50, 76, 4), '#c7cfe0', { hl: false })}
    </g>`;
  });
  // thought bubble; the item area inside is the box [22, 16, 60, 50] of the 100 box
  def('game', 'thoughtBubble', { tail: "'left' (default) | 'right'", slot: '[22, 16, 60, 50] item area inside the bubble' }, (p) => html`<g transform=${p.tail === 'right' ? flipX(50) : null}>
    ${P(circ(14, 90, 4), PAL.white, { hl: false, sc: '#e6e0d4' })}${P(circ(23, 79, 6.5), PAL.white, { hl: false, sc: '#e6e0d4' })}
    ${P(bumps(52, 42, 40, 30, 11, 1.22, 8), PAL.white, { o: [44, 30], k: 0.95, sc: '#e6e0d4', hl: false })}
  </g>`);
  def('game', 'domino', { n: '1, 2 or 3 dots', c: 'dot colour (default ink)' }, (p) => {
    const n = Math.max(1, Math.min(3, pick(p, 'n', 1))), c = pick(p, 'c', INK);
    const pos = { 1: [[50, 50]], 2: [[34, 30], [66, 70]], 3: [[32, 26], [50, 50], [68, 74]] }[n];
    return P(rr(14, 4, 72, 92, 12), PAL.white, { o: [40, 30], sc: '#e6e0d4', hl: [26, 16, 6, 2.4, 0] }, pos.map(([x, y]) => html`${dot(x, y, 9.5, c)}${dot(x - 3, y - 3, 2.6, '#fff', 0.5)}`));
  });

  /* ----- Shape Shelf: a wooden shelf whose cubby openings are shapes -----
     ART.shelf(['circle','square','triangle','star']) -> { viewBox, slots: [{ id, box, view(), glow() }], whole({ glow: [ids] }) }
     Each slot box is a 100 x 100 square in the shelf viewBox that matches the Shape outlines, so an object svg
     (viewBox 0 0 100 100) placed on that box sits exactly in its cubby. */
  const SHAPE_D = {
    circle: () => circ(50, 52, 42).d, square: () => rr(10, 12, 80, 80, 12).d,
    triangle: () => 'M50 8Q53 8 55 12L94 84Q96 90 89 90H11Q4 90 6 84L45 12Q47 8 50 8Z', star: () => rp(starPts(50, 54, 46, 21), 3).d, heart: () => HEART,
  };
  function shelf(shapes = ['circle', 'square', 'triangle', 'star'], o = {}) {
    const n = shapes.length, cw = 124, W = n * cw + 28, H = 196, wood = PAL.wood, back = '#f6d8ae';
    const box = (i) => [14 + i * cw + 12, 34, 100, 100];
    const hole = (t, i, glow) => { const [x, y] = box(i), d = (SHAPE_D[t] || SHAPE_D.circle)(); return html`<g transform=${`translate(${x} ${y})`}>
      ${glow && html`<path d=${d} fill="none" stroke="#fff" stroke-width="30" stroke-linejoin="round" opacity=".95"/><path d=${d} fill="none" stroke=${PAL.yellow} stroke-width="22" stroke-linejoin="round" opacity=".9"/>`}
      <path d=${d} fill="#4b3a5e"/><path d=${d} fill="#6b5a80" transform=${about(50, 30, 0.86)}/>
      <path d=${d} fill="none" stroke="#fff3dc" stroke-width="7" stroke-linejoin="round" opacity=".9"/>
      <path d=${d} fill="none" stroke=${INK} stroke-width=${VW * 0.8} stroke-linejoin="round"/></g>`; };
    const slots = shapes.map((t, i) => ({ id: t, box: box(i), view: () => hole(t, i, false), glow: () => hole(t, i, true) }));
    const body = (glowIds = []) => withStroke(VW, () => html`<g>
      ${P(rr(16, 176, 14, 18, 4), dk(wood, 0.25), { hl: false })}${P(rr(W - 30, 176, 14, 18, 4), dk(wood, 0.25), { hl: false })}
      ${P(rr(8, 14, W - 16, 166, 10), wood, { o: [W / 2, 40], k: 0.97, hl: false }, html`
        ${shapes.map((t, i) => Q(rr(14 + i * cw + 6, 26, cw - 4, 140, 8).d, back))}
        ${shapes.map((t, i) => (i ? L(`M${14 + i * cw + 3} 24V168`, VW * 0.8, INK, 0.6) : null))}`)}
      ${P(rr(2, 6, W - 4, 20, 9), dk(wood, 0.06), { hl: [40, 11, 20, 2.4, 0] })}
      ${P(rr(2, 160, W - 4, 20, 9), dk(wood, 0.06), { hl: false })}
      ${shapes.map((t, i) => hole(t, i, glowIds.includes(t)))}</g>`);
    return {
      viewBox: `0 0 ${W} ${H}`, slots,
      whole: (opt = {}) => html`<svg class=${'art shelf' + (opt.cls ? ' ' + opt.cls : '')} viewBox=${`0 0 ${W} ${H}`}>${body(opt.glow || [])}</svg>`,
    };
  }
