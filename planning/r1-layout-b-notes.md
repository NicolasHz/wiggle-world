# r1-layout-b notes

Layout polish for nine games. Only the game CSS files, `src/games/pop.js` and `tests/games/snack_test.py` changed. Game rules and levels are untouched. Every change was checked with screenshots at iPad landscape (1180x820), iPad portrait (820x1180), phone portrait (390x844) and phone landscape (844x390), at level 1 and the top level, before and after.

## Yummy!
Changed:
- Portrait: two animals now sit side by side at about 60vmin. Three or four animals go in two rows of two.
- The animal row has bottom padding of 8vh so the animals stand on the grass and stay clear of the bottom 48 px.
- Basket is 27vmin.

Not changed: iPad landscape layout is as before.

## Snack Time
Changed:
- Plate is `min(46vmin, 54vw)`. The dots card is at least 24vmin (`min(24vmin, 40%)`).
- Portrait gets a larger plate and friend.
- `snack_test.py` has a new check: at all four viewports the three spots on a plate do not overlap.

Not changed: fading the empty tray panel after the payoff. It was not requested.

## Picnic for Two
Changed:
- Portrait seats are raised and larger: `min(42vmin, 41.5vw)` wide and `min(60.7vmin, 96%)` tall.
- The basket is 12vmin. The cups were shrunk and moved so they no longer cover the faces.

Not changed: iPad landscape layout.

## Tidy Up
Changed:
- Portrait uses a column layout. The character is `min(50vmin, 46%)`.
- Boxes are `min(38vmin, ...)` and `min(31vmin, ...)`, so targets stay above 26vmin.

## Dress Up
Changed:
- The character is `min(78vmin, 97%)` tall in portrait.
- The door is `min(30vmin, 36%)`.

## Finger Paint
Changed:
- Paint pots are at the 96 px floor or 22vmin, whichever is larger, on phones and iPad portrait.
- In portrait the pot row is clear of the easel legs and the bottom 48 px. It uses `width: max-content` with a max width of the viewport minus 24 px.

Not changed, and why:
- iPad landscape pots are 130 px, not 180 px (22vmin). One column of five pots has to fit in 820 px of height.
- iPad portrait pots are 141 px in one row. The width does not allow five across at a bigger size, so the easel shrank about 10%.
- Phone portrait uses two rows (3 and 2) at the 96 px floor.

## Music Bars
Changed:
- Portrait padding is `24px 5vw 48px`. The bunny is `min(24vh, 40vmin)`.
- On phones (width up to 600 px or height up to 600 px) the lit ring is about 6 px wide (3 px white plus 6 px yellow).
- Portrait bars are as tall as the height allows: 87 px on iPad portrait (was 65) and 66 px on phone portrait (was 52).

Not changed, and why:
- Eight bars at 22vmin tall cannot fit in portrait, so bars are as tall as possible instead.
- iPad keeps the original lit ring.

## Pop!
Changed:
- The bubble outline is now in ink weight (stroke 3.5, full opacity). `art.js` is off limits, so this is a CSS override of the art's path.
- Freed Wiggles are 14vmin (115 px on iPad, 56 px floor on phones). The parachute canopy was raised to 22vmin to match.
- `pop.js`: the chute size is `clamp(22vmin, 88, 180)` and the rider size is `clamp(14vmin, 56, 130)`. The freed Wiggle spot on the hill is clamped to 0.7 radius from each edge. Before this, a freed Wiggle hung 3 px off the right edge on phone portrait.

## Build It
Changed:
- At levels 1 to 4 the toolbox is smaller, faded to 55% and tucked behind Bear's feet. It is not touchable.
- At level 5 the toolbox is a clear target: it sits above the character with a dashed-ink panel at 35% white behind it. A stronger panel washed out Bear's feet.
- iPad portrait uses the height. The build grew from 525x350 to 700x467.

Not changed, and why:
- Phone portrait keeps the old row layout. The build is limited by width there, so a column would not help.
- The toolbox art keeps its ink outline because `art.js` cannot change. It is faded and not touchable instead.
- The pulse still only runs while an odd part is held. `buildit.js` is untouched.

## Test results
Run from `tests/games` with the wiggle-world venv.

- yummy: page errors: none, RESULT: PASS
- snack: page errors: none, RESULT: PASS (includes the new overlap check)
- picnic: page errors: none, RESULT: PASS
- tidyup: page errors: none, RESULT: PASS
- dressup: page errors: none, RESULT: PASS
- fingerpaint: page errors: none, fingerpaint: PASS (0 failures)
- musicbars: page errors: none, musicbars: PASS (0 failures)
- pop: no FAIL lines, page errors: none (the test has no summary line)
- buildit: buildit: PASS (0 failures)
- `tests/lint_games.py`: lint: no problems
