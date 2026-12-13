# Wiggle World: UX review and rebuild specification

Reviewed build: `docs/index.html` (from `src/app.js`, `src/style.css`, `src/data.js`).
Screenshots: `planning/pictures/ux-review/` (individual PNGs named `<viewport>-<game>.png`; contact sheets `sheet-A.png` to `sheet-K.png`).
Viewports: iPad landscape 1180x820 (`ipadL`), iPad portrait 820x1180 (`ipadP`), phone portrait 390x844 (`phoneP`), phone landscape 844x390 (`phoneL`).

How this was tested, and what was not:
- Desktop Chrome with touch emulation, driven by Playwright. 32 islands opened on iPad landscape for 24 games plus 8 more in the interaction pass; 13 games on each of the other three viewports. One story game (Who Eats What) was played through to the end screen on all four viewports.
- Not tested on a real iPad. Emoji in my screenshots are Chrome's Noto set; on iPadOS they will be Apple's glossy set, which clashes more with the flat art than the screenshots show. Statements about iPadOS edge gestures come from platform behaviour, not from a device run.
- Not tested with a child. Every number below is a design decision to be confirmed in a 10-minute session with the 2.5-year-old.
- Bimi Boo observations come only from the eight owner photos.

---

## 1. Verdict and top 10 problems

**Verdict**

1. The foundations are sound: wordless, no fail state, generous drop magnets, a demo hand, spring-back on a miss, per-finger drags, no text selection or zoom. This is not a rewrite from zero.
2. It still reads as an app with screens and chrome, not a world: a logo bar, a text title pill in every game, a star counter, white tile grids and a five-button end dialog. Bimi Boo has none of these.
3. Objects are too small and the stage is mostly empty. Draggables are 15vmin and scenes use about 15% of the screen; Bimi Boo's are roughly 22 to 25vmin with a character at 35 to 45% of screen height.
4. Three art styles are mixed on screen at once: flat SVG without outlines, SVG with dark outlines (Shape Hunt), and system emoji as the main objects in at least 13 games.
5. Pacing was designed around spoken lines that no longer exist, leaving 3 to 5.5 seconds of silence after every success. Fixing chrome, scale, emoji and pacing gets most of the way to the reference standard.

**Top 10 problems, ranked by harm to a 2-year-old**

| # | Problem | Seen in | Fix |
|---|---|---|---|
| 1 | **Dead time after success.** Next round arrives 3000 ms (Choose), 3800 ms (Counting), 4600 ms (story games), 5200 ms (Puzzles), 5500 ms (Bath) after the correct action. Those gaps held voice lines; now nothing happens and the child taps randomly or leaves. | Code: `Choose` line 323, `DropGame.finish` line 1215, `Puzzle` line 840, `Bath` line 958 | Correct answer to next prompt: 1600 ms. Round complete to next round: 2500 ms. See section 4.6. |
| 2 | **Draggables sit on the bottom edge.** Tray items end 20 px from the bottom on iPad and 10 px on phone. An upward drag from there competes with the iPadOS home-indicator swipe, and the item is hidden under the heel of the hand. | `ipadL-shape-hunt.png`, `ipadL-color-train.png`, `phoneP-tidy-up` in `sheet-F.png` | No interactive element within 48 px + safe-area inset of the bottom edge. Tray band is raised (section 3.1). |
| 3 | **System emoji are the main objects** in Animal Sounds, Things That Go, Who Eats What, Tidy Up, Feed My Friend, Let's Count, Big and Small, Hungry Monster, Find the Animal, Shadow Match, Fruit Bubbles, Puzzles, Bath Time; also 7 island icons. They look different on every device and never match the custom art. | `sheet-B.png` (Animal Sounds, Puzzles), `sheet-A.png` (Tidy Up, Who Eats What), `sheet-J.png` (Things That Go) | Replace with one SVG set in the house style (section 5.5). Interim: bundle one open-licence SVG emoji set so every device shows the same picture. |
| 4 | **Objects and characters are too small; scenes are empty.** Build a House outline is 135 px wide on an 1180 px screen. The Color Train is 350 px wide under 300 px of empty sky. Tidy Up's helper dog is about 75 px. Shape Hunt has no character at all. | `sheet-A.png` (Build a House, Color Train, Tidy Up), `ipadL-shape-hunt.png` | Standard layout with size floors: draggable 18vmin, target 1.25x draggable, character 38 to 45% of the short side (section 3). |
| 5 | **Portrait home map gives no sign that it scrolls.** On phone portrait exactly 2 columns fit with a 3 px sliver of the third; on iPad portrait 3 columns with 16 px clipped. 24 of 32 games are invisible. | `phoneP-home` in `sheet-F.png`, `ipadP-home` in `sheet-E.png` | Column pitch = viewport width / (n + 0.5) so half an island always peeks; one auto-nudge on load (section 2.1). |
| 6 | **End screen is a decision dialog.** Five buttons (circular arrow, house, three random game tiles) in a modal over a dimmed game. A circular arrow means nothing at 2. The three tiles use a different tile style from the islands. | `ipadL-endcard.png`, `sheet-K.png` | Delete `EndCard`. Celebrate for 2500 ms, then return to the map automatically with the played island centred (section 2.4). |
| 7 | **Text and counters occupy the best corner.** The title pill ("Shape Hunt") and 100 px top bar take 12% of iPad height and 19% of phone-landscape height. The star pill overlaps the window in room scenes and the sun in meadow scenes. | `ipadL-bear-family.png` (stars over window), `sheet-G.png` (phone landscape) | Remove `.gtitle`, `.levels`, `.homebar` logo. Back button floats over a full-bleed scene. |
| 8 | **Tile-grid games are menus, not scenes.** Animal Sounds shows 11 white tiles covering the barn; Things That Go shows 10. Eleven choices is too many at this age and nothing is "in" the world. | `ipadL-animal-sounds.png`, `ipadL-things-that-go.png` | 4 to 5 animals standing in the farm scene at 22vmin each, swapped for new ones after all are tapped (section 3.6). |
| 9 | **Low contrast between object and ground.** Green blobs on green grass (Color Train), ivory bones on light green (Feed My Friend), white tables on a cream wall (Bear Family), white islands' icons with no grounding. Flat art without an outline needs strong value contrast and does not have it. | `sheet-A.png` (Color Train, Feed My Friend), `ipadL-bear-family.png` | Rule: every touchable object gets a 4-unit ink outline and a contact shadow; scenery gets neither (section 5.2). |
| 10 | **Grown-up gate is too weak and too attractive.** A 52 px gear at full contrast opens after 900 ms with a ring that fills while held. Toddlers press and hold constantly. Separately, Finger Paint's clear button sits directly under the colour swatches. | `ipadL-gear-holding.png`, `ipadL-settings.png`, `ipadL-finger-paint.png` | Gear 44 px at 40% opacity, 3000 ms hold, ring appears only after 600 ms. Move the clear button to the opposite side from the swatches. |

Also worth knowing (not in the top 10):
- Big and Small asks "which one?" using a single picture in a speech bubble; without voice the only cue is that picture's size. Replace with the drag-to-match form (big thing to big character) that Bimi Boo uses.
- A correct drop teleports: the tray item's transform is reset with no transition and the item is redrawn inside the target (`dragStart` `up`, `ok` branch).
- `pointercancel` is handled as a drop, so a system gesture that cancels a drag can register a wrong answer and play the "oops" sound.
- A second finger on an item that is already being dragged attaches a second set of listeners to it.
- Phone landscape leaves a 216 px tall scene for story games; items are 74 px.

---

## 2. Navigation spec

### 2.1 Home map

**Keep**: horizontally scrolling sea of islands, staggered columns, one island per game, no text.

**Remove**
- `.homebar` and the "Wiggle World" logo and wordmark. The map is full-bleed from the top edge. The app name lives on the home-screen icon only.
- No text labels under islands. Keep `aria-label` for accessibility.

**Island size and count per screen**

Column pitch is computed so that half a column always peeks at the right edge: `pitch = viewportWidth / (n + 0.5)`.

