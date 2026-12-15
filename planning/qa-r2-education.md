# Wiggle World: education review, round 2

Reviewer role: early-childhood specialist (24 to 36 months, Montessori and play-based).
Scope: the 16 Release 1 games in depth, the 9 older games briefly. First round: `planning/qa-r1-education.md` (E1 to E30).
Settled rules are not reopened: no voice, no text, no numerals or emoji for the child. Text appears only in the parent panel.

## How I looked

- The built app `docs/index.html` (built Dec 14 22:04) in Playwright WebKit, at 1180x820 (iPad landscape). All 16 games, every level, three frames per level. Contact sheets are in `/tmp/ww-edu/` (scratch, not in the repo).
- Game sources `src/games/*.js` and the engine in `src/app.js`. All game sources are older than the build, so the pictures match the code.
- `src/app.js` has an uncommitted change (`Idle`). It is unrelated to this review. I did not rebuild.
- Played right and wrong: Snack Time level 4, Dress Up (levels 2 to 4), the garden level of Want It, the wrong-try ladder of the engine.
- Simulated 200 to 300 rounds per level from each game's generator, to see variety and to estimate how often a child gets promoted.
- Levels below are numbered from 1 (the code counts from 0). "L4" means the fourth level, `level=3` in code.
- Marked "computed" means I calculated it, not measured it. Marked "not tested" means I did not play or see it. I report nothing else.

Not tested at all: Pop!, Music Bars, and Finger Paint beyond the pot size (130 px, measured). Snack L4 when a child pauses 2 seconds with the right count while reaching for the next piece. Dress Up L2 with a wrong-weather item (my script guessed the weather wrongly, so only the L4 coat in sun was played). Dress Up L2 pants. The Dress Up free wardrobe end rule. I did not play the nine older games this round.

## 1. Summary

- Verdict: a sound second build. All level ladders keep one idea per step, with a few exceptions. No P0 found.
- P0: 0. P1: 5. P2: 32. (P0 = child misled, learns the wrong thing or cannot proceed. P1 = skill not practised or a step wrong for the age.)
- First-round items: 7 fixed, 9 changed, 10 still there, 4 not rechecked (E2, E12, E22, E23). See section 2.
- Top point 1: Snack L4 can be finished by dropping until the plate refuses (SN1). The count is not needed.
- Top point 2: the garden level of Want It adds a scene, a new action and a 60 px clue at once (WA1).
- Top point 3: Build It L4 removes the given part and jumps to five parts in one step (BI1), and Mastery is too strict above 3 items (M1).

## 2. First-round issues E1 to E30

