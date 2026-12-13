# Wiggle World: Release 1 build plan

Owner approved the merged game list on Dec 10. Source specs: `educator.md` (sections 3, 4, 6), `ux.md` (incl. "Addendum: benchmark measurements"), `bimiboo-mechanics.md` (reference only; never copy art). Art names below are provisional; the final names are in `art-manifest.md`. Art is final (Dec 10): 163 objects, 16 critter kinds, builds car/truck/train/boat/house, 12 scenes. There is no plain `hat`: use `beanie`, `sunHat`, `cap` or `partyHat`. Scenes come from `ART.scene(kind)`; app.js's old backdrops are only a fallback.

## Phases and gates

| Phase | Who | Output | Gate to pass |
|---|---|---|---|
| 1. Engine, shell, art (running) | Dev engineer + artist, in parallel | Engine and shell in `src/app.js`, game registry, `src/games/_example.js`, `src/art.js`, `dev-notes.md`, `art-manifest.md` | Lead: zero page errors, scripted play-through passes, 5 viewports OK, art sheet reviewed and shown to the owner |
| 2. Build the 16 games | 3 game engineers in parallel, each only in their own files | `src/games/<id>.js` (+ optional `.css`), one play-through script per game in `tests/games/` | Each engineer: definition of done (below) for every game they own |
| 3. Review | Education specialist + UI/UX designer, resumed with their context | `review/qa-r1.md`: issues ranked P0 / P1 / P2 with screenshots | Lead triage |
| 4. Fix and ship | Same 3 engineers fix their own games; lead integrates | Full regression at 5 viewports; merge to `main` (publishes GitHub Pages) + preview link | Owner tests on the iPad with the toddler |

Branching: all work happens on a `rebuild` branch. `main` (and so the live GitHub Pages site) keeps the current version until phase 4, so the toddler can keep playing it. The lead commits after each gate.

## Who builds what (balanced so no engineer owns more than 6 games, and clothes-based games stay together)

| Engineer | Games |
|---|---|
| A: shapes and sorting | Shape Box, Shape Shelf, Color Train, Shadow Match, Tidy Up (incl. Pond Clean-up rounds) |
| B: quantity and care | Snack Time, Picnic for Two, Yummy!, What Do I Want?, Pop! |
| C: part-whole, clothes, toys | Big and Little, Dress Up, Build It, Picture Puzzle, Music Bars, Finger Paint |

## Map during Release 1
The 16 Release 1 games first, in this order: Pop!, What Do I Want?, Shape Box, Color Train, Music Bars, Yummy!, Big and Little, Shape Shelf, Shadow Match, Finger Paint, Snack Time, Tidy Up, Picture Puzzle, Build It, Dress Up, Picnic for Two.
Then the existing games that have no Release 1 replacement yet stay, unchanged, after them: Peekaboo, Animal Sounds, Bear Family, Bath Time, Grow a Flower, Birthday Cake, My Face, Color Sort, Day and Night. They are replaced in Releases 2 and 3.
Games superseded by a Release 1 game are removed when it lands: Balloon Pop and Fruit Bubbles (Pop!), Shape Sorter (Shape Box), Shape Hunt (Shape Shelf), Hungry Monster (What Do I Want?), Who Eats What (Yummy!), Let's Count and Feed My Friend (Snack Time), Puzzles (Picture Puzzle), Build a House and Things That Go (Build It), Dress Up (new Dress Up).

