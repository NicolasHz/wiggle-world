# Wiggle World: UI/UX review, round 2 (toddler-app designer)

Review only. No source file was changed. `tools/build.py` was not run. I looked at `docs/index.html` as built.

How I looked:
- 25 games, 4 screen sizes: iPad landscape 1180x820 (`ipadL`), iPad portrait 820x1180 (`ipadP`), phone landscape 844x390 (`phoneL`), phone portrait 390x844 (`phoneP`).
- Per game: resting first frame, piece held half way, over the right target, over a wrong target, after a wrong drop, and the finished round. Each at the lowest level and at the top level.
- Also the map, the map with the rest cue, calm mode and the grown-up panel.
- A DOM audit of every tap target (size, gap, distance from the bottom edge) at all four sizes.
- Motion and sound: from the source only. I did not watch video.
- Contact sheets: `planning/pictures/qa-r2-ux/` (31 JPEG files). Each cell is labelled `game viewport level_state`.
- Where a cell says MISSING, that state does not exist for that game (tap-only games have no drag frames). It is not a defect.

## 1. Summary

1. Verdict: no P0. A child cannot get stuck or be misled badly. The look is clean and the friends read well. But the "you are over the right place" glow is wrong in half of the drag games, and phones and portrait still look thin.
2. Counts: P0 = 0, P1 = 6, P2 = 16.
3. Most important: (a) the glow shows the right target while the piece sits on a wrong one (V1); (b) Sort baskets sit in the bottom 48 px (V2); (c) Color Train and Shape Box run to the screen edge in portrait and on phones, and Build It has stray drawing in its scene (V3, V4).

## 2. Round 1 items: status

Status words: fixed, still there, worse, or not re-judged (I did not look at it closely enough to say).

| Id | Topic | Status | Sheet / note |
|---|---|---|---|
| U1, U2, U6, U10, U15, U18, U28 | Fixed in round 1 | Fixed. I saw nothing that brings them back. | all ipadL sheets |
| U3, U5 | Thin pieces | Still there. Picture Puzzle L4 strips are about 85x35 in the tray on iPad, and under 96 px high on phones (100x50). Targets are 54 to 95 px high on phones. | ipadL-07, phoneL-03, phoneP-02 |
| U4 | Outline contrast | Partly fixed. Build It dashed outline is grey on a pale panel and is weak (see V4). | ipadL-07 |
| U7, E10 | Big and Little small items on phones | Still there. Little hat about 54 px (phoneL), 56x40 px (phoneP). iPad about 100 px. | phoneL-02, phoneP-01 |
| U8 | Shape Box on phone landscape | Fixed. Pieces in a column, about 80 px. Holes about 100 px. | phoneL-01 |
| U9 | Color Train engine and first wagon cut | Still there. On ipadP the first wagon is flush at x=0 and the engine is cut at the right edge. Worse on phoneP. | ipadP-01, phoneP-01 |
| U12 | Shape Shelf bed | Mostly fixed. The bed is next to the cat, about 230 px. But on L4 the target glow is not visible (see V12). | ipadL-04 |
| U13 | Sparse portrait and phone layouts | Still there. Color Train phoneP (wagons about 60x40 px), Build It phoneP (car about 220 px, friend about 50 px, empty top half), Daynight, Animals (3x4 grid with one lone card), Face. | phoneP-01 to -04 |
| U14 | Ghost cue style | Still there. The "what goes here" cue is a grey or lilac smudge in Big and Little, Dress Up, Snack (on the plate) and Picnic (on the plate). | ipadL-04, -06, -08 |
| U26 | Empty tray panel stays after the last piece | Still there in Picnic and Snack. | ipadL-06, -08 |
| U29 | Tray panels differ in width and style | Still there. Yummy has no panel, Build It and Shape Shelf use a floor strip, Picnic and Snack use a card. | ipadL-03, -04, -06, -07, -08 |
| U25 | Finger Paint pots | Still tight on phones: pots 96 px with an 8 px gap. On ipadP the pots sit exactly 48 px from the bottom. | phoneL-03, ipadP-02 |
| U16, U17, U19, U20, U21, U22, U23, U24, U27, U30, U31, U32 | Pop outline and freed Wiggles, Wantit garden cue, Yummy sizes, Music Bars ring, locomotive and lid "look touchable", Shape Shelf L4, Tidy Up fronts, Build It toolbox, Picnic basket, map art | Not re-judged. I did not check these closely enough to give a status. | |

