# Wiggle World: engine and shell rebuild, hand-off

Phase 1 (engine and shell). Nothing is committed; the lead reviews, commits and pushes.
Build: `python3 tools/build.py`. Syntax check: `node -e "new Function(require('fs').readFileSync('src/app.js','utf8'))"`.
Status: done. Test results are in section 9. Things the lead must decide are in section 11.

## 1. What changed

**Files**
- `src/app.js`: engine, shell, registry, `window.WW`, built-in games. The final `render()` call moved out of this file.
- `src/boot.js` (new): renders `WW.App` and registers the service worker. The build inlines it last.
- `src/games/_example.js` and `_example.css` (new): the example game, hidden from the map.
- `src/style.css`: chrome, map, layout template, engine styles.
- `src/data.js`: the five removed games are gone (their meta data, FEELINGS, their voice lines).
- `tools/build.py`: the page is now preact, hooks, htm, `art.js` (if present), `data.js`, `app.js`, each `src/games/*.js` sorted by name (one `<script>` each, so one broken file cannot stop the others), then `boot.js`. `src/games/*.css` is appended to the styles. The version hash covers every file. It also writes `window.BUILD = { ver, date }`.
- `src/art.js` is the artist's file. I did not edit it.
- `docs/` is the rebuilt output.

**Removed from the map and the code:** Shapes, Colors, Big and Small, Feelings, Stop and Go. 27 games remain.

**Chrome**
- Gone: the title pill, the top bar, the level stars, the logo bar and the five-button end card.
- The only control in a game is the back button. It is a 48 to 66 px rounded square with an arrow, 2vmin from the top-left corner. Its hit area starts at the corner and is at least 88 x 88 px. It fires on release.
- The back button is ignored for 600 ms after a game opens and while a drag is in progress.
- A drag counts as stale after 4 s with no pointer events. Without this, a lost pointerup would block the back button forever.

**Pacing (`PACE`)**
- 1600 ms from a correct pick to the next one. 300 ms from a completed round to confetti. 2500 ms to the next round. 2500 ms from the last round to the map.
- No wait in a game loop is longer than 2.5 s. The one exception is the birthday song, which now starts at 1.2 s.
- Waits that only existed for voice lines are gone.

**Drag engine (`dragStart`)**
- One drag at a time. A second finger is ignored. pointercancel and lost pointer capture send the item back in 200 ms with no miss counted.
- Pickup: the item lifts by 10%, scales to 1.12 in 80 ms and plays a soft tap.
- At least half of the item always stays on screen.
- Drops are sticky: an item left on empty scenery stays there. It is nudged clear of the screen edges, the bottom 48 px and the 112 px back-button corner.
- On a right drop the item glides into place in 180 ms. A wrong drop springs back. A game can also move a wrong item to a chosen spot (`{ rest }`).
- No CSS filters on moving elements: shadows are drawn, and the target glow is a crisp ring.

**DropGame (the drag-and-drop game engine)**
- Item sizes follow the addendum: 22vmin with a 96 px floor, and 8vmin gaps.
- The tray shows 3 items and refills as they are placed.
- Wrong-try ladder from educator.md: the item slides back and the right target wiggles, then a demo hand shows the move once, then the wrong targets fade to 40%.
- A tap never places an item: it hops and its target glows. Two taps in a row bring the demo hand.
- Idle help: the next item hops after 5 s and the demo hand shows the move after 10 s. The hand carries a 40% ghost of the item.
- A first-round demo plays at 1.9 s.
- Uses saved mastery, plays 3 rounds per run and ends the run itself.
- Hooks for the Release 1 games: give by tap, custom wrong reactions, `onPlace`, and taking a placed item back off.

**Choose (pick the right one)**
- Same ladder: shake, then a tapping hand, then wrong options fade.
- The idle nudge only makes a sound the first 3 times.
- Saved levels; 5 picks per run.

**Mastery**
- Levels are saved per game. A run is 3 rounds at the saved level.
- Two clean runs in a row move the level up (educator.md rule; `UP_AFTER = 2`). A run where the hand was needed in every round moves it down. A run never moves more than one level.
- After 20 h away, the first round is a warm-up one level lower.
- The grown-up panel can reset all levels with two taps.

**End of a run**
- The game's own confetti plays, plus 6 balloons the child can pop and a 4-note phrase. After 2.5 s the screen wipes back to the map by itself.
- The map scrolls to centre the next island. The next island gets a soft glow and wiggles at 1.5 s. The played island hops with sparks.

