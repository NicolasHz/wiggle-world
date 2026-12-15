  /* ---------- 51 restyle: the few drawings the nine older games still needed ----------
     bush, mud, bathtub, bud, bloom, and the kid's face (in parts, so My Face can make each part tappable). */
  const BUSH_G = '#3fa860';
  def('nature', 'bush', { c: 'green (default) leaves' }, (p) => {
    const c = pick(p, 'c', BUSH_G);
    return html`<g>
      ${P('M12 93A15 15 0 0 1 7 68A17 17 0 0 1 27 45A21 21 0 0 1 63 30A19 19 0 0 1 87 53A12 12 0 0 1 90 68A20 20 0 0 1 88 93Z', c, { o: [38, 44], k: 0.88, hl: [30, 42, 7, 3.6, -35] },
        html`${L('M22 66q5 5 10 2M52 48q5 5 10 2M70 70q5 5 10 2M34 84q5 4 10 1', DW, dk(c, 0.32), 0.6)}${dot(60, 66, 3, PAL.red)}${dot(40, 60, 3, PAL.red)}${dot(78, 84, 3, PAL.red)}`)}
    </g>`;
  });
  def('home', 'mud', { c: 'brown (default)' }, (p) => {
    const c = pick(p, 'c', '#8b5a3c');
    return html`<g>${P('M50 12Q66 8 72 25Q94 25 90 47Q99 67 79 77Q70 94 50 87Q30 96 21 77Q3 67 11 47Q5 27 27 25Q33 10 50 12Z', c, { o: [42, 40], k: 0.88, hl: [34, 30, 7, 3.2, -30] },
      html`${dot(66, 52, 5, dk(c, 0.3), 0.6)}${dot(36, 60, 4, dk(c, 0.3), 0.6)}${dot(56, 68, 3, dk(c, 0.3), 0.6)}`)}</g>`;
  });
  def('home', 'bathtub', { foam: 'true adds a heap of bubbles on the rim (default false)' }, (p) => html`<g>
    ${P(circ(22, 91, 5.5), '#c7c1d6', { hl: false })}${P(circ(78, 91, 5.5), '#c7c1d6', { hl: false })}
    ${BAR('M12 40V26Q12 20 20 20H28', '#c7c1d6', 5)}
    ${P('M6 46H94L89 74Q85 91 66 91H34Q15 91 11 74Z', '#f4f7ff', { sc: '#cddcf0', o: [30, 50], k: 0.9, hl: [24, 60, 5, 2.6, -30] }, Q('M9 60H91L89.4 68H10.6Z', '#8cc8ff'))}
    ${P(rr(2, 38, 96, 12, 6), '#ffffff', { sc: '#dde6f5', o: [20, 40], k: 0.92, hl: [22, 42, 6, 1.8, 0] })}
    ${p.foam ? html`${[[18, 36, 9], [34, 29, 11], [54, 32, 10], [70, 28, 9], [84, 36, 8]].map(([x, y, r]) => P(circ(x, y, r), '#ffffff', { sc: '#d6e6f7', o: [x - 3, y - 3], k: 0.86, hl: [x - 3, y - 3, 2.4, 1.4, -30] }))}
      ${[[44, 14, 4.5], [76, 14, 3.5], [24, 18, 3.4]].map(([x, y, r]) => P(circ(x, y, r), '#d8efff', { sc: '#a8d4f5', hl: [x - 1, y - 1, 1.3, 0.8, -30], w: SW * 0.7 }))}` : null}
  </g>`);
  def('nature', 'bud', { c: 'pink (default) petals' }, (p) => {
    const c = pick(p, 'c', PAL.pink);
    return html`<g>
      ${P('M50 10C74 26 78 58 50 88C22 58 26 26 50 10Z', c, { o: [44, 34], k: 0.88, hl: [40, 30, 3, 8, 15] }, L('M50 22Q46 48 50 70', DW, dk(c, 0.3), 0.55))}
      ${P('M50 92C28 92 18 70 22 52C38 58 50 72 50 92Z', '#34b866', { hl: false })}${P('M50 92C72 92 82 70 78 52C62 58 50 72 50 92Z', '#2fa85a', { hl: false })}
    </g>`;
  });
  def('nature', 'bloom', { c: 'pink (default) petals', face: 'false hides the smile' }, (p) => {
    const c = pick(p, 'c', PAL.pink);
    return html`<g>
      ${[0, 60, 120, 180, 240, 300].map((a) => { const x = 50 + 24 * Math.cos((a - 90) * Math.PI / 180), y = 50 + 24 * Math.sin((a - 90) * Math.PI / 180); return P(circ(x, y, 16), c, { o: [x - 5, y - 5], k: 0.88, hl: false }); })}
      ${P(circ(50, 50, 16), PAL.yellow, { hl: [44, 43, 4, 2.4, -35] }, p.face === false ? null : face(50, 50, 0.95))}
    </g>`;
  });

  /* kid's face, drawn in 100 box in parts; part(name, g) lets a game wrap each part (tap target).
     names: ears, head, hair, cheeks, eyes, nose, mouth. Used whole as the 'kidFace' object. */
  const SKIN = '#ffc994', SKIN_D = '#f0a877', HAIR = '#8a4b2a';
  function kidFaceG(part = (n, g) => g) {
    return html`<g>
      ${part('ears', html`${P(circ(13, 58, 9), '#f6b47e', { o: [11, 55], hl: false }, dot(13, 58, 4, '#e8955a'))}${P(circ(87, 58, 9), '#f6b47e', { o: [85, 55], hl: false }, dot(87, 58, 4, '#e8955a'))}`)}
      ${P(circ(50, 57, 35), SKIN, { sc: SKIN_D, o: [43, 48], k: 0.9, hl: [33, 44, 6, 3.4, -35] })}
      ${part('hair', html`${P(circ(50, 12, 6.4), HAIR, { hl: false })}${P('M16 52C10 22 32 9 50 10C68 9 90 22 84 52C79 42 71 36 63 35C65 40 63 44 59 46C53 38 41 36 35 38C37 42 35 46 31 47C27 42 22 44 16 52Z', HAIR, { o: [40, 26], k: 0.9, hl: [32, 22, 6, 2.6, -30] })}`)}
      ${part('cheeks', html`${Q(ell(26, 72, 6.5, 4), '#ff7fa0', 0.6)}${Q(ell(74, 72, 6.5, 4), '#ff7fa0', 0.6)}`)}
      ${part('eyes', html`${F(ell(36, 58, 7.2, 8.2), '#fff', SW * 0.7)}${F(ell(64, 58, 7.2, 8.2), '#fff', SW * 0.7)}${dot(37.4, 60, 4.4)}${dot(65.4, 60, 4.4)}${dot(38.8, 58, 1.6, '#fff')}${dot(66.8, 58, 1.6, '#fff')}`)}
      ${part('nose', P(ell(50, 70, 5.6, 4.2), '#f09a6a', { sc: '#d8794a', o: [48, 68], hl: [48, 68.6, 1.8, 1, -20] }))}
      ${part('mouth', html`${F('M37 79Q50 94 63 79Q50 84 37 79Z', '#c2334f', SW * 0.7)}${Q('M44 85.5Q50 89 56 85.5Q50 83.4 44 85.5Z', '#ff7f96')}`)}
    </g>`;
  }
  def('game', 'kidFace', {}, () => kidFaceG());
