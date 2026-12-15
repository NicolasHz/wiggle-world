# Wiggle World: second review round and triage (Dec 14-15)

Asked for in `planning/findings-dec14.md` section 4. Two of the three reviews are done; this file is the triage.

| Review | Report | State |
|---|---|---|
| Toddler play-tester (a bot with toddler input: off-target taps, drags that fall short, a flat hand, idling, the back button by accident) | `planning/qa-r2-toddler.md`; the bot is `tests/engine/toddler_play.py` | Done. 25 games, a second seed on the 16 new ones, two free map sessions. |
| Child development and health (paediatric and early-education view) | `planning/qa-r2-pediatric.md` | Done. |
| Kids' UI designer, with mid-drag frames | | Not run yet. |
| Toddler education specialist, second pass | | Not run yet. The first pass is `planning/qa-r1-education.md`. |

Neither review found a P0. The toddler bot found no freeze, no error, and no way out of the app or into the grown-up panel.

## Owner finding: the dragged piece showed behind Shape Box's holes (findings-dec14, item 1)
Fixed in the engine, for every game. While a piece is held or glides, its tray layer rides above the scene (`liftTray` / `dropTray` in `src/app.js`, counted per tray); the back button and the hint hand stay above it. `tests/engine/drag_layer_test.py` passes for all 15 drag games at 1180x820, 820x1180 and 844x390 (45 checks) and runs in `tests/run_all.sh`.

## Fixed from the toddler play-test

| Id | What the bot showed | Change |
|---|---|---|
| T1 (P1) | After the 3 s hold opened the grown-up panel, lifting the finger clicked the backdrop and closed it at once (touch emulation). | Backdrop clicks are ignored for 0.7 s after the panel opens. |
| T3 (P1) | Birthday Cake: with five candles on, the bot kept tapping the cake; only the blow button moved things on (43 s with nothing happening). | With five candles on, a tap on the cake blows them out. |
| T4 (P1) | Shape Box, Color Train, Tidy Up: drops that fall short gave 0 to 1 rounds in 75 s; the demo hand at 10 s was what worked. A slow, aimed drag works, so the mechanism is sound. | Drops are more forgiving: glow and magnet reach 1.1 x the target's largest side (was 0.9 and 0.85). After two drops that reach nothing, the hand shows the move at once instead of after 10 s idle (it counts as help). |
| T5, T7, T8 (P2) | Taps on scenery did nothing visible in most games. | Every touch draws a small ring where the finger lands (not in Pop!, Finger Paint, Music Bars, which have their own). |
| T2 (P2) | With the panel open, two quick taps on "Game levels" wiped the saved levels. | The second tap must come at least a second after the first. |

Not changed: T6 (a Finger Paint tap leaves a small dot), T9 (Color Sort leaves stray balls on the lawn; no finale within 75 s), T10 (one tap on the back button leaves; the bot's accident rate is set high on purpose, and `ux.md` settled the button), T11 (choice games can be finished by elimination, by design).

## Fixed from the child-development review

| Id | Concern | Change |
|---|---|---|
| H1, H2 (P1) | No stopping point; the "next island" glow invites one more game every time. | **Rest cue:** after 4 finished games in one sitting the map turns to dusk, the moon and stars come out, the music stops and no island is pointed out. Nothing is locked. It clears after 20 minutes without play. Grown-up gear: on or off. (The educator's original "yawning mascot after 4 runs", built as a scene change.) |
| H7 (P1) | No calm or bedtime mode. | **Calm mode** in the gear: no music, no confetti, effects at half volume. |
| H6 (P1) | Sound levels uneven by about 10 dB; "oops" louder than "plunk". | Every effect and animal call is normalised to the same level; "oops" plays quieter than "plunk". |
| H5 (P1) | The lion's roar is synthesized and may startle. | The lion is out of Animal Sounds (real recordings only, as `educator.md` asks). |
| H8 (P1) | Confetti ignored the reduced-motion setting. | Fixed; the small star stays as the "done" sign. |
| H12 (P1) | Color Train and Color Sort could put red beside green. | Neither game pairs red with green now. |
| H9 (P1) | Nothing told parents how long, how often, or to play together. | README "For parents". |
| H10 (P1) | The app is wordless and gave the parent nothing to say. | Grown-up gear: "Things to say while playing", a few words and one thing to do for each of the 25 games. |
| H4 (P1) | Background music on by default, against `ux.md` 6.3; the reviewer recommends default off, map only. | **Not changed.** The person running this pass chose to keep it on (quiet on the map, quieter in games, silent in Music Bars and Animal Sounds, off in Calm mode and during the rest cue). NicolasHz decides. |

Not done: H3 (release the screen wake lock after 2 minutes idle) and the P2 list (H11, H13 to H27) in the report.

## Two game rules changed (the reviewers' E15 and E26 from round 1)
Both were "for the owner to decide" in `planning/qa-r1.md`. The person running this pass asked for both; NicolasHz can revert either in review.
- **Snack Time, level 4:** the round no longer ends by itself. The child gives as many pieces as the dots card shows and stops; after 2 s without a touch the friend eats. One piece too many is a quiet wrong try: it slides back and the card pulses. Levels 1 to 3 are unchanged (errorless).
- **Dress Up, levels 2 to 4:** the friend is three generous targets (head, body, feet). A thing dropped on the wrong part slides back and the right part lights up. Level 1 (with outlines) and the free wardrobe keep the whole friend as the target.

## Still open
- The owner's sound feedback (findings-dec14, item 3: the animals sound too real, the reaction sounds are not well put): he has not picked from his samples page yet. For that choice: seven of the animal calls in the repo are already baby-animal recordings (calf, foal, piglet, puppy, kitten, lamb, chick), the duck and the owl are still the old long recordings, and since his page was made every file has been normalised to one level. His "softer" and "toy-like" recipes can be applied to whichever he prefers.
- Build It: more car parts (`planning/backlog.md`). Not started.
- The UI designer's and the education specialist's second pass.
- A real iPad. The toddler bot and WebKit runs are not a child or a device.
