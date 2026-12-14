# Wiggle World Release 1: phase-3 review and triage (Dec 14)

Two independent reviews of the 16 Release 1 games, from the contact sheets in `planning/pictures/qa-r1/` and the game sources:
- `planning/qa-r1-education.md`: toddler-education review, issues E1 to E30.
- `planning/qa-r1-ux.md`: kids'-UX review, issues U1 to U32.

This file is the triage: what was fixed, what waits for the owner, and what waits for art or a real device. Read the two reviews for the evidence behind each id.

**Result:** no P0 in either review (no place where a child is stuck or misled). 20 P1 between them, which come down to 16 distinct problems: 7 are fixed, 1 was a screenshot taken mid-animation, 3 are how the cards were written and need the owner's decision, 5 are left open (phones, portrait, a layout change).

Note on the sheets: they were made before the fixes below. Rerun the game tests to get current screenshots in `tests/games/shots/`.

## Fixed in this pass

| Ids | Game | What was wrong | What changed |
|---|---|---|---|
| U1, E1 (P1) | engine | The round-complete star (38vmin, centre of the screen) covered every game's own payoff. | The star is 20vmin and sits in the top band; the confetti starts there too (`src/style.css`). The middle of the screen belongs to the payoff. |
| U2, E13 (P1) | Shadow Match | Dark shadows merged with the dark night-window panes. | Each shadow falls in a flat pale pool of light, so it reads on the wall and over the window (`shadowmatch.css`). |
| E19 (P1) | Picture Puzzle | Level 4: the bus and the car have look-alike front and back halves, so quarters were matched by luck. | Both are out of the level-4 set (train, truck, teddy, duck, cake stay). |
| E20 (P1) | Picture Puzzle | Level 5: two critters with the same coat colour (kitty and lion, mouse and owl) gave look-alike strips. | A pair never comes from the same colour family (warm coats; grey or dark coats). |
| U4, E25 (P1) | Build It | The dashed outline was grey on the grey garage wall, and the held part's outline pulsed down to 35%. | A calm pale panel behind the build; the pulse stops at 65%. |
| U6 (P1) | Build It | Level 4 on iPad landscape: the house touched the top edge and the friend was cut by the right edge. | The build is smaller (height and width caps), so both fit. |
| U10, U18 (P1) | What Do I Want?, Dress Up | The big green door was the strongest thing in the scene and looked like the target. | Pale wood door, as in Big and Little. The friend is the strongest shape again. |
| U15 (P2) | Picture Puzzle | Level-4 silhouette was ink-black, the same as touchable outlines. | Lilac, the Shadow Match shadow colour. |
| E24 (P2) | Build It | Level 5: an odd part could look like a real one (a car cab on train day, a load box on boat day). | Odd parts are now ones that fit no outline of the build (sail, door, window, wheel, ring). |
| E16, E30, U14 (P2) | Snack Time, Picnic for Two | Empty spots on the plates were too pale. | Darker spot colour. |
| E28, U28 (P2) | Dress Up | The snow view in the door was a pale, nearly empty arch. | Big snowflakes in the door view. |
| E29 (P2) | Picnic for Two | A strawberry turned away by a full plate came to rest on the basket, as if put back. | It rests above and between the plates. |
| U27 (P2) | Tidy Up | The net hoop overlapped the first container. | Kitty holds the net on her outer side. |
| E2 (P2) | Pop! | Small balloons were 88 px on phone portrait. | 96 px floor (and the test checks 96). |
| U11 (P1, "verify") | Dress Up | The penguin in `free-ipadL` looked squashed. | Not a bug: the screenshot caught the 0.5 s twirl after a thing lands. No change. |

## For the owner to decide (the games follow their cards)