**Transitions:** a circular wipe from the island into the game (350 ms) and back (300 ms). Taps during a transition are ignored.

**Home map (ux.md addendum A2)**
- Rows staggered like bricks. Islands are 36vmin wide with a 48vmin column pitch on iPad, and 52/68vmin and 46/62vmin on phones. 3 or 4 rows, or 2 rows on phone landscape.
- A sky band takes the top 11% of the height. Scrolling snaps.
- The scroll position is remembered (sessionStorage).
- One auto-nudge per session. A swipe hand appears after 8 s idle, at most 3 times.
- Islands off screen stop bobbing.
- Land colours never repeat between neighbours.
- Island pictures come from a `mini(game)` hook, falling back to the icon. 13 minis are drawn from each game's own components or the art set.
- Map order follows educator.md section 5 (details in section 4).

**Grown-up gear (map only)**
- Visual 44 px at 40% opacity; hit area 64 px.
- Opens after a 3 s hold. There is no feedback for the first 600 ms, then a ring fills. Moving more than 12 px cancels the hold.
- The panel adds: the Guided Access line, the levels reset, and the build stamp.

**Registry and global API**
- `WW.registerGame` (section 4) and `window.WW` (section 2).
- `index.html#play=<id>` opens any registered game, hidden ones too.
- One error boundary per game. A game that crashes shows a quiet sleepy friend, and the back button and map keep working.

**Games that stay until Releases 2 and 3:** shell rules only.
- No text: the Animal Sounds word bubbles and the My Face part labels are removed.
- 48 px bottom margins and minimum sizes. Finger Paint swatches are now 64 to 88 px, and its bin is on the far side and needs two taps. Dress Up's animal picker is 88 px and moved out of the back-button corner. Music Bars stack vertically in portrait.
- Progress dots removed from Hungry Monster and Grow a Flower.
- The room backdrop no longer has the wall picture of a circle and a triangle (it looked like a shape target).

**Ported before the lead narrowed the scope**
- Shape Sorter, Puzzles and Color Sort now run on DropGame. They pass their play-throughs; Release 1 replaces the first two.
- Find the Animal and Shadow Match run on the new Choose.

## 2. Engine API: everything a game file needs is on `window.WW`

`app.js` is one block scope, so `WW` is its only global. A game file takes what it needs:
`const { html, useState, DropGame, art, registerGame } = WW;`

| Group | Names |
|---|---|
| Preact | `h`, `html`, `render`, `Fragment`, `createContext`; hooks `useState`, `useEffect`, `useLayoutEffect`, `useRef`, `useMemo`, `useContext`, `useCallback`, `useReducer`, `useErrorBoundary` |
| Helpers | `rand`, `randInt`, `pick`, `pickNot`, `shuffle`, `sample`, `arr`, `uid`, `center(el)`, `dist(a, b)`, `useTimers()` (a `later(fn, ms)` that is cleared on unmount), `PACE` |
| Registry and shell | `registerGame(def)`, `games()` (the map), `game(id)`, `EDU_ORDER`, `App` |
| Mastery | `useRun`, `Mastery` (alias `mastery`), `GameCtx`, `RUN_ROUNDS` (3), `UP_AFTER` (2) |
| Drag | `dragStart(e, opts)`, `isDragging()`, `restSpot`, `insets()`, `SAFE` (margins), `hitTarget` |
| Drag-and-drop games | `DropGame`, `placedAt(round, placed, key)`, `TRAY_MAX` (3), `IDLE` |
| Pick-one games (older) | `Choose` |
| Help and feedback | `HintHand`, `handFor(stage, from, to, passes)`, `useIdleHint`, `useLadder`, `boop(el, kind, ms)`, `MOVES` (jump, press, shake, wiggle, squish, blink, drive), `Party`, `Confetti`, `Burst` |
| Sound (samples only) | `sfx.tap / pop / plunk / yay / oops / boing / wiggle / chomp / sparkle / whoosh / water / note(freq)`, `playSfx(name, rate, vol, at)`, `xylo(freq)`, `playRec(name)` (animal recordings), `animalSound(animal)`, `vehicleSnd`, `say` and `hush` (silent) |
| Art set (tolerant) | `art(name, props)`, `Art`, `hasArt(name)`, `critter(kind, opts)`, `artG(name, props)`, `vehicle(name)`, `shelf(shapes)`, `artScene(kind, opts)`, `ART()` (the raw `window.ART` or null) |
| App drawings | `Blob`, `Critter`, `CritterHead`, `Shape`, `Balloon`, `Bush`, `Bowl`, `Chair`, `Basket`, `ToyBox`, `Closet`, `THINGS`, `ENGINE`, `Icon`, `INK`, `starPoints` |
| Scenes and islands | `SceneBg`, `SCENES` (old backdrops), `Mini(parts)`, `LANDS` |
| Content | `DATA`, `COLORS`, `COLOR_BASICS`, `EARS`, `FRUITS`, `ANIMALS`, `SHAPES` |
| Test hooks | `tracing`, `trace` (drop outcomes when `WW.tracing = true`) |

