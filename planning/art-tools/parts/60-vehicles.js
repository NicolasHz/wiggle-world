
  /* ================= BUILD IT: vehicles and a house =================
     ART.vehicles.car = { viewBox, parts: [{ id, box, view(o), ghost(o) }], whole(o), build(placedIds, o), part(id, o) }
     view/ghost return <g> content in the vehicle viewBox; box = [x, y, w, h] of the part in that viewBox (stroke included).
     whole() and build() return an <svg>; build() draws placed parts normally and the rest as dashed ghosts.
     part(id) returns an <svg> cropped to that part's box (for the parts tray). o.c / o.c2 recolour. */
  const VW = 5.5;
  const TYRE = '#4a4560', HUB = '#d9d4e6';
  const wheel = (cx, cy, r, hub = HUB) => P(circ(cx, cy, r), TYRE, { o: [cx - r * 0.3, cy - r * 0.3], k: 0.9, hl: [cx - r * 0.45, cy - r * 0.5, r * 0.18, r * 0.1, -40] },
    html`${Q(circ(cx, cy, r * 0.46), hub)}${L(circ(cx, cy, r * 0.46).d, DW)}${dot(cx, cy, r * 0.13)}`);
  function makeBuild(name, spec) {
    const vb = spec.viewBox || '0 0 300 200';
    const draw = (id, o, ghost, sw) => withStroke(sw || VW, () => (ghost ? ghostly(() => spec.parts[id].draw(o || {})) : spec.parts[id].draw(o || {})));
    const svg = (content, o = {}, box = vb) => html`<svg class=${'art build build-' + name + (o.cls ? ' ' + o.cls : '')} viewBox=${box} style=${styleFor(o)}>${paintMode(content, o)}</svg>`;
    return {
      viewBox: vb,
      parts: spec.order.map((id) => ({ id, box: spec.parts[id].box, view: (o) => draw(id, o, false), ghost: (o) => draw(id, o, true) })),
      whole: (o = {}) => { const g = spec.order.map((id) => draw(id, o, false)); return o.inner ? html`<g>${g}</g>` : svg(g, o); },
      build: (placed = [], o = {}) => svg(spec.order.map((id) => draw(id, o, !placed.includes(id))), o),
      part: (id, o = {}) => svg(draw(id, o, !!o.ghost), o, spec.parts[id].box.join(' ')),
      extent: spec.extent,
      _all: (o, sw) => (spec.toy || spec.order).map((id) => draw(id, o, false, sw)),
    };
  }
  const VEH = {};
  // the car: 10 parts. cab, body, 2 wheels, front light (the first five), then door, back light, 2 bumpers and the exhaust.
  // The two bumpers are drawn identical (like the wheels), so either fits either end. `toy` = the parts the 100-box toy draws.
  const bumper = (x) => P(rr(x, 132, 38, 21, 10), PAL.grey, { o: [x + 10, 138], k: 0.88, hl: [x + 10, 137.5, 6.5, 2.2, 0] }, html`${dot(x + 8.5, 142.5, 2)}${dot(x + 29.5, 142.5, 2)}`);
  VEH.car = makeBuild('car', {
    viewBox: '-26 0 326 200',
    order: ['exhaust', 'cab', 'body', 'bumper1', 'bumper2', 'door', 'wheel1', 'wheel2', 'light', 'lightB'], extent: [12, 34, 284, 152],
    toy: ['cab', 'body', 'wheel1', 'wheel2', 'light', 'lightB'],
    parts: {
      cab: { box: [58, 32, 188, 66], draw: (o) => P('M64 94L94 46Q100 38 110 38H184Q196 38 204 48L240 94Z', pick(o, 'c', PAL.red), { o: [130, 50], hl: false },
        html`${F(rp([[98, 88], [114, 54], [146, 54], [146, 88]], 5), '#bfe6ff', DW)}${F(rp([[156, 54], [186, 54], [214, 88], [156, 88]], 5), '#bfe6ff', DW)}${HL(122, 66, 3, 9, 25, 0.7)}${HL(172, 66, 3, 9, 25, 0.7)}`) },
      body: { box: [10, 86, 280, 74], draw: (o) => { const c = pick(o, 'c', PAL.red); return P('M32 92H258Q282 92 284 114V138Q284 154 268 154H252A36 36 0 0 0 180 154H122A36 36 0 0 0 50 154H32Q16 154 16 138V108Q16 92 32 92Z', c, { o: [100, 100], k: 0.94, hl: [40, 102, 16, 3, 0] },
        html`${Q('M16 118H284V127H16Z', lt(c, 0.35))}`); } },
      // the door: a panel with a round window and a handle, in the gap between the wheels
      door: { box: [126, 93, 50, 58], draw: (o) => { const c = pick(o, 'c', PAL.red);
        return html`<g>${P(rr(130, 97, 42, 51, 10), c, { o: [140, 107], k: 0.92, hl: false }, html`${F(rr(146, 133, 17, 6, 3), dk(c, 0.3), DW * 0.7)}`)}${P(circ(151, 114, 10), '#bfe6ff', { flat: true, w: DW }, html`${HL(147, 110, 2.4, 4.6, 35, 0.8)}`)}</g>`; } },
      lightB: { box: [3, 91, 29, 34], draw: () => P(rr(9, 96, 18, 24, 7), PAL.orange, { o: [14, 102], k: 0.9, hl: [14, 103, 2.4, 6, 0] }, Q(rr(14, 104, 8, 11, 3), '#ffd9a0')) },
      bumper1: { box: [-5, 126, 46, 31], draw: () => bumper(-2) },
      bumper2: { box: [257, 126, 46, 31], draw: () => bumper(262) },
      exhaust: { box: [-30, 150, 84, 32], draw: () => html`<g>${F(circ(-10, 169, 7.5), '#f1eef8', DW)}${F(circ(-20, 159, 5.5), '#f1eef8', DW)}${P(rr(8, 161, 42, 14, 5), '#8d86a3', { o: [22, 165], k: 0.88, hl: [24, 164, 9, 1.8, 0] })}${P(rr(2, 157, 10, 22, 4), PAL.grey, { o: [5, 162], k: 0.88, hl: [5.5, 162, 1.6, 5, 0] })}</g>` },
      wheel1: { box: [50, 116, 72, 72], draw: () => wheel(86, 152, 30) },
      wheel2: { box: [180, 116, 72, 72], draw: () => wheel(216, 152, 30) },
      light: { box: [256, 90, 40, 40], draw: () => P(circ(276, 110, 14), PAL.yellow, { hl: [272, 105, 4, 2.6, -35] }, Q(circ(276, 110, 7), '#fff3a8')) },
    },
  });
  VEH.truck = makeBuild('truck', {
    order: ['box', 'cab', 'body', 'wheel1', 'wheel2'], extent: [10, 30, 282, 156],
    parts: {
      box: { box: [12, 28, 178, 92], draw: (o) => { const c2 = pick(o, 'c2', PAL.yellow); return P(rr(18, 34, 166, 82, 8), c2, { o: [60, 50], k: 0.94, hl: [30, 44, 16, 3, 0] }, html`${L('M52 42V108M86 42V108M120 42V108M154 42V108', DW)}${Q(rr(18, 34, 166, 12, 6).d, dk(c2, 0.12))}`); } },
      cab: { box: [184, 40, 108, 82], draw: (o) => P('M190 116V58Q190 44 204 44H232Q246 44 254 56L280 96Q286 104 286 112V116Z', pick(o, 'c', PAL.blue), { o: [220, 60], hl: false },
        html`${F(rp([[206, 56], [234, 56], [258, 94], [206, 94]], 5), '#bfe6ff', DW)}${HL(222, 68, 3, 9, 25, 0.7)}${F(rr(208, 100, 14, 6, 3), dk(pick(o, 'c', PAL.blue), 0.3), DW * 0.7)}${F(circ(280, 106, 5), PAL.yellow, DW)}`) },
      body: { box: [8, 110, 284, 50], draw: () => P('M26 114H274Q288 114 288 128V140Q288 154 274 154H264A36 36 0 0 0 192 154H116A36 36 0 0 0 44 154H26Q12 154 12 140V128Q12 114 26 114Z', '#6f6688', { o: [120, 118], k: 0.94, hl: false }) },
      wheel1: { box: [46, 118, 68, 68], draw: () => wheel(80, 152, 30) },
      wheel2: { box: [194, 118, 68, 68], draw: () => wheel(228, 152, 30) },
    },
  });
  VEH.train = makeBuild('train', {
    order: ['chimney', 'body', 'cab', 'wheel1', 'wheel2'], extent: [18, 28, 272, 162],
    parts: {
      chimney: { box: [184, 28, 68, 56], draw: () => GHOST ? P('M191 31H245Q249 31 249 35Q249 39 245 39H244Q233 47 233 60L237 84H199L203 60Q203 47 192 39H191Q187 39 187 35Q187 31 191 31Z', '#5b5470') : html`
        ${P('M205 54H231L237 84H199Z', '#5b5470', { o: [210, 60], hl: false })}
        ${P('M203.6 63H232.4L234 73H202Z', PAL.yellow, { hl: false, w: DW })}
        ${P('M203 60Q203 47 192 38H244Q233 47 233 60Z', '#5b5470', { o: [208, 46], hl: [205, 48, 2.4, 6, 20] })}
        ${P(rr(187, 31, 62, 8, 4), dk('#5b5470', 0.18), { o: [200, 33], hl: false })}` },
      body: { box: [24, 56, 268, 96], draw: (o) => { const c = pick(o, 'c', PAL.red); return html`
        ${P('M140 80Q140 62 156 62Q172 62 172 80Z', PAL.gold, { hl: false })}
        ${P(rr(104, 78, 160, 54, 27), c, { o: [170, 92], k: 0.94, hl: [130, 88, 20, 3.4, 0] }, html`${L('M150 80V130M206 80V130', SW * 0.9, dk(c, 0.3), 0.9)}`)}
        ${P(circ(262, 96, 9), PAL.yellow, { hl: false })}
        ${P(rp([[260, 128], [288, 128], [278, 148], [260, 148]], 4), '#5b5470', { hl: false })}
        ${P(rr(28, 124, 240, 22, 8), '#5b5470', { o: [120, 128], hl: false })}`; } },
      cab: { box: [16, 26, 114, 108], draw: (o) => { const c2 = pick(o, 'c2', PAL.blue); return html`
        ${P(rr(30, 44, 86, 86, 8), c2, { o: [60, 60], hl: [42, 60, 3, 12, 0] }, html`${F(rr(50, 58, 46, 34, 6), '#bfe6ff', DW)}${HL(62, 70, 3, 8, 25, 0.7)}`)}
        ${P(rr(20, 30, 106, 18, 8), dk(c2, 0.15), { hl: false })}`; } },
      wheel1: { box: [58, 122, 68, 68], draw: () => wheel(92, 156, 30, PAL.red) },
      wheel2: { box: [158, 122, 68, 68], draw: () => wheel(192, 156, 30, PAL.red) },
    },
  });
  const LIFE = (cx, cy) => P(ring(cx, cy, 17, 8), '#fffaf3', { hl: false, sc: '#e6e0d4' }, html`${[45, 135, 225, 315].map((a) => html`<path d=${`M${cx} ${cy}m${f(8 * Math.cos((a - 20) * Math.PI / 180))} ${f(8 * Math.sin((a - 20) * Math.PI / 180))}L${f(cx + 17 * Math.cos((a - 20) * Math.PI / 180))} ${f(cy + 17 * Math.sin((a - 20) * Math.PI / 180))}A17 17 0 0 1 ${f(cx + 17 * Math.cos((a + 20) * Math.PI / 180))} ${f(cy + 17 * Math.sin((a + 20) * Math.PI / 180))}L${f(cx + 8 * Math.cos((a + 20) * Math.PI / 180))} ${f(cy + 8 * Math.sin((a + 20) * Math.PI / 180))}A8 8 0 0 0 ${f(cx + 8 * Math.cos((a - 20) * Math.PI / 180))} ${f(cy + 8 * Math.sin((a - 20) * Math.PI / 180))}Z`} fill=${PAL.red}/>`)}`);
  VEH.boat = makeBuild('boat', {
    order: ['sail', 'cab', 'body', 'ring1', 'ring2'], extent: [10, 8, 280, 172],
    parts: {
      sail: { box: [166, 6, 110, 116], draw: () => html`${BAR('M196 120V18', '#a8743f', 6)}${P(rp([[196, 14], [172, 22], [196, 30]], 3), PAL.red, { hl: false })}
        ${P(rp([[204, 22], [204, 110], [270, 110]], 6), '#fffaf3', { sc: '#e6e0d4', hl: false }, html`${Q('M204 62L231.6 62L237.6 72L204 72Z', PAL.blue)}${Q('M204 86L252 86L258 96L204 96Z', PAL.blue)}`)}` },
      cab: { box: [44, 66, 124, 58], draw: (o) => { const c2 = pick(o, 'c2', PAL.yellow); return html`${P(rr(58, 80, 96, 42, 10), c2, { o: [90, 90], hl: false }, html`${[80, 106, 132].map((x) => html`${F(circ(x, 99, 8), '#bfe6ff', DW)}${HL(x - 2.5, 96.5, 2.4, 1.6, -35, 0.8)}`)}`)}${P(rr(50, 72, 112, 14, 7), dk(c2, 0.15), { hl: false })}`; } },
      body: { box: [8, 112, 284, 70], draw: (o) => { const c = pick(o, 'c', PAL.red); return P('M14 118H286L262 168Q258 176 248 176H58Q48 176 44 168Z', c, { o: [120, 124], k: 0.94, hl: [40, 124, 18, 2.6, 0] }, Q('M15 118H285L281 128H20Z', '#fffaf3')); } },
      ring1: { box: [78, 124, 44, 44], draw: () => LIFE(100, 146) },
      ring2: { box: [198, 124, 44, 44], draw: () => LIFE(220, 146) },
    },
  });
  VEH.house = makeBuild('house', {
    viewBox: '0 0 300 240', order: ['chimney', 'wall', 'roof', 'window', 'door'], extent: [34, 22, 232, 212],
    parts: {
      chimney: { box: [190, 34, 38, 70], draw: () => P(rr(196, 40, 26, 60, 4), '#c97b5a', { hl: false }, html`${P(rr(192, 36, 34, 12, 4), dk('#c97b5a', 0.15), { hl: false })}`) },
      wall: { box: [54, 104, 192, 132], draw: (o) => { const c = pick(o, 'c', PAL.yellow); return P(rr(60, 110, 180, 120, 6), c, { o: [110, 130], k: 0.95, hl: [72, 130, 3, 16, 0] }, L('M60 150H74M200 186H226M84 204H100M206 132H222', DW, dk(c, 0.3), 0.8)); } },
      roof: { box: [30, 18, 240, 106], draw: (o) => { const c2 = pick(o, 'c2', PAL.red); return P(rp([[40, 118], [150, 26], [260, 118]], 10), c2, { o: [130, 70], k: 0.93, hl: [104, 70, 3, 16, 50] }, Q('M62 99.6H238L248 108H52Z', dk(c2, 0.15))); } },
      window: { box: [74, 126, 50, 50], draw: () => P(rr(80, 132, 38, 38, 5), '#bfe6ff', { hl: [90, 142, 3, 7, 25] }, L('M99 132V170M80 151H118', SW * 0.8, INK, 0.9)) },
      door: { box: [122, 150, 56, 84], draw: () => P('M128 230V176Q128 156 150 156Q172 156 172 176V230Z', PAL.blue, { o: [144, 172], hl: [138, 176, 3, 12, 0] }, F(circ(162, 196, 4), PAL.yellow, DW)) },
    },
  });
  // finished vehicles as 100-box toys (Shadow Match, Tidy Up): same drawings, outline matched to objects
  function buildIn100(V, o = {}) {
    const [x, y, w, h] = V.extent, s = Math.min(94 / w, 94 / h);
    return html`<g transform=${`translate(${f(50 - (x + w / 2) * s)} ${f(97 - (y + h) * s)}) scale(${f(s)})`}>${V._all(o, 3.4 / s)}</g>`;
  }
  def('toy', 'toyCar', { c: 'red (default) or any colour' }, (p) => buildIn100(VEH.car, p));
  def('toy', 'toyTruck', { c: 'blue cab (default)', c2: 'yellow box (default)' }, (p) => buildIn100(VEH.truck, p));
  def('toy', 'toyTrain', { c: 'red (default)', c2: 'blue cab (default)' }, (p) => buildIn100(VEH.train, p));
  def('toy', 'boat', { c: 'red hull (default)', c2: 'cabin colour' }, (p) => buildIn100(VEH.boat, p));
