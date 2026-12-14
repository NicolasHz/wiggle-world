/* src/games/picnic.js: Picnic for Two (educator.md 13; release1-plan.md "Picnic for Two").
   Skill: sharing out equally; "the same" for 1, 2 and 3. Puppy and Kitty sit at a picnic, each with an empty plate; the
   child shares the strawberries from the basket so that both get the same.
   Levels (0-based): 0 two strawberries, one spot on each plate; 1 four, two spots each; 2 six, three spots each;
   3 no spots, 1 to 3 each: the friend who has fewer looks at the basket and holds its plate out;
   4 no spots, and one plate starts with a strawberry on it, so the child gives one friend one more than the other.
   Wrong try: a full plate nudges the strawberry half-way towards the other plate, with no sound, and the child finishes the move.
   Payoff: both eat, then clink their cups.
   Engine: DropGame (give layout). The two plates are the targets; either one takes any strawberry while it has room. */
(function () {
  const { h, html, useState, useEffect, useTimers, DropGame, art, critter, Mini, sfx, playSfx, uid, pick, pickNot, center, placedAt, boop, registerGame } = WW;

  const PLATE = { puppy: '#3a9dff', kitty: '#ff78c4' }, CUP = { puppy: '#3a9dff', kitty: '#ff4d5a' };
  const SPOT_X = [[50], [33, 67], [21, 50, 79]];  // where the strawberries sit across a plate (% of its width)
  const SPOT = '#d6cfe3';                         // an empty spot: a pale strawberry shape on the dish
  const LEVELS = 5;
  const other = (k) => (k === 'puppy' ? 'kitty' : 'puppy');

  function make(level, prev) {
    const k = level <= 2 ? level + 1 : pickNot(level === 3 ? [1, 2, 3] : [2, 3], prev && prev.k);   // strawberries per friend
    const left = prev ? other(prev.left) : pick(['puppy', 'kitty']);                                // they swap sides every round
    const start = level === 4 ? (prev && prev.start ? other(prev.start) : pick(['puppy', 'kitty'])) : null; // who already has one
    const room = (who) => k - (who === start ? 1 : 0);
    const r = {
      id: uid(), k, left, start, spots: level <= 2, room,
      items: Array.from({ length: 2 * k - (start ? 1 : 0) }, () => ({ id: uid(), label: 'strawberry' })),
      targets: [left, other(left)].map((who) => ({ key: who, cap: room(who), accepts: () => true })),
      itemView: () => art('strawberry'),
      onPlace: (it, t) => { const el = document.querySelector(`.pic-seat[data-who="${t.key}"] .pic-critter`); if (el) boop(el, 'jump', 420); },
      onWrong: (it, t) => { // a full plate: the strawberry stops half-way to the other plate
        const a = document.querySelector(`[data-target="${t.key}"]`), b = document.querySelector(`[data-target="${other(t.key)}"]`);
        if (!a || !b) return undefined;
        const ca = center(a), cb = center(b);
        return { rest: { x: (ca.x + cb.x) / 2, y: Math.min(ca.y, cb.y) - ca.h * 0.15 }, quiet: true };   // no "oops": nothing was wrong with the strawberry
      },
    };
    return r;
  }

  function Picnic({ round: r, placed, done, tref }) {
    const later = useTimers(), [ate, setAte] = useState(false), [cheers, setCheers] = useState(false);
    useEffect(() => { // payoff: both eat (chomp), then the cups come up and clink
      if (!done) return;
      later(() => { setAte(true); sfx.chomp(); }, 650);
      later(() => setCheers(true), 1250);
      later(() => playSfx('xylo4', 1.5, 0.8), 1650);
    }, [done]);
    const count = (who) => placedAt(r, placed, who).length + (who === r.start ? 1 : 0);
    const totalLeft = r.items.length - Object.keys(placed).length;
    const seat = (who, side) => {
      const n = count(who), fewer = !r.spots && !done && n < count(other(who));
      const mood = done ? (ate ? 'open' : 'eating') : fewer ? 'waiting' : 'happy';
      return html`<div class=${'pic-seat ' + side} key=${who} data-who=${who}>
        <div class="pic-critter">${critter(who, { mood, look: fewer ? (side === 'l' ? 1 : -1) : 0 })}</div>
        <div class=${'pic-plate' + (fewer ? ' offer' : '')} ref=${tref(who)} data-n=${ate ? 0 : n}>
          <div class="pic-dish">${art('plate', { view: 'side', c: PLATE[who] })}</div>
          ${SPOT_X[r.k - 1].map((x, i) => html`<div class="pic-spot" key=${i} style=${`left:${x}%`}>
            ${i < n ? (ate ? null : html`<div class="pic-berry">${art('strawberry')}</div>`) : r.spots ? html`<div class="pic-ghost">${art('strawberry', { shadow: SPOT })}</div>` : null}</div>`)}
        </div>
        ${cheers && html`<div class="pic-cup">${art('cup', { c: CUP[who] })}</div>`}
      </div>`;
    };
    return html`<div class=${'pic-scene' + (cheers ? ' cheers' : '')}>
      ${seat(r.left, 'l')}
      <div class="pic-basket" aria-hidden="true">${art('basket', totalLeft > 0 ? { c: '#ff4d5a', fill: 'strawberries' } : { c: '#ff4d5a' })}</div>
      ${seat(other(r.left), 'r')}
    </div>`;
  }

  /* island: two plates of strawberries on the picnic blanket */
  const at = (v, x, y, w, hh) => (v && v.props ? h(v.type, { ...v.props, x, y, width: w, height: hh }) : null);
  const mini = () => Mini([[0, -6, 86, html`<svg viewBox="0 0 300 200">
    ${at(art('picnicBlanket'), 20, -50, 260, 260)}
    ${[['puppy', 22], ['kitty', 150]].map(([who, x]) => html`<g>${at(art('plate', { view: 'side', c: PLATE[who] }), x, 12, 128, 128)}
      ${at(art('strawberry'), x + 14, 22, 54, 54)}${at(art('strawberry'), x + 60, 22, 54, 54)}</g>`)}</svg>`]]);

  registerGame({
    id: 'picnic', name: 'Picnic for Two', order: 'Picnic for Two', scene: 'picnic', land: 'grass', hidden: false,
    mini, comp: () => html`<${DropGame} make=${make} Scene=${Picnic} levels=${LEVELS} layout="give" cls="pic"/>`,
  });
})();
