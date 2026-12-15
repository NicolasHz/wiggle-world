# QA round 2: toddler play-test (touch bot)

Bot: `tests/engine/toddler_play.py`. It plays through real touch events (Chrome DevTools `Input.dispatchTouchEvent`, viewport 1180x820, touch on). It behaves like a 2.5-year-old: imprecise taps, bursts, scenery and face taps, flat-hand multi-touch, drags that fall short, overshoot, hit the wrong target, land on the face or move slowly with pauses, drags on things that cannot be dragged, long stares, accidental back-button taps and swipes on the map. It sometimes copies the demo hand.

Coverage:
- All 25 games, seed 1, 75 s each.
- A second seed for the 16 new games.
- Two free map sessions of 180 s.
- One free session with the dusk rest cue pre-armed.

Every chunk ran in the foreground. Wall time matched play time in every run, so there was no throttling. There were 0 page errors and 0 console errors in all runs.

Reproduce a run with `python tests/engine/toddler_play.py play <game> --seed 1 --secs 75`, or `free --seed 1`.

## How the child got on

The child got by on most of the app. It finished rounds in 12 of the 16 new games without understanding them, mostly by elimination, by copying the demo hand, or by luck. What Do I Want? and Snack were the easy ones. The target-drop games were slow: Shape Box, Color Train and Tidy Up gave 0-1 rounds in 75 s, and Yummy! and Shadow Match gave 1-2. Nothing froze, erred, left the app or reached the grown-up panel, and no child input lost a saved level. The real weak spots are three things: the grown-up panel closes the moment a finger lifts after the 3 s hold (found by accident), a few free-play toys answer taps only with a small hop (Animals, Face, Fingerpaint, Flower), and Cake needs the small blow button, which the bot never found in 75 s. There was no P0.

## Problems

P0 = stuck, frozen, error or leaves the app. P1 = a child would likely give up or be confused. P2 = a missed chance to respond or delight.

| id | game | P | what happened | how to reproduce | fix idea |
|---|---|---|---|---|---|
| T1 | map, grown-up gear | P1 | A 3 s hold on the gear opens the panel. The panel's backdrop then sits under the finger. When the finger lifts, the browser's click lands on the backdrop and closes the panel at once. A grown-up sees it flash and vanish. Found under Chrome touch emulation. A real iPad may click differently, so check it on the device. | Touch-hold the gear at (1140, 40) for 3.5 s, then lift (events: `pointerup@3757 gear`, then `click@3757 panelwrap`, panel gone). A mouse hold works. | Ignore backdrop clicks until 500 ms after the panel opens, or until after the first pointerup following the open. |
| T2 | grown-up panel | P2 | Once the panel is open, two quick taps on "Game levels" wipe every saved level (`Mastery.reset`). The second tap is only 'tap again'. A toddler needs the 3 s hold first, and the bot never got in. Hand-checked: 4 quick taps gave "Levels reset". | Hold the gear with a mouse for 3.3 s, then tap the "Game levels" row 4 times at 120 ms. | Ignore the second tap if it comes within 1 s of the first, or make it a short hold. Put Reset on its own row away from the others. |
| T3 | Cake | P1 | After 5 candles a tap on the cake only squishes it. The only way forward is the 131 px face button at bottom right, which pulses 'ready' from candle 1. The bot tapped the cake 12 times in 75 s, never blew and got a 43 s silent dead stretch. The squish does work (7% screen change at 120 ms). A real child may also keep poking the cake. | `#play=cake`, tap the cake 10 times at 1.3 s gaps: the candle count stops at 5, the blow button stays 'ready' and nothing else happens. | After 5 candles, or after 2 more cake taps, make the cake itself the Blow target: a puff when tapped, or the blow face moves over the cake. At least add a hand cue pointing at the blow face. |
| T4 | Shape Box, Color Train, Tidy Up | P1 | The child often drops short of or beside the target. The piece stays where it fell ('stay'), sometimes on the lid, over the face or half on a hole. These games gave 0-1 rounds in 75 s. Wrong tries took 15-17 s of dead stretch. The demo hand at 10 s was the thing that worked (`copy_hand_drag` gave 'right' 2-3 times). | Bot: `play shapebox --seed 2`. A slow, well-aimed drag by hand completes a round (2x 'right'), so the mechanism is fine. The difficulty is aim. | Add a magnet: a release within about 1.5 target radii goes to the nearest matching target. Show the demo hand after the first failed drop (about 4 s), not at 10 s. Send 'stay' drops home when they rest on the lid or face. |
| T5 | Yummy!, Shadow Match, Shape Shelf, Picture Puzzle, Tidy Up | P2 | Taps on empty scenery do nothing visible and make no sound. Dead silent stretches were 15-20 s in these games. A tap on a piece (under 8 px) gives only a 1% screen hop. | `repro_gen`-style check: tap (100, 400) in `#play=yummy`. Screen diff is 0.000. Tapping the piece gives 0.010. | A scenery tap in any game plays a small boing or spawns a sparkle. Give a tapped piece a bigger wobble. |
| T6 | Fingerpaint | P2 | A tap leaves a small dot. The bot made 16-24 tap-like actions with nothing big to show for them. Dead visible stretch 41-49 s, though sound reacted. Drags paint well. | `#play=fingerpaint`, tap 10 times on the canvas. | Make a tap a big blob splat (about 3x) with a pop. |
| T7 | Animals, Face | P2 | A tap makes the card hop and plays the sound. The hop is only 0.3% of the screen, so it reads as quiet. The lower 45% of Animals is empty grass, and taps there give nothing, visible or audible. Dead visible 28-31 s, dead silent about 3 s. | `#play=animals`, tap the cow card (0.003 diff at 60 ms) and then the grass at (600, 700) (0.000). | Bigger squash and a sparkle on the tapped card. Let grass taps release a butterfly or an extra animal. |
| T8 | Flower | P2 | 23 s of silent dead stretch while the child poked scenery. The plant only changes on watering or sun. Two accidental exits happened in one run. | Film: `/tmp/ww-toddler/runs/flower-s1/film.png`. | Let a scenery tap make a leaf wiggle or a bee fly past. |
| T9 | Sort | P2 | 0 rounds in 75 s and the demo hand shown 13 times. The bot put several balls into the right basket. Wrong or stray balls were left lying on the lawn at the edge and never cleared. No finale was seen in 75 s. | Film: `/tmp/ww-toddler/runs/sort-s1/film.png`. | Slide a stray ball back to the shelf after about 3 s. Add a finale after N sorted balls. |
| T10 | all games (back button) | P2 | The back button is 98x98 px, flush in the corner, and one tap leaves. 17 of 41 game runs ended with an accidental exit. The bot's rate is set high on purpose, so this is a worst case. The child lands on the map. A half-finished run is lost, but no saved level and no finished run is lost. | `#play=pop`, tap (60, 60) after 1 s: on the map. | Press and hold 400 ms with a ring, or inset the button 24 px and shrink it to about 72 px. |
| T11 | What Do I Want? and other choice games | P2 | They are finished by elimination: 12 wrong tries in 12 rounds, then the wrong options fade. The child 'wins' without matching. That is by design, but only the 3 rounds of a run show it. | `play wantit --seed 1`: rounds 7, wrong 10. | Nothing needed. Count of wrong tries could drive the picture-clue earlier. |

