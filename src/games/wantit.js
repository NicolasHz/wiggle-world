/* src/games/wantit.js: What Do I Want? (educator.md 27; release1-plan.md "What Do I Want?"). Replaces Hungry Monster and Find the Animal.
   Item rounds (levels 1, 2, 3 and 5): in the hall, by the door, a friend getting ready to go out thinks of one thing (a picture
   in its thought bubble). The child gives it the same thing from a tray of choices, by drag or by tap (DropGame layout 'give',
   tapTo). The friend puts it on or uses it, then walks out of the door; the next friend comes in with a new thought.
   Garden rounds (level 4, scene 'garden', drawn by the round itself over the game's 'hall'): Bunny's thought bubble shows a vegetable (as on the other levels; the basket beside her is empty); three plants grow in the soil with only their tops showing; the child
   pulls the right one up out of the soil into the basket.
   Levels (0-based): 0 two choices of different kinds; 1 three of different kinds; 2 three of the same kind (hats, shoes or toys
   that differ in shape and colour); 3 garden rounds; 4 like 2, but the bubble shows the thing in grey, so only the shape tells.
   Wrong try: the friend tilts its head and looks back at its bubble, which pulses, and the item slides back. The rest is
   DropGame's ladder for a wrong item (counted per round): the right choice wiggles, the hand gives it on the second wrong
   try, and the wrong choices fade to 40% on the third. */