| Device | Rows | Full columns (n) | Pitch | Island width | Art box on island | Islands fully visible | Peeking |
|---|---|---|---|---|---|---|---|
| iPad landscape 1180x820 | 3 | 3 | 337 px | 290 px | 230 x 200 px | 9 | 3 halves |
| iPad portrait 820x1180 | 4 | 2 | 328 px | 285 px | 225 x 200 px | 8 | 4 halves |
| Phone portrait 390x844 | 4 | 1 | 260 px | 220 px | 175 x 150 px | 4 | 4 halves |
| Phone landscape 844x390 | 2 | 3 | 241 px | 205 px | 160 x 120 px | 6 | 2 halves |

- Current values for comparison: 246 px islands with 153 px art, 12 visible on iPad landscape; 170 px islands with 105 px art on phone.
- Island width = pitch x 0.86. Horizontal gap between islands is therefore 14% of pitch (47 px on iPad landscape). Vertical gap between hit areas at least 16 px.
- The hit area is the whole grid cell, not the art.
- Odd columns are offset down by 18% of the row height (already implemented with `--dy`). Keep.
- Bobbing: keep, 4 s period, 6 px amplitude. Only islands inside the viewport animate.
- Order: keep `ORDER` (easiest tap games and story games first). The last-played island is not moved.

**Scroll behaviour**
- Native horizontal scroll with momentum. `scroll-snap-type: x proximity`, `scroll-snap-align: start` on the first island of each column, `scroll-padding-left: 24px`.
- `overscroll-behavior: contain` (already set). No vertical scroll on the map.
- Scroll position is restored on return from a game (already implemented through `homeScroll`).
- No arrows, no page dots, no scrollbar.

**Scroll affordance**
1. The half-column peek above, at every size.
2. On the first map view of a session, 1200 ms after load: the map scrolls 120 px left over 500 ms and eases back over 500 ms, once.
3. After 8000 ms with no touch on the map: the demo hand performs one right-to-left swipe across the lower third (900 ms), repeated every 12 s, at most 3 times.

**Tapping an island**
- Fires on release (`click`), so a scroll never opens a game.
- Island hops for 200 ms, then the transition in 2.2 starts. Second taps during the transition are ignored.

### 2.2 Entering a game

- 0 ms: tap released, `sfx.wiggle`, island hop (scale 1 to 1.12 to 1, 200 ms).
- 200 ms: circular wipe grows from the island's centre in the game's sky colour, 350 ms, `cubic-bezier(.4,0,.2,1)`.
- 550 ms: scene is visible; objects pop in with a 60 ms stagger (already implemented with `pop-in`).
- 700 ms: input enabled. The back button ignores taps until 600 ms after it appears, so a double tap on a top-left island cannot bounce straight back out.
- Total tap to interactive: 700 ms maximum. Measured today: about 300 ms with a hard cut and no transition.

### 2.3 Back control

- **Shape**: circle, white at 90% opacity, 3 px ink outline, hard shadow `0 5px 0 rgba(43,33,64,.18)`. Icon: the existing house (`Icon.home`), 60% of the circle. The house is used because the destination is "home", and it is the only persistent control.
- **Size**: visual 72 px on iPad, 60 px on phone (`clamp(60px, 9vmin, 76px)`). Hit area 88 x 88 px minimum on every device. Today it is 90 px on iPad and 66 px on phone.
- **Position**: top-left, 16 px + safe-area inset from each edge, floating over the scene. Same place in every game, on the end celebration, and never moved by orientation. No top bar behind it.
- **Activation**: one tap, on release. Ignored while any drag is in progress and during the first 600 ms after entry.
- **Feedback**: press state scale 0.92 for 80 ms, `sfx.boing`, reverse circular wipe 300 ms, map shown with the played island landing with a hop.
- Nothing interactive is placed inside the 112 x 112 px top-left corner.

### 2.4 End-of-game flow

Decision: no end dialog.

- Games with rounds (story, drag and sort, pick-the-right-one): after the final round, a 2500 ms celebration (section 4.7), then the reverse wipe to the map automatically. The map is scrolled so the played island is centred; that island hops and throws 6 star sparks (600 ms). The next island in order wiggles once at 1500 ms.
- Replay is a tap on the same island. No replay button, no "next game" tiles.
- Rounds per visit: 3 for story games (as now), 5 correct picks for choose games (as now), 3 for sorters and puzzles.
- Tap-and-play sandboxes (Balloon Pop, Fruit Bubbles, Animal Sounds, Things That Go, Music Bars, Peekaboo, My Face, Finger Paint, Grow a Flower, Stop and Go, Birthday Cake, Day and Night) never end. The child leaves with the back button.
- Trade-off accepted: a child who wants more of the same game must tap its island again. In exchange there is exactly one way out of a game and one screen to choose from, which is what the child already knows from Bimi Boo.

### 2.5 Grown-up settings

- Only on the home map. Never inside a game.
- Gear, top-right, 16 px + safe-area inset from the edges. Visual 44 px, white at 40% opacity, hit area 64 px.
- Opens after a 3000 ms continuous hold. No ring or any feedback during the first 600 ms; after that a thin ring fills over the remaining 2400 ms. Moving more than 12 px cancels.
- A short tap does nothing: no sound, no animation.
- Panel content stays as is (Sound on/off, Full screen when not installed, the Guided Access tip, credits, Done). Text is allowed here because it is for adults. Add the build date.
- Add one line to the tip: Guided Access also disables the bottom-edge swipe, which is the main cause of accidental exits.

---

## 3. Game screen spec

### 3.1 Standard layout

Every game is a full-bleed scene with four zones. Percentages are of the viewport after safe-area insets.

**Landscape (iPad landscape; the primary layout)**

| Zone | Rect (x, y, w, h) | Content |
|---|---|---|
| Scene | 0, 0, 100%, 100% | Backdrop: sky or wall to 64% of height, ground below. Ground line at 64%. |
| Character | 4%, 20%, 32%, 56% | One host character standing on the ground line. Height 38 to 45% of the short side (310 to 370 px on iPad). |
| Targets | 38%, 14%, 58%, 50% | 1 to 3 targets, on or just above the ground line. |
| Tray | 20%, 68%, 76%, 24% | Draggables on a drawn surface (rug, shelf, grass patch). Bottom of the tray is 8% above the bottom edge. |

**Portrait (iPad portrait, phone portrait)**

| Zone | Rect | Content |
|---|---|---|
| Character | 6%, 12%, 40%, 30% | Height 30 to 36% of the short side. |
| Targets | 6%, 40%, 88%, 26% | Below or beside the character. |
| Tray | 6%, 70%, 88%, 20% | Bottom of tray at 90%. |

**Phone landscape (844x390)**: height is too scarce for a bottom tray. The tray is a vertical column on the right: x 76%, y 10%, w 20%, h 80%. Character left 28%, targets centre 44%.

Rules
- The character is the reason for the task (it is hungry, cold, missing a wheel) and reacts to every event. Games without one get one (Shape Hunt, Build a House, Color Sort, Shape Sorter, Puzzles).
- At most 3 targets and 4 draggables on iPad; 3 draggables on phone. At most 7 interactive objects on screen in total.
- Scenery behind the zones is quiet (section 5.6). Nothing in the scenery looks touchable.
- The tray surface must be visually distinct from the scene so the child sees "these are mine to move".

### 3.2 Minimum touch targets

| Element | CSS px floor | vmin | iPad (820 short side) | Phone (390) | Today |
|---|---|---|---|---|---|
| Any tappable | 88 | 11 | 90 | 88 | swatches 52 to 74, picker 56 to 74, garments 56 to 78 |
| Draggable item | 96 | 18 | 148 | 96 | 123 (15vmin) / 74 |
| Drop target | 120 | 22.5 | 185 | 120 | 135 to 160 / about 80 |
| Choice card (pick one of 2 or 3) | 120 | 27 | 221 | 120 | 221 / 105 |
| Back button hit area | 88 | n/a | 88 | 88 | 90 / 66 |
| Host character | 150 | 38 to 45 | 310 to 370 | 150 to 175 | 75 to 270 |

Formula for draggables: `width: clamp(96px, 18vmin, 170px)`. Hit area may exceed the artwork with transparent padding but never overlaps a neighbour.

### 3.3 Spacing

- Gap between draggables: `max(24px, 4vmin)`, measured edge to edge (33 px on iPad). Today: 28 px on iPad, 13 px on phone.
- Gap between drop targets: `max(32px, 5vmin)`.
- Gap between tray and nearest target: at least 12vmin, so a drag is a deliberate movement and not an accident.
- Tray items sit on one baseline, left to right, never wrapped to a second row on iPad. On phone portrait a 4-item round becomes a 3-item round rather than wrapping (today Bear Family wraps to a lone fourth item, see `phoneP-bear-family` in `sheet-F.png`).

