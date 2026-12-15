/* src/games/yummy.js: Yummy! (educator.md 17; release1-plan.md "Yummy!"). Replaces Who Eats What.
   Skill: who eats what. The animals stand in the farmyard, licking their lips; the foods lie loose on the ground in front of
   them. The child gives each animal its food.
   Levels (0-based): 0 bunny + carrot and monkey + banana; 1 three animals (kitty + fish, mouse + cheese and puppy + bone join);
   2 three animals and four foods: one food is for nobody here and goes back in the basket; 3 four animals;
   4 three animals, two of which eat two things (bunny also lettuce, kitty also milk, mouse also a cheese wedge).
   Right: the animal munches it (chomp) and bounces. Wrong try: the animal sniffs and turns its head away kindly, the food
   slides back, and the animal that does want it wiggles (DropGame's ladder).
   Engine: DropGame (rows layout); every animal is a target, and so is the basket when there is a spare food. */
(function () {
  const { html, useState, useEffect, useTimers, DropGame, art, critter, Mini, sfx, uid, shuffle, sample, pick, placedAt, registerGame } = WW;

  const EATS = { bunny: ['carrot', 'lettuce'], monkey: ['banana'], kitty: ['fish', 'milk'], mouse: ['cheese', 'cheeseWedge'], puppy: ['bone'] };
  const WHO = Object.keys(EATS), TWO = WHO.filter((k) => EATS[k].length > 1), ONE = WHO.filter((k) => EATS[k].length === 1);
  const LEVELS = 5;

  function make(level, prev) {
    let who;
    if (level <= 0) who = ['bunny', 'monkey'];
    else if (level === 4) who = [...sample(TWO, 2), pick(ONE)];
    else who = sample(WHO, level === 3 ? 4 : 3);
    who = shuffle(who);
    if (prev && who.join() === prev.who.join()) who = [...who.slice(1), who[0]]; // new places every round
    const foods = (k) => (level === 4 ? EATS[k] : EATS[k].slice(0, 1));
    const items = who.flatMap((k) => foods(k).map((food) => ({ id: uid(), food, eater: k, label: food })));
    const spare = level === 2 ? EATS[pick(WHO.filter((k) => !who.includes(k)))][0] : null;
    if (spare) items.push({ id: uid(), food: spare, eater: null, label: spare });
    const targets = who.map((k) => ({ key: k, cap: foods(k).length, accepts: (it) => it.eater === k }));
    if (spare) targets.push({ key: 'basket', cap: 1, accepts: (it) => !it.eater });
    let tray = shuffle(items);
    const si = tray.findIndex((it) => !it.eater);
    if (si >= 0 && !prev) tray = [tray[si], ...tray.filter((x, i) => i !== si)];   // first round of a run: the spare food is first, so the first-round hand shows the new move, to the basket (qa-r2 YU1)
    else if (si === 0) tray = [...tray.slice(1), tray[0]];                           // later rounds: the help never starts with the spare food
    const r = {
      id: uid(), who, spare, items: tray, targets,
      itemView: (it) => html`<div class=${'yum-food yum-' + it.food}>${art(it.food)}</div>`,
      onPlace: (it, t) => { if (t.key !== 'basket' && r.bus) { r.bus.eat(t.key, it.food); sfx.chomp(); } },
      onWrong: (it, t) => { if (t.key !== 'basket' && r.bus) r.bus.no(t.key); },
    };
    return r;
  }

  function Farm({ round: r, placed, done, tref }) {
    const later = useTimers();
    const [fx, setFx] = useState({}); // per animal, for about a second: { eat: food } while it munches, { no } while it turns away
    useEffect(() => {
      const show = (k, v, ms) => { const id = uid(); setFx((f) => ({ ...f, [k]: { ...v, id } })); later(() => setFx((f) => (f[k] && f[k].id === id ? { ...f, [k]: null } : f)), ms); };
      r.bus = { eat: (k, food) => show(k, { eat: food }, 1100), no: (k) => show(k, { no: true }, 1000) };
      return () => { r.bus = null; };
    }, [r]);
    const inBasket = placedAt(r, placed, 'basket')[0];
    return html`<div class=${'yum-row n' + r.targets.length}>
      ${r.who.map((k) => {
        const f = fx[k] || {}, t = r.targets.find((x) => x.key === k), full = placedAt(r, placed, k).length >= t.cap;
        const mood = f.eat ? 'eating' : done ? 'open' : full ? 'happy' : 'waiting';
        return html`<div class="yum-who" key=${k} ref=${tref(k)} data-who=${k} data-fed=${full ? '1' : '0'}>
          <div class=${'yum-body' + (f.no ? ' no' : '') + (f.eat ? ' eat' : '') + (done ? ' done' : '')} key=${f.id || 'still'}>${critter(k, { mood, look: f.no ? -1 : 0, ground: true })}</div>
          ${f.eat && html`<div class=${'yum-bite yum-' + f.eat} key=${f.id}>${art(f.eat)}</div>`}
        </div>`;
      })}
      ${r.spare && html`<div class="yum-basket" ref=${tref('basket')}>${art('basket', inBasket ? { c: '#ff4d5a', fill: inBasket.food } : { c: '#ff4d5a' })}</div>`}
    </div>`;
  }

  /* island: Monkey in the farmyard with a banana */
  const mini = () => Mini([[4, 0, 96, critter('monkey', { mood: 'waiting' })], [56, 2, 46, art('banana')]]);

  registerGame({
    id: 'yummy', name: 'Yummy!', order: 'Yummy!', scene: 'farm', land: 'grass', replaces: ['eats'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Farm} levels=${LEVELS} layout="rows" cls="yum"/>`,
  });
})();
