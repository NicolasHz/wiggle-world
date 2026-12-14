# Lead notes (main session)

## State, Dec 11 ~07:10 UTC
- Gate 1 passed: phase 1 committed on branch `rebuild` as 199e8a2 and pushed to origin/rebuild. `main` and the live site are unchanged (e4a344f).
- Full regression on 199e8a2 (07:25 UTC): smoke x3, play x2, engine 30/30, registry 27/27, hooks, choose 3/3 and example all pass, zero page errors.
- Decisions: `UP_AFTER = 2` (educator rule); old backdrops stay `'old:<kind>'`; `#play` kept; tier ordering kept.
- Harness: `tests/games/ww_test.py` reads `WW_ROOT` (default /home/claude/wiggle-world). Browser tests run under `flock /tmp/ww-chrome.lock` (2 CPU cores).
- Phase 2 running since 07:10 UTC. Common brief: `review/phase2-brief.md`.
  | Engineer | Agent id | Worktree / branch | Notes | Games |
  |---|---|---|---|---|
  | A | a9a3737f23f524eda | /home/claude/ww-a, r1-a | eng-a-notes.md | shapebox, colortrain, shapeshelf, shadowmatch, tidyup |
  | B | a9f778054dafd89c2 | /home/claude/ww-b, r1-b | eng-b-notes.md | pop, wantit, yummy, snack, picnic |
  | C | a6c1ee10f50e7f76a | /home/claude/ww-c, r1-c | eng-c-notes.md | musicbars, biglittle, fingerpaint, picpuzzle, buildit, dressup |
- Engineers do not commit. To integrate: copy `src/games/<id>.*` from each worktree into /home/claude/wiggle-world (branch rebuild), build, run every `tests/games/<id>_test.py` plus devtest/run_all.sh, then commit.
- Usage limits: agents stop with "5-hour limit". After the reset, resume each with SendMessage ("resume from your notes").

## Other agents (finished, resumable)
- Dev engineer (engine/shell): a0339e03448a98fa3. Its hand-off is `dev-notes.md`.
- Artist: a689b2798837f94c1.
- Educator: ae481effdece78727. UX: acc6e4ba4ebdad5f5. Both are resumed in phase 3 to write `qa-r1.md`.

## Pending
- Phase 3 review once the games land; phase 4 fix, regression, merge to main, update the preview artifact (slug d507dd5b-2960-49f8-927d-b745d598026c).
- Sound form (artifact 0ef7014c-1dd7-4f16-9f55-5cfd1a82ac3b, db doc picks/main): not submitted as of 00:05 UTC Dec 11.
- Lead decision later: move the staying games to the art-set scenes (drop `'old:'`)?