Nothing froze or went half-animated. No error. No toddler input opened the panel. The hold on the gear in the bot's random 1-5 s holds was never long enough in any run. A deliberate 3 s hold does open it (see T1, T2).

## Dusk rest cue

The pre-armed run showed dusk after the 4th finished run at 40.8 s. The map turned dusk with a moon, the music stopped and no island was highlighted. The bot tapped an island from that map at about 98 s and played on, so the cue is not a lock. This is the intended behaviour. A toddler bot rarely reaches 4 finished runs on its own. The free sessions had 1 and 0 finished runs in 180 s, so they never met the cue naturally.

## All 25 games

Rounds per minute counts DropGame rounds only. For free-play toys (marked `-`) there are no rounds to count. The wrong-tries column sums the wrong-try ladder over both seeds. 'Hand' is the demo hand shown. 'Dead' is the longest stretch (seconds) without a visible change / without a visible change or sound. 'Exit' means ended on the map by accident (yes if any seed).

| game | seeds | rounds / runs | rounds per min | wrong tries | hand | longest dead (vis / silent) | accidental map exit |
|---|---|---|---|---|---|---|---|
| pop | 2 | 0 / 2 | - (2 runs) | 0 | 5 | 5 / 2 | yes |
| wantit | 2 | 12 / 3 | 5.8 | 12 | 7 | 12 / 12 | no |
| shapebox | 2 | 1 / 0 | 0.4 | 2 | 13 | 13 / 9 | no |
| colortrain | 2 | 1 / 0 | 0.4 | 2 | 18 | 14 / 14 | yes |
| musicbars | 2 | - | - | 0 | 0 | 15 / 2 | yes |
| yummy | 2 | 3 / 0 | 1.2 | 6 | 9 | 20 / 20 | yes |
| biglittle | 2 | 4 / 1 | 1.5 | 6 | 11 | 3 / 2 | no |
| shapeshelf | 2 | 4 / 0 | 1.8 | 2 | 7 | 17 / 15 | yes |
| shadowmatch | 2 | 2 / 0 | 0.8 | 2 | 17 | 17 / 15 | no |
| fingerpaint | 2 | - | - | 0 | 0 | 49 / 3 | no |
| snack | 2 | 7 / 2 | 2.7 | 1 | 12 | 2 / 2 | no |
| tidyup | 2 | 1 / 0 | 0.4 | 5 | 10 | 17 / 17 | no |
| picpuzzle | 2 | 4 / 1 | 1.6 | 1 | 11 | 17 / 17 | no |
| buildit | 2 | 4 / 0 | 1.6 | 1 | 18 | 11 / 9 | yes |
| dressup | 2 | 2 / 0 | 0.8 | 0 | 9 | 9 / 9 | yes |
| picnic | 2 | 4 / 0 | 1.6 | 1 | 10 | 4 / 4 | no |
| peek | 1 | - | - | 0 | 0 | 19 / 10 | no |
| animals | 1 | - | - | 0 | 0 | 31 / 3 | no |
| bath | 1 | - | - | 0 | 0 | 14 / 0 | yes |
| bears | 1 | - | - | 0 | 3 | 18 / 18 | yes |
| sort | 1 | 0 / 0 | 0.0 | 2 | 13 | 2 / 1 | no |
| flower | 1 | - | - | 0 | 0 | 26 / 23 | yes |
| face | 1 | - | - | 0 | 0 | 28 / 3 | no |
| cake | 1 | - | - | 0 | 0 | 43 / 43 | no |
| daynight | 1 | - | - | 0 | 0 | 12 / 10 | no |

