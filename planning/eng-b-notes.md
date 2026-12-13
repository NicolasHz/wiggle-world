# Engineer B notes (Wiggle World Release 1)

Worktree: /home/claude/ww-b
Build: `cd /home/claude/ww-b && python3 tools/build.py`
Test: `cd planning/tests && WW_ROOT=/home/claude/ww-b flock /tmp/ww-chrome.lock python3 <id>_test.py`

## Where I am
- Read all docs (brief, plan, dev-notes 2-5, educator, ux addendum + s5/6, art manifest, example). Scratch probes live in /tmp/engb/ (probe_art.py renders art names to a sheet).
- Pop!: pop.js, pop.css and tests/pop_test.py written; probes at 4 viewports look right. pop_test.py runs 1 and 2 (logs /tmp/engb/pop_test_run1.log, run2.log):
  every level at 1180x820 and 390x844 PASS, miss ripple PASS, idle hand PASS, idle-help-not-clean PASS, 0 page errors.
  Only "two clean runs in a row" FAILed in runs 1-2 (record stayed lv 0 streak 1 = stored streak was 0 when run 2 started),
  but it PASSes in /tmp/engb/dbg_again.py (twice) and in the full instrumented run 3 (storage after the reload keeps streak 1,
  run 2 -> lv 1 streak 0). Not reproducible with the same game code: treated as an environment/storage race on reload.
  The check now prints the record right after the reload, so a future failure shows where the streak went.
  Island picture enlarged (balloons fill ~80% of its height); needs a rebuild + map screenshot once the game is unhidden.
  Still to do for Pop!: that check, review the 6 screenshots (tests/shots/pop-*), check the island picture, then hidden:false.
- Next game after Pop!: What Do I Want? (design notes below).
- The browser lock is often held by other engineers for minutes: run tests in the background and wait.

## Lead updates (Dec 11, received mid-Pop!/wantit)
- New src/app.js + src/art.js copied into ww-b by the lead: rebuild before testing.
  1. DropGame magnet only helps drops on open scene; a drop inside a wrong target is always a wrong try.
  2. onWrong(item, target, tries, el): el = dragged element; may return { holdMs } (alone or with rest) to delay the ladder's wiggle + hand.
  3. MOVES.press has no filter any more. 4. A hidden game no longer removes its `replaces` games from the map.
  5. New room scenes (bedroom geometry, other colours): nursery (mint), hall (sky blue), studio (lemon), kidsroom (lilac).
     Mine: Pop! 'meadow'; What Do I Want? item rounds 'hall', garden rounds 'garden'; Yummy! 'farm'; Snack Time 'kitchen';
     Picnic 'picnic'. Each island `mini` must match its scene.

## Design decisions (so a restart keeps them)
- Pop!: custom tap game on useRun({levels:4}) + useLadder. A run = 3 rounds x 5 pops; rounds flow continuously (no pause):
  after pops 5 and 10 the landed Wiggles cheer + yay; after 15 all cheer, confetti, run ends via run.roundDone().
  Balloons rise by CSS animation (translateY to -100vh-100%) from behind a foreground hill (stage SVG, opaque, taps on it = ripple).
  Lanes keep balloons apart; left edge >= 120 px so nothing passes under the back button. L1 4 big (13.5 s), L2 6 normal (9.5 s),
  L3 every 3rd floater is a bubble whose fruit arcs into a basket on the hill, L4 every 2nd balloon small and 1.47x faster.
  Idle: 5 s a balloon wiggles; 10 s it pauses and the hand taps it (run.help(), max 3/round). First-round demo at 1.9 s, not counted.

## Games (build order)
| # | Game | id | Status | Left | Test result |
|---|---|---|---|---|---|
| 1 | Pop! | pop | testing: confirmation run 6 after the workspace restart (log /tmp/engb/pop_test_run6.log) | mark done when run 6 passes | run 5 (new engine, hash-route level-up check): 14/14 PASS, exit 0, 0 page errors (completed before the restart) |
| 2 | What Do I Want? | wantit | not started | all | - |
| 3 | Yummy! | yummy | not started | all | - |
| 4 | Snack Time | snack | not started | all | - |
| 5 | Picnic for Two | picnic | not started | all | - |

## Known issues
(none yet)

## Requests for the lead
1. **ww_test.Session.again() reload race (harness, all games):** after `again()` the saved record sometimes reads streak 0 straight
   after the reload (the init script's forced start level seems to be re-applied, i.e. its sessionStorage flag is lost), so a
   "two clean runs move the level up" check fails at random (pop_test: 3 of 8 runs, never with the same steps in-page).
   _example_test.py uses the same flow. My tests reopen the game through the shell's #play hash route instead (no reload) and
   check localStorage directly. Suggest: make the forced level a one-shot keyed on something that survives navigation (or
   only write it when `ww-mastery` is absent). Needs: every engineer's level-up check.
2. **DropGame in "give" games (What Do I Want?, and the same will apply to Yummy!/Snack Time wrong items):** the ladder is per item
   and built for "right item, wrong target". When the *item* is wrong there is no valid target, so step 1 wiggles nothing,
   step 2's hand is null (and run.help() is never counted), and step 3 fades the friend (the only target) instead of the wrong
   choices. Also the idle hop/hand and first demo always use the first tray item. My workaround (wantit.js): right item is
   items[0] with a CSS `order` to place it; a per-round ladder in onWrong + my Scene (tilt + bubble pulse, own HintHand on the
   2nd wrong try, data-faded on wrong choices on the 3rd); `.want-who[data-faded]{opacity:1}`. Engine ask: a round option such
   as `ladder: 'round'` with a `rightItem(round)` hook so the hand/fade/idle help target the right item, and run.help() counts.