| Id | Sev | Status | What I saw |
|---|---|---|---|
| E1 | P1 | Changed | The star is small and in the top band now. At 1180x820 it still sits on top of the finished picture in Picture Puzzle L2, L4, L5 and Shadow Match. See PP4. |
| E2 | P2 | Not rechecked | Pop! small balloons on a phone. |
| E3 | P1 | Fixed | The garden uses carrot, potato and onion. Onion is still the weakest picture (WA3). |
| E4 | P1 | Changed | The garden is its own level now and L5 is a separate level. It still stacks scene, pull action and a small clue (WA1). |
| E5 | P2 | Still there | Sandals are still in the Want It footwear set (WA2). |
| E6 | P2 | Still there | Shape Box L4 "all one colour" adds no new idea (SB1). |
| E7 | P2 | Still there | `cheese` and `cheeseWedge` both in `EATS.mouse`. Lettuce still looks like cabbage (YU2). |
| E8 | P2 | Still there | The Yummy basket looks like scenery (YU3). |
| E9 | P2 | Still there | Big and Little L4 changes the size ratio and swaps sides together (BL1). |
| E10 | P2 | Changed | Little items are about 94 px at L1 to L3 (computed: 0.52 x 180 px). Two px under the 96 px floor. 130 px at L4 (BL2). |
| E11 | P2 | Changed | Shape Shelf L1 and L2 are still one fixed round. L3 and up now vary (SS1). |
| E12 | P2 | Not rechecked | Object choice (plate, tent, wand). Stars use starfish and starCushion. |
| E13 | P1 | Fixed | Shadow Match shadows read clearly on the sheets. Not re-measured. |
| E14 | P2 | Fixed | Finger Paint pots are 130 px (the fifth 140 px), measured. |
| E15 | P1 | Changed | The 2 s stop timer works. The level can still be finished by trial (SN1). |
| E16 | P2 | Fixed | Snack ghost spots now `#b9aed0`. |
| E17 | P2 | Changed | Duck and frog go to a lily pad. Fixed. |
| E18 | P2 | Still there | The net in Tidy Up is decoration (TU2). |
| E19 | P1 | Fixed | Bus and car removed from the object puzzles. Train and truck remain, not seen (PP1). |
| E20 | P1 | Fixed | `ALIKE` pairs are avoided in the two-critter level. |
| E21 | P2 | Still there | The faint copy is `opacity .3` (PP3). |
| E22 | P2 | Not rechecked | Picture Puzzle L3 still changes cut type and picture kind together. I saw the sheet but did not review the old note in detail. |
| E23 | P2 | Not rechecked | Build It: object changes with the removal of the given part. Now see BI1. |
| E24 | P2 | Changed | There is a toolbox target for odd parts. The `ODD` map is the same. I did not play it right and wrong (BI2). |
| E25 | P2 | Still there | Dashed outlines are pale on the sheets (BI3). |
| E26 | P1 | Changed | Dress Up L2 to L4 use head, body, feet bands. L1 keeps ghosts. Works (section 3, Dress Up). |
| E27 | P2 | Still there | A tap on a worn item removes it (DU3). |
| E28 | P2 | Fixed | The snow view has flakes (`FLAKES`). |
| E29 | P2 | Still there | The Picnic basket looks like the source of the berries (PN2). |
| E30 | P2 | Changed | Spot colour fixed. "No leaf" not checked. |

Also open from the UI review: U12 and the Dress Up free wardrobe end rule (not tested).

## 3. Release 1 games

### Pop!
Skill: tap to pop, cause and effect. No wrong tries, no ladder. Not tested this round. No findings.

### Want It (`src/games/wantit.js`)
Skill: match the wanted thing in the bubble to a thing in the tray, then give it.

| Level | What is new | Verdict |
|---|---|---|
| L1 | Two kinds to choose from | OK. A guessing child still finishes (see M2). |
| L2 | Three kinds | OK. One idea. |
| L3 | Three things of one kind (shoes, toys, hats) | Harder: needs fine detail. See WA2. |
| L4 | The garden: bunny, basket, pull a plant | Three ideas at once. See WA1. |
| L5 | L3 again, with a grey bubble | OK. One change. |

- **WA1 (P1): garden level stacks three new things.** L4 changes the scene, the action (pull from the ground, not drag from a tray) and the clue (the wanted vegetable is shown in the basket, about 60 px). Only one vegetable set exists (carrot, potato, onion). The clue is smaller than the 96 px floor, and the whole round depends on it. A tap on a plant does nothing (no ring, no sound), so a child who touches the plant first gets no help. Evidence: play frames in `/tmp/ww-edu/play/`; wrong try 1 tilts the bunny, 2 shows the hand, 3 fades 2 plants; idle hand at 10.4 s, none at 5.2 s. Change: in `wantit.js` (garden view), draw the wanted vegetable at 110 px or more, and make a first tap on a wrong plant wiggle the plant. Better: keep the garden at L4 but give the first garden round a hand (`PACE.firstHint`) that shows the pull.
- **WA2 (P2): L3 and L5 use only three item sets.** Three distinct rounds in 300 generator calls (footwear, toys, hats). Shoes, sandals and boots differ by a name that a 2.5-year-old often does not know. The child can finish by colour. Sandals look like flip-flops (E5). Change: `ITEMS` in `wantit.js`: add sets where the items differ clearly in shape (ball, block, doll), and remove sandals.
- **WA3 (P2): garden has one fixed set.** Carrot, potato, onion every round. Onion is the least clear. Change: `wantit.js` garden: add a second set (carrot, tomato, lettuce) and use it on alternating rounds.

### Shape Box (`src/games/shapebox.js`)
Skill: match a shape to its hole.

