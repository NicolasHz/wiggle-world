
  /* ================= CLOTHES =================
     colour c; pattern pat 'dots' | 'stripes' in c2 (cream by default). The same items can be worn by critters
     (see wornLayer): worn = { head, eyes, neck, body, legs, feet, hands } each a name or { n, c, c2, pat, fit }. */
  // draw fn scaled about (cx,cy) with the outline kept at the normal width
  const SC = (k, cx, cy, fn, dx = 0, dy = 0) => html`<g transform=${(dx || dy ? `translate(${dx} ${dy}) ` : '') + about(cx, cy, k)}>${withStroke(SW / k, fn)}</g>`;
  const c2of = (p) => pick(p, 'c2', CREAM);
  // horizontal stripe bands for a shape whose left edge is lx(y) and right edge rx(y)
  const bands = (ys, h, lx, rx, c) => ys.map((y) => Q(`M${f(lx(y))} ${y}H${f(rx(y))}L${f(rx(y + h))} ${y + h}H${f(lx(y + h))}Z`, c));

  const SHIRT = 'M34 12Q50 22 66 12L90 28L82 46L72 41V88Q72 92 68 92H32Q28 92 28 88V41L18 46L10 28Z';
  function shirtArt(p, collar) {
    const c = pick(p, 'c', collar ? PAL.green : PAL.blue), c2 = c2of(p);
    const pat = p.pat === 'stripes' ? bands([46, 60, 74], 7, () => 28, () => 72, c2) : p.pat === 'dots' ? dotsIn([[38, 50], [61, 48], [44, 64], [64, 64], [37, 78], [57, 80], [66, 87], [19, 35], [81, 35]], 3.6, c2) : null;
    return P(SHIRT, c, { o: [40, 34], hl: [35, 54, 2.6, 9, 0] }, collar
      ? html`${pat}${L('M50 20V92', DW)}${[34, 50, 66].map((y) => F(circ(54.5, y, 2.6), CREAM, DW * 0.7))}${P(rp([[34, 12], [50, 22], [44, 32], [30, 18]], 3), lt(c, 0.55), { hl: false, w: DW * 1.2 })}${P(rp([[66, 12], [50, 22], [56, 32], [70, 18]], 3), lt(c, 0.55), { hl: false, w: DW * 1.2 })}${L('M28 41V58M72 41V58', DW * 0.8)}`
      : html`${pat}${Q('M34 12Q50 22 66 12L64 15Q50 28 36 15Z', dk(c, 0.18))}${L('M28 41V58M72 41V58', DW * 0.8)}`);
  }
  def('clothes', 'tshirt', { c: 'blue (default)', pat: 'plain|dots|stripes', c2: 'pattern colour', size: "'big' | 'little'" }, (p) => shirtArt(p, false));
  def('clothes', 'shirt', { c: 'green (default)', pat: 'plain|dots|stripes', c2: 'pattern colour', size: "'big' | 'little'" }, (p) => shirtArt(p, true));
  def('clothes', 'pants', { c: 'blue (default)' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return P('M24 10H76L83 88Q84 94 78 94H58Q54 94 54 89L50 42L46 89Q46 94 42 94H22Q16 94 17 88Z', c, { o: [40, 30], hl: [29, 40, 2.6, 12, 4] },
      html`${Q(rr(24, 10, 52, 11, 2).d, dk(c, 0.16))}${L('M24 21H76M50 21V36')}${L('M30 28Q36 33 41 26M70 28Q64 33 59 26', DW * 0.8)}`);
  });
  const SOCK = 'M34 6H62V52Q62 60 70 64L84 70Q95 75 92 85Q88 95 77 93L44 88Q29 86 31 72L34 58Z';
  def('clothes', 'sock', { c: 'red (default)', pat: 'plain|dots|stripes', c2: 'pattern colour' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = c2of(p);
    const pat = p.pat === 'stripes' ? bands([24, 36, 48], 6, () => 34, () => 62, c2) : p.pat === 'dots' ? dotsIn([[42, 29], [55, 37], [42, 47], [55, 55], [47, 68], [61, 76], [75, 82], [43, 79]], 3.6, c2) : null;
    return P(SOCK, c, { o: [42, 30], hl: [40, 36, 2.4, 8, 0] }, html`${pat}
      ${Q('M31 72Q29 86 44 88L47 79Q38 76 38 66Z', dk(c, 0.18))}${Q('M84 70Q95 75 92 85Q88 95 77 93Q81 82 84 70Z', dk(c, 0.18))}
      ${Q(rr(34, 6, 28, 12, 1).d, lt(c, 0.3))}${L('M39 8V16M45 8V16M51 8V16M57 8V16', DW * 0.7)}${L('M34 18H62')}`);
  });
  def('clothes', 'socks', { c: 'red (default)', pat: 'plain|dots|stripes', c2: 'pattern colour' }, (p) => html`${SC(0.74, 50, 94, () => D.sock({ ...p, c: dk(pick(p, 'c', PAL.red), 0.06) }), -14, -2)}${SC(0.74, 50, 94, () => D.sock(p), 12, 4)}`);
  def('clothes', 'beanie', { c: 'red (default) winter hat with pompom', c2: 'pompom colour', pat: 'plain|dots|stripes' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = c2of(p);
    const pat = p.pat === 'stripes' ? bands([40, 51], 6, (y) => (y < 45 ? 22 : 18), (y) => (y < 45 ? 78 : 82), c2) : p.pat === 'dots' ? dotsIn([[36, 40], [56, 37], [28, 53], [46, 50], [66, 48], [78, 58], [22, 60], [58, 59]], 3.2, c2) : null;
    return html`<g>
      ${P('M15 66C15 40 30 28 50 28C70 28 85 40 85 66Z', c, { o: [40, 38], hl: [33, 40, 7, 4, -35] }, pat)}
      ${P(rr(10, 60, 80, 22, 11), dk(c, 0.06), { hl: false }, L('M22 63V79M34 63V79M46 63V79M58 63V79M70 63V79M80 65V77', DW * 0.8))}
      ${P(circ(50, 23, 10), c2, { hl: [46.8, 19.8, 2.8, 1.9] })}
    </g>`;
  });
  def('clothes', 'sunHat', { c: 'ribbon colour (default pink)' }, (p) => {
    const st = '#f2cf73', c = pick(p, 'c', PAL.pink);
    return html`<g>
      ${P(ell(50, 66, 46, 15), st, { o: [40, 60], hl: false, sc: '#d9b35a' }, L('M16 68Q50 79 84 68', DW * 0.8, '#b98d22', 0.8))}
      ${P('M24 64C24 36 36 26 50 26C64 26 76 36 76 64Q50 72 24 64Z', st, { o: [42, 36], sc: '#d9b35a', hl: [37, 38, 6, 3.4, -30] }, Q('M24.6 52Q50 60 75.4 52L76 64Q50 72 24 64Z', c))}
      ${P(rp([[73, 60], [90, 50], [88, 70]], 3), c, { hl: false })}
    </g>`;
  });
  def('clothes', 'cap', { c: 'green (default)' }, (p) => {
    const c = pick(p, 'c', PAL.green);
    return html`<g>
      ${P('M64 56Q94 54 96 68Q84 76 60 70Z', dk(c, 0.12), { hl: false })}
      ${P('M10 70C10 40 28 26 46 26C66 26 78 42 78 68Q44 76 10 70Z', c, { o: [36, 38], hl: [28, 38, 6, 3.6, -35] }, html`${L('M46 27Q40 50 44 72')}${Q('M12 62Q44 68 77 60L78 68Q44 76 10 70Z', dk(c, 0.12))}`)}
      ${P(ell(46, 26, 6, 3.5), dk(c, 0.1), { hl: false })}
    </g>`;
  });
  const SHOE = 'M10 72Q8 52 22 50L40 46Q46 36 58 40L82 56Q93 61 93 72V76H10Z';
  function shoe1(c) {
    return html`<g>${P(SHOE, c, { o: [40, 50], hl: [24, 56, 7, 2.4, -8] }, html`${Q('M70 49Q86 57 92 66L93 72H72Q67 62 70 49Z', lt(c, 0.3))}${L('M44 48L50 55M50 44L56 51M56 42L62 49', SW * 0.75, CREAM, 1)}${L('M12 64H36', DW * 0.8)}`)}${P(rr(6, 72, 90, 14, 7), CREAM, { hl: false, sc: '#e8dcc8' })}</g>`;
  }
  def('clothes', 'shoe', { c: 'blue (default)' }, (p) => shoe1(pick(p, 'c', PAL.blue)));
  def('clothes', 'shoes', { c: 'blue (default)' }, (p) => { const c = pick(p, 'c', PAL.blue); return html`${SC(0.8, 50, 86, () => shoe1(dk(c, 0.06)), -10, -16)}${SC(0.8, 50, 86, () => shoe1(c), 6, 4)}`; });
  function boot1(c, c2) {
    return html`<g>
      ${P('M22 10H52V54Q62 58 76 60Q92 63 92 78V84H16Q16 66 22 60Z', c, { o: [36, 30], hl: [30, 30, 2.6, 12, 0] }, L('M52 54Q44 62 46 74', DW * 0.8))}
      ${P(rr(13, 80, 82, 11, 5), '#5b5470', { hl: false })}
      ${P(rr(18, 5, 38, 14, 7), c2, { hl: false, sc: dk(c2, 0.1) })}
    </g>`;
  }
  def('clothes', 'boots', { c: 'yellow (default)', c2: 'cuff colour' }, (p) => { const c = pick(p, 'c', PAL.yellow), c2 = c2of(p); return html`${SC(0.8, 50, 92, () => boot1(dk(c, 0.07), c2), -10, -8)}${SC(0.8, 50, 92, () => boot1(c, c2), 8, 3)}`; });
  def('pond', 'oldBoot', { c: 'brown (default)' }, (p) => { const c = pick(p, 'c', '#a86c3c'); return html`<g transform=${rot(-8, 50, 60)}>${boot1(c, dk(c, 0.15))}${F(rr(28, 30, 16, 14, 2), '#8fb35a', DW)}${L('M30 32l3 3M41 32l-3 3M30 42l3 -3M41 42l-3 -3', DW * 0.7)}${L('M60 70q4 6 10 4', DW)}</g>${P('M80 86Q86 92 82 98Q78 92 80 86Z', '#8fd3ff', { hl: false, w: DW })}`; });
  const DRESS = 'M36 10Q50 18 64 10L72 14L68 40L88 86Q90 93 83 93H17Q10 93 12 86L32 40L28 14Z';
  def('clothes', 'dress', { c: 'pink (default)', pat: 'plain|dots|stripes', c2: 'pattern colour' }, (p) => {
    const c = pick(p, 'c', PAL.pink), c2 = c2of(p), lx = (y) => 32 - (y - 40) * 20 / 46, rx = (y) => 100 - lx(y);
    const pat = p.pat === 'stripes' ? bands([52, 66, 80], 6, lx, rx, c2) : p.pat === 'dots' ? dotsIn([[34, 56], [50, 52], [66, 56], [27, 72], [44, 69], [58, 71], [73, 74], [36, 85], [52, 85], [67, 86], [42, 25], [58, 25]], 3.4, c2) : null;
    return html`<g>${P(DRESS, c, { o: [40, 30], hl: [30, 60, 2.6, 12, 22] }, html`${pat}${Q('M31.7 37H68.3L69.6 44H30.4Z', dk(c, 0.18))}${Q('M36 10Q50 18 64 10L62 14Q50 23 38 14Z', dk(c, 0.14))}`)}
      ${P(rp([[50, 40], [40, 34], [40, 47]], 3), lt(c, 0.35), { hl: false })}${P(rp([[50, 40], [60, 34], [60, 47]], 3), lt(c, 0.35), { hl: false })}${F(circ(50, 40.5, 3.4), lt(c, 0.35), DW)}</g>`;
  });
  def('clothes', 'scarf', { c: 'blue (default)', c2: 'stripe colour' }, (p) => {
    const c = pick(p, 'c', PAL.blue), c2 = pick(p, 'c2', PAL.yellow);
    const tail = (x, y, w, h, r, col) => html`<g transform=${rot(r, x + w / 2, y)}>${P(rr(x, y, w, h, 4), col, { hl: false }, html`${bands([y + 14, y + 30], 6, () => x, () => x + w, c2)}`)}${L(`M${x + 4} ${y + h}v7M${x + w / 2} ${y + h}v7M${x + w - 4} ${y + h}v7`, SW * 0.8, INK, 1)}</g>`;
    return html`<g>
      ${BAR('M12 32A38 15 0 1 1 88 32A38 15 0 1 1 12 32Z', dk(c, 0.1), 13)}
      ${BAR('M12 32Q50 58 88 32', c, 13)}
      ${tail(64, 38, 18, 44, -8, dk(c, 0.08))}${tail(48, 40, 19, 48, 6, c)}
      ${L('M20 34Q50 52 80 34', DW, c2, 0.9)}
    </g>`;
  });
  def('clothes', 'glasses', { c: 'red (default) frame', dark: 'true for sunglasses' }, (p) => {
    const c = pick(p, 'c', PAL.red), lens = p.dark ? '#3b3350' : '#bfe6ff';
    return html`<g>${BAR('M45 46Q50 40 55 46', c, 4)}${BAR('M10 46H7.5M90 46H92.5', c, 4)}
      ${[28, 72].map((x) => P(circ(x, 50, 19), c, { hl: false, o: [x - 6, 44] }, html`${F(circ(x, 50, 13.5), lens, DW)}${HL(x - 5, 45, 4.5, 2.6, -35, p.dark ? 0.45 : 0.8)}`))}</g>`;
  });
  def('clothes', 'crown', { c: 'gold (default)' }, (p) => {
    const c = pick(p, 'c', PAL.gold);
    return html`<g>
      ${P(rp([[12, 82], [10, 30], [30, 52], [50, 20], [70, 52], [90, 30], [88, 82]], [4, 3, 6, 3, 6, 3, 4]), c, { o: [40, 50], hl: [22, 50, 2.4, 10, 8] },
        html`${Q('M11.5 66H88.5L88 82H12Z', dk(c, 0.12))}${L('M11.5 66H88.5')}${F(circ(50, 74, 5.5), PAL.red, DW)}${F(rp([[30, 68], [35, 74], [30, 80], [25, 74]], 1.5), PAL.blue, DW)}${F(rp([[70, 68], [75, 74], [70, 80], [65, 74]], 1.5), PAL.green, DW)}`)}
      ${[[10, 28], [50, 17], [90, 28]].map(([x, y]) => P(circ(x, y, 6), c, { hl: [x - 2, y - 2, 1.6, 1.2] }))}
    </g>`;
  });
  def('clothes', 'bowTie', { c: 'red (default)', pat: 'dots (default)|plain|stripes', c2: 'pattern colour' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = c2of(p), pat = p.pat || 'dots';
    const deco = (s) => (pat === 'dots' ? dotsIn([[26, 40], [20, 56], [32, 58]].map(([x, y]) => [50 + s * (x - 50), y]), 3.4, c2) : pat === 'stripes' ? html`${L(`M${50 + s * -18} 41V59M${50 + s * -29} 34V66`, 4.5, c2, 1)}` : null);
    return html`<g>
      ${P(rp([[50, 50], [12, 24], [7, 50], [12, 76]], [2, 9, 9, 9]), c, { o: [22, 38], hl: [18, 40, 2.4, 6, 0] }, deco(1))}
      ${P(rp([[50, 50], [88, 24], [93, 50], [88, 76]], [2, 9, 9, 9]), c, { o: [70, 38], hl: [82, 40, 2.4, 6, 0] }, deco(-1))}
      ${P(rr(40, 37, 20, 26, 7), dk(c, 0.1), { hl: false })}
    </g>`;
  });
  const MIT = 'M28 76V36Q28 12 50 12Q72 12 72 36V48Q78 38 86 42Q94 48 88 58L72 76Z';
  function mitten1(c, c2, pat) {
    return html`<g>${P(MIT, c, { o: [42, 30], hl: [37, 28, 4, 6, -20] }, html`${pat === 'stripes' ? bands([50], 7, () => 28, () => 72, c2) : pat === 'dots' ? dotsIn([[40, 32], [56, 28], [48, 48], [62, 56], [38, 60]], 3.2, c2) : null}${L('M72 48Q69 60 74 68', DW * 0.8)}`)}
      ${P(rr(24, 72, 52, 22, 7), c2, { hl: false, sc: dk(c2, 0.1) }, L('M33 75V91M42 75V91M51 75V91M60 75V91M69 75V91', DW * 0.7))}</g>`;
  }
  def('clothes', 'mitten', { c: 'red (default)', c2: 'cuff colour', pat: 'plain|dots|stripes' }, (p) => mitten1(pick(p, 'c', PAL.red), c2of(p), p.pat));
  def('clothes', 'mittens', { c: 'red (default)', c2: 'cuff colour', pat: 'plain|dots|stripes' }, (p) => { const c = pick(p, 'c', PAL.red), c2 = c2of(p); return html`${SC(0.74, 50, 94, () => html`<g transform=${flipX(50)}>${mitten1(dk(c, 0.06), c2, p.pat)}</g>`, -15, -4)}${SC(0.74, 50, 94, () => mitten1(c, c2, p.pat), 13, 2)}`; });
  // summer sandals, side view: thin sole, open toe, three clear straps and a gold buckle on the ankle strap
  function sandal1(c) {
    return html`<g>
      ${P('M5 29Q3 22 11 21H85Q98 22 96 30Q95 40 84 40H16Q6 40 5 29Z', '#b8804a', { o: [30, 24], hl: false, sc: '#8f5f33' })}
      ${P('M7 27Q6 20 12 19.5H84Q96 20.5 94 27Q70 31 40 31Q18 31 7 27Z', '#f6d6a0', { o: [30, 22], hl: false, sc: '#dfb678' })}
      ${BAR('M50 25C50 7 78 7 78 25', c, 5.5)}
      ${BAR('M14 25V9Q14 3 21 3H40Q46 3 50 12', c, 5)}
      ${P(rr(24, -2, 11, 10, 2.5), PAL.yellow, { hl: false, w: DW }, L('M29.5 0.5V6', DW * 0.8))}
    </g>`;
  }
  def('clothes', 'sandals', { c: 'orange (default) straps' }, (p) => { const c = pick(p, 'c', PAL.orange); return html`<g transform=${tr(8, 8, 0.9)}>${sandal1(c)}</g><g transform=${tr(1, 50)}>${sandal1(c)}</g>`; });
  def('clothes', 'coat', { c: 'orange (default)' }, (p) => {
    const c = pick(p, 'c', PAL.orange);
    return P('M36 10Q50 20 64 10L84 20L94 70Q95 76 89 76H82L76 46V90Q76 94 72 94H28Q24 94 24 90V46L18 76H11Q5 76 6 70L16 20Z', c, { o: [40, 30], hl: [32, 48, 2.6, 12, 0] }, html`
      ${Q('M36 10Q50 20 64 10L68 24Q50 32 32 24Z', dk(c, 0.16))}${L('M50 26V94')}${L('M76 46V60M24 46V60', DW * 0.8)}
      ${[40, 56, 72].map((y) => F(rr(43, y - 2.5, 14, 5, 2.5), CREAM, DW * 0.8))}
      ${L('M30 70H42M58 70H70', DW)}${Q(rr(80, 66, 14, 10, 3).d, dk(c, 0.14))}${Q(rr(6, 66, 14, 10, 3).d, dk(c, 0.14))}`);
  });

  /* ----- worn on critters ----- */
  // head items: [anchor x, anchor y in the 100 box, width in the 100 box, y on the head, width on the head]
  const WEAR_HEAD = { beanie: [50, 82, 80, -16, 122, 13], sunHat: [50, 66, 92, -30, 164, 26], cap: [44, 70, 68, -24, 118, 26], crown: [50, 82, 82, -44, 84, 11], partyHat: [50, 91, 84, -40, 72, 1] };
  const WEAR_SLOT = { beanie: 'head', sunHat: 'head', cap: 'head', partyHat: 'head', crown: 'head', glasses: 'eyes', scarf: 'neck', bowTie: 'neck', shirt: 'body', tshirt: 'body', dress: 'body', coat: 'body', pants: 'legs', boots: 'feet', shoes: 'feet', sandals: 'feet', socks: 'feet', mittens: 'hands', balloon: 'hand' };
  const WEAR_ALIAS = { hat: 'beanie', sunhat: 'sunHat', partyhat: 'partyHat', 'party hat': 'partyHat', 'sun hat': 'sunHat', bowtie: 'bowTie', 'bow tie': 'bowTie', 't-shirt': 'tshirt', shoe: 'shoes', sock: 'socks', mitten: 'mittens', boot: 'boots', sandal: 'sandals' };
  // a worn item whose size ('big' | 'little') differs from the critter's size is shown too big or too small (Big and Little)
  function sizeFit(item, crit) { const r = { big: 2, mid: 1, little: 0 }, d = (r[item] != null ? r[item] : 1) - (r[crit] != null ? r[crit] : 1); return d >= 2 ? 1.5 : d === 1 ? 1.3 : d === -1 ? 0.72 : d <= -2 ? 0.6 : 1; }
  // worn: array of names / { n, c, c2, pat, size, fit }, or an object keyed by slot
  function normWorn(w, crSize) {
    const out = {};
    const add = (v, hint) => {
      if (!v) return;
      const it = typeof v === 'string' ? { n: v } : { ...v };
      if (it.n === 'sunglasses') { it.n = 'glasses'; it.dark = true; }
      it.n = WEAR_ALIAS[it.n] || it.n;
      const slot = WEAR_SLOT[it.n] || hint;
      if (!slot) return;
      if (it.size && it.fit == null) it.fit = sizeFit(it.size, crSize);
      out[slot] = it;
    };
    if (Array.isArray(w)) w.forEach((v) => add(v)); else if (w) Object.keys(w).forEach((k) => add(w[k], k));
    return out;
  }
  function wornLayer(layer, ctx, worn) {
    const get = (slot) => { const v = worn[slot]; return !v ? null : typeof v === 'string' ? { n: v } : v; };
    const { Ly, arms, sp } = ctx, { bx, by, brx, bry } = Ly;
    const rxAt = (y) => brx * Math.sqrt(Math.max(0, 1 - ((y - by) / bry) ** 2));
    const out = [];
    // an item with ghost: true is drawn as a faint ink shape: where it will go (Big and Little, Dress Up level 1)
    const put = (it, g) => out.push(it && it.ghost ? html`<g opacity=".2">${recolour(g, () => INK, true)}</g>` : g);
    if (layer === 'head') {
      const h = get('head'), w = h && WEAR_HEAD[h.n];
      if (w) {
        const fit = h.fit || 1, y = w[3] + (fit > 1 ? (fit - 1) * 86 : -(1 - fit) * 44), k = ctx.k, topLim = (-31 - Ly.hy) / k;
        // never wider than the critter box, never above its top edge
        const s = Math.min(w[4] / w[2] * fit, 186 / (w[2] * k), (y - topLim) / (w[1] - w[5]));
        put(h, html`<g transform=${`translate(0 ${f(y)}) scale(${f(s)}) translate(${-w[0]} ${-w[1]})`}>${withStroke(SW / s, () => D[h.n]({ ...h, size: null }))}</g>`);
      }
      const e = get('eyes');
      if (e) { const s = 1.06 * (e.fit || 1), ey = sp.ey != null ? sp.ey : -4; put(e, html`<g transform=${`translate(0 ${ey}) scale(${f(s)}) translate(-50 -50)`}>${withStroke(SW / s, () => D.glasses({ ...e, size: null }))}</g>`); }
      return out;
    }
    if (layer === 'body') {
      const lg = get('legs');
      if (lg) {
        const c = lg.c || PAL.blue, yw = by + bry * 0.25, xl = bx - rxAt(yw), xr = bx + rxAt(yw), y0 = by + bry * 0.55, y1 = 262 - Ly.fry * 1.3, lw = Ly.frx * 1.5;
        [-1, 1].forEach((s) => put(lg, P(rr(bx + s * Ly.fx - lw / 2, y0, lw, y1 - y0, lw * 0.3), dk(c, 0.04), { hl: false })));
        put(lg, P(`M${f(xl)} ${f(yw)}Q${bx} ${f(yw + 6)} ${f(xr)} ${f(yw)}A${brx} ${bry} 0 0 1 ${f(xl)} ${f(yw)}Z`, c, { hl: false, o: [bx - brx * 0.4, yw] }, L(`M${bx} ${f(yw + 6)}V${f(yw + bry * 0.35)}`)));
      }
      const b = get('body');
      if (b) put(b, garment(b, ctx, rxAt, ARM[ctx.mood] >= 0));
      const ft = get('feet');
      if (ft && ft.n === 'boots') put(ft, feetItems(ft, ctx));
      return out;
    }
    if (layer === 'feet') { const ft = get('feet'); if (ft && ft.n !== 'boots') put(ft, feetItems(ft, ctx)); return out; }
    if (layer === 'hands') {
      const b = get('body');
      if (b && ARM[ctx.mood] < 0) put(b, sleeves(b, ctx));
      const m = get('hands');
      if (m) arms.forEach((a, i) => put(m, mittenOn(m, a, i ? 1 : -1, Ly)));
      return out;
    }
    if (layer === 'neck') { const n = get('neck'); if (n && n.n === 'scarf') put(n, scarfOn(n, ctx)); return out; }
    if (layer === 'front') {
      const hb = get('hand');
      if (hb && hb.n === 'balloon') {
        const [hx, hy] = arms[1].hand, s = 0.44, bx0 = Math.min(150, hx - 12), by0 = -30;
        put(hb, html`${K(`M${f(hx)} ${f(hy)}Q${f(hx + 16)} ${f((hy + by0) / 2)} ${f(bx0 + 50 * s)} ${f(by0 + 84 * s)}`, SW * 0.5)}<g transform=${`translate(${f(bx0)} ${by0}) scale(${s})`}>${withStroke(SW / s, () => D.balloon({ c: hb.c || PAL.red }))}</g>`);
      }
      const n = get('neck');
      if (n && n.n === 'bowTie') { const s = 0.6 * ctx.k * (n.fit || 1), y = Ly.hy + Ly.hr * 0.98; put(n, html`<g transform=${`translate(${bx} ${f(y)}) scale(${f(s)}) translate(-50 -50)`}>${withStroke(SW / s, () => D.bowTie({ ...n, size: null }))}</g>`); }
      return out;
    }
    return out;
  }
  function sleeves(b, ctx) {
    const c = b.c || (b.n === 'dress' ? PAL.pink : b.n === 'coat' ? PAL.orange : PAL.blue), long = b.n === 'coat';
    if (b.n === 'dress') return null;
    return ctx.arms.map((a) => {
      const { arx, ary } = ctx.Ly, y0 = a.cy + ary * (long ? 0.62 : -0.1), rA = arx * Math.sqrt(Math.max(0, 1 - ((y0 - a.cy) / ary) ** 2)) * 1.08;
      return html`<g transform=${`rotate(${f(a.deg)} ${f(a.cx)} ${f(a.cy)})`}>${P(`M${f(a.cx - rA)} ${f(y0)}A${f(arx * 1.08)} ${f(ary * 1.04)} 0 ${y0 > a.cy ? 1 : 0} 1 ${f(a.cx + rA)} ${f(y0)}Q${f(a.cx)} ${f(y0 + 4)} ${f(a.cx - rA)} ${f(y0)}Z`, dk(c, 0.04), { hl: false })}</g>`;
    });
  }
  function garment(b, ctx, rxAt, armsBehind) {
    const { Ly } = ctx, { bx, by, brx, bry } = Ly, c2 = b.c2 || CREAM, fit = b.fit || 1;
    const c = b.c || (b.n === 'dress' ? PAL.pink : b.n === 'coat' ? PAL.orange : b.n === 'shirt' ? PAL.green : PAL.blue);
    const out = [];
    if (armsBehind) out.push(sleeves(b, ctx));
    const top = by - bry;
    const cap = (yh, dip = 8) => `M${f(bx - rxAt(yh))} ${f(yh)}A${brx} ${bry} 0 ${yh > by ? 1 : 0} 1 ${f(bx + rxAt(yh))} ${f(yh)}Q${bx} ${f(yh + dip)} ${f(bx - rxAt(yh))} ${f(yh)}Z`;
    const pattern = (y0, y1, lx, rx) => {
      if (b.pat === 'stripes') { const ys = []; for (let y = y0 + 6; y < y1 - 8; y += 15) ys.push(y); return bands(ys, 7, (y) => lx(y) + 1, (y) => rx(y) - 1, c2); }
      if (b.pat === 'dots') { const pts = []; for (let y = y0 + 8, r = 0; y < y1 - 4; y += 14, r++) for (let x = bx - brx; x < bx + brx; x += 18) { const xx = x + (r % 2) * 9; if (xx > lx(y) + 6 && xx < rx(y) - 6) pts.push([xx, y]); } return dotsIn(pts, 3.6, c2); }
      return null;
    };
    if (b.n === 'dress') {
      const yw = by - bry * 0.08, yh = by + bry * 0.92, xl = bx - rxAt(yw), xr = bx + rxAt(yw), hw = brx * 1.1 * fit;
      const lx = (y) => xl + (bx - hw - xl) * (y - yw) / (yh - yw), rx = (y) => 2 * bx - lx(y);
      out.push(P(`M${f(xl)} ${f(yw)}L${f(bx - hw)} ${f(yh)}Q${bx} ${f(yh + 12)} ${f(bx + hw)} ${f(yh)}L${f(xr)} ${f(yw)}Z`, c, { hl: false, o: [bx - brx * 0.4, yw] }, pattern(yw, yh, lx, rx)));
      out.push(P(cap(yw, 2), c, { hl: false, o: [bx - brx * 0.3, top] }, Q(rr(xl + 2, yw - 7, xr - xl - 4, 9, 3).d, dk(c, 0.16))));
      return out;
    }
    const yh = b.n === 'coat' ? by + bry * 0.8 : by + bry * (0.36 + (fit - 1) * 0.7);
    out.push(P(cap(yh), c, { o: [bx - brx * 0.3, top + bry * 0.3], hl: [bx - brx * 0.62, by, 3, 9, 12] }, html`
      ${pattern(top + bry * 0.35, yh, (y) => bx - rxAt(y), (y) => bx + rxAt(y))}
      ${b.n === 'coat' && html`${L(`M${bx} ${f(top + bry * 0.4)}V${f(yh + 8)}`)}${[0.62, 0.95, 1.28].map((t) => F(rr(bx - 7, top + bry * t, 14, 5, 2.5), CREAM, DW * 0.8))}`}
      ${b.n === 'shirt' && html`${L(`M${bx} ${f(top + bry * 0.45)}V${f(yh + 6)}`)}${[0.62, 0.9].map((t) => F(circ(bx + 4.5, top + bry * t, 3), CREAM, DW * 0.7))}`}`));
    if (b.n === 'shirt') { const cy = Ly.hy + Ly.hr * 0.9, w = 20 * ctx.k; out.push(html`${P(rp([[bx - 2, cy], [bx - w * 1.3, cy - 4], [bx - w * 1.1, cy + w * 0.8]], 3), lt(c, 0.55), { hl: false })}${P(rp([[bx + 2, cy], [bx + w * 1.3, cy - 4], [bx + w * 1.1, cy + w * 0.8]], 3), lt(c, 0.55), { hl: false })}`); }
    return out;
  }
  function feetItems(ft, ctx) {
    const { Ly, sp, c: bodyC } = ctx, c = ft.c || (ft.n === 'boots' ? PAL.yellow : ft.n === 'sandals' ? PAL.orange : ft.n === 'socks' ? PAL.red : PAL.blue);
    const c2 = ft.c2 || CREAM, fit = ft.fit || 1;
    return [-1, 1].map((s) => {
      const x = Ly.bx + s * Ly.fx, rx = Ly.frx * fit, ry = Ly.fry * fit, y = 262 - ry;
      if (ft.n === 'boots') {
        const y0 = Ly.by + Ly.bry * (0.6 - (fit - 1) * 0.5), w = rx * 1.7;
        return html`<g>${P(rr(x - w / 2, y0, w, y - y0, 7), dk(c, 0.04), { hl: false })}${P(ell(x, y - 1, rx * 1.15, ry * 1.2), c, { hl: false, o: [x - rx * 0.4, y - ry] })}
          ${P(rr(x - rx * 1.15, y + ry * 0.45, rx * 2.3, ry * 0.75, ry * 0.35), '#5b5470', { hl: false })}${P(rr(x - w / 2 - 2, y0 - 5, w + 4, 12, 6), c2, { hl: false, sc: dk(c2, 0.1) })}</g>`;
      }
      if (ft.n === 'sandals') return html`<g>${P(ell(x, y + 3, rx * 1.12, ry * 0.85), '#f0c48a', { hl: false, sc: '#d9a866' })}${P(ell(x, y - 1, rx, ry), sp.feet || bodyC, { hl: false })}${P(rr(x - rx * 0.95, y - ry * 0.55, rx * 1.9, ry * 0.6, 3), c, { hl: false })}</g>`;
      if (ft.n === 'socks') return P(ell(x, y, rx * 1.04, ry * 1.08), c, { hl: false, o: [x - rx * 0.4, y - ry] }, html`${ft.pat === 'stripes' ? L(`M${x - rx * 0.8} ${y - 2}H${x + rx * 0.8}`, 4, c2, 1) : ft.pat === 'dots' ? dotsIn([[x - 8, y - 3], [x + 6, y + 1]], 2.6, c2) : null}${L(`M${x - rx * 0.7} ${y - ry * 0.55}H${x + rx * 0.7}`, DW)}`);
      return html`<g>${P(ell(x, y + 3, rx * 1.12, ry * 0.8), CREAM, { hl: false, sc: '#e8dcc8' })}${P(ell(x, y - 1, rx * 1.1, ry * 1.08), c, { hl: [x - rx * 0.4, y - ry * 0.4, 4, 2, -10], o: [x - rx * 0.4, y - ry] }, L(`M${x - 5} ${y - ry * 0.5}l4 3M${x + 1} ${y - ry * 0.5}l4 3`, SW * 0.6, CREAM, 1))}</g>`;
    });
  }
  function mittenOn(m, a, side, Ly) {
    const c = m.c || PAL.red, c2 = m.c2 || CREAM, r = Ly.arx * 1.12, [x, y] = a.mit, tx = side < 0 ? 1 : -1;
    return html`<g transform=${`rotate(${f(a.deg)} ${f(x)} ${f(y)})`}>
      ${P(ell(x + tx * r * 0.8, y - r * 0.1, r * 0.42, r * 0.55), c, { hl: false })}
      ${P(ell(x, y + r * 0.15, r, r * 1.1), c, { hl: false, o: [x - r * 0.3, y - r * 0.4] })}
      ${P(rr(x - r * 0.95, y - r * 1.2, r * 1.9, r * 0.7, r * 0.3), c2, { hl: false, sc: dk(c2, 0.1) })}</g>`;
  }
  function scarfOn(n, ctx) {
    const { Ly, k } = ctx, c = n.c || PAL.blue, c2 = n.c2 || PAL.yellow, fit = n.fit || 1;
    const ny = Ly.hy + Ly.hr * 0.86, w = Ly.brx * 1.75 * fit, h = 26 * k, tw = 22 * k, th = 56 * k * fit, tx = Ly.bx + Ly.brx * 0.22;
    return html`<g>
      <g transform=${rot(-10, tx + tw / 2, ny)}>${P(rr(tx, ny, tw, th, 6), dk(c, 0.06), { hl: false }, bands([ny + th * 0.3, ny + th * 0.62], 7, () => tx, () => tx + tw, c2))}${L(`M${f(tx + 5)} ${f(ny + th)}v8M${f(tx + tw / 2)} ${f(ny + th)}v8M${f(tx + tw - 5)} ${f(ny + th)}v8`, SW * 0.8, INK, 1)}</g>
      ${P(rr(Ly.bx - w / 2, ny - h * 0.35, w, h, h / 2), c, { hl: false, o: [Ly.bx - w * 0.3, ny] }, L(`M${f(Ly.bx - w * 0.3)} ${f(ny + h * 0.15)}H${f(Ly.bx + w * 0.3)}`, DW, c2, 0.9))}
    </g>`;
  }
