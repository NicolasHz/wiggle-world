
  /* ================= FOODS ================= */
  const STEM = '#8a5a2b', LEAF = '#3fca74';
  const leaf = (d, c = LEAF, vein) => P(d, c, { hl: false }, vein ? L(vein, DW * 0.9) : null);

  def('food', 'apple', { c: 'red (default) or any colour' }, (p) => html`<g>
    ${BAR('M50 30 Q50 17 56 7', STEM, 5)}
    ${P('M50 27C40 19 14 18 11 44C8 70 27 93 41 93C45 93 47 91 50 91C53 91 55 93 59 93C73 93 92 70 89 44C86 18 60 19 50 27Z', pick(p, 'c', PAL.red), { o: [34, 36], k: 0.9, hl: [27, 45, 6, 11, 20] })}
    ${leaf('M54 24C58 10 70 5 84 9C79 22 67 28 54 24Z', LEAF, 'M57 22Q68 15 79 11')}
  </g>`);

  def('food', 'banana', {}, () => html`<g>
    ${P('M70 5H79V17H70Z', STEM, { hl: false, k: 0.85 })}
    ${P('M69 14C88 38 84 80 24 88Q13 89 11 83Q12 78 21 77C55 72 67 46 62 17Z', '#ffd23d', { sh: 'M69 14C88 38 84 80 24 88Q14 89 12 84C52 80 79 60 69 14Z', hl: [74, 40, 2.6, 9, 8] }, L('M67 23C71 48 58 70 26 81'))}
    ${dot(13, 82, 3.6, '#7a4a25')}
  </g>`);

  /* root vegetables: one upright drawing each, used as food (carrot is tilted) and, with grow, as a plant in a soil mound.
     grow: true (only the top shows) or a number 0..1 = how much of the root shows above the soil (garden rounds). */
  const VEG = {
    carrot: { top: 24, h: 74, draw: () => html`
      ${leaf('M45 30C40 16 44 7 49 1C55 7 59 16 55 30Z', LEAF)}${leaf('M46 30C34 25 28 14 28 6C38 8 47 17 51 28Z', '#34b866')}${leaf('M54 30C66 25 72 14 72 6C62 8 53 17 49 28Z', '#34b866')}
      ${P('M33 33C33 23 67 23 67 33C66 58 57 84 52 95C51 98 49 98 48 95C43 84 34 58 33 33Z', PAL.orange, { o: [42, 34], k: 0.86, hl: [41, 40, 3, 8, 0] }, html`${L('M37 46H45')}${L('M57 58H63')}${L('M41 70H47')}${L('M54 80H58')}`)}` },
    radish: { top: 38, h: 60, draw: () => html`
      ${leaf('M46 40C34 30 30 14 36 4C46 10 52 24 50 40Z', '#3fca74', 'M48 38Q42 22 38 8')}${leaf('M54 40C66 30 70 14 64 4C54 10 48 24 50 40Z', '#34b866', 'M52 38Q58 22 62 8')}
      ${P('M50 38C70 38 80 52 78 66C76 82 62 88 52 89L50 98L48 89C38 88 24 82 22 66C20 52 30 38 50 38Z', '#ff4d6d', { o: [40, 52], hl: [36, 56, 4, 8, 20] }, Q('M52 89C58 88 64 86 68 82C62 86 56 87 50 87Z', '#fff', 0.8))}` },
    beet: { top: 42, h: 57, draw: () => html`
      ${BAR('M44 44L36 20M56 44L64 18', '#c2185b', 3)}
      ${leaf('M36 24C22 20 18 6 24 2C36 4 40 14 36 24Z', '#2fa85a', 'M34 22Q28 12 26 6')}${leaf('M64 22C78 18 84 6 78 1C66 3 60 12 64 22Z', '#3fca74', 'M66 20Q72 10 76 5')}
      ${P('M50 42C72 42 84 56 80 70C76 84 60 88 54 92Q51 97 50 99Q49 97 46 92C40 88 24 84 20 70C16 56 28 42 50 42Z', '#9c2a6b', { o: [40, 54], hl: [34, 58, 4, 8, 20] }, L('M36 74q6 3 10 2M58 78q5 0 8-3', DW, '#fff', 0.35))}` },
    turnip: { top: 40, h: 59, draw: () => html`
      ${leaf('M44 42C30 34 26 16 32 6C42 12 48 26 48 42Z', '#3fca74', 'M46 40Q40 24 34 10')}${leaf('M56 42C70 34 74 16 68 6C58 12 52 26 52 42Z', '#34b866', 'M54 40Q60 24 66 10')}${leaf('M47 42C44 26 46 12 50 4C54 12 56 26 53 42Z', '#2fa85a')}
      ${P('M50 40C72 40 84 54 80 70C76 84 62 90 54 92Q51 97 50 99Q49 97 46 92C38 90 24 84 20 70C16 54 28 40 50 40Z', '#fffaf3', { o: [40, 54], sc: '#e6e0d4', hl: false },
        Q('M21.6 62C20 50 32 40 50 40C68 40 80 50 78.4 62Q50 70 21.6 62Z', '#b24fc0'))}${HL(34, 50, 4, 6, 20)}` },
    potato: { top: 46, h: 48, draw: () => {
      const lf = (x, y, a, c = '#3fca74', s = 1) => html`<g transform=${tr(x, y, s, a)}>${P(ell(0, 0, 7.5, 4.6), c, { o: [-3, -2], hl: false, k: 0.88 })}</g>`;
      return html`
      ${BAR('M50 52L50 20M49 40L30 26M51 36L70 22M50 30L38 14', '#2f8a4a', 3)}
      ${lf(30, 24, -150, '#2fa85a')}${lf(40, 33, -20, '#3fca74')}${lf(60, 41, 20, '#3fca74')}${lf(70, 20, -35, '#34b866')}${lf(62, 29, -160, '#2fa85a')}${lf(38, 12, -110, '#4fd47e')}${lf(50, 15, -85, '#4fd47e')}${lf(22, 33, 175, '#34b866')}
      ${P('M24 58C32 47 54 45 69 50C84 55 91 70 85 82C79 94 57 95 41 93C24 91 11 81 15 68C16 63 19 60 24 58Z', '#d9a35f', { o: [38, 56], k: 0.86, hl: [34, 59, 5, 3, -25] },
        html`${L('M44 62q3 2 6 0')}${L('M64 70q3 2 6 0')}${L('M30 78q3 2 6 0')}${L('M52 84q3 2 6 0')}${dotsIn([[58, 60], [36, 70], [70, 82], [22, 70]], 1.6, '#8a5a2b')}`)}`; } },
    onion: { top: 30, h: 68, draw: () => html`
      ${P('M42 40C40 26 40 14 43 2C48 5 50 12 50 22L50 40Z', '#7fd160', { o: [42, 20], hl: false }, L('M45 36Q44 20 45 8', DW * 0.9))}${P('M58 40C60 26 60 14 57 2C52 5 50 12 50 22L50 40Z', '#5cbf55', { o: [56, 20], hl: false })}${P('M44 42C38 34 32 24 30 12C37 14 44 22 50 40Z', '#4fb04e', { o: [38, 24], hl: false })}
      ${L('M46 96q-3 4-6 4M50 97v3M54 96q3 4 6 4', DW)}
      ${P('M50 30C53 42 82 46 82 70C82 86 68 94 50 94C32 94 18 86 18 70C18 46 47 42 50 30Z', '#eeae45', { o: [38, 56], k: 0.86, hl: [32, 62, 4, 9, 20] },
        html`${L('M50 34C44 50 36 62 36 92')}${L('M50 34C56 50 64 62 64 92')}${L('M50 34C50 52 50 70 50 94', DW, INK, 0.45)}`)}
      ${P('M44 34C46 30 54 30 56 34L54 44C52 46 48 46 46 44Z', '#f6e2a8', { o: [48, 34], hl: false, sc: '#d4b56e' })}` },
  };
  function vegDraw(name, p) {
    const v = VEG[name];
    if (!p.grow) return name === 'carrot' ? html`<g transform=${rot(38)}>${v.draw()}</g>` : SC(0.92, 50, 50, () => v.draw());
    const frac = typeof p.grow === 'number' ? p.grow : 0.22, dy = 66 - frac * v.h - v.top;
    return html`<g transform=${`translate(0 ${f(dy)})`}>${v.draw()}</g>
      ${P('M4 96Q8 70 50 64Q92 70 96 96Z', '#a8743f', { o: [40, 70], hl: false, sc: '#8a5a2b' }, html`${dotsIn([[22, 84], [40, 78], [62, 82], [78, 88], [50, 90], [30, 92]], 2.2, '#7a4a25')}${L('M16 80q8-4 14 0M64 76q8-4 14 0', DW, '#c98b55', 0.9)}`)}`;
  }
  ['carrot', 'radish', 'beet', 'turnip', 'potato', 'onion'].forEach((n) => def('food', n, { grow: 'true or 0..1: growing in a soil mound (garden rounds)' }, (p) => vegDraw(n, p)));

  def('food', 'strawberry', {}, () => {
    const seeds = [[34, 44], [50, 42], [66, 44], [26, 58], [42, 58], [58, 58], [74, 58], [34, 72], [50, 72], [66, 72], [42, 84], [58, 84]];
    return html`<g>
      ${P('M50 30C34 20 9 27 11 50C13 72 38 92 50 95C62 92 87 72 89 50C91 27 66 20 50 30Z', PAL.red, { o: [36, 40], k: 0.9, hl: [26, 50, 4, 9, 20] },
        seeds.map(([x, y]) => html`<ellipse cx=${x} cy=${y} rx="1.9" ry="3" fill="#fff3a8"/>`))}
      ${P(rp(starPts(50, 27, 23, 9, 6, -90), 3), LEAF, { hl: false })}
      ${BAR('M50 22Q50 12 55 6', '#2fa85a', 4.5)}
    </g>`;
  });

  // round cheese wheel with holes and a wedge cut out (reads as cheese, not cake)
  def('food', 'cheese', {}, () => {
    const Y = '#ffd23d', side = '#f2bb2a', cut = '#ffe58c', hole = '#e0a21c';
    return html`<g>
      ${Q('M8 40A42 18 0 0 1 92 40L92 64A42 18 0 0 1 71 79.6L50 64L35.6 80.9A42 18 0 0 1 8 64Z', side)}
      ${Q('M8 40V64A42 18 0 0 0 35.6 80.9V56.9A42 18 0 0 1 8 40Z', dk(side, 0.08))}
      ${Q('M50 40L71 55.6V79.6L50 64Z', dk(cut, 0.07))}
      ${Q('M50 40L35.6 56.9V80.9L50 64Z', cut)}
      ${Q('M50 40L71 55.6A42 18 0 1 0 35.6 56.9Z', Y)}
      ${html`<ellipse cx="30" cy="36" rx="6" ry="3" fill=${hole}/><ellipse cx="60" cy="28" rx="5" ry="2.4" fill=${hole}/><ellipse cx="80" cy="40" rx="4" ry="2" fill=${hole}/>
        <ellipse cx="18" cy="56" rx="3.2" ry="4.6" fill=${hole}/><ellipse cx="84" cy="60" rx="3" ry="4.4" fill=${hole}/><ellipse cx="42" cy="68" rx="2.6" ry="3.6" fill=${hole}/><ellipse cx="60" cy="66" rx="2.6" ry="3.6" fill=${dk(hole, 0.05)}/>`}
      ${HL(40, 30, 9, 2.6, -8)}
      ${L('M50 40V64')}${L('M71 55.6A42 18 0 0 0 92 40', DW)}
      ${K('M8 40A42 18 0 0 1 92 40L92 64A42 18 0 0 1 71 79.6L50 64L35.6 80.9A42 18 0 0 1 8 64Z')}
      ${K('M8 40A42 18 0 0 0 35.6 56.9L50 40L71 55.6A42 18 0 0 0 92 40')}
      ${K('M35.6 56.9V80.9M71 55.6V79.6')}
    </g>`;
  });

  def('food', 'cheeseWedge', {}, () => html`<g>
    ${P('M50 9Q53 9 55 13L93 82Q95 90 87 90H13Q5 90 7 82L45 13Q47 9 50 9Z', '#ffd23d', { sh: 'M7 82Q5 90 13 90H87Q95 90 93 82L89 74H11Z', hl: [40, 34, 3, 9, 28] },
      html`<ellipse cx="48" cy="40" rx="6" ry="4.6" fill="#e0a21c"/><ellipse cx="34" cy="62" rx="5" ry="4" fill="#e0a21c"/><ellipse cx="64" cy="60" rx="7" ry="5" fill="#e0a21c"/><circle cx="82" cy="80" r="3.2" fill="#d1951a"/><circle cx="22" cy="81" r="2.6" fill="#d1951a"/>${L('M11 74H89')}`)}
  </g>`);

  def('food', 'fish', { c: 'blue (default) or any colour' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${P(rp([[66, 50], [94, 26], [90, 50], [94, 74]], 5), dk(c, 0.05), { hl: false })}
      ${P('M44 33Q52 18 64 30Q56 32 52 38Z', dk(c, 0.1), { hl: false })}
      ${P(ell(44, 52, 36, 24), c, { o: [34, 44], hl: [30, 40, 9, 3.5, -12] }, html`
        ${L('M38 34Q48 52 38 70')}
        ${L('M50 46q4 4 0 8M58 52q4 4 0 8M58 40q4 4 0 8', DW * 0.9)}
        ${dot(23, 47, 5.2)}${dot(24.8, 45.4, 1.8, '#fff')}
        ${L('M9 58q5 2 9 -1')}`)}
    </g>`;
  });

  def('food', 'bone', {}, () => html`<g transform=${rot(-32)}>
    ${P('M31.5 44H68.5A13 13 0 1 1 85 50A13 13 0 1 1 68.5 56H31.5A13 13 0 1 1 15 50A13 13 0 1 1 31.5 44Z', PAL.cream, { sh: 'M31.5 56H68.5A13 13 0 0 0 80.5 75A13 13 0 0 0 93 62Q88 70 79 71Q70 68 68.5 62H31.5Q30 68 21 71Q12 70 7 62A13 13 0 0 0 19.5 75A13 13 0 0 0 31.5 56Z', sc: '#ecd9b4', hl: [20, 33, 5, 2.6, -30] })}
  </g>`);

  def('food', 'honey', {}, () => html`<g>
    ${BAR('M70 40L86 8', '#d79a5a', 6)}${P(rr(80, 2, 13, 10, 4), '#d79a5a', { hl: false }, L('M83 7H90'))}
    ${P('M20 44C10 66 22 94 50 94C78 94 90 66 80 44Z', '#e0904a', { o: [36, 52], hl: [30, 62, 4.5, 10, 12] })}
    ${P(rr(22, 32, 56, 16, 8), '#c97b39', { hl: false })}
    ${P('M26 40C26 34 74 34 74 40C74 46 70 50 68 58C66 64 61 64 60 58C59 52 56 50 52 54C50 58 50 66 45 66C40 66 41 58 40 52C38 46 33 48 32 54C31 58 26 58 27 52C27 48 26 44 26 40Z', '#ffd23d', { hl: [38, 39, 7, 2.2, 0], k: 0.92 })}
  </g>`);

  def('food', 'bread', {}, () => {
    const sl = 'M22 90V46C7 43 8 15 30 13C38 4 62 4 70 13C92 15 93 43 78 46V90Q78 94 74 94H26Q22 94 22 90Z';
    return html`<g>${P(sl, '#cf8a45', { hl: false, k: 0.92 }, html`<path d=${sl} fill="#ffe6ae" transform=${about(50, 52, 0.78)}/>${L('M38 40q4-3 8 0M52 62q4-3 8 0M36 74q3-2 6 0', DW, '#d9a35a', 1)}`)}${HL(34, 22, 7, 2.6, -15)}</g>`;
  });

  def('food', 'cookie', {}, () => html`<g>
    ${P(circ(50, 50, 43), '#e0a35a', { o: [38, 38], hl: [33, 26, 9, 3.4, -30] }, html`<g fill="#6b3f1f">
      <path d="M30 34q5-4 9 1q-1 6-6 6q-5-2-3-7Z"/><path d="M58 24q6-2 8 3q-2 5-7 4q-3-3-1-7Z"/><path d="M55 54q6-3 9 2q-1 7-7 7q-5-3-2-9Z"/>
      <path d="M27 60q5-3 8 2q-1 5-6 5q-4-2-2-7Z"/><path d="M70 68q4-2 6 2q-1 4-5 4q-3-2-1-6Z"/><path d="M44 74q4-2 6 2q-1 4-5 4q-3-2-1-6Z"/><path d="M76 40q3-2 5 1q-1 3-4 3q-2-1-1-4Z"/></g>`)}
  </g>`);

  def('food', 'corn', {}, () => html`<g transform=${rot(32)}>
    ${P('M50 5C64 5 68 30 66 58C64 80 58 90 50 90C42 90 36 80 34 58C32 30 36 5 50 5Z', '#ffd23d', { o: [44, 30], hl: [43, 22, 2.6, 8, 0] }, html`
      ${L('M43 10C39 36 39 66 44 86')}${L('M57 10C61 36 61 66 56 86')}
      ${[18, 27, 36, 45, 54, 63, 72].map((y) => L(`M36 ${y}Q50 ${y + 3} 64 ${y}`, DW * 0.85))}`)}
    ${leaf('M50 97C28 92 20 62 28 40C36 58 44 74 54 84Z', '#3fca74', 'M30 48Q36 70 48 86')}
    ${leaf('M50 97C72 92 80 62 72 40C64 58 56 74 46 84Z', '#34b866', 'M70 48Q64 70 52 86')}
  </g>`);

  def('food', 'pear', {}, () => html`<g>
    ${BAR('M50 24Q49 14 54 6', STEM, 4.5)}
    ${P('M50 20C40 20 38 33 36 45C25 53 17 63 19 77C21 91 36 96 50 96C64 96 79 91 81 77C83 63 75 53 64 45C62 33 60 20 50 20Z', '#b9d94a', { o: [38, 50], hl: [32, 66, 4.5, 10, 18] }, dot(64, 72, 1.4, '#7a9a2a'))}
    ${leaf('M54 16C60 6 72 6 80 10C74 20 63 22 54 16Z', LEAF, 'M57 15Q68 11 76 11')}
  </g>`);

  def('food', 'grapes', { c: 'purple (default) or green' }, (p) => {
    const c = pick(p, 'c', PAL.purple), rows = [[[27, 34], [44, 32], [61, 32], [76, 36]], [[34, 50], [51, 49], [68, 51]], [[41, 66], [59, 66]], [[50, 82]]];
    return html`<g>
      ${BAR('M50 26Q50 14 56 6', STEM, 4.5)}
      ${leaf('M52 22C48 8 34 4 22 8C28 20 40 26 52 22Z', LEAF, 'M48 20Q36 12 26 10')}
      ${rows.flat().map(([x, y]) => P(circ(x, y, 10.5), c, { o: [x - 4, y - 4], k: 0.84, hl: [x - 4, y - 4, 2.6, 1.6, -35] }))}
    </g>`;
  });

  // triangle slice, point up (fits the triangle outline)
  def('food', 'watermelon', {}, () => html`<g>
    ${P('M50 9Q53 9 55 13L93 82Q95 90 87 90H13Q5 90 7 82L45 13Q47 9 50 9Z', '#ff5d6a', { sh: 'M50 9Q53 9 55 13L88 73L80 73Z', hl: [40, 34, 3, 10, 28] }, html`
      ${Q('M7 82L12 73H88L93 82Q95 90 87 90H13Q5 90 7 82Z', '#3fca74')}
      ${Q('M12 73H88L91 78H9Z', '#d8f7c0')}
      ${Q('M7 84Q8 90 13 90H87Q93 90 93 84Z', '#2fa85a')}
      ${L('M10 77H90')}
      ${[[50, 34], [42, 52], [58, 52], [32, 64], [50, 64], [68, 64]].map(([x, y]) => html`<path d=${`M${x} ${y - 3.5}q3 4 0 7q-3-3 0-7Z`} fill=${INK}/>`)}`)}
  </g>`);

  def('food', 'orange', {}, () => html`<g>
    ${P(circ(50, 54, 40), PAL.orange, { o: [38, 42], hl: [33, 38, 8, 4.5, -35] }, html`<g fill="#e07c00">${dot(34, 52, 1.8, '#e07c00')}${dot(62, 64, 1.8, '#e07c00')}${dot(48, 76, 1.8, '#e07c00')}${dot(70, 44, 1.8, '#e07c00')}</g>${L('M47 17l3 3l3-3', DW)}`)}
    ${leaf('M52 16C58 4 72 2 82 8C74 18 62 20 52 16Z', LEAF, 'M55 15Q66 10 78 9')}
  </g>`);

  // leafy lettuce: a loose rosette of ruffled leaves fanning from a pale base, lighter toward the heart
  def('food', 'lettuce', {}, () => {
    // ruffled leaf outline: an ellipse whose radius ripples k times around, smoothed with quadratic curves
    const wavy = (cx, cy, rx, ry, k, amp, ph = 0) => {
      const N = k * 4, pts = [];
      for (let i = 0; i < N; i++) { const a = i * 2 * Math.PI / N, r = 1 + amp * Math.sin(k * a + ph); pts.push([cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)]); }
      let d = '';
      pts.forEach((p, i) => { const q = pts[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) d += `M${f((pts[N - 1][0] + p[0]) / 2)} ${f((pts[N - 1][1] + p[1]) / 2)}`; d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`; });
      return S(d + 'Z', [cx - rx * (1 + amp), cy - ry * (1 + amp), 2 * rx * (1 + amp), 2 * ry * (1 + amp)]);
    };
    const lf = (a, rx, ry, c, o, vein, n = 7) => html`<g transform=${tr(50, 90, 1, a)}>${P(wavy(0, -ry, rx, ry, n, 0.13, a), c, { o: [-rx * 0.35, -ry * 1.25], k: 0.88, hl: false }, vein ? html`${L(`M0 -6V${f(-ry * 1.6)}`)}${L(`M0 ${f(-ry * 0.5)}l${f(-rx * 0.55)} ${f(-ry * 0.3)}M0 ${f(-ry * 0.85)}l${f(rx * 0.55)} ${f(-ry * 0.28)}M0 ${f(-ry * 1.1)}l${f(-rx * 0.4)} ${f(-ry * 0.22)}`, DW * 0.85)}` : null)}</g>`;
    return html`<g>
      ${lf(-44, 15, 30, '#4fbf55', 0, true)}${lf(44, 15, 30, '#4fbf55', 0, true)}${lf(0, 16, 36, '#63cf5c', 0, true)}
      ${lf(-22, 15, 30, '#78db62', 0, true)}${lf(22, 15, 30, '#78db62', 0, true)}
      ${lf(0, 11, 20, '#b4ee7e', 0, true, 5)}
      ${P(ell(50, 90, 12, 6), '#f4f4c8', { hl: false, sc: '#dcdca4' })}
      ${HL(33, 48, 2.6, 7, 28, 0.45)}
    </g>`;
  });

  // milk carton in 3/4 view, blue top and a milk drop on the front (no text)
  def('food', 'milk', {}, () => html`<g>
    ${P('M62 30L80 22V82L62 92Z', '#dfe6f5', { flat: true })}
    ${P('M22 30L32 12H70L62 30Z', '#79bcff', { flat: true })}
    ${P('M62 30L70 12L80 22Z', '#4f9fe6', { flat: true })}
    ${P(rr(22, 30, 40, 62, 3), PAL.white, { sh: 'M22 82H62V89Q62 92 59 92H25Q22 92 22 89Z', sc: '#e6e8f2', hl: false }, html`
      ${Q('M22 30H62V44H22Z', PAL.blue)}${L('M22 44H62', DW)}
      <path d="M42 54C46 62 52 68 52 74A10 10 0 0 1 32 74C32 68 38 62 42 54Z" fill=${PAL.blue}/>${HL(38, 70, 2, 3.4, 20, 0.6)}`)}
    ${P(rr(36, 4, 14, 10, 3), PAL.red, { hl: false })}
    ${K('M22 30L32 12H70L80 22V82L62 92M62 30L70 12M62 30L80 22')}
  </g>`);

  def('food', 'pizza', {}, () => html`<g>
    ${P('M50 10Q53 10 55 14L91 80Q93 86 86 86H14Q7 86 9 80L45 14Q47 10 50 10Z', '#ffd56b', { sh: 'M55 14L86 71L78 71Z', hl: [40, 36, 3, 9, 28] }, html`
      ${Q('M30 46Q34 54 30 60Q25 54 30 46Z', '#ffe9a6')}
      ${[[50, 38], [37, 62], [62, 60]].map(([x, y]) => html`<g>${F(circ(x, y, 7.5), '#ff4d5a', DW)}${HL(x - 2.2, y - 2.2, 2, 1.3, -35)}</g>`)}`)}
    ${P(rr(5, 78, 90, 16, 8), '#d9933f', { hl: [22, 82, 9, 2, 0] })}
  </g>`);

  def('food', 'egg', { c: 'cream (default) or any colour' }, (p) => html`<g>
    ${P('M50 6C72 6 86 40 86 62C86 82 70 95 50 95C30 95 14 82 14 62C14 40 28 6 50 6Z', pick(p, 'c', PAL.cream), { o: [40, 40], k: 0.88, sc: p.c ? null : '#ecd8b8', hl: [34, 34, 5, 11, 22] })}
  </g>`);

  def('food', 'hay', {}, () => {
    let top = 'M8 46'; for (let x = 8, i = 0; x < 92; x += 6, i++) top += `L${x + 3} ${i % 2 ? 41 : 37}L${x + 6} 46`;
    return P(top + 'V84Q92 90 86 90H14Q8 90 8 84Z', '#f2cf5b', { o: [34, 52], sc: '#dcb43e', hl: [24, 56, 10, 2.4, 0] }, html`
      ${L('M16 58l6 4M38 66l6 4M60 56l6 4M74 72l6 4M22 76l6 4M50 80l6 4M84 60l4 3', DW, '#b98d22', 0.9)}
      ${Q(rr(28, 44, 8, 46, 2).d, '#c27a3a')}${Q(rr(64, 44, 8, 46, 2).d, '#c27a3a')}${L('M28 44V90M36 44V90M64 44V90M72 44V90', DW * 0.7)}`);
  });
  def('food', 'cupcake', { c: 'pink (default) icing' }, (p) => html`<g>
    ${P('M18 52H82L74 94H26Z', '#7fc6ff', { hl: false }, html`${L('M34 56L38 92M50 56V92M66 56L62 92')}`)}
    ${P('M14 54C8 46 16 34 28 36C28 22 44 14 56 22C66 14 84 22 80 36C92 38 94 50 86 54Z', pick(p, 'c', PAL.pink), { o: [36, 32], hl: [36, 30, 8, 3, -12] })}
    ${P(circ(52, 14, 8), PAL.red, { hl: [49, 11, 2, 1.4] })}
  </g>`);