| Level | What is new | Verdict |
|---|---|---|
| L1 | Circle and square | OK. |
| L2 | Triangle | OK. |
| L3 | Star or heart, plus two others | OK. |
| L4 | Four holes, all pieces one colour | The colour cue is removed. Good idea, but see SB1. |

- **SB1 (P2): L4 "one colour" is a removal, not a new idea (E6).** Sim (computed): P(two clean runs in a row) at L4 is .52 at per-drop accuracy 0.85 and .11 at 0.7. Change: none needed to the game; see M1 for Mastery.

### Color Train (`src/games/colortrain.js`)
Skill: match the rider's colour to the wagon.

| Level | What is new | Verdict |
|---|---|---|
| L1 | Two wagons (never red with green) | OK. |
| L2 | Three wagons | OK. |
| L3 | Riders vary | OK. |
| L4 | Look-alike pair (red/pink, blue/purple) | Hard for the age, but it is the last level. |

- **CT1 (P2): from L2 up, a learning child is rarely promoted.** Computed: P(two clean runs in a row) is .38 at 0.85 accuracy and .04 at 0.7. See M1.

### Music Bars
Free play. Not tested. No levels, no end.

### Yummy (`src/games/yummy.js`)
Skill: match an animal to the food it eats (bunny: carrot and lettuce; monkey: banana; kitty: fish and milk; mouse: cheese; puppy: bone).

| Level | What is new | Verdict |
|---|---|---|
| L3 | Three animals plus one spare food. The basket is the target and nothing says so. | Two new ideas. See YU1. |
| L4 | Four animals, tray 4 (3 shown) | OK. One idea (more choices). |
| L5 | Two animals with all their foods, one animal with one | OK. The animal can take more than one food. |

L1 and L2: the sheets show clean choices. No finding.

- **YU1 (P1): L3 teaches "this food is for nobody" with no cue.** A spare food appears and the only right target is the basket. Nothing shows that the basket is a target. The child must try the animals and be told "no" (the engine wiggles the right target, here the basket, after the first wrong try). This is two ideas at once: a spare, and a new target. Evidence: sheet and `yummy.js`. Change: in `yummy.js`, at the first L3 round, put the spare food first in the tray so the first-round hand (`PACE.firstHint`, 1900 ms, not counted as help) shows the move to the basket. I did not check the tray order.
- **YU2 (P2): two yellow cheeses and a cabbage-like lettuce (E7).** Change: remove `cheeseWedge` from `EATS.mouse` in `yummy.js`. Redraw the lettuce with a visible frilly edge.
- **YU3 (P2): the basket looks like scenery (E8).** Change: draw it with the same outline weight and a pulse as the animals, or put a hand-drawn "bin" mark. I would use the pulse.

### Big and Little (`src/games/biglittle.js`)
Skill: big and little. The item goes to the animal of the same size. 

| Level | What is new | Verdict |
|---|---|---|
| L1 | One item | OK. |
| L2 | Two items | OK. |
| L3 | Three items | OK. |
| L4 | Less size gap (little is 0.72) and sides swap | Two changes at once. See BL1. |

- **BL1 (P2): L4 changes the ratio and swaps sides together (E9).** Change: `LITTLE` in `biglittle.js`: keep `[0.52,0.52,0.52,0.72]`, and swap sides only from L3. One change per level.
- **BL2 (P2): little items are about 94 px at L1 to L3 (computed).** Floor is 96 px. Change: `LITTLE` to 0.56 for L1 to L3 (computed 101 px).

### Shape Shelf (`src/games/shapeshelf.js`)
Skill: sort things by shape (ball is round, gift is square).

| Level | What is new | Verdict |
|---|---|---|
| L1 | Ball and gift | The same round every time. See SS1. |
| L2 | Watermelon (third item, same cubbies) | The same round every time. |
| L3 | Three cubbies, five things; a cubby takes any item of its shape | OK. One idea, but first time with many items per cubby. |
| L4 | Four cubbies with star | OK. |
| L5 | Three cubbies plus a teddy that goes to a bed | A new kind of target. See SS2. |