**Art names**
- Use the names in `art-manifest.md`.
- There is no object called plain `hat`. The artist split it into `beanie`, `sunHat`, `cap` and `partyHat`. `art('hat')` still works through `ART.alias` but draws a beanie.
- A missing name draws a soft grey rounded box, never an emoji.

### 2.1 `dragStart(e, opts)` for custom drags

Call it from `onPointerDown`. Structure the item as an outer box that moves and an inner `.lift` that takes the lift, scale and hops:
`<div onPointerDown=${(e) => dragStart(e, {...})}><div class="lift">${art('ball')}</div></div>`.

| Option | When it runs | What it can return |
|---|---|---|
| `onDrop(pt, el)` | On release after a move. `pt` is the centre of what the child sees. | `false`: spring back. `'stay'`: sticky drop. `{ to: el or {x,y}, then }`: glide in, then `then()`. `{ rest: {x,y} }`: move there and stay. `true`: legacy accept. |
| `onTap(el)` | On release with under 8 px of movement. | Nothing, or any of the `onDrop` answers (give by tap). |
| `onMove(pt)` | During the drag. | Nothing. |
| `onPick(el)` | At pickup. | Nothing. |

### 2.2 `DropGame`, the engine most Release 1 games should use

`<${DropGame} make=${make} Scene=${Scene} Host=${Host} levels=${4} layout="rows" cls="mygame"/>`

`make(level, prevRound)` returns a round:

| Field | Meaning |
|---|---|
| `id` | `uid()` |
| `items` | `[{ id: uid(), label, ...your data }]`. Any number: the tray shows 3 at a time and refills. |
| `targets` | `[{ key, accepts(item) -> bool, cap? }]` |
| `itemView(item)` | How an item looks, usually `art(...)` |
| `isDone?(placed)` | When the round is complete. Default: every item placed. Snack Time uses "the plate is full". |
| `trayMax?`, `trayCls?` | More items at once (a puzzle shows all its pieces); an extra class on the tray. |
| `tapTo?` | A target key, or `(item) => key`. A tap then gives the item to that target (What Do I Want?). |
| `onPlace?(item, target, placed)` | Reaction when an item lands: a note, the host hops. |
| `onWrong?(item, target, tries)` | Reaction to a wrong drop (sniff and turn away, a try-on). Return nothing to spring back, or a dragStart answer such as `{ rest: {x, y} }` (Picture Puzzle: slide to the board edge; Picnic: nudge toward the other plate). |
| `onDone?()` | Payoff when the round is complete. Keep it within the 2.5 s pause. |
| `wrong`, `tap`, `placed`, `intro`, `doneLine` | Voice hooks, silent in this build. |

**`Scene({ round, placed, done, tref, unplace })`** draws the targets in the scene.
- Put `ref=${tref(key)}` on each target element. The engine adds `data-target` to it, and tests use that.
- `placed` maps item id to target key. Its keys are strings, because it is an object.
- `unplace(item or id)` takes a placed item back off and returns it to the tray. Dress Up uses it when a worn item is tapped.

**`Host({ round, placed, done, unplace })`** (optional) is the character, drawn in the host zone. `critter(kind, { mood: done ? 'open' : 'waiting' })` works well.

What the engine does for you:
- sizes and margins, pickup, sticky drops, glide, the ladder
- idle help, the first-round demo, mastery, 3 rounds per run
- confetti and yay at 300 ms, the next round at 2.5 s, and the end of the run (the shell then celebrates and returns to the map)

### 2.3 Example game, 20 lines (this is `src/games/_example.js` without its comments)