(function () {
  const { html, useState, useEffect, useRef, useTimers, DropGame, art, artG, critter, artScene, Mini, sfx, uid, pick, pickNot, shuffle, sample, registerGame } = WW;

  const PAL = ['#ff4d5a', '#3a9dff', '#ffd23d', '#3fca74', '#9d6bff', '#ff78c4', '#ff9a1f'];
  // what a friend may think of; k = kind (the "different kinds" levels never offer two of one kind); use = the payoff
  const THING = {
    beanie: { k: 'hat', use: 'wear' }, sunHat: { k: 'hat', use: 'wear' }, cap: { k: 'hat', use: 'wear' },
    boots: { k: 'feet', use: 'wear' }, shoes: { k: 'feet', use: 'wear' }, sandals: { k: 'feet', use: 'wear' },
    ball: { k: 'toy', use: 'bounce' }, teddy: { k: 'toy', use: 'hug' }, balloon: { k: 'toy', use: 'wear' },
    glasses: { k: 'eyes', use: 'wear', p: { dark: true } }, mittens: { k: 'hands', use: 'wear' },
    banana: { k: 'food', use: 'eat', plain: true }, apple: { k: 'food', use: 'eat', plain: true }, cookie: { k: 'food', use: 'eat', plain: true },
    umbrella: { k: 'rain', use: 'hold' },
  };
  const KINDS = {};
  Object.keys(THING).forEach((n) => { (KINDS[THING[n].k] = KINDS[THING[n].k] || []).push(n); });
  const SAME = ['hat', 'feet', 'toy']; // kinds with three different shapes (levels 3 and 5)
  const FRIENDS = ['puppy', 'bunny', 'kitty', 'bear', 'penguin'];
  const VEG_SETS = [['carrot', 'potato', 'onion']]; // vegetables a 2-year-old names, with tops that differ (radish, beet and turnip did not pass the review)
  const GARDEN = 3, LEVELS = 5;
  const PULSE = [{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }];
  const propsOf = (it, extra) => ({ ...(THING[it.name] && !THING[it.name].plain ? { c: it.c } : {}), ...((THING[it.name] || {}).p || {}), ...(extra || {}) });

  /* ---- rounds ---- */
  function itemRound(lv, prev) {
    const n = lv === 0 ? 2 : 3, same = lv === 2 || lv === 4;
    let names, kind = null;
    if (same) { kind = pickNot(SAME, prev && prev.same); names = shuffle(KINDS[kind]); }
    else names = sample(Object.keys(KINDS), n).map((k) => pick(KINDS[k]));
    if (prev && prev.want && names[0] === prev.want.name) names.push(names.shift()); // a new wish every round
    const cols = sample(PAL, n);
    const items = names.map((name, i) => ({ id: uid(), name, c: cols[i], label: name, right: i === 0 }));
    const r = {
      id: uid(), kind: 'item', lv, same: kind, friend: pickNot(FRIENDS, prev && prev.friend), want: items[0], grey: lv === 4,
      items: shuffle(items), targets: [{ key: 'who', cap: 1, accepts: (it) => it.right }], tapTo: 'who',
      itemView: (it) => html`<div class="want-it" data-want=${it.id} data-name=${it.name}>${art(it.name, propsOf(it))}</div>`,
      isDone: (placed) => Object.keys(placed).length > 0,
      onWrong: () => { if (r.bus) r.bus(); },
    };
    return r;
  }
  function gardenRound(prev) {
    const names = shuffle(pick(VEG_SETS));
    if (prev && prev.want && names[0] === prev.want.name) names.push(names.shift());
    const items = names.map((name, i) => ({ id: uid(), name, label: name, right: i === 0 }));
    const r = {
      id: uid(), kind: 'garden', friend: 'bunny', want: items[0], items: shuffle(items), trayCls: 'want-soil',
      targets: [{ key: 'who', cap: 1, accepts: (it) => it.right }],
      itemView: (it) => html`<div class=${'want-it want-veg want-' + it.name} data-want=${it.id} data-name=${it.name}>${art(it.name)}</div>`,
      isDone: (placed) => Object.keys(placed).length > 0,
      onWrong: () => { if (r.bus) r.bus(); },
    };
    return r;
  }
  const make = (lv, prev) => (lv === GARDEN ? gardenRound(prev) : itemRound(lv, prev));

  /* ---- the scene: the friend (the target) with its thought bubble, or Bunny with the basket in the garden ---- */
  function Scene({ round: r, placed, done, tref }) {
    const sign = useRef(null), later = useTimers();
    const [huh, setHuh] = useState(0);     // wrong-try reaction: head tilt, eyes on the bubble
    const [open, setOpen] = useState(false);
    useEffect(() => { // the friend's own reaction to a wrong choice; DropGame runs the ladder (wiggle, hand, fade)
      r.bus = () => {
        const k = uid(); setHuh(k); later(() => setHuh((x) => (x === k ? 0 : x)), 1500);
        later(() => { const el = sign.current; if (el && el.animate) el.animate(PULSE, { duration: 800, easing: 'ease-in-out' }); }, 450);
      };
      return () => { r.bus = null; };
    }, [r]);
    const got = r.items.find((it) => placed[it.id]);
    const use = got ? (THING[got.name] || {}).use : null;
    useEffect(() => {
      if (!done) return;
      later(() => setOpen(true), 1150);
      if (use === 'eat') later(() => sfx.chomp(), 650);
    }, [done]);
    const whoRef = tref('who');

    if (r.kind === 'garden') {
      return html`<div class=${'want-scene want-garden' + (done ? ' done' : '')}>
        <div class="want-bg" aria-hidden="true">${artScene('garden')}</div>
        <div class=${'want-who' + (huh ? ' huh' : '') + (done ? ' done' : '')} ref=${whoRef}>
          <div class="want-critter"><div class="want-body">${critter('bunny', { mood: got ? 'open' : 'waiting', look: huh ? 1 : 0 })}</div></div>
          <div class="want-bubble" ref=${sign}>${art('thoughtBubble')}
            <div class=${'want-wish want-' + r.want.name} data-name=${r.want.name} data-grey="0">${art(r.want.name)}</div></div>
          <div class="want-basket" data-name=${r.want.name}>
            ${got && html`<div class=${'want-got want-' + got.name}>${art(got.name)}</div>`}
            ${art('basket', { c: '#3a9dff' })}
          </div>
        </div>
      </div>`;
    }
    const worn = got && use === 'wear' ? [{ n: got.name, ...propsOf(got) }] : [];
    const mood = !got ? 'waiting' : use === 'eat' ? 'eating' : use === 'hug' ? 'happy' : 'open';
    return html`<div class=${'want-scene' + (done ? ' done' : '')}>
      <div class="want-door" aria-hidden="true">${art('door', { c: '#f3d9b8', c2: '#ffd23d', open })}</div>
      <div class=${'want-who' + (huh ? ' huh' : '') + (done ? ' done' : '')} ref=${whoRef}>
        <div class="want-critter">
          <div class="want-body">${critter(r.friend, { mood, worn, look: huh ? 1 : 0 })}</div>
          ${got && use !== 'wear' && html`<div class=${'want-use want-' + use}>${art(got.name, propsOf(got))}</div>`}
        </div>
        <div class="want-bubble" ref=${sign}>${art('thoughtBubble')}
          <div class="want-wish" data-name=${r.want.name} data-grey=${r.grey ? '1' : '0'}>${art(r.want.name, propsOf(r.want, r.grey ? { grey: true } : null))}</div></div>
      </div>
    </div>`;
  }

  /* island: Puppy by the hall door, thinking of a ball */
  const mini = () => Mini([[50, 0, 74, art('door', { c: '#f3d9b8', c2: '#ffd23d' })], [0, 0, 92, critter('puppy', { mood: 'waiting' })],
    [34, 50, 52, html`<svg viewBox="0 0 100 100" aria-hidden="true">${artG('thoughtBubble')}<g transform="translate(27 13) scale(.52)">${artG('ball', { c: '#ff4d5a' })}</g></svg>`]]);

  registerGame({
    id: 'wantit', name: 'What Do I Want?', order: 'What Do I Want?', scene: 'hall', land: 'snow', replaces: ['feed', 'find'], hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Scene} levels=${LEVELS} layout="give" cls="wantg"/>`,
  });
})();