- **SS1 (P2): L1 and L2 always show ball, gift (and watermelon) (E11).** One distinct round in 300 calls. The child can learn the picture, not the shape. L3 to L5 vary (221, 259 and 225 distinct rounds). Change: `make()` in `shapeshelf.js` for L1 and L2: draw items from a pool (ball, orange, block, gift, box).
- **SS2 (P2): L5 mixes a category with a shape task.** The teddy goes to a bed, not to a shape cubby. It is the hardest level (computed P(clean x2) = .30 at 0.85). Change: none to the game. See M1.
- **SS3 (P2): `shapeshelf.js` and `shapebox.js` comments still say reach 0.85.** The real reach is 1.1. Only a comment. Fix the comments so a later reader is not misled.

### Shadow Match (`src/games/shadowmatch.js`)
Skill: match an object to its shadow. The room lights up as the payoff.

| Level | What is new | Verdict |
|---|---|---|
| L1 to L3 | More choices | OK. |
| L4 | Always bus, toy car, toy truck | Three vehicles with a similar shadow. See SM1. |
| L5 | One shadow is turned | OK. One new idea. |

- **SM1 (P2): L4 is one fixed round.** Always bus, toyCar, toyTruck. The shadows are similar. Change: `shadowmatch.js` L4: pick from three vehicle sets or mix one vehicle with two others.
- The star also touches the top of the finished picture here (see PP4).

### Finger Paint
Free play, pots 130 px (measured). Not tested beyond that.

### Snack Time (`src/games/snack.js`)
Skill: one-to-one counting. Give as many pieces as the friend wants (1 to 3).

| Level | What is new | Verdict |
|---|---|---|
| L1 | Ghost spots; pile equals the number | OK. Errorless. |
| L2 | Same, mixed numbers | OK. |
| L3 | Pile is n+2 (a spare piece slides back) | OK. One idea. |
| L4 | No spots; a dots card; no end by itself | New skill. See SN1. |

Measured at L4 (1180x820):
- Exact count (n=3): not done at +1.0 s, done at +2.5 s, the friend eats. The 2 s stop timer works.
- Under the number (n=2, gave 1): nothing for about 5 s. Then one ghost spot. The hand at about 11 s. No wrong feedback.
- Over (plate full, 7 over-tries): the trace is `wrong1, back, ... wrong7, back`. No hand, no faded targets, no ghost. The ladder never escalates. The 2 s timer restarts on each try.

- **SN1 (P1): L4 can be finished without the card.** The tray always holds n+2 pieces. A child who keeps dropping until the piece comes back, then waits, finishes the round. It never gets more help. The stop-at-n skill is practised only if the child looks at the card. Change: `snack.js`, in `onWrong` for L4: after the second over-try in one round, show the ghost spots and count the round as helped (the same way the demo hand does); after the third, fade the extra pieces in the tray.
- **SN2 (P2): the 5 s ghost hints are not counted as help by Mastery.** `HINT_MS = 5000`. A child who always waits for the spots stays "clean". L4 is the top level, so this only affects the streak, not promotion. Change: `snack.js`: count the 5 s hint as help.
- **SN4 (P2): parent hint counts to three always.** See PH-snack in section 6.

### Tidy Up (`src/games/tidyup.js`)
Skill: sort by place or category. Room and pond alternate. Duck and frog go to a lily pad, fish to the bowl, junk to the bin.

| Level | What is new | Verdict |
|---|---|---|
| L1 to L4 | More items and containers | OK. The pond gives variety (about half the rounds are pond rounds by design). |

- **TU1 (P2): a banana goes in the fridge.** Many homes keep bananas in a bowl. Change: in `tidyup.js` use milk, cheese and yoghurt for the fridge, and bananas for a fruit bowl.
- **TU2 (P2): the net is decoration (E18).** A child may try to use it. Change: remove the net art, or make a tap on it do a small wiggle.
- Not checked: the bin examples.

### Picture Puzzle (`src/games/picpuzzle.js`)
Skill: part and whole. Pieces go onto the faint copy or silhouette.

| Level | What is new | Verdict |
|---|---|---|
| L1 | 2 halves of a scene with a faint copy | OK. |
| L2 | 3 strips of one critter (head, body, legs) | OK. One idea. |
| L3 | 2x2 scene with a faint copy | New cut and new picture kind together. |
| L4 | 2x2 object over a silhouette (train, truck, teddy, duck, cake) | Faint copy removed. See PP1. |
| L5 | Two critters, 6 strips | Hardest. Computed P(clean x2) = .23 at 0.85. |

