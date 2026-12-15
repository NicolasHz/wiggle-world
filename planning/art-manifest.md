# Wiggle World art set: manifest

Deliverable: `src/art.js`, a plain browser script of about 165 KB with no modules and no build step.
Load it after preact, preact/hooks and htm; it defines `window.ART`. Engineers should use only the names below.
Every table of names in this file is generated from the live registry by `planning/art-tools/tools/manifest.js`,
and `planning/art-tools/tools/check_manifest.js` confirms that every name in this file exists in `ART`.

Style (ux.md section 5): flat fills; an ink outline `#2b2140` (3.5 units on a 100 box, about 2.5% of the width on critters and
vehicles, round joins); one darker shade plane (the base colour darkened about 15%); one white highlight at 35 to 40%.
Objects use no gradients, text, emoji or external files, and no element ids, so any number of copies can be on screen.
Scenes use one gradient each, with a fresh id on every call. Scenery has no outline, so a dark edge always means
"touchable". Game palette (`ART.PAL`): red `#ff4d5a`, orange `#ff9a1f`, yellow `#ffd23d`, green `#3fca74`, blue `#3a9dff`,
purple `#9d6bff`, pink `#ff78c4`, plus teal, brown and cream.

No CSS filters (release1-plan, performance): `shadow`, `ghost` and `grey` are drawn into the SVG. Every fill and stroke is
recoloured: a solid ink silhouette for `shadow`, the same silhouette at 15% opacity for `ghost`, luminance grey for `grey`.
Contact shadows are not baked into objects. Critters take `ground: true` for theirs, and the ux.md 5.4 ellipse is left
to the layout.

## Public API

```js
ART.obj.apple()                               // <svg class="art art-apple" viewBox="0 0 100 100">, fills its box
ART.obj.sock({ c: '#ff4d5a', pat: 'stripes', c2: '#fff3dc' })
ART.obj.tshirt({ c, size: 'little' })         // size 'big' (default) | 'little' (0.62, on the ground line) | number
ART.obj.ball({ shadow: true })                // solid ink silhouette; shadow: '#5a4d7a' picks the colour
ART.obj.strawberry({ ghost: true })           // faint spot (food-shaped spots, hollows)
ART.obj.beanie({ grey: true })                // no colour (What Do I Want? level 5)
ART.g('apple', props)                         // the same drawing as an svg <g> in a 100 box, for composing
ART.critter('bear', { mood, size, worn, c, look, ground, cls, shadow, ghost, grey })  // <svg viewBox="0 -34 200 304">
ART.critterG(kind, opts)                      // the same figure as a <g> in critter units
ART.vehicles.car.whole() / .build(['body', 'wheel1']) / .part('wheel1') ; .parts[i] = { id, box, view(o), ghost(o) }
ART.shelf(['circle', 'square', 'triangle', 'star'])   // Shape Shelf: { viewBox, slots: [{ id, box, view(), glow() }], whole({ glow }) }
ART.shapeBox(['circle', 'square', 'triangle'], { c }) // Shape Box: { viewBox, slots, lid: { box, view() }, whole({ glow, open, lid }) }
ART.scene('meadow')                           // <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">; bedroom takes { night: true }
ART.wiggle('#3a9dff', { ears, mood, look })   // the Wiggle cast redrawn with an outline; same 100 box and ear names as Blob in app.js
ART.list, ART.cats, ART.meta, ART.alias, ART.kinds, ART.moods, ART.scenes, ART.PAL, ART.INK
```

The engine's `art(name, props)` calls `ART.obj[name](props)`, and `hasArt(name)` is true for the aliases too.

### Critters

- `kind`: any of the kinds listed below. Every kind uses the same skeleton: a head on a round body, stubby arms and feet
  on the ground line at y = 262. The viewBox stays `0 -34 200 304`, so the current `Critter` boxes keep working.
