/* src/games/fingerpaint.js: Finger Paint (educator.md 3, game 4; release1-plan.md, Engineer C).
   A toy: no levels, no wrong tries, no end; the child leaves with the back button.
   A big easel stands in the studio (the lemon room); its page is the canvas. Drag a finger to paint (several fingers paint at once).
   Five paint pots (red, yellow, blue, green, rainbow): a tap picks the colour, the chosen pot stands up tall.
   Each stroke plays a soft xylophone note, higher near the top of the page.
   The bin shakes on the first tap and clears the page only on a second tap within 2.5 s (one accidental tap never
   wipes a picture). Replaces the old `paint` game (src/app.js Paint), keeping its painting behaviour. */
(function () {
  const { html, useState, useRef, useEffect, art, artG, Mini, sfx, boop, useTimers, useIdleHint, HintHand, registerGame } = WW;

  const POTS = ['#ff4d5a', '#ffd23d', '#3a9dff', '#3fca74', 'rainbow'];
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  const ARM = 2500; // ms: the bin's second tap must come within this
  const note = (y, h, vol) => WW.xylo(PENTA[Math.max(0, Math.min(7, Math.floor((1 - y / h) * 8)))], vol); // through WW so tests can listen

  function FingerPaint() {
    const stage = useRef(null), cv = useRef(null), page = useRef(null), a = useRef(null), b = useRef(null), later = useTimers();
    const [col, setCol] = useState('rainbow');
    const colRef = useRef(col); colRef.current = col;
    const st = useRef({ touched: false, hands: 0, armed: 0 });
    const hint = useIdleHint(stage, () => (a.current && b.current ? [a.current, b.current] : null), () => !st.current.touched && st.current.hands < 2, 6000, () => { st.current.hands++; });
    useEffect(() => { hint.arm(); }, []);

    useEffect(() => { // the canvas: sized to the easel's page, keeps the picture when the page resizes (rotation)
      const c = cv.current, w = page.current, ctx = c.getContext('2d');
      let hue = 0, lastSnd = 0; const pts = new Map();
      const fit = () => {
        const r = w.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
        let tmp = null;
        if (c.width > 1 && c.height > 1) { tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; tmp.getContext('2d').drawImage(c, 0, 0); }
        c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (tmp) ctx.drawImage(tmp, 0, 0, r.width, r.height);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      };
      fit(); const ro = new ResizeObserver(fit); ro.observe(w);
      const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
      const paint = () => { if (colRef.current === 'rainbow') { hue = (hue + 4) % 360; return `hsl(${hue},90%,58%)`; } return colRef.current; };
      const down = (e) => {
        e.preventDefault(); st.current.touched = true;
        try { c.setPointerCapture(e.pointerId); } catch (er) {}
        const p = pos(e); pts.set(e.pointerId, p);
        ctx.fillStyle = paint(); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(12, Math.min(p.w, p.h) * 0.03), 0, Math.PI * 2); ctx.fill();
        note(p.y, p.h, 0.45); lastSnd = performance.now();
      };
      const move = (e) => {
        const last = pts.get(e.pointerId); if (!last) return;
        const p = pos(e);
        ctx.strokeStyle = paint(); ctx.lineWidth = Math.max(24, Math.min(p.w, p.h) * 0.06);
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); pts.set(e.pointerId, p);
        const now = performance.now(); if (now - lastSnd > 260) { lastSnd = now; note(p.y, p.h, 0.3); }
      };
      const up = (e) => pts.delete(e.pointerId);
      const evs = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['lostpointercapture', up]];
      evs.forEach(([n, f]) => c.addEventListener(n, f));
      return () => { ro.disconnect(); evs.forEach(([n, f]) => c.removeEventListener(n, f)); };
    }, []);

    const choose = (c, e) => { st.current.touched = true; setCol(c); boop(e.currentTarget, 'jump', 420); sfx.tap(); };
    const bin = (e) => { // two taps: the first only shakes the bin (educator.md 3 game 4, 4 "Never")
      st.current.touched = true;
      const el = e.currentTarget, now = performance.now();
      if (now - st.current.armed > ARM) { st.current.armed = now; boop(el, 'shake', 500); sfx.tap(); el.classList.add('armed'); later(() => el.classList.remove('armed'), ARM); return; }
      st.current.armed = 0; el.classList.remove('armed'); boop(el, 'squish', 360); sfx.whoosh();
      const c = cv.current;
      if (c.animate) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-in' }).onfinish = () => c.getContext('2d').clearRect(0, 0, c.width, c.height);
      else c.getContext('2d').clearRect(0, 0, c.width, c.height);
    };

    return html`<div class="stage fp" ref=${stage} onPointerDownCapture=${() => hint.arm()}>
      <div class="fp-easel">
        <svg class="fp-easel-art" viewBox="0 0 100 100" aria-hidden="true">${artG('easel')}</svg>
        <div class="fp-page" ref=${page}><canvas ref=${cv}></canvas><i class="fp-a" ref=${a}></i><i class="fp-b" ref=${b}></i></div>
      </div>
      <div class="fp-pots">${POTS.map((c) => html`<button class=${'fp-pot' + (col === c ? ' on' : '')} key=${c} aria-label=${c === 'rainbow' ? 'rainbow paint' : 'paint'}
        onPointerDown=${(e) => choose(c, e)}>${art('paintPot', { c })}</button>`)}</div>
      <button class="fp-bin" aria-label="Clear the page" onPointerDown=${bin}>${art('bin')}</button>
      ${hint.hint && html`<${HintHand} h=${hint.hint} key=${hint.hint.k}/>`}
    </div>`;
  }

  // island: the easel with a rainbow stroke on its page, a pot beside it
  const STROKES = [['#ff4d5a', 'M26 50Q34 26 44 40T62 34T76 26'], ['#ffd23d', 'M26 56Q36 36 46 48T64 42T76 34'], ['#3a9dff', 'M28 60Q38 44 48 54T66 50']];
  const miniEasel = () => html`<svg viewBox="0 0 100 100">${artG('easel')}${STROKES.map(([c, d]) => html`<path d=${d} stroke=${c} stroke-width="5" fill="none" stroke-linecap="round"/>`)}</svg>`;

  registerGame({
    id: 'fingerpaint', name: 'Finger Paint', order: 'Finger Paint', scene: 'studio', land: 'sand', replaces: ['paint'], hidden: false,
    // island: the easel with a rainbow stroke and a pot, on the studio's lemon rug
    mini: () => Mini([[-2, -30, 84, art('rug', { c: '#ffc94d', c2: '#fcefc4' })], [4, 0, 100, miniEasel()], [62, 0, 38, art('paintPot', { c: 'rainbow' })]]),
    comp: FingerPaint,
  });
})();
