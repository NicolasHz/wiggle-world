# Wiggle World: hand-off (Dec 13, 2026)

Read this first. It is everything a new session needs to continue the rebuild without the earlier chat.

## 1. What this is
Wiggle World is a wordless, offline web app of small games for toddlers aged 2 to 2.5. It runs on an iPad, installed to the home screen. The owner is a frontend developer, and his 2.5-year-old is the player.

- **Live site:** https://nicolashz.github.io/wiggle-world/, served by GitHub Pages from `main` → `/docs`. It is the old version.
- **Rebuild:** new engine, new art and the "Release 1" games. It lives on the branch **`rebuild`** (this branch). `main` stays untouched until Release 1 is finished and tested; then `rebuild` is merged into `main`.

## 2. The owner's requirements (settled; don't reopen them)
- **Bimi Boo as the benchmark.** Navigation as easy as Bimi Boo's toddler apps: a child alone can pick a game and go back. Use the same *kinds* of games and mechanics, with **original characters and art only**. Never copy Bimi Boo's characters, artwork or screen compositions. The look should feel *like* Super Simple Songs (friendly, round, bright) without using their characters.
- **No voice.** The owner rejected every synthetic voice. Sound is short recorded samples (GPL, from GCompris/TuxPaint; see `assets/sfx/README`). Voice clips exist in `assets/voice/` but ship only with `WW_VOICE=1`; the default build has none.
- **No reading.** No text, numerals or emoji on screen. The art set draws everything.
- **2D only:** Preact + htm + SVG, no bundler.
- **The live site changes only when the rebuild is fully tested.**
- **Sound choices are pending.** The owner was given a sound-choice form (a claude.ai artifact) and hasn't submitted picks yet. Until he does, the shipped defaults stand: Pop B, Snap B, Hooray E, Oops B, Xylophone B, Wiggle B, Chomp B.