Free sessions: free-s1 (149 s played) finished 1 run, 5 rounds, 3 wrong tries, 14 hands, with 3 deliberate backs, 1 accidental exit and island taps. free-s2 (172 s) finished 0 runs, 1 round, 14 hands, with 3 deliberate backs.

## Observer questions

**Did the child finish rounds without understanding? Did it fail to finish any in 90 s, and why?**
- Yes. What Do I Want? went 12 rounds in about 2 minutes with 12 wrong tries. The wrong options fade, so the child wins by elimination.
- Copying the demo hand finished most Snack, Picture Puzzle, Shape Shelf and Build It rounds.
- No rounds in 75 s:
  - Shape Box, Color Train, Tidy Up: poor aim, plus the 10 s wait for the hand (T4).
  - Sort: stray balls and no finale (T9).
  - Cake: needs the blow button (T3).
  - Peek, Animals, Bath, Bears, Face, Flower, Day/Night, Fingerpaint, Music Bars: free-play toys with no rounds to finish.
  - Pop: finished 2 runs but does not count as rounds.

**Where did nothing happen despite touching, and should it?**
- Tapped scenery in the target games: 15-20 s of silent dead stretch in six games (T5).
- Animals' lower half (T7).
- Flower scenery (T8).
- Fingerpaint taps (T6).
- All of these should answer with a small sound or wiggle.

**What unexpected things were tried, and what did the app do?**
- Flat-hand multi-touch, a second finger during a drag, drags on non-draggables, holds, bursts and map swipes (also diagonal), sea taps and repeated island taps.
- The app took all of these without an error. A second finger was ignored during a drag, and a map swipe scrolled the map.
- A held finger on the gear opened the panel only after 3 s.

**Anything stuck, frozen, off screen, half-animated or erroring? A way out of the app or into the grown-up panel by toddler input? Any lost progress?**
- No freeze, no error, nothing off screen.
- Pieces left on the lid or over the face after a 'stay' drop looked odd (T4). One tile of the film showed a piece half on the face for about 30 s.
- No way out of the app. No way into the grown-up panel except the 3 s hold. Once in, two taps reset all levels (T2), and the panel is hard to keep open (T1).
- Lost progress: only the half-finished run when a back button is hit (T10).

**Most fun versus most boring or frustrating?**
- Most responsive: Pop (28 of 33 and 22 of 26 actions got a visible change), Snack (2-3 rounds per run, one tap often enough), What Do I Want? (5-7 rounds per run). Tidy Up, Big/Little and Picnic also answered quickly when a drag landed.
- Least responsive: Cake (43 s dead), Fingerpaint (taps), Flower (23 s silent). Animals and Face answer with a small hop and a sound, so they sit just above.
- Most frustrating: Shape Box, Color Train and Tidy Up, where the drag has to be precise and a failed drop leaves the piece lying on the lid.

## What a real child would tell us that this bot cannot

- **Touch.** CDP touches have a fixed 12 px contact radius, no palm and no iPadOS edge or multitasking gesture. Real toddlers rest the whole hand, smear and use the knuckle. The grown-up gear click in T1 may differ on an iPad.
- **Persistence and timing.** The bot's action mix, pauses and stares are guesses. A real child may play one toy for 5 minutes, or leave after 8 s. The accidental back-button rate here is set deliberately high.
- **Understanding.** The bot cannot tell whether the picture clue was understood, whether the hand cue was seen, whether a sound was enjoyed or whether a child was scared by a noise. Rounds finished is not the same as learning.
- **Response metric.** A visible response is a 118x82 greyscale diff at 450 ms against a noise threshold of 0.012. Small or short animations (the Animals hop, a piece wobble, the cake squish) can fall under it, so some 'dead' stretches are an under-count of what a child sees. Sound counts separately.
- **Rounds.** Only DropGame rounds are counted, so free-play toys and Pop show 0 rounds.
- **Variance.** Seeded runs still differ run to run because of timing, so one seed can show 0 rounds where another shows 1-3.
- **Sound and delight.** No audio is judged, only whether it started. Delight, boredom and emotion need a real child on a real iPad.
