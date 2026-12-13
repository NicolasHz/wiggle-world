
  /* ================= TOYS ================= */
  const CREAM = PAL.white;
  def('toy', 'ball', { c: 'red (default) or any colour; c2 dot colour' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = pick(p, 'c2', CREAM);
    return P(circ(50, 52, 42), c, { o: [38, 40], hl: [33, 33, 9, 5, -35] },
      [[50, 54, 10], [24, 46, 6.5], [66, 27, 6], [34, 77, 6.5], [74, 66, 7], [40, 25, 4.5], [81, 44, 4]].map(([x, y, r]) => dot(x, y, r, c2)));
  });
  def('toy', 'beachball', {}, () => {
    const cols = [PAL.red, PAL.yellow, PAL.blue, PAL.red, PAL.yellow, PAL.blue];
    const wedge = (i) => { const a0 = (i * 60 - 90) * Math.PI / 180, a1 = ((i + 1) * 60 - 90) * Math.PI / 180, r = 42; return `M50 52L${f(50 + r * Math.cos(a0))} ${f(52 + r * Math.sin(a0))}A42 42 0 0 1 ${f(50 + r * Math.cos(a1))} ${f(52 + r * Math.sin(a1))}Z`; };
    return P(circ(50, 52, 42), CREAM, { o: [40, 40], hl: false }, html`${[0, 2, 4].map((i) => Q(wedge(i), cols[i]))}${[0, 1, 2, 3, 4, 5].map((i) => L(wedge(i).split('A')[0].replace('M50 52L', 'M50 52L'), DW * 0.8))}${F(circ(50, 52, 8), CREAM, DW)}${HL(32, 32, 9, 5, -35, 0.45)}`);
  });
  def('toy', 'teddy', { c: 'honey (default) or any colour' }, (p) => {
    const c = pick(p, 'c', '#e2a768'), l = '#fbe3c2';
    return html`<g>
      ${P(circ(31, 15, 9), c, { hl: false }, Q(circ(31, 15, 4.5), l))}${P(circ(69, 15, 9), c, { hl: false }, Q(circ(69, 15, 4.5), l))}
      <g transform=${rot(28, 22, 60)}>${P(ell(22, 60, 9, 14), c, { hl: false })}</g><g transform=${rot(-28, 78, 60)}>${P(ell(78, 60, 9, 14), c, { hl: false })}</g>
      ${P(ell(50, 66, 25, 25), c, { o: [40, 56], hl: false }, html`${Q(ell(50, 70, 15, 15), l)}${L('M44 64l12 12M56 64l-12 12', DW * 0.8, '#d38b45', 0.9)}`)}
      ${P(ell(30, 87, 13, 9), c, { hl: false }, Q(ell(28, 88, 6.5, 5), l))}${P(ell(70, 87, 13, 9), c, { hl: false }, Q(ell(72, 88, 6.5, 5), l))}
      ${P(circ(50, 33, 22), c, { o: [42, 26], hl: [38, 22, 5, 3, -35] }, Q(ell(50, 41, 10, 7.5), l))}
      ${F(ell(50, 37.5, 4, 3), INK, DW * 0.5)}${K('M45.5 43Q50 47 54.5 43', DW)}
      ${dot(41.5, 31, 3.2)}${dot(58.5, 31, 3.2)}${dot(42.6, 30, 1.1, '#fff')}${dot(59.6, 30, 1.1, '#fff')}
      ${P(rp([[50, 57], [38, 50], [38, 64]], 3), PAL.red, { hl: false })}${P(rp([[50, 57], [62, 50], [62, 64]], 3), PAL.red, { hl: false })}${F(circ(50, 57, 3.6), PAL.red, DW)}
    </g>`;
  });
  function cube(x, y, s, c) {
    const d = s * 0.24, sil = `M${x} ${y}L${x + d} ${y - d}H${x + s + d}V${y + s - d}L${x + s} ${y + s}H${x}Z`;
    return html`<g>${Q(sil, c)}${Q(`M${x} ${y}L${x + d} ${y - d}H${x + s + d}L${x + s} ${y}Z`, lt(c, 0.35))}${Q(`M${x + s} ${y}L${x + s + d} ${y - d}V${y + s - d}L${x + s} ${y + s}Z`, dk(c, 0.18))}
      ${Q(rr(x + s * 0.16, y + s * 0.16, s * 0.68, s * 0.68, 3).d, lt(c, 0.22))}${HL(x + s * 0.3, y + s * 0.27, s * 0.09, s * 0.05, -30)}
      ${L(`M${x} ${y}H${x + s}V${y + s}M${x + s} ${y}L${x + s + d} ${y - d}`, DW)}${K(sil)}</g>`;
  }
  def('toy', 'blocks', {}, () => html`<g>${cube(9, 58, 33, PAL.red)}${cube(47, 58, 33, PAL.blue)}${cube(28, 22, 33, PAL.yellow)}</g>`);
  def('toy', 'drum', { c: 'red (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${P('M14 42V76A36 11 0 0 0 86 76V42Z', c, { o: [30, 46], hl: [24, 56, 2.6, 8, 0] }, html`
        ${L('M17 48L28 72L40 49L51 74L62 49L73 72L84 50', SW * 0.8, CREAM, 1)}
        ${Q('M14 42A36 11 0 0 0 86 42V49A36 11 0 0 1 14 49Z', PAL.yellow)}${Q('M14 70A36 11 0 0 0 86 70V76A36 11 0 0 1 14 76Z', PAL.yellow)}`)}
      ${P(ell(50, 42, 36, 11), '#fff3dc', { hl: [38, 39, 8, 2.4, 0], k: 0.92 })}
      ${BAR('M20 8L52 38', '#e6b47a', 4.5)}${F(circ(19, 7, 5), '#ffd23d', DW)}
      ${BAR('M84 10L50 36', '#e6b47a', 4.5)}${F(circ(85, 9, 5), '#ffd23d', DW)}
    </g>`;
  });
  def('toy', 'kite', {}, () => html`<g transform=${rot(-10)}>
    ${K('M50 74Q38 81 46 86Q54 91 42 95', DW * 1.1)}
    ${P(rp([[44, 82], [34, 78], [35, 88]], 2), PAL.pink, { hl: false })}${P(rp([[44, 82], [52, 77], [52, 87]], 2), PAL.pink, { hl: false })}
    ${P(rp([[50, 5], [83, 38], [50, 74], [17, 38]], 4), PAL.red, { flat: true }, html`
      ${Q('M50 5L83 38H50Z', PAL.yellow)}${Q('M17 38H50V74Z', PAL.blue)}${Q('M50 38H83L50 74Z', PAL.green)}
      ${L('M50 6V73M18 38H82', DW)}${HL(38, 24, 6, 2.6, -45)}`)}
  </g>`);
  def('toy', 'rocket', {}, () => html`<g transform=${rot(30, 50, 52)}>
    ${P('M40 80Q50 102 60 80Z', PAL.orange, { hl: false }, Q('M44 80Q50 94 56 80Z', PAL.yellow))}
    ${P(rp([[38, 54], [22, 80], [40, 78]], 4), PAL.red, { hl: false })}${P(rp([[62, 54], [78, 80], [60, 78]], 4), PAL.red, { hl: false })}
    ${P('M50 4C66 17 68 46 63 80H37C32 46 34 17 50 4Z', CREAM, { o: [44, 30], sc: '#e8dcc8', hl: [43, 52, 2.4, 9, 0] }, html`
      ${Q('M50 4C58 10 62 19 63.6 27H36.4C38 19 42 10 50 4Z', PAL.red)}${L('M36.4 27H63.6')}${Q('M37 72H63L63 80H37Z', PAL.red)}`)}
    ${P(circ(50, 46, 8.5), '#7fd0ff', { hl: [47.5, 43.5, 2.6, 1.6, -35] })}
  </g>`);
  def('toy', 'duckToy', { c: 'yellow (default)' }, (p) => {
    const c = pick(p, 'c', PAL.yellow);
    return html`<g>
      ${P('M12 62C12 46 28 42 44 47C56 51 68 50 80 41C89 35 93 46 89 57C84 76 70 86 50 86C29 86 12 78 12 62Z', c, { o: [40, 56], hl: [26, 58, 7, 3, -10] }, html`${Q('M44 60Q58 52 72 60Q64 74 48 70Z', dk(c, 0.08))}${L('M44 60Q58 52 72 60')}`)}
      ${P(circ(36, 32, 18), c, { o: [30, 26], hl: [29, 24, 5, 3, -35] })}
      ${P('M21 33Q7 32 5 38Q9 45 23 42Z', PAL.orange, { hl: false }, L('M7 39L21 38', DW * 0.8))}
      ${dot(33, 27, 3.4)}${dot(34.3, 25.8, 1.2, '#fff')}
    </g>`;
  });
  def('toy', 'giraffe', {}, () => {
    const Y = '#ffd23d', S2 = '#f29a3a';
    return html`<g>
      ${BAR('M27 54Q16 58 16 70', Y, 4)}${P(circ(16, 72, 4), '#8a5a2b', { hl: false })}
      ${[30, 42].map((x) => P(rr(x, 60, 9, 34, 4.5), dk(Y, 0.08), { hl: false }, Q(rr(x, 87, 9, 7, 3).d, '#8a5a2b')))}
      ${[58, 70].map((x) => P(rr(x, 60, 9, 34, 4.5), Y, { hl: false }, Q(rr(x, 87, 9, 7, 3).d, '#8a5a2b')))}
      ${P(ell(52, 58, 28, 15), Y, { o: [44, 50], hl: [40, 51, 6, 2.4, -6] }, html`${Q(ell(38, 60, 5, 4), S2)}${Q(ell(54, 54, 6, 4.5), S2)}${Q(ell(66, 63, 5, 4), S2)}`)}
      ${P('M62 52L70 16H84L82 56Z', Y, { o: [70, 30], hl: false }, html`${Q(ell(76, 30, 3.5, 4), S2)}${Q(ell(74, 44, 4, 3.5), S2)}`)}
      ${BAR('M76 9L75 5M84 9L85 5', '#8a5a2b', 3)}
      ${P(ell(82, 14, 13, 9), Y, { o: [78, 10], hl: [78, 9, 3, 1.6, -15] }, Q(ell(90, 17, 5.5, 5), '#ffe9a0'))}
      ${P(rp([[70, 10], [62, 6], [66, 14]], 2), Y, { hl: false })}
      ${dot(80, 11, 2.4)}${dot(80.8, 10.2, 0.8, '#fff')}
    </g>`;
  });
  def('toy', 'balloon', { c: 'red (default) or any colour', face: 'true for a playmate face' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${K('M50 82Q42 88 50 92Q56 95 50 97', DW)}
      ${P(rp([[50, 76], [44, 84], [56, 84]], 2), c, { hl: false })}
      ${P('M50 4C72 4 85 20 85 40C85 60 67 74 50 79C33 74 15 60 15 40C15 20 28 4 50 4Z', c, { o: [40, 28], hl: [33, 24, 5.5, 10, 25] }, p.face ? face(50, 40, 1.1) : null)}
    </g>`;
  });
  def('toy', 'yoyo', { c: 'blue (default)' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>${P(circ(58, 54, 33), dk(c, 0.2), { hl: false })}
      ${K('M44 56Q46 30 60 18', DW * 1.2)}${P(ring(64, 12, 7, 3.5), PAL.red, { hl: false, w: DW * 1.2 })}
      ${P(circ(44, 58, 34), c, { o: [36, 48], hl: [32, 42, 6, 3.4, -35] }, html`${Q(circ(44, 58, 21), lt(c, 0.3))}${L(circ(44, 58, 21).d)}${F(circ(44, 58, 6.5), PAL.yellow, DW)}`)}
    </g>`;
  });
  def('toy', 'puzzle', { c: 'green (default)' }, (p) => html`<g>${P('M14 20H38Q34 6 50 6Q66 6 62 20H86V44Q96 40 96 56Q96 72 86 68V92H62Q66 80 50 80Q34 80 38 92H14V68Q4 72 4 56Q4 40 14 44Z', pick(p, 'c', PAL.green), { o: [34, 34], hl: [24, 30, 6, 3, -35] })}</g>`);
  def('toy', 'bus', { c: 'yellow (default)' }, (p) => {
    const c = pick(p, 'c', PAL.yellow), win = '#bfe6ff';
    return html`<g>
      ${P(rr(5, 22, 90, 52, 11), c, { o: [24, 34], hl: [16, 30, 8, 2.4, 0] }, html`
        ${[10, 29, 48].map((x) => html`${F(rr(x, 30, 15, 16, 3), win, DW)}${HL(x + 4, 35, 2, 3, 20, 0.6)}`)}
        ${F(rr(67, 30, 14, 34, 3), win, DW)}${F(rr(84, 30, 9, 16, 3), win, DW)}${L('M74 30V64', DW)}
        ${Q(rr(5, 52, 90, 5, 0).d, dk(c, 0.2))}${F(circ(92, 60, 3), '#fff3a8', DW)}`)}
      ${[26, 74].map((x) => P(circ(x, 75, 11), '#4a4560', { hl: false }, Q(circ(x, 75, 4.5), '#d9d4e6')))}
    </g>`;
  });
  def('toy', 'wand', { c: 'yellow star (default)' }, (p) => html`<g>
    ${BAR('M18 90L42 60', PAL.pink, 6)}${L('M23 83l4 3M29 75l4 3M35 67l4 3', DW, CREAM, 1)}
    ${P(rp(starPts(57, 42, 33, 15), 4), pick(p, 'c', PAL.yellow), { o: [52, 36], hl: [51, 28, 3, 5, 20] })}
    ${L('M90 8v8M86 12h8M14 30v6M11 33h6', DW, PAL.orange, 1)}
  </g>`);

  /* ================= SHAPE OBJECTS (Shape Shelf, bedroom) =================
     Silhouettes match the Shape outlines in app.js: circle (50,52) r42, square 10..90 x 12..92,
     triangle apex (50,8) base y90, star starPoints(50,54,46,21), heart. */
  def('shape', 'clock', { c: 'red rim (default)' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${P(circ(50, 52, 42), c, { o: [40, 40], hl: [30, 30, 7, 3.6, -40] }, html`
        ${F(circ(50, 52, 32), CREAM, DW)}
        ${[0, 90, 180, 270].map((d) => html`<rect x="48" y="23" width="4" height="7" rx="2" fill=${INK} transform=${rot(d, 50, 52)}/>`)}
        ${[45, 135, 225, 315].map((d) => html`<circle cx="50" cy="25" r="1.8" fill=${INK} opacity=".6" transform=${rot(d, 50, 52)}/>`)}
        ${K('M50 52V32M50 52L64 60', SW * 1.2)}${F(circ(50, 52, 4), PAL.yellow, DW)}`)}
    </g>`;
  });
  def('shape', 'drumTop', { c: 'blue rim (default)' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${P(circ(50, 52, 42), c, { o: [40, 40], hl: [30, 30, 7, 3.6, -40] }, html`
        ${F(circ(50, 52, 32), '#fff3dc', DW)}${HL(40, 40, 8, 4, -35, 0.6)}
        ${[0, 45, 90, 135, 180, 225, 270, 315].map((d) => html`<circle cx="50" cy="15" r="3" fill=${PAL.yellow} stroke=${INK} stroke-width=${DW * 0.7} transform=${rot(d, 50, 52)}/>`)}`)}
      ${BAR('M30 36L66 68', '#e6b47a', 4.5)}${F(circ(67, 69, 4.6), PAL.red, DW)}
      ${BAR('M72 36L38 70', '#e6b47a', 4.5)}${F(circ(37, 71, 4.6), PAL.red, DW)}
    </g>`;
  });
  def('shape', 'book', { c: 'blue (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${P(rr(16, 16, 74, 76, 6), CREAM, { hl: false, sc: '#e9dcc4' }, L('M20 88H84M22 84H86', DW * 0.8))}
      ${P(rr(10, 12, 74, 76, 6), c, { o: [30, 28], hl: [22, 22, 3, 8, 0] }, html`
        ${Q(rr(10, 12, 13, 76, 6).d, dk(c, 0.14))}${L('M23 14V86')}
        ${[[PAL.red, 21], [PAL.yellow, 16], [PAL.green, 11]].map(([cc, r]) => html`<path d=${`M${54 - r} 66A${r} ${r} 0 0 1 ${54 + r} 66`} fill="none" stroke=${cc} stroke-width="5.5"/>`)}
        ${P('M30 70Q30 62 38 63Q42 56 50 60Q56 58 58 64Q64 64 64 70Z', CREAM, { hl: false, w: DW })}`)}
    </g>`;
  });
  def('shape', 'frame', {}, () => html`<g>
    ${P(rr(10, 12, 80, 80, 6), '#d79a5a', { o: [30, 30], hl: [20, 22, 3, 9, 0] }, html`
      ${F(rr(22, 24, 56, 56, 3), '#bfe6ff', DW)}
      ${Q('M23 66Q40 52 56 62Q66 56 77 62V79H23Z', '#7fd858')}${Q('M23 72Q44 64 77 74V79H23Z', '#5cc24f')}
      ${F(circ(64, 38, 7), PAL.yellow, DW)}${Q('M30 42q2 -6 8 -4q4 -5 9 0q5 0 4 4Z', '#fff')}
      ${L('M22 24l-9 -9M78 24l9 -9M22 80l-9 9M78 80l9 9', DW, INK, 0.35)}`)}
  </g>`);
  def('shape', 'gift', { c: 'red (default) or any colour', c2: 'ribbon colour' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = pick(p, 'c2', PAL.yellow);
    return html`<g>
      ${P(rr(12, 36, 76, 56, 5), c, { o: [28, 46], hl: false }, Q(rr(44, 36, 12, 56, 0).d, c2))}
      ${P(rp([[50, 24], [28, 8], [26, 24]], 6), c2, { hl: false })}${P(rp([[50, 24], [72, 8], [74, 24]], 6), c2, { hl: false })}
      ${P(rr(8, 22, 84, 18, 5), c, { hl: [22, 27, 8, 2, 0] }, Q(rr(43, 22, 14, 18, 0).d, c2))}
      ${F(circ(50, 23, 5), c2, DW)}
    </g>`;
  });
  def('shape', 'cushion', { c: 'purple (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.purple), d = 'M13 15Q50 24 87 15Q78 52 87 89Q50 80 13 89Q22 52 13 15Z';
    return html`<g>${P(d, c, { o: [34, 34], hl: [30, 28, 9, 3, -10] }, html`<path d=${d} fill="none" stroke=${lt(c, 0.55)} stroke-width="2.4" stroke-dasharray="5 4" transform=${about(50, 52, 0.8)}/>${F(circ(50, 52, 5), lt(c, 0.4), DW)}`)}</g>`;
  });
  def('shape', 'partyHat', { c: 'purple (default)', c2: 'stripe colour' }, (p) => {
    const c = pick(p, 'c', PAL.purple), c2 = pick(p, 'c2', PAL.yellow);
    return html`<g>
      ${P('M50 12L86 86H14Z', c, { o: [44, 40], hl: [40, 46, 2.6, 10, 25] }, html`${Q('M42 28.4L58 28.4L61 34.6L39 34.6Z', c2)}${Q('M33.3 46.3H66.7L69.8 52.6H30.2Z', c2)}${Q('M24.5 64.4H75.5L78.6 70.7H21.4Z', c2)}`)}
      ${P(rr(8, 80, 84, 11, 5.5), PAL.pink, { hl: false })}
      ${P(circ(50, 10, 8), PAL.pink, { hl: [47, 7, 2, 1.4] })}
    </g>`;
  });
  def('shape', 'tent', {}, () => html`<g>
    ${P('M50 10Q53 10 55 14L93 82Q95 90 87 90H13Q5 90 7 82L45 14Q47 10 50 10Z', '#ff6b6b', { sh: 'M55 14L93 82Q95 90 87 90H78Z', hl: false }, html`
      ${Q('M50 12L36 90H44Z', CREAM)}${Q('M50 12L56 90H64Z', CREAM)}${Q('M50 12L76 90H84Z', CREAM)}${Q('M50 12L16 90H24Z', CREAM)}
      ${F('M50 44Q46 70 34 90H66Q54 70 50 44Z', '#5b3f6e', DW)}${F('M50 44Q44 66 30 76Q40 60 50 44Z', '#ffd23d', DW)}`)}
  </g>`);
  def('shape', 'sail', {}, () => html`<g>
    ${P('M50 8Q53 8 55 13L91 80H9L45 13Q47 8 50 8Z', CREAM, { sh: 'M55 13L91 80H78Z', sc: '#e8dcc8', hl: false }, html`${Q("M35.2 34H64.8L69.9 43H30.1Z", PAL.blue)}${Q("M25 52H75L80.2 61H19.8Z", PAL.blue)}${L('M50 12V80')}`)}
    ${P(rr(6, 78, 88, 13, 6.5), PAL.red, { hl: [20, 82, 8, 2, 0] })}
  </g>`);
  def('shape', 'starfish', {}, () => html`<g>
    ${P(rp(starPts(50, 54, 46, 21), 8), PAL.orange, { o: [44, 44], hl: [40, 34, 3, 6, 30] }, html`
      ${[[50, 30], [28, 48], [72, 48], [36, 74], [64, 74], [50, 54], [42, 44], [58, 44]].map(([x, y]) => dot(x, y, 2.6, '#ffd580'))}`)}
  </g>`);
  def('shape', 'starCushion', { c: 'yellow (default)' }, (p) => {
    const c = pick(p, 'c', PAL.yellow), s = rp(starPts(50, 55, 46, 23), 10);
    return P(s, c, { o: [44, 44], hl: [40, 30, 3, 6, 30] }, html`<path d=${s.d} fill="none" stroke=${dk(c, 0.25)} stroke-width="2.2" stroke-dasharray="4 4" transform=${about(50, 55, 0.78)}/>${F(circ(50, 55, 4.5), lt(c, 0.45), DW)}`);
  });
  const HEART = 'M50 90C18 68 5 52 5 33C5 18 16 8 29 8C39 8 46 14 50 22C54 14 61 8 71 8C84 8 95 18 95 33C95 52 82 68 50 90Z';
  def('shape', 'heartPillow', { c: 'pink (default)' }, (p) => {
    const c = pick(p, 'c', PAL.pink);
    return P(HEART, c, { o: [40, 34], hl: [24, 24, 7, 3.6, -40] }, html`<path d=${HEART} fill="none" stroke=${lt(c, 0.55)} stroke-width="2.4" stroke-dasharray="5 4" transform=${about(50, 46, 0.8)}/>${F(circ(50, 44, 4.5), lt(c, 0.45), DW)}`);
  });
