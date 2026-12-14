/* src/games/shadowmatch.js: Shadow Match (educator.md 15; release1-plan.md "Shadow Match"). Replaces the old Shadow Match.
   Skill: know a thing by its outline. Evening in the playroom: the toys have lost their shadows on the wall. The toys lie on
   the floor; each one goes onto its own shadow.
   Levels (0-based): 0 two toys with very different outlines (the first round is always the ball and the giraffe); 1 three toys;
   2 four toys; 3 three toys with look-alike outlines (car, bus, truck); 4 three toys, one shadow turned about 30 degrees.
   Right: the toy snaps on and the shadow lights up in the toy's colours. Payoff: the lamp comes on. The lamp is the one in
   the playroom backdrop (scenery, so it has no outline): the room is a little dusky while the child plays, and when the last
   toy is on its shadow the dusk lifts and warm light spreads from the lamp.
   Engine: DropGame (rows layout); every shadow is a target. */
(function () {
  const { html, DropGame, art, Mini, sfx, uid, shuffle, sample, pick, registerGame } = WW;

  const POOL = ['ball', 'giraffe', 'teddy', 'rocket', 'duckToy', 'boat', 'kite', 'drum', 'toyTrain']; // nine clearly different outlines
  const ALIKE = ['toyCar', 'bus', 'toyTruck'];                                                        // side-on, two wheels
  const BALLS = ['#ff4d5a', '#3a9dff', '#3fca74', '#ff9a1f'];
  const SHADE = '#5a4d7a';
  const LEVELS = 5;

  function make(level, prev) {
    const was = prev ? prev.names : [];
    let names;
    if (level === 3) names = shuffle(ALIKE);
    else if (level <= 0 && !prev) names = shuffle(['ball', 'giraffe']);
    else names = sample(POOL.filter((n) => !was.includes(n)), level <= 0 ? 2 : level === 2 ? 4 : 3); // new toys every round
    if (names.join() === was.join()) names = [...names.slice(1), names[0]];
    const turned = level === 4 ? pick(names.filter((n) => n !== 'ball')) : null, turn = pick([-30, 30]);
    const ballC = pick(BALLS), props = (n) => (n === 'ball' ? { c: ballC } : {});
    return {
      id: uid(), names, props, rot: (n) => (n === turned ? turn : 0),
      items: shuffle(names.map((n) => ({ id: uid(), name: n, label: n }))),
      targets: names.map((n) => ({ key: n, cap: 1, accepts: (it) => it.name === n })),
      itemView: (it) => art(it.name, props(it.name)),
      onDone: () => sfx.sparkle(),               // the lamp clicks on
    };
  }

  function Wall({ round: r, placed, done, tref }) {
    const lit = (n) => r.items.some((it) => it.name === n && placed[it.id]);
    return html`<div class="shm-zone">
      <div class=${'shm-dusk' + (done ? ' on' : '')} aria-hidden="true"></div><div class=${'shm-light' + (done ? ' on' : '')} aria-hidden="true"></div>
      <div class=${'shm-wall n' + r.names.length}>
        ${r.names.map((n) => html`<div class=${'shm-spot' + (lit(n) ? ' lit' : '')} key=${n} ref=${tref(n)} data-rot=${r.rot(n)}>
          <div class="shm-shadow" style=${r.rot(n) ? `transform:rotate(${r.rot(n)}deg)` : ''}>${art(n, { shadow: SHADE })}</div>
          ${lit(n) && html`<i class="shm-ring"></i><div class="shm-toy">${art(n, r.props(n))}</div>`}
        </div>`)}
      </div>
    </div>`;
  }

  /* island: a giraffe and its shadow on the wall behind it */
  const mini = () => Mini([[34, 16, 84, art('giraffe', { shadow: SHADE })], [0, 0, 80, art('giraffe')]]);

  registerGame({
    id: 'shadowmatch', name: 'Shadow Match', order: 'Shadow Match', scene: 'playroom', land: 'candy', replaces: ['shadow'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Wall} levels=${LEVELS} layout="rows" cls="shm"/>`,
  });
})();
