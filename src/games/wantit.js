/* src/games/wantit.js: What Do I Want? (educator.md 27; release1-plan.md "What Do I Want?"). Replaces Hungry Monster and Find the Animal.
   Item rounds (levels 1, 2, 3 and 5): in the hall, by the door, a friend getting ready to go out thinks of one thing (a picture
   in its thought bubble). The child gives it the same thing from a tray of choices, by drag or by tap (DropGame layout 'give',
   tapTo). The friend puts it on or uses it, then walks out of the door; the next friend comes in with a new thought.
   Garden rounds (level 4, scene 'garden', drawn by the round itself over the game's 'hall'): Bunny's basket shows a vegetable; three plants grow in the soil with only their tops showing; the child
   pulls the right one up out of the soil into the basket.
   Levels (0-based): 0 two choices of different kinds; 1 three of different kinds; 2 three of the same kind (hats, shoes or toys
   that differ in shape and colour); 3 garden rounds; 4 like 2, but the bubble shows the thing in grey, so only the shape tells.
   Wrong try (counted per round, not per item): the friend tilts its head and looks back at its bubble, which pulses, and the item
   slides back. Second wrong try: the hand shows the right item going to the friend. Third: the wrong choices fade to 40%.
   DropGame notes: the right item is always items[0], because DropGame's idle hop, idle hand and first-round demo use the first
   tray item; a CSS `order` on each item decides where it sits in the tray. DropGame's own third-try fade dims every target that
   does not take the held item, which here is the friend itself, so .want-who ignores data-faded. */
