# R1 layout A: Shape Shelf, Shape Box, Color Train, Big and Little

Branch r1-layout-a. Files touched: the four games (js/css as listed) and this note. No change to app.js, style.css, art.js or ww_test.py.

## Shape Shelf (U12, U24, E12)
Changed
- Level 5: the bed is 30vmin (was small), placed right next to Kitty and the shelf in one centred group, so it sits near the middle and well inside the screen at every size. Kitty is 42vmin tall on level 5 (48vmin without the bed), capped by the height.
- Level 4 (four cubbies): the landscape layout is centred with a 5vmin margin on each side, so the shelf keeps a margin from the right edge on iPad landscape.
- Portrait: cubbies keep a 3vmin margin each side; if that would take a cubby under 26.5vmin the layout falls back to the full width.
- New object sets (no plate, tent or wand): circle ball, clock, cookie, orange; square gift, frame, block, cushion; triangle watermelon, party hat, cheese wedge, pizza; star starfish, star cushion.
- Bed: white oval mat under it; it pulses (transform only) while the teddy is dragged. Reduced motion turns it off.
Not changed
- Levels, rules, cubby sizes (still at least 26vmin). shapeshelf_test.py needed no edit (it does not name the old objects).
Engine workaround
- The bed pulse uses `.stage:has(.ditem.dragging[aria-label="teddy"])` because the engine gives the scene no drag state.

## Shape Box (U8)
Changed
- Phone landscape (landscape and max-height 520px): the stage becomes a row like the engine `pair` layout, the pieces sit in a column at the right, the box takes the rest. Holes are at least 26vmin (101 px at 844x390).
- `audit.py phoneL` and `audit.py phoneL --max` no longer report SMALL-TARGET sbx-slot.
Not changed
- shapebox.js (useFit already scales the box to its zone), iPad layouts (the media query does not match).
Engine workaround
- `.sbx.lay{flex-direction:row}` copies the engine `.lay.pair` rule because the game cannot use the `pair` layout and keep portrait.

## Color Train (U9)
Changed
- In portrait (zone taller than wide) the train and rails ride higher by min(10% of the zone, 11vmin), on the hills, so the empty sky is not above a train at the very bottom. The riders stay on the grass below.
Not changed
- Wagon size (26vmin floor), the engine running off the right edge (by design), landscape. At iPad portrait L4 the left coupler is 16 px from the edge: no wagon is cut on the left; the three wagons are 213 px (at least 26vmin).

## Big and Little (U7, E10)
Changed
- Phone sizes (max-width or max-height 480px, item at its 96 px floor): the clothes are drawn 1.5x bigger inside their 96 px touch box. Big and little scale together, so the ratio is the same. The little drawing goes from about 40 px to about 57-63 px (level 4 uses 1.2x, its little is already 66-72 px).
- To make room, the rack and the column of clothes move 28 px left together; rack gap 8 px on phone landscape.
Not changed
- Ratio (0.52 and 0.72), the animals (big/little animal sizes and the rack distance), iPad sizes (no visible change).
- The little drawing is about 57-63 px, not 64 on every item: 1.6x gave 64 but the big boots then overlapped the little ones in the column on phone landscape.
Engine workaround
- A `span.bl-z` (display:contents) wraps the item art so CSS can scale the svg per level; the engine has no level class.

## Test results
- shapebox_test: RESULT: PASS (`audit.py phoneL` ALL CLEAN)
- shapeshelf_test: RESULT: PASS
- colortrain_test: RESULT: PASS (iPad portrait wagons >= 26vmin and on screen: PASS)
- biglittle_test: biglittle: PASS (0 failures)
- tools lint_games.py: lint: no problems