- **PP1 (P2): L4 teddy bottom quarters are mirror images.** Seen in the frame: the two bottom pieces look the same, flipped. Only the silhouette tells the child which is left and right. Train and truck were not seen (the round is random), so I cannot judge them. Change: `OBJECTS` in `picpuzzle.js`: put an asymmetric feature on each bottom quarter (the bow low on one side), or drop teddy from L4.
- **PP2 (P2): L5 is the hardest step in the app.** Six pieces, two critters, and the tray shows three at a time. I could not tell from my frames whether the two feet strips look alike. Check with a child. Change: if they do, extend `ALIKE` in `picpuzzle.js` by leg colour.
- **PP3 (P2): the faint copy is 30 % (E21).** In the frames the copy is readable on the iPad but pale. Change: `opacity` in `picpuzzle.js` from `.3` to `.4`.
- **PP4 (P1): the star still covers the finished picture (E1).** The star is 20vmin wide at `top:max(15%,13vmin)` (`src/style.css` line 44). In the final frames it overlaps the top of the owl, the teddy, and the penguin and cat. The picture is the payoff and the star hides its top. Change: `.bigstar` in `src/style.css`: for puzzle and Shadow Match, move the star to the side of the easel, or move the easel down by the star height (`picpuzzle.css`, `shadowmatch.css`).

### Build It (`src/games/buildit.js`)
Skill: part and whole by building (the object is complete when every outline has a part).

| Level | What is new | Verdict |
|---|---|---|
| L1 to L3 | More missing parts; one part given | OK. |
| L4 | Five parts, no part given, pale dashed outlines | Too big a step. See BI1. |
| L5 | An odd part that does not belong; a toolbox target | New idea, clear target. See BI2. |

- **BI1 (P1): L4 removes the given part and goes to five parts in one step.** Evidence: the sheet, and `PLAN` in `buildit.js`. A child who has never seen the whole object has nothing to copy. Change: in `PLAN`, keep one given part at L4 and drop it only at L5. Move the odd part to a later level, or add a level.
- **BI2 (P2): L5 odd parts (E24).** There is now a toolbox with a pale panel and a dashed edge as the target. I did not play it right and wrong. The `ODD` map is unchanged (for example, a boat sail on a car). A child can mistake an odd part for a real one. Check with a child.
- **BI3 (P2): dashed outlines are pale (E25).** Change: darken the dash colour in `buildit.css`.
- The agent working on "more car parts" is changing this game. Check these findings against that change.

### Dress Up (`src/games/dressup.js`)
Skill: clothes go to a body part, and clothes match the weather.

| Level | What is new | Verdict |
|---|---|---|
| L1 | Ghost outlines show where | OK. Errorless. |
| L2 | Five things; head, body, feet bands as targets; no ghosts | One idea. Fixes E26. |
| L3 | Weather (the friend dresses for the weather) | One idea. Wrong weather played only with the L4 coat in sun. |
| L4 | Weather again | Same idea, no new step found. |
| L5 | Free wardrobe | OK. End rule open (U12). |

Measured at 1180x820: the friend is 313x476 px. Head band 219 px (46 %), body 152 px (32 %), feet 133 px (28 %). All are large enough.
- A right item on a wrong band: a yellow hint outline on the right band at +250 ms. The item is back in the tray at +1.75 s. The 2nd wrong try shows the hand. The 3rd fades the wrong bands. This is a good ladder.
- A coat in the sun: the friend gets the `hot` class at +500 ms.
- Idle hand at about 12 s.

- **DU1 (P2): the wrong-weather reaction is subtle.** I saw only a `hot` class on the friend at +500 ms. I did not see a strong cue in the frames. A child who is looking at the tray may miss it. Change: `dressup.js`: add a sweat drop or a fan, for the `hot` and `cold` states.
- **DU3 (P2): a tap on a worn item removes it (E27).** A toddler can undress the friend by accident, even near the end of a round. Change: `dressup.js`: remove only on drag, or ignore taps on worn items.
- **DU4 (P2): pants go to the feet band** (`BAND` maps pants to `feet`; the band is 76 to 104 %). Not tested at L2. Pants are leg clothes. A child who puts them on the legs may land in the body band. Test with a child. Change: if so, map pants to `body` and widen it, or add a legs band.

