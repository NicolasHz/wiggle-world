/* src/games/_example.js: the smallest complete game, and the file to copy when starting a new one.
   Two things go into their two holes (three once two are mastered). It uses only window.WW:
   DropGame (the drag engine: tray, sticky drops, hints, wrong-try ladder, celebration, end of run),
   art() and critter() (the artist's drawings; a soft grey box if a name is missing) and the mastery API
   (make() gets the saved level; DropGame plays 3 rounds at it, saves the result, moves up after a clean run).
   Hidden from the map: open index.html#play=_example. A real game picks its own id and drops `hidden`. */
(function () {
  const { html, DropGame, art, critter, Mini, Shape, uid, shuffle, sample, registerGame } = WW;
  const THING = { circle: 'ball', square: 'gift', triangle: 'partyHat' }; // one real thing per shape (art-manifest.md)

  function make(level) { // level 0: two shapes, two holes; level 1: three
    const kinds = sample(Object.keys(THING), level === 0 ? 2 : 3);
    return {
      id: uid(),
      items: shuffle(kinds.map((k) => ({ id: uid(), k, label: THING[k] }))),
      targets: kinds.map((k) => ({ key: k, cap: 1, accepts: (it) => it.k === k })),
      itemView: (it) => art(THING[it.k]),
    };
  }
  function Holes({ round, placed, tref }) { // the targets live in the scene: one hole per shape
    return html`<div class="ex-holes">${round.targets.map((t) => html`<div class="ex-hole" ref=${tref(t.key)}>
      <${Shape} type=${t.key} hole/>
      ${round.items.filter((it) => placed[it.id] === t.key).map((it) => html`<div class="ex-in">${art(THING[it.k])}</div>`)}
    </div>`)}</div>`;
  }
  const Host = ({ done }) => critter('bear', { mood: done ? 'open' : 'waiting', ground: true }); // the friend the holes belong to

  registerGame({
    id: '_example', name: 'Example: things into holes', order: 'Shape Box', scene: 'playroom', land: 'sand', hidden: true,
    mini: () => Mini([[0, 0, 60, art('ball')], [40, 0, 84, art('partyHat')]]),
    comp: () => html`<${DropGame} make=${make} Scene=${Holes} Host=${Host} levels=${2}/>`,
  });
})();
