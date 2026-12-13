
  /* ================= SMALL EXTRAS ================= */
  def('game', 'bubble', { fruit: 'optional object name floating inside (Pop! level 3)' }, (p) => html`<g>
    ${p.fruit && D[p.fruit] ? SC(0.56, 50, 50, () => D[p.fruit]({})) : null}
    <circle cx="50" cy="50" r="44" fill="#d8f2ff" opacity=".38"/>
    <path d="M50 6a44 44 0 1 0 0.01 0Z" fill="none" stroke=${INK} stroke-width=${SW * 0.7} opacity=".8"/>
    <path d="M22 34Q28 18 44 14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>${dot(70, 24, 3.4, '#fff', 0.9)}
    <path d="M74 70Q68 80 58 84" fill="none" stroke="#b9e3ff" stroke-width="4" stroke-linecap="round"/>
  </g>`);
  def('home', 'chair', { c: 'pink (default) cushion' }, (p) => {
    const c = pick(p, 'c', PAL.pink), w = PAL.wood;
    return html`<g>
      ${P(rr(20, 60, 10, 34, 4), dk(w, 0.12), { hl: false })}${P(rr(70, 60, 10, 34, 4), dk(w, 0.12), { hl: false })}
      ${P(rr(20, 6, 60, 52, 12), w, { o: [40, 20], hl: [30, 16, 2.4, 8, 0] }, F(rr(30, 16, 40, 32, 8), c, DW))}
      ${P(rr(12, 52, 76, 14, 6), dk(w, 0.06), { hl: [24, 56, 10, 2, 0] })}
    </g>`;
  });
  def('home', 'door', { c: 'blue (default) door', c2: 'keyhole plate colour (default = c)', open: 'true shows it open' }, (p) => {
    const c = pick(p, 'c', PAL.blue), c2 = pick(p, 'c2', c), arch = 'M18 94V42Q18 8 50 8Q82 8 82 42V94Z';
    if (p.open) return html`<g>${P(arch, '#4b3a5e', { hl: false, flat: true })}${P('M82 42V94L94 98V38Q92 20 82 14Z', dk(c, 0.1), { hl: false })}${P(rr(4, 92, 92, 6, 3), PAL.wood, { hl: false })}</g>`;
    return html`<g>${P(arch, c, { o: [40, 30], hl: [30, 30, 3, 12, 0] }, html`${L('M34 14V94M50 8V94M66 14V94', DW, dk(c, 0.3), 0.8)}`)}
      ${P(rr(54, 46, 20, 30, 7), c2, { hl: false }, F('M64 53A4 4 0 0 1 66.5 60L68 68H60L61.5 60A4 4 0 0 1 64 53Z', INK, 0))}
      ${P(rr(4, 92, 92, 6, 3), PAL.wood, { hl: false })}</g>`;
  });
  def('home', 'showerHead', { c: 'teal (default)' }, (p) => {
    const c = pick(p, 'c', PAL.teal);
    return html`<g>
      ${BAR('M70 92Q90 70 70 56Q56 46 62 34', '#c7cfe0', 6)}
      ${html`<g transform=${rot(-35, 46, 34)}>${P(rr(40, 30, 14, 40, 7), c, { hl: false })}${P(ell(47, 26, 22, 12), c, { hl: [40, 20, 6, 2, 0] }, dotsIn([[38, 28], [46, 30], [54, 28], [42, 24], [50, 24]], 1.6, INK))}</g>`}
      ${[[16, 52], [24, 64], [10, 70], [30, 76], [18, 84]].map(([x, y]) => P(`M${x} ${y - 6}Q${x + 4} ${y} ${x} ${y + 3}Q${x - 4} ${y} ${x} ${y - 6}Z`, '#8fd3ff', { hl: false, w: DW }))}
    </g>`;
  });