## Definition of done (every game)
1. Registered through `WW.registerGame`, lives only in `src/games/<id>.js` (+ `.css`), touches no other file.
2. No text, no numerals except where the spec allows (Snack Time and Egg Nests top levels only), no emoji: every picture comes from `art()` / critters / scenes. Lint: `grep -P '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' src/games/*.js` returns nothing.
3. Only on-screen control is the engine's back button. No title, no stars, no tray chrome beyond the spec.
4. Uses the engine's drag (or tap) helpers, wrong-try ladder, idle demo hand, pacing constants and mastery API; a run is 3 rounds at the current level; the level is saved; the run ends in the engine's celebration and return to the map.
5. Sizes per the ux.md addendum: draggables 22vmin (96 px floor), gaps 8vmin, targets at least 26vmin, main character about 50vmin, nothing interactive within 48 px of the bottom edge.
6. Targets sit in the scene. A tray only when the items are a supply to choose from (Snack Time pile, Build It parts, What Do I Want? choices).
7. Island picture through `mini`: a miniature of the game's own scene, character and props.
8. Its play-through script completes every level at 1180x820 and 390x844 with zero page errors; screenshots of L1 and the top level at 1180x820, 820x1180 and 844x390 are reviewed by the engineer.
9. Sounds: only the engine's samples. No new synthesized beeps.
10. Performance: no CSS `filter` on moving elements and no blur; shadows are drawn into the SVG (iPad Safari slows down with filters on many elements).

## The 16 games

Full specs are in educator.md (the number after each name is its section 3 / 6 entry). This table fixes the decisions the spec leaves open.

### Engineer A

**Shape Box** (6). Scene: bedroom (playroom floor). Cast: a Wiggle inside the toy box. Layout: toy box centre with the shape lid (targets in scene), loose shape pieces on the rug in front. Levels: L1 circle + square; L2 + triangle; L3 3 pieces, one star or heart; L4 4 holes, all pieces one colour. (L5 gem shapes waits for Release 3.) Payoff: lid flips open, Wiggle jumps out and waves. Art: `toyBox` (lid part), `Shape` pieces and holes. Mini: toy box with a Wiggle peeking out and a circle piece.