- `mood`: `happy` (smile); `open` (excited, mouth open, arms up); `waiting` (head tilt, eyes up, licks lips); `eating` (eyes shut,
  chewing, paws on the tummy, for "bear eats"); `sleepy` (eyes shut and a small "o", for Farm Hello and Bedtime).
- `size`: `'big'` gives grown-up proportions (smaller head, bigger body) and `'little'` gives baby proportions (big head, short
  limbs). Omit it for the standard look. Both fill the same viewBox, so render little at 0.68 of big.
- `c` recolours the fur (Find My Twin), `look` (-1..1) moves the pupils (look-at-drag), and `ground: true` adds the contact
  shadow ellipse.
- `worn`: an array of item names or `{ n, c, c2, pat, size, fit, ghost }`, or an object keyed by slot. The slot comes from
  the name:
  - head: `beanie`, `sunHat`, `cap`, `partyHat`, `crown`
  - eyes: `glasses` (`dark: true`, or the name `sunglasses`)
  - neck: `scarf`, `bowTie`
  - body: `tshirt`, `shirt` (collar and buttons), `dress`, `coat` (long sleeves)
  - legs: `pants`
  - feet: `boots`, `shoes`, `sandals`, `socks`
  - hands: `mittens`
  - hand: `balloon`

  The current app.js names also work, for example `{ head: 'party hat', neck: 'bow tie', hand: 'balloon' }`.
  Hats and glasses tilt with the head, body clothes are tailored to the body with sleeves that follow the arms in every
  mood, foot items sit on the feet, and mittens go on the hands.
- Big and Little: give a worn item `size: 'big' | 'little'`. When that differs from the critter's size, the item is drawn
  too big (a big beanie drops over Little Bunny's eyes) or too small (a little beanie perches on Big Bear's head).
  `fit: number` sets the scale directly. Head items are capped so they never leave the viewBox. `ghost: true` on a worn
  item draws it as a faint outline of where it will go (Big and Little, Dress Up level 1).

### Build It

`ART.vehicles.NAME` is `{ viewBox, parts, whole(o), build(placedIds, o), part(id, o) }`, and each part is
`{ id, box: [x, y, w, h], view(o), ghost(o) }`.
- `view` and `ghost` return `<g>` content in the vehicle viewBox, so parts drawn at their boxes line up with the whole.
- `ghost` is the dashed drop outline (faint fill, dashed ink edge). `build(['body'])` draws the placed parts normally and
  the rest as ghosts.
- `part(id)` returns an `<svg>` cropped to that part's box, for the parts tray.
- `o.c` and `o.c2` recolour: car body; truck cab and box; train boiler and cab; boat hull and cabin; house wall and roof.

### Shape Shelf and Shape Box

`ART.shelf(shapes)` builds a wooden shelf with one cubby per shape, and `ART.shapeBox(shapes, { c })` builds a toy box
whose front has a hole per shape. Each takes 2 to 5 of `circle`, `square`, `triangle`, `star` and `heart`.
- Every slot box is a 100 x 100 square in the parent viewBox that matches the `Shape` / `shapePiece` outlines. An object
  svg (viewBox 0 0 100 100) placed on a slot box therefore sits exactly in its cubby or hole.
- `whole({ glow: ['square'] })` lights a slot.
- `shapeBox` options: `whole({ open: true })` shows the lid up and the dark opening a Wiggle can jump out of.
  `whole({ lid: false })` plus `lid.view()` lets the lid be animated on its own; its hinge is the top edge of `lid.box`.

Objects for each Shape Shelf cubby:
- circle: `ball`, `clock`, `plate`, `cookie`, `drumTop`, `orange`
- square: `block`, `gift`, `frame`, `book`, `cushion`
- triangle: `partyHat`, `pizza`, `tent`, `sail`, `watermelon`, `cheeseWedge`
- star: `starCushion`, `starfish`, `wand`, `star`
- heart: `heartPillow`

