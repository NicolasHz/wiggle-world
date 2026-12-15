/* src/games/snack.js: Snack Time (educator.md 12; release1-plan.md "Snack Time"). Replaces Let's Count and Feed My Friend.
   Skill: one for each spot, then "this many" for 1, 2 and 3. A hungry friend holds out a plate in the kitchen; the child
   drags food from the pile onto it. Every piece lands with the next note of do-re-mi, so the count is heard without words.
   Levels (0-based): 0 the plate shows 1 or 2 food-shaped spots and the pile holds exactly that many; 1 one to three spots;
   2 the pile holds two more than the plate takes; 3 no spots: a card with 1 to 3 dots stands by the friend, and the spots
   appear as a hint after 5 s without a piece landing. Never more than 3; no numerals.
   Levels 1 to 3: the plate is full when its spots are full: the round is done, and a spare piece dropped on it just slides
   back, with no sound. Level 4 (qa-r1 E15: "this many" was never the child's decision): the round does not end by itself.
   The child gives as many as the card shows and then stops; after 2 s without a touch the friend eats. One piece too many
   is a wrong try: it slides back with no sound, the friend looks at the card and the card pulses; the second time in a round
   the pieces left in the pile fade (they are not needed).
   Payoff: the friend eats the pieces one at a time to the same notes.
   Engine: DropGame (give layout); the plate is the one target and takes exactly n pieces. */
