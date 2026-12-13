
  /* ================= WIGGLES (the round blob cast, redrawn with outline) =================
     ART.wiggle(color, { ears, mood, look, cls }) -> <svg class="blob" viewBox="0 0 100 100">, same box and ears as Blob in app.js.
     ears: bunny | cat | antenna | round | horns | null. mood: happy | open | sleepy | silly | sad | wow | chew | eating | waiting */
  function wiggleG(color = PAL.purple, o = {}) {
    const c = color, ears = o.ears || null, mood = o.mood || 'happy', look = o.look || 0;
    const earG = () => {
      if (ears === 'bunny') return mirror50(P(ell(33, 22, 8.5, 19), c, { hl: false }, Q(ell(33, 24, 3.8, 12), PINK_IN)));
      if (ears === 'cat') return mirror50(P(rp([[18, 48], [23, 12], [45, 30]], 4), c, { hl: false }, Q(rp([[25, 34], [27, 20], [37, 30]], 2), PINK_IN)));
      if (ears === 'antenna') return mirror50(html`${K('M43 26Q39 13 31 9', SW * 0.9)}${P(circ(30, 8, 5.5), PAL.yellow, { hl: false })}`);
      if (ears === 'round') return mirror50(P(circ(24, 32, 12), c, { hl: false }, Q(circ(24, 32, 6), PINK_IN)));
      if (ears === 'horns') return mirror50(P('M29 33Q20 14 30 5Q31 20 41 28Z', '#fff4c2', { hl: false }));
      return null;
    };
    const eyeOpen = (big) => mirror50(html`${P(ell(36, 55, big ? 10.5 : 9, big ? 12 : 10), '#fff', { hl: false, w: SW * 0.55 })}${dot(37 + look, 57, big ? 4 : 5.2)}${dot(39 + look, 54.5, 1.9, '#fff')}`);
    let eyes;
    if (mood === 'sleepy' || mood === 'eating') eyes = mirror50(K(mood === 'eating' ? 'M28 58Q36 50 44 58' : 'M28 56Q36 63 44 56', SW * 0.9));
    else if (mood === 'silly') eyes = html`${K('M28 58Q36 50 44 58', SW * 0.9)}<g>${P(ell(64, 55, 9, 10), '#fff', { hl: false, w: SW * 0.55 })}${dot(62, 58, 5.2)}${dot(64, 55.5, 1.9, '#fff')}</g>`;
    else eyes = eyeOpen(mood === 'wow' || mood === 'open');
    let mouth;
    if (mood === 'open') mouth = html`${F('M37 70Q50 73 63 70Q61 90 50 90Q39 90 37 70Z', INK, SW * 0.4)}${Q(ell(50, 83, 7, 4), TONGUE)}`;
    else if (mood === 'wow') mouth = F(ell(50, 77, 6, 7.5), INK, 0);
    else if (mood === 'chew' || mood === 'eating') mouth = K('M38 74q4 -4 8 0t8 0t8 0', SW * 0.85);
    else if (mood === 'sad') mouth = K('M41 79Q50 71 59 79', SW * 0.85);
    else if (mood === 'sleepy') mouth = F(ell(50, 76, 4, 3), INK, 0);
    else if (mood === 'silly') mouth = html`${F('M45 74Q50 90 56 74Z', TONGUE, SW * 0.45)}${K('M38 70Q50 82 62 70', SW * 0.85)}`;
    else if (mood === 'waiting') mouth = html`${F(ell(56, 76, 4, 3.6), TONGUE, SW * 0.45)}${K('M41 71Q50 79 59 71', SW * 0.85)}`;
    else mouth = K('M40 71Q50 81 60 71', SW * 0.85);
    return html`<g>${earG()}
      ${P('M50 22C79 22 93 42 93 64C93 85 74 95 50 95C26 95 7 85 7 64C7 42 21 22 50 22Z', c, { o: [38, 40], k: 0.9, hl: [30, 37, 10, 5.5, -18] })}
      ${mood === 'sad' && K('M27 44L43 39M73 44L57 39', SW * 0.85)}
      ${mirror50(Q(ell(23, 70, 6, 3.6), CHEEK, mood === 'sad' ? 0.2 : 0.5))}${eyes}${mouth}</g>`;
  }
  const mirror50 = (g) => html`${g}<g transform="translate(100 0) scale(-1 1)">${g}</g>`;
  function wiggle(color, o = {}) { return html`<svg class=${'blob art-wiggle' + (o.cls ? ' ' + o.cls : '')} viewBox="0 0 100 100" style=${styleFor(o)}>${paintMode(withStroke(3.2, () => wiggleG(color, o)), o)}</svg>`; }