### Other props worth knowing

- `toyBox({ open: true, fill: 'teddy' })` shows the lid up with one example peeking out. `toyBox({ lid: false })` plus
  `toyBoxLid()` (same 100 box, hinge on the back edge at (50, 38)) lets the lid be animated separately.
- `carrot`, `radish`, `beet`, `turnip`, `potato`, `onion` take `grow: true` (only the top shows) or `grow: 0..1` (how much root shows above
  the soil mound). Without `grow` they are the pulled-out food.
- `basket({ fill: 'apples' | 'strawberries' | any object name })` shows its contents peeking out.
- `window({ weather: 'sun' | 'snow' | 'night' })`.
- `paintPot({ c: 'rainbow' })` and any colour.
- `domino({ n: 1 | 2 | 3 })`.
- `nest({ eggs: 0..3, hollows: 0..3 })`.
- `parachute({ rider: '#3a9dff', ears })`: a tiny Wiggle hangs from it.
- `thoughtBubble({ tail: 'left' | 'right' })`: the item area is box [22, 16, 60, 50].
- `bubble({ fruit: 'apple' })`.
- `balloon({ c, face: true })`.
- `plate({ view: 'side' })`.
- `fishBowl({ fish: 0..2 })`.
- `door({ c, c2: keyhole plate colour, open })`.
- `coatRack()`: hook tips at [24,20] [76,20] [28,40] [72,40].
- `easel()`: the drawing area is box [17, 13, 66, 50].
- `shapePiece({ type, c })`.
- `wagon` is the open Color Train car; `cart` is the pull wagon.
- `toyCar`, `bus` and `toyTruck` share a side-on outline with two wheels (Shadow Match level 4).

## Objects: ART.obj (166)

Every object: `ART.obj.NAME(props)` returns `<svg class="art art-NAME" viewBox="0 0 100 100">`. Common props on all of them: `size: 'big' | 'little' | number` (little = 0.62, standing on the ground line), `shadow: true` (solid dark silhouette), `ghost: true` (faint spot or hollow), `grey: true` (no colour), `cls`. `ART.g(NAME, props)` returns the same drawing as an svg `<g>` for composing.

### Food (27)

| name | props |
|---|---|
| `apple` | `c`: red (default) or any colour |
| `banana` | none |
| `carrot` | `grow`: true or 0..1: growing in a soil mound (garden rounds) |
| `radish` | `grow`: true or 0..1: growing in a soil mound (garden rounds) |
| `beet` | `grow`: true or 0..1: growing in a soil mound (garden rounds) |
| `turnip` | `grow`: true or 0..1: growing in a soil mound (garden rounds) |
| `potato` | `grow`: true or 0..1: growing in a soil mound (garden rounds) |
| `onion` | `grow`: true or 0..1: growing in a soil mound (garden rounds) |
| `strawberry` | none |
| `cheese` | none |
| `cheeseWedge` | none |
| `fish` | `c`: blue (default) or any colour |
| `bone` | none |
| `honey` | none |
| `bread` | none |
| `cookie` | none |
| `corn` | none |
| `pear` | none |
| `grapes` | `c`: purple (default) or green |
| `watermelon` | none |
| `orange` | none |
| `lettuce` | none |
| `milk` | none |
| `pizza` | none |
| `egg` | `c`: cream (default) or any colour |
| `hay` | none |
| `cupcake` | `c`: pink (default) icing |

### Animals (same figures as critters, framed in the 100 box) (16)

| name | props |
|---|---|
| `bunny` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `dog` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `cat` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `monkey` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `mouse` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `cow` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `pig` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `duck` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `sheep` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `chicken` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `horse` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `bear` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `penguin` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `fox` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `lion` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |
| `owl` | `mood`: happy|open|waiting|eating|sleepy; `c`: recolour (Find My Twin) |

### Toys (19)