```js
(function () {
  const { html, DropGame, art, critter, Mini, Shape, uid, shuffle, sample, registerGame } = WW;
  const THING = { circle: 'ball', square: 'gift', triangle: 'partyHat' };
  function make(level) {                                   // level 0: two shapes; level 1: three
    const kinds = sample(Object.keys(THING), level === 0 ? 2 : 3);
    return { id: uid(),
      items: shuffle(kinds.map((k) => ({ id: uid(), k, label: THING[k] }))),
      targets: kinds.map((k) => ({ key: k, cap: 1, accepts: (it) => it.k === k })),
      itemView: (it) => art(THING[it.k]) };
  }
  const Holes = ({ round, placed, tref }) => html`<div class="ex-holes">${round.targets.map((t) => html`
    <div class="ex-hole" ref=${tref(t.key)}><${Shape} type=${t.key} hole/>
      ${round.items.filter((it) => placed[it.id] === t.key).map((it) => html`<div class="ex-in">${art(THING[it.k])}</div>`)}</div>`)}</div>`;
  const Host = ({ done }) => critter('bear', { mood: done ? 'open' : 'waiting', ground: true });
  registerGame({ id: '_example', name: 'Example: things into holes', order: 'Shape Box', scene: 'playroom', land: 'sand', hidden: true,
    mini: () => Mini([[0, 0, 60, art('ball')], [40, 0, 84, art('partyHat')]]),
    comp: () => html`<${DropGame} make=${make} Scene=${Holes} Host=${Host} levels=${2}/>` });
})();
```

### 2.4 Tap games and custom drags

Tap games and custom drags (Pop!, the What Do I Want? garden rounds, Pond Clean-up) do not use DropGame. They use these pieces directly:
- `useRun` for levels and the end of the run
- `useLadder` for wrong taps
- `useIdleHint` for idle help
- `dragStart` for any drags

```js
const { html, useRef, useState, useRun, useLadder, useTimers, sfx, PACE } = WW;   // at the top of the file
function TapGame() {
  const run = useRun({ levels: 3 }), stage = useRef(null), ladder = useLadder(stage, run), tries = useRef(0), later = useTimers();
  const [round, setRound] = useState(() => makeRound(run.level));
  const tap = (ok, e, rightEl) => {
    if (!ok) return ladder.wrong(++tries.current, { el: e.currentTarget, right: rightEl, fade: () => {/* fade the wrong choices */} });
    sfx.yay(); tries.current = 0;
    if (!run.roundDone()) later(() => setRound(makeRound(run.level)), PACE.round); // the last round ends the run by itself
  };
  return html`<div class="stage" ref=${stage}>...choices calling tap(...)... ${ladder.hand}</div>`;
}
```

- `ladder.wrong(n, ...)` handles the soft oops and the shake. On try 2 a hand taps the right choice; from try 3 `fade` is called. It counts the wrong try and the help for mastery.
- `useIdleHint(stage, () => [el, el], () => active, 10000, () => run.help())` taps `el` after 10 s idle. Passing two different elements shows a drag instead.

## 3. Mastery API

- **In a game:** `const run = useRun({ levels: 4, rounds: 3 })`.
  - `run.level`: the 0-based level for this round. It is fixed for the whole run, except that the first round is a warm-up one level lower after 20 h away.
  - `run.round`: the index of the current round.
  - `run.wrong()`: count a wrong try. `run.help()`: the demo hand had to help.
  - `run.roundDone()`: call when a round is complete. It returns `true` when that was the last round. The run is then saved and the shell takes over (celebration, back to the map).
- **DropGame and Choose call all of these themselves.**
- **Rules:**
  - Clean run: every round had at most 1 wrong try and no help. Then the level goes up by one after `UP_AFTER` (2) clean runs in a row, per educator.md.
  - The demo hand needed in every round: down one level.
  - A run never moves more than one level.
  - Leaving early with the back button records nothing.
  - The first-round demo and the demo after a tap on an item do not count as help. Idle hands, ladder hands and two-tap hands do.
- **Storage:** `localStorage['ww-mastery'] = { [gameId]: { lv, best, streak, at } }`. Without storage (private mode, blocked, quota) it works for the session only.
- **Grown-ups:** `Mastery.level(id, levels)`, `Mastery.all()`, `Mastery.reset(id?)`. The grown-up panel's "Game levels" row resets everything after a second tap.
- **Tests:** set a level before load with `localStorage.setItem('ww-mastery', JSON.stringify({ id: { lv: 2, at: Date.now() } }))`. `ww_test.Session.open(id, vp, level=2)` does this for you.

## 4. How to add a game (phase 2)

