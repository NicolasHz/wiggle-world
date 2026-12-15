# Wiggle World: second review round and triage (Dec 14-15)

Asked for in `planning/findings-dec14.md` section 4. All three reviews are done, and a child-development review on top; this file is the triage.

| Review | Report | State |
|---|---|---|
| Toddler play-tester (a bot with toddler input: off-target taps, drags that fall short, a flat hand, idling, the back button by accident) | `planning/qa-r2-toddler.md`; the bot is `tests/engine/toddler_play.py` | Done. 25 games, a second seed on the 16 new ones, two free map sessions. |
| Child development and health (paediatric and early-education view) | `planning/qa-r2-pediatric.md` | Done. |
| Kids' UI designer, with mid-drag frames | `planning/qa-r2-ux.md`; contact sheets in `planning/pictures/qa-r2-ux/` | Done. 0 P0, 6 P1, 16 P2. |
| Toddler education specialist, second pass | `planning/qa-r2-education.md` | Done. 0 P0, 5 P1, 32 P2. |

No review found a P0. The toddler bot found no freeze, no error, and no way out of the app or into the grown-up panel.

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

Not done: the P2 list (H11, H13 to H27) in the report. H3 is done (see "Other").

## Two game rules changed (the reviewers' E15 and E26 from round 1)
Both were "for the owner to decide" in `planning/qa-r1.md`. The person running this pass asked for both; NicolasHz can revert either in review.
- **Snack Time, level 4:** the round no longer ends by itself. The child gives as many pieces as the dots card shows and stops; after 2 s without a touch the friend eats. One piece too many is a quiet wrong try: it slides back and the card pulses. Levels 1 to 3 are unchanged (errorless).
- **Dress Up, levels 2 to 4:** the friend is three generous targets (head, body, feet). A thing dropped on the wrong part slides back and the right part lights up. Level 1 (with outlines) and the free wardrobe keep the whole friend as the target.

## Fixed from the UI designer's review (ids V..)

| Id | What the review showed | Change |
|---|---|---|
| V1 (P1) | In 8 games the right target kept its glow while the held piece was over a wrong target. The glow says "yes, here"; the child lets go and gets "no". | The glow now follows the rule of the drop (`aim` in `src/app.js`): with the piece over a target, only that target can glow, and only when it is right. Over the open scene the nearest right target glows, as before. |
| V2 (P1) | Color Sort: the baskets stood 16 to 33 px from the bottom edge, in the home-bar zone. | The containers layout keeps 48 px under the targets. |
| V3 (P1) | Shape Box and Color Train run edge to edge in portrait. | **Not changed.** A margin was tried for Shape Box and taken out again: with five holes on a tablet in portrait the holes fell under the 26vmin floor (the layout audit caught it). In Color Train the wagons keep their 26vmin and the engine runs off the edge, as the card says. Both need a portrait layout of their own. |
| V9 (P2), with PP4 (P1) from the education review | The "done" star covered the top of the finished picture (Picture Puzzle, Shadow Match), the dots card and friends' faces. | The star is in the top right corner now, 18vmin. The middle of the screen belongs to the game's own payoff. |
| V12, V13 (P2) | Shape Shelf: the glow was hidden under the held thing. | The cubby's glow is a wide white and yellow ring outside the hole. |
| V14 (P2) | Flower's can and sun and the cake's blow button were 84 px on phones. | 96 px floor. |
| V16 (P2) | Peekaboo's friends stood close to the bottom edge. | More room below. |
| V18 (P2) | The cake's blow button looked disabled. | Less faded at rest. |
| V20 (P2) | Grown-up panel: "Done" out of sight on a phone, small footer text, narrow on a tablet. | "Done" stays at the bottom of the panel, footer text 14 px, panel 500 px wide. |
| V4 (P1) | Build It: a dotted box by the toolbox, weak outlines. | Done with the car parts (see below). |

Open from this review: V5 (portrait and phone layouts look sparse), V6 (Big and Little's little things are about 54 px drawn on phones; the size ratio is the lesson), V7 (grey ghost cues), V8 (the held piece hides what is under it), V10, V11 (thin strips and plates on phones), V15 (gaps under 16 px on phones), V17 (the bath's mud over the face), V19 (map details on phones; no sign on the map that Calm mode is on), V21 (Shadow Match's bright finish), V22 (legacy code to delete). The iPad in landscape is the main target; most of these are phone-only.

## Fixed from the education specialist's second pass (ids in `qa-r2-education.md`)

| Id | What the review showed | Change |
|---|---|---|
| SN1 (P1) | Snack Time level 4 could be finished without the card: keep dropping until the plate refuses, then wait. Seven over-tries got no more help. | The second piece too many in one round fades the pieces left in the pile (they are not needed), the friend looks at the card and the card pulses, as before. |
| WA1 (P1) | What Do I Want?, garden level: a new scene, a new action and a 60 px clue inside the basket, all at once. | The wish is in the thought bubble, at the same size as on every other level; the basket beside Bunny is empty and is where the vegetable goes. So the garden changes the scene and the action, not the sign. |
| YU1 (P1) | Yummy! level 3: the spare food and the basket as a target came with no cue. | In the first round of a run the spare food is first in the tray, so the first-round hand (not counted as help) shows the move to the basket. In later rounds the help never starts with the spare food. |
| PP4 (P1) | The star over the finished picture. | Moved (V9 above). |
| BI1 (P1) | Build It level 4 dropped the given part and went to five parts in one step. | Done with the car parts (see below). |
| SS1 (P2) | Shape Shelf levels 1 and 2 were one fixed round (ball, gift, watermelon), so the picture could be learned, not the shape. | The first round of a run is still ball and gift (and watermelon); the next rounds take one thing from each shape's set (clock, cookie, orange; frame, block, cushion; party hat, cheese, pizza). |
| Parent lines | Snack Time always counted to three; Picture Puzzle's line fitted only the critter levels; no line for the garden, the spare food, the body, "fewer". | New lines for What Do I Want?, Shape Box, Yummy!, Snack Time, Tidy Up, Picture Puzzle, Dress Up and Picnic (`TALK` in `src/app.js`). |

Open from this review, for the owner because they change the rules of `educator.md`:
- **M1:** "clean" (at most one wrong try in a round, no help) is strict from four items up. By the reviewer's simulation a child who is right 85 % of the time moves up only 20 to 55 % of the time there. Suggested: allow two wrong tries when a round has four or more items.
- **M3:** the quiet nudges (Picnic's full plate, Snack Time's piece too many) still count as wrong tries. **M4:** an idle hand after looking away counts as help. **SN2:** Snack Time's spots after 5 s do not count as help.
- **M2:** on two-choice levels a guessing child is promoted about two times in three.
- P2 content notes (PP1 the teddy's mirrored bottom pieces, SM1 Shadow Match level 4 is one fixed round, and the rest of the list).

## Build It: more car parts (findings-dec14 item 2)
See `planning/backlog.md` for what was built and the level table.

## Other
- A tablet left alone for 2 minutes: the screen may dim again (the wake lock is released) and the music fades out; the next touch brings both back (H3).

## Still open
- The owner's sound feedback (findings-dec14, item 3: the animals sound too real, the reaction sounds are not well put): he has not picked from his samples page yet. For that choice: seven of the animal calls in the repo are already baby-animal recordings (calf, foal, piglet, puppy, kitten, lamb, chick), the duck and the owl are still the old long recordings, and since his page was made every file has been normalised to one level. His "softer" and "toy-like" recipes can be applied to whichever he prefers.
- A real iPad. The toddler bot and WebKit runs are not a child or a device.