| name | props |
|---|---|
| `ball` | `c`: red (default) or any colour; c2 dot colour |
| `beachball` | none |
| `teddy` | `c`: honey (default) or any colour |
| `blocks` | none |
| `drum` | `c`: red (default) or any colour |
| `kite` | none |
| `rocket` | none |
| `duckToy` | `c`: yellow (default) |
| `giraffe` | none |
| `balloon` | `c`: red (default) or any colour; `face`: true for a playmate face |
| `yoyo` | `c`: blue (default) |
| `puzzle` | `c`: green (default) |
| `bus` | `c`: yellow (default) |
| `wand` | `c`: yellow star (default) |
| `xylophone` | none |
| `toyCar` | `c`: red (default) or any colour |
| `toyTruck` | `c`: blue cab (default); `c2`: yellow box (default) |
| `toyTrain` | `c`: red (default); `c2`: blue cab (default) |
| `boat` | `c`: red hull (default); `c2`: cabin colour |

### Shape objects (Shape Shelf; silhouettes match the Shape outlines) (14)

| name | props |
|---|---|
| `clock` | `c`: red rim (default) |
| `drumTop` | `c`: blue rim (default) |
| `book` | `c`: blue (default) or any colour |
| `frame` | none |
| `gift` | `c`: red (default) or any colour; `c2`: ribbon colour |
| `cushion` | `c`: purple (default) or any colour |
| `partyHat` | `c`: purple (default); `c2`: stripe colour |
| `tent` | none |
| `sail` | none |
| `starfish` | none |
| `starCushion` | `c`: yellow (default) |
| `heartPillow` | `c`: pink (default) |
| `shapePiece` | `type`: 'circle' (default) | 'square' | 'triangle' | 'star' | 'heart'; `c`: blue (default) or any colour |
| `block` | `c`: blue (default) or any colour; `c2`: flower colour |

### Clothes (20)

| name | props |
|---|---|
| `tshirt` | `c`: blue (default); `pat`: plain|dots|stripes; `c2`: pattern colour; `size`: 'big' | 'little' |
| `shirt` | `c`: green (default); `pat`: plain|dots|stripes; `c2`: pattern colour; `size`: 'big' | 'little' |
| `pants` | `c`: blue (default) |
| `sock` | `c`: red (default); `pat`: plain|dots|stripes; `c2`: pattern colour |
| `socks` | `c`: red (default); `pat`: plain|dots|stripes; `c2`: pattern colour |
| `beanie` | `c`: red (default) winter hat with pompom; `c2`: pompom colour; `pat`: plain|dots|stripes |
| `sunHat` | `c`: ribbon colour (default pink) |
| `cap` | `c`: green (default) |
| `shoe` | `c`: blue (default) |
| `shoes` | `c`: blue (default) |
| `boots` | `c`: yellow (default); `c2`: cuff colour |
| `dress` | `c`: pink (default); `pat`: plain|dots|stripes; `c2`: pattern colour |
| `scarf` | `c`: blue (default); `c2`: stripe colour |
| `glasses` | `c`: red (default) frame; `dark`: true for sunglasses |
| `crown` | `c`: gold (default) |
| `bowTie` | `c`: red (default); `pat`: dots (default)|plain|stripes; `c2`: pattern colour |
| `mitten` | `c`: red (default); `c2`: cuff colour; `pat`: plain|dots|stripes |
| `mittens` | `c`: red (default); `c2`: cuff colour; `pat`: plain|dots|stripes |
| `sandals` | `c`: orange (default) straps |
| `coat` | `c`: orange (default) |

### Household (24)