1. **Create `src/games/<id>.js`.** Copy `_example.js` and keep the outer `(function () { ... })();`. Take everything from `WW`. Touch no other file.
2. **Register it:**
   `registerGame({ id, name, comp, mini, scene, land, order, replaces, hidden })`.

   | Field | Meaning |
   |---|---|
   | `id` | Also the key of the saved level. |
   | `name` | Grown-up name only: the aria-label of the island and the stage. |
   | `comp` | Your component. It receives `{ onEnd }`, which is not needed when you use `useRun`. |
   | `mini` | Island picture, a miniature of your scene: `Mini([[left%, bottom%, height%, vnode], ...])`. |
   | `scene` | `'bedroom'` (any name in `ART.scenes`: meadow, farm, kitchen, bedroom, bathroom, beach, garage, garden, snowy, picnic, pond, playroom), or `{ kind: 'bedroom', night: true }`, or `() => vnode`. Art-set scenes win over the old backdrops of the same name; the old ones are only reachable as `'old:<kind>'`. The art set draws `night` on indoor scenes only. |
   | `land` | `grass`, `sand`, `snow`, `candy` or `mint`. A neighbour's colour is swapped automatically. |
   | `order` | The educator.md section 5 name (`'Big and Little'`) or its number (9). |
   | `replaces` | The ids of the old games yours supersedes, for example `['sorter']` for Shape Box, or `['balloons', 'bubbles']` for Pop!. They leave the map; their code stays. Registering an existing id instead replaces that entry and inherits its saved level. Pick a new id if the levels mean something new. |
   | `hidden` | Keeps the game off the map while you build it. |

3. **Map order during Release 1** (release1-plan.md "Map during Release 1"): new games come first, in educator order. The remaining old games follow them in their own educator order, because they are registered with `tier: 1`. Today's map is unchanged until the first new game lands.
4. **Optional `src/games/<id>.css`:** prefix every class with your game. Use the template variables (section 5). Do not use CSS `filter` or blur on anything that moves.
5. **Build and open:** run `python3 tools/build.py`, which prints the game files it inlined. Open `docs/index.html#play=<id>`. Editing the hash switches games without a reload.
6. **Test:**
   - Copy `tests/games/_example_test.py` to `tests/games/<id>_test.py` and set `GAME` and `LEVELS`.
   - `ww_test.Session` gives you `open(id, viewport, level)`, `play_run(page)` (the glow-probe solver plays any DropGame game), `layout(page)` (size, margin, corner and text checks), `shot(page, name)` and `errors`.
   - Games that are not DropGame write their own round solver and reuse the rest.
   - Run it from `tests/games/`: `python3 <id>_test.py`.
7. **Lint:** `grep -P '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' src/games/*.js` must print nothing.
8. **Pitfalls:**
   - Keys of `placed` are strings; pass `unplace(item)` or `unplace(item.id)`.
   - Rounds must change the objects or their positions, never the rule mid-level.
   - Keep payoffs inside the 2.5 s pause.
   - Use only `sfx` and `playSfx` sounds; `tone` and `noise` are not exported on purpose.

## 5. Layout template (`DropGame layout=` and the CSS in `style.css`)

**Zones** (ux.md 3.1 and addendum A3):

| Zone | What it holds | Placement |
|---|---|---|
| `.lay-host` | The character the task is for (`Host`) | Landscape: on the ground line at the left. Portrait: at the top, with the targets below it. |
| `.lay-targets` | The scene's targets | Fills the remaining space. |
| `.lay-items` | The draggables | One row, 3 at a time, never wrapped, 48 px clear of the bottom. |

**Layouts:**
- `rows` (default; outline slots): targets above, items loose on the ground below.
- `containers`: items in a row at the top, clear of the back-button corner; containers on the ground (used by Color Sort).
- `give`: character and target in the middle; items in a tray panel at the bottom centre (45% wide, 80% in portrait, ink outline, warm fill). For Snack Time, What Do I Want? and the choose games.
- `pair`: characters as targets on the left and centre; items in a column at the right (Big and Little).
- `assemble`: big silhouette in the middle; parts in a full-width band at the bottom (Build It, Picture Puzzle).

**CSS variables** (set on `.stage`; use them in game CSS):
- `--item`: `clamp(96px, 22vmin, 190px)`
- `--gap`: `max(24px, 8vmin)`
- `--slot`: `max(26vmin, 1.1 x item)`
- `--host`: `min(50vmin, ...)`

**Rules built in:**
- Nothing interactive in the 112 x 112 px top-left corner.
- 48 px clear above the bottom edge.
- Drawn contact shadows under items.
- The target glow is a ring with no blur.
- `:where([data-target])` gives targets a 24 px radius, which a game can override.

`rows`, `containers` and host placement run in real games and the example. `give`, `pair` and `assemble` have CSS and a quick probe check (section 9) but no real game yet, so phase 2 should expect small adjustments.

