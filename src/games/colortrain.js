/* src/games/colortrain.js: Color Train (educator.md 8; release1-plan.md "Engineer A").
   The Wiggles are going on a trip: each rides in the wagon of its own colour. The wagons are the targets, the riders wait on
   the grass below. A rider hops in and peeks out over the wagon's edge; when every wagon is full the train whistles and
   drives off to the right, and the next train rolls in from the left.
   Levels (0-based): 0 two wagons (red, blue, yellow, green), 4 riders; 1 three wagons, 6 riders; 2 three wagons, riders with
   different ears and faces; 3 a look-alike pair (red + pink or blue + purple) plus one other.
   Portrait (dev-notes "Known issues"): the wagons keep at least 26vmin; when the whole train is wider than the screen, the
   engine runs off the right edge instead of the wagons shrinking.
   Engine: DropGame (rows layout); each wagon is a target with room for two riders. */
(function () {
  const { h, html, useRef, useState, useLayoutEffect, DropGame, art, ART, Mini, uid, shuffle, sample, pick, placedAt, vehicleSnd, registerGame } = WW;

  const PAL = { red: '#ff4d5a', blue: '#3a9dff', yellow: '#ffd23d', green: '#3fca74', pink: '#ff78c4', purple: '#9d6bff' };
  const BASIC = ['red', 'blue', 'yellow', 'green'];
  const ALIKE = [['red', 'pink'], ['blue', 'purple']];
  const EARS = ['bunny', 'cat', 'antenna', 'round', 'horns', null];
  const FACES = ['happy', 'open', 'silly', 'wow', 'waiting'];
  const PER = 2;                                   // riders per wagon
  const ENGINE = { c: '#7d7a99', c2: '#a6a3c0' };  // a grey engine: no colour a rider could take for its own
  const ENG_W = 1.32, ENG_H = 0.88;                // engine box in wagon boxes (its wheels line up with the wagons')

  function make(level, prev) {
    let cols;
    // red and green never ride in one train: it is the commonest colour-vision confusion (qa-r2 H12)
    if (level <= 0) do { cols = sample(BASIC, 2); } while (cols.includes('red') && cols.includes('green'));
    else if (level <= 2) cols = shuffle(pick([['red', 'blue', 'yellow'], ['blue', 'yellow', 'green']]));
    else { const pair = pick(ALIKE); cols = shuffle([...pair, pick(BASIC.filter((c) => !pair.includes(c) && !(pair.includes('red') && c === 'green')))]); }
    if (prev && cols.join() === prev.cols.join()) cols = [...cols.slice(1), cols[0]]; // a new train every round
    const plain = level < 2, ears = pick(['round', 'bunny', 'antenna', null]);   // levels 1-2: one look for every rider
    return {
      id: uid(), cols,
      items: shuffle(cols.flatMap((c) => Array.from({ length: PER }, () => ({
        id: uid(), c, label: c, ears: plain ? ears : pick(EARS), mood: plain ? 'happy' : pick(FACES) })))),
      targets: cols.map((c) => ({ key: c, cap: PER, accepts: (it) => it.c === c })),
      itemView: (it) => ART().wiggle(PAL[it.c], { ears: it.ears, mood: it.mood }),
      onDone: () => vehicleSnd.train(),            // the whistle, as the train pulls away
    };
  }

  /* wagon size and train position inside the targets zone */
  function useTrain(ref, n) {
    const [g, setG] = useState(null);
    useLayoutEffect(() => {
      const el = ref.current; if (!el) return;
      const fit = () => {
        const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
        const vm = Math.min(innerWidth, innerHeight) / 100, T = n + ENG_W + 0.04;
        let s = Math.min(30 * vm, (0.94 * W) / T, 0.7 * H);
        if (s < 26 * vm) s = Math.min(26 * vm, (W - 4 * vm) / n);       // the wagons stay big; the engine may run off the edge
        const left = s * T <= W ? (W - s * T) / 2 : 2 * vm;
        const rise = H > W ? Math.min(0.1 * H, 11 * vm) : 0;             // portrait: the sky above is empty, so the train rides higher on the hills
        const track = H - Math.max(14, 3 * vm) - rise;                    // the rails, just above the riders on the grass
        setG((o) => (o && o.s === s && o.left === left && o.track === track ? o : { s, left, track }));
      };
      fit();
      const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
      if (ro) ro.observe(el); else addEventListener('resize', fit);
      return () => { if (ro) ro.disconnect(); else removeEventListener('resize', fit); };
    }, [n]);
    return g;
  }

  function TrainScene({ round, placed, done, tref }) {
    const A = ART(), zone = useRef(null), g = useTrain(zone, round.cols.length);
    const train = A && A.vehicles && A.vehicles.train;
    return html`<div class="ctr-zone" ref=${zone} style=${g ? `--s:${g.s}px` : ''}>${g && html`
      <div class="ctr-track" style=${`top:${g.track - 0.05 * g.s}px`}></div>
      <div class=${'ctr-train' + (done ? ' go' : '')} style=${`left:${g.left}px;top:${g.track - 0.94 * g.s}px`}>
        ${round.cols.map((c) => html`<div class="ctr-wagon" ref=${tref(c)}>
          ${placedAt(round, placed, c).map((it, i) => html`<div class=${'ctr-rider r' + i} key=${it.id}>
            <div class="ctr-hop">${A.wiggle(PAL[c], { ears: it.ears, mood: done ? 'open' : it.mood })}</div></div>`)}
          <div class="ctr-car">${art('wagon', { c: PAL[c] })}</div>
        </div>`)}
        <div class="ctr-engine">${train ? train.whole(ENGINE) : art('toyTrain')}
          ${done && html`<i class="ctr-puff p1"></i><i class="ctr-puff p2"></i><i class="ctr-puff p3"></i>`}</div>
      </div>`}</div>`;
  }

  /* island: the engine pulling a red and a blue wagon, a Wiggle peeking out of each (one svg) */
  const at = (v, x, y, w, hh) => (v && v.props ? h(v.type, { ...v.props, x, y, width: w, height: hh }) : null);
  function mini() {
    const A = ART(); if (!A || !A.vehicles) return null;
    return Mini([[0, 0, 62, html`<svg viewBox="-2 -22 338 120">
      ${[['red', 'round'], ['blue', 'bunny']].map(([c, ears], i) => html`<g>
        ${at(A.wiggle(PAL[c], { ears }), i * 100 + 20, -14, 60, 60)}${at(art('wagon', { c: PAL[c] }), i * 100, 0, 100, 100)}</g>`)}
      ${at(A.vehicles.train.whole(ENGINE), 200, 0.94 * 100 - ENG_H * 100 + 0.4, ENG_W * 100, ENG_H * 100)}
    </svg>`]]);
  }

  registerGame({
    id: 'colortrain', name: 'Color Train', order: 'Color Train', replaces: ['train'], scene: 'meadow', land: 'grass', hidden: false,
    mini,
    comp: () => html`<${DropGame} make=${make} Scene=${TrainScene} levels=${4} layout="rows" cls="ctr"/>`,
  });
})();