| name | props |
|---|---|
| `cup` | `c`: red (default) |
| `spoon` | `c`: yellow (default) handle |
| `plate` | `c`: blue (default) rim; `view`: 'side' for a 3/4 plate that holds food |
| `bowl` | `c`: blue (default); `food`: 'porridge' (default) | 'none' |
| `key` | `c`: yellow (default) or any colour |
| `umbrella` | `c`: red (default); `c2`: panel colour |
| `backpack` | `c`: blue (default) or any colour |
| `bucket` | `c`: red (default); `c2`: band colour |
| `wateringCan` | `c`: green (default) |
| `soap` | `c`: pink (default) |
| `towel` | `c`: teal (default); `c2`: stripe colour |
| `sponge` | none |
| `toothbrush` | `c`: blue (default) handle |
| `lamp` | `c`: yellow (default) shade |
| `spade` | `c`: blue (default) |
| `lock` | `c`: red (default) or any colour |
| `paintPot` | `c`: red (default), any colour, or 'rainbow' |
| `brush` | `c`: blue (default) paint |
| `candle` | `c`: blue (default); `lit`: false hides the flame |
| `cake` | `c`: pink (default) icing; `candles`: false leaves the top bare so a game can place its own candles |
| `pillow` | `c`: blue (default) |
| `chair` | `c`: pink (default) cushion |
| `door` | `c`: blue (default) door; `c2`: keyhole plate colour (default = c); `open`: true shows it open |
| `showerHead` | `c`: teal (default) |

### Containers (12)

| name | props |
|---|---|
| `basket` | `c`: ribbon colour (default red); `fill`: 'apples' | 'strawberries' | any object name, peeking out (default empty) |
| `toyBox` | `c`: red (default) or any colour; `open`: true: lid up; `lid`: false: no lid (draw toyBoxLid on top); `fill`: with open: an object name peeking out (one example inside) |
| `toyBoxLid` | `c`: same colour as the box |
| `closet` | `c`: purple (default) or wood |
| `fishBowl` | `fish`: number of fish 0..2 (default 1) |
| `bin` | `c`: green (default) or any colour |
| `lunchbox` | `c`: orange (default) or any colour |
| `nest` | `eggs`: number of eggs 0..3 (default 0); `hollows`: number of empty egg spots 0..3 |
| `wagon` | `c`: red (default) or any colour |
| `cart` | `c`: red (default) or any colour |
| `fridge` | `c`: light blue (default) |
| `bag` | `c`: teal (default) or any colour |

### Room items (7)

| name | props |
|---|---|
| `easel` | `board`: drawing area inside the board: box [17, 13, 66, 50] of the 100 box |
| `coatRack` | `hooks`: hook tips in the 100 box: [24,20] [76,20] [28,40] [72,40] |
| `bed` | `c`: blue (default) blanket |
| `rug` | `c`: pink (default); `c2`: ring colour |
| `picnicBlanket` | `c`: red (default) checks |
| `toolbox` | `c`: red (default) |
| `window` | `weather`: 'sun' (default) | 'snow' | 'night' |

### Pond clean-up (5)

| name | props |
|---|---|
| `oldBoot` | `c`: brown (default) |
| `tinCan` | none |
| `bottle` | `c`: green (default) glass |
| `pondNet` | `c`: yellow (default) rim |
| `lilyPad` | `c`: green (default) pad |

### Nature (18)

| name | props |
|---|---|
| `flower` | `c`: pink (default) petals |
| `tree` | `c`: green (default) leaves |
| `sun` | `face`: true (default) adds a face |
| `cloud` | none |
| `bird` | `c`: blue (default) |
| `butterfly` | `c`: purple (default) |
| `mushroom` | none |
| `leaf` | `c`: green (default) |
| `ladybug` | none |
| `bee` | none |
| `rainbow` | none |
| `snail` | none |
| `star` | `c`: yellow (default) |
| `moon` | none |
| `shell` | `c`: pink (default) |
| `frog` | `c`: green (default) |
| `pot` | `c`: terracotta (default) |
| `seed` | none |

### Game props (4)

