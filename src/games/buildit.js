/* src/games/buildit.js: Build It (educator.md 3, game 21; release1-plan.md, Engineer C).
   Skill: a whole is made of parts that each have a place. Bear the mechanic (in his cap) has a vehicle in pieces in
   the garage, and a friend is waiting for a ride. Drag parts from the tray onto the dotted outline of the vehicle.
   Levels (each adds one idea; the body, hull or wall stays on until L6): L1 the car with 2 parts missing; L2 the car with 3 missing;
   L3 a truck: 2 wheels, cab and load box; L4 a new build each round (train engine, boat, house or car) with only the body, hull or
   wall already on (the car then has 9 parts to add, the others 4); L5 as L4 plus one part from another build in the tray: it goes
   back in Bear's toolbox; L6 the same with every part left off, the body too (the car has 10), and the odd part still there.
   The car levels (L1, L2) rotate which parts are missing from round to round (wheels; then cabin and front light; then a
   wheel and the back light; ...). The same set never comes twice in a row, also not across runs. The car's parts are
   body, cabin, 2 wheels, front light, back light, door, 2 bumpers and exhaust pipe.
   Right: the part clicks in (ratchet). While a part is held, its outline on the vehicle pulses.
   Payoff: the finished vehicle makes its own sound, the friend climbs in and it drives off (the friend goes into the
   house). Layout `assemble`: Bear, the vehicle and the friend stand in the garage; the parts lie in the bottom band. */
