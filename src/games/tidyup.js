/* src/games/tidyup.js: Tidy Up, with Pond Clean-up rounds (educator.md 18 and section 6; release1-plan.md "Tidy Up").
   Replaces the old Tidy Up. Skill: sort by kind.
   Room rounds: Puppy's room is a mess before bedtime. Toys go in the toy box, clothes in the wardrobe, food in the fridge.
   Each container shows one example of what it holds (the picture changes to the last thing put in).
   Pond rounds (they alternate with the room rounds inside a run, at the same level): Kitty is cleaning the pond with her net.
   Fish go in the fish bowl, rubbish goes in the bin, and the duck and the frog go to the nest on the bank.
   Levels (0-based): 0 two containers, 4 things; 1 two containers, 6 things; 2 a third container (fridge / nest), 6 things;
   3 three containers, 8 things, and the room containers show no example.
   Payoff: Puppy curls up on the clear rug / the pond water clears and the fish jump.
   Engine: DropGame (rows layout) for both kinds of round: the containers are the targets, the things lie on the rug or float
   in the pond below them. Differs from the card: a pond thing is dragged straight to its place (no tap to net it first). */
(function () {
  const { html, useState, useEffect, useLayoutEffect, useRef, useTimers, DropGame, art, critter, artScene, Mini, playSfx, uid, shuffle, sample, placedAt, registerGame } = WW;

  const THINGS = { toys: ['ball', 'teddy', 'toyCar', 'blocks', 'duckToy'], clothes: ['shirt', 'sock', 'beanie', 'pants', 'shoe'], food: ['apple', 'banana', 'bread', 'carrot', 'milk'] };
  const HOME = { toys: 'toyBox', clothes: 'closet', food: 'fridge' };
  const ROOM = [{ cats: ['toys', 'clothes'], per: [2, 2], ex: true }, { cats: ['toys', 'clothes'], per: [3, 3], ex: true },
    { cats: ['toys', 'clothes', 'food'], per: [2, 2, 2], ex: true }, { cats: ['toys', 'clothes', 'food'], per: [3, 3, 2], ex: false }];
  const POND = [{ fish: 2, junk: ['tinCan', 'oldBoot'], bank: [] }, { fish: 3, junk: ['tinCan', 'oldBoot', 'tinCan'], bank: [] },
    { fish: 3, junk: ['tinCan', 'oldBoot'], bank: ['duck'] }, { fish: 3, junk: ['tinCan', 'oldBoot', 'bottle'], bank: ['duck', 'frog'] }];
  const FISH = ['#ff9a1f', '#ff78c4', '#ffd23d', '#9d6bff'];
  const LEVELS = 4;
  let first = 'pond';                                   // runs start with a room round and a pond round in turn

  const fresh = (cats, prev) => { let c = shuffle(cats); if (prev && c.join() === (prev.cats || []).join()) c = [...c.slice(1), c[0]]; return c; };
  function roomRound(level, prev) {
    const P = ROOM[level], per = shuffle(P.per), ex = {}, items = [];
    P.cats.forEach((c, i) => { const pool = shuffle(THINGS[c]); if (P.ex) ex[c] = pool.pop(); pool.slice(0, per[i]).forEach((n) => items.push({ id: uid(), name: n, cat: c, label: n })); });
    const cats = fresh(P.cats, prev);
    return { id: uid(), kind: 'room', cats, ex, items: shuffle(items), targets: cats.map((c) => ({ key: c, accepts: (it) => it.cat === c })),
      itemView: (it) => art(it.name) };
  }
  function pondRound(level, prev) {
    const P = POND[level];
    const items = [...sample(FISH, P.fish).map((c) => ({ id: uid(), name: 'fish', c, cat: 'fish', label: 'fish' })),
      ...P.junk.map((n) => ({ id: uid(), name: n, cat: 'junk', label: n })), ...P.bank.map((n) => ({ id: uid(), name: n, cat: 'bank', label: n }))];
    const cats = fresh(['fish', 'junk', ...(P.bank.length ? ['bank'] : [])], prev);
    return { id: uid(), kind: 'pond', cats, items: shuffle(items), targets: cats.map((c) => ({ key: c, accepts: (it) => it.cat === c })),
      itemView: (it) => html`<div class="tdy-float" style=${`animation-delay:${-(it.id % 7) * 0.33}s`}>${art(it.name, it.c ? { c: it.c } : {})}</div>`,
      onPlace: (it) => { if (it.cat === 'fish') playSfx('pop', 0.75, 0.8, 0.12); } };   // a plop as the fish lands in the bowl
  }
  function make(level, prev) {
    const kind = prev ? (prev.kind === 'room' ? 'pond' : 'room') : (first = first === 'room' ? 'pond' : 'room');
    return kind === 'pond' ? pondRound(level, prev) : roomRound(level, prev);
  }

  /* the helper (Puppy or Kitty) lies down on the rug when a room round is done: measured when the round ends */
  function useNap(ref, done) {
    const [to, setTo] = useState(null);
    useLayoutEffect(() => {
      if (!done || !ref.current) return;
      const b = ref.current.getBoundingClientRect(), vm = Math.min(innerWidth, innerHeight) / 100, item = Math.max(96, Math.min(22 * vm, 190));
      setTo({ dx: innerWidth / 2 - b.height * 0.42 - (b.left + b.width / 2), dy: innerHeight - 48 - item * 0.14 - b.bottom });
    }, [done]);
    return to;
  }

  function Room({ round: r, placed, done, tref }) {
    const pup = useRef(null), nap = useNap(pup, done), later = useTimers(), [asleep, setAsleep] = useState(false);
    useEffect(() => { if (done) later(() => setAsleep(true), 1250); }, [done]);
    return html`<div class=${'tdy-scene n' + r.cats.length}>
      <div class=${'tdy-who' + (nap ? ' nap' : '')} ref=${pup} style=${nap ? `--dx:${nap.dx.toFixed(1)}px;--dy:${nap.dy.toFixed(1)}px` : ''}>
        ${critter('puppy', { mood: asleep ? 'sleepy' : done ? 'happy' : 'waiting' })}</div>
      <div class="tdy-row">${r.cats.map((c) => {
        const inside = placedAt(r, placed, c), show = inside.length ? inside[inside.length - 1].name : r.ex[c];
        return html`<div class=${'tdy-box tdy-' + c} key=${c} ref=${tref(c)} data-n=${inside.length} data-show=${show || ''}>
          ${c === 'toys' ? art('toyBox', show ? { open: true, fill: show } : { open: true }) : art(HOME[c])}
          ${c !== 'toys' && show && html`<div class="tdy-pic" key=${show}>${art(show)}</div>`}
        </div>`; })}</div>
    </div>`;
  }

  function Pond({ round: r, placed, done, tref }) {
    const n = (c) => placedAt(r, placed, c).length;
    const bank = placedAt(r, placed, 'bank');
    return html`<div class=${'tdy-scene tdy-pond n' + r.cats.length}>
      <div class="tdy-bg" aria-hidden="true">${artScene('pond')}</div><div class=${'tdy-murk' + (done ? ' clear' : '')} aria-hidden="true"></div>
      <div class="tdy-who tdy-kit">${critter('kitty', { mood: done ? 'open' : 'waiting' })}<div class="tdy-net">${art('pondNet')}</div></div>
      <div class="tdy-row">${r.cats.map((c) => html`<div class=${'tdy-box tdy-' + c} key=${c} ref=${tref(c)} data-n=${n(c)}>
        ${c === 'fish' ? art('fishBowl', { fish: Math.min(2, 1 + n(c)) }) : c === 'junk' ? art('bin') : art('nest')}
        ${c === 'bank' && bank.map((it, i) => html`<div class=${'tdy-sit s' + i} key=${it.id}>${art(it.name)}</div>`)}
      </div>`)}</div>
      ${done && html`<div class="tdy-jump j1" aria-hidden="true">${art('fish', { c: FISH[0] })}</div><div class="tdy-jump j2" aria-hidden="true">${art('fish', { c: FISH[1] })}</div>`}
    </div>`;
  }
  const Scene = (p) => (p.round.kind === 'pond' ? html`<${Pond} ...${p}/>` : html`<${Room} ...${p}/>`);

  /* island: the toy box with a teddy peeking out and a shirt beside it */
  const mini = () => Mini([[0, 0, 96, art('toyBox', { open: true, fill: 'teddy' })], [56, 0, 52, art('shirt')]]);

  registerGame({
    id: 'tidyup', name: 'Tidy Up', order: 'Tidy Up', scene: 'bedroom', land: 'sand', replaces: ['tidy'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Scene} levels=${LEVELS} layout="rows" cls="tdy"/>`,
  });
})();