| name | props |
|---|---|
| `parachute` | `c`: red (default); `c2`: second panel colour; `rider`: Wiggle colour, or omit for none |
| `thoughtBubble` | `tail`: 'left' (default) | 'right'; `slot`: [22, 16, 60, 50] item area inside the bubble |
| `domino` | `n`: 1, 2 or 3 dots; `c`: dot colour (default ink) |
| `bubble` | `fruit`: optional object name floating inside (Pop! level 3) |

### Restyle additions (part 51-restyle.js, for the nine older games)

| name | props |
|---|---|
| `bush` | `c`: green (default); round hedge with three red berries, used by Peekaboo |
| `mud` | `c`: brown (default); a mud splat, used by Bath Time |
| `bathtub` | `foam`: true adds a heap of bubbles on the rim (default false) |
| `bud` | `c`: pink (default); closed flower bud with two sepals, Grow a Flower stage |
| `bloom` | `c`: pink (default); `face`: false hides the smile; flower head only (no stem) |
| `kidFace` | none; a child's face for My Face. `ART.kidFace(part)` is also exported: `part(name, vnode)` wraps each of `ears`, `hair`, `cheeks`, `eyes`, `nose`, `mouth` so a game can make it tappable; the head is not wrapped |

### Aliases (older names, not in ART.list)

`hat` -> `beanie`, `sunhat` -> `sunHat`, `partyhat` -> `partyHat`, `bowtie` -> `bowTie`, `toybox` -> `toyBox`, `fishbowl` -> `fishBowl`, `can` -> `tinCan`, `paint` -> `paintPot`, `wardrobe` -> `closet`, `boot` -> `oldBoot`, `car` -> `toyCar`, `truck` -> `toyTruck`, `train` -> `toyTrain`, `honeyPot` -> `honey`, `watermelonSlice` -> `watermelon`, `pizzaSlice` -> `pizza`, `bowlFood` -> `bowl`, `kitty` -> `cat`, `puppy` -> `dog`

## Critters: ART.critter(kind, opts)

Kinds (16): `bear`, `bunny`, `kitty`, `puppy`, `penguin`, `fox`, `lion`, `owl`, `monkey`, `mouse`, `cow`, `pig`, `duck`, `sheep`, `chicken`, `horse`. Also accepted: `dog` = puppy, `cat` = kitty.

Moods: `happy`, `open`, `waiting`, `eating`, `sleepy`.

## Build It: ART.vehicles

| build | viewBox | parts (draw order) and boxes [x, y, w, h] |
|---|---|---|
| `car` | `-26 0 326 200` | `exhaust` [-30, 150, 84, 32], `cab` [58, 32, 188, 66], `body` [10, 86, 280, 74], `bumper1` [-5, 126, 46, 31], `bumper2` [257, 126, 46, 31], `door` [126, 93, 50, 58], `wheel1` [50, 116, 72, 72], `wheel2` [180, 116, 72, 72], `light` [256, 90, 40, 40], `lightB` [3, 91, 29, 34]. 10 parts. The two wheels and the two bumpers are identical (either spot). The toy car (`toyCar`) leaves out the door, the bumpers and the exhaust, so it stays simple at 100 px. |
| `truck` | `0 0 300 200` | `box` [12, 28, 178, 92], `cab` [184, 40, 108, 82], `body` [8, 110, 284, 50], `wheel1` [46, 118, 68, 68], `wheel2` [194, 118, 68, 68] |
| `train` | `0 0 300 200` | `chimney` [184, 28, 68, 56], `body` [24, 56, 268, 96], `cab` [16, 26, 114, 108], `wheel1` [58, 122, 68, 68], `wheel2` [158, 122, 68, 68] |
| `boat` | `0 0 300 200` | `sail` [166, 6, 110, 116], `cab` [44, 66, 124, 58], `body` [8, 112, 284, 70], `ring1` [78, 124, 44, 44], `ring2` [198, 124, 44, 44] |
| `house` | `0 0 300 240` | `chimney` [190, 34, 38, 70], `wall` [54, 104, 192, 132], `roof` [30, 18, 240, 106], `window` [74, 126, 50, 50], `door` [122, 150, 56, 84] |