(function () {
  const { html, useState, useRef, useEffect, useLayoutEffect, DropGame, art, critter, vehicle, Mini, uid, shuffle, pick, pickNot, playSfx, sfx, vehicleSnd, registerGame } = WW;

  // `rot`: the car levels pick one set of missing parts per round from `CAR_SETS` (the rest of the car is there). `given` is a
  // list of parts that are already on, 'anchor' (the build's body, hull or wall: `ANCHOR`), or [] (the whole build is to do).
  const CAR_SETS = [
    [['wheel1', 'wheel2'], ['cab', 'light'], ['wheel2', 'light'], ['door', 'lightB'], ['bumper1', 'bumper2'], ['cab', 'lightB'], ['wheel1', 'door'], ['exhaust', 'light'], ['bumper2', 'wheel1'], ['lightB', 'light']],
    [['wheel1', 'wheel2', 'cab'], ['door', 'light', 'lightB'], ['bumper1', 'bumper2', 'exhaust'], ['cab', 'wheel2', 'door'], ['light', 'lightB', 'bumper1'], ['wheel1', 'exhaust', 'cab'], ['door', 'bumper2', 'light'], ['wheel1', 'wheel2', 'lightB']],
  ];
  const PLAN = [
    { builds: ['car'], rot: 0 },                                              // L1: 2 parts missing, a different set each round
    { builds: ['car'], rot: 1 },                                              // L2: 3 parts missing, a different set each round
    { builds: ['truck'], given: ['body'] },                                   // L3: 2 wheels, cab, load box
    { builds: ['train', 'boat', 'house', 'car'], given: 'anchor' },           // L4: a new build each round; only the body is on (car: 9 parts to add, others 4)
    { builds: ['train', 'boat', 'house', 'car'], given: 'anchor', odd: true }, // L5: the same, plus one part of another build for the toolbox
    { builds: ['car', 'truck', 'train', 'boat', 'house'], given: [], odd: true }, // L6: every part including the body (car 10, others 5), plus the odd part
  ];
  const ANCHOR = { car: 'body', truck: 'body', train: 'body', boat: 'body', house: 'wall' };
  const PAIR = { wheel1: 'wheel', wheel2: 'wheel', bumper1: 'bumper', bumper2: 'bumper', ring1: 'ring', ring2: 'ring' };  // identical parts fit either spot
  const lastSet = {};   // level -> key of the missing set of the last car round (kept across runs: never the same set twice in a row)
  const setKey = (set) => set.map((p) => PAIR[p] || p).sort().join('+');
  function missing(level, rot) {
    const all = CAR_SETS[rot], ok = all.filter((x) => setKey(x) !== lastSet[level]), set = pick(ok.length ? ok : all);
    lastSet[level] = setKey(set); return set;
  }
  // the odd part never looks like a part of the build (no cab for a train, no load box for a boat or a house)
  const ODD = { car: [['boat', 'sail'], ['house', 'roof'], ['train', 'chimney']], truck: [['boat', 'sail'], ['house', 'door'], ['train', 'chimney']],
    train: [['boat', 'sail'], ['house', 'window'], ['house', 'door']], boat: [['car', 'wheel1'], ['house', 'door'], ['house', 'window']], house: [['car', 'wheel1'], ['boat', 'sail'], ['boat', 'ring1']] };
  const COLS = ['#ff4d5a', '#3a9dff', '#3fca74', '#ff9a1f', '#9d6bff', '#ff78c4', '#2ec4c4', '#ffd23d'];
  const FRIENDS = ['bunny', 'kitty', 'puppy', 'penguin', 'mouse', 'duck'];
  const SOUND = { car: () => vehicleSnd.car(), truck: () => vehicleSnd.bus(), train: () => vehicleSnd.train(), boat: () => vehicleSnd.boat(), house: () => sfx.sparkle() };
  const bus = {};

  function make(level, prev) {
    const P = PLAN[level], name = P.builds.length > 1 ? pickNot(P.builds, prev && prev.name) : P.builds[0], V = vehicle(name);
    const parts = V ? V.parts.map((p) => p.id) : [];
    const c = pickNot(COLS, prev && prev.c), c2 = pickNot(COLS.filter((x) => x !== c), prev && prev.c2);
    const set = P.rot != null ? missing(level, P.rot) : null;
    const given = set ? parts.filter((p) => !set.includes(p)) : P.given === 'anchor' ? [ANCHOR[name]] : P.given;
    const todo = parts.filter((p) => !given.includes(p));
    const items = todo.map((p) => ({ id: uid(), b: name, p, kind: PAIR[p] || p }));
    if (P.odd) { const [b, p] = pick(ODD[name]); items.push({ id: uid(), b, p, kind: 'odd', odd: true }); }
    items.forEach((it, i) => { it.label = 'part ' + (i + 1); it.style = boxStyle(it); });
    const targets = todo.map((p) => ({ key: p, cap: 1, accepts: (it) => !it.odd && it.kind === (PAIR[p] || p) }));
    if (P.odd) targets.push({ key: 'toolbox', cap: 1, accepts: (it) => !!it.odd });
    return {
      id: uid(), level, name, c, c2, given, todo, set: set && setKey(set), odd: !!P.odd, friend: pickNot(FRIENDS, prev && prev.friend),
      items: shuffle(items), targets,
      itemView: (it) => { const W = vehicle(it.b); return W ? W.part(it.p, { c, c2 }) : art('toolbox'); },
      onPlace: () => { playSfx('snap', 1.6, 0.55, 0.09); playSfx('snap', 1.85, 0.5, 0.18); }, // the ratchet: click-click-click
      onDone: () => bus.go && bus.go(),
    };
  }
  // tray box: the part keeps its own shape (a long body lies flat, a wheel is round); never under 96 px
  function boxStyle(it) {
    const W = vehicle(it.b), part = W && W.parts.find((p) => p.id === it.p), a = part ? part.box[2] / part.box[3] : 1, r = Math.sqrt(a);
    return `width:clamp(96px,min(${(22 * r).toFixed(1)}vmin,34vmin,calc((100vw - 110px) / 3 - 8vmin)),300px);height:clamp(96px,min(${(22 / r).toFixed(1)}vmin,26vmin),240px)`;
  }

  const DRIVE = [{ transform: 'none' }, { transform: 'translateX(-2%) rotate(-1deg)', offset: 0.15 }, { transform: 'translateX(130vw)' }];
  function Garage({ round: r, placed, done, tref }) {
    const V = vehicle(r.name), build = useRef(null), friend = useRef(null), [held, setHeld] = useState(null), [go, setGo] = useState(false);
    bus.go = () => setGo(true);
    useEffect(() => { // while a part is held, its outline pulses (educator.md: "outline for the held part pulses while dragging")
      const down = (e) => { const d = e.target.closest && e.target.closest('.bi .dtray .ditem'); const it = d && r.items.find((i) => i.label === d.getAttribute('aria-label')); setHeld(it || null); };
      const up = () => setHeld(null);
      document.addEventListener('pointerdown', down, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
      return () => { bus.go = null; document.removeEventListener('pointerdown', down, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); };
    }, []);
    useLayoutEffect(() => { // payoff: its own sound, the friend climbs in, it drives off (or the friend goes into the house)
      if (!go || !build.current || !friend.current || !V) return;
      SOUND[r.name]();
      const f = friend.current.getBoundingClientRect(), b = build.current.getBoundingClientRect(), [vx, vy, vw, vh] = V.viewBox.split(' ').map(Number);
      const door = V.parts.find((p) => p.id === (r.name === 'house' ? 'door' : 'cab')) || V.parts[0], [x, y, w, hh] = door.box;
      const tx = b.left + ((x + w / 2 - vx) / vw) * b.width - (f.left + f.width / 2), ty = b.top + ((y + hh * 0.8 - vy) / vh) * b.height - f.bottom;
      friend.current.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-12%)', opacity: 1, offset: 0.2 }, { transform: `translate(${tx}px,${ty}px) scale(.45)`, opacity: 1, offset: 0.75 }, { transform: `translate(${tx}px,${ty}px) scale(.3)`, opacity: 0 }],
        { duration: 1000, easing: 'ease-in-out', fill: 'forwards' });
      if (r.name !== 'house') build.current.animate(DRIVE, { duration: 1100, delay: 1000, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' });
    }, [go]);
    if (!V) return html`<div class="bi-room"></div>`;
    const [vx, vy, vw, vh] = V.viewBox.split(' ').map(Number);
    const on = r.given.concat(r.todo.filter((p) => r.items.some((i) => placed[i.id] === p)));
    const pct = ([x, y, w, hh]) => `left:${((x - vx) / vw) * 100}%;top:${((y - vy) / vh) * 100}%;width:${(w / vw) * 100}%;height:${(hh / vh) * 100}%`;
    // a drop slot: the part's box, grown round its centre to at least 27vmin (wheels and lights are smaller than a finger target)
    const hit = ([x, y, w, hh]) => { const cx = ((x + w / 2 - vx) / vw) * 100, cy = ((y + hh / 2 - vy) / vh) * 100, sw = `max(${(w / vw) * 100}%,27vmin)`, sh = `max(${(hh / vh) * 100}%,27vmin)`;
      return `left:calc(${cx}% - ${sw} / 2);top:calc(${cy}% - ${sh} / 2);width:${sw};height:${sh}`; };
    const pulsing = (p) => held && !held.odd && held.kind === (PAIR[p] || p) && !on.includes(p);
    const oddIt = r.items.find((i) => i.odd), oddIn = oddIt && placed[oddIt.id] === 'toolbox', OV = oddIt && vehicle(oddIt.b);
    return html`<div class=${'bi-room' + (r.name === 'house' ? ' house' : '') + (r.odd ? ' odd' : '')}>
      <div class="bi-mech">${critter('bear', { worn: [{ n: 'cap', c: '#3a9dff' }], mood: done ? 'open' : 'happy', ground: true })}
        <div class=${'bi-toolbox' + (r.odd ? ' target' : '') + (held && held.odd ? ' pulse' : '')} ref=${r.odd ? tref('toolbox') : null}>${art('toolbox', { c: '#ff4d5a' })}${oddIn && OV && html`<div class="bi-in">${OV.part(oddIt.p, { c: r.c, c2: r.c2 })}</div>`}</div></div>
      <div class="bi-build" ref=${build} style=${`aspect-ratio:${vw}/${vh};--ar:${(vw / vh).toFixed(3)}`}>
        ${V.build(on, { c: r.c, c2: r.c2 })}
        ${r.todo.filter((p) => !on.includes(p)).map((p) => { const part = V.parts.find((q) => q.id === p); return html`<svg key=${'e' + p} class="bi-empty" viewBox=${part.box.join(' ')} style=${pct(part.box)} aria-hidden="true">${part.ghost({ c: r.c, c2: r.c2 })}</svg>`; })}
        ${r.todo.filter(pulsing).map((p) => { const part = V.parts.find((q) => q.id === p); return html`<svg key=${'g' + p} class="bi-ghost" viewBox=${part.box.join(' ')} style=${pct(part.box)} aria-hidden="true">${part.ghost({ c: r.c, c2: r.c2 })}</svg>`; })}
        ${r.todo.map((p) => { const part = V.parts.find((q) => q.id === p); return html`<div key=${'t' + p} class="bi-slot" ref=${tref(p)} style=${hit(part.box)}></div>`; })}
      </div>
      <div class="bi-friend" ref=${friend}>${critter(r.friend, { mood: done ? 'open' : 'waiting', ground: true })}</div>
    </div>`;
  }

  const car = () => vehicle('car');
  registerGame({
    id: 'buildit', name: 'Build It', order: 'Build It', scene: 'garage', land: 'sand', replaces: ['house', 'vehicles'], hidden: false,
    mini: () => (car() ? Mini([[0, 0, 62, car().build(car().parts.map((p) => p.id).filter((id) => id !== 'wheel2'), { c: '#ff4d5a' })], [70, 0, 30, car().part('wheel2')]]) : null),
    comp: () => html`<${DropGame} make=${make} Scene=${Garage} levels=${6} layout="assemble" cls="bi"/>`,
  });
})();