**Shape Shelf** (7). Scene: bedroom (Kitty's). Cast: Kitty, waiting then happy. Layout: `shelf` with shape cubbies on the wall (targets), objects loose on the `rug`. Levels: L1 circle + square cubbies, ball + gift; L2 + triangle (watermelon slice); L3 3 cubbies, 5 objects; L4 + star cubby, 6 objects; L5 one object (teddy) belongs nowhere and goes on the `bed`. Object sets: circle = ball, clock, cookie, plate; square = gift, frame, block, cushion; triangle = watermelon, partyHat, tent, cheeseWedge; star = starfish, wand. Payoff: Kitty lies down on the tidy rug. Mini: shelf with a ball in the round cubby, Kitty beside it.

**Color Train** (8). Scene: meadow. Cast: Wiggles as riders. Layout: train across the middle (wagons are targets), riders loose on the grass below. Levels: L1 2 wagons from red/blue/yellow/green, 4 riders; L2 3 wagons, 6 riders; L3 3 wagons, riders with different ears and faces; L4 a look-alike pair (red+pink or blue+purple) plus one other. Payoff: train whistles and drives off (keep within the 2.5 s round pause). Art: `wagon({c})`, train engine whole from `vehicles.train`. Mini: engine + 2 coloured wagons with Wiggles peeking out.

**Shadow Match** (15). Scene: bedroom, evening tint (a semi-transparent dark overlay, not a filter). Layout: shadows on the wall (targets, `shadow: true`), toys loose on the floor. Levels: L1 2 toys with very different outlines (ball, giraffe); L2 3 toys; L3 4 toys; L4 3 similar outlines (toyCar, bus, toyTruck); L5 one shadow rotated about 30 degrees. Payoff: each shadow lights up in the toy's colours; at the end the lamp comes on. Mini: a giraffe and its shadow.

**Tidy Up** (18 + Pond Clean-up). Bedroom rounds: scene bedroom (Puppy's room); containers `toyBox`, `closet`, `fridge` (L3+), each with one example inside (removed at L4); items loose on the rug. Levels: L1 2 containers, 4 items; L2 2 containers, 6 items; L3 + fridge, 6 items; L4 3 containers, 8 items, no examples. Pond rounds alternate at the same level: scene garden (pond); Kitty with `pondNet`; tap a floating thing to net it, then drag to `fishBowl` or `bin`; L1 2 fish + tinCan + oldBoot; L2 6 things; L3 + a duck that goes to the bank; L4 8 things incl. bottle and frog. Payoff: Puppy curls up on the clear rug / the pond water clears and fish jump. Mini: toy box with a teddy and a shirt beside it.

### Engineer B

**Snack Time** (12). Scene: kitchen/picnic. Cast: rotating critter (bunny, puppy, bear, penguin) holding a `plate`. Layout: critter + plate centre; food pile in a tray (supply). Levels: L1 plate shows 1 or 2 food-shaped spots (ghost art), exact pile; L2 1 to 3 spots, exact pile; L3 pile has 2 extra, extras bounce off a full plate; L4 no spots, a `domino` card with 1 to 3 dots, spots appear as a hint after 5 s. Never above 3, no numerals. Each item plays the next note of do-re-mi (xylophone sample). Payoff: critter eats them one at a time to the same three notes. Mini: bunny with a plate of two carrots.

**Picnic for Two** (13). Scene: garden with `picnicBlanket`. Cast: Puppy and Kitty, each with a plate. Layout: `basket` of strawberries between them (supply). Levels: L1 2 strawberries, 1 spot per plate; L2 4, 2 spots each; L3 6, 3 spots each; L4 no spots, plates take up to 3, the friend with fewer holds out the plate; L5 one plate starts with 1. Wrong try: a full plate nudges the strawberry half-way to the other plate. Payoff: both eat and clink `cup`s. Mini: two plates with strawberries on a blanket.

**Yummy!** (17). Scene: farm. Cast: animal critters (bunny, monkey, kitty, mouse, puppy). Layout: animals standing in the scene (targets), foods loose in front; extra food goes back to the `basket`. Levels: L1 bunny/carrot + monkey/banana; L2 3 animals (add kitty/fish, mouse/cheese, puppy/bone); L3 3 animals, 4 foods (one extra); L4 4 animals; L5 two foods per animal (bunny also lettuce). Wrong try: animal sniffs and turns away kindly, the right animal licks its lips. Payoff: chomp sample + the animal's happy bounce. Mini: monkey with a banana.

**What Do I Want?** (27). Item rounds: scene bedroom (getting ready by the door); a critter with a `thoughtBubble` showing the item; choices in a tray (supply). Garden rounds: scene garden; Bunny's basket shows a vegetable; three plants in soil, drag one up to pull it out. Levels: L1 2 choices of different kinds; L2 3 of different kinds; L3 3 of the same kind (beanie, sunHat, cap in different colours); L4 garden rounds, vegetable half hidden; L5 the bubble shows the item in grey (no colour). Wrong try: critter tilts its head, looks back at the bubble, the bubble pulses. Payoff: critter uses the item for 1.5 s, walks on. Mini: puppy with a thought bubble holding a ball.

**Pop!** (1). Scene: meadow (sky above a hill). Layout: balloons drift up from behind the hill; tap to pop. Levels: L1 4 big slow balloons; L2 6 at normal speed; L3 some are bubbles with a fruit that drops into a `basket`; L4 two balloon sizes (small ones faster). Each popped balloon frees a tiny Wiggle that floats down on a `parachute` and waves. After 15 pops all Wiggles cheer and the run ends. No wrong tries; a missed tap makes a small ripple. Mini: two balloons rising from an island hill.

### Engineer C

**Big and Little** (10). Scene: bedroom by the door with a `coatRack` and a `window` (snow). Cast: Big Bear and Little Bunny (critter `size`). Layout: both animals standing (targets, with faint outlines where the item goes); clothes hang on the rack (supply). Levels: L1 hats only (big + little); L2 hat + scarf; L3 hat + scarf + boots; L4 sides swap each round and sizes are closer (100 vs 70 percent). Wrong try (the one game where the error is shown): the item is tried on for 1 s (big hat over Bunny's eyes, little hat perched on Bear), a soft giggle, then it slides back. Payoff: both go out of the door into the snow. Mini: Big Bear and Little Bunny in matching hats.

**Dress Up** (26). Scene: bedroom with `window` (sun or snow). Cast: one critter per run (rotate kinds). Layout: critter centre (target, items snap to body parts), wardrobe items loose beside. Levels: L1 hat + shirt + shoes with faint outlines, any order; L2 5 items, no outlines; L3 window shows sun or snow, 3 right items + 1 for the other weather; L4 2 from the other weather; L5 free wardrobe of 8, no goal (unlocked reward). Wrong-weather item: the critter fans itself or shivers for 1 s and hands it back. Tap a worn item to take it off. Payoff: dressed critter poses and walks out of the door into the weather. Mini: kitty in a sun hat beside a sunny window.

**Build It** (21). Scene: garage/road. Cast: Bear the mechanic (bear wearing a `cap`) and a friend waiting. Layout: dotted vehicle outline in the scene (targets), parts in a tray (supply). Levels: L1 car body in place, add 2 wheels (either spot); L2 wheel, wheel, roof; L3 truck: 2 wheels, cab, load box; L4 a new build each round (train engine, boat, house: wall, roof, door, window); L5 one part from another build is in the tray and goes back in the `toolbox`. Payoff: ratchet click per part; the finished vehicle makes its sound (horn or train sample), the friend climbs in, it drives off. Mini: a half-built car with one wheel beside it.

**Picture Puzzle** (20). Scene: meadow with an easel board. Pictures are composed from our art (scene crop + critter + object) with something different in each quarter. Levels: L1 2 pieces (left, right); L2 3 horizontal strips of one standing critter (head, body, legs) onto a faint copy; L3 2x2; L4 4 pieces around a dark silhouette of one object, no faint picture; L5 two critters side by side, 6 strips. (Rotate-tile waits until 3.) Wrong try: the piece slides to the board edge, not back to the tray; its own slot pulses. Payoff: seams vanish and the picture animates for 2 s. Mini: a 2x2 puzzle with one piece lifted.

**Music Bars** (3). Toy, no levels. Scene: bedroom. Bunny dances on every note; star button plays a short tune with the bars lighting up. Change from today: swap emoji/old art for art set, apply the new chrome. Mini: xylophone with Bunny.

**Finger Paint** (4). Toy, no levels. Scene: bedroom with an easel page. 5 `paintPot`s (red, yellow, blue, green, rainbow). The `bin` shakes on the first tap and clears only on a second tap. Each stroke plays a soft xylophone note. Mini: easel with a rainbow stroke.

## Phase 3 review (what the reviewers check)
- Education specialist: does each game teach its one skill, is level 1 winnable by a 2-year-old on the first try, does each level add exactly one idea, is every instruction understandable with no words, does the wrong-try ladder avoid frustration.
- UI/UX designer: sizes, spacing, bottom margin, back button, demo hand timing, pacing, consistency with the art set, 5 viewports, map order and minis.
- Both work from screenshots and the play-through scripts, write to `review/qa-r1.md`, rank issues P0 / P1 / P2.

## Risks and how we handle them
- Agent context or credit limits: no engineer owns more than 6 games; every agent keeps a progress log and saves after each game, so a restart resumes where it stopped.
- Name drift between art and games: engineers use names from `art-manifest.md` only; `art()` shows a grey placeholder (never an emoji) when a name is missing, and the lint step catches emoji.
- iPad performance: filter-free shadows, one SVG per scene, no blur.
- iOS audio: engine already unlocks on first touch and recovers after interruptions; games only call `sfx` / `playSfx`.
- The real test is the toddler: after Release 1 ships, the owner watches 10 minutes of play and notes where the child gets stuck or loses interest; that feedback orders Release 2.
