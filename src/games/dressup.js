/* src/games/dressup.js: Dress Up (educator.md 26; release1-plan.md "Dress Up"). Replaces the old Dress Up.
   Skill: clothes go on the right part of the body; dressing for the weather. A friend is going out. The child drags a
   piece of clothing from the wardrobe tray onto the friend. Level 1 and the free wardrobe: the whole friend is the target and
   the thing snaps to its body part. Levels 2 to 4 (qa-r1 E26: the part was shown but never the child's choice): the friend
   is three generous targets, head, body and feet, and a thing dropped on the wrong part slides back while the right part lights up.
   Levels (0-based): 0 a hat, a shirt and shoes, with faint outlines on the body; 1 five things, no outlines;
   2 the door stands open and shows the weather (sun or snow): three right things and one for the other weather;
   3 two for the other weather; 4 a free wardrobe of eight with no wrong choice: a new hat swaps with the old one, and the
   round is done when head, eyes, neck, body and feet are all dressed.
   Wrong-weather thing: the friend tries it on for a second (too hot: it puffs; too cold: it shivers) and hands it back.
   A tap on a worn thing takes it off again.
   Payoff: the dressed friend hops, the door opens and it walks out into the weather.
   Engine: DropGame (give layout); one target, the friend. The weather also shows in the room's window (drawn over the
   backdrop's window), but the open door beside the friend is the cue that is on screen at every size. */
