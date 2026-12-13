
  /* ================= CRITTERS =================
     critter(kind, { mood, size, worn, c, look, ground, cls, shadow, grey }) -> <svg viewBox="0 -34 200 304">
     Same skeleton for every kind (head on a round body, stubby arms, feet on the ground line y=262).
     size: 'big' = grown-up proportions, 'little' = baby proportions (big head). Render little at 0.68 of big.
     mood: happy | open (excited, arms up) | waiting (head tilt, licks lips) | eating (eyes shut, chewing) | sleepy */
  const CW = 5; // outline in critter units (2.5% of the 200 width)
  const PINK_IN = '#ffc3dc', NOSE_PINK = '#ff8fb0', CHEEK = '#ff7fa0', TONGUE = '#ff7f96';
  const LAY = {
    mid: { hx: 100, hy: 90, hr: 58, bx: 100, by: 186, brx: 54, bry: 58, frx: 23, fry: 13, fx: 27, arx: 15, ary: 31 },
    big: { hx: 100, hy: 84, hr: 52, bx: 100, by: 180, brx: 64, bry: 66, frx: 26, fry: 14, fx: 32, arx: 18, ary: 38 },
    little: { hx: 100, hy: 100, hr: 64, bx: 100, by: 205, brx: 44, bry: 43, frx: 19, fry: 11, fx: 22, arx: 12, ary: 23 },
  };
  const SP = {
    bear: { c: '#c98b55', lt: '#f3d6b3', ears: 'round', muz: 'round', nose: 'oval', top: -62 },
    bunny: { c: '#f3e3ee', lt: '#fffafc', ears: 'long', muz: 'twin', nose: 'pink', teeth: 1, tail: 'puff', top: -120 },
    kitty: { c: '#ffb25a', lt: '#ffe8cc', ears: 'pointy', muz: 'twin', nose: 'pink', whisk: 1, stripes: 1, tail: 'cat', top: -78 },
    puppy: { c: '#f2c48d', lt: '#fff3e0', ears: 'floppy', ear: '#b07a45', muz: 'round', nose: 'big', patch: '#d9a46c', tail: 'wag', top: -60 },
    penguin: { c: '#3b4a6b', lt: '#fffaf3', beak: '#ff9a1f', feet: '#ff9a1f', mask: 'penguin', arms: 'flip', belly: 'big', top: -60 },
    fox: { c: '#f47a35', lt: '#fff4e8', ears: 'fox', tip: '#4a3550', mask: 'fox', nose: 'small', tail: 'bushy', feet: '#4a3550', belly: 'bib', top: -88 },
    lion: { c: '#ffc44d', lt: '#fff0c8', mane: '#e8862f', ears: 'small', muz: 'round', nose: 'lion', tail: 'tuft', top: -82 },
    owl: { c: '#9585cc', lt: '#f1ebff', ears: 'tufts', disc: 1, beak: '#ff9a1f', feet: '#ff9a1f', arms: 'wing', belly: 'feather', ey: -6, top: -72 },
    monkey: { c: '#a8693a', lt: '#f6d4a6', ears: 'monkey', mask: 'monkey', nose: 'nostril', tail: 'curl', my: 30, top: -60 },
    mouse: { c: '#b9b2cb', lt: '#efecf6', ears: 'mouse', muz: 'small', nose: 'pinkdot', whisk: 1, tail: 'thin', top: -72 },
    cow: { c: '#fffaf3', lt: '#fffaf3', ears: 'cow', horns: '#ffe7a3', muz: 'cow', mz: '#ffb8c8', spots: '#4a4060', feet: '#5b5470', tail: 'cowtail', belly: 'none', ey: -14, my: 42, top: -84 },
    pig: { c: '#ffb3c9', lt: '#ffd3e0', ears: 'pig', muz: 'pig', snout: '#ff8db0', tail: 'curly', feet: '#e886a4', ey: -12, my: 44, top: -74 },
    duck: { c: '#ffd23d', lt: '#fff2b8', bill: '#ff9a1f', feet: '#ff9a1f', arms: 'wing', tuft: 1, belly: 'none', ey: -14, top: -76 },
    sheep: { c: '#fffaf3', face: '#f7dccb', ears: 'sheep', wool: 1, nose: 'sheep', feet: '#5b5470', belly: 'none', my: 26, top: -72 },
    chicken: { c: '#fffaf3', comb: '#ff4d5a', beak: '#ffb21f', feet: '#ff9a1f', arms: 'wing', tail: 'feathers', belly: 'none', ey: -8, top: -84 },
    horse: { c: '#c27a45', lt: '#f0c79c', ears: 'horse', mane: '#6b4329', head: 'long', muz: 'horse', feet: '#5b4033', tail: 'horse', belly: 'none', ey: -18, my: 56, top: -86 },
  };
  const KINDS = Object.keys(SP);
  const MOODS = ['happy', 'open', 'waiting', 'eating', 'sleepy'];
  const ALIAS = { dog: 'puppy', cat: 'kitty' };
  const ARM = { happy: 28, open: 132, waiting: 18, eating: -40, sleepy: 10 };
  const mirror = (g) => html`${g}<g transform="scale(-1 1)">${g}</g>`;

  function armG(sp, Ly, c, ang, side) {
    const { bx, by, brx, bry, arx, ary } = Ly;
    const sx = bx + side * brx * 0.76, sy = by - bry * 0.5;
    const t = ang * Math.PI / 180, dx = side * Math.sin(t), dy = Math.cos(t);
    const cx = sx + dx * ary * 0.78, cy = sy + dy * ary * 0.78, deg = -side * ang;
    const col = sp.arms === 'wing' ? dk(c, 0.07) : c;
    const shape = sp.arms === 'wing' ? S(`M${f(cx)} ${f(cy - ary)}C${f(cx + arx * 1.35)} ${f(cy - ary)} ${f(cx + arx * 0.7)} ${f(cy + ary * 0.55)} ${f(cx)} ${f(cy + ary * 1.08)}C${f(cx - arx * 0.7)} ${f(cy + ary * 0.55)} ${f(cx - arx * 1.35)} ${f(cy - ary)} ${f(cx)} ${f(cy - ary)}Z`, [cx - arx, cy - ary, 2 * arx, 2 * ary]) : ell(cx, cy, arx, ary);
    return {
      g: html`<g transform=${`rotate(${f(deg)} ${f(cx)} ${f(cy)})`}>${P(shape, col, { o: [cx - arx * 0.4, cy - ary * 0.5], k: 0.88, hl: false })}</g>`,
      hand: [cx + dx * ary * 0.8, cy + dy * ary * 0.8], mit: [cx + dx * ary * (ang > 90 ? 0.5 : 0.6), cy + dy * ary * (ang > 90 ? 0.5 : 0.6)], deg, cx, cy,
    };
  }
  function tailG(sp, Ly, c, lc) {
    const { bx, by, brx, bry } = Ly, x = bx + brx * 0.7, y = by + bry * 0.45, R = Math.min(bx + brx, 156);
    switch (sp.tail) {
      case 'cat': return BAR(`M${x} ${y}Q${R + 30} ${y + 4} ${R + 22} ${by - 10}Q${R + 16} ${by - 30} ${R + 30} ${by - 40}`, c, 13);
      case 'wag': return BAR(`M${x} ${by + 8}Q${R + 20} ${by + 2} ${R + 20} ${by - 24}`, c, 13);
      case 'tuft': return html`${BAR(`M${x} ${y}Q${R + 28} ${y + 6} ${R + 26} ${by - 22}`, c, 8)}${P(circ(R + 26, by - 30, 11), sp.mane, { hl: false })}`;
      case 'curl': return BAR(`M${x} ${y}Q${R + 34} ${y + 10} ${R + 30} ${by - 20}Q${R + 26} ${by - 44} ${R + 8} ${by - 36}Q${R} ${by - 26} ${R + 12} ${by - 22}`, c, 9);
      case 'thin': return BAR(`M${x} ${y}Q${R + 36} ${y + 14} ${R + 26} ${by - 16}Q${R + 18} ${by - 40} ${R + 34} ${by - 46}`, '#e7a9c4', 5);
      case 'cowtail': return html`${BAR(`M${x} ${y - 10}Q${R + 18} ${y - 6} ${R + 20} ${by + 34}`, c, 6)}${P(ell(R + 20, by + 44, 8, 11), sp.spots, { hl: false })}`;
      case 'curly': return BAR(`M${x} ${by + 10}q22 -4 18 -18q-4 -10 -12 -4q-4 6 6 8q12 0 14 -12`, c, 6);
      case 'puff': return P(circ(R - 2, by + bry * 0.42, 13), lc, { hl: false });
      case 'bushy': return P(`M${x} ${y}C${R + 30} ${y + 14} ${R + 44} ${by - 20} ${R + 30} ${by - 52}C${R + 24} ${by - 34} ${R + 6} ${by - 18} ${x} ${by + 10}Z`, c, { hl: false, o: [R + 10, by - 10] },
        Q(`M${R + 30} ${by - 52}C${R + 40} ${by - 36} ${R + 40} ${by - 26} ${R + 36} ${by - 18}C${R + 28} ${by - 22} ${R + 24} ${by - 30} ${R + 22} ${by - 38}Z`, lc));
      case 'feathers': return html`${[[-58, 18], [-36, 26], [-14, 30]].map(([a, l], i) => html`<g transform=${`rotate(${a} ${x} ${by})`}>${P(ell(x + l * 0.9, by, l * 0.75, 9), i === 1 ? '#f3e2c6' : '#ece3d6', { hl: false })}</g>`)}`;
      case 'horse': return P(`M${x} ${y - 14}C${R + 24} ${y - 16} ${R + 26} ${by + 40} ${R + 18} ${by + 60}C${R + 6} ${by + 44} ${R + 4} ${by + 26} ${x - 4} ${y}Z`, sp.mane, { hl: false });
    }
    return null;
  }
  function bodyG(sp, Ly, c, lc) {
    const { bx, by, brx, bry } = Ly, hl = [bx - brx * 0.66, by + bry * 0.08, brx * 0.07, bry * 0.15, 12];
    if (sp.wool) return P(bumps(bx, by, brx * 0.92, bry * 0.9, 13, 1.32, 8), c, { o: [bx - brx * 0.3, by - bry * 0.4], k: 0.92, sc: '#ece3d6', hl });
    const u = brx / 54;
    let mark = null;
    const belly = sp.belly || 'std';
    if (belly === 'std') mark = Q(ell(bx, by + bry * 0.17, brx * 0.6, bry * 0.64), lc);
    else if (belly === 'big') mark = Q(ell(bx, by + bry * 0.1, brx * 0.74, bry * 0.82), lc);
    else if (belly === 'bib') mark = Q(`M${bx - brx * 0.6} ${by - bry * 0.8}Q${bx} ${by - bry * 0.45} ${bx + brx * 0.6} ${by - bry * 0.8}Q${bx + brx * 0.55} ${by + bry * 0.45} ${bx} ${by + bry * 0.62}Q${bx - brx * 0.55} ${by + bry * 0.45} ${bx - brx * 0.6} ${by - bry * 0.8}Z`, lc);
    else if (belly === 'feather') mark = html`${Q(ell(bx, by + bry * 0.12, brx * 0.62, bry * 0.7), lc)}${[[-14, -10], [14, -10], [0, 8], [-18, 22], [18, 22], [0, 38]].map(([x, y]) => L(`M${bx + x * u - 6 * u} ${by + y * u}l${6 * u} ${5 * u}l${6 * u} ${-5 * u}`, DW, dk(c, 0.1), 0.9))}`;
    if (sp.spots) mark = html`${Q(`M${bx + 10 * u} ${by - 30 * u}q26 -8 34 12q4 22 -16 24q-22 2 -18 -36Z`, sp.spots)}${Q(`M${bx - 44 * u} ${by + 8 * u}q14 -10 26 0q8 16 -6 24q-16 6 -20 -24Z`, sp.spots)}`;
    return P(ell(bx, by, brx, bry), c, { o: [bx - brx * 0.3, by - bry * 0.45], k: 0.9, sc: sp.c === '#fffaf3' ? '#ece3d6' : null, hl }, mark);
  }
  function feetG(sp, Ly, c) {
    const fc = sp.feet || c;
    return [-1, 1].map((s) => {
      const x = Ly.bx + s * Ly.fx, y = 262 - Ly.fry;
      return P(ell(x, y, Ly.frx, Ly.fry), fc, { o: [x - Ly.frx * 0.3, y - Ly.fry * 0.7], k: 0.86, hl: false }, sp.arms ? L(`M${x - Ly.frx * 0.3} ${y + 1}v${Ly.fry * 0.75}M${x + Ly.frx * 0.3} ${y + 1}v${Ly.fry * 0.75}`) : null);
    });
  }
  // ----- head, drawn in head coordinates (centre 0,0, radius 58) -----
  function earsG(sp, c, lc) {
    switch (sp.ears) {
      case 'round': return mirror(P(circ(-40, -40, 20), c, { hl: false }, Q(circ(-40, -40, 10), lc)));
      case 'long': return mirror(html`<g transform="rotate(-10 -24 -70)">${P(ell(-24, -70, 15, 46), c, { hl: false, o: [-28, -90] }, Q(ell(-24, -66, 7, 32), PINK_IN))}</g>`);
      case 'pointy': return mirror(P(rp([[-55, -14], [-47, -76], [-12, -48]], 7), c, { hl: false }, Q(rp([[-45, -26], [-43, -60], [-23, -45]], 4), PINK_IN)));
      case 'fox': return mirror(P(rp([[-58, -12], [-50, -88], [-10, -46]], 6), c, { hl: false }, html`${Q(rp([[-46, -26], [-46, -64], [-24, -45]], 4), lc)}${Q('M-50 -88L-54 -62L-37 -72Z', sp.tip)}`));
      case 'small': return mirror(P(circ(-38, -50, 13), c, { hl: false }, Q(circ(-38, -50, 6.5), lc)));
      case 'tufts': return mirror(P(rp([[-48, -34], [-62, -70], [-26, -52]], 5), dk(c, 0.12), { hl: false }));
      case 'monkey': return mirror(P(circ(-58, 0, 19), c, { hl: false }, Q(circ(-58, 0, 10), lc)));
      case 'mouse': return mirror(P(circ(-44, -40, 28), c, { hl: false }, Q(circ(-44, -40, 17), PINK_IN)));
      case 'cow': return mirror(html`${P('M-20 -50Q-36 -64 -26 -84Q-14 -70 -6 -56Z', sp.horns, { hl: false })}<g transform="rotate(-20 -62 -14)">${P(ell(-62, -14, 20, 10), c, { hl: false, sc: '#ece3d6' }, Q(ell(-60, -14, 11, 5), PINK_IN))}</g>`);
      case 'pig': return mirror(P(rp([[-53, -28], [-50, -74], [-18, -52]], 8), c, { hl: false }, Q(rp([[-45, -37], [-45, -61], [-27, -50]], 4), sp.snout)));
      case 'sheep': return mirror(html`<g transform="rotate(24 -60 -4)">${P(ell(-60, -4, 19, 9), sp.face, { hl: false })}</g>`);
      case 'horse': return mirror(html`<g transform="rotate(-14 -26 -62)">${P(ell(-26, -62, 11, 23), c, { hl: false }, Q(ell(-26, -58, 5, 13), dk(c, 0.25)))}</g>`);
    }
    return null;
  }
  function eyesG(mood, ey, sep, r, look) {
    if (mood === 'eating') return mirror(K(`M${-sep - 8} ${ey + 3}Q${-sep} ${ey - 7} ${-sep + 8} ${ey + 3}`, SW * 0.95));
    if (mood === 'sleepy') return mirror(K(`M${-sep - 8} ${ey}Q${-sep} ${ey + 7} ${-sep + 8} ${ey}`, SW * 0.95));
    const R = mood === 'open' ? r * 1.18 : r, lx = (look || 0) * 3.5, ly = mood === 'waiting' ? -2.5 : 0;
    return [-sep, sep].map((x) => html`<g>${dot(x + lx, ey + ly, R)}${dot(x + lx + R * 0.36, ey + ly - R * 0.38, R * 0.36, '#fff')}${mood === 'open' && dot(x + lx - R * 0.38, ey + ly + R * 0.36, R * 0.17, '#fff')}</g>`);
  }
  function mouthG(mood, my, twin) {
    const w = twin ? 'M-9 0Q-4.5 6 0 0Q4.5 6 9 0' : 'M-9 0Q0 8 9 0';
    const at = (g, dy = 0) => html`<g transform=${`translate(0 ${my + dy})`}>${g}</g>`;
    if (mood === 'open') return at(html`${F('M-12 -1Q0 3 12 -1Q11 20 0 21Q-11 20 -12 -1Z', INK, SW * 0.4)}${Q(ell(0, 14, 6.5, 4), TONGUE)}`);
    if (mood === 'eating') return at(K('M-11 1Q-5.5 7 0 2Q5.5 7 11 1', SW * 0.85));
    if (mood === 'sleepy') return at(F(ell(0, 0, 3.8, 3.2), INK, SW * 0.3), 3);
    if (mood === 'waiting') return at(html`${F(ell(7, 5, 4.6, 4.2), TONGUE, SW * 0.45)}${K(w, SW * 0.85)}`);
    return at(K(w, SW * 0.85));
  }
  function beakG(sp, mood) {
    if (sp.bill) {
      if (mood === 'open') return html`${F(ell(0, 26, 19, 11), INK, SW * 0.4)}${Q(ell(0, 31, 9, 4.5), TONGUE)}
        ${P('M-22 32Q0 28 22 32Q18 46 0 46Q-18 46 -22 32Z', sp.bill, { hl: false })}${P('M-30 16Q-32 4 -16 4H16Q32 4 30 16Q16 22 0 22Q-16 22 -30 16Z', sp.bill, { hl: [-14, 9, 6, 2, -5] })}`;
      return P('M-30 18Q-32 6 -16 6H16Q32 6 30 18Q28 34 0 34Q-28 34 -30 18Z', sp.bill, { hl: [-14, 11, 6, 2, -5] }, html`${L('M-21 21Q0 27 21 21')}${dot(-6, 12, 1.8)}${dot(6, 12, 1.8)}`);
    }
    const y0 = sp.comb ? 4 : 8, w = sp.disc ? 7 : sp.comb ? 8 : 11, h = sp.disc ? 12 : sp.comb ? 12 : 15;
    if (mood === 'open') return html`${F(ell(0, y0 + h * 0.75, w * 0.85, h * 0.62), INK, SW * 0.4)}${P(rp([[-w, y0 - 2], [w, y0 - 2], [0, y0 + h * 0.55]], 3), sp.beak, { hl: false })}${P(rp([[-w * 0.75, y0 + h * 0.95], [w * 0.75, y0 + h * 0.95], [0, y0 + h * 1.45]], 3), sp.beak, { hl: false })}`;
    return P(rp([[-w, y0], [w, y0], [0, y0 + h]], 3.5), sp.beak, { hl: false });
  }
  function headG(sp, kind, c, lc, mood, look) {
    const ey = sp.ey != null ? sp.ey : -4, sep = sp.head === 'long' ? 20 : 22, my = sp.my != null ? sp.my : 26;
    const beaked = sp.beak || sp.bill;
    const out = [];
    if (sp.mane && kind === 'lion') out.push(P(bumps(0, 8, 72, 70, 12, 1.34, 4), sp.mane, { o: [-20, -20], hl: false }));
    if (sp.comb) out.push(P('M-20 -46C-30 -64 -12 -74 -6 -62C-6 -80 14 -80 12 -62C20 -74 36 -64 24 -46Z', sp.comb, { hl: false }));
    if (sp.tuft) out.push(P('M-4 -54Q-10 -74 6 -76Q0 -66 10 -58Z', c, { hl: false }));
    out.push(earsG(sp, c, lc));
    // head shape plus markings that sit under the outline
    let marks = [];
    if (sp.stripes) marks.push(html`${L('M-10 -50l2 12M0 -54v13M10 -50l-2 12', SW * 0.9, dk(c, 0.22), 1)}`);
    if (sp.spots) marks.push(Q('M-50 -22Q-42 -46 -22 -40Q-10 -26 -26 -14Q-46 -8 -50 -22Z', sp.spots));
    if (sp.mask === 'penguin') marks.push(Q('M0 -24C10 -46 52 -40 46 -6C42 24 22 42 0 42C-22 42 -42 24 -46 -6C-52 -40 -10 -46 0 -24Z', lc));
    if (sp.mask === 'monkey') marks.push(html`${Q(circ(-19, -6, 21), lc)}${Q(circ(19, -6, 21), lc)}${Q(ell(0, 24, 33, 24), lc)}`);
    if (sp.mask === 'fox') marks.push(Q('M-57 6Q-46 52 0 54Q46 52 57 6Q36 24 0 16Q-36 24 -57 6Z', lc));
    if (sp.patch) marks.push(Q(ell(22, -6, 16, 15), sp.patch));
    if (sp.muz === 'round') marks.push(Q(ell(0, 22, 25, 18), lc));
    if (sp.muz === 'twin') marks.push(html`${Q(circ(-9, 22, 11), lc)}${Q(circ(9, 22, 11), lc)}`);
    if (sp.muz === 'small') marks.push(Q(ell(0, 22, 16, 12), lc));
    const hc = sp.face || c, hs = sp.c === '#fffaf3' && !sp.face ? '#ece3d6' : null;
    const hshape = sp.head === 'long' ? ell(0, 2, 46, 64) : circ(0, 0, 58);
    out.push(P(hshape, hc, { o: [-20, -24], k: 0.9, sc: hs, hl: [-30, -32, 9, 5, -40] }, marks));
    if (sp.wool) out.push(P(bumps(0, -50, 30, 14, 8, 1.3, 0), c, { hl: false, sc: '#ece3d6', k: 0.92 }));
    if (sp.mane && kind === 'horse') out.push(P('M-18 -58Q-14 -80 2 -70Q14 -82 20 -60Q4 -48 -18 -58Z', sp.mane, { hl: false }));
    if (sp.disc) out.push(html`${Q('M0 -22C8 -38 46 -40 47 -8C48 16 26 30 0 22C-26 30 -48 16 -47 -8C-46 -40 -8 -38 0 -22Z', lc)}${mirror(L('M-22 -24A18 18 0 0 0 -22 12', DW, dk(lc, 0.25), 1))}${L('M-16 -34L0 -20L16 -34', SW * 0.8, dk(c, 0.18), 1)}`);
    // cheeks
    const cy = ey + 22, cx = sp.muz === 'cow' ? 46 : 37, big = mood === 'eating';
    out.push(mirror(Q(ell(-cx, cy, big ? 12 : 10, big ? 8 : 6), CHEEK, big ? 0.55 : 0.42)));
    // muzzles that sit above the cheeks
    if (sp.muz === 'cow') out.push(P(ell(0, 30, 40, 24), sp.mz, { hl: [-18, 20, 7, 3, -10] }, html`${Q(ell(-13, 28, 5, 6.5), dk(sp.mz, 0.3))}${Q(ell(13, 28, 5, 6.5), dk(sp.mz, 0.3))}`));
    if (sp.muz === 'pig') out.push(P(ell(0, 20, 22, 15), sp.snout, { hl: [-9, 13, 5, 2.4, -10] }, html`${Q(ell(-7, 20, 3.6, 5.5), dk(sp.snout, 0.35))}${Q(ell(7, 20, 3.6, 5.5), dk(sp.snout, 0.35))}`));
    if (sp.muz === 'horse') out.push(P(ell(0, 40, 34, 25), lc, { hl: false }, html`${Q(ell(-12, 38, 4, 5.5), dk(lc, 0.35))}${Q(ell(12, 38, 4, 5.5), dk(lc, 0.35))}`));
    out.push(eyesG(mood, ey, sep, sp.disc ? 8 : 7, look));
    if (sp.whisk) out.push(mirror(L('M-26 20L-52 14M-26 27L-52 31', SW * 0.6)));
    // nose
    switch (sp.nose) {
      case 'oval': out.push(html`${F(ell(0, 12, 9, 6.5), INK, SW * 0.4)}${dot(-3, 10, 2, '#fff', 0.6)}`); break;
      case 'big': out.push(html`${F(ell(0, 12, 11, 8), INK, SW * 0.4)}${dot(-4, 9.5, 2.4, '#fff', 0.6)}`); break;
      case 'pink': out.push(F(rp([[-7, 13], [7, 13], [0, 21]], 3), NOSE_PINK, SW * 0.6)); break;
      case 'small': out.push(F(ell(0, 18, 6.5, 5), INK, SW * 0.4)); break;
      case 'pinkdot': out.push(F(circ(0, 15, 6), NOSE_PINK, SW * 0.6)); break;
      case 'lion': out.push(F(rp([[-11, 8], [11, 8], [0, 19]], 5), '#a0522d', SW * 0.6)); break;
      case 'nostril': out.push(html`${dot(-5, 16, 2.4)}${dot(5, 16, 2.4)}`); break;
      case 'sheep': out.push(F(rp([[-6, 10], [6, 10], [0, 16]], 2.5), '#c9a596', SW * 0.5)); break;
    }
    if (sp.teeth && (mood === 'happy' || mood === 'waiting' || mood === 'sleepy')) out.push(html`${F(rr(-6, my + 1, 12, 9, 2), '#fff', SW * 0.45)}${L(`M0 ${my + 1}v8`, SW * 0.4)}`);
    if (beaked) out.push(beakG(sp, mood));
    else {
      if (['oval', 'big', 'small', 'lion', 'sheep'].includes(sp.nose) && mood !== 'open') out.push(K(`M0 ${sp.nose === 'small' ? 22 : sp.nose === 'sheep' ? 16 : 18}V${my + 2}`, SW * 0.7));
      out.push(mouthG(mood, my, sp.muz === 'twin' || sp.nose === 'pinkdot'));
    }
    if (sp.ears === 'floppy') out.push(mirror(html`<g transform="rotate(18 -54 8)">${P(ell(-54, 8, 18, 38), sp.ear, { hl: false, o: [-58, -20] })}</g>`));
    return out;
  }

  function crG(kind, o = {}, cw = CW) {
    kind = ALIAS[kind] || kind;
    const sp = SP[kind] || SP.bear;
    const size = o.size === 'big' || o.size === 'little' ? o.size : 'mid';
    const Ly = LAY[size], mood = MOODS.includes(o.mood) ? o.mood : 'happy';
    const c = o.c || sp.c, lc = sp.lt || lt(c, 0.6), k = Ly.hr / 58;
    const tilt = mood === 'waiting' ? -7 : mood === 'sleepy' ? 7 : 0;
    const ang = mood === 'open' ? { mid: 132, big: 148, little: 126 }[size] : ARM[mood];
    return withStroke(cw, () => {
      const arms = [-1, 1].map((s) => armG(sp, Ly, c, ang, s));
      const ctx = { kind, sp, Ly, k, mood, size, arms, c, cw, tilt };
      const worn = typeof normWorn === 'function' ? normWorn(o.worn, size) : o.worn || {};
      const wear = (layer) => (typeof wornLayer === 'function' ? wornLayer(layer, ctx, worn) : null);
      const head = withStroke(cw / k, () => html`<g transform=${`translate(${Ly.hx} ${Ly.hy}) rotate(${tilt}) scale(${f(k)})`}>${headG(sp, kind, c, lc, mood, o.look)}${wear('head')}</g>`);
      return html`<g class=${'critter-' + kind}>
        ${o.ground && html`<ellipse cx="100" cy="262" rx=${Ly.brx * 1.25} ry="7" fill=${INK} opacity=".18"/>`}
        ${tailG(sp, Ly, c, lc)}
        ${ang >= 0 && arms.map((a) => a.g)}
        ${feetG(sp, Ly, c)}
        ${wear('feet')}
        ${bodyG(sp, Ly, c, lc)}
        ${wear('body')}
        ${ang < 0 && arms.map((a) => a.g)}
        ${wear('hands')}
        ${wear('neck')}
        ${head}
        ${wear('front')}
      </g>`;
    });
  }
  function critter(kind, o = {}) {
    return html`<svg class=${'critter critter-' + (ALIAS[kind] || kind) + (o.cls ? ' ' + o.cls : '')} viewBox="0 -34 200 304" style=${styleFor(o)}>${paintMode(crG(kind, o), o)}</svg>`;
  }
  // the same figure as a <g> in critter units, for composing into scenes or other svgs
  function critterG(kind, o = {}) { return paintMode(crG(kind, o), o); }

  // animals as 100-box objects: same figures, framed to fill the box, outline matched to other objects
  function animalIn100(kind, p = {}) {
    const sp = SP[ALIAS[kind] || kind], top = 90 + sp.top - 4;
    const s = Math.min(94 / (267 - top), 0.47);
    return html`<g transform=${`translate(${f(50 - 100 * s)} ${f(98 - 267 * s)}) scale(${f(s)})`}>${crG(kind, { mood: p.mood || 'happy', c: p.c, worn: p.worn }, 3.3 / s)}</g>`;
  }
  ['bunny', 'dog', 'cat', 'monkey', 'mouse', 'cow', 'pig', 'duck', 'sheep', 'chicken', 'horse', 'bear', 'penguin', 'fox', 'lion', 'owl'].forEach((n) =>
    def('animal', n, { mood: MOODS.join('|'), c: 'recolour (Find My Twin)' }, (p) => animalIn100(n, p)));
