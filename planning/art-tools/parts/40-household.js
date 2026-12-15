
  /* ================= HOUSEHOLD ================= */
  // ring with a real hole (outer anticlockwise, inner clockwise)
  const ring = (cx, cy, R, r) => S(`M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0ZM${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`, [cx - R, cy - R, 2 * R, 2 * R]);
  def('home', 'cup', { c: 'red (default)' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${P(ring(74, 58, 17, 8), c, { hl: false })}
      ${P('M14 30H76V76Q76 90 62 90H28Q14 90 14 76Z', c, { o: [32, 42], hl: [24, 50, 3, 11, 0] }, html`${Q('M14 56H76V64H14Z', lt(c, 0.45))}${dotsIn([[30, 60], [45, 60], [60, 60]], 2.4, c)}`)}
      ${P(ell(45, 30, 31, 8), dk(c, 0.1), { hl: false }, Q(ell(45, 31, 25, 5), '#fff3dc'))}
    </g>`;
  });
  def('home', 'spoon', { c: 'yellow (default) handle' }, (p) => html`<g transform=${rot(40)}>
    ${P(rr(44, 46, 12, 50, 6), pick(p, 'c', PAL.yellow), { hl: [48, 60, 1.6, 8, 0] })}
    ${P('M50 4C64 4 70 18 68 30C66 42 58 50 50 50C42 50 34 42 32 30C30 18 36 4 50 4Z', '#d6dcea', { o: [44, 20], sc: '#b9c2d6', hl: [42, 18, 4, 7, 0] }, Q(ell(50, 26, 12, 16), '#c7cfe0'))}
  </g>`);
  def('home', 'plate', { c: 'blue (default) rim', view: "'side' for a 3/4 plate that holds food" }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    if (p.view === 'side') return html`<g>${P('M6 56Q8 76 50 78Q92 76 94 56Z', dk(c, 0.05), { hl: false })}${P(ell(50, 54, 44, 18), c, { o: [40, 48], hl: false }, html`${Q(ell(50, 54, 33, 12), '#fffaf3')}${L(ell(50, 54, 33, 12).d, DW * 0.8)}`)}</g>`;
    return P(circ(50, 52, 42), c, { o: [40, 40], hl: [30, 30, 7, 3.6, -40] }, html`${F(circ(50, 52, 30), '#fffaf3', DW)}${L(circ(50, 52, 24).d, DW * 0.7, c, 0.5)}${HL(40, 42, 7, 3, -40, 0.7)}`);
  });
  def('home', 'bowl', { c: 'blue (default)', food: "'porridge' (default) | 'none'" }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${P(rr(36, 80, 28, 10, 4), dk(c, 0.12), { hl: false })}
      ${P('M7 42Q9 84 50 86Q91 84 93 42Z', c, { o: [34, 50], hl: [22, 56, 3, 9, 20] }, dotsIn([[28, 62], [50, 68], [72, 62]], 3.6, lt(c, 0.6)))}
      ${P(ell(50, 42, 43, 12), dk(c, 0.15), { hl: false }, p.food === 'none' ? null : html`${Q(ell(50, 43, 37, 8.5), '#ffe7b8')}${Q('M30 42q4 -3 8 0M52 41q4 -3 8 0', '#f2c98a')}`)}
    </g>`;
  });
  def('home', 'key', { c: 'yellow (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.yellow);
    return html`<g transform=${rot(-32)}>
      ${P('M40 44H90Q94 44 94 48V66H86V57H81V63H73V56H40Z', c, { o: [56, 46], hl: [60, 48, 10, 1.6, 0] })}
      ${P(ring(28, 50, 22, 9), c, { o: [22, 42], hl: [18, 38, 4, 2.6, -40] })}
    </g>`;
  });
  def('home', 'umbrella', { c: 'red (default)', c2: 'panel colour' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = pick(p, 'c2', CREAM);
    return html`<g>
      ${BAR('M50 50V82Q50 92 41 92Q34 92 34 85', '#8a5a2b', 5)}
      ${P('M6 54C6 28 26 10 50 10C74 10 94 28 94 54Q86 47 78 54Q71 47 64 54Q57 47 50 54Q43 47 36 54Q29 47 22 54Q14 47 6 54Z', c, { o: [40, 26], hl: [30, 24, 9, 3.4, -30] },
        html`${Q('M50 10C42 22 37 36 36 54Q43 47 50 54Q57 47 64 54Q63 36 58 22Z', c2)}${L('M50 11C40 24 36 40 36 53M50 11C60 24 64 40 64 53M48 11C30 22 22 38 22 53M52 11C70 22 78 38 78 53', DW * 0.8)}`)}
      ${P(circ(50, 8, 4), '#8a5a2b', { hl: false })}
    </g>`;
  });
  def('home', 'backpack', { c: 'blue (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${BAR('M38 20Q38 6 50 6Q62 6 62 20', dk(c, 0.2), 5)}
      ${P(rr(16, 18, 68, 76, 20), c, { o: [36, 34], hl: [26, 34, 3, 10, 0] }, html`
        ${Q('M16 46Q50 34 84 46V36Q84 18 64 18H36Q16 18 16 36Z', dk(c, 0.12))}${L('M16 46Q50 34 84 46')}
        ${F(circ(50, 44, 3.4), PAL.yellow, DW)}`)}
      ${P(rr(28, 56, 44, 30, 9), lt(c, 0.2), { hl: false }, L('M32 64H68', DW))}
      ${F(rr(64, 60, 4, 8, 2), PAL.yellow, DW * 0.8)}
    </g>`;
  });
  def('home', 'bucket', { c: 'red (default)', c2: 'band colour' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = pick(p, 'c2', PAL.yellow);
    return html`<g>
      ${K('M18 38Q18 7 50 7Q82 7 82 38', SW * 1.4)}${K('M18 38Q18 7 50 7Q82 7 82 38', SW * 0.6, '#d6dcea')}
      ${P('M16 38H84L76 88Q75 93 70 93H30Q25 93 24 88Z', c, { o: [36, 48], hl: [28, 54, 3, 12, 8] }, Q('M19.5 60H80.5L79.5 68H20.5Z', c2))}
      ${P(rr(11, 30, 78, 12, 6), dk(c, 0.08), { hl: false })}
      ${F(circ(17, 38, 3.5), '#d6dcea', DW)}${F(circ(83, 38, 3.5), '#d6dcea', DW)}
    </g>`;
  });
  def('home', 'wateringCan', { c: 'green (default)' }, (p) => {
    const c = pick(p, 'c', PAL.green);
    return html`<g>
      ${BAR('M64 40Q66 18 80 20Q92 22 88 46', dk(c, 0.1), 6)}
      ${P('M34 58L10 30L18 26L44 50Z', c, { hl: false })}
      ${P(rp([[2, 30], [14, 16], [22, 28], [10, 40]], 4), dk(c, 0.15), { hl: false }, dotsIn([[10, 27], [14, 31], [16, 24]], 1.4, INK))}
      ${P(rr(32, 40, 56, 50, 14), c, { o: [48, 50], hl: [42, 52, 3, 9, 0] }, Q('M32 56H88V62H32Z', lt(c, 0.35)))}
      ${P(ell(60, 40, 22, 6), dk(c, 0.12), { hl: false })}
    </g>`;
  });
  def('home', 'soap', { c: 'pink (default)' }, (p) => {
    const c = pick(p, 'c', PAL.pink);
    return html`<g>
      ${P('M10 70Q10 56 22 54H78Q90 56 90 70V78Q90 90 78 90H22Q10 90 10 78Z', c, { hl: [24, 62, 8, 2.4, 0], o: [40, 60] }, Q('M12 72H88V78Q88 88 78 88H22Q12 88 12 78Z', dk(c, 0.1)))}
      ${[[30, 42, 12], [54, 32, 9], [72, 44, 7], [44, 14, 7], [70, 18, 5]].map(([x, y, r]) => html`${F(circ(x, y, r), '#e7f7ff', DW)}${HL(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.2, -35, 0.9)}`)}
    </g>`;
  });
  def('home', 'towel', { c: 'teal (default)', c2: 'stripe colour' }, (p) => {
    const c = pick(p, 'c', PAL.teal), c2 = pick(p, 'c2', CREAM);
    return html`<g>
      ${P('M26 18Q26 10 34 10H66Q74 10 74 18V40H26Z', dk(c, 0.14), { hl: false })}
      ${BAR('M8 16H92', '#c7cfe0', 5)}${P(circ(8, 16, 5), '#c7cfe0', { hl: false })}${P(circ(92, 16, 5), '#c7cfe0', { hl: false })}
      ${P('M22 18Q22 12 30 12H70Q78 12 78 18V86H22Z', c, { o: [40, 30], hl: [30, 30, 3, 12, 0] }, html`${Q('M22 64H78V70H22Z', c2)}${Q('M22 74H78V77H22Z', c2)}${L('M22 22Q50 30 78 22', DW, INK, 0.5)}`)}
      ${L('M27 86v6M35 86v6M43 86v6M51 86v6M59 86v6M67 86v6M74 86v6', DW * 1.2, INK, 0.9)}
    </g>`;
  });
  def('home', 'sponge', {}, () => html`<g>
    ${P(rr(10, 40, 80, 46, 12), PAL.yellow, { o: [36, 52], hl: false }, dotsIn([[24, 64], [40, 74], [56, 62], [72, 74], [34, 56], [62, 80], [80, 60]], 2.6, '#e0b52a'))}
    ${P(rr(10, 28, 80, 18, 8), PAL.green, { hl: [24, 32, 8, 2, 0] })}
  </g>`);
  def('home', 'toothbrush', { c: 'blue (default) handle' }, (p) => html`<g transform=${rot(-35)}>
    ${P(rr(6, 46, 70, 12, 6), pick(p, 'c', PAL.blue), { hl: [16, 49, 10, 1.6, 0] })}
    ${P(rr(70, 40, 24, 10, 3), '#fffaf3', { hl: false, sc: '#e6e8f2' }, L('M75 40V50M80 40V50M85 40V50M90 40V50', DW * 0.7, PAL.teal, 1))}
    ${P(rr(68, 48, 28, 7, 3), pick(p, 'c', PAL.blue), { hl: false })}
  </g>`);
  def('home', 'lamp', { c: 'yellow (default) shade' }, (p) => {
    const c = pick(p, 'c', PAL.yellow);
    return html`<g>
      ${P(rr(26, 84, 48, 10, 5), PAL.purple, { hl: false })}${P(rr(45, 50, 10, 36, 4), PAL.wood, { hl: false })}
      ${P('M28 14H72L88 56H12Z', c, { o: [40, 26], hl: [30, 30, 2.6, 9, 20] }, L('M14 50H86', DW, '#fff', 0.6))}
    </g>`;
  });
  def('home', 'spade', { c: 'blue (default)' }, (p) => html`<g transform=${rot(30)}>
    ${P(rr(44, 4, 12, 52, 6), PAL.yellow, { hl: false })}${P(rr(36, 4, 28, 10, 5), PAL.yellow, { hl: false })}
    ${P('M30 54H70V74Q70 96 50 96Q30 96 30 74Z', pick(p, 'c', PAL.blue), { o: [42, 62], hl: [38, 64, 2.6, 8, 0] })}
  </g>`);
  def('home', 'lock', { c: 'red (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${K('M30 46V30Q30 10 50 10Q70 10 70 30V46', SW * 3.6)}${K('M30 46V30Q30 10 50 10Q70 10 70 30V46', SW * 1.6, '#d6dcea')}
      ${P(rr(16, 42, 68, 52, 12), c, { o: [34, 54], hl: [26, 52, 7, 3, 0] }, html`${F('M50 56A7 7 0 0 1 54 69L56 82H44L46 69A7 7 0 0 1 50 56Z', INK, 0)}`)}
    </g>`;
  });
  def('home', 'paintPot', { c: "red (default), any colour, or 'rainbow'" }, (p) => {
    const rainbow = p.c === 'rainbow', c = rainbow ? PAL.blue : pick(p, 'c', PAL.red), R = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple];
    const drip = 'M14 34H86V52Q80 60 74 52Q68 46 62 56Q56 64 50 52Q44 44 38 54Q30 62 22 50Q18 46 14 50Z';
    return html`<g>
      ${P('M14 34H86V84Q86 92 78 92H22Q14 92 14 84Z', '#d6dcea', { o: [34, 44], sc: '#b9c2d6', hl: [22, 62, 3, 10, 0] }, rainbow
        ? html`${R.map((cc, i) => Q(`M${14 + i * 12} 34H${26 + i * 12}V${[50, 58, 48, 60, 52, 56][i]}Q${20 + i * 12} ${[56, 64, 54, 66, 58, 62][i]} ${14 + i * 12} ${[50, 58, 48, 60, 52, 56][i]}Z`, cc))}`
        : Q(drip, c))}
      ${P(ell(50, 34, 36, 9), rainbow ? '#b9c2d6' : dk(c, 0.1), { hl: false }, rainbow
        ? html`${R.map((cc, i) => Q(`M${f(19 + i * 10.3)} 35a5.2 5.6 0 1 0 10.4 0a5.2 5.6 0 1 0 -10.4 0Z`, cc))}`
        : Q(ell(50, 35, 31, 6), c))}${HL(40, 33, 9, 2, 0, 0.5)}
    </g>`;
  });
  def('home', 'brush', { c: 'blue (default) paint' }, (p) => html`<g transform=${rot(38)}>
    ${P(rr(43, 38, 14, 58, 7), PAL.wood, { hl: [47, 52, 1.6, 10, 0] })}
    ${P(rr(41, 28, 18, 14, 3), '#d6dcea', { hl: false })}
    ${P('M42 30Q40 10 50 2Q60 10 58 30Z', pick(p, 'c', PAL.blue), { hl: false })}
  </g>`);
  def('home', 'candle', { c: 'blue (default)', lit: 'false hides the flame' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${p.lit !== false && P('M50 4Q64 20 58 30Q54 36 50 36Q46 36 42 30Q36 20 50 4Z', PAL.orange, { hl: false }, Q('M50 16Q56 26 53 31Q50 34 47 31Q44 26 50 16Z', PAL.yellow))}
      ${K('M50 36V42', SW * 0.9)}
      ${P(rr(38, 42, 24, 52, 6), c, { hl: [43, 52, 1.6, 9, 0] }, html`${L('M38 54L62 46M38 68L62 60M38 82L62 74', 4, CREAM, 0.9)}`)}
    </g>`;
  });
  def('home', 'cake', { c: 'pink (default) icing', candles: 'false leaves the top bare so a game can place its own candles' }, (p) => {
    const c = pick(p, 'c', PAL.pink);
    return html`<g>
      ${P(ell(50, 88, 46, 8), '#d6dcea', { hl: false })}
      ${P('M12 50H88V84Q88 88 84 88H16Q12 88 12 84Z', '#ffe1a6', { o: [36, 60], hl: false }, html`${Q('M12 64H88V70H12Z', PAL.red)}`)}
      ${P('M10 48Q10 36 22 36H78Q90 36 90 48V54Q84 60 78 54Q72 64 64 54Q57 62 50 54Q43 62 36 54Q28 64 22 54Q16 60 10 54Z', c, { o: [40, 42], hl: [26, 42, 10, 2.4, 0] })}
      ${p.candles === false ? null : [30, 50, 70].map((x) => html`${P(rr(x - 3.5, 16, 7, 20, 3), PAL.blue, { hl: false })}${P(`M${x} 2Q${x + 7} 10 ${x + 3.5} 14Q${x} 17 ${x - 3.5} 14Q${x - 7} 10 ${x} 2Z`, PAL.orange, { hl: false })}`)}
    </g>`;
  });
  def('pond', 'tinCan', {}, () => html`<g>
    ${P('M22 24H78V82Q78 90 70 90H30Q22 90 22 82Z', '#c7cfe0', { o: [36, 40], sc: '#a9b3c9', hl: [30, 40, 3, 12, 0] }, html`${Q('M22 42H78V68H22Z', PAL.orange)}${L('M22 42H78M22 68H78', DW)}${L('M22 32H78M22 80H78', DW * 0.7)}`)}
    ${P(ell(50, 24, 28, 7), '#a9b3c9', { hl: false }, L('M30 24Q50 18 70 24', DW * 0.8))}
  </g>`);
  def('pond', 'bottle', { c: 'green (default) glass' }, (p) => {
    const c = pick(p, 'c', '#7fd8a8');
    return html`<g transform=${rot(-20)}>
      ${P('M40 9H60V28Q74 36 74 52V88Q74 94 68 94H32Q26 94 26 88V52Q26 36 40 28Z', c, { o: [42, 40], hl: [36, 56, 2.6, 14, 0] }, Q('M26 58H74V76H26Z', '#fff3dc'))}
      ${P(rr(38, 5, 24, 10, 3), PAL.red, { hl: false })}
    </g>`;
  });
  def('home', 'pillow', { c: 'blue (default)' }, (p) => {
    const c = pick(p, 'c', '#9fd0ff');
    return P('M10 34Q10 22 24 24Q50 28 76 24Q90 22 90 34V70Q90 82 76 80Q50 76 24 80Q10 82 10 70Z', c, { o: [36, 40], hl: [26, 34, 9, 3, -5] }, dotsIn([[30, 44], [50, 52], [70, 44], [40, 64], [62, 66]], 2.8, '#fffaf3'));
  });

  /* ================= CONTAINERS ================= */
  def('container', 'basket', { c: 'ribbon colour (default red)', fill: "'apples' | 'strawberries' | any object name, peeking out (default empty)" }, (p) => {
    const c = pick(p, 'c', PAL.red), W1 = '#d9994f';
    return html`<g>
      ${K('M20 48Q20 6 50 6Q80 6 80 48', SW * 3.2)}${K('M20 48Q20 6 50 6Q80 6 80 48', SW * 1.4, '#c98443')}
      ${p.fill === 'apples' ? html`${P(circ(36, 44, 12), PAL.red, { hl: [32, 40, 3, 2] })}${P(circ(60, 42, 13), PAL.red, { hl: [56, 38, 3, 2] })}${P(circ(48, 38, 11), PAL.green, { hl: [44, 34, 3, 2] })}`
        : p.fill === 'strawberries' ? [[-17, -18], [17, -18], [0, -24]].map(([dx, dy]) => SC(0.34, 50, 50, () => D.strawberry({}), dx, dy))
        : p.fill && D[p.fill] ? SC(0.56, 50, 50, () => D[p.fill]({}), 0, -16) : null}
      ${P('M8 48H92L82 90Q81 94 76 94H24Q19 94 18 90Z', W1, { o: [36, 56], hl: false }, html`
        ${L('M12 62H88M15 76H85', DW, '#a8652c', 0.9)}${L('M28 50L31 92M50 50V92M72 50L69 92', DW, '#a8652c', 0.9)}`)}
      ${P(rr(5, 42, 90, 12, 6), dk(W1, 0.08), { hl: [18, 45, 8, 1.6, 0] })}
      ${P(rp([[50, 50], [38, 42], [38, 58]], 3), c, { hl: false })}${P(rp([[50, 50], [62, 42], [62, 58]], 3), c, { hl: false })}${F(circ(50, 50, 3.8), c, DW)}
    </g>`;
  });
  // toyBox: open: true shows the lid flipped up behind; lid: false leaves it off so toyBoxLid can be drawn and animated
  // separately (toyBoxLid uses the same 100 box; its hinge is the back edge at (50, 38)).
  const toyLid = (c) => P(rr(5, 28, 90, 15, 7), lt(c, 0.12), { hl: [22, 32, 10, 2, 0] }, F(rr(42, 38, 16, 6, 3), PAL.yellow, DW));
  def('container', 'toyBox', { c: 'red (default) or any colour', open: 'true: lid up', lid: 'false: no lid (draw toyBoxLid on top)', fill: 'with open: an object name peeking out (one example inside)' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${p.open && html`${P('M12 40L18 6H82L88 40Z', lt(c, 0.12), { hl: false, o: [40, 20] }, Q('M20 34L24 12H76L80 34Z', dk(c, 0.18)))}${P(ell(50, 41, 42, 6), '#4b3a5e', { hl: false })}${p.fill && D[p.fill] ? SC(0.5, 50, 50, () => D[p.fill]({}), 0, -12) : null}`}
      ${P(rr(8, 38, 84, 56, 10), c, { o: [30, 48], hl: [18, 54, 3, 10, 0] }, html`${Q(rr(8, 38, 84, 10, 5).d, dk(c, 0.14))}
        ${P(rp(starPts(50, 68, 13, 6), 2), PAL.yellow, { hl: false, w: DW })}${F(circ(25, 74, 5), PAL.blue, DW)}${F(circ(75, 74, 5), PAL.green, DW)}`)}
      ${!p.open && p.lid !== false && toyLid(c)}
    </g>`;
  });
  def('container', 'toyBoxLid', { c: 'same colour as the box' }, (p) => toyLid(pick(p, 'c', PAL.red)));
  def('container', 'closet', { c: 'purple (default) or wood' }, (p) => {
    const c = pick(p, 'c', PAL.purple);
    return html`<g>
      ${P(rr(10, 84, 10, 12, 3), dk(c, 0.25), { hl: false })}${P(rr(80, 84, 10, 12, 3), dk(c, 0.25), { hl: false })}
      ${P(rr(12, 10, 76, 78, 8), c, { o: [30, 24], hl: false }, html`${F(rr(17, 18, 31, 64, 5), lt(c, 0.25), DW)}${F(rr(52, 18, 31, 64, 5), lt(c, 0.25), DW)}
        ${F(circ(43, 50, 3), PAL.yellow, DW)}${F(circ(57, 50, 3), PAL.yellow, DW)}${HL(24, 30, 2.4, 9, 0)}${HL(59, 30, 2.4, 9, 0)}`)}
      ${P(rr(6, 4, 88, 12, 5), dk(c, 0.12), { hl: false })}
    </g>`;
  });
  def('container', 'fishBowl', { fish: 'number of fish 0..2 (default 1)' }, (p) => {
    const n = pick(p, 'fish', 1);
    return html`<g>
      ${P('M30 14H70V20Q94 32 94 58Q94 90 50 92Q6 90 6 58Q6 32 30 20Z', '#d8f1ff', { o: [40, 40], sc: '#bfe3f7', hl: [24, 44, 4, 12, 20] }, html`
        ${Q('M8 46Q50 40 92 46Q96 58 94 66Q92 88 50 90Q8 88 6 66Q4 58 8 46Z', '#8fd3ff')}${L('M8 46Q50 40 92 46', DW, '#fff', 0.8)}
        ${Q('M16 80Q50 74 84 80Q74 90 50 90Q26 90 16 80Z', '#f2cf73')}
        ${n > 0 && SC(0.5, 0, 0, () => D.fish({ c: PAL.orange }), 16, 30)}
        ${n > 1 && html`<g transform="translate(84 50) scale(-1 1)">${SC(0.36, 0, 0, () => D.fish({ c: PAL.red }))}</g>`}`)}
      ${P(rr(26, 8, 48, 10, 5), '#d8f1ff', { hl: false, sc: '#bfe3f7' })}
    </g>`;
  });
  def('container', 'bin', { c: 'green (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.green);
    return html`<g>
      ${P('M16 30H84L78 88Q77 94 71 94H29Q23 94 22 88Z', c, { o: [34, 40], hl: [26, 46, 3, 12, 6] }, L('M36 40L38 84M50 40V84M64 40L62 84', SW * 0.7, dk(c, 0.25), 1))}
      ${P(rr(10, 20, 80, 14, 7), dk(c, 0.1), { hl: [22, 24, 8, 2, 0] })}
      ${BAR('M40 20V14Q40 10 44 10H56Q60 10 60 14V20', dk(c, 0.2), 4)}
    </g>`;
  });
  def('container', 'lunchbox', { c: 'orange (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.orange);
    return html`<g>
      ${BAR('M34 28V18Q34 12 40 12H60Q66 12 66 18V28', dk(c, 0.2), 5)}
      ${P(rr(8, 26, 84, 66, 12), c, { o: [30, 40], hl: [20, 38, 3, 10, 0] }, html`${Q(rr(8, 26, 84, 20, 10).d, dk(c, 0.12))}${L('M8 46H92')}${F(rr(42, 40, 16, 12, 3), PAL.yellow, DW)}${P(circ(30, 70, 7), PAL.red, { hl: false, w: DW })}${P(rp(starPts(68, 70, 9, 4.5), 1.5), PAL.yellow, { hl: false, w: DW })}`)}
    </g>`;
  });
  def('container', 'nest', { eggs: 'number of eggs 0..3 (default 0)', hollows: 'number of empty egg spots 0..3' }, (p) => {
    const n = pick(p, 'eggs', 0), h = pick(p, 'hollows', 0), pos = [[50, 44], [32, 48], [68, 48]].slice(0, 3);
    return html`<g>
      ${BAR('M13 52L7 43M22 48L19 37M80 48L83 37M87 52L93 44M36 46L34 37M66 46L69 38', '#8a5a2b', 3)}
      ${P(ell(50, 52, 44, 14), '#8a5a2b', { hl: false })}
      ${pos.slice(0, Math.max(n, h)).map(([x, y], i) => (i < n ? P(`M${x} ${y - 22}C${x + 12} ${y - 22} ${x + 15} ${y - 6} ${x + 15} ${y}C${x + 15} ${y + 9} ${x + 8} ${y + 13} ${x} ${y + 13}C${x - 8} ${y + 13} ${x - 15} ${y + 9} ${x - 15} ${y}C${x - 15} ${y - 6} ${x - 12} ${y - 22} ${x} ${y - 22}Z`, PAL.cream, { sc: '#ecd8b8', o: [x - 4, y - 10], hl: [x - 6, y - 10, 2.6, 5, 20] })
        : html`<path d=${`M${x} ${y - 20}C${x + 11} ${y - 20} ${x + 14} ${y - 6} ${x + 14} ${y}C${x + 14} ${y + 8} ${x + 8} ${y + 12} ${x} ${y + 12}C${x - 8} ${y + 12} ${x - 14} ${y + 8} ${x - 14} ${y}C${x - 14} ${y - 6} ${x - 11} ${y - 20} ${x} ${y - 20}Z`} fill=${INK} opacity=".12" stroke=${INK} stroke-width=${DW} stroke-dasharray="4 4" stroke-opacity=".5"/>`))}
      ${P('M4 54Q6 90 50 92Q94 90 96 54Q80 62 50 62Q20 62 4 54Z', '#b57b45', { o: [40, 62], hl: false }, html`${L('M10 62Q30 74 52 70M30 82Q50 86 70 78M60 66Q78 70 90 62M16 74Q22 82 34 84', DW, '#7a4a25', 0.9)}${L('M44 76l10 -6M66 80l8 -8M22 66l8 4', DW, '#e2b07a', 1)}`)}
    </g>`;
  });
  // train wagon (Color Train): open top so a rider can sit inside
  def('container', 'wagon', { c: 'red (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${P(rr(3, 64, 9, 7, 3), '#5b5470', { hl: false })}${P(rr(88, 64, 9, 7, 3), '#5b5470', { hl: false })}
      ${P(rr(8, 30, 84, 44, 8), c, { o: [30, 40], hl: [18, 42, 3, 8, 0] }, html`${Q(rr(8, 30, 84, 10, 5).d, dk(c, 0.15))}${L('M8 40H92')}${F(rr(18, 48, 26, 16, 5), lt(c, 0.3), DW)}${F(rr(56, 48, 26, 16, 5), lt(c, 0.3), DW)}`)}
      ${[28, 72].map((x) => P(circ(x, 78, 12), '#4a4560', { hl: false }, html`${Q(circ(x, 78, 5), '#d9d4e6')}${dot(x, 78, 1.8)}`))}
    </g>`;
  });
  // pull wagon (Find It: Penguin pulls the wagon home)
  def('container', 'cart', { c: 'red (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      ${BAR('M82 56L91 30', '#5b5470', 4)}${P(rr(85, 22, 10, 9, 4), '#5b5470', { hl: false })}
      ${P('M6 40H88L82 70H12Z', c, { o: [30, 48], hl: [16, 48, 8, 2, 0] }, Q('M7 40H87L86 47H8Z', dk(c, 0.18)))}
      ${[26, 68].map((x) => P(circ(x, 78, 12), '#4a4560', { hl: false }, html`${Q(circ(x, 78, 5), '#d9d4e6')}${dot(x, 78, 1.8)}`))}
    </g>`;
  });
  def('container', 'fridge', { c: 'light blue (default)' }, (p) => {
    const c = pick(p, 'c', '#bfe6ff');
    return html`<g>
      ${P(rr(18, 4, 64, 92, 10), c, { o: [36, 20], sc: dk(c, 0.1), hl: [26, 20, 2.6, 10, 0] }, html`${L('M18 38H82')}${F(rr(70, 14, 5, 16, 2.5), '#d6dcea', DW)}${F(rr(70, 46, 5, 24, 2.5), '#d6dcea', DW)}
        ${P(circ(36, 58, 5), PAL.red, { hl: false, w: DW })}${P(rp(starPts(50, 74, 7, 3.5), 1.5), PAL.yellow, { hl: false, w: DW })}${P(rp([[30, 18], [40, 18], [35, 28]], 2), PAL.green, { hl: false, w: DW })}`)}
    </g>`;
  });
  // open tote bag (Pack the Bag): things can be dropped in from the top
  def('container', 'bag', { c: 'teal (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.teal);
    return html`<g>
      ${BAR('M28 38Q28 10 50 10Q72 10 72 38', dk(c, 0.2), 6)}
      ${P(ell(50, 40, 42, 8), dk(c, 0.35), { hl: false })}
      ${P('M8 40Q50 50 92 40L86 86Q85 94 76 94H24Q15 94 14 86Z', c, { o: [34, 52], hl: [22, 56, 3, 10, 10] }, html`${Q('M11 58Q50 66 89 58L88 66Q50 74 12 66Z', lt(c, 0.4))}${F(circ(50, 80, 6), PAL.yellow, DW)}`)}
    </g>`;
  });