### Picnic (`src/games/picnic.js`)
Skill: fair sharing (equal numbers on two plates).

| Level | What is new | Verdict |
|---|---|---|
| L1 to L3 | Spots on the plates; the cap forces the split | Errorless. OK as a first step. |
| L4 | No spots; the friend with fewer holds the plate out | The real skill starts here. |
| L5 | One plate already holds a berry | OK. One idea. |

- **PN1 (P2): the cap decides, not the child.** A full plate nudges half-way, quiet, and the child finishes the move. The child cannot fail. Quiet only turns off the sound (`quiet:true` skips `sfx.oops()`). `run.wrong()` runs first, so a quiet nudge still counts as a wrong try. See M3.
- **PN2 (P2): the basket looks like the source (E29).** Not changed. Change: `picnic.js`: a hand-drawn "heap" with a leaf.
- **PN3 (P2): L1 to L3 only ask the child to fill the spots.** That is matching, not sharing. Fine as a step. The sharing idea needs L4 and L5. Not tested: the nudge visually (read from code only).

## 4. The nine older games

I read the code and the parent lines this round and did not play them.

| Game | Skill | Note |
|---|---|---|
| Peek | Object permanence | Parent line fits. |
| Animal Sounds | Animal sounds | Lion removed (H5). OK. |
| Bath | Body parts, cleaning | Parent line fits. |
| Bears | Big and little | OK. |
| Sort | Colour sorting | Red never with green (H12). |
| Flower | Cause and effect, growth | OK. |
| Face | Face parts | Parent line fits. |
| Cake | Counting candles | Five candles; the tap on the cake blows them out (T3). |
| Day and Night | Day and night | OK. |

- **X1 (P2): counts go up to 4.** `COUNT_RAMP` (`src/app.js` line 705) is `[[1,2],[2,3],[2,3],[3,4]]`. `makeFeedN` goes to `[3,4]` at its top level. `planning/educator.md` section 4 says counts at most 3. A numeral beside the dots is allowed only at the top level of Snack and Egg Nests. I did not check whether the numeral appears here. Change: cap the ramp at 3, or record the exception in `educator.md`.

## 5. Mastery and help ladder across games

Mastery (`src/app.js`, lines about 34 to 74): a run is 3 rounds. A clean round has at most 1 wrong try and no help. Two clean runs in a row go up one level. A round with help in all three goes down one level. The level never changes inside a run. Leaving early records nothing.

Help ladder: wrong target gives the oops sound and wiggles the right target. The 2nd wrong try shows the demo hand (counts as help). From the 3rd, wrong targets fade. A wrong item (stray) goes 1: wiggle, 2: hand, 3: fade. Two drops that reach nothing show the hand at 700 ms. Idle: hop at 5 s, hand at 10 s (counts as help). The first-round hand at 1900 ms is not counted. This is a good, consistent ladder, and it fades from soft to strong.

Promotion chance, from the simulation (P(two clean runs in a row) at per-drop accuracy 0.5 / 0.7 / 0.85 / 0.95; computed, one simulated child per row):

| Level | 0.5 | 0.7 | 0.85 | 0.95 |
|---|---|---|---|---|
| Want It L1 | .68 | .88 | .97 | 1.00 |
| Picnic L1 | .70 | .87 | .97 | 1.00 |
| Shape Box L2, L3 | .04 | .30 | .72 | .97 |
| Color Train L2 and up | .00 | .04 | .38 | .87 |
| Yummy L3, L4 | .00 | .10 | .53 | .93 |
| Big and Little L3 to L5 | .01 | .13 | .56 | .93 |
| Shape Shelf L4, L5 | .00 | .02 | .30 | .85 |
| Picture Puzzle L5 | .00 | .01 | .23 | .83 |
| Tidy Up L4 | .00 | .01 | .21 | .81 |
| Shadow Match L3 | .00 | .10 | .53 | .92 |

