
  /* ================= NATURE ================= */
  def('nature', 'flower', { c: 'pink (default) petals' }, (p) => {
    const c = pick(p, 'c', PAL.pink);
    return html`<g>
      ${BAR('M50 60Q48 78 51 91', '#2fa85a', 5)}
      ${P('M51 84C38 82 26 72 22 62C36 62 46 70 51 84Z', LEAF, { hl: false })}${P('M51 78C62 76 74 66 78 56C64 56 54 64 51 78Z', '#34b866', { hl: false })}
      ${[0, 60, 120, 180, 240, 300].map((a) => { const x = 50 + 18 * Math.cos((a - 90) * Math.PI / 180), y = 36 + 18 * Math.sin((a - 90) * Math.PI / 180); return P(circ(x, y, 13), c, { o: [x - 4, y - 4], k: 0.88, hl: false }); })}
      ${P(circ(50, 36, 11), PAL.yellow, { hl: [46.5, 32.5, 3, 2] }, dotsIn([[46, 40], [53, 38], [50, 32]], 1.3, '#e0a21c'))}
    </g>`;
  });
  def('nature', 'tree', { c: 'green (default) leaves' }, (p) => {
    const c = pick(p, 'c', '#3cbf6a');
    return html`<g>
      ${P('M42 94L44 56H56L58 94Z', '#a8743f', { hl: false }, L('M48 70l-4 -6M53 80l4 -5', DW * 0.8))}
      ${P(bumps(50, 40, 36, 30, 9, 1.32, 10), c, { o: [40, 30], k: 0.88, hl: [36, 22, 7, 4, -30] }, L('M34 44q4 4 8 2M58 30q4 4 8 2M56 54q4 4 8 2', DW, dk(c, 0.3), 0.6))}
    </g>`;
  });
  def('nature', 'sun', { face: 'true (default) adds a face' }, (p) => html`<g>
    ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => html`<g transform=${rot(a, 50, 50)}>${P(rp([[44, 16], [56, 16], [50, 3]], 3), PAL.orange, { hl: false })}</g>`)}
    ${P(circ(50, 50, 30), PAL.yellow, { o: [42, 42], hl: [38, 36, 6, 3.6, -35] }, p.face === false ? null : html`${face(50, 50, 1.25)}${Q(ell(34, 58, 4.5, 2.8), CHEEK_C, 0.5)}${Q(ell(66, 58, 4.5, 2.8), CHEEK_C, 0.5)}`)}
  </g>`);
  const CHEEK_C = '#ff7fa0';
  def('nature', 'cloud', {}, () => P('M22 76Q6 76 7 61Q8 47 23 49Q22 29 42 28Q56 18 70 33Q89 31 91 51Q97 75 77 76Z', '#fffaf3', { o: [40, 40], sc: '#dfe9f5', hl: [36, 38, 8, 3.4, -20] }));
  def('nature', 'bird', { c: 'blue (default)' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${K('M44 82V93M56 82V93M39 93H48M51 93H60', SW * 0.85, PAL.orange)}
      ${P('M70 50L91 34Q98 44 93 51Q98 60 91 68Z', dk(c, 0.14), { hl: false }, L('M74 52L90 44M74 56L90 60', DW, INK, 0.5))}
      ${P('M47 22C68 22 80 38 78 57C76 75 62 85 45 85C27 85 17 71 19 54C21 37 31 22 47 22Z', c, { o: [38, 36], hl: [32, 32, 6, 3.6, -30] }, html`${Q('M24 62Q30 82 48 82Q62 80 66 70Q44 76 24 62Z', lt(c, 0.6))}`)}
      ${P('M42 46C54 38 70 46 74 62C62 66 46 60 42 46Z', dk(c, 0.12), { hl: false })}
      ${P(rp([[22, 39], [5, 45], [22, 51]], 3), PAL.orange, { hl: false })}
      ${dot(33, 38, 3.8)}${dot(34.3, 36.7, 1.3, '#fff')}
    </g>`;
  });
  def('nature', 'butterfly', { c: 'purple (default)' }, (p) => {
    const c = pick(p, 'c', PAL.purple), w2 = PAL.pink;
    const wings = (s) => html`<g transform=${s < 0 ? flipX(50) : null}>
      ${P('M48 56Q30 86 16 80Q4 72 18 60Q30 52 48 56Z', w2, { hl: false }, dot(22, 70, 4, CREAM))}
      ${P('M48 50Q34 14 16 16Q2 20 6 38Q10 52 48 50Z', c, { hl: [16, 26, 3, 5, -30] }, html`${dot(20, 32, 6, CREAM)}${dot(34, 30, 3.2, CREAM)}`)}</g>`;
    return html`<g>
      ${K('M48 30Q42 14 34 10M52 30Q58 14 66 10', SW * 0.8)}${dot(34, 10, 3.4)}${dot(66, 10, 3.4)}
      ${wings(1)}${wings(-1)}
      ${P(rr(44, 26, 12, 54, 6), '#5b3f6e', { hl: false })}
    </g>`;
  });
  def('nature', 'mushroom', {}, () => html`<g>
    ${P('M38 54H62L66 86Q66 94 58 94H42Q34 94 34 86Z', CREAM, { sc: '#ecd8b8', o: [44, 60], hl: false })}
    ${P('M8 58Q6 16 50 12Q94 16 92 58Q50 66 8 58Z', PAL.red, { o: [40, 30], hl: [30, 26, 7, 3.4, -30] }, html`${dot(30, 40, 7, CREAM)}${dot(56, 28, 6, CREAM)}${dot(74, 46, 6.5, CREAM)}${dot(50, 50, 4, CREAM)}`)}
  </g>`);
  def('nature', 'leaf', { c: 'green (default)' }, (p) => {
    const c = pick(p, 'c', PAL.green);
    return html`<g transform=${rot(-30)}>${BAR('M50 86V96', '#8a5a2b', 4)}${P('M50 4C76 20 82 58 50 88C18 58 24 20 50 4Z', c, { o: [44, 30], hl: [38, 28, 3, 8, 15] }, L('M50 14V84M50 36L36 26M50 50L64 40M50 62L36 52M50 72L62 64', DW))}</g>`;
  });
  def('nature', 'ladybug', {}, () => html`<g>
    ${K('M24 44L10 36M22 60L8 62M28 76L16 86M76 44L90 36M78 60L92 62M72 76L84 86', SW * 0.9)}
    ${P(circ(50, 26, 15), '#3b3350', { hl: false }, html`${dot(44, 22, 3.4, '#fff')}${dot(56, 22, 3.4, '#fff')}${dot(44.6, 22.4, 1.6)}${dot(56.6, 22.4, 1.6)}`)}
    ${P(circ(50, 60, 34), PAL.red, { o: [40, 48], hl: [34, 42, 6, 3.4, -35] }, html`${L('M50 28V94', SW * 0.9, INK, 1)}${[[36, 50, 6], [64, 50, 6], [32, 72, 5], [68, 72, 5], [44, 84, 4], [56, 84, 4]].map(([x, y, r]) => dot(x, y, r, '#3b3350'))}`)}
  </g>`);
  def('nature', 'bee', {}, () => html`<g>
    ${P('M44 40Q30 8 16 16Q8 26 24 36Q34 42 44 40Z', '#e3f4ff', { hl: false, sc: '#cfe8f8' })}${P('M54 38Q62 6 78 10Q90 18 76 32Q66 40 54 38Z', '#e3f4ff', { hl: false, sc: '#cfe8f8' })}
    ${P(rp([[88, 60], [98, 62], [88, 66]], 1.5), '#3b3350', { hl: false })}
    ${P(ell(54, 62, 36, 24), PAL.yellow, { o: [44, 52], hl: [36, 48, 6, 3, -20] }, html`${Q('M52 38.5Q60 60 52 85.5L62 85Q70 60 62 38.8Z', '#3b3350')}${Q('M72 42Q80 60 72 82L80 76Q86 62 80 46Z', '#3b3350')}`)}
    ${K('M28 46Q20 34 14 34M30 44Q28 30 22 26', SW * 0.7)}
    ${dot(30, 58, 3.6)}${dot(31.2, 56.8, 1.3, '#fff')}${K('M24 68Q28 72 32 70', DW)}
  </g>`);
  def('nature', 'rainbow', {}, () => html`<g>
    ${[[PAL.red, 40], [PAL.orange, 33], [PAL.yellow, 26], [PAL.green, 19], [PAL.blue, 12]].map(([c, r]) => html`<path d=${`M${50 - r} 70A${r} ${r} 0 0 1 ${50 + r} 70`} fill="none" stroke=${c} stroke-width="7.4"/>`)}
    ${K('M6.3 70A43.7 43.7 0 0 1 93.7 70M41.7 70A8.3 8.3 0 0 1 58.3 70', SW)}
    ${P('M2 82Q2 70 12 70Q14 60 24 64Q32 64 30 74Q34 84 26 86H8Q2 86 2 82Z', '#fffaf3', { sc: '#dfe9f5', hl: false })}
    ${P('M98 82Q98 70 88 70Q86 60 76 64Q68 64 70 74Q66 84 74 86H92Q98 86 98 82Z', '#fffaf3', { sc: '#dfe9f5', hl: false })}
  </g>`);
  def('nature', 'snail', {}, () => html`<g>
    ${P('M8 86Q8 72 24 72H72Q82 66 84 52Q84 44 90 44Q96 46 94 56Q92 76 80 86Z', '#b9e36e', { hl: false, sc: '#9fcd56' })}
    ${K('M86 46L82 30M92 46L96 30', SW * 0.8)}${dot(82, 29, 3.5)}${dot(96, 29, 3.5)}${dot(88, 54, 2.6)}
    ${P(circ(46, 50, 30), PAL.orange, { o: [38, 40], hl: [32, 32, 5, 3, -35] }, L('M46 50m-6 0a6 6 0 1 1 12 0a12 12 0 1 1 -24 0a18 18 0 1 1 36 0', SW * 0.8))}
  </g>`);
  def('nature', 'star', { c: 'yellow (default)' }, (p) => P(rp(starPts(50, 54, 46, 21), 5), pick(p, 'c', PAL.yellow), { o: [44, 44], hl: [42, 28, 3, 6, 20] }, html`<path d=${rp(starPts(50, 54, 28, 13), 3).d} fill="#fff" opacity=".25"/>`));
  def('nature', 'moon', {}, () => P('M62 8C36 10 18 30 18 54C18 78 38 96 62 94C76 93 86 86 92 76C84 80 76 82 68 80C50 76 38 62 38 46C38 30 48 16 62 8Z', '#ffe58a', { o: [34, 40], hl: [30, 40, 3, 10, 15] }, html`${dot(32, 66, 4, '#f2cc5b')}${dot(48, 80, 3, '#f2cc5b')}`));
  def('nature', 'shell', { c: 'pink (default)' }, (p) => {
    const c = pick(p, 'c', '#ffa3c4');
    return html`<g>${P('M50 6C76 6 94 30 92 54Q90 66 70 72H30Q10 66 8 54C6 30 24 6 50 6Z', c, { o: [40, 30], hl: [30, 26, 5, 3, -35] }, L('M50 10V70M50 10L30 70M50 10L70 70M50 10L14 58M50 10L86 58', DW, dk(c, 0.3), 0.8))}${P(rr(36, 68, 28, 16, 6), dk(c, 0.1), { hl: false })}</g>`;
  });
  def('nature', 'frog', { c: 'green (default)' }, (p) => {
    const c = pick(p, 'c', '#6fd66a');
    return html`<g>
      ${P(ell(24, 86, 16, 8), dk(c, 0.1), { hl: false })}${P(ell(76, 86, 16, 8), dk(c, 0.1), { hl: false })}
      ${P(ell(50, 64, 38, 28), c, { o: [40, 52], hl: [26, 52, 6, 3, -30] }, html`${Q(ell(50, 72, 22, 16), lt(c, 0.55))}${K('M30 58Q50 72 70 58', SW * 0.9)}${Q(ell(26, 56, 5, 3), CHEEK_C, 0.5)}${Q(ell(74, 56, 5, 3), CHEEK_C, 0.5)}`)}
      ${[30, 70].map((x) => P(circ(x, 34, 14), c, { hl: false }, html`${Q(circ(x, 33, 9), '#fffaf3')}${dot(x + 1, 34, 5)}${dot(x + 2.6, 32, 1.7, '#fff')}`))}
    </g>`;
  });
  def('nature', 'pot', { c: 'terracotta (default)' }, (p) => {
    const c = pick(p, 'c', '#e2865a');
    return html`<g>${P('M18 40H82L74 92H26Z', c, { o: [36, 50], hl: [28, 54, 3, 12, 8] })}${P(rr(12, 30, 76, 16, 6), dk(c, 0.08), { hl: [24, 34, 10, 2, 0] }, Q(ell(50, 31, 34, 4), '#7a4a2a'))}</g>`;
  });
  def('nature', 'seed', {}, () => P('M50 12C70 26 76 52 66 74C60 88 40 88 34 74C24 52 30 26 50 12Z', '#a8743f', { o: [44, 36], hl: [42, 34, 3, 9, 15] }, L('M50 20Q44 50 50 80', DW, '#7a4a25', 0.8)));