## Scenes: ART.scene(kind)

`meadow`, `farm`, `kitchen`, `bedroom`, `bathroom`, `beach`, `garage`, `garden`, `snowy`, `picnic`, `pond`, `playroom`, `nursery`, `hall`, `studio`, `kidsroom`


## Names for each Release 1 game (release1-plan.md)

| Game | Use these names |
|---|---|
| Shape Box | `ART.shapeBox(shapes, { c })` (holes, lid, open), `shapePiece({ type, c })`, `ART.wiggle`, scene `bedroom` |
| Shape Shelf | `ART.shelf(shapes)`, the cubby objects listed above, critter `kitty`, `rug`, `bed`, `teddy`, scene `bedroom` |
| Color Train | `wagon({ c })`, `ART.vehicles.train.whole()`, `ART.wiggle(colour, { ears, mood })`, scene `meadow` |
| Shadow Match | `ball`, `giraffe`, `toyCar`, `bus`, `toyTruck` (and any object) with `shadow: true`, `lamp`, scene `playroom` (evening bedroom) or `bedroom` |
| Tidy Up | `toyBox` (`open`, `fill`), `closet`, `fridge`; toys `ball` `teddy` `toyCar` `blocks` `duckToy`; clothes `shirt` `sock` `beanie` `pants` `shoe`; food `apple` `banana` `bread` `carrot` `milk`; critter `puppy`, scene `bedroom` |
| Tidy Up, pond rounds | `pondNet`, `fishBowl`, `bin`, `fish`, `tinCan`, `oldBoot`, `bottle`, `frog`, `duck` (or `duckToy`), critter `kitty`, scene `pond` |
| Snack Time | critters `bunny` `puppy` `bear` `penguin` (moods `waiting`, `eating`), `plate` (also `view: 'side'`), foods, food spots with `ghost: true`, `domino({ n })`, scene `kitchen` or `picnic` |
| Picnic for Two | critters `puppy` `kitty`, `plate`, `strawberry`, `basket({ fill: 'strawberries' })`, `cup`, `picnicBlanket`, scene `picnic` or `garden` |
| Yummy! | critters `bunny` `monkey` `kitty` `mouse` `puppy` (moods `waiting`, `eating`), `carrot` `banana` `fish` `cheese` `bone` `lettuce`, `basket`, scene `farm` |
| What Do I Want? | critter hosts, `thoughtBubble`, `beanie` `sunHat` `cap` (any colour), `ball`, `spoon` and other objects, `grey: true` for level 5; garden rounds `basket({ fill: 'carrot' })`, `carrot` `radish` `beet` `turnip` with `grow`, critter `bunny`, scenes `bedroom` and `garden` |
| Pop! | `balloon({ c, face })`, `bubble({ fruit })`, `basket`, `parachute({ rider })`, `ART.wiggle`, scene `meadow` |
| Big and Little | critters `bear` (`size: 'big'`) and `bunny` (`size: 'little'`) with `worn: [{ n: 'beanie' | 'scarf' | 'boots', size, ghost }]`, objects `beanie` `scarf` `boots` with `size`, `coatRack`, `window({ weather: 'snow' })`, `door`, scenes `bedroom` and `snowy` |
| Dress Up | any critter with `worn`; `beanie` `sunHat` `cap` `tshirt` `shirt` `shoes` `sandals` `scarf` `boots` `mittens` `coat` `pants` `dress` `glasses` `crown` `bowTie` `partyHat`; `window({ weather })`, scene `bedroom` |
| Build It | `ART.vehicles.car` `truck` `train` `boat` `house`, critter `bear` with `worn: ['cap']`, `toolbox`, scene `garage` |
| Picture Puzzle | scenes plus critters and objects to compose, `easel`, any object with `shadow: true` (level 4) |
| Music Bars | critter `bunny`, `xylophone` (island picture), scene `bedroom` |
| Finger Paint | `paintPot({ c })` (red, yellow, blue, green, `'rainbow'`), `bin`, `easel`, scene `bedroom` |