## 3. New findings

Severity: P0 = child stuck or misled. P1 = clearly hurts play or looks broken. P2 = polish.

### P1

**V1 (P1) The glow points at the right target while the piece rests on a wrong one.**
- Seen in: Yummy L0 and L4 (carrot on the monkey, glow on the bunny), Shape Box L0 (square over the circle hole, glow stays on the square hole), Color Train L0 (red jelly on the blue wagon, glow on the red wagon), Shape Shelf L0 (ball over the square slot, glow on the circle slot), Big and Little L0 (hat on the bunny, glow on the bear), Picture Puzzle L0 (panel over the left slot, glow on the right slot), Bears L0 (bowl on the big bear, glow on the small bear), Sort L0 and L2 (yellow ball on the blue basket, glow on the yellow basket).
- Sheets: `ipadL-03`, `-02`, `-04`, `-07`, `-10`, `-11` (cells `4overwrong`).
- Why it matters: the glow says "yes, here". The child lets go and gets "no". A 2.5-year-old reads the glow as the answer. Shadow Match (`ipadL-05`), Tidy Up (`ipadL-06`), Picture Puzzle L4 and Bears L2 do it right: no glow on a wrong target. So the games also disagree with each other.
- Fix: `glow()` in `src/app.js` (about line 1425) picks the nearest target within `REACH` (1.1). `tryDrop` (about line 1444) uses `hitTarget`, which grows the target by 20% per side. In `glow()`, call `hitTarget` first. If the piece is inside a target, glow only that target, and only if it is the right one. Use the nearest-in-reach rule only when the piece is inside no target.

**V2 (P1) Sort baskets sit in the bottom 48 px.**
- Seen in: Sort, all sizes. Basket bottom is 33 px from the screen bottom on ipadL (basket 279 px) and ipadP (238 px), and 16 px on phones (133 px on phoneL, 101 to 113 px on phoneP).
- Sheets: `ipadL-11`, `phoneL-04`, `phoneP-03`.
- Why: the baskets are the drop targets. The iPad home bar and an edge swipe sit in that zone. A child who drops low can trigger a system gesture.
- Fix: `src/style.css` lines 224 to 226. Add bottom padding to `.baskets` (or the Sort stage), for example `padding-bottom:max(48px,8vh)`, and keep `align-items:flex-end`.

**V3 (P1) Color Train and Shape Box run edge to edge in portrait and on phones.**
- Seen in: Color Train ipadP (first wagon at x=0, engine cut off at the right), phoneP (worse). Shape Box lid and box fill the full width at 820 px and 390 px wide.
- Sheets: `ipadP-01`, `phoneP-01`.
- Why: the first wagon is a target and sits where the screen edge swipe lives. The engine looks broken when cut.
- Fix: `src/games/colortrain.css` and `src/games/shapebox.css`. Cap the train and box width to `calc(100% - 2*max(24px,4vw))`, and scale the train down with `transform:scale()` or a smaller wagon size when the stage is narrower than the train. Check `.ctr-wagon` and the engine's right offset.