### 3.4 Safe areas

- All four `env(safe-area-inset-*)` are respected (already done on `.screen`).
- Interactive-free margins, in addition to the insets: bottom 48 px, top 24 px, left 24 px, right 24 px.
- Top-left 112 x 112 px is reserved for the back button.
- Decorative art may bleed to every edge.

### 3.5 On-screen chrome: keep or remove

| Element | Decision |
|---|---|
| Top bar (`.topbar`, 100 px) | Remove. The stage fills the screen. |
| Title pill with game name (`.gtitle`) | Remove. Keep the name in `aria-label` on the stage. |
| Level stars (`.levels`) | Remove. Progress is shown by the scene filling up and by the round-complete celebration. |
| Back button (`.backbtn`) | Keep, as specified in 2.3. The only chrome. |
| Prompt blob with speech bubble (`.prompt`, `.bubble`) in choose games | Keep the idea, change the look: the host character holds or thinks of the wanted thing in a thought cloud, 20vmin. No ear icon. |
| White cards behind choices (`.opt`) | Remove the card. Choices are objects standing on the ground with outline and contact shadow. The win state is the object jumping, not a yellow border. |
| White tiles in Animal Sounds / Things That Go | Remove. See 3.6. |
| Number tag in Feed My Friend ("1" with a ring) | Keep one cue only: empty outlined slots on the plate, one per item wanted. Remove the numeral tag. |
| Progress dots (Hungry Monster, Grow a Flower) | Remove from Hungry Monster. In Grow a Flower the plant itself is the progress. |
| Dress Up animal picker (three 74 px circles next to the back button) | Move to the tray side as three 88 px heads, 48 px clear of the back button's corner. |
| Finger Paint palette | Keep. Swatches 88 px on iPad, 64 px minimum on phone with 12 px gaps. Clear button on the opposite side from the swatches. |
| Any text | None in games or on the map. Only in the grown-up panel. |

### 3.6 Per-game layout notes (the 12 named games)