| Ids | Game | The point | Options |
|---|---|---|---|
| E15 (P1) | Snack Time | At level 4 the plate still fills itself up to the number and stops, so the child never has to read the dots card. The card asks for exactly this (errorless: "extras bounce off a full plate"). | Keep (errorless, the count is heard in the notes). Or: at level 4 let the child stop by itself, and accept the plate after about 2 s without a touch; more or fewer gets a gentle cue. That is a new rule and needs the educator's card to change. |
| E26 (P1) | Dress Up | The whole friend is the target and each thing snaps to its body part, so "clothes go on the right part" is shown but not tested; only the weather levels test a choice. The card says "items snap to body parts". | Keep. Or: at level 2 accept a drop only on the right third of the friend (head, body, feet). |
| E3, E4, U17 (P1) | What Do I Want? | Garden level: radish, beet and turnip are not things a 2-year-old names, and the level changes scene, sign and item form at once. The art set only has these four vegetables with a growing form. | Needs art (a tomato or pumpkin with a growing form), or drop the garden level and keep four levels. |
| E27 (P2) | Dress Up | A tap on a worn thing takes it off (in the card). A toddler who pats the friend undoes the work. | Keep, or allow it only in the free wardrobe. |
| E9, E23, E6, E22 (P2) | Big and Little, Build It, Shape Box, Picture Puzzle | A level adds two ideas at once, or none (Shape Box level 4). All as the cards say. | Split or merge the levels in a later pass. |
| E11 (P2) | Shape Shelf | Levels 1 and 2 always use the ball and the gift (card). | Rotate in the clock, cookie, block and cushion from round 2. |
| HANDOFF 7.3 | Dress Up | The free wardrobe ends only when five body parts are dressed. | Keep, or end after N things. |

## Left open

| Ids | Game | Why it is open |
|---|---|---|
| U7, E10 (P1) | Big and Little | The little things are drawn at 0.52 of the big ones (hit area 96 px or more). On phone landscape the drawing is about 40 px. The ratio is the lesson; raising it weakens "big and little". Decide after the iPad test; phones are secondary. |
| U8 (P1) | Shape Box | Phone landscape: the box is height-limited, holes about 60 px drawn (hit areas 87 x 96 px). Known since Dec 11. Needs a phone-landscape layout with the pieces beside the box. |
| U9 (P1) | Color Train | iPad portrait, level 4: the engine runs off the right edge by design (the wagons keep their 26vmin). The review saw the left wagon cut too. Check on the device. |
| U3, U5 (P1) | Picture Puzzle, Build It | Thin pieces look small. Their hit boxes are already 96 px or more (the layout test checks it); only the drawing is thin. No change. |
| U12 (P1) | Shape Shelf | Level 5: the bed for the teddy is at the edge and reads as scenery until the engine's wiggle or hand points at it. Needs a layout change (bed nearer Kitty) or a pulse while the teddy is held. |
| U13 (P2) | all | Portrait: the play cluster sits in the lower half with empty wall or sky above. Works; looks sparse. |
| E7, E12, E5, E17, E18 (P2) | Yummy!, Shape Shelf, What Do I Want?, Tidy Up | Art: lettuce reads as cabbage, plate as a ring, tent and wand unclear, sandals unclear, a frog in a nest. For the artist. |
| U19 to U26, U29 to U32 (P2) | several | Polish: outline weights on scenery, tray widths, small cards on phones, island pictures. See the UX review. |

## Card differences (HANDOFF.md section 5): the reviewers' verdicts

| Difference | Education | UX |
|---|---|---|
| Tidy Up pond: drag straight to the container, no "tap to net" | better | better |
| Tidy Up pond: duck and frog go to a nest | acceptable; a lily pad would be truer (E17) | acceptable |
| Shadow Match: backdrop lamp and dusk overlay, no lamp object | acceptable | acceptable; keep the dusk light |
| Dress Up: weather through the open door too | better | better |
| Dress Up: one target, things snap to their part | better for motor skill, weaker for the skill (E26) | better |
| Dress Up: free wardrobe ends at five dressed parts | acceptable | acceptable, but unclear to a child who only swaps hats |
| Snack Time: friend beside the plate | acceptable | better |
| Snack Time: top level has two spare pieces | acceptable; does not fix E15 | acceptable |
| Picnic: level 4 picks 1 to 3 each | better | not rated |
| Picnic: basket is scenery, strawberries from the tray | acceptable; the basket reads as the source | acceptable, slightly worse than the card |
| Yummy!: lettuce, milk, cheese wedge as second foods; no voices | acceptable | acceptable |

## Still needs a real child or a real iPad
Touch accuracy and drag feel, safe areas, audio unlock, the wipe transition, animation timing (how long the star and the payoffs last), sound levels, and whether the faint cues (outlines on the body in Big and Little and Dress Up level 1) are visible at normal brightness.