## 6. ux.md tasks: done and not done

P0: all 13 done.
- 10 (map peek) is done as the addendum's brick stagger.
- 11 (end card) is done as the automatic return.
- 13: the paint bin also needs two taps, per educator.md.

P1:

| # | Status |
|---|---|
| 14 Standard layout | Done as `DropGame layout` plus the CSS template (section 5). |
| 15 Scale up scenes | Partly. Targets are at least 26vmin for the slots, eaters, holes and train cars; the host is 50vmin in the template. Per-game rescaling is not done: Release 1 replaces those games, and the lead asked for no rework. |
| 16 Hosts | Supported (`Host`); not added to the old games. |
| 17 Glide | Done. |
| 18 Pickup polish | Done. |
| 19 Art component | Done with the real art set. The old games still show emoji until they are replaced (lead: no rework). |
| 20 Animal Sounds in-scene | Not done (rework, Release 2). |
| 21 Choose without cards | Partly: ladder, hand, nudge limit and mastery are done; the white cards remain until What Do I Want? replaces them. |
| 22 Big and Small | Removed from the map; Big and Little is a Release 1 game. |
| 23 Wipe | Done. |
| 24 Map idle affordance | Done. |
| 25 Outline pass on old SVG | Not done (the art set replaces it). |
| 26 Hand ghost | Done. |
| 27 Unify drop logic | Done for Sorter, Puzzles and Color Sort. Dress Up keeps its own free-dressing drop on `dragStart`; Bath is a rubbing game. |
| 28 Dead voice plumbing | Not done, as instructed (the `say()` calls stay). |

P2:
- Done: 32 (poppable balloons), 36 (off-screen pause), 39 (automated layout test).
- Partly: 35. The wipes, nudge and bobbing respect reduced motion, but there was no full audit.
- Not done: 31 (eyes that follow a drag), 33 and 29-30 (art), 34 (empty-tap ripple), 37 (Balloon Pop is being replaced), 38 (no real device available).

educator.md section 4:
- Done: 3-round runs, saved levels, up and down rules, the warm-up after a day, the levels reset, the wrong-try ladder, sticky drops, a tap never places, second fingers ignored, idle help at 5 s and 10 s, no text or chrome.
- Not done:
  - a per-game "start level" choice in the panel
  - a first visit where the demo really moves the item in (we show a hand only)
  - characters looking at the right target (this needs art poses)
  - the yawning mascot after 4 runs
- The end screen with three buttons was superseded by ux.md's automatic return, as the brief asked.

## 7. Release 1 "Definition of done": engine support

| # | Point | Engine support |
|---|---|---|
| 1 | Registered, own files | `WW.registerGame` plus the build steps; `#play=<id>`. |
| 2 | No text or emoji | `art()`, `critter()` and `artScene()` never fall back to an emoji; `ww_test.layout()` flags visible text. |
| 3 | Back button only | The shell's back button is the only control. |
| 4 | Engine helpers | `dragStart`, `DropGame`, `useLadder`, `useIdleHint`, `PACE`, `useRun`, and the shell's celebration and return. |
| 5 | Sizes | Template variables and margins; `ww_test.layout()` checks them. |
| 6 | Targets in the scene, tray only for supply | The `rows`, `containers` and `pair` layouts versus `give` and `assemble`. |
| 7 | Island picture | `mini` plus `Mini()`. |
| 8 | Play-through script | `tests/games/ww_test.py` plus the `_example_test.py` model. |
| 9 | Samples only | Only sample functions are exported. |
| 10 | No filters on moving things | Removed from the engine; the target glow is a ring. |

## 8. Known issues

- **Color Train cars in portrait** are limited by the screen width. Three cars plus the engine must fit, so a car is 22vw: 180 px on iPad portrait, under 26vmin. The 20% hit slop and the magnet compensate.
- **Build a House:** the window, star and heart slots are under 26vmin. Build It replaces this game.
- **Phone landscape:** the gear's 64 px hit area covers the corner of the top-right island cell. A tap there does nothing.
- **Sticky items** return to their tray spot when the iPad rotates.
- **The target glow** is a rounded rectangle, even around round targets.
- **Not tested on a real iPad:** the clip-path wipe, pointer capture, safe areas and audio unlock. Chrome with touch emulation only.
- **Old games** (Animal Sounds, Bath Time, Choose cards and others) still use emoji and old layouts until they are replaced.
- **Duplicate idle-help code:** `useIdleHint` (older API, used by tap games) and DropGame's built-in idle help are separate implementations with the same timings.