Scene names that also exist in app.js `SCENES`: `meadow`, `farm`, `beach`, `bathroom`. If `SceneBg` looks in `SCENES` first,
those four names will show the old backdrops. Ask `ART.scene` first, or use the others: `kitchen`, `bedroom`, `garage`,
`garden`, `snowy`, `picnic`, `pond`, `playroom`.


## How it was checked

- Syntax: `node -e "new Function(require('fs').readFileSync('src/art.js','utf8'))"` passes.
- Preview page: `planning/art-tools/preview.html` loads the scripts over file://. Pick sections with
  `?sec=obj96,obj180,shadow,colours,patterns,critters,worn,variants,vehicles,scenes,iter`. No section reports render errors.
- Clipping, measured in pixels:
  - `planning/art-tools/tools/clip.py`: all objects stay inside their box.
  - `planning/art-tools/tools/clip2.py`: none of 647 renders is clipped (every critter kind x size x mood, 8 outfits per
    kind and size, Wiggles, builds).
- Silhouettes: `planning/art-tools/tools/silcheck.py` shows every `shadow: true` object is pure ink.
- Names: `planning/art-tools/tools/check_manifest.js` checks every name in this file against `ART`.
- Source parts and build script: `planning/art-tools/parts/*.js` are concatenated into art.js by `planning/art-tools/build.sh`.

## Screenshots

- `planning/pictures/art/final_colours_0.png`
- `planning/pictures/art/final_colours_1.png`
- `planning/pictures/art/final_colours_2.png`
- `planning/pictures/art/final_colours_3.png`
- `planning/pictures/art/final_colours_4.png`
- `planning/pictures/art/final_colours_5.png`
- `planning/pictures/art/final_critters_0.png`
- `planning/pictures/art/final_critters_1.png`
- `planning/pictures/art/final_critters_2.png`
- `planning/pictures/art/final_iter_0.png`
- `planning/pictures/art/final_obj96_0.png`
- `planning/pictures/art/final_obj96_1.png`
- `planning/pictures/art/final_obj96_2.png`
- `planning/pictures/art/final_obj180_0.png`
- `planning/pictures/art/final_obj180_1.png`
- `planning/pictures/art/final_obj180_2.png`
- `planning/pictures/art/final_obj180_3.png`
- `planning/pictures/art/final_obj180_4.png`
- `planning/pictures/art/final_patterns_0.png`
- `planning/pictures/art/final_scenes_0.png`
- `planning/pictures/art/final_scenes_1.png`
- `planning/pictures/art/final_scenes_2.png`
- `planning/pictures/art/final_scenes_3.png`
- `planning/pictures/art/final_shadow_0.png`
- `planning/pictures/art/final_shadow_1.png`
- `planning/pictures/art/final_variants_0.png`
- `planning/pictures/art/final_variants_1.png`
- `planning/pictures/art/final_variants_2.png`
- `planning/pictures/art/final_vehicles_0.png`
- `planning/pictures/art/final_vehicles_1.png`
- `planning/pictures/art/final_worn_0.png`
- `planning/pictures/art/final_worn_1.png`

## Weakest pieces (candidates for a later pass)

- Animal objects at 96 px: the full body makes the faces small. That is fine for Find It and small in a tray; draw hosts
  large with `critter()`.
- `drumTop`, `showerHead` and `scarf` (as a loose object) are readable but less iconic than the rest.
- Scenes are deliberately pale and calm (ux.md 5.3 and 5.6), and `kitchen` and `garage` are the plainest. In portrait the
  side scenery crops away (xMidYMax slice).
- The duck's open bill and the chicken's wings are the least polished critter details.