(function () {
  const { h, html, useState, useEffect, useRef, useTimers, DropGame, art, critter, Mini, sfx, uid, pick, pickNot, isDragging, registerGame } = WW;

  const MENU = { bunny: ['carrot', 'strawberry', 'apple'], puppy: ['bone', 'cookie'], bear: ['honey', 'pear', 'apple'], penguin: ['fish'] };
  const PLATES = { bunny: '#ff78c4', puppy: '#3a9dff', bear: '#3fca74', penguin: '#ff9a1f' };
  const NOTES = [523.25, 587.33, 659.25];        // do, re, mi
  const SPOT_X = [[50], [33, 67], [21, 50, 79]];  // where the pieces sit across the plate (% of its width)
  const LEVELS = 4, HINT_MS = 5000, STOP_MS = 2000;   // top level: this long without a touch, with the right number on the plate, ends the round
  const SPOT = '#b9aed0';                         // an empty spot: the food's outline as a pale flat shape on the dish

  function make(level, prev) {
    const n = pickNot(level <= 0 ? [1, 2] : [1, 2, 3], prev && prev.n);   // a new number every round
    const who = pickNot(Object.keys(MENU), prev && prev.who), food = pick(MENU[who]);
    const r = {
      id: uid(), n, who, food, spots: level < 3, card: level >= 3, stops: level >= 3, over: 0,
      items: Array.from({ length: n + (level >= 2 ? 2 : 0) }, () => ({ id: uid(), label: food })),
      targets: [{ key: 'plate', cap: n, accepts: () => true }],
      isDone: (placed) => level < 3 && Object.keys(placed).length >= n,   // top level: the scene ends the round when the child stops
      onWrong: () => { // one too many on the full plate: the card pulses, no oops; the second time in a round the pieces left in the pile fade (qa-r2 SN1)
        if (r.bus) r.bus();
        if (++r.over >= 2) document.querySelectorAll('.snk .dtray .ditem:not(.empty)').forEach((el) => el.setAttribute('data-faded', ''));
        return { quiet: true };
      },
      itemView: () => html`<div class=${'snk-item snk-' + food}>${art(food)}</div>`,
      onPlace: (it, t, placed) => sfx.note(NOTES[Math.min(Object.keys(placed).length, 3) - 1]),
    };
    return r;
  }

  const PULSE = [{ transform: 'rotate(7deg) scale(1)' }, { transform: 'rotate(7deg) scale(1.18)' }, { transform: 'rotate(7deg) scale(1)' }, { transform: 'rotate(7deg) scale(1.1)' }, { transform: 'rotate(7deg) scale(1)' }];
  function Kitchen({ round: r, placed, done, tref, finishRound }) {
    const got = Math.min(Object.keys(placed).length, r.n), later = useTimers(), card = useRef(null);
    const [eaten, setEaten] = useState(0), [hint, setHint] = useState(false), [look, setLook] = useState(0), [touch, setTouch] = useState(0);
    useEffect(() => { // one too many: the friend looks at the card, the card pulses
      r.bus = () => { const k = uid(); setLook(k); later(() => setLook((x) => (x === k ? 0 : x)), 1200); setTouch(k);
        if (card.current && card.current.animate) card.current.animate(PULSE, { duration: 800, easing: 'ease-in-out' }); };
      return () => { r.bus = null; };
    }, [r]);
    useEffect(() => { // top level: the right number on the plate and no touch for STOP_MS: the child has stopped, the friend eats
      if (!r.stops || done || got < r.n) return undefined;
      let t; const tick = () => { if (isDragging()) t = setTimeout(tick, 600); else finishRound(); };
      t = setTimeout(tick, STOP_MS);
      return () => clearTimeout(t);
    }, [got, done, touch]);
    useEffect(() => { // payoff: one piece at a time, to the same notes
      if (done) for (let i = 0; i < r.n; i++) later(() => { setEaten(i + 1); sfx.note(NOTES[i]); }, 750 + i * 400);
    }, [done]);
    useEffect(() => { // top level: the spots appear after 5 s without a piece landing
      if (r.spots || done) return undefined;
      const t = setTimeout(() => setHint(true), HINT_MS);
      return () => clearTimeout(t);
    }, [got, done]);
    const mood = !done ? 'waiting' : eaten < r.n ? 'eating' : 'open';
    return html`<div class="snk-scene">
      <div class=${'snk-who' + (done && eaten >= r.n ? ' happy' : '')}>
        <div class="snk-critter">${critter(r.who, { mood, look: look ? 1 : 0 })}</div>
        ${r.card && html`<div class="snk-card" ref=${card} data-dots=${r.n}>${art('domino', { n: r.n })}</div>`}
        <div class="snk-plate" ref=${tref('plate')} data-n=${r.n} data-got=${got - eaten}>
          <div class="snk-dish">${art('plate', { view: 'side', c: PLATES[r.who] })}</div>
          ${SPOT_X[r.n - 1].map((x, i) => html`<div class=${'snk-spot snk-' + r.food} key=${i} style=${`left:${x}%`}>
            ${i < got ? (i >= eaten ? html`<div class="snk-food">${art(r.food)}</div>` : null)
              : r.spots || hint ? html`<div class="snk-ghost">${art(r.food, { shadow: SPOT })}</div>` : null}</div>`)}
        </div>
      </div>
    </div>`;
  }

  /* island: Bunny holding a plate with two carrots */
  const at = (v, x, y, w, hh) => (v && v.props ? h(v.type, { ...v.props, x, y, width: w, height: hh }) : null);
  const mini = () => Mini([[8, 0, 100, html`<svg viewBox="-20 -34 330 310">
    ${at(critter('bunny', { mood: 'waiting' }), -20, -34, 200, 304)}${at(art('plate', { view: 'side', c: PLATES.bunny }), 110, 110, 200, 200)}
    <g transform="rotate(-38 175 195)">${at(art('carrot'), 135, 155, 80, 80)}</g><g transform="rotate(-38 245 195)">${at(art('carrot'), 205, 155, 80, 80)}</g></svg>`]]);

  registerGame({
    id: 'snack', name: 'Snack Time', order: 'Snack Time', scene: 'kitchen', land: 'candy', replaces: ['count', 'feedn'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Kitchen} levels=${LEVELS} layout="give" cls="snk"/>`,
  });
})();