## 3. Repo map
| Path | What |
|---|---|
| `src/app.js` | Engine and shell: drag engine, `DropGame`, wrong-try ladder, idle help, pacing, mastery, finale, island map, grown-up gear, the legacy games, `window.WW` API |
| `src/art.js` | The art set (`ART`): 163 objects, 16 critter kinds × 5 moods × 2 sizes with wearable clothes, builds (car, truck, train, boat, house), scenes. Source parts in `planning/art-tools/parts/`, joined by `planning/art-tools/build.sh` |
| `src/games/<id>.js` + `.css` | One file pair per new game, registered with `WW.registerGame`. `_example.js` is the template (hidden) |
| `src/boot.js`, `src/data.js`, `src/style.css` | Final render; legacy game data; shared styles |
| `tools/build.py` | Inlines everything (libraries, art, games, sounds) into `docs/index.html`, and versions `docs/sw.js` |
| `docs/` | Build output plus PWA files. On `main` this is the live site |
| `assets/` | Sound samples, animal recordings, (unused) voice clips |
| `planning/` | Plans, reviews, specs, progress notes; table below |
| `planning/pictures/` | `art/` (final art sheets), `games/` (new games' screenshots), `engine/` (engine and layout audits), `ux-review/` and `old-version/` (the old version, as reviewed) |
| `planning/pictures.zip` | The same 620 pictures in one file (23 MB), to download or upload in one go. Unzip inside `planning/` |
| `tests/` | `engine/` (engine, registry, smoke, play-through, hooks, audit), `games/` (`ww_test.py` harness + one test per game), `run_all.sh` |

### Planning documents (read in this order)
1. `planning/release1-plan.md`: the Release 1 plan. 16 games, a card per game (scene, cast, layout, levels, payoff, art, island picture), the 10-point definition of done, map order. **The cards win over everything else.**
2. `planning/dev-notes.md`: the engine and shell hand-off. Engine API on `window.WW`, mastery, "How to add a game", layout templates, decisions (section 11).
3. `planning/educator.md`: the toddler-education review. Verdict on the old games, the new 35-game list, rules for developers (section 4), map order and releases (section 5), Bimi Boo mechanic coverage (section 6).
4. `planning/ux.md`: the kids'-UX review. Navigation, game-screen, motion and sound specs, plus "Addendum: benchmark measurements" (all sizes).
5. `planning/art-manifest.md`: every art name, and which art each Release 1 game uses. Use only these names.
6. `planning/phase2-brief.md`: the brief the game engineers worked from (rules, ids, `replaces`, how to test).
7. `planning/eng-a-notes.md`, `eng-b-notes.md`, `eng-c-notes.md`: per-engineer progress logs, including "Requests for the lead".
8. `planning/lead-notes.md`: the coordinator's running log.
9. `planning/bimiboo-mechanics.md`: a text catalogue of the owner's Bimi Boo screenshots. Mechanics only. The screenshots themselves are not in this repo (copyrighted; this repo is public).

Paths inside these docs were rewritten to repo paths. `/home/claude/ww-a`, `ww-b` and `ww-c` were the engineers' temporary worktrees; their work is all in this branch now.

## 4. Build, run, test
```bash
npm install                      # preact + htm into node_modules (the build reads them)
python3 tools/build.py           # → docs/index.html (single file) + docs/sw.js
python3 -m http.server -d docs 8080
# open http://localhost:8080/            the island map
# open http://localhost:8080/#play=pop   one game directly (dev route; works for hidden games)
```
- **Tests:** Python Playwright driving Chrome with touch (`pip install playwright`; Chrome at `/usr/bin/google-chrome`, or set `CHROME`). The repo root is found from the test's location, or set `WW_ROOT`.
  - `bash tests/run_all.sh` runs the full regression (log in `/tmp/ww-regression.log`).
  - `cd tests/games && python3 pop_test.py` runs one game.
- **Run browser tests one at a time.** On a 2-CPU machine, parallel browsers make timing-based checks flaky. The earlier setup serialized them with `flock /tmp/ww-chrome.lock`.
- Islands animate, so tests click them via `locator.evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")`.
- **Grown-up gear:** hold the top-right corner for 3 s. It holds mute, level resets and the build stamp.

## 5. Status of Release 1 (Dec 13)
The map order and engineer assignment come from `planning/release1-plan.md`. "Done" means it met the definition of done and passed its play-through test in the engineer's worktree. "Integrated" means its test passed again on `rebuild`.

**7 of 16 are done and integrated; 2 are in progress; 7 are not started.** The last full check on `rebuild` (Dec 13) found zero page errors:
- registry 27/27
- smoke: 27 islands
- every integrated game's test passed

| # | Game | id | Status | Replaces |
|---|---|---|---|---|
| 1 | Pop! | `pop` | Done, integrated | balloons, bubbles |
| 2 | What Do I Want? | `wantit` | **In progress**, `hidden: true`. Item rounds work; see eng-b notes and request 2 | feed, find |
| 3 | Shape Box | `shapebox` | Done, integrated | sorter |
| 4 | Color Train | `colortrain` | Done, integrated | train |
| 5 | Music Bars | `musicbars` | Done, integrated | music |
| 6 | Yummy! | `yummy` | Not started | eats |
| 7 | Big and Little | `biglittle` | Done, integrated | – |
| 8 | Shape Shelf | `shapeshelf` | Not started | shapehunt |
| 9 | Shadow Match | `shadowmatch` | Not started | shadow |
| 10 | Finger Paint | `fingerpaint` | Done, integrated | paint |
| 11 | Snack Time | `snack` | Not started | count, feedn |
| 12 | Tidy Up (+ Pond Clean-up rounds) | `tidyup` | Not started | tidy |
| 13 | Picture Puzzle | `picpuzzle` | Done, integrated | puzzle |
| 14 | Build It | `buildit` | **In progress**, `hidden: true` (test written) | house, vehicles |
| 15 | Dress Up | `dressup` | Not started | dress |
| 16 | Picnic for Two | `picnic` | Not started | – |

- **What the map shows:** the new games lead the map in this order. After them come the legacy games that have no replacement yet. When a new game becomes visible (`hidden: false`), the games in its `replaces` leave the map; their code stays in `app.js`.
- **Legacy games that stay after Release 1:** Peekaboo, Animal Sounds, Bear Family, Bath Time, Grow a Flower, Birthday Cake, My Face, Color Sort, Day and Night. Their replacements come in Releases 2 and 3 (`planning/educator.md` section 5).
- **Already removed:** Shapes, Colors, Big and Small, Feelings, Stop and Go. Find the Animal goes when What Do I Want? lands.

## 6. Decisions made along the way
- **Mastery:** 3 rounds per run. A game moves up one level after **2 clean runs in a row** (at most 1 wrong try per round, no demo hand), and down one level after a run where the hand was needed every round (`UP_AFTER = 2`, educator rule).
- **Pacing:** `PACE` constants, e.g. a 2.5 s pause between rounds. After the last round, a short finale (poppable balloons), then an automatic return to the map, which centres the next island.
- **Chrome:** a single back button, an arrow in a rounded square with an 88 px hit area. It is ignored for 600 ms after entering a game and during a drag. No titles, stars or progress dots.
- **Sizes** (ux.md addendum): draggables 22vmin (96 px floor), targets at least 26vmin, main character about 50vmin. Nothing interactive in the bottom 48 px or the 112×112 px top-left corner.
- **Room scenes** (lead, Dec 11): the bedroom comes in five colours, so indoor games don't share one room: `bedroom` (peach), `nursery` (mint), `hall` (sky), `studio` (lemon), `kidsroom` (lilac), and `playroom` (lilac at night). Assignments:

  | Game | Scene |
  |---|---|
  | What Do I Want? | hall + garden |
  | Shape Box | bedroom |
  | Music Bars | nursery |
  | Big and Little | kidsroom |
  | Shape Shelf | hall |
  | Shadow Match | playroom |
  | Finger Paint | studio |
  | Tidy Up | bedroom + pond |
  | Dress Up | nursery |
  | Pop!, Color Train, Picture Puzzle | meadow |
  | Yummy! | farm |
  | Snack Time | kitchen |
  | Picnic for Two | picnic |
  | Build It | garage |
- **Engine changes** (lead, Dec 11):
  - The DropGame magnet helps only drops on open scene; a drop on a wrong target is always a wrong try.
  - `onWrong(item, target, tries, el)` may return `{ holdMs }` to delay the ladder.
  - The press animation uses no CSS filter.
  - A hidden game replaces nothing.
- **Kept as is:** legacy games keep their old backdrops (`'old:<kind>'`). The `#play=<id>` route stays in production. New games lead the map (tier 0), legacy games follow (tier 1).
- **Never draw again:** the old Shape Hunt composition (snowy hill, pines, crate, striped ball, decorated tree) was too close to a Bimi Boo screen.

## 7. Open engineering items
1. **Engine: wrong *item* in "give" layouts** (eng-b request 2). The ladder assumes "right item, wrong target". In give games (What Do I Want?, later Yummy! and Snack Time), a wrong item has no valid target. Step 1 wiggles nothing, the step-2 hand is null, step 3 fades the friend, and idle help always uses the first tray item. `wantit.js` works around this locally. Fix it in `DropGame` before building Yummy! and Snack Time.
2. **Test harness** (eng-b request 1): `again()` sometimes re-applied the forced start level after a reload. It is now seeded only when nothing is saved (`tests/games/ww_test.py`). Recheck the level-up checks in every game test.
3. **To review in Phase 3:**
   - Big and Little's little items are drawn at 0.56 scale (the hit area stays at least 96 px). Check they read well on phone landscape.
   - Color Train's wagons in portrait.
   - Pop! level 4 has small balloons at 88 px on phone portrait, under the 96 px floor; decide whether the floor applies to Pop!'s "small" balloons.
4. Every game's `mini` (island picture) must match its scene.

## 8. How to continue
The plan has four phases (`planning/release1-plan.md`):
1. **Engine and art.** Done.
2. **Build the 16 games.** 9 are done or in progress (section 5). Each game is one file pair in `src/games/`, following its card, the definition of done and `planning/phase2-brief.md`, with a play-through test in `tests/games/<id>_test.py`. Copy `_example.js` and the done games for patterns: `shapebox` and `colortrain` are DropGame sorting, `pop` is a tap game, `picpuzzle` uses the assemble layout, `biglittle` the pair layout.
3. **Review.** A toddler-education review and a kids'-UX review of all 16 games against `educator.md` and `ux.md`, written to `planning/qa-r1.md`.
4. **Fix and ship.** Fix what the review finds, run the full regression at 5 viewports, merge `rebuild` → `main` (that updates the live site), and update the README.

**Lesson on cost:** running three Opus agents in parallel used the owner's whole weekly Claude allowance in about two days, which also blocked his own use. Work in fewer, longer sessions, or one game at a time. Keep progress notes so a stopped session can resume.

**Integration routine used so far:**
- build;
- syntax-check each game file;
- check each game file for emoji, CSS filters and network calls;
- run that game's test plus `tests/engine/registry_tests.py` and `smoke.py`;
- commit on `rebuild` with a message describing the games.