Snack, Dress Up, Build It and the garden are not in the simulation.

- **M1 (P2): "clean" is too strict above three choices.** A child who is right 85 % of the time (a child who has learned it) is promoted only 20 to 55 % of the time at levels with four or more items. A child at 70 % is nearly always stuck. Stuck is not harmful, but it is dull. Change: in `Mastery` (`src/app.js`), allow `wrong <= 2` when the round has 4 or more items.
- **M2 (P2): a guessing child is promoted from 2-choice levels.** Want It L1 and Picnic L1 give .68 and .70 at 0.5 accuracy. The first level is meant to be errorless, so this is minor. Change: `Mastery`: at 2 targets, a clean round needs `wrong == 0`.
- **M3 (P2): a quiet nudge counts as wrong.** `run.wrong()` is called before `onWrong` (line about 1471). `quiet:true` only skips the sound (line about 1476). Picnic's nudge and Snack L4's over-try are meant to be calm help, but they count. Change: pass a `soft:true` flag from `onWrong` so that `run.wrong()` is skipped, or document it.
- **M4 (P2): an idle hand counts as help.** A child who looks away for 10 s gets the hand and that round counts as helped. If this happens in all three rounds the level goes down. This is not about difficulty. Change: do not count the idle hand when no drop was tried in that round.

## 6. Parent hints (`TALK` in `src/app.js`)

| Game | Current line | Verdict | Better line |
|---|---|---|---|
| Pop! | Up, up... pop! Down it comes. | OK | none |
| Want It | Hat. Ball. Which one does she want? | OK. Does not cover the garden. | Add: "Pull, pull! A carrot." |
| Shape Box | Circle. Square. In it goes! | OK. No star or heart. | "Circle. Square. Star. In it goes!" |
| Color Train | Red. Blue. The same! | OK | none |
| Music Bars | High. Low. Loud. Soft. | OK | none |
| Yummy | Hungry! Carrot. Yum. | OK. No line for the spare food. | "Who eats the cheese? Nobody here. Basket!" (L3 only) |
| Big and Little | Big. Little. Too big! | OK | none |
| Shape Shelf | Round, like a ball. | OK | none |
| Shadow Match | Shadow. The same shape. | OK | none |
| Finger Paint | Line. Dot. Round and round. | OK | none |
| Snack | One. Two. Three. All gone! (do: count the pieces as they land, then stop together) | **Weak at L4.** It always counts to three. At L4 the child must stop at the card's number. | "One. Two. That is enough. Now she eats!" |
| Tidy Up | Toys here. Clothes there. | Partial. No pond, no food. | "Socks in the wardrobe. Milk in the fridge." |
| Picture Puzzle | Head. Tummy. Legs. | **Wrong for L1, L3, L4.** It fits only L2 and L5 (critter strips). | "Where does this piece go? Look at the picture." |
| Build It | Wheel. Door. Roof. | Partial. A car has no roof here. | "Wheel. Light. Roof. Now it goes!" |
| Dress Up | Hat on the head. Shoes on the feet. Cold! Warm. | Good. No line for the body. | "Shirt on the tummy." |
| Picnic | One for you, one for you. The same! | OK. | Add: "Who has fewer?" (L4 and L5) |

The nine older games: the lines fit the games as I read them. No change proposed.

## 7. What a parent can watch in the first session

- Does the child watch the picture, or only the hand? If only the hand, the hint came too early.
- Wrong tries: does the child try the same thing twice, or try another thing? Another thing is learning.
- Snack L4: does the child look at the card, or drop until the piece comes back? Say "stop" with the child once.
- Garden: does the child look at the basket? If not, point to it once and say the name.
- Dress Up: does the child choose the part first (head, body, feet) or drop everything on the middle? Pants and shirt on L2 are worth watching.
- Does the child get stuck on one level for three or more sessions? Then a level is too hard (see M1). Step in and play one round together.
- Does the child pull the star or ask to "do it again"? The star is a good sign. A child who goes quiet or walks away is tired. Stop. Four games is enough (the rest cue appears after four).
- Which games does the child pick again by itself? Note the three most chosen. The first week shows the real favourites.
- Do not repeat the round for the child. Say one word. Wait five seconds. Then show.