- **Shape Hunt**: add a host (a character on a sled or with a toy box) at left. Slots 185 px, items 148 px. Slots are currently grey-blue on a blue-white mountain: give them a white 6 px rim and a 35% ink fill so they read as holes.
- **Bear Family**: bears 45% and 28% of the short side so "big" and "small" are obvious (today 270 px vs 130 px is fine in ratio but both are small). Replace the white ellipses with drawn tables with outlines. Tray on the rug, raised 48 px.
- **Color Train**: train 70% of screen width, on the ground line. Passengers 148 px. Change the grass or the green passenger so green on green never happens (use the teal or purple set, or stand passengers on a platform coloured #e9dcc3).
- **Build a House**: house outline 45% of screen height (today about 230 px tall, 135 px wide). A character waits beside it and moves in when done.
- **Feed My Friend**: character 45%, plate 30vmin with outlined empty slots. Items 148 px with an ink outline so bones do not vanish on grass.
- **Tidy Up**: helper character 38% (today about 75 px). Two containers 185 px minimum, their picture labels 64 px. Items in house-style SVG.
- **Dress Up**: already the best-composed screen (large character, `ipadL-dress-up` in `sheet-A.png`). Garments 96 px minimum, drawn without white tiles, on a shelf. A worn item glides onto the body (180 ms).
- **Puzzles**: board 50% of the short side, pieces the same scale as their slots (today pieces are larger than slots and rotated, so they do not look like they fit). Rotation at most 6 degrees. Pictures in house-style SVG, not emoji.
- **Shapes**: host with thought cloud left, two then three shape objects on the ground at 221 px. No cards.
- **Animal Sounds**: 5 animals standing in the farm scene at 22vmin (180 px), each with a contact shadow. After all 5 have been tapped, they walk off and 5 more arrive (11 animals total cover two sets plus one repeat).
- **Finger Paint**: canvas to the screen edges minus the palette. Palette in the tray zone. Back button over the canvas corner; strokes cannot start within the 112 px corner.
- **Balloon Pop**: balloons 20vmin minimum (today `clamp(74px,15vmin,150px)` = 123 px on iPad, 74 px on phone). First balloon on screen within 400 ms of entry (today the screen is nearly empty at 1.5 s, see `ipadL-balloon-pop` in `sheet-B.png`).

---

## 4. Interaction spec

Legend: **Matches** = current code already does this. **Differs** = change needed.

### 4.1 Drag

| Aspect | Spec | Current (`dragStart`, `DropGame`) |
|---|---|---|
| Start | On `pointerdown`, immediately. No long-press, no movement threshold before the object follows. | Matches. |
| Pickup scale | 1.12, reached in 80 ms. | Differs slightly: 1.1, instant. |
| Pickup lift | Object is drawn 10% of its height above the finger so it is not fully covered. | Differs: no lift; object stays centred under the finger. |
| Pickup shadow | `drop-shadow(0 14px 10px rgba(43,33,64,.25))`. | Matches (`.dragging`). |
| Pickup sound | `sfx.tap` at 45% volume on pickup. | Differs: silent until release. |
| Z-order | Above everything except the back button. | Matches (`z-index: 60`). |
| Target glow | The correct target glows and scales to 1.06 when the object is within 0.9 x the target's larger side. | Matches (`glow`, `.near`). Only the correct target ever glows, which is right for errorless play. |
| Hit slop | A drop counts on a target if the object's centre is within the target rect expanded by 18% per side. | Matches. |
| Magnet | If the centre is within 0.85 x the correct target's larger side of its centre, accept. | Matches. Keep it this generous. |
| Snap on accept | Object glides to its final place in 180 ms `cubic-bezier(.2,.8,.2,1)`, then settles with a 1.0 to 1.08 to 1.0 squash over 220 ms. | Differs: teleports (transform reset with `transition: none`, then re-rendered in the scene). |
| Miss (dropped on nothing) | Springs back to the tray in 450 ms with overshoot. Soft `boing`. No "wrong" sound, no counter. | Matches. |
| Wrong target | Object springs back (450 ms). Soft "oops". The correct target wiggles for 480 ms. After 2 wrong drops the demo hand plays within 1600 ms. | Matches. |
| Tap without moving (under 8 px) | Object hops 480 ms and plays `tap`. On the second such tap in a row, the demo hand plays. | Partly: hop and sound match; no hand on repeated taps. |
| Multi-touch | One drag at a time per game. Additional pointers on other draggables are ignored while a drag is active. Additional pointers on the same object are ignored. A resting palm anywhere else does nothing. | Differs: each item captures its own pointer, so two items can be dragged at once, and a second finger on a held item attaches duplicate listeners. |
| `pointercancel` | Object returns to the tray in 200 ms. No sound, no miss counted. | Differs: treated as a drop, so it can count as wrong and play "oops". |
| Drag off-screen | Position is clamped so at least 50% of the object stays visible; release at the edge springs back. | Differs: no clamp. |
| Accidental edge swipes | No draggable starts within 48 px of the bottom edge or 24 px of the others (section 3.4). `touch-action: none` on the stage, `overscroll-behavior: none` on the body. | `touch-action` and `overscroll` match. The 48 px rule differs: items start 10 to 20 px from the bottom. |
| One engine | Sorter, Color Sort, Puzzles, Dress Up and Bath use `dragStart` but each has its own drop logic. Move them onto `DropGame`'s `tryDrop` rules so slop, magnet and miss handling are identical everywhere. | Differs. |

### 4.2 Tap

- Fires on `pointerdown` for game objects (already the case for `.opt`, balloons, prompt). No 300 ms delay (`touch-action: manipulation` is set).
- Fires on release (`click`) only for navigation: islands and the back button.
- Every tap on a live object gives a visual response within 50 ms and a sound within 100 ms. No dead objects that look tappable.
- A tap on empty scenery produces a small ripple (12vmin ring, 300 ms, 30% white) and no sound, so the child knows the touch registered.
- Repeated taps are never punished or rate-limited, except that a finished round ignores input until the next round appears (already done with `lock`).
- Double-tap zoom, long-press callout, text selection and pinch are disabled. **Matches.**

### 4.3 Demo hand

| Aspect | Spec | Current (`useIdleHint`, `HintHand`) |
|---|---|---|
| First demo in a game | 1500 ms after objects have popped in, on the first round only. | Close: about 2900 ms measured after entry (`hint.now(3200)` when `round.firstHint`). Shorten. |
| Motion | Fade in 200 ms, press (scale 1 to 0.8) 200 ms, travel from item to target 950 ms ease-in-out, release 180 ms, fade out 200 ms. One pass 1750 ms; play 2 passes. | Matches. |
| Item under the hand | The real item wiggles at the start and a 40% ghost of it travels with the hand. | Partly: item wiggles; no ghost, so the hand travels empty (`ipadL-eats-hint.png`). |
| Size | 12vmin, minimum 72 px. White with a 4 px ink outline. | Close: `clamp(64px,10vmin,96px)`. |
| Dismissal | Any touch removes the hand immediately. | Matches (`onPointerDownCapture` re-arms). |
| Tap games | The hand taps the target once (press 200 ms, release 200 ms) instead of dragging. | Differs: choose and tap games have no hand, only a wiggle. |
| Map | One swipe demo after 8 s idle (section 2.1). | Differs: none. |

### 4.4 Idle hints

- Drag games: 6000 ms without a touch, then the demo hand (2 passes), then re-arm. **Matches.**
- Choose games: 7000 ms without a touch, then the correct option wiggles 700 ms with `sfx.wiggle`. **Matches.** Change: play the sound on the first 3 nudges only, then wiggle silently, so an abandoned iPad does not chirp forever. Add the tapping hand on the second nudge.
- Tap-and-play games: 8000 ms idle, then one object hops. No hand after the first one.
- Hints never block input and never count as an action.

### 4.5 Wrong answers in choose games

- First wrong tap: the tapped option shakes 500 ms, soft "oops". **Matches.**
- Second wrong tap in the same round: the wrong option fades to 30% and stops responding, leaving the correct one. **Differs** (today the wrong option stays active indefinitely).
- No red, no cross, no buzzer, no lost progress. **Matches.**

### 4.6 Feedback timing (milliseconds from the child's action)

| Event | Visual | Sound | Next state | Current |
|---|---|---|---|---|
| Touch down on object | 0 to 50: press or pickup | 0 to 100: `tap` | n/a | Matches for taps; drag pickup silent |
| Correct drop | 0: glide 180, squash 220; character reacts at 200 (hop 480) | 0: `plunk` | Input stays live for the remaining items | Matches except glide |
| Correct choice | 0: object jumps 900 (`winjump`), others fade 350 | 0: `yay` (short) | Next prompt at 1600 | Differs: 3000 |
| Wrong drop or choice | 0: spring back 450 or shake 500; correct target wiggles 480 | 0: `oops` at 80% volume | Input live at once | Matches |
| Miss | 0: spring back 450 | 0: `boing` at 70% | Input live at once | Matches |
| Round complete | 300: confetti 1800 (48 pieces) and big star; character dance 700 | 300: `yay` | Next round pops in at 2500 | Differs: confetti at 700, next round at 3600 to 5500 |
| Last round complete | Same, plus section 4.7 | Same plus a 4-note rising xylophone phrase at 900 | Wipe to map at 2500 | Differs: end card at 4200 |

Rule for the developer: no `later(..., n)` with n above 2500 anywhere in a game loop, except Birthday Cake's song.

### 4.7 Reward moments

- **Small (every correct action)**: object squash, character hop, one sound. Under 500 ms.
- **Medium (round complete)**: confetti burst and big star (keep `Confetti`), all characters wiggle (already done in `Confetti`'s effect), scene payoff specific to the game (train drives off, bear eats, house lights up; most of these exist as `round.onDone`). 2500 ms in total.
- **Large (game complete)**: the medium reward plus 5 to 7 balloons rising through the scene that pop on touch during the 2500 ms window. Touching them does not delay the return to the map.
- No scores, no star totals, no streaks, no locked content, no "try again" screens.

---

## 5. Visual consistency spec for the artist

### 5.1 One character style

- Cast: the existing blob family (`Blob`, 5 ear types) and the existing soft animals (`Critter`: bear, bunny, cat, dog). These are original and already charming. Everything else is redrawn to sit beside them.
- Proportions: head at least 45% of total height, no neck, stubby limbs, feet on the ground line.
- Face: two ink dot eyes at 9% of head width with one white highlight at top-right, small ink smile, pink cheek ovals at 40% opacity. Mouth opens for "happy", eyes become arcs for "delighted". No teeth, no eyebrows except "sad".
- Every character has four poses: idle (blink every 4 s), look-at-drag (eyes follow), happy hop, celebrate dance.
- Objects (fruit, toys, vehicles, shapes) do not get faces unless they are the host. Today shapes, balloons, cake, flowerpot, car and sun all have faces, which blurs "who is a friend" and "what is a thing". Keep faces on: characters, balloons (they are the playmates in that game), the sun. Remove from: shapes in Build a House, Shape Sorter and Color Sort, the cake, the flowerpot, puzzle tile icons.

### 5.2 Line weight

- **Touchable objects and characters**: outline in ink `#2b2140`, 4 units on a 160-unit viewBox (2.5% of object width), round joins and caps, drawn outside the fill. On screen this is 3 to 4 px on iPad. Minimum 2 px on phone.
- **Scenery**: no outline at all.
- This gives the child one rule that needs no teaching: things with a dark edge can be touched. It also fixes the contrast failures in problem 9.
- Interior detail lines: 2.5 units, same ink at 70% opacity. No more than 5 interior lines per object.
- Shape Hunt's `THINGS` already follow this (4-unit `INK` stroke). Bring the rest to that standard, not the reverse.

### 5.3 Palette

Object colours (existing tokens, keep):

| Name | Hex |
|---|---|
| Red | `#ff4d5a` |
| Orange | `#ff9a1f` |
| Yellow | `#ffd23d` |
| Green | `#3fca74` |
| Teal | `#2ec4c4` |
| Blue | `#3a9dff` |
| Purple | `#9d6bff` |
| Pink | `#ff78c4` |
| Brown (fur, wood) | `#c98b55` |
| Cream (bellies, paper) | `#fff3dc` |
| Ink | `#2b2140` |

Rules
- Objects use the palette at full strength. Each object has one base colour, one shade (base darkened 12%) and one highlight (white at 35%). No gradients on objects.
- Backdrops are lighter and calmer than objects: HSL lightness 80% or higher, saturation 60% or lower. Sky `#bfe6ff` to `#e6f5ff`; grass `#bfe8a6` (far) and `#a3dc86` (near), replacing today's `#6cc24f`, which is as saturated as the green objects; room wall `#fff0e2`; floor `#ecc79a`.
- Colour-teaching games (Colors, Color Train, Color Sort) use only red, yellow, blue and green for the first two rounds (already done with `COLOR_BASICS`), and the backdrop of those games contains none of the four.
- White objects are not allowed on backdrops lighter than 85%; use cream with the ink outline.

### 5.4 Shadows

- Ground objects: one contact shadow, an ellipse 80% of object width and 12% of object height, ink at 18%, no blur, centred under the object.
- Dragged object: `drop-shadow(0 14px 10px rgba(43,33,64,.25))`; its contact shadow stays behind on the tray at 10%.
- The back button and grown-up panel: hard offset shadow `0 5px 0 rgba(43,33,64,.18)`.
- No other shadows, glows or blurs, except the target glow during a drag (`.near`).

### 5.5 Emoji versus custom art

Current state
- Custom SVG, flat, no outline: blobs, bears and critters, shapes, balloons, train, house, baskets, toy box, cake, xylophone, face, backdrops.
- Custom SVG with ink outline: Shape Hunt objects only.
- System emoji as the main objects: all animals outside Dress Up and Bear Family, all fruit and food, all vehicles, counting items, tidy items, puzzle pictures, the muddy dog, 7 island icons (cow, bathtub, train, dog, cake, strawberry, sunflower) and accents (carrot, banana).

Decision: no system emoji anywhere in the child-facing UI.

Order of replacement (about 60 drawings):
1. Animals, 11: cow, pig, dog, cat, duck, sheep, chicken, horse, owl, lion, frog. Full-body, in the critter style. Used by Animal Sounds, Find the Animal, Who Eats What, Puzzles, Bath Time, Shadow Match.
2. Food, 16: the 12 in `FRUITS` plus bone, fish, cheese, honey.
3. Vehicles, 10: the `VEHICLES` list.
4. Counting and tidy items, about 15: star, ladybug, flower, ball, kite, yo-yo, teddy, puzzle piece, bread and so on.
5. Island vignettes, 32 (section 5.7).

Interim step until the drawings exist: ship one open-licence SVG emoji set inside the build and render every `e:` value from it, wrapped in the ink outline and contact shadow. This removes the Apple-versus-Google difference at once. Check the chosen set's licence and add the credit to the grown-up panel. This is a stopgap; the constraint of original art applies to the finished product.

Engineering note: change the data shape from `{ n: 'cow', e: '🐮' }` to `{ n: 'cow', art: 'cow' }` with a single `Art({ id, size })` component, so the swap is one place.

### 5.6 Scene depth

Three layers, back to front:
1. **Far**: sky or wall. One flat colour or a two-stop vertical gradient. Up to 3 clouds or 1 window. Static, or drifting slower than 10 px per second.
2. **Mid**: hills, trees, furniture. At most 6 elements, lightness 75% or higher, no outlines, no faces, nothing that resembles a game object. Remove the wall picture showing a circle and a triangle from the room scene: it looks like a shape target (`ipadL-bear-family.png`).
3. **Play plane**: ground starting at 64% of height in landscape. Characters, targets and the tray surface stand here. Everything here has an outline and a contact shadow.

- Objects never float in the sky unless the game is about floating (Balloon Pop, Fruit Bubbles). Color Sort's items currently hang in mid-air (`ipadL-color-sort` in `sheet-C.png`); put them on the ground.
- Backdrops: keep the existing five `SCENES` kinds and recolour them to 5.3. The gradient-only backgrounds in Balloon Pop, Peekaboo, Grow a Flower and Day and Night get a proper ground and one mid-layer element each.

### 5.7 Island icon style

- Each island carries a vignette of the game: 2 or 3 of the game's own props, standing on the island with contact shadows, in the object style with the ink outline. Examples: Bear Family = big bowl, small bowl and a bear ear-to-belly crop; Color Train = the engine and one wagon; Finger Paint = a brush and three paint blobs.
- No floating heads (today: bear head, cow head, monkey head, bunny head), no emoji, no abstract symbols.
- The vignette is 78% of island width and may overhang the island top by up to 40% of its own height.
- Each of the 32 silhouettes must be distinguishable at 100 px wide in greyscale. Today the star, triangle, yellow blob and purple blob islands do not say which game they are.
- Keep the five land colours (`LANDS`). Assign them so no two neighbours in the grid share a colour.
- The island base keeps its current shape, gains the 4-unit ink outline, and keeps its water shadow.

---

## 6. Motion and sound spec

### 6.1 Required animations

| Animation | Duration | Easing | Notes |
|---|---|---|---|
| Island bob | 4000 ms loop, 6 px | ease-in-out | Exists (`float`). Pause off-screen. |
| Island tap hop | 200 ms | ease-out | Exists (`boop 'jump'`, 450 ms); shorten. |
| Scene wipe in | 350 ms | `cubic-bezier(.4,0,.2,1)` | New. |
| Scene wipe out | 300 ms | same | New. |
| Object pop-in | 400 ms, 60 ms stagger | overshoot to 1.12 at 70% | Exists (`pop-in`). |
| Press | 80 ms down, 120 ms up, scale 0.92 | ease-out | Exists for `.iconbtn` as translateY; unify. |
| Pickup | 80 ms to scale 1.12 | ease-out | New (instant today). |
| Spring back | 450 ms | `cubic-bezier(.3,1.6,.5,1)` | Exists. |
| Glide to target | 180 ms | `cubic-bezier(.2,.8,.2,1)` | New. |
| Settle squash | 220 ms | ease-out | Exists (`boop 'squish'` on the target). |
| Wrong shake | 500 ms, 9% of width | ease-out | Exists (`MOVES.shake`). |
| Target wiggle (hint) | 480 to 700 ms, 12 degrees | ease-out | Exists. |
| Character idle blink | 150 ms every 4 s | linear | Exists (`blink`). |
| Character hop | 480 ms, 16% of height | ease-out | Exists. |
| Confetti | 1800 ms, 48 pieces | `cubic-bezier(.15,.7,.4,1)` | Exists. |
| Demo hand | 1750 ms per pass | ease-in-out | Exists. |
| Empty-tap ripple | 300 ms | ease-out | New. |

- Only `transform` and `opacity` are animated. No layout properties, no animated `filter` on large elements (the `.near` filter is acceptable because it is small and brief).
- `prefers-reduced-motion`: the bob, drifting clouds, snowfall and confetti are disabled; feedback animations (press, spring back, glide, shake) stay because they carry meaning. Today the reduced-motion rule covers only some idle loops.

### 6.2 Sound

| Event | Sound | Volume |
|---|---|---|
| Island tap | `wiggle` | 80% |
| Back | `boing` | 70% |
| Object tap or pickup | `tap` | 45% |
| Correct drop | `plunk` | 90% |
| Correct choice, round complete | `yay` | 90% |
| Game complete | `yay` plus a 4-note rising xylophone phrase | 90% |
| Wrong | `oops` | 80%, never louder than `plunk` |
| Miss | `boing` | 70% |
| Idle nudge | `wiggle` | 60%, first 3 times only |
| Game-specific | Animal recordings, vehicle sounds, xylophone notes, pop, chomp, water | As now |

Rules
- Every sound starts within 100 ms of its cause. At most 2 sounds overlap; a new `tap` cuts the previous `tap`.
- Animal recordings are capped at 2000 ms (already done in Puzzles and Bath).
- No background music and no ambient loops.
- Remove all dead `say()` calls and the `intro`, `prompt` and `hint` strings from the round objects once timings are fixed, so nobody tunes delays around lines that are never heard.
- The first touch after launch must unlock audio (`unlock` is already bound to `pointerdown`).

### 6.3 Avoid

- Voice, spoken or sung words.
- Buzzers, descending "fail" tones, red flashes, crosses.
- Anything that flashes more than 3 times per second.
- Motion in the backdrop faster than the objects in play.
- Sounds on idle that repeat indefinitely.
- Timers, countdowns, anything that ends a round without the child's action.
- Modal dialogs for the child.
- Any animation that delays input by more than 700 ms.

---

## 7. Prioritised developer task list

Each task is independently shippable. "Test" is a Playwright assertion or a 30-second manual check.

### P0: do first (about one to two days; removes the biggest frustrations)

1. **Shorten post-success delays.** `Choose` line 323: 3000 to 1600. `Counting` 3800 to 2500. `Feed` 3000 to 1800. `Sorter` 4300 to 2500. `Puzzle` 5200 to 2500. `ColorSort` 4000 to 2500. `Bath` 5500 to 2500. `DropGame.finish`: confetti 700 to 300, next round 4600 to 2500; default `finaleMs` 2500. Test: grep finds no `later(` above 2500 in those functions; time from last correct drop to next `.ditem` appearing is under 2800 ms.
2. **Remove the title pill.** Delete `.gtitle` from `App` and its CSS. Keep the name as `aria-label` on `.stage-wrap`. Test: `.gtitle` count is 0; no element in a game has text of 3 or more letters.
3. **Remove the top bar's reserved space.** `.topbar` becomes `position: absolute; top/left: calc(16px + env(...))`; `.stage-wrap` fills the screen. Test: `.stage-wrap` rect equals the viewport on all four sizes.
4. **Remove the level stars.** Delete `.levels` from `DropGame`. Test: `.levels` count is 0.
5. **Remove the home logo bar.** Delete `.homebar .logo`; `.map` starts at the top; gear stays in `.corner`. Test: the only text node on the home screen is inside the settings panel.
6. **Back button to spec.** `.backbtn`: visual `clamp(60px, 9vmin, 76px)`, hit area 88 px through padding or `::after`. In `App.home`, ignore calls within 600 ms of `open` and while `document.querySelector('.dragging')` exists. Test: hit rect is at least 88 x 88 on all four sizes; a double tap at (60,60) on an island there does not return to the map.
7. **Raise the tray.** `.dgame` bottom padding `calc(48px + env(safe-area-inset-bottom))`; same for `.pztray`, `.wardrobe`, sorter and colour-sort item rows. Test: for every game, `max(bottom of any draggable) <= innerHeight - 48`.
8. **Bigger draggables and gaps.** `.ditem` width `clamp(96px, 18vmin, 170px)`; `.dtray` gap `max(24px, 4vmin)`, `flex-wrap: nowrap`. Cap items at 3 when `innerWidth < 500` in each `make*` function. Test: every `.ditem` is at least 96 px; gaps at least 24 px; one row.
9. **One drag at a time; safe cancel.** In `dragStart`: a module-level `activeDrag` flag; return early if set. Split `up` into `up` and `cancel`; `cancel` runs `back()` over 200 ms without calling `onDrop`. Test: dispatch `pointercancel` mid-drag, item returns and `sfx.oops` is not called; a second `pointerdown` on another item while dragging does nothing.
10. **Map peek at every size.** In `Home`, compute `n` (3, 2, 1, 3 for the four layouts) and set `grid-auto-columns: calc((100vw - 6vmin) / (n + .5) - gap)`. Test: at each viewport the first partly visible column shows between 35% and 65% of its width.
11. **Replace the end card with auto-return.** In `App`, `onEnd` calls `home()` after 2500 ms; delete `EndCard` and its CSS. `Home` receives `lastPlayed` and hops that island on mount. Test: completing Who Eats What lands on the map with no `.endcard` ever in the DOM and with the played island inside the viewport.
12. **Harden the grown-up gate.** `ParentGear`: timeout 900 to 3000; add `holding` class only after 600 ms; cancel on more than 12 px movement. `.gear`: 44 px, `opacity: .4`, 64 px hit area. Test: a 2500 ms hold does not open the panel; a 3200 ms hold does.
13. **Phone and small-target floors.** `.swatch` minimum 64 px with 12 px gaps; `.garment` minimum 88 px on iPad and 72 px on phone; Dress Up picker 88 px and moved out of the back button's corner; Finger Paint `.swatch.clear` moved to the far side from the colours. Test: no `button` inside `.stage` is under 64 px on phone or 88 px on iPad.

### P1: next (about a week; brings composition and feel up to the reference)

14. **Standard layout component.** Add `Stage({ host, targets, tray })` implementing the zones in 3.1, including the right-hand tray for `innerHeight < 500`. Port the 7 story games first. Test: host bounding box height is at least 38% of the short side in landscape.
15. **Scale up scenes.** Build a House outline to 45% of height; train to 70% of width; Tidy Up helper to 38%; Bear Family bears to 45% and 28%; drop targets at least 1.25 x draggable. Test: measured rects.
16. **Add hosts** to Shape Hunt, Build a House, Color Sort, Shape Sorter and Puzzles, using `Critter` or `Blob`, with hop on correct and dance on round complete.
17. **Glide to target.** In `dragStart`'s `ok` branch, animate to the target's centre over 180 ms before clearing the transform; `onDrop` returns the target element. Test: no frame where the item is back at the tray after a correct drop.
18. **Pickup polish.** Scale 1.12 over 80 ms, 10% upward lift, `sfx.tap` on pickup, clamp position to keep half the item on screen.
19. **`Art` component and interim SVG set.** Replace every `e:` emoji render with `Art({ id })`; bundle one open-licence SVG set at build time in `tools/build.py`; wrap in outline and contact shadow. Test: the regex `\p{Extended_Pictographic}` matches no text node under `.screen` in any game or on the map.
20. **Animal Sounds and Things That Go in-scene.** Replace `.animals` grid with 5 objects placed on the scene's ground at 22vmin; swap the set after all are tapped. Test: at most 5 tappables; each at least 150 px on iPad.
21. **Choose games without cards.** `.opt` loses its background and shadow; options stand on the ground. Second wrong tap fades the wrong option (`Choose.choose`). Tapping-hand hint on the second idle nudge; nudge sound limited to 3.
22. **Big and Small redesign.** Replace `makeBig` with a `DropGame` round: big and small character, big and small version of one item.
23. **Scene transition.** Circular wipe in `App.open` and `App.home` (350 and 300 ms) using `clip-path: circle()` from the island's centre.
24. **Map idle affordance.** One 120 px auto-nudge 1200 ms after first load; swipe-hand after 8 s idle, at most 3 times.
25. **Outline and shadow pass on existing SVG.** Add the 4-unit ink stroke to `Blob`, `Critter`, `Shape`, `Balloon`, `Basket`, `ToyBox`, `Bowl`, `Chair`, train parts and `IslandArt`; add contact shadows. Recolour `SCENES` to the backdrop rules in 5.3.
26. **Demo hand ghost.** `HintHand` carries a 40% copy of the item; first demo at 1500 ms.
27. **Unify drop logic.** Move `Sorter`, `ColorSort`, `Puzzle`, `Dress` and `Bath` drops onto the `tryDrop` slop and magnet rules.
28. **Remove dead voice plumbing.** Delete `say()` call sites, `intro`, `prompt`, `hint`, `doneLine` strings and the `voiceOn` ear icon.

### P2: polish (ongoing; mostly art)

29. Original animal set (11), then food (16), vehicles (10), counting and tidy items (15), replacing the interim set.
30. 32 island vignettes to the 5.7 standard; greyscale silhouette check at 100 px.
31. Character pose set: idle, look-at-drag, hop, dance; eyes follow the dragged item through `onMove`.
32. Large reward: poppable balloons during the final 2500 ms.
33. Remove faces from non-character objects per 5.1.
34. Empty-tap ripple on scenery.
35. Reduced-motion audit to match 6.1.
36. Pause off-screen island animations (IntersectionObserver).
37. Balloon Pop: first balloon within 400 ms; balloons 20vmin minimum.
38. Real-device pass on the family iPad in the installed web app, with and without Guided Access: bottom-edge swipe during a tray drag, palm rest, two-hand play, silent switch, rotation mid-game.
39. Automated layout test: a Playwright script that opens all 32 games at the four viewports and asserts the size, spacing and safe-area rules in section 3. `planning/tools/shoot.py` already collects the rects and can be extended.

---

## Appendix: measurements taken

Home map (islands `.island`, art box `.islico`)

| Viewport | Island | Art box | Rows | Scroll width | Fully visible |
|---|---|---|---|---|---|
| ipadL | 246 x 238 | 153 x 147 | 3 | 3050 (2.6 screens) | 12 |
| ipadP | 246 x 268 | 153 x 166 | 4 | 2239 (2.7 screens) | 12, no peek |
| phoneP | 170 x 190 | 105 x 118 | 4 | 1489 (3.8 screens) | 8, no peek |
| phoneL | 170 x 153 | 105 x 95 | 2 | 2942 (3.5 screens) | 8 |

Game chrome and story-game sizes

| Viewport | Back button | Top bar height | Draggable | Tray gap | Bottom margin under tray |
|---|---|---|---|---|---|
| ipadL | 90 | 100 | 123 to 156 | 28 | 20 |
| ipadP | 90 | 100 | 123 to 156 | 28 | 20 |
| phoneP | 66 | 76 | 74 to 96 | 13 | 10 |
| phoneL | 66 | 76 | 74 to 96 | 13 | 10 |

Other
- Choice cards: 221 px on iPad, 105 px on phone.
- Animal Sounds tiles: 155 px (ipadL), 173 px (ipadP), 112 px (phoneP), 106 px (phoneL); 11 tiles.
- Finger Paint swatches: 74 px on iPad, 52 px on phone.
- Dress Up picker: 74 x 79 px on iPad, 56 x 61 px on phone.
- Gear: 52 px; opens after 900 ms.
- End card buttons: 157 px on iPad, 96 px on phone; next-game tiles 139 px and 84 px.
- Demo hand first appears about 2.9 s after entering a story game.
- Island tap to game screen: about 300 ms, hard cut.

---

## Addendum: benchmark measurements

Source: nine clean Bimi Boo screenshots supplied by the owner, all 2868x1320 px, phone landscape (aspect 2.17:1). Menu: `0fca41b0`, `9e9489ed`, `e35e8ecf`. Games: `740065d5` (shapes), `21d8ddfa` (big/small), `d4f69bfe` (quantity), `93bba343` (colour sort), `68c63881` (build a vehicle), `756ae3f9` (thought bubble). Catalogue: `planning/bimiboo-mechanics.md`.

Method and limits
- Sizes were read by eye from the screenshots, so each figure is accurate to about plus or minus 1 percentage point.
- H = screen height (the short side), W = screen width. Because the screenshots are from a phone, percent of H is the figure that transfers to an iPad; percent of W does not. The earlier rotated iPad photos are consistent with the percent-of-H figures (shape slots about 22% of the short side, about 3 islands per row).
- This section is about measurements and composition only. Nothing here is a request to reproduce their characters, objects or scenes.
- Where this addendum gives a different number from sections 2 to 7, the addendum wins.

### A1. Measured sizes and the numbers our games should use

**Measured**

| Screen | Draggable (w x h) | Target (w x h) | Main character height | Gap between draggables | Draggable to target distance | Draggable bottom margin |
|---|---|---|---|---|---|---|
| Shapes `740065d5` | 11% W x 24.5% H (ball, crate); tree 13% W x 24.5% H | 12% W x 26% H each | 35% H (character with sled) | 2.4% to 6% H | 20% H | 15% H |
| Big/small `21d8ddfa` | big 25% W x 24% H; small 10% W x 10.5% H | the characters themselves | 69% H (big), 47% H (small) | n/a, placed apart | n/a | 22% H |
| Quantity `d4f69bfe` | 5% W x 12.6% H per item, in groups of 1 to 3 | 17% W x 58% H (character plus vehicle) | about 35% H inside the target | 9% H between groups | 21% H | 8.5% H |
| Colour sort `93bba343` | 9.5% W x 20% H | 13.4% W x 42% H | none | 10.8% H | 23% H | items are at the top |
| Build a vehicle `68c63881` | 10.5% W x 22% H | whole silhouette 35% W x 43% H | none | 9.7% H | 16% H | 5% H |
| Thought bubble `756ae3f9` | 10% to 13% W x 15% H | the character | 51% H | 9% H | 8% H to the character's feet | 8% H |

Back button
- In games: rounded square, 3.6% W = 7.8% H, 2.1% H from the top and left edges, fully opaque, a left arrow. It is the only chrome on every game screen.
- On the menu: the same shape at 9.4% H, white outline on the sky.
- On the phone these were captured on (440 pt tall) that is a 34 pt visual in games. It is smaller than anything in our build, and the owner reports the child uses it alone.

Summary of the benchmark, as percent of the short side
- Single draggable: 20% to 25%. Group member: 12.6%.
- Drop target: 26% (outline slot) to 43% (container or silhouette).
- Main character: 35% to 69%, typically 50%.
- Small-to-big ratio in a size pair: characters 0.68; objects 0.39 to 0.45 linear.
- Gap between draggables: typically 9% to 10%; never less than 2.4%.
- Travel distance from draggable to target: 16% to 23%.
- Interactive content sits in the middle of the screen: x from 26% to 79% of W on these wide screens. The outer fifths are scenery only.
- In phone points, their single draggable is about 97 pt, which agrees with the 96 px floor already in section 3.2.

**Numbers for Wiggle World (replace the matching rows in sections 3.2 and 3.3)**

| Element | New spec | iPad (820 short side) | Phone (390) | Was (section 3) |
|---|---|---|---|---|
| Draggable, 3 or fewer on screen | `clamp(96px, 22vmin, 190px)` | 180 px | 96 px | 18vmin (148 px) |
| Draggable, 4 on screen | `clamp(96px, 19vmin, 165px)` | 156 px | 96 px | 18vmin |
| Counted group member | `clamp(56px, 12.5vmin, 110px)`; the group is dragged as one object with a hit box of at least 96 px | 102 px | 56 px | not specified |
| Slot target (outline) | 1.1 x the draggable, minimum 26vmin | 213 px | 106 px | 22.5vmin (185 px) |
| Container target | 30vmin wide, 36 to 42vmin tall | 246 x 295 to 344 px | 117 x 140 to 164 px | 22.5vmin |
| Host character height | 50vmin, allowed range 45 to 60vmin | 410 px | 195 px | 38 to 45vmin |
| Size pair | small character 0.68 x big; small object 0.42 x big | | | not specified |
| Gap between draggables | `max(24px, 8vmin)` | 66 px | 31 px | max(24px, 4vmin) |
| Gap between targets | `max(32px, 5vmin)` | 41 px | 32 px | unchanged |
| Draggable to target distance | at least 18vmin | 148 px | 70 px | 12vmin |
| Bottom margin under draggables | unchanged: 48 px + safe-area inset. Benchmark is 5% to 15% of H; 48 px is 5.9% on iPad. | | | unchanged |
| Back button visual | `clamp(48px, 8vmin, 66px)`, rounded square (radius 22%), opaque, left arrow in our own colours | 66 px | 48 px | 60 to 76 px circle with house |
| Back button hit area | unchanged: 88 x 88 px | | | unchanged |
| Back button offset | 2vmin + safe-area inset from top and left | 16 px | 8 px | 16 px |

Notes
- Back button icon: section 2.3 chose the house. Change it to a left arrow in a rounded square. That shape is a generic convention, the child already reads it as "go back", and it frees the house for use as scenery.
- Fit check, iPad landscape, 3 draggables: 3 x 180 + 2 x 66 = 672 px, 57% of the 1180 px width. iPad portrait, 4 draggables: 4 x 156 + 3 x 66 = 822 px, which does not fit in 820 px minus margins, so portrait rounds are capped at 3 draggables.
- Phone portrait, 3 draggables: 3 x 96 + 2 x 31 = 350 px of 390. Fits with 20 px side margins.

### A2. How their islands are composed, and the spec for ours

**Measured (menu screenshots, 2868x1320)**

- Layout: 3 horizontal rows of islands on open water, scrolling horizontally. A sky band takes the top 11% of H; the top row's pictures overlap the horizon.
- Stagger: by row, like bricks. The middle row is shifted sideways by half a column pitch relative to the rows above and below.
- Island base (the land): 16.7% W = 36% H wide, about 16% H tall including its side.
- Column pitch: 24.5% W = 53% H. Row pitch: 29% H. Lower-row pictures rise into the gaps between upper-row islands.
- Picture on each island: 60% to 100% of the base width and 21% to 28% of H tall. Its bottom third sits on the land; the rest stands above it. Some islands add one to three small props hovering above the picture.
- Island plus picture: 28% to 34% of H tall in total.
- Visible at once: 3 to 4 full islands per row, 10 to 11 full islands in total, plus 2 to 3 cropped at the left and right edges.
- Edge cropping: cropped islands show 40% to 60% of their width. Because of the brick stagger, at any scroll position at least one row has a cropped island at each edge. That is the scroll affordance; there are no arrows or dots.
- What the picture is: a miniature of that game's own scene. It shows the game's actual host character or its actual target object, with two or three of the game's actual draggable props beside or above it. Examples of the composition, not the art: the shape game's island shows its three real-object shapes; the vehicle game's island shows the vehicle with loose parts floating above; the big/small game's island shows its dressed character with spare clothes on the ground. No island uses an abstract symbol, a floating head or a generic icon.
- No text on islands. Total of about 30 games, about 2.5 screens wide on this phone.

**Spec for ours (replaces the table and stagger rule in section 2.1 and all of section 5.7)**

Grid

| Device | Rows | Base width | Column pitch | Row pitch | Full islands per row | Visible in total |
|---|---|---|---|---|---|---|
| iPad landscape 1180x820 | 3 | 36vmin = 295 px | 48vmin = 394 px | 29.6vmin = 243 px | 3, or 2 full + 2 halves on the shifted row | 8 full + 2 cropped |
| iPad portrait 820x1180 | 4 | 36vmin = 295 px | 48vmin = 394 px | 272 px | 2, or 1 full + 2 halves | 6 full + 4 cropped |
| Phone portrait 390x844 | 4 | 52vmin = 203 px | 68vmin = 265 px | 188 px | 1, or 2 halves | 4 to 5 full + 4 cropped |
| Phone landscape 844x390 | 2 | 46vmin = 180 px | 62vmin = 240 px | 170 px | 3, or 3 full + 1 half | 6 full + 2 cropped |

- Stagger by row: every second row is shifted right by half a column pitch. Remove the current vertical offset of odd columns (`--dy`). In CSS terms: one flex row per map row inside the horizontal scroller, with `margin-left: calc(pitch / 2)` on even rows; islands are assigned to rows round-robin so the `ORDER` list still reads left to right, top to bottom.
- This replaces the `pitch = width / (n + 0.5)` rule from section 2.1. The brick stagger guarantees a cropped island at the edge at every scroll position. The acceptance test becomes: at any scroll offset, at least one island is between 35% and 65% visible at the right edge unless the map is at its end.
- Phone landscape stays at 2 rows. The benchmark uses 3 rows there with a base of about 158 pt; ours keeps larger targets on phones because the art has less detail to carry a small size.
- Sky band: top 11% of the height, a lighter blue with a soft horizon line. The gear sits in this band at the top right. Top-row pictures may overlap the horizon.
- With 32 games: 11 columns on iPad landscape, 4330 px wide, 3.7 screens.

Picture on each island
- Each island picture is drawn from its game's own art by calling the same components the game uses, at island scale. It is not a separate icon. In code: replace the `icon` field in `COMP` with a `mini()` function per game that returns the game's host and props (for example `Critter` plus `Bowl` for Bear Family, the engine and one wagon from `TrainScene` for Color Train, three entries of `THINGS` for Shape Hunt, `ToyBox` plus two tidy items for Tidy Up).
- Content: the host character or the main target object, plus 2 or 3 of the game's own draggables. If the game has a character, the character occupies 50% to 60% of the picture height.
- Size: 60% to 100% of the base width, 21% to 28% of the short side tall (172 to 230 px on iPad). The bottom 30% overlaps the land with a contact shadow. Up to 3 props may hover above the main picture.
- Because the picture reuses game art, it changes automatically when the art is redrawn, and the child sees on the island exactly what will be on the game screen.
- Rules kept from section 5.7: no emoji, no floating heads, no text, each silhouette distinguishable at 100 px in greyscale, neighbouring islands never share a land colour.

### A3. Where targets and draggables sit, per mechanic

What the six screens show

| Mechanic | Screen | Targets | Draggables | Tray panel | Character |
|---|---|---|---|---|---|
| Match object to outline | `740065d5` | A row of outline slots in the upper scene, x 37% to 79% | Loose in the scene on the ground, in a row under the slots, each with a contact shadow | None | Left of centre, 35% H, waits and then leaves when done |
| Size pairing | `21d8ddfa` | The two characters, left and centre | Loose in the scene at the right, one high and one low | None | The characters are the targets; 69% and 47% H |
| Sort into containers | `93bba343` | Three containers on the ground, bottom centre, 42% H tall | Loose in a row across the upper scene | None | None |
| Give a quantity | `d4f69bfe` | Three characters in the upper centre | In a panel, bottom centre, 42% W x 29% H, running off the bottom edge | Yes | The characters are the targets |
| Assemble from parts | `68c63881` | One large silhouette with dashed part outlines, centre, 43% H | In a full-width band across the bottom 35% of H, three at a time, refilled | Yes | None |
| Give what is asked for | `756ae3f9` | The character, centre, with a thought cloud (27% H) showing the wanted item | In a panel, bottom centre, 47% W x 29% H | Yes | Centre, 51% H |

Rules for our layouts (these replace the single zone template in section 3.1)

1. **Targets are always in the scene, never in a panel.** A target is a character, a container, an outline or a silhouette that belongs to the picture.
2. **Use a tray panel only when the items are a supply to choose from**: there are distractors, the items are counted groups, or the tray refills in batches. Mechanics: give what is asked for, give a quantity, assemble from parts, and all pick-the-right-one games.
3. **Leave draggables loose in the scene when every visible item has a home** (one-to-one matching by shape, size or colour). They rest on the ground or hang in a clear row, each with a contact shadow. Mechanics: outline matching, size pairing, sort into containers.
4. **Two rows, one above the other.** Draggables form one row and targets the other, separated by at least 18vmin. Either may be on top: containers go on the ground with items above; outline slots go above with items on the ground.
5. **Keep the action in the middle.** All draggables and targets sit within the central 70% of the width on iPad (x from 15% to 85%), or 55% on phone landscape. The outer strips hold scenery only, which is where a holding hand rests.
6. **A character is required only when it is the reason for the task**: giving, feeding, dressing, size pairing, or waiting for the result. Sorting into containers and assembling work without one.
7. **Tray panel dimensions**: bottom centre, 45% of the width in landscape (80% in portrait), 29% of the height, anchored to the bottom edge and running off it, top corners rounded 3vmin, ink outline, a flat warm fill that no backdrop uses. Items are centred at 85% of the height; their lower edge is at least 48 px + safe-area inset above the bottom. For assembly games the panel becomes a full-width band 32% of the height.
8. **Three items at a time.** When a round has more than three pieces, the tray shows three and refills as they are placed.

Applied to our games

| Our game | Mechanic | Layout |
|---|---|---|
| Shape Hunt, Shape Sorter | Outline matching | Slots in a row in the upper scene; objects loose on the ground; host at left |
| Bear Family, Big and Small | Size pairing | The two characters are the targets; items loose at the right |
| Color Train, Color Sort, Tidy Up | Sort into containers | Containers on the ground, bottom centre; items loose in a row above |
| Feed My Friend, Let's Count | Give a quantity | Character or characters upper centre; counted groups in a tray panel |
| Build a House, Puzzles | Assemble | Large silhouette centre; parts in a bottom band, three at a time |
| Who Eats What, Hungry Monster, Shapes, Colors, Find the Animal, Feelings, Shadow Match | Give what is asked for | Character centre with a thought cloud; two or three options in a tray panel; tap or drag to give |
| Dress Up | Free dressing | Character centre at 60vmin; clothes in a tray panel, three at a time |

### A4. Changes to the P0/P1/P2 list

| Task | Change |
|---|---|
| P0-6 Back button | Visual becomes `clamp(48px, 8vmin, 66px)`, a rounded square, opaque, with a left arrow instead of the house. Hit area stays 88 px. The 600 ms entry guard and the drag guard stay. |
| P0-7 Raise the tray | Unchanged in value (48 px + inset). Where a tray panel is used it runs off the bottom edge; only the items keep the margin. |
| P0-8 Bigger draggables and gaps | Width becomes 22vmin (19vmin when four are shown); gap becomes `max(24px, 8vmin)`. Portrait rounds are capped at 3 draggables on iPad as well as phone. |
| P0-10 Map peek | Replaced: stagger by row with a half-pitch shift, base 36vmin, pitch 48vmin on iPad (table in A2). Remove `--dy`. New acceptance test as stated in A2. |
| P1-14 Standard layout component | `Stage` takes a `layout` of `'slots'`, `'pair'`, `'containers'`, `'give'` or `'assemble'` and applies the rules in A3, instead of one fixed set of zones. The phone-landscape side tray is dropped; the bottom panel at 29% of height works at that size in the benchmark. |
| P1-15 Scale up scenes | Host character 50vmin (was 38 to 45). Containers 36 to 42vmin tall. Build a House silhouette 43% of height. Size pairs use the 0.68 and 0.42 ratios. |
| P1-16 Add hosts | Reduced. Hosts are required in Shape Hunt and Shape Sorter only. Color Sort, Build a House and Puzzles do not need one. |
| P1-21 Choose games without cards | Changed: options go in a tray panel under a character with a thought cloud, and can be given by tap or by drag. The white cards still go. |
| P1-22 Big and Small redesign | Confirmed by `21d8ddfa`. Move up to the top of P1; it also serves as the template for Bear Family. |
| P2-30 Island vignettes | Promoted to P1 and made cheaper: each island renders its game's own components through a `mini()` function rather than new drawings. Do it straight after P0-10. |
| New, P1 | Tray refill: assembly and dress-up trays show three items and refill as they are placed. |
| New, P2 | Feed My Friend and Let's Count: offer counted groups (1, 2, 3) that move as one object, instead of N single drags. |
| Section 3.5 | Confirmed with no change: no title, no stars, no progress dots, no text. The back button is the only chrome in all six benchmark game screens. |
| Section 5.2 | No change, but note a difference: the benchmark outlines scenery as well as objects and separates them by size and saturation. Our rule (outline only on touchable things) is kept as our own convention. |
| Section 5.4 | Confirmed: flat ellipse contact shadows under every loose object and character. |
