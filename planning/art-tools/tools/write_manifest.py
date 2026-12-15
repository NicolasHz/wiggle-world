"""Writes planning/art-manifest.md: prose + tables generated from the live ART registry."""
import subprocess, glob, re
gen = subprocess.run(['node', 'planning/art-tools/tools/manifest.js'], capture_output=True, text=True, check=True).stdout
shots = sorted(glob.glob('planning/pictures/art/final_*.png'), key=lambda s: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', s)])
HEAD = r"""# Wiggle World art set: manifest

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

"""
PLAN = r"""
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

"""
def checks_and_shots():
    s = """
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

""" + "\n".join("- `" + p + "`" for p in shots) + """

## Weakest pieces (candidates for a later pass)

- Animal objects at 96 px: the full body makes the faces small. That is fine for Find It and small in a tray; draw hosts
  large with `critter()`.
- `drumTop`, `showerHead` and `scarf` (as a loose object) are readable but less iconic than the rest.
- Scenes are deliberately pale and calm (ux.md 5.3 and 5.6), and `kitchen` and `garage` are the plainest. In portrait the
  side scenery crops away (xMidYMax slice).
- The duck's open bill and the chicken's wings are the least polished critter details.
"""
    return s
open('planning/art-manifest.md', 'w').write(HEAD + gen + PLAN + checks_and_shots())
print('written', len(HEAD + gen + PLAN + checks_and_shots()), 'chars,', len(shots), 'screenshots listed')