**V4 (P1) Build It L4 has stray drawing and a faint outline.**
- Seen in: Build It L4, ipadL. A dotted rectangle around the toolbox (about 60 px wide, left of the truck), a pale white panel behind the outline, and a dashed truck outline in light grey on that pale panel. The tray at L4 holds three parts that differ in size (wheel, cab, bed).
- Sheet: `ipadL-07` (cells `buildit L4_1rest`, `L4_3over`).
- Why: the dotted rectangle looks like a second thing to drop on. The outline is the main cue for where parts go, and it is too weak. Weak outline plus a held wheel covering the slot makes the target hard to find.
- Fix: `src/games/buildit.css`. Remove or hide the dotted box on the toolbox. Make the outline darker (a grey with at least 3:1 against the panel, 4 px dash). Fill the empty slot with a soft tint of the part colour so it reads as a shape, not a line.

**V5 (P1) Portrait and phone layouts are sparse and tiny.**
- Seen in: Color Train phoneP (wagons about 60x40 px), Build It phoneP (car about 220 px, friend about 50 px, top half empty), Face phoneL and phoneP (face is the same size in both because the stage is sized by `vmin`, so portrait leaves the top and bottom empty), Daynight and Animals phoneP (lone tenth card).
- Sheets: `phoneP-01`, `-02`, `-03`, `-04`, `phoneL-05`.
- Why: the focal object is small, the screen is empty, and targets are near the 96 px limit. The child's eye has nothing strong to land on.
- Fix: size stages by the short and the long side. In `src/style.css` use `min(100%,calc(100vh - header))` or `vh` based sizes in portrait (`@media (orientation:portrait)`). Per game CSS: Build It `.bld-car` scale up in portrait, Colortrain wagon size up, Face stage `width:min(92vw,…)`.

**V6 (P1) Big and Little: small pieces on phones.**
- Seen in: Big and Little L3, phoneL and phoneP. Hats and scarf are 54 px (phoneL) and 56x40 px (phoneP). The little friend is also small.
- Sheets: `phoneL-02`, `phoneP-01`.
- Why: under the 96 px rule, and these are the pieces the child must lift. The hit area grows by 20%, but the child cannot see a 54 px target well.
- Fix: `src/games/biglittle.css`. Set `.bl-item` a minimum of `clamp(96px,22vmin,…)` on phones. The coat stand may need to move beside, not above, the friends.

### P2

**V7 (P2) Grey ghost cues look like smudges (U14).** In Big and Little the ghost hat above the bear's head is a grey blob. In Snack and Picnic the plate carries a grey-lilac ghost. In Dress Up the ghost shirt is a grey patch. Fix: draw the cue as a pale outline of the real shape in the item's own colour at 35% opacity (`src/games/biglittle.css`, `dressup.css`, `snack.css`, `picnic.css`).

**V8 (P2) Held piece hides what it lands on.** Color Train: the held jelly covers the wagon colour fully, so the colour match cannot be read in the last moment. Dress Up and Wantit: a held shoe or garment over the face reads as a beak or chin. Fix: while held, scale the piece to about 0.85 and set opacity to 0.92 (`.ditem.held` in `src/style.css`, around the drag styles), or lift it about 12 px above the finger.

