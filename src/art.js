/* Wiggle World art set (src/art.js)
   One flat-vector style for every drawing: ink outline #2b2140 (3.5 units on a 100 box, round joins),
   flat base fill, one darker shade plane, one small white highlight at 35%. No gradients on objects,
   no text, no emoji, no external files, no ids (safe to render many copies at once).
   Plain browser script: needs the globals preact and htm. Exposes window.ART:
     ART.obj.apple({ c, size, shadow, ghost, grey, cls })  -> <svg class="art" viewBox="0 0 100 100">
     ART.g(name, props)                                     -> the same drawing as an svg <g>, for composing
     ART.critter(kind, { mood, worn, size, c, look, cls })  -> <svg class="critter" viewBox="0 -34 200 304">
     ART.vehicles.car = { viewBox, parts: [{ id, view, ghost, box }], whole, build }
     ART.scene(kind)                                        -> full-bleed <svg viewBox="0 0 1600 1000">
*/
var ART = (function () {
  'use strict';
  const html = htm.bind(preact.h);
  const INK = '#2b2140';
  const PAL = {
    red: '#ff4d5a', orange: '#ff9a1f', yellow: '#ffd23d', green: '#3fca74', teal: '#2ec4c4', blue: '#3a9dff',
    purple: '#9d6bff', pink: '#ff78c4', brown: '#c98b55', cream: '#fff3dc', ink: INK,
    white: '#fffaf3', grey: '#c7c1d6', wood: '#d79a5a', dark: '#5b5470', leaf: '#3fca74', gold: '#ffc83d',
  };
  // stroke widths in the current drawing space (a 100 box by default); scaled when art is reused elsewhere
  let SW = 3.5, DW = 2.2;
  function withStroke(sw, fn) { const a = SW, b = DW; SW = sw; DW = sw * 0.63; try { return fn(); } finally { SW = a; DW = b; } }

  /* ---------- colour ---------- */
  const rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  const dk = (c, t = 0.15) => { const x = rgb(c); return hex(x[0] * (1 - t), x[1] * (1 - t), x[2] * (1 - t) + 6 * t); };
  const lt = (c, t = 0.5) => mix(c, '#ffffff', t);

  /* ---------- geometry ---------- */
  const f = (n) => Math.round(n * 100) / 100;
  const S = (d, b) => ({ d, b });
  const circ = (cx, cy, r) => S(`M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`, [cx - r, cy - r, 2 * r, 2 * r]);
  const ell = (cx, cy, rx, ry) => S(`M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`, [cx - rx, cy - ry, 2 * rx, 2 * ry]);
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    return S(`M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`, [x, y, w, h]);
  }
  // polygon with rounded corners; r may be one radius or one per corner
  function rp(pts, r = 4) {
    const n = pts.length; let d = '';
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], ri = Array.isArray(r) ? r[i] : r;
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const ra = Math.min(ri, la / 2), rb = Math.min(ri, lb / 2);
      const p1 = [p[0] + (a[0] - p[0]) * ra / la, p[1] + (a[1] - p[1]) * ra / la], p2 = [p[0] + (b[0] - p[0]) * rb / lb, p[1] + (b[1] - p[1]) * rb / lb];
      d += (i ? 'L' : 'M') + f(p1[0]) + ' ' + f(p1[1]) + 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return S(d + 'Z', ptsBox(pts));
  }
  function ptsBox(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0, y1 - y0]; }
  function starPts(cx, cy, R, r, n = 5, rot = -90) { const p = []; for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return p; }
  // scalloped ring of bumps around an ellipse (wool, mane, clouds, bushes)
  function bumps(cx, cy, rx, ry, n, out = 1.25, rot = 0) {
    let d = '', pts = [];
    for (let i = 0; i < n; i++) { const a = (rot + i * 360 / n) * Math.PI / 180; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    pts.forEach((p, i) => { const q = pts[(i + 1) % n], ch = Math.hypot(q[0] - p[0], q[1] - p[1]), r = ch / 2 * out; d += (i ? '' : `M${f(p[0])} ${f(p[1])}`) + `A${f(r)} ${f(r)} 0 0 1 ${f(q[0])} ${f(q[1])}`; });
    const e = (out - 1) * 0.5 + 0.35, bx = rx * 2 * Math.PI / n * e, by = ry * 2 * Math.PI / n * e;
    return S(d + 'Z', [cx - rx - bx, cy - ry - by, 2 * (rx + bx), 2 * (ry + by)]);
  }
  // rough bounding box of a path string (control points included, arcs by end points)
  function bbox(d) {
    const tk = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
    const N = { m: 2, l: 2, t: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7, z: 0 };
    let c = 'M', a = [], x = 0, y = 0, sx = 0, sy = 0, X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
    const add = (px, py) => { X0 = Math.min(X0, px); X1 = Math.max(X1, px); Y0 = Math.min(Y0, py); Y1 = Math.max(Y1, py); };
    for (const t of tk) {
      if (/[a-zA-Z]/.test(t)) { c = t; a = []; if (c === 'z' || c === 'Z') { x = sx; y = sy; } continue; }
      a.push(+t);
      const lc = c.toLowerCase(), rel = c !== c.toUpperCase();
      if (a.length < N[lc]) continue;
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (lc === 'h') { x = ox + a[0]; add(x, y); } else if (lc === 'v') { y = oy + a[0]; add(x, y); } else if (lc === 'a') { x = ox + a[5]; y = oy + a[6]; add(x, y); } else { for (let i = 0; i < a.length; i += 2) add(ox + a[i], oy + a[i + 1]); x = ox + a[a.length - 2]; y = oy + a[a.length - 1]; }
      if (lc === 'm') { sx = x; sy = y; c = rel ? 'l' : 'L'; }
      a = [];
    }
    return [X0, Y0, X1 - X0, Y1 - Y0];
  }
  const tr = (x, y, s = 1, r = 0) => `translate(${f(x)} ${f(y)})` + (r ? ` rotate(${f(r)})` : '') + (s !== 1 ? ` scale(${f(s)})` : '');
  const about = (x, y, s) => `translate(${f(x)} ${f(y)}) scale(${s}) translate(${f(-x)} ${f(-y)})`;
  const rot = (deg, x = 50, y = 50) => `rotate(${f(deg)} ${f(x)} ${f(y)})`;
  const flipX = (cx = 50) => `translate(${2 * cx} 0) scale(-1 1)`;

  /* ---------- painting ---------- */
  // One solid part: base colour, one darker shade crescent, details (kids), one highlight, ink outline on top.
  // o.o = light origin [x,y]; o.k = lit scale (0.9); o.sh = explicit shade path(s) instead; o.hl = [cx,cy,rx,ry,deg] or false;
  // o.flat = no shade/highlight; o.nl = no outline; o.sc = shade colour; o.w = outline width
  // GHOST mode (Build It outlines): every part becomes a faint fill with a dashed ink edge, details are skipped
  let GHOST = false;
  function ghostly(fn) { const g = GHOST; GHOST = true; try { return fn(); } finally { GHOST = g; } }
  const ghostPath = (d) => html`<g><path d=${d} fill=${INK} opacity=".07"/><path d=${d} fill="none" stroke=${INK} stroke-width=${SW * 0.75} stroke-dasharray=${`${f(SW * 2.2)} ${f(SW * 1.8)}`} stroke-linecap="round" opacity=".5"/></g>`;
  function P(s, c, o = {}, kids = null) {
    if (typeof s === 'string') s = S(s, bbox(s));
    if (GHOST) return ghostPath(s.d);
    const d = s.d, [x, y, w, h] = s.b, sc = o.sc || dk(c), sw = o.w != null ? o.w : SW;
    let base;
    if (o.flat) base = html`<path d=${d} fill=${c}/>`;
    else if (o.sh) base = html`<path d=${d} fill=${c}/>${[].concat(o.sh).map((q) => html`<path d=${typeof q === 'string' ? q : q.d} fill=${sc}/>`)}`;
    else {
      const ox = o.o ? o.o[0] : x + w * 0.3, oy = o.o ? o.o[1] : y + h * 0.26, k = o.k || 0.9;
      base = html`<path d=${d} fill=${sc}/><path d=${d} fill=${c} transform=${about(ox, oy, k)}/>`;
    }
    let hl = null;
    if (o.hl !== false && !o.flat) {
      const q = o.hl || [x + w * 0.3, y + h * 0.25, Math.max(1.6, w * 0.1), Math.max(1.2, h * 0.055), -35];
      hl = HL(...q);
    }
    return html`<g>${base}${kids}${hl}${!o.nl && html`<path d=${d} fill="none" stroke=${INK} stroke-width=${sw} stroke-linejoin="round" stroke-linecap="round"/>`}</g>`;
  }
  // plain outlined shape with no shading (small bits: stems, buttons)
  const F = (s, c, w) => (GHOST ? null : html`<path d=${typeof s === 'string' ? s : s.d} fill=${c} stroke=${INK} stroke-width=${w != null ? w : SW} stroke-linejoin="round" stroke-linecap="round"/>`);
  // fill only (no outline): markings, patches, shade bits
  const Q = (s, c, op) => (GHOST ? null : html`<path d=${typeof s === 'string' ? s : s.d} fill=${c} opacity=${op}/>`);
  // white highlight
  const HL = (cx, cy, rx, ry, deg = -35, op = 0.38) => GHOST ? null : html`<ellipse cx=${f(cx)} cy=${f(cy)} rx=${f(rx)} ry=${f(ry)} fill="#fff" opacity=${op} transform=${deg ? rot(deg, cx, cy) : null}/>`;
  // interior detail line (ink 70%)
  const L = (d, w, c = INK, op = 0.7) => GHOST ? null : html`<path d=${d} fill="none" stroke=${c} stroke-width=${w || DW} opacity=${op} stroke-linecap="round" stroke-linejoin="round"/>`;
  // full-strength ink stroke (handles, strings)
  const K = (d, w, c = INK) => GHOST ? null : html`<path d=${d} fill="none" stroke=${c} stroke-width=${w || SW} stroke-linecap="round" stroke-linejoin="round"/>`;
  // a thick coloured stroke with an ink edge (strings, handles, straps)
  const BAR = (d, c, w = 6) => GHOST ? html`<path d=${d} fill="none" stroke=${INK} stroke-width=${w} stroke-dasharray=${`${f(SW * 2.2)} ${f(SW * 1.8)}`} stroke-linecap="round" opacity=".3"/>` : html`<g stroke-linecap="round" stroke-linejoin="round"><path d=${d} fill="none" stroke=${INK} stroke-width=${w + SW * 2}/><path d=${d} fill="none" stroke=${c} stroke-width=${w}/></g>`;
  const dot = (x, y, r, c = INK, op) => GHOST ? null : html`<circle cx=${f(x)} cy=${f(y)} r=${f(r)} fill=${c} opacity=${op}/>`;
  // dot eyes and smile for the few objects allowed a face (sun, balloons)
  const face = (x, y, s = 1) => html`<g>${dot(x - 8 * s, y, 3 * s)}${dot(x + 8 * s, y, 3 * s)}${dot(x - 7 * s, y - 1.2 * s, 1.1 * s, '#fff')}${dot(x + 9 * s, y - 1.2 * s, 1.1 * s, '#fff')}${K(`M${f(x - 5 * s)} ${f(y + 6 * s)} Q${f(x)} ${f(y + 10.5 * s)} ${f(x + 5 * s)} ${f(y + 6 * s)}`, 2.4 * s)}</g>`;
  // pattern helpers for clothes: dots or stripes in c2, drawn inside an area (caller keeps them inside the shape)
  const dotsIn = (pts, r, c) => pts.map(([x, y]) => dot(x, y, r, c));

  /* ---------- paint modes without CSS filters (filters are slow on iPad Safari) ----------
     shadow: every fill and stroke becomes one colour (ink by default), opacity removed: a solid silhouette.
     ghost: the same silhouette, drawn at 15% by the caller (faint spot or hollow). grey: luminance grey. */
  const greyOf = (c) => { const x = rgb(c), l = 0.3 * x[0] + 0.59 * x[1] + 0.11 * x[2]; return hex(l, l, l); };
  function recolour(v, fn, solid) {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) { for (const x of v) recolour(x, fn, solid); return v; }
    const p = v.props;
    if (!p) return v;
    if (typeof p.fill === 'string' && p.fill[0] === '#') p.fill = fn(p.fill);
    if (typeof p.stroke === 'string' && p.stroke[0] === '#') p.stroke = fn(p.stroke);
    if (solid) { if (p.opacity != null) p.opacity = null; if (p['stroke-opacity'] != null) p['stroke-opacity'] = null; }
    recolour(p.children, fn, solid);
    return v;
  }
  // apply the paint mode asked for in props p to a freshly drawn vnode tree
  function paintMode(v, p) {
    if (!p) return v;
    if (p.shadow || p.ghost) { const c = typeof p.shadow === 'string' ? p.shadow : INK; return recolour(v, () => c, true); }
    if (p.grey) return recolour(v, greyOf, false);
    return v;
  }

  /* ---------- registry ---------- */
  const D = {};       // name -> draw(props) returning <g> content in a 100 box
  const META = {};    // name -> { cat, props, wear }
  function def(cat, name, props, fn, wear) { D[name] = fn; META[name] = { cat, props, wear }; }
  const pick = (p, k, dflt) => (p && p[k] != null ? p[k] : dflt);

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

  /* ================= RELEASE 1 PROPS NAMED IN THE BUILD PLAN ================= */
  // Shape Box pieces: same outlines as the Shape component and the shelf/box holes, no face
  def('shape', 'shapePiece', { type: "'circle' (default) | 'square' | 'triangle' | 'star' | 'heart'", c: 'blue (default) or any colour' }, (p) => {
    const t = SHAPE_D[p.type] ? p.type : 'circle', c = pick(p, 'c', PAL.blue), d = SHAPE_D[t]();
    return P(d, c, { o: [40, 38], k: 0.9, hl: t === 'triangle' ? [41, 40, 3, 9, 28] : t === 'heart' ? [26, 26, 6, 3.4, -40] : [32, 32, 7, 3.6, -40] });
  });
  def('room', 'easel', { board: 'drawing area inside the board: box [17, 13, 66, 50] of the 100 box' }, () => html`<g>
    ${BAR('M50 10L82 90', dk(PAL.wood, 0.12), 5)}${BAR('M50 10L18 90', PAL.wood, 5)}${BAR('M50 10V90', dk(PAL.wood, 0.2), 4)}
    ${P(rr(13, 9, 74, 58, 4), PAL.white, { hl: false, sc: '#e6e0d4', k: 0.97 })}
    ${P(rr(9, 65, 82, 8, 4), PAL.wood, { hl: false })}${P(circ(50, 9, 4), dk(PAL.wood, 0.1), { hl: false })}
  </g>`);
  def('toy', 'xylophone', {}, () => {
    const cols = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.teal, PAL.blue, PAL.purple];
    return html`<g>
      ${P('M6 34L92 44V52L6 46Z', PAL.wood, { hl: false })}${P('M6 70L92 62V70L6 82Z', PAL.wood, { hl: false })}
      ${cols.map((c, i) => { const x = 10 + i * 11.4, h = 56 - i * 4.4, y = 58 - h / 2 + i * 0.6; return P(rr(x, y, 9.4, h, 4), c, { hl: [x + 3, y + 8, 1.4, 4, 0] }, html`${dot(x + 4.7, y + 5, 1.6, '#fff', 0.8)}${dot(x + 4.7, y + h - 5, 1.6, '#fff', 0.8)}`); })}
      ${BAR('M62 91L84 74', PAL.wood, 4)}${P(circ(87, 71, 6.5), PAL.red, { hl: [85, 69, 1.8, 1.2] })}
    </g>`;
  });

  /* ----- Shape Box: a toy box whose front has shape holes, with a lid that flips open -----
     ART.shapeBox(['circle','square','triangle'], { c }) -> { viewBox, slots: [{ id, box, view(), glow() }], lid: { box, view() }, whole({ glow, open, lid }) }
     Slot boxes match the Shape / shapePiece outlines (a piece svg placed on a slot box sits in its hole).
     whole({ open: true }) shows the lid up and the dark opening a Wiggle can jump out of; whole({ lid: false }) leaves the lid
     to be drawn on top from lid.view() so it can be animated (hinge: back edge, centre top of lid.box). */
  function shapeBox(shapes = ['circle', 'square', 'triangle'], o = {}) {
    const n = shapes.length, cw = 112, W = n * cw + 56, H = 236, c = o.c || PAL.red, top = 64;
    const box = (i) => [28 + i * cw + 6, top + 44, 100, 100];
    const hole = (t, i, glow) => { const [x, y] = box(i), d = (SHAPE_D[t] || SHAPE_D.circle)(); return html`<g transform=${`translate(${x} ${y})`}>
      ${glow && html`<path d=${d} fill="none" stroke=${PAL.yellow} stroke-width="16" stroke-linejoin="round" opacity=".85"/>`}
      <path d=${d} fill="#4b3a5e"/><path d=${d} fill="#6b5a80" transform=${about(50, 30, 0.86)}/>
      <path d=${d} fill="none" stroke=${lt(c, 0.55)} stroke-width="7" stroke-linejoin="round"/>
      <path d=${d} fill="none" stroke=${INK} stroke-width=${VW * 0.8} stroke-linejoin="round"/></g>`; };
    const lidView = () => withStroke(VW, () => html`<g>${P(rr(10, top - 22, W - 20, 30, 12), lt(c, 0.12), { hl: [40, top - 15, 30, 3, 0] })}${P(rr(W / 2 - 26, top - 32, 52, 14, 6), PAL.yellow, { hl: false })}</g>`);
    const body = (opt) => withStroke(VW, () => html`<g>
      ${opt.open && html`${P(`M20 ${top}L30 ${top - 60}H${W - 30}L${W - 20} ${top}Z`, lt(c, 0.12), { hl: false }, Q(`M34 ${top - 8}L41 ${top - 50}H${W - 41}L${W - 34} ${top - 8}Z`, dk(c, 0.2)))}${P(ell(W / 2, top + 2, W / 2 - 22, 10), '#4b3a5e', { hl: false })}`}
      ${P(rr(14, top - 4, W - 28, 176, 18), c, { o: [W * 0.3, top + 30], k: 0.96, hl: [36, top + 40, 4, 30, 0] }, html`
        ${Q(rr(14, top - 4, W - 28, 22, 10).d, dk(c, 0.14))}${L(`M14 ${top + 18}H${W - 14}`)}
        ${[[36, top + 158], [W - 36, top + 158]].map(([x, y]) => P(rp(starPts(x, y, 9, 4.2), 1.5), PAL.yellow, { hl: false, w: DW }))}`)}
      ${opt.open && P(rr(26, top - 2, W - 52, 14, 7), '#4b3a5e', { hl: false })}
      ${shapes.map((t, i) => hole(t, i, (opt.glow || []).includes(t)))}
      ${!opt.open && opt.lid !== false && lidView()}</g>`);
    return {
      viewBox: `0 0 ${W} ${H}`,
      slots: shapes.map((t, i) => ({ id: t, box: box(i), view: () => withStroke(VW, () => hole(t, i, false)), glow: () => withStroke(VW, () => hole(t, i, true)) })),
      lid: { box: [4, top - 38, W - 8, 52], view: lidView },
      whole: (opt = {}) => html`<svg class=${'art shapebox' + (opt.cls ? ' ' + opt.cls : '')} viewBox=${`0 0 ${W} ${H}`}>${body(opt)}</svg>`,
    };
  }

  /* ================= ROOM ITEMS AND GAME PROPS ================= */
  def('room', 'coatRack', { hooks: 'hook tips in the 100 box: [24,20] [76,20] [28,40] [72,40]' }, () => html`<g>
    ${BAR('M46 26Q28 28 24 20M54 26Q72 28 76 20M46 44Q32 46 28 40M54 44Q68 46 72 40', '#b9c2d6', 4.5)}
    ${[[24, 20], [76, 20], [28, 40], [72, 40]].map(([x, y]) => P(circ(x, y - 2, 4), '#b9c2d6', { hl: false }))}
    ${BAR('M50 80L25 90M50 80L75 90', dk(PAL.wood, 0.1), 7)}
    ${P(rr(43, 13, 14, 75, 6), PAL.wood, { hl: [47, 30, 1.6, 12, 0] })}
    ${P(circ(50, 11, 7), dk(PAL.wood, 0.1), { hl: [47.8, 8.8, 1.8, 1.3] })}
  </g>`);
  def('room', 'bed', { c: 'blue (default) blanket' }, (p) => {
    const c = pick(p, 'c', PAL.blue);
    return html`<g>
      ${P(rr(14, 80, 7, 14, 3), dk(PAL.wood, 0.25), { hl: false })}${P(rr(80, 80, 7, 14, 3), dk(PAL.wood, 0.25), { hl: false })}
      ${P(rr(4, 28, 16, 66, 7), PAL.wood, { hl: [9, 38, 1.6, 9, 0] })}${P(circ(12, 26, 6), dk(PAL.wood, 0.1), { hl: false })}
      ${P(rr(12, 58, 82, 24, 8), '#fffaf3', { hl: false, sc: '#e6e0d4' })}
      ${P(ell(30, 54, 15, 9), '#fffaf3', { sc: '#e6e0d4', hl: [26, 50, 4, 2] })}
      ${P('M40 56Q66 50 92 56Q98 58 96 66V82Q96 86 92 86H44Q38 86 38 80V62Q38 57 40 56Z', c, { o: [56, 60], hl: [50, 60, 9, 2, -4] }, html`${dotsIn([[54, 70], [70, 66], [84, 72], [62, 80], [80, 81]], 2.8, lt(c, 0.6))}${L('M44 62Q66 58 92 62', DW, '#fff', 0.5)}`)}
      ${P(rr(84, 46, 12, 48, 6), PAL.wood, { hl: false })}
    </g>`;
  });
  def('room', 'rug', { c: 'pink (default)', c2: 'ring colour' }, (p) => {
    const c = pick(p, 'c', '#ff9cc4'), c2 = pick(p, 'c2', '#8fdada');
    return html`<g>
      ${L('M6 58H3M6 64H3M6 70H3M94 58H97M94 64H97M94 70H97', SW * 0.8, INK, 0.8)}
      ${P(ell(50, 64, 44, 22), c, { o: [40, 56], hl: false, k: 0.95 }, html`${Q(ell(50, 64, 35, 16.5), c2)}${Q(ell(50, 64, 28.5, 12.8), lt(c, 0.5))}${Q(ell(50, 64, 17, 7), c2)}${L(ell(50, 64, 39.5, 19.5).d, DW, '#fff', 0.7)}`)}
    </g>`;
  });
  def('room', 'picnicBlanket', { c: 'red (default) checks' }, (p) => {
    const c = pick(p, 'c', PAL.red), TL = [16, 44], TR = [84, 44], BR = [98, 88], BL = [2, 88];
    const pt = (u, v) => [TL[0] + (TR[0] - TL[0]) * u + ((BL[0] + (BR[0] - BL[0]) * u) - (TL[0] + (TR[0] - TL[0]) * u)) * v, TL[1] + (BL[1] - TL[1]) * v];
    const cells = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) { const a = pt(i / 5, j / 4), b = pt((i + 1) / 5, j / 4), cc = pt((i + 1) / 5, (j + 1) / 4), d = pt(i / 5, (j + 1) / 4); cells.push(Q(`M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}L${f(cc[0])} ${f(cc[1])}L${f(d[0])} ${f(d[1])}Z`, c)); }
    return html`${P(`M${TL}L${TR}L${BR}L${BL}Z`.replace(/,/g, ' '), '#fffaf3', { hl: false, flat: true }, cells)}${P('M2 88L98 88L96 94H4Z', dk(c, 0.2), { hl: false })}${K(`M${TL[0]} ${TL[1]}L${TR[0]} ${TR[1]}L${BR[0]} ${BR[1]}L${BL[0]} ${BL[1]}Z`)}`;
  });
  def('room', 'toolbox', { c: 'red (default)' }, (p) => {
    const c = pick(p, 'c', PAL.red);
    return html`<g>
      <g transform=${rot(-14, 30, 44)}>${P(rr(25, 20, 9, 44, 4), PAL.wood, { hl: false })}${P(rr(13, 11, 34, 13, 5), '#8d8aa3', { hl: [20, 14, 6, 1.6, 0] })}</g>
      <g transform=${rot(14, 70, 40)}>${P('M65 64V26Q58 22 58 14Q58 8 63 6L64 15H72L73 6Q78 8 78 14Q78 22 71 26V64Z', '#c7cfe0', { hl: false, sc: '#a9b3c9' })}</g>
      ${P('M6 46H94L88 90Q87 94 82 94H18Q13 94 12 90Z', c, { o: [34, 56], hl: [18, 58, 8, 2.4, 0] }, html`${Q('M8 46H92L91 54H9Z', dk(c, 0.16))}${L('M9 54H91')}${F(rr(42, 64, 16, 9, 3), '#c7cfe0', DW)}`)}
      ${BAR('M12 46V36H88V46', '#8d8aa3', 5)}
    </g>`;
  });
  def('pond', 'pondNet', { c: 'yellow (default) rim' }, (p) => {
    const c = pick(p, 'c', PAL.yellow);
    return html`<g>
      ${BAR('M89 91L56 50', PAL.wood, 7)}
      ${P('M10 34Q14 76 36 80Q58 80 60 38Z', '#e6f7ff', { hl: false, sc: '#cfe8f8' }, L('M16 44L44 78M26 40L54 72M38 38L58 58M14 56L30 40M18 68L42 42M28 78L56 46M44 78L58 62', DW * 0.8, '#7fb2d6', 0.9))}
      ${BAR('M8 34A27 16 0 1 1 62 34A27 16 0 1 1 8 34Z', c, 5)}
    </g>`;
  });
  // big flat lily pad lying on the water (3/4 view like plate side) with one pink flower; room on top for a duck and a frog
  def('pond', 'lilyPad', { c: 'green (default) pad' }, (p) => {
    const c = pick(p, 'c', '#3fb566'), rim = dk(c, 0.2), vn = dk(c, 0.3);
    const ray = (a) => { const r = a * Math.PI / 180; return `M50 58L${f(50 + 39 * Math.cos(r))} ${f(58 + 18.5 * Math.sin(r))}`; };
    return html`<g>
      ${P('M4 58Q5 78 50 86Q95 78 96 58Z', rim, { o: [30, 64], hl: false })}
      ${P('M50 58L81 41.6A46 22 0 1 0 95.4 53.2Z', c, { o: [32, 46], k: 0.9, hl: [64, 66, 9, 2.4, -6] },
        L([160, 205, 250, 295, 20, 60, 100, 130].map(ray).join(''), DW * 0.85, vn, 0.5))}
      ${P('M24 54C14 53 11 44 12 38C19 40 25 46 24 54Z', '#f2679a', { o: [18, 48], hl: false, w: DW })}
      ${P('M24 54C34 53 37 44 36 38C29 40 23 46 24 54Z', '#f2679a', { o: [30, 48], hl: false, w: DW })}
      ${P('M24 55C17 49 17 39 24 31C31 39 31 49 24 55Z', '#ff9ec4', { o: [21, 46], hl: false, w: DW })}
      ${dot(24, 53, 2.4, PAL.yellow)}
    </g>`;
  });
  def('room', 'window', { weather: "'sun' (default) | 'snow' | 'night'" }, (p) => {
    const w = p.weather || 'sun', sky = w === 'night' ? '#2f3b78' : w === 'snow' ? '#c9d6ea' : '#9fd8ff';
    let view;
    if (w === 'night') view = html`${P('M66 24A12 12 0 1 0 72 46A10 10 0 1 1 66 24Z', '#fff3a8', { hl: false, w: DW })}${[[26, 28], [40, 22], [30, 44], [56, 58], [72, 66], [24, 66]].map(([x, y]) => P(rp(starPts(x, y, 4, 1.8), 0.6), PAL.yellow, { hl: false, w: DW * 0.6 }))}`;
    else if (w === 'snow') view = html`${Q('M16 72Q36 64 54 70Q70 64 84 70V84H16Z', '#fffaf3')}${L('M16 72Q36 64 54 70Q70 64 84 70', DW, INK, 0.4)}${[[24, 24], [40, 34], [60, 22], [74, 38], [30, 52], [52, 50], [70, 56], [44, 62]].map(([x, y]) => dot(x, y, 2.6, '#fff'))}`;
    else view = html`${P(circ(67, 31, 9), PAL.yellow, { hl: false, w: DW })}${P('M21 74Q20 66 27 66Q30 60 36 63Q42 63 42 69Q45 74 40 76H24Q21 76 21 74Z', '#fffaf3', { hl: false, w: DW })}`;
    return html`<g>
      ${P(rr(8, 8, 84, 84, 6), PAL.white, { hl: false, sc: '#e6e0d4' }, html`${F(rr(16, 16, 68, 68, 3), sky, DW)}${view}`)}
      ${P(rr(47, 15, 6, 70, 2), PAL.white, { hl: false, sc: '#e6e0d4', w: DW })}${P(rr(15, 47, 70, 6, 2), PAL.white, { hl: false, sc: '#e6e0d4', w: DW })}
      ${P(rr(3, 86, 94, 9, 4), PAL.wood, { hl: false })}
    </g>`;
  });
  def('shape', 'block', { c: 'blue (default) or any colour', c2: 'flower colour' }, (p) => {
    const c = pick(p, 'c', PAL.blue), c2 = pick(p, 'c2', PAL.yellow);
    return P(rr(10, 12, 80, 80, 12), c, { o: [34, 34], k: 0.92, hl: [24, 24, 8, 3, -35] }, html`
      ${Q(rr(20, 22, 60, 60, 8).d, lt(c, 0.25))}${L(rr(20, 22, 60, 60, 8).d, DW, dk(c, 0.3), 0.6)}
      ${[0, 90, 180, 270].map((a) => html`<ellipse cx="50" cy="43" rx="6" ry="8" fill=${c2} stroke=${INK} stroke-width=${DW} transform=${rot(a, 50, 52)}/>`)}${F(circ(50, 52, 5), PAL.orange, DW)}`);
  });
  def('game', 'parachute', { c: 'red (default)', c2: 'second panel colour', rider: 'Wiggle colour, or omit for none' }, (p) => {
    const c = pick(p, 'c', PAL.red), c2 = pick(p, 'c2', PAL.yellow);
    return html`<g>
      ${L('M10 44L50 74M30 44L50 74M70 44L50 74M90 44L50 74', DW * 0.8, INK, 0.8)}
      ${P('M8 44C8 18 28 6 50 6C72 6 92 18 92 44Q81 37 70 44Q60 37 50 44Q40 37 30 44Q19 37 8 44Z', c, { o: [40, 22], hl: [30, 20, 8, 3, -30] }, html`
        ${Q('M50 6C40 16 32 30 30 44Q40 37 50 44Q60 37 70 44Q68 30 60 16Z', c2)}${L('M50 7C40 17 32 30 30 43M50 7C60 17 68 30 70 43', DW * 0.8)}`)}
      ${p.rider ? html`<g transform="translate(36 68) scale(.28)">${withStroke(SW / 0.28, () => wiggleG(p.rider, { mood: 'open', ears: p.ears }))}</g>` : P(circ(50, 76, 4), '#c7cfe0', { hl: false })}
    </g>`;
  });
  // thought bubble; the item area inside is the box [22, 16, 60, 50] of the 100 box
  def('game', 'thoughtBubble', { tail: "'left' (default) | 'right'", slot: '[22, 16, 60, 50] item area inside the bubble' }, (p) => html`<g transform=${p.tail === 'right' ? flipX(50) : null}>
    ${P(circ(14, 90, 4), PAL.white, { hl: false, sc: '#e6e0d4' })}${P(circ(23, 79, 6.5), PAL.white, { hl: false, sc: '#e6e0d4' })}
    ${P(bumps(52, 42, 40, 30, 11, 1.22, 8), PAL.white, { o: [44, 30], k: 0.95, sc: '#e6e0d4', hl: false })}
  </g>`);
  def('game', 'domino', { n: '1, 2 or 3 dots', c: 'dot colour (default ink)' }, (p) => {
    const n = Math.max(1, Math.min(3, pick(p, 'n', 1))), c = pick(p, 'c', INK);
    const pos = { 1: [[50, 50]], 2: [[34, 30], [66, 70]], 3: [[32, 26], [50, 50], [68, 74]] }[n];
    return P(rr(14, 4, 72, 92, 12), PAL.white, { o: [40, 30], sc: '#e6e0d4', hl: [26, 16, 6, 2.4, 0] }, pos.map(([x, y]) => html`${dot(x, y, 9.5, c)}${dot(x - 3, y - 3, 2.6, '#fff', 0.5)}`));
  });

  /* ----- Shape Shelf: a wooden shelf whose cubby openings are shapes -----
     ART.shelf(['circle','square','triangle','star']) -> { viewBox, slots: [{ id, box, view(), glow() }], whole({ glow: [ids] }) }
     Each slot box is a 100 x 100 square in the shelf viewBox that matches the Shape outlines, so an object svg
     (viewBox 0 0 100 100) placed on that box sits exactly in its cubby. */
  const SHAPE_D = {
    circle: () => circ(50, 52, 42).d, square: () => rr(10, 12, 80, 80, 12).d,
    triangle: () => 'M50 8Q53 8 55 12L94 84Q96 90 89 90H11Q4 90 6 84L45 12Q47 8 50 8Z', star: () => rp(starPts(50, 54, 46, 21), 3).d, heart: () => HEART,
  };
  function shelf(shapes = ['circle', 'square', 'triangle', 'star'], o = {}) {
    const n = shapes.length, cw = 124, W = n * cw + 28, H = 196, wood = PAL.wood, back = '#f6d8ae';
    const box = (i) => [14 + i * cw + 12, 34, 100, 100];
    const hole = (t, i, glow) => { const [x, y] = box(i), d = (SHAPE_D[t] || SHAPE_D.circle)(); return html`<g transform=${`translate(${x} ${y})`}>
      ${glow && html`<path d=${d} fill="none" stroke="#fff" stroke-width="30" stroke-linejoin="round" opacity=".95"/><path d=${d} fill="none" stroke=${PAL.yellow} stroke-width="22" stroke-linejoin="round" opacity=".9"/>`}
      <path d=${d} fill="#4b3a5e"/><path d=${d} fill="#6b5a80" transform=${about(50, 30, 0.86)}/>
      <path d=${d} fill="none" stroke="#fff3dc" stroke-width="7" stroke-linejoin="round" opacity=".9"/>
      <path d=${d} fill="none" stroke=${INK} stroke-width=${VW * 0.8} stroke-linejoin="round"/></g>`; };
    const slots = shapes.map((t, i) => ({ id: t, box: box(i), view: () => hole(t, i, false), glow: () => hole(t, i, true) }));
    const body = (glowIds = []) => withStroke(VW, () => html`<g>
      ${P(rr(16, 176, 14, 18, 4), dk(wood, 0.25), { hl: false })}${P(rr(W - 30, 176, 14, 18, 4), dk(wood, 0.25), { hl: false })}
      ${P(rr(8, 14, W - 16, 166, 10), wood, { o: [W / 2, 40], k: 0.97, hl: false }, html`
        ${shapes.map((t, i) => Q(rr(14 + i * cw + 6, 26, cw - 4, 140, 8).d, back))}
        ${shapes.map((t, i) => (i ? L(`M${14 + i * cw + 3} 24V168`, VW * 0.8, INK, 0.6) : null))}`)}
      ${P(rr(2, 6, W - 4, 20, 9), dk(wood, 0.06), { hl: [40, 11, 20, 2.4, 0] })}
      ${P(rr(2, 160, W - 4, 20, 9), dk(wood, 0.06), { hl: false })}
      ${shapes.map((t, i) => hole(t, i, glowIds.includes(t)))}</g>`);
    return {
      viewBox: `0 0 ${W} ${H}`, slots,
      whole: (opt = {}) => html`<svg class=${'art shelf' + (opt.cls ? ' ' + opt.cls : '')} viewBox=${`0 0 ${W} ${H}`}>${body(opt.glow || [])}</svg>`,
    };
  }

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

  /* ================= SCENES =================
     scene(kind, { night }) -> full-bleed <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
     Three layers: g.far (sky or wall), g.mid (hills, trees, furniture: pale, no outlines), g.near (the play plane,
     from y 640 down). The lower middle (x 240..1360, y 660..960) is kept calm for game objects. Scenery has no ink
     outline, so anything with an outline reads as touchable. Clouds carry class "drift" for an optional slow drift. */
  let SID = 0;
  const sky = (top = '#bfe6ff', bot = '#e6f5ff', h = 1000) => { const id = 'wwsky' + (++SID); return html`<defs><linearGradient id=${id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${top}/><stop offset="1" stop-color=${bot}/></linearGradient></defs><rect width="1600" height=${h} fill=${`url(#${id})`}/>`; };
  const cloudS = (x, y, k = 1, op = 0.92) => html`<g class="drift" transform=${tr(x, y, k)} fill="#fff" opacity=${op}><ellipse cx="0" cy="0" rx="96" ry="30"/><circle cx="-44" cy="-14" r="34"/><circle cx="6" cy="-34" r="44"/><circle cx="52" cy="-12" r="30"/></g>`;
  const treeS = (x, y, k = 1, c = '#a7dc8f', c2 = '#bde8a8', tk = '#dcbc98') => html`<g transform=${tr(x, y, k)}><rect x="-13" y="-30" width="26" height="110" rx="10" fill=${tk}/><circle cx="0" cy="-86" r="70" fill=${c}/><circle cx="-56" cy="-44" r="50" fill=${c}/><circle cx="58" cy="-46" r="52" fill=${c}/><circle cx="-24" cy="-118" r="30" fill=${c2}/><circle cx="-62" cy="-62" r="18" fill=${c2}/></g>`;
  const bushS = (x, y, k = 1, c = '#a7dc8f', c2 = '#bde8a8') => html`<g transform=${tr(x, y, k)}><circle cx="-46" cy="-24" r="40" fill=${c}/><circle cx="10" cy="-44" r="52" fill=${c}/><circle cx="62" cy="-22" r="38" fill=${c}/><rect x="-86" y="-24" width="186" height="26" rx="13" fill=${c}/><circle cx="-6" cy="-70" r="18" fill=${c2}/></g>`;
  const tufts = (pts, c = '#8fcf72') => html`<g stroke=${c} stroke-width="7" stroke-linecap="round" fill="none">${pts.map(([x, y, k = 1]) => html`<path d=${`M${x - 14 * k} ${y}l${6 * k} ${-22 * k}M${x} ${y}v${-28 * k}M${x + 14 * k} ${y}l${-6 * k} ${-22 * k}`}/>`)}</g>`;
  const blooms = (pts) => pts.map(([x, y, c]) => html`<g><circle cx=${x} cy=${y} r="10" fill=${c}/><circle cx=${x} cy=${y} r="4.5" fill="#fff6c8"/></g>`);
  const hills = (y, amp, c, ph = 0) => html`<path d=${`M0 ${y}C${260 + ph} ${y - amp} ${520 + ph} ${y - amp} ${800} ${y - amp * 0.2}S${1340 - ph} ${y + amp * 0.6} 1600 ${y - amp * 0.5}V1000H0Z`} fill=${c}/>`;
  const svgScene = (kind, body) => html`<svg class=${'scene scene-' + kind} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">${body}</svg>`;
  const SCN = {};

  SCN.meadow = () => html`
    <g class="far">${sky()}<circle cx="1330" cy="170" r="74" fill="#fff6c4"/><circle cx="1330" cy="170" r="112" fill="#fff6c4" opacity=".35"/>
      ${cloudS(270, 190, 1)}${cloudS(860, 130, 0.8)}${cloudS(1120, 300, 0.55)}</g>
    <g class="mid">${hills(560, 120, '#d8f0c6', 40)}
      ${treeS(640, 520, 0.42, '#bfe6a9', '#d0efbf')}${treeS(720, 532, 0.34, '#bfe6a9', '#d0efbf')}${bushS(980, 556, 0.42, '#c6e9b1', '#d6f0c6')}
      ${treeS(150, 600, 0.95)}${treeS(1470, 590, 1.1)}${bushS(330, 640, 0.7)}${bushS(1270, 650, 0.75)}
      ${hills(650, 60, '#c4eaae', -60)}</g>
    <g class="near"><path d="M0 700Q420 640 820 676T1600 668V1000H0Z" fill="#b2e296"/><path d="M0 860Q500 820 1000 850T1600 836V1000H0Z" fill="#a3dc86"/>
      ${tufts([[70, 900], [190, 950], [1420, 930], [1540, 890], [300, 760, 0.8], [1330, 770, 0.8]])}
      ${blooms([[110, 960, '#ffc1dc'], [230, 900, '#fff'], [1380, 980, '#ffd7a8'], [1500, 940, '#fff'], [60, 820, '#e3d4ff'], [1560, 800, '#ffc1dc']])}</g>`;

  SCN.farm = () => html`
    <g class="far">${sky()}${cloudS(300, 150, 0.9)}${cloudS(1000, 120, 0.7)}
      <path d="M0 560C300 470 600 480 860 530S1300 520 1600 470V700H0Z" fill="#dcefc6"/>
      <path d="M520 520L760 500L820 560L560 590Z" fill="#f3e6b0"/><path d="M820 520L1060 510L1100 560L860 570Z" fill="#cde8b0"/><path d="M180 560L420 540L470 600L220 610Z" fill="#cfe9b4"/></g>
    <g class="mid">
      <g transform="translate(990 300)"><rect x="0" y="120" width="300" height="230" fill="#f7c2b6"/><path d="M-26 132L150 20L326 132Z" fill="#eda89b"/><rect x="104" y="210" width="92" height="140" fill="#fbe1d8"/><path d="M104 210L196 350M196 210L104 350" stroke="#f7c2b6" stroke-width="12"/><rect x="128" y="146" width="44" height="40" rx="6" fill="#fff4ee"/><path d="M-26 132L150 20L326 132" fill="none" stroke="#fff6f0" stroke-width="16" stroke-linejoin="round"/></g>
      <g transform="translate(1320 270)"><rect x="0" y="40" width="90" height="320" rx="10" fill="#e2e6f0"/><path d="M0 46Q45 -18 90 46Z" fill="#cfd6e6"/></g>
      ${treeS(90, 600, 0.85)}
      <g fill="#f2dcc0">${[180, 320, 460, 600, 740].map((x) => html`<rect x=${x} y="590" width="22" height="110" rx="6"/>`)}<rect x="160" y="612" width="620" height="18" rx="9"/><rect x="160" y="654" width="620" height="18" rx="9"/></g>${treeS(1500, 620, 0.8)}</g>
    <g class="near"><path d="M0 720Q420 660 820 700T1600 690V1000H0Z" fill="#b2e296"/><path d="M0 880Q520 830 1020 860T1600 850V1000H0Z" fill="#a3dc86"/>
      ${tufts([[80, 930], [210, 980], [1400, 960], [1530, 910]])}</g>`;

  SCN.kitchen = () => html`
    <g class="far"><rect width="1600" height="1000" fill="#fff0e2"/>
      <g fill="#e2f1f7">${Array.from({ length: 16 }, (_, i) => Array.from({ length: 3 }, (_, j) => html`<rect x=${i * 100 + 4} y=${420 + j * 72} width="92" height="64" rx="8"/>`))}</g>
      <g transform="translate(620 90)"><rect width="360" height="290" rx="22" fill="#fffaf4"/><rect x="22" y="22" width="316" height="246" rx="12" fill="#cdeeff"/><circle cx="250" cy="96" r="30" fill="#fff6c4"/>${cloudS(130, 150, 0.45, 0.95)}<rect x="171" y="22" width="18" height="246" fill="#fffaf4"/>
        <path d="M-30 -10H390V20Q300 52 180 26Q60 52 -30 20Z" fill="#ffd9c7"/></g></g>
    <g class="mid">
      <g fill="#d5ece2"><rect x="0" y="60" width="440" height="230" rx="16"/><rect x="1160" y="60" width="440" height="230" rx="16"/></g>
      <g fill="#c4e2d6"><rect x="200" y="160" width="40" height="12" rx="6"/><rect x="1360" y="160" width="40" height="12" rx="6"/></g>
      <path d="M220 60V290M1380 60V290" stroke="#c4e2d6" stroke-width="8"/>
      <rect x="0" y="600" width="1600" height="82" fill="#d5ece2"/>
      <g fill="#e2f3ec">${Array.from({ length: 8 }, (_, i) => html`<rect x=${i * 200 + 14} y="616" width="172" height="58" rx="8"/>`)}</g>
      <g fill="#c4e2d6">${Array.from({ length: 8 }, (_, i) => html`<rect x=${i * 200 + 80} y="626" width="40" height="9" rx="4.5"/>`)}</g>
      <rect x="0" y="584" width="1600" height="22" rx="8" fill="#f4dcc0"/>
      <g transform="translate(1180 470)"><rect width="250" height="130" rx="12" fill="#e6e9f2"/><rect x="24" y="22" width="200" height="22" rx="11" fill="#d6dbe8"/>${[50, 120, 190].map((x) => html`<circle cx=${x} cy="86" r="22" fill="#d6dbe8"/>`)}</g></g>
    <g class="near"><rect y="680" width="1600" height="320" fill="#ecc79a"/><g stroke="#e3b982" stroke-width="6">${[740, 820, 910].map((y) => html`<line x1="0" y1=${y} x2="1600" y2=${y}/>`)}</g>
      <rect y="672" width="1600" height="16" fill="#e3b982"/></g>`;

  // Day palettes for the bedroom's rooms, so indoor games don't all share one room: wall, stripes, curtains, rug (, rug opacity).
  const ROOMS = {
    peach: ['#fff0e2', '#fde4cf', '#ffc9d6', '#ffd3e2'],
    mint: ['#ebf7f0', '#d9f0e3', '#bfe6cf', '#c6ebd6'],
    sky: ['#eaf3fc', '#d8e8f8', '#bcd7f2', '#c9def7', 0.95],
    lemon: ['#fff8de', '#fcefc4', '#ffd98c', '#ffe3a3'],
    lilac: ['#f4ebfa', '#e9ddf5', '#dcc6ef', '#e9cdef'],
  };
  SCN.bedroom = (o = {}) => {
    const night = !!o.night, R = ROOMS[o.room] || ROOMS.peach, wall = night ? '#ece2f4' : R[0];
    return html`
    <g class="far"><rect width="1600" height="1000" fill=${wall}/>
      <g fill=${night ? '#e2d6ee' : R[1]}>${Array.from({ length: 17 }, (_, i) => html`<rect x=${i * 100 + 30} y="0" width="40" height="640" rx="20"/>`)}</g>
      <g transform="translate(900 110)"><rect width="330" height="300" rx="24" fill="#fffaf4"/><rect x="22" y="22" width="286" height="256" rx="14" fill=${night ? '#55609e' : '#cdeeff'}/>
        ${night ? html`<path d="M220 70A40 40 0 1 0 250 130A34 34 0 1 1 220 70Z" fill="#fff3c2"/><g fill="#fff3c2">${[[70, 80], [120, 150], [80, 210], [250, 210], [170, 60]].map(([x, y]) => html`<circle cx=${x} cy=${y} r="5"/>`)}</g>` : cloudS(150, 160, 0.5, 0.95)}
        <rect x="156" y="22" width="18" height="256" fill="#fffaf4"/><rect x="22" y="140" width="286" height="16" fill="#fffaf4"/></g>
      <path d="M860 90H920V450Q880 470 860 450Z" fill=${night ? '#ffc9d6' : R[2]}/><path d="M1270 90H1210V450Q1250 470 1270 450Z" fill=${night ? '#ffc9d6' : R[2]}/><rect x="840" y="78" width="450" height="20" rx="10" fill="#e8c8a8"/></g>
    <g class="mid">
      <g transform="translate(1300 470)"><rect width="230" height="170" rx="14" fill="#f2d4b4"/><rect x="20" y="20" width="190" height="56" rx="10" fill="#f7e0c6"/><rect x="20" y="92" width="190" height="56" rx="10" fill="#f7e0c6"/><rect x="95" y="44" width="40" height="10" rx="5" fill="#e2bd98"/><rect x="95" y="116" width="40" height="10" rx="5" fill="#e2bd98"/></g>
      <g transform="translate(90 400)"><rect width="300" height="250" rx="16" fill="#f2d4b4"/>${[30, 110, 190].map((y) => html`<rect x="24" y=${y} width="252" height="62" rx="10" fill="#f7e0c6"/><rect x="130" y=${y + 26} width="40" height="10" rx="5" fill="#e2bd98"/>`)}</g>
      <g transform="translate(192 254)"><rect x="40" y="0" width="16" height="130" fill="#e8c8a8"/><path d="M-10 0L48 -70L106 0Z" fill=${night ? '#ffe8a3' : '#ffd8b8'}/>${night && html`<circle cx="48" cy="-20" r="110" fill="#fff3c2" opacity=".35"/>`}<rect x="-6" y="126" width="108" height="20" rx="8" fill="#e8c8a8"/></g>
      <rect x="0" y="640" width="1600" height="22" fill="#f2d4b4"/></g>
    <g class="near"><rect y="660" width="1600" height="340" fill="#ecc79a"/><g stroke="#e3b982" stroke-width="6">${[720, 800, 890].map((y) => html`<line x1="0" y1=${y} x2="1600" y2=${y}/>`)}</g>
      <ellipse cx="800" cy="860" rx="560" ry="88" fill=${night ? '#e3c6e0' : R[3]} opacity=${night ? 0.75 : R[4] || 0.75}/></g>`;
  };

  SCN.bathroom = () => html`
    <g class="far"><rect width="1600" height="1000" fill="#e4f4fb"/>
      <g fill="none" stroke="#d2ebf6" stroke-width="6">${Array.from({ length: 17 }, (_, i) => html`<line x1=${i * 100} y1="0" x2=${i * 100} y2="640"/>`)}${Array.from({ length: 7 }, (_, j) => html`<line x1="0" y1=${j * 100} x2="1600" y2=${j * 100}/>`)}</g>
      <g transform="translate(660 70)"><rect width="280" height="190" rx="95" fill="#fffaf4"/><rect x="20" y="20" width="240" height="150" rx="75" fill="#d8f0ff"/><path d="M70 60L110 40M90 120L170 60" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".8"/></g>
      ${[[240, 200, 30], [380, 140, 18], [1260, 180, 34], [1400, 260, 20], [1180, 320, 14]].map(([x, y, r]) => html`<circle cx=${x} cy=${y} r=${r} fill="#fff" opacity=".75"/>`)}</g>
    <g class="mid">
      <g transform="translate(70 330)"><rect x="40" y="0" width="200" height="150" rx="20" fill="#fffaf4"/><rect x="58" y="18" width="164" height="114" rx="14" fill="#d8f0ff"/><rect x="0" y="190" width="280" height="40" rx="16" fill="#fffaf4"/><rect x="110" y="228" width="60" height="90" fill="#eef6fb"/><rect x="126" y="160" width="28" height="36" rx="8" fill="#d6e0ea"/></g>
      <g transform="translate(1190 430)"><rect x="0" y="40" width="420" height="190" rx="70" fill="#fffaf4"/><rect x="-10" y="30" width="440" height="34" rx="17" fill="#f4f8fb"/><rect x="40" y="226" width="30" height="34" rx="10" fill="#e6edf3"/><rect x="340" y="226" width="30" height="34" rx="10" fill="#e6edf3"/><path d="M380 30V-60Q380 -90 350 -90H330" fill="none" stroke="#d6e0ea" stroke-width="16" stroke-linecap="round"/>
        ${[[60, 20, 24], [110, 6, 30], [170, 18, 22], [230, 4, 28]].map(([x, y, r]) => html`<circle cx=${x} cy=${y} r=${r} fill="#fff"/>`)}</g></g>
    <g class="near"><rect y="660" width="1600" height="340" fill="#cfe9f5"/><g fill="#c1e1f0">${Array.from({ length: 8 }, (_, i) => Array.from({ length: 3 }, (_, j) => ((i + j) % 2 ? html`<rect x=${i * 200} y=${660 + j * 120} width="200" height="120"/>` : null)))}</g>
      <rect y="650" width="1600" height="16" fill="#b9dbea"/><rect x="560" y="800" width="480" height="110" rx="55" fill="#ffe1ec" opacity=".85"/></g>`;

  SCN.beach = () => html`
    <g class="far">${sky('#bfe6ff', '#eef9ff')}<circle cx="1320" cy="160" r="70" fill="#fff6c4"/>${cloudS(330, 170, 0.85)}${cloudS(900, 120, 0.6)}
      <rect y="500" width="1600" height="190" fill="#bfe9f2"/><path d="M1140 500Q1230 440 1330 470Q1400 450 1460 500Z" fill="#cfe6c8"/><rect x="1300" y="404" width="22" height="74" rx="6" fill="#fbe3dc"/><path d="M1296 404H1326L1311 386Z" fill="#f6c7bc"/></g>
    <g class="mid"><g stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"><path d="M120 560q30 -14 60 0t60 0"/><path d="M640 600q30 -14 60 0t60 0"/><path d="M1080 572q30 -14 60 0t60 0"/><path d="M380 640q30 -14 60 0t60 0"/></g>
      <path d="M0 690Q300 650 620 672T1240 660T1600 670V1000H0Z" fill="#fbebcd"/></g>
    <g class="near"><path d="M0 760Q420 720 820 744T1600 736V1000H0Z" fill="#f8e2b8"/>
      <g transform="translate(120 760)"><ellipse cx="0" cy="0" rx="120" ry="54" fill="#e9dccb"/><ellipse cx="90" cy="20" rx="70" ry="36" fill="#f0e5d6"/></g>
      ${tufts([[1440, 780, 1.1], [1500, 790], [1380, 800, 0.8], [240, 830, 0.9]], '#cfe0a6')}
      <g fill="#f2cfb0">${[[360, 940], [1240, 900], [1350, 960], [1520, 930]].map(([x, y]) => html`<ellipse cx=${x} cy=${y} rx="14" ry="9"/>`)}</g></g>`;

  SCN.garage = () => html`
    <g class="far"><rect width="1600" height="1000" fill="#e8edf4"/>
      <g transform="translate(520 120)"><rect width="560" height="440" rx="16" fill="#d9e1ec"/><rect x="24" y="24" width="512" height="416" fill="#cdeeff"/>
        <path d="M24 300Q150 250 280 280T536 270V440H24Z" fill="#cfeab8"/><rect x="24" y="360" width="512" height="80" fill="#e6e2ea"/><path d="M40 400H520" stroke="#fffaf0" stroke-width="10" stroke-dasharray="44 34"/>${cloudS(170, 110, 0.5, 0.95)}${treeS(440, 290, 0.45)}
        <g fill="#dfe6ef">${[0, 1, 2, 3].map((i) => html`<rect x="24" y=${24 + i * 26} width="512" height="16"/>`)}</g></g></g>
    <g class="mid">
      <g transform="translate(70 200)"><rect width="300" height="260" rx="12" fill="#efe6d8"/><g fill="#e2d5c1">${Array.from({ length: 6 }, (_, i) => Array.from({ length: 5 }, (_, j) => html`<circle cx=${30 + i * 48} cy=${30 + j * 50} r="5"/>`))}</g>
        <path d="M70 60V180M70 60Q50 40 60 24M70 60Q90 40 80 24" stroke="#d6c4ab" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M200 70H260V100H200Z M222 100V190" fill="none" stroke="#d6c4ab" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/></g>
      <g transform="translate(40 500)"><rect width="380" height="30" rx="8" fill="#e8d2b4"/><rect x="20" y="30" width="22" height="150" fill="#e8d2b4"/><rect x="338" y="30" width="22" height="150" fill="#e8d2b4"/></g>
      <g transform="translate(1210 360)"><rect width="300" height="300" rx="14" fill="#f3dfc4"/><rect x="20" y="24" width="260" height="70" rx="10" fill="#f8ead6"/><rect x="20" y="114" width="260" height="70" rx="10" fill="#f8ead6"/><rect x="20" y="204" width="260" height="70" rx="10" fill="#f8ead6"/>${[59, 149, 239].map((y) => html`<rect x="130" y=${y} width="40" height="10" rx="5" fill="#ead2b0"/>`)}</g></g>
    <g class="near"><rect y="660" width="1600" height="340" fill="#e6e1d9"/><rect y="652" width="1600" height="16" fill="#d9d3c9"/>
      <path d="M180 960L330 690M1420 960L1270 690" stroke="#f3e7b5" stroke-width="16" stroke-linecap="round"/></g>`;

  SCN.garden = () => html`
    <g class="far">${sky()}${cloudS(260, 160, 0.9)}${cloudS(1150, 130, 0.7)}<circle cx="1420" cy="150" r="60" fill="#fff6c4"/>
      ${bushS(130, 560, 1.3, '#cdeab8', '#dcf1cb')}${bushS(520, 560, 1.1, '#cdeab8', '#dcf1cb')}${bushS(960, 560, 1.25, '#cdeab8', '#dcf1cb')}${bushS(1420, 560, 1.2, '#cdeab8', '#dcf1cb')}</g>
    <g class="mid">
      <g fill="#f6e7d2">${Array.from({ length: 17 }, (_, i) => html`<path d=${`M${i * 100 + 10} 640V500L${i * 100 + 40} 470L${i * 100 + 70} 500V640Z`}/>`)}<rect x="0" y="530" width="1600" height="22" rx="8"/><rect x="0" y="596" width="1600" height="22" rx="8"/></g>
      <g transform="translate(1250 370)"><rect width="260" height="270" fill="#e6d6f0"/><path d="M-30 20L130 -70L290 20Z" fill="#d8c3e8"/><rect x="90" y="120" width="80" height="150" rx="8" fill="#f1e8f8"/><rect x="30" y="60" width="50" height="44" rx="6" fill="#f6f1fb"/></g>
      ${treeS(160, 600, 0.9)}</g>
    <g class="near"><path d="M0 680Q420 640 820 664T1600 656V1000H0Z" fill="#b2e296"/>
      <path d="M150 780Q800 730 1450 780Q1480 860 1440 900Q800 940 160 900Q120 860 150 780Z" fill="#e3c9a8"/>
      <g fill="#d8bb95">${[[300, 830], [520, 860], [760, 820], [980, 870], [1200, 830], [420, 880], [1100, 880]].map(([x, y]) => html`<ellipse cx=${x} cy=${y} rx="18" ry="7"/>`)}</g>
      ${tufts([[60, 920], [130, 970], [1480, 950], [1550, 900]])}${blooms([[90, 870, '#ffc1dc'], [1520, 860, '#fff'], [40, 990, '#ffd7a8'], [1560, 990, '#e3d4ff']])}</g>`;

  // snow day for the end of Big and Little: round snowy trees and a sledging slope, no pines
  SCN.snowy = () => html`
    <g class="far">${sky('#cfe3f5', '#eef5fb')}${cloudS(300, 160, 0.9, 0.85)}${cloudS(1180, 130, 0.75, 0.85)}</g>
    <g class="mid">${hills(560, 120, '#f1f6fb', 40)}
      ${[[150, 600, 0.95], [1470, 590, 1.1], [660, 520, 0.42], [740, 532, 0.34]].map(([x, y, k]) => html`${treeS(x, y, k, '#cfe3d6', '#e2eee6', '#d9c6b4')}<g transform=${tr(x, y, k)} fill="#fff"><ellipse cx="0" cy="-140" rx="44" ry="18"/><ellipse cx="-58" cy="-84" rx="30" ry="12"/><ellipse cx="60" cy="-88" rx="30" ry="12"/></g>`)}
      ${hills(650, 60, '#e9f1f9', -60)}</g>
    <g class="near"><path d="M0 700Q420 640 820 676T1600 668V1000H0Z" fill="#f6f9fd"/><path d="M0 860Q500 820 1000 850T1600 836V1000H0Z" fill="#edf3fa"/>
      <g fill="#fff">${[[120, 120], [420, 260], [700, 90], [980, 300], [1300, 220], [1500, 80], [260, 420], [1120, 440], [560, 380], [1420, 380]].map(([x, y]) => html`<circle class="flake" cx=${x} cy=${y} r="9"/>`)}</g></g>`;
  // extras
  SCN.picnic = () => html`${SCN.meadow()}<g class="near"><path d="M420 760L1180 760L1290 950L310 950Z" fill="#fff6ee"/><g fill="#ffcfd4">${[0, 1, 2, 3, 4, 5].map((i) => html`<path d=${`M${f(420 + i * 126.7)} 760L${f(420 + i * 126.7 + 63.3)} 760L${f(310 + i * 163.3 + 81.7)} 950L${f(310 + i * 163.3)} 950Z`}/>`)}</g><path d="M310 950H1290L1280 970H320Z" fill="#f2b8bf"/></g>`;
  SCN.pond = () => html`${SCN.meadow()}<g class="near"><ellipse cx="800" cy="850" rx="560" ry="120" fill="#cbeaf5"/><ellipse cx="800" cy="840" rx="500" ry="96" fill="#bfe4f2"/><g stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"><path d="M520 820q30 -12 60 0t60 0"/><path d="M900 880q30 -12 60 0t60 0"/></g>
    <g fill="#b6df9c">${[[260, 790], [1330, 800], [300, 880], [1290, 890]].map(([x, y]) => html`<path d=${`M${x} ${y}q-6 -60 6 -90q4 40 4 90Z M${x + 16} ${y}q4 -50 18 -70q-6 40 -8 70Z`}/>`)}</g></g>`;
  SCN.playroom = (o = {}) => SCN.bedroom({ night: o.night != null ? o.night : true });
  // the same room in other colours (lead, Dec 11): nursery mint, hall sky blue, studio lemon, kidsroom lilac
  SCN.nursery = (o = {}) => SCN.bedroom({ ...o, room: 'mint' });
  SCN.hall = (o = {}) => SCN.bedroom({ ...o, room: 'sky' });
  SCN.studio = (o = {}) => SCN.bedroom({ ...o, room: 'lemon' });
  SCN.kidsroom = (o = {}) => SCN.bedroom({ ...o, room: 'lilac' });

  const SCENE_LIST = Object.keys(SCN);
  function scene(kind, o = {}) { return svgScene(kind, (SCN[kind] || SCN.meadow)(o)); }

  /* ---------- export ---------- */
  // shadow / ghost / grey are drawn into the SVG by paintMode (no CSS filter); ghost only needs the 15% opacity here
  function styleFor(p) { return p && p.ghost ? 'opacity:.15' : null; }
  // the drawing as an svg <g> in a 100 box (for composing inside other art); size 'little' or a number shrinks it onto the ground line
  function gFor(name, p = {}) {
    if (!D[name]) return null;
    let g = paintMode(D[name](p), p);
    const k = p.size === 'little' ? 0.62 : typeof p.size === 'number' ? p.size : 1;
    if (k !== 1) g = html`<g transform=${about(50, 97, k)}>${g}</g>`;
    return g;
  }
  const obj = {};
  Object.keys(D).forEach((name) => {
    obj[name] = (p = {}) => html`<svg class=${'art art-' + name + (p.shadow ? ' sil' : '') + (p.ghost ? ' ghost' : '') + (p.grey ? ' grey' : '') + (p.cls ? ' ' + p.cls : '')} viewBox="0 0 100 100" style=${styleFor(p)}>${gFor(name, p)}</svg>`;
  });
  // older or alternative names (not listed in ART.list)
  const OBJ_ALIAS = { hat: 'beanie', sunhat: 'sunHat', partyhat: 'partyHat', bowtie: 'bowTie', toybox: 'toyBox', fishbowl: 'fishBowl', can: 'tinCan', paint: 'paintPot', wardrobe: 'closet', boot: 'oldBoot', car: 'toyCar', truck: 'toyTruck', train: 'toyTrain', honeyPot: 'honey', watermelonSlice: 'watermelon', pizzaSlice: 'pizza', bowlFood: 'bowl', kitty: 'cat', puppy: 'dog' };
  Object.keys(OBJ_ALIAS).forEach((a) => { if (!obj[a] && obj[OBJ_ALIAS[a]]) Object.defineProperty(obj, a, { value: obj[OBJ_ALIAS[a]], enumerable: false }); });
  const cats = {};
  Object.keys(META).forEach((n) => (cats[META[n].cat] = cats[META[n].cat] || []).push(n));
  return {
    obj, g: (name, p) => gFor(OBJ_ALIAS[name] && !D[name] ? OBJ_ALIAS[name] : name, p), list: Object.keys(obj), cats, meta: META, PAL, INK, alias: OBJ_ALIAS,
    critter: typeof critter !== 'undefined' ? critter : () => null,
    critterG: typeof critterG !== 'undefined' ? critterG : () => null,
    kinds: typeof KINDS !== 'undefined' ? KINDS : [],
    moods: typeof MOODS !== 'undefined' ? MOODS : [],
    vehicles: typeof VEH !== 'undefined' ? VEH : {},
    scene: typeof scene !== 'undefined' ? scene : () => null,
    scenes: typeof SCENE_LIST !== 'undefined' ? SCENE_LIST : [],
    wiggle: typeof wiggle !== 'undefined' ? wiggle : () => null,
    wiggleG: typeof wiggleG !== 'undefined' ? wiggleG : () => null,
    kidFace: typeof kidFaceG !== 'undefined' ? kidFaceG : null,
    shelf: typeof shelf !== 'undefined' ? shelf : null,
    shapeBox: typeof shapeBox !== 'undefined' ? shapeBox : null,
    styleFor,
  };
})();
