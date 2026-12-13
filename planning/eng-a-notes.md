# Engineer A notes (Wiggle World Release 1)

Worktree: /home/claude/ww-a. Build: `cd /home/claude/ww-a && python3 tools/build.py`.
Test: `cd planning/tests && WW_ROOT=/home/claude/ww-a flock /tmp/ww-chrome.lock python3 <id>_test.py`.
Scratch probes (not deliverables) live in /tmp/wwa: art.py (render art snippets), shot.py (game screenshots: `python3 shot.py
GAME LEVEL0 ipadL,ipadP,phoneL [place=N] [done]`), wrong.py / wrong2.py (wrong-drop reaction), map.py (home map).

## Where I am
- Shape Box: DONE.
- Color Train: DONE in code (hidden: false). colortrain_test.py RESULT: PASS (rerun under the lock, no game change).
  Final confirmation run of shapebox_test + colortrain_test on the lead's new app.js/art.js is in progress (/tmp/wwa/final2.sh).
- Next: Shape Shelf (game 3), scene 'hall'. Design below in "Shape Shelf plan".

## Lead update (Dec 11, after the usage reset)
- New src/app.js + src/art.js copied into ww-a by the lead: rebuild before testing. DropGame magnet now only helps drops on
  open scene (a drop inside a wrong target is always wrong). onWrong(item, target, tries, el) may return { holdMs }.
  MOVES.press has no filter. A hidden game no longer removes its `replaces` games from the map.
- Scenes: Shape Box 'bedroom' (unchanged); Shape Shelf 'hall' (sky-blue room); Shadow Match 'playroom' (lilac night room);
  Tidy Up bedroom rounds 'bedroom', pond rounds 'pond'. Each island `mini` must match its scene (Shape Box needs no change).

## Design decisions (so a restart keeps them)
- Targets drawn inside one art drawing (shape box holes, shelf cubbies) are SVG `<g>` elements with `ref=tref(key)`; each holds a
  transparent hit rect, the art's `slot.glow()` shown only on `.near` (default ring disabled), a copy of the hole
  (`slot.view()`), a box-colour patch shown only on `[data-faded]`, and the placed piece via `artG`. `transform-box:fill-box`
  so the engine's wiggle/squish boops turn around the hole centre.
- IMPORTANT (found by the wrong-drop check): DropGame's magnet accepts a drop within 0.85 x the right target's LARGEST side.
  Targets that sit close together (shape box holes: 112-unit pitch) must keep their largest side under pitch/0.85, or a drop
  on the neighbour is pulled into the right one. Shape Box hit areas: 112 x 124 units.
- Each game sizes its composite with a small `useFit` (ResizeObserver on the targets zone) so overlays line up with the art.
- `at(vnode, x, y, w, h)` = `h(v.type, {...v.props, x, y, width, height})` places an art `<svg>` inside my own svg (minis).
- Engine Confetti boops `.stage .blob/.critter` svgs: put my own payoff animations on wrapper divs, never on those svgs.
- Tidy Up alternation (bedroom DropGame vs custom pond rounds in one 3-round run) is the hard part: decide at game 5.

## Games

| # | Game | id | Status | Left | Tests | Known issues |
|---|---|---|---|---|---|---|
| 1 | Shape Box | shapebox | done (hidden: false) | - | shapebox_test.py: RESULT: PASS (L1-L4 at 1180x820 and 390x844, two-runs level-up, wrong-drop ladder, payoff; 0 page errors) | see below |
| 2 | Color Train | colortrain | done (hidden: false) | - | colortrain_test.py: RESULT: PASS (L1-L4 at 1180x820 and 390x844, two-runs level-up, colours per level, plain riders on L1-L2, look-alike pair on L4, wrong-drop ladder, iPad-portrait wagons >= 26vmin, payoff; 0 page errors) | see below |
| 3 | Shape Shelf | shapeshelf | not started | all | - | - |
| 4 | Shadow Match | shadowmatch | not started | all | - | - |
| 5 | Tidy Up (+ Pond) | tidyup | not started | all | - | - |

### Shape Box (shapebox) details
- Files: src/games/shapebox.js, shapebox.css; tests/games/shapebox_test.py; shots shapebox-L1/L4-{ipadL,ipadP,phoneL}.png, shapebox-payoff-ipadL.png.
- Scene bedroom; ART.shapeBox holes on the box front are the targets; a yellow Wiggle holds the lid up with its head and hops
  when a piece lands; payoff: the flat lid folds away, the art's open lid unfolds, the Wiggle jumps out and waves (+ boing).
- Levels: L1 circle+square; L2 +triangle; L3 3 pieces incl. star or heart; L4 4 holes, one piece colour. Hole order changes every round.
- Known issues: phone landscape (844x390) is height-limited: hole hit areas ~97 px (24.8vmin). iPad portrait L4: 4 holes span
  the full width; hit areas 26.1vmin (just over). Drawn holes are a bit smaller than the 22vmin pieces at L4 in portrait.

### Color Train (colortrain) details
- Files: src/games/colortrain.js, colortrain.css; tests/games/colortrain_test.py; shots colortrain-L1/L4-{ipadL,ipadP,phoneL}.png, colortrain-payoff-ipadL.png.
- Scene meadow; grey engine (vehicles.train recoloured, so no rider colour matches it); wagons (art `wagon`) are the targets,
  2 riders each; riders peek over the wagon edge (drawn behind the wagon side) and hop in; train rolls in from the left each
  round; payoff: steam puffs, whistle (vehicleSnd.train), riders cheer (mood open), the train drives off to the right.
- Levels: L1 2 wagons of red/blue/yellow/green, 4 plain riders (one look per round); L2 3 wagons, 6 riders; L3 riders with
  different ears and faces; L4 red+pink or blue+purple plus one other.
- Portrait: wagons keep 26vmin; when the train is wider than the screen the engine runs off the right edge (cab visible).
- Known issues: none open. The level-up check failed twice under heavy lock contention (idle hand counted as help when rounds
  ran long); passes when run normally (lead confirmed). The train whistle sample is 2.25 s, so it ends ~50 ms into the next round.

## Shape Shelf plan (game 3, scene 'hall')
- No DropGame Host: Kitty is drawn in my Scene so Kitty, the shelf and the L5 bed share one JS layout.
- Landscape: Kitty standing on the floor at the left (45-50vmin), the shelf (art `shelf`, standing on the floor) to her right,
  L5 bed on the floor right of the shelf. Portrait: Kitty stands on top of the shelf (left end); L5 bed on top of the shelf (right end).
- Cubby targets = SVG <g> per slot (same pattern as Shape Box): hit rect = the compartment 120 x 136 units (glow radius
  0.9 x 136 = 122 < 124 pitch). Bed target = HTML div with a ring around the bed body.
- Levels (0-based): 0 circle+square, ball+gift; 1 +triangle, ball+gift+watermelon; 2 3 cubbies, 5 objects (two cubbies
  take two); 3 +star, 6 objects (2,2,1,1); 4 three random cubbies + bed, 5 objects + teddy (4 targets, 6 items).
- Two objects in one cubby: the earlier one peeks behind (offset up-left, scaled .84), the newest fills the outline.
- Payoff: Kitty (waiting -> happy) jumps down onto the rug in the middle and lies down sleepy.
- Mini: shelf with a ball in the round cubby, Kitty beside it.

## Requests for the lead
(none yet)