## 9. Test results (final run)

All scripts are in `tests/engine/` (mine). The phase-2 harness is in `tests/games/`. Final screenshots and contact sheets are in `planning/pictures/engine/`.

Final build: `vd081943d` (0.79 MB). `art.js` (162 KB) is inlined, plus 1 game file. The syntax check and the build pass. Every run listed here had zero page errors.

| Check (script) | Result |
|---|---|
| Smoke: open every island, poke it, back (`smoke.py`) | 27/27 games at 1180x820, 390x844 and 844x390. |
| Play-throughs with the glow-probe solver (`play.py`) | All 10 DropGame games (7 story games, Shape Sorter, Puzzles, Color Sort): 3 rounds each at 1180x820 and 390x844. Each returns to the map by itself and saves level 0 -> 1. Color Train at its top level on 390x844: pass. |
| Engine and shell (`engine_tests.py`) | 29/29. Covers: pickup lift and scale; second finger ignored; back ignored during a drag and for 600 ms after entry; pointercancel counts no miss; sticky drop (stays, kept off the bottom 48 px and the corner, can be picked up again); ladder 1, 2 and 3 with the fade cleared after placing; two taps bring the hand; back hit area 98 px; gear (2.5 s does not open, 3.2 s does, 20 px cancels, no feedback before 600 ms, hit area 64 px); clean run moves the level up; level survives a reload (2 cars -> 3); panel reset; runs with storage blocked. |
| Registry and API (`registry_tests.py`) | 25/25. Covers: the `WW` API is complete; educator order and the tier rule; hidden example; `#play=`; example layout, run and mastery at 1180x820 and 390x844; a broken game file and a crashing game are contained. |
| DropGame hooks and `useLadder` (`hooks_test.py`) | 9/9: give by tap, `onPlace`, `onWrong` with `{ rest }`, `unplace`, the ladder in a tap game, `useRun` in a tap game. |
| Pick-one engine (`choose_test.py`) | 3/3: hand on the 2nd wrong tap, fade on the 3rd, 5 picks end the run. |
| No art set (`noart_test.py`) | `window.ART` undefined: the map, games and example all work, with grey placeholders. |
| Scenes (`scene_test.py`) | A registered game asking for `'meadow'` gets the art-set meadow; built-in games keep theirs. |
| Example harness (`tests/games/_example_test.py`) | L1 and L2 at 1180x820 and 390x844 pass. Screenshots at 3 viewports are in `planning/pictures/games/`. |
| Layout audit, 5 viewports, level 1 and top level (`audit.py`, `audit.py --max`) | Only known items remain (section 8): Build a House slots; Color Train cars in portrait (85 to 180 px); at the top level, Puzzle quarters and Shape Hunt's 4 slots in portrait. Release 1 replaces all of these games except Color Train. Contact sheets: `dev-shots/sheet-<viewport>.png` and `sheet-<viewport>-max.png`. |
| Template layouts `give`, `pair`, `assemble` (`layout_probe.py`) | Clean at 5 viewports (`dev-shots/layout_*.png`). In portrait, `pair` leaves the characters small; Engineer C should tune it for Big and Little. |
| Emoji lint on `src/games/*.js` | Clean. |
| Last drop to the map | About 2.6 s: 2.5 s celebration plus the 0.3 s wipe. |

## 10. Progress log

1. Read the specs and code; baseline build.
2. Removed the 5 games.
3. Art inlining and `art()`.
4. Chrome.
5. Pacing.
6. Drag engine and DropGame.
7. Mastery.
8. End of run and wipes.
9. Map and gear.
10. Lead addition: `WW`, the registry, `games/*.js` and `boot.js`, the example, the error boundary.
11. Choose ladder and mastery; Sorter, Puzzles and Color Sort onto DropGame.
12. 5-viewport audit and fixes.
13. Lead narrowing:
    - shell rules on the staying games
    - art bridge (aliases, art-set scenes, critter, vehicle, shelf)
    - DropGame hooks; `useLadder`
    - no filters on moving elements
    - example game on the real art
    - portrait host fix
    - test harness
    - `tier` ordering
    - samples-only exports
14. Full regression and hand-off.

## 11. Lead decisions (Dec 11)

1. **Level-up:** `UP_AFTER = 2`, the educator's rule: up after 2 clean runs in a row (at most 1 wrong try per round, no demo hand); down after a run where the demo hand was needed in every round. Engine and registry tests updated.
2. **Old backdrops:** the staying games keep `'old:<kind>'` for now. The lead decides the swap later.
3. **`#play=<id>`:** stays in production, ungated.
4. **Tier ordering:** kept. New games lead the map; old games follow.
5. **Timing constants:** `WARMUP_MS` 20 h and the 4 s stale-drag timeout are kept.