**V9 (P2) Done star covers content.** Shape Box (friend's face), Snack (the dots card), Picture Puzzle (pig's ear), Bears L2 (big bear's ear). It lasts 1.6 s. Fix: `.bigstar` in `src/style.css` line 44. Move it to a fixed place at the top centre (`top:max(4%,3vmin)`) and shrink it to 16vmin. Or place it per game in the game CSS where the top is busy.

**V10 (P2) Picture Puzzle L4 strips are thin.** Tray strips about 85x35 px on iPad, 100x50 on phones. Targets under 96 px high on phones. Fix: `src/games/picpuzzle.css`. Make L4 strips at least 96 px high on phones, or cut the picture into two or three pieces on phones.

**V11 (P2) Plates are under 96 px high on phones.** Picnic plates 140x73 (phoneL), 162x84 (phoneP). Snack plate 179x93 (phoneL). Fix: min-height 96 px on `.pic-plate` and `.snk-plate` (`src/games/picnic.css`, `snack.css`).

**V12 (P2) Shape Shelf L4: the glow is not visible.** In `3over` the held cushion covers slot 3 and no rim shows. In `4overwrong` the right slot shows nothing. The L0 glow is visible. Fix: `.shf-slot.near .shf-glow` in `src/games/shapeshelf.css`. Draw the glow outside the slot (`outline` or `box-shadow` with 10 px spread) so the held piece cannot cover it.

**V13 (P2) Thin glow in Shape Box, Shape Shelf and Color Train.** These three override `.near` with `box-shadow:none` and use a thin glow element. It is visible but weaker than the 6 px white plus 12 px yellow ring used by all the other games (`src/style.css` line 354). Fix: use the same ring width in the three overrides.

**V14 (P2) Touch targets under 96 px.** Flower can and sun: 84 px on phones. Cake blow button: 84 px on phones. Music Bars star: 88 px on phones. Face parts: nose 34x26 (phones), 65x49 (ipadL); mouth 79x25 (phones), 151x48 (ipadL); only the eyes are about 104 px on ipadL. A miss on a face part only draws the tap ring, so nothing breaks. Fix: `.toolbtn` and the blow button to `min-width/height:96px` in `src/style.css` and the game CSS. For Face, add a transparent larger hit shape in the `part()` helper in `src/app.js` (about line 855) or in `artSet().kidFace`.

**V15 (P2) Gaps under 16 px.** Finger Paint pots on phones: 8 px. Animals cards on phones: 11 to 12 px. Shape Box holes on phoneP: about 13 px. Music Bars bars: 6 to 8 px (inherent to the game; the bars are big). Fix: add `gap:max(16px,2.5vmin)` to `.pots` and `.animal-grid` in the game CSS.

**V16 (P2) Peek sits close to the bottom.** ipadL friend bottom is 16 px from the edge. phoneL friend is 20 px from the edge, bushes 41 px. On ipadP and phoneP the friend is exactly 48 px. Fix: `.peek` in `src/style.css` lines 124 to 128: raise the bottom padding to `max(11vh,64px)`.

**V17 (P2) Bath: mud covers the friend's face on every size.** The face is the thing the child bonds with. The child scrubs it away, so it is a game, but at rest the friend's eyes cannot be seen. Fix: place the mud blobs on body and arms first, and leave the eyes and nose clear. Edit the blob positions in the Bath code in `src/app.js` (about lines 1100 to 1135).

**V18 (P2) Cake: the blow button is grey at rest.** It looks disabled until five candles are on. A child cannot tell it will work later. Fix: the blow button style in `src/style.css`: keep the full colour and pulse it once candles are on, show it at 60% opacity at most.

**V19 (P2) Map details.** The gear overlaps the bear island on phoneL. On the rest-cue map the moon overlaps the Shape Box lid on phoneL. Calm mode has no marker on the map (a grown-up cannot tell it is on). Sheets: `misc-landscape-map-rest-calm`, `misc-portrait-map-rest-calm`. Fix: move the gear in the map CSS (`src/style.css`, the map and gear rules around lines 316 to 325). Place the moon in a corner free of islands.

**V20 (P2) Grown-up panel.** It is clearly adult and readable. Small problems: on phoneL it needs scrolling and Done is out of sight at first; on phoneP the "Things to say while playing" row wraps; on ipadP it is only about 410 of 820 px wide and the footer text is about 12 px; on ipadL the footer text is small; the bright map stays behind it. Sheets: `misc-landscape-gear`, `misc-portrait-gear`. Fix: `.panel` in `src/style.css` lines 316 to 334. Add `width:min(560px,100%)` on tall screens. Pin Done at the bottom with `position:sticky;bottom:0`. Make `.panel .credits` 14 px. Add a dark backdrop (`background:rgba(0,0,0,.45)`).

**V21 (P2) Shadow Match.** The finish flashes the whole room to bright cream. It is quick, but it is a big brightness jump in a dark room, in a game that is likely played near bedtime. The L4 rocket shadow is blurry on phoneP. Fix: soften the flash to a 40% overlay in `src/games/shadowmatch.css`. Render the rocket shadow from vector at the real size on phoneP.

**V22 (P2) Dead code.** `src/app.js` still holds the old emoji and text paths of the legacy games. I did not prove they are unreachable. HANDOFF says to delete replaced legacy code before the merge to `main`. Fix: after the merge check, remove it.

## 3a. Mid-drag frames, game by game

Read from the `3over` and `4overwrong` cells. "Right glow on wrong piece" = V1.

| Game | Held piece (look) | Glow over the right target | While over a wrong target | Note |
|---|---|---|---|---|
| Wantit | Clear. Over the friend it hides the friend's face (ball over bunny, sneakers over cat) | Not captured in detail | No glow on the wrong item, by design | The held sneakers read as a beak (V8) |
| Shape Box | Piece above the hole (fixed) | Thin yellow rim under the hole | Glow stays on the right hole. Mismatch | V1, V13 |
| Color Train | Jelly fully covers the wagon colour | Yellow rounded square around the wagon | Glow stays on the right wagon. Mismatch | V1, V8 |
| Yummy | Clear | Yellow rounded frame on the right friend | Glow stays on the bunny while the carrot is on the monkey or dog. Mismatch | V1 |
| Big and Little | Clear | Yellow frame on the right friend | Glow stays on the bear. Mismatch | V1 |
| Shape Shelf | Clear | L0: ring on the slot. L4: no visible glow | L0: glow stays on the circle slot. Mismatch. L4: nothing | V1, V12 |
| Shadow Match | Clear | Yellow glow on the right shadow disc | No glow. Correct | The reference behaviour |
| Snack | Clear | Yellow rounded frame on the plate | One plate only, nothing to mismatch | |
| Tidy Up | Clear | Yellow frame on the right container | No glow. Correct | The reference behaviour |
| Picture Puzzle | Clear | Yellow frame on the right slot | L0: glow stays on the right slot while the panel is on the left. Mismatch. L4: no glow. Correct | V1, V10 |
| Build It | Wheel is big and clear | Tall yellow rectangle on the slot | Wheel over the bear is in no target, so the glow is fair | V4 |
| Dress Up | Garment over the face (beak look) | L0: big yellow rectangle around the whole friend | L2 to L4 (3 parts): not examined in detail | V8 |
| Picnic | Clear | Yellow rim on the plate | Not examined in detail | |
| Bears | Bowl over the big bear's face | Yellow frame on bear and table | L0: glow stays on the small bear. Mismatch. L2: no glow. Correct | V1 |
| Sort | Ball covers most of the basket | Yellow frame on the basket | Glow stays on the right basket. Mismatch | V1, V2 |

Games with no drag (Pop, Music Bars, Finger Paint, Peek, Animals, Bath, Flower, Face, Cake, Daynight) have no mid-drag frame. Bath is a rub: the finger and sponge are the feedback.

## 4. Cross-game states

The common pattern: idle = piece at rest with a soft shadow, hand after 1.9 s on the first round; held = piece lifted above the tray; over-target = yellow rim, scale 1.06; placed = snaps in with the plunk sound; wrong = slides back, right target wiggles at 150 ms; done = star and confetti.

| Game | Idle | Held | Over-target | Placed | Wrong | Done | Odd |
|---|---|---|---|---|---|---|---|
| Wantit | Friend with a bubble, two items | Normal | No glow on a wrong item | Normal | Item slides back | Friend dressed, star | Choice game: no wrong glow by design |
| Shape Box | Box with lid | Normal | Thin glow element | Normal | Right hole wiggles | Lid opens, star on face | Glow thin; lid shape |
| Color Train | Wagons and engine | Covers wagon | Thin glow element | Normal | Right wagon wiggles | Jellies on wagons | Glow thin; edge cut |
| Yummy | No panel | Normal | Frame on friend | Normal | Normal | Star over a friend | No tray panel |
| Big and Little | Ghost smudge | Normal | `.bl-z.near>svg` scales | Normal | Normal | Friends dressed, star | Ghost cue; scale glow |
| Shape Shelf | Shelf with slots | Normal | Thin glow element | Normal | Normal | Items shown, star | L4 glow not visible |
| Shadow Match | Dark room | Normal | Normal | Normal | No glow on wrong | Room flashes cream | Flash; correct wrong-glow |
| Snack | Plate and tray | Normal | Frame on plate | Normal | L4: pulse on dots card | L4: friend eats after 2 s of no touch | L4 ends by waiting |
| Tidy Up | Containers | Normal | Frame on container | Normal | No glow on wrong | Star | Correct wrong-glow |
| Picture Puzzle | Faint picture | Normal | Frame on slot | Normal | Right slot tilts | Whole picture, star | L4 strips thin |
| Build It | Outline of the vehicle | Normal | Tall rectangle | Normal | Normal | Star over the vehicle | Faint outline |
| Dress Up | Ghost smudge | Garment over face | Whole friend (L0) or 3 parts | Normal | Slides back, right part lights | Dressed friend | L0 whole-friend target |
| Picnic | Plates and basket | Normal | Rim on plate | Normal | Normal | Empty tray stays | Empty panel |
| Bears | Bears at tables | Normal | Frame on bear and table | Normal | Normal | Star | |
| Sort | Baskets on blanket | Covers basket | Frame on basket | Normal | Right basket tilts | Star over a row of baskets | Baskets near the bottom |

## 5. Motion and sound (from the source only)

- Demo hand: 1900 ms on the first round. Idle hop at 5 s. Hand at 10 s. The hand shows at once after two drops that reach nothing.
- On a wrong try the right target wiggles at 150 ms. The hand shows on the second wrong try. The wrong targets fade on the third.
- Finish: `sfx.yay` after `PACE.party` (300 ms). The next round starts after `PACE.round` (2500 ms). The star animation `starpop` runs 1.6 s. Confetti is 48 pieces.
- Confetti is hidden in calm mode and with reduced motion (`src/style.css` lines 523 and 524). The star stays.
- `sfx.oops` is quieter than `sfx.plunk`. All sounds are normalised to one level.
- Tap ring: 13vmin, white, 0.42 s, on every touch except Pop, Finger Paint and Music Bars.
- Two things for the real device: the Shadow Match flash (V21) and the 2.5 s pause before the next round (too long for some children, too short for others).

## 6. What only a real iPad and a real child can answer

- Does a child see the glow as "yes"? V1 is a reading of the frames. A child may ignore the glow and look at the friend.
- Do wrong drops near the bottom edge (V2) trigger a system gesture on a real iPad with the home bar?
- Is 96 px enough for fingers of a 2.5-year-old, or do children need 120 px? A child may also use a whole hand.
- Does the 20% hit growth feel fair, or does it make the child feel "I was on the other friend"?
- Are the ghost cues (V7) understood at all? Does the child see them as "put it here"?
- Is the 2.5 s pause (`PACE.round`) too long, so the child walks away? Is the first-frame demo hand at 1.9 s too early?
- Does the Shadow Match flash upset a child in a dark room?
- Is the 3 s hold for the grown-up panel found by children by accident?
- How does the real device render the thin glows (V13) in sunlight? The iPad screen at low brightness may hide them.
- Do the phone sizes matter at all? The brief names an iPad. Phone fixes (V5, V6, V10, V11, V14, V15) are only worth doing if phones are a real use.

## Not covered

- No video. Animation timing is from source only.
- Not re-judged round 1 items are listed in section 2.
- I did not read `planning/ux.md`, `qa-r2-toddler.md`, `qa-r2-pediatric.md` or `qa-r2-education.md`. Some findings may overlap with them.