(function () {
  const { html, useState, useEffect, useRef, useTimers, DropGame, art, artG, critter, artScene, Mini, HintHand, handFor, sfx, uid, pick, pickNot, shuffle, sample, registerGame } = WW;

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
  const VEG_SETS = [['carrot', 'radish', 'beet'], ['carrot', 'radish', 'turnip']]; // never beet and turnip together: both tops are purple
  const GARDEN = 3, LEVELS = 5;
  const PULSE = [{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }];
  const propsOf = (it, extra) => ({ ...(THING[it.name] && !THING[it.name].plain ? { c: it.c } : {}), ...((THING[it.name] || {}).p || {}), ...(extra || {}) });
  const itemEl = (it) => { const el = it && document.querySelector(`.want-it[data-want="${it.id}"]`); return el ? el.closest('.ditem') : null; };
  const order = (items) => { const o = shuffle(items.map((_, i) => i)); items.forEach((it, i) => { it.style = `order:${o[i]}`; }); return items; };

  /* ---- rounds ---- */
  function itemRound(lv, prev) {
    const n = lv === 0 ? 2 : 3, same = lv === 2 || lv === 4;
    let names, kind = null;
    if (same) { kind = pickNot(SAME, prev && prev.same); names = shuffle(KINDS[kind]); }
    else names = sample(Object.keys(KINDS), n).map((k) => pick(KINDS[k]));
    if (prev && prev.want && names[0] === prev.want.name) names.push(names.shift()); // a new wish every round
    const cols = sample(PAL, n);
    const items = order(names.map((name, i) => ({ id: uid(), name, c: cols[i], label: name, right: i === 0 })));
    const r = {
      id: uid(), kind: 'item', lv, same: kind, friend: pickNot(FRIENDS, prev && prev.friend), want: items[0], grey: lv === 4, misses: 0,
      items, targets: [{ key: 'who', cap: 1, accepts: (it) => it.right }], tapTo: 'who',
      itemView: (it) => html`<div class="want-it" data-want=${it.id} data-name=${it.name}>${art(it.name, propsOf(it))}</div>`,
      isDone: (placed) => Object.keys(placed).length > 0,
      onWrong: () => { r.misses++; if (r.bus) r.bus(); },
    };
    return r;
  }
  function gardenRound(prev) {
    const names = shuffle(pick(VEG_SETS));
    if (prev && prev.want && names[0] === prev.want.name) names.push(names.shift());
    const items = order(names.map((name, i) => ({ id: uid(), name, label: name, right: i === 0 })));
    const r = {
      id: uid(), kind: 'garden', friend: 'bunny', want: items[0], misses: 0, items, trayCls: 'want-soil',
      targets: [{ key: 'who', cap: 1, accepts: (it) => it.right }],
      itemView: (it) => html`<div class=${'want-it want-veg want-' + it.name} data-want=${it.id} data-name=${it.name}>${art(it.name)}</div>`,
      isDone: (placed) => Object.keys(placed).length > 0,
      onWrong: () => { r.misses++; if (r.bus) r.bus(); },
    };
    return r;
  }
  const make = (lv, prev) => (lv === GARDEN ? gardenRound(prev) : itemRound(lv, prev));

  /* ---- the scene: the friend (the target) with its thought bubble, or Bunny with the basket in the garden ---- */
  function Scene({ round: r, placed, done, tref }) {
    const root = useRef(null), who = useRef(null), sign = useRef(null), later = useTimers();
    const [huh, setHuh] = useState(0);     // wrong-try reaction: head tilt, eyes on the bubble
    const [hand, setHand] = useState(null);
    const [open, setOpen] = useState(false);
    useEffect(() => { // the wrong-try ladder, counted per round (DropGame counts per item)
      r.bus = () => {
        const k = uid(); setHuh(k); later(() => setHuh((x) => (x === k ? 0 : x)), 1500);
        later(() => { const el = sign.current; if (el && el.animate) el.animate(PULSE, { duration: 800, easing: 'ease-in-out' }); }, 450);
        if (r.misses === 2) later(() => { const from = itemEl(r.want), h = from && who.current && handFor(root.current, from, who.current, 1); if (h) setHand(h); }, 650);
        if (r.misses >= 3) r.items.forEach((it) => { const el = !it.right && itemEl(it); if (el) el.setAttribute('data-faded', ''); });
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
    const whoRef = (el) => { who.current = el; tref('who')(el); };
    const handEl = hand && html`<${HintHand} h=${hand} key=${hand.k} onDone=${() => setHand(null)}/>`;

    if (r.kind === 'garden') {
      return html`<div class=${'want-scene want-garden' + (done ? ' done' : '')} ref=${root}>
        <div class="want-bg" aria-hidden="true">${artScene('garden')}</div>
        <div class=${'want-who' + (huh ? ' huh' : '') + (done ? ' done' : '')} ref=${whoRef}>
          <div class="want-critter"><div class="want-body">${critter('bunny', { mood: got ? 'open' : 'waiting', look: huh ? 1 : 0 })}</div></div>
          <div class="want-basket" ref=${sign} data-name=${r.want.name}>
            ${got && html`<div class=${'want-got want-' + got.name}>${art(got.name)}</div>`}
            ${art('basket', { fill: r.want.name, c: '#3a9dff' })}
          </div>
        </div>
        ${handEl}
      </div>`;
    }
    const worn = got && use === 'wear' ? [{ n: got.name, ...propsOf(got) }] : [];
    const mood = !got ? 'waiting' : use === 'eat' ? 'eating' : use === 'hug' ? 'happy' : 'open';
    return html`<div class=${'want-scene' + (done ? ' done' : '')} ref=${root}>
      <div class="want-door" aria-hidden="true">${art('door', { c: '#3fca74', c2: '#ffd23d', open })}</div>
      <div class=${'want-who' + (huh ? ' huh' : '') + (done ? ' done' : '')} ref=${whoRef}>
        <div class="want-critter">
          <div class="want-body">${critter(r.friend, { mood, worn, look: huh ? 1 : 0 })}</div>
          ${got && use !== 'wear' && html`<div class=${'want-use want-' + use}>${art(got.name, propsOf(got))}</div>`}
        </div>
        <div class="want-bubble" ref=${sign}>${art('thoughtBubble')}
          <div class="want-wish" data-name=${r.want.name} data-grey=${r.grey ? '1' : '0'}>${art(r.want.name, propsOf(r.want, r.grey ? { grey: true } : null))}</div></div>
      </div>
      ${handEl}
    </div>`;
  }

  /* island: Puppy by the hall door, thinking of a ball */
  const mini = () => Mini([[50, 0, 74, art('door', { c: '#3fca74', c2: '#ffd23d' })], [0, 0, 92, critter('puppy', { mood: 'waiting' })],
    [34, 50, 52, html`<svg viewBox="0 0 100 100" aria-hidden="true">${artG('thoughtBubble')}<g transform="translate(27 13) scale(.52)">${artG('ball', { c: '#ff4d5a' })}</g></svg>`]]);

  registerGame({
    id: 'wantit', name: 'What Do I Want?', order: 'What Do I Want?', scene: 'hall', land: 'snow', replaces: ['feed', 'find'], hidden: true,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Scene} levels=${LEVELS} layout="give" cls="wantg"/>`,
  });
})();