## 12. Engine changes after the hand-off (Dec 14)

These came out of building the last nine games. Sections 1 to 11 above describe the engine as it was on Dec 11.

**DropGame**
- **Wrong items.** An item that no target accepts (the other choices in a give game, the wrong-weather clothes in Dress Up) is a wrong *item*. Dropped on a target it is a wrong try, with its own ladder counted per round (not per item) and pointed at the right item:
  1. it slides back and the right item wiggles;
  2. the hand gives the right item once (this counts as help);
  3. the wrong items fade to 40% (`data-faded` on their `.ditem`); the targets do not fade.

  A game needs no code for this. `onWrong` still runs first, so the character can react (What Do I Want? tilts its head; Dress Up tries the thing on).
- **Which item the help shows.** Idle hop, idle hand, the first-round demo and the two-tap hand use the first tray item that has somewhere to go, wherever it sits in the tray. Games no longer need to keep the right item first.
- **Several targets for one item.** The glow and the magnet pick the nearest target that would take the item now, not the first in `targets` (two plates in Picnic for Two, the two wheel spots in Build It).
- **Small adjacent targets (Build It car).** A drop on a slot takes the first hit slot that *accepts* the item, and the magnet only looks at accepting slots, so slots that overlap are safe as long as each kind has one slot or identical twins (`PAIR` in `buildit.js`: wheels, bumpers). A thin part (bumper, exhaust, back light) is drawn thin, but its slot is grown to 27vmin by `hit()`, so the hit area is always at least 96 px. `buildit_test.py` drags every tray part onto its own outline (L1, L2, and the car at L4, L5 and L6, with 9 or 10 outlines side by side) and checks that it lands.
- **Build It levels (`PLAN` in `buildit.js`).** Six levels, one idea each: the anchor part (`ANCHOR`: body, or wall for the house) is given until L5 and missing only at L6; the odd part for the toolbox arrives alone at L5. To change a level, edit its `PLAN` entry and `levels=${N}`, then `PARTS` and `LEVELS` in `buildit_test.py`. Empty spots are drawn twice: the build's own faint ghost (its dashes are hidden by CSS) and a `.bi-empty` svg on top, whose dashes use `vector-effect:non-scaling-stroke` so they are 4 screen pixels at every size.
- **`onWrong` answers.** Besides a dragStart answer and `{ holdMs }`, it may return `{ quiet: true }`: the try is counted and the ladder runs, but no `oops` plays.
- **Round data may change during the round.** `round.items` is read again on every refill, so a game may reorder it (Dress Up's free wardrobe moves a swapped-out thing to the back, so things not seen yet come out first).

**Styles**
- The target-glow rule is `.near:not(g)`. The art set's scenes use `<g class="near">` for their front layer; the old `.near` rule scaled that layer by 1.06 in every art-set scene.
- Do not use `near`, `mid` or `far` as a class on anything inside a scene.

**Patterns the new games use** (copy from the named file)
- A character that walks to the rug and lies down at the end: `shapeshelf.js` (positions from a JS layout) and `tidyup.js` (`useNap`: measured when the round ends).
- Two kinds of round in one game, the second with its own backdrop: `tidyup.js` (room and pond rounds), after `wantit.js` (item and garden rounds). The round draws its backdrop in a `position: fixed; z-index: -2` layer.
- Something drawn over a fixed place of the backdrop (lamp light, pond water, a window): the backdrop is 1600 x 1000 with `xMidYMax slice`, so one backdrop unit is `--u: max(100vw / 1600, 100vh / 1000)` and a point (x, y) is at `left: calc(50vw + (x - 800) * var(--u))`, `bottom: calc((1000 - y) * var(--u))`. See `shadowmatch.css` and `tidyup.css`; `dressup.js` and `biglittle.js` use an overlay `<svg>` with the same viewBox instead.
- Food-shaped spots on a plate: `art(food, { shadow: '#d6cfe3' })`. The art set's `ghost: true` is too faint on a white dish.
- A thing the child can take off again: `dressup.js` (`unplace` from a tap zone over the worn thing).

**Tests**
- `ww_test.Session.solve_round` tries the tray items in turn and puts back any item no target glows for, so it also plays give games.
- A test that counts DOM nodes must ignore the copy of the item that the demo hand carries (`.hinthand .ghost`): scope selectors to `.dtray`.