## Dec 11 13:25 UTC
- All three engineers stopped at the limit around 07:45 UTC (reset 11:50) and were idle until 13:25, when they were resumed.
- Done: shapebox (A), musicbars and biglittle (C). In progress: colortrain (A), pop (B, test debugging), fingerpaint (C).
- Next time a limit notification arrives, schedule send_later for the reset time plus 5 min, so the lead resumes all three right away.
- Engine fix for integration (engineer C's request): `replaces` must apply only when the new game is not hidden.

## Dec 11 13:30-13:45 UTC: lead engine and art changes (main repo, copied to all three worktrees)
- app.js: magnet only on open scene; onWrong(item, target, tries, el) + optional { holdMs }; MOVES.press without filter; a hidden game replaces nothing.
- art.js: bedroom `room` palettes plus scenes nursery (mint), hall (sky), studio (lemon), kidsroom (lilac). Check sheet: /tmp/leadart/rooms.png.
- Scene assignments: wantit hall + garden; shapebox bedroom; musicbars nursery; biglittle kidsroom; shapeshelf hall; shadowmatch playroom; fingerpaint studio; tidyup bedroom + pond; dressup nursery; pop meadow; yummy farm; snack kitchen; picnic picnic; colortrain meadow; picpuzzle meadow; buildit garage.
- Integrated into the main repo (not yet committed): shapebox, musicbars, biglittle. Integration log: review/lead-integ.log. Engine 30/30 passed with the changes.

## Dec 11 16:50-17:00 UTC (engineers paused, limit resets 18:20; send_later trig_01PRV5q8Tru4bFUGTDHqu9Ls fires 18:25 to resume them)
- Registry test fixed for real new games (devtest/registry_tests.py: tier-aware sort, relative order, island count from the normal map): 27/27.
- Integration on main (13:45-14:00): shapebox PASS, musicbars and biglittle tests pass, smoke ok.
- To pass on to A: the lead ran the Color Train two-clean-runs probe with no load at 16:55, wrong drop first exactly like the test, and it PASSES (lv 0 -> 1, streak 0; trace all 'right'). The earlier failure was most likely load: if a round runs past 10 s the idle hand fires, counts as help, and the run is not clean. Rerun the test before changing the game.

## Dec 11 17:06 UTC
- Engineers resumed at 17:03 (the user ran the resume trigger by hand; it still fires again at 18:25, so check they're running and do nothing if they are).
- Committed 6535972 on rebuild and pushed: shapebox, musicbars, biglittle, fingerpaint + engine fixes + room colours. Integration: smoke, registry 27/27 and all four game tests pass.
- Preview artifact of the rebuild: slug 06068b1a-882a-44ed-b452-acd37931e44f, https://claude.ai/artifact/1kA2PsvVEoJUn7RNkHsp4N (v 1797008765-d8d3). Republish after each integration.

## Dec 13 (weekly limit reset 07:00 UTC; engineers NOT restarted, owner asked for a hand-off instead)
- On Dec 11 at 18:30 UTC, all three engineers stopped at the WEEKLY limit (not the 5-hour one). Three Opus agents in parallel used the owner's weekly allowance in about 2 days.
- Integrated on rebuild Dec 13: colortrain, pop and picpuzzle. Tests on rebuild: registry 27/27 (the test now clicks shapebox instead of the replaced 'train'), colortrain PASS, pop all PASS, picpuzzle no FAIL, smoke 27 islands, zero page errors.
- In progress, copied in as hidden: wantit (B) and buildit (C).
- Harness fix (eng-b request 1): ww_test.open() seeds the level only when nothing is saved (no more sessionStorage flag).
- The owner asked for everything in the repo for a new session (Fable): HANDOFF.md, planning/ (docs and pictures, minus the Bimi Boo reference sheets), tests/ (portable paths).

## Dec 14 (new session, on a Mac, from HANDOFF.md alone; one session, no sub-agents)
- Set up: `npm install` needs `--registry https://registry.npmjs.org/` here; tests run from a `.venv` with playwright and pillow; Chrome found by `tests/engine/chrome.py`.
- Baseline run of `tests/run_all.sh` on the Dec 13 commit showed two silent failures the Dec 13 summary had missed: `play.py` crashed on the replaced "Shape Sorter", and `engine_tests.py` failed 2 mastery checks (it read `train`, the game is `colortrain`). Both were stale test data, not game bugs. Fixed, and `run_all.sh` now reports crashes and returns an exit code.
- Engine: wrong-item ladder (eng-b request 2), nearest-target glow and magnet, `onWrong` `{ quiet }`, `.near:not(g)` (the scenery's front layer had been scaled 6% by the glow rule). dev-notes.md section 12.
- Finished: wantit (workaround removed, unhidden), buildit (toolbox and portrait fit, unhidden).
- Built, in map order: yummy, shapeshelf, shadowmatch, snack, picnic, tidyup, dressup. Each with its test; screenshots in `tests/games/shots/` (not committed; rerun the test to get them).
- Found while testing Dress Up's free wardrobe: a swapped-out thing went straight back to the same tray spot, so the glasses and the scarf could never come out. Now it goes to the back of the wardrobe; a test covers it.
- Not done: phase 3 review (`planning/qa-r1.md`), real-iPad test, deleting the replaced legacy games, README game list. Nothing committed or pushed (the session had no instruction to commit). Details: HANDOFF.md sections 5 to 9.

## Dec 14, later: phase 3 review (branch `r1-review`, on top of PR #1)
- PR #1 (fork `franco-holzman-globallogic/wiggle-world`, branch `rebuild` -> `NicolasHz:rebuild`) holds the Dec 14 build work.
- Review: two independent reviewer agents (education, UX), read-only, from one contact sheet per game (`planning/pictures/qa-r1/`: every level at 1180x820, payoffs, portrait, phone landscape) and the sources. Outputs `qa-r1-education.md`, `qa-r1-ux.md`; triage in `qa-r1.md`.
- Fixed from the review: celebration star moved to the top band and shrunk; Shadow Match light pools; Picture Puzzle look-alike objects and critter pairs; Build It panel, pulse, fit and odd parts; pale doors; plate spots; snowflakes in the Dress Up door; Picnic rest point; Tidy Up net; Pop! 96 px floor.
- README game list is the new one.
- Not done: the owner's decisions in qa-r1.md, real-iPad test, deleting the replaced legacy games (left for the owner: it removes about a third of `app.js` and the `#play` routes to the old games).
