# Phase 2 brief: building the Release 1 games

You are one of three game engineers building the 16 Release 1 games of Wiggle World. Wiggle World is a wordless, offline web app of games for toddlers aged 2 to 2.5, played on an iPad. A real 2.5-year-old will play what you build. The lead (the main session) reviews and integrates your work. The lead is the only one who commits.

## Read first, in this order
1. This file.
2. `planning/release1-plan.md`. It holds your games' cards, the definition of done (10 points) and the map order. Where a card and educator.md differ, the card wins.
3. `planning/dev-notes.md` sections 2 to 5: the engine API on `window.WW`, mastery, "How to add a game", and the layout template.
4. `planning/educator.md`: the section 3 and section 6 entries for your games (full specs), plus the developer rules.
5. `planning/ux.md`: "Addendum: benchmark measurements" for sizes, and section 5 for motion, sound and palette.
6. `planning/art-manifest.md`. These are the only art names you may use. Check the art itself with `art(name)`, `critter(kind, opts)`, `vehicle(name)` and `artScene(kind)`.
7. `src/games/_example.js` and `tests/games/_example_test.py` in your worktree.

`planning/bimiboo-mechanics.md` describes the mechanics of a commercial toddler app. Use it for mechanics only. Never copy its characters, artwork, scenes or screen compositions.

## Where you work
- **Your worktree:** `/home/claude/ww-<letter>` is a full copy of the repo at the reviewed `rebuild` commit. Work only there. Never touch `/home/claude/wiggle-world` or another engineer's worktree.
- **Files you may create or edit:**
  - `src/games/<id>.js` and `src/games/<id>.css`, for your own games only
  - `tests/games/<id>_test.py`, for your own games only
  - your log, `planning/eng-<letter>-notes.md`
  - screenshots in `planning/pictures/games/`, each file name starting with your game id
- **Do not edit anything else:** not `src/app.js`, `src/style.css`, `src/art.js`, `src/data.js`, `tools/`, `README.md` or `ww_test.py`. `docs/` is build output and is fine to rebuild.
- **When the engine or the art lacks something:** work around it inside your game file (your own small component, your own CSS). Then add the request to your notes under "Requests for the lead": what is missing, why, and which game needs it.
- **Git:** do not run commit, push, branch, worktree, checkout or reset. The lead integrates your files.

## Build and test
- **Build:** `cd /home/claude/ww-<letter> && python3 tools/build.py`. The output lists the game files it inlined.
- **Test:** `cd planning/tests && WW_ROOT=/home/claude/ww-<letter> flock /tmp/ww-chrome.lock python3 <id>_test.py`.
  - `WW_ROOT` points the harness at your worktree's build.
  - `flock` runs one browser test at a time across the three engineers. The machine has 2 CPU cores, and parallel browsers make timings flaky. The lock also covers quick probe scripts: wrap any Playwright script in it.
- **If a test fails once with a timing symptom** (an item not placed in time, a missed glow), rerun it once before debugging.
- **Syntax check:** `node -e "new Function(require('fs').readFileSync('src/games/<id>.js','utf8'))"`.
- **Lint:** `grep -P '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' src/games/<id>.js` prints nothing.
- **Viewing a game:** open `docs/index.html#play=<id>` through the harness.

## Ids and what each game replaces
Every Release 1 game gets a new id and lists the old games it supersedes in `replaces`. Those old games then leave the map, but their code stays. Set `order` to the game's educator.md name.

| Game | id | replaces |
|---|---|---|
| Pop! | `pop` | `['balloons', 'bubbles']` |
| What Do I Want? | `wantit` | `['feed', 'find']` |
| Shape Box | `shapebox` | `['sorter']` |
| Color Train | `colortrain` | `['train']` |
| Music Bars | `musicbars` | `['music']` |
| Yummy! | `yummy` | `['eats']` |
| Big and Little | `biglittle` | none |
| Shape Shelf | `shapeshelf` | `['shapehunt']` |
| Shadow Match | `shadowmatch` | `['shadow']` |
| Finger Paint | `fingerpaint` | `['paint']` |
| Snack Time | `snack` | `['count', 'feedn']` |
| Tidy Up | `tidyup` | `['tidy']` |
| Picture Puzzle | `picpuzzle` | `['puzzle']` |
| Build It | `buildit` | `['house', 'vehicles']` |
| Dress Up | `dressup` | `['dress']` |
| Picnic for Two | `picnic` | none |

Keep `hidden: true` while a game is being built. Switch it to `hidden: false` once the game meets the definition of done.

## Non-negotiables (release1-plan.md "Definition of done" has the full list)
- **No words or emoji:** no text, no numerals and no emoji anywhere on screen. Every picture comes from the art set. Do not draw new characters with the old app drawings (`Blob`, `Critter`, `THINGS`). `Shape` is fine for shape pieces and holes.
- **One control:** the engine's back button is the only on-screen control. No titles, stars, progress dots or extra buttons. The exceptions are the toys' own controls in their cards: Music Bars' star button and Finger Paint's paint pots and bin.
- **Engine first:** use DropGame wherever the card's mechanic fits. Use `useRun`, `useLadder`, `useIdleHint` and `dragStart` for tap games and custom drags.
- **Toddler-proof:** level 1 must be winnable by a 2-year-old on the first try. Each level adds exactly one idea. Wrong tries are gentle and never punish. Payoffs fit inside the 2.5 s pause.
- **Sizes:** draggables 22vmin (96 px floor), targets at least 26vmin, main character about 50vmin. Nothing interactive within 48 px of the bottom edge or in the 112 x 112 px top-left corner.
- **Sound and performance:** engine samples only (`sfx`, `playSfx`, `xylo`, `playRec`). No CSS `filter` or blur on anything that moves.
- **Island picture:** a `mini` that shows the game's own scene, character and props in miniature.
- **Look:** the art set's flat, outlined style. Scenes stay pale; touchable things carry the colour.

## How to work
- Build your games in the order your prompt gives. Finish one game completely (definition of done, play-through passing, screenshots reviewed) before starting the next. That way a restart never leaves several half-built games.
- After each game, look at your own screenshots: L1 and the top level at 1180x820, 820x1180 and 844x390. Check them the way a toddler's parent would. Is the task obvious with no words? Is everything big enough? Is anything cut off or overlapping?
- **Keep `planning/eng-<letter>-notes.md` current.** For each game, record:
  - status (not started, building, testing, done)
  - what is left
  - test results
  - known issues
  Update it after every meaningful step, so a restarted session can resume from it alone.
- If you hit a usage or context limit, the notes are how you continue. Before a long step, write down where you are.

## Final report (your last message)
Keep it short. For each game:
- done or not
- the test result line
- known issues

Then list your requests for the lead.
