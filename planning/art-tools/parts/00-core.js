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