(function () {
  const { h, html, useState, useEffect, useLayoutEffect, useMemo, useRef, DropGame, art, artG, critter, artScene, Mini, playSfx, sfx, uid, shuffle, sample, pick, pickNot, registerGame } = WW;

  const SLOT = { cap: 'head', partyHat: 'head', crown: 'head', sunHat: 'head', beanie: 'head', glasses: 'eyes', scarf: 'neck', bowTie: 'neck',
    tshirt: 'body', shirt: 'body', dress: 'body', coat: 'body', pants: 'legs', shoes: 'feet', sandals: 'feet', boots: 'feet', socks: 'feet' };
  const WEAR = { sun: ['sunHat', 'tshirt', 'sandals'], snow: ['beanie', 'coat', 'boots'] };
  const OUTSIDE = { sun: 'meadow', snow: 'snowy' };
  const COLS = ['#ff4d5a', '#ff9a1f', '#ffd23d', '#3fca74', '#2ec4c4', '#3a9dff', '#9d6bff', '#ff78c4'];
  const FRIENDS = ['kitty', 'bunny', 'bear', 'puppy', 'penguin'];
  // where a tap takes a worn thing off: [left, top, width, height] in % of the friend's box
  const ZONE = { head: [16, 0, 68, 27], eyes: [24, 29, 52, 13], neck: [28, 47, 44, 10], body: [20, 57, 60, 20], legs: [26, 76, 48, 11], feet: [18, 87, 64, 13] };
  const ARCH = 'M18 92V42Q18 8 50 8Q82 8 82 42V92Z'; // the door's opening (art door, 100 box), cut at the sill
  const FLAKES = [[30, 26, 3.6], [52, 18, 3], [68, 34, 3.8], [40, 48, 3], [60, 58, 3.6], [28, 66, 3.2], [72, 76, 3], [48, 80, 3.4]]; // big snowflakes in the door view: the sky alone was too pale a cue
  const LEVELS = 5, FREE = 4, NEED = ['head', 'eyes', 'neck', 'body', 'feet'];
  const BAND = { head: 'head', eyes: 'head', neck: 'body', body: 'body', legs: 'feet', feet: 'feet' };   // which third of the friend a thing goes on
  const BANDS = [['head', -2, 46], ['body', 44, 32], ['feet', 76, 28]];                                  // [key, top %, height %] of the friend's box
  const bus = {};                                    // round hooks -> the mounted scene (one game on screen at a time)
  let lastWho = null;

  function make(level, prev) {
    const who = prev ? prev.who : (lastWho = pickNot(FRIENDS, lastWho));           // one friend for the whole run
    const weather = level === 2 || level === 3 ? pickNot(['sun', 'snow'], prev && prev.weather) : null;
    let good, bad = [];
    if (level <= 0) good = [pick(['cap', 'partyHat']), pick(['shirt', 'tshirt']), 'shoes'];
    else if (level === 1) good = [pick(['cap', 'partyHat', 'crown']), pick(['shirt', 'tshirt', 'dress']), pick(['shoes', 'socks']), 'pants', pick(['bowTie', 'scarf'])];
    else if (level === FREE) good = [...sample(['cap', 'partyHat', 'crown', 'sunHat', 'beanie'], 2), ...sample(['tshirt', 'shirt', 'dress', 'coat'], 2), ...sample(['shoes', 'sandals', 'boots', 'socks'], 2), 'glasses', pick(['scarf', 'bowTie'])];
    else { good = WEAR[weather]; bad = sample(WEAR[weather === 'sun' ? 'snow' : 'sun'], level - 1); }
    const cols = shuffle(COLS);
    const items = [...good.map((n) => ({ n, ok: true })), ...bad.map((n) => ({ n, ok: false }))]
      .map((x, i) => ({ id: uid(), ...x, slot: SLOT[x.n], c: cols[i % cols.length], label: x.n }));
    let tray = shuffle(items);
    if (!tray[0].ok) tray = [...tray.slice(1), tray[0]];                           // the demo never starts with a wrong-weather thing
    const r = {
      id: uid(), level, who, weather, ghosts: level <= 0, order: {}, n: 0, items: tray,
      bands: level >= 1 && level < FREE,
      targets: level >= 1 && level < FREE ? BANDS.map(([k]) => ({ key: k, accepts: (it) => it.ok && BAND[it.slot] === k })) : [{ key: 'who', accepts: (it) => it.ok }],
      itemView: (it) => art(it.n, { c: it.c }),
      isDone: (placed) => (level === FREE ? NEED.every((s) => items.some((it) => placed[it.id] && it.slot === s)) : items.every((it) => !it.ok || placed[it.id])),
      onPlace: (it, t, placed) => {
        r.order[it.id] = ++r.n; sfx.sparkle();
        if (bus.twirl) bus.twirl();
        tray.filter((x) => x.id !== it.id && x.slot === it.slot && placed[x.id]).forEach((x) => { // free wardrobe: the old one comes off
          tray.push(tray.splice(tray.indexOf(x), 1)[0]);   // ... and goes to the back of the wardrobe, behind the things not seen yet
          if (r.unplace) r.unplace(x);
        });
      },
      // the try-on lasts 1 s; holdMs makes the ladder (the right thing wiggles, the hand on the 2nd try) start after it
      onWrong: (it, t, n, el) => {
        if (it.ok) { if (bus.hint) bus.hint(BAND[it.slot]); return undefined; }   // a right thing on the wrong part: back it goes, the right part lights up
        const p = bus.wearAt && bus.wearAt(it.slot); return p ? { to: p, then: () => tryOn(it, el), holdMs: 1000 } : undefined;
      },
      onDone: () => bus.out && bus.out(),
    };
    return r;
  }

  // the wrong try: the friend wears the thing for 1 s and reacts, then the thing reappears there and springs back to the tray
  function tryOn(it, el) {
    if (el) { el.style.visibility = 'hidden'; el._gliding = true; }
    if (bus.tryOn) bus.tryOn(it);
    playSfx('wiggle', 1.55, 0.5); playSfx('wiggle', 1.75, 0.45, 0.2);
    setTimeout(() => {
      if (bus.tryOn) bus.tryOn(null);
      if (!el || !el.isConnected) return;
      el.style.visibility = ''; el._rest = null;
      el.style.transition = 'transform 450ms cubic-bezier(.3,1.6,.5,1)'; el.style.transform = '';
      setTimeout(() => { el._gliding = false; el.style.zIndex = ''; }, 460);
    }, 1000);
  }

  const TWIRL = [{ transform: 'none' }, { transform: 'translateY(-4%) scaleX(.15)' }, { transform: 'translateY(-6%) scaleX(-1)' }, { transform: 'translateY(-4%) scaleX(.15)' }, { transform: 'none' }];

  // the door; open, it shows the weather outside (an art-set scene clipped to the arch)
  function Door({ open, view }) {
    const cid = useMemo(() => 'druarch' + uid(), []);
    const out = useMemo(() => { const s = artScene(view); return s && s.props ? s.props.children : null; }, [view]);
    if (!open) return html`<svg class="dru-doorsvg" viewBox="0 0 100 100">${artG('door', { c: '#f3d9b8', c2: '#ffd23d' })}</svg>`;
    return html`<svg class="dru-doorsvg" viewBox="0 0 100 100">
      <defs><clipPath id=${cid}><path d=${ARCH}/></clipPath></defs>
      ${artG('door', { c: '#f3d9b8', c2: '#ffd23d', open: true })}
      <g clip-path=${`url(#${cid})`}>${h('svg', { x: 18, y: 8, width: 64, height: 84, viewBox: '420 240 760 760', preserveAspectRatio: 'xMidYMax slice' }, out)}
        ${view === 'snowy' && FLAKES.map(([x, y, r]) => html`<circle cx=${x} cy=${y} r=${r} fill="#fff" stroke="#aebbe0" stroke-width="1.2"/>`)}</g>
      <path d=${ARCH} fill="none" stroke="#2b2140" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
  }

  function Room({ round: r, placed, done, tref, unplace }) {
    const [trying, setTrying] = useState(null), [out, setOut] = useState(false), [hint, setHint] = useState(null);
    const who = useRef(null), door = useRef(null);
    r.unplace = unplace;
    bus.tryOn = (it) => setTrying(it);
    bus.hint = (k) => { const id = uid(); setHint({ k, id }); setTimeout(() => setHint((h) => (h && h.id === id ? null : h)), 1100); };
    bus.out = () => setOut(true);
    bus.wearAt = (slot) => { const el = who.current, z = ZONE[slot]; if (!el || !z) return null; const b = el.getBoundingClientRect(); return { x: b.left + (b.width * (z[0] + z[2] / 2)) / 100, y: b.top + (b.height * (z[1] + z[3] / 2)) / 100 }; };
    bus.twirl = () => { const el = who.current && who.current.firstElementChild; if (el && el.animate) el.animate(TWIRL, { duration: 520, easing: 'ease-in-out' }); };
    useEffect(() => () => { ['tryOn', 'out', 'wearAt', 'twirl', 'hint'].forEach((k) => { bus[k] = null; }); }, []);
    useLayoutEffect(() => { // payoff: the friend walks out of the door (within the 2.5 s round pause); with no door on screen, off to the side
      const el = who.current; if (!out || !el || !el.animate) return;
      const b = el.getBoundingClientRect(), d = door.current && door.current.getBoundingClientRect();
      const seen = d && d.width > 0, tx = seen ? d.left + d.width / 2 - (b.left + b.width / 2) : -innerWidth * 0.7, ty = seen ? d.top + d.height * 0.9 - b.bottom : 0, k = seen ? 0.42 : 1;
      el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-6%)', opacity: 1, offset: 0.1 }, { transform: 'none', opacity: 1, offset: 0.2 },
        { transform: 'translateY(-6%)', opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1, offset: 0.4 },
        { transform: `translate(${tx * 0.85}px,${ty * 0.85}px) scale(${(1 + k) / 2})`, opacity: 1, offset: 0.85 }, { transform: `translate(${tx}px,${ty}px) scale(${k})`, opacity: 0 }],
      { duration: 1900, delay: 200, easing: 'ease-in-out', fill: 'forwards' });
    }, [out]);
    // what the friend wears: the newest placed thing per body part, faint outlines for the rest (level 1), the thing being tried on
    const on = {};
    r.items.filter((it) => it.ok && placed[it.id]).sort((a, b) => (r.order[a.id] || 0) - (r.order[b.id] || 0)).forEach((it) => { on[it.slot] = it; });
    const worn = Object.values(on).map((it) => ({ n: it.n, c: it.c }));
    if (r.ghosts) r.items.forEach((it) => { if (!on[it.slot]) worn.push({ n: it.n, c: it.c, ghost: true }); });
    if (trying) { const i = worn.findIndex((w) => SLOT[w.n] === trying.slot); if (i >= 0) worn.splice(i, 1); worn.push({ n: trying.n, c: trying.c }); }
    const react = trying ? (r.weather === 'sun' ? ' hot' : ' cold') : '';
    const view = OUTSIDE[r.weather || 'sun'], shown = !!r.weather || out;
    return html`<div class="dru-scene">
      ${r.weather && html`<svg class="dru-wall" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g transform="translate(882 78) scale(3.66)">${artG('window', { weather: r.weather })}</g></svg>`}
      <div class=${'dru-door' + (shown ? ' open' : '')} ref=${door} data-view=${shown ? view : ''} aria-hidden="true"><${Door} open=${shown} view=${view}/></div>
      <div class=${'dru-who' + react} ref=${(el) => { who.current = el; if (!r.bands) tref('who')(el); }} data-who=${r.who} data-worn=${Object.keys(on).length}>
        <div class="dru-body">${critter(r.who, { mood: done ? 'open' : trying ? 'waiting' : 'happy', worn, ground: true })}</div>
        ${r.bands && BANDS.map(([k, top, hh]) => html`<div class=${'dru-band' + (hint && hint.k === k ? ' hint' : '')} key=${k} ref=${tref(k)} style=${`top:${top}%;height:${hh}%`}></div>`)}
        ${!done && Object.values(on).map((it) => { const z = ZONE[it.slot];
          return html`<div class="dru-zone" key=${it.id} data-slot=${it.slot} style=${`left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%`}
            onPointerDown=${(e) => { e.stopPropagation(); sfx.tap(); unplace(it); }}></div>`; })}
      </div>
    </div>`;
  }

  /* island: Kitty in a sun hat beside the sunny window */
  const mini = () => Mini([[50, 44, 56, art('window', { weather: 'sun' })], [-2, -30, 84, art('rug', { c: '#7fd1a8', c2: '#d9f0e3' })],
    [6, 0, 100, critter('kitty', { mood: 'happy', worn: [{ n: 'sunHat' }, { n: 'tshirt', c: '#3a9dff' }] })]]);

  registerGame({
    id: 'dressup', name: 'Dress Up', order: 'Dress Up', scene: 'nursery', land: 'mint', replaces: ['dress'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Room} levels=${LEVELS} layout="give" cls="dru"/>`,
  });
})();
