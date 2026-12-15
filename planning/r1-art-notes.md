# r1 art notes

Branch r1-art. Changes are in `planning/art-tools/parts/*.js`; `src/art.js` is regenerated with `sh planning/art-tools/build.sh`.
`planning/art-manifest.md` is regenerated with `write_manifest.py` and `check_manifest.js` reports no problems.
Lint and the 1180x820 smoke run pass (smoke ends with "no errors").

## What changed

1. `lettuce` (food, `10-foods.js`): redrawn as a leafy rosette. Five ruffled leaves in graded greens (dark outer leaves
   at about +-44 degrees, a light heart), pale base, one highlight. The ruffled edge comes from a local `wavy()` outline.
   Same name, same 100 box, no props.
2. `potato` and `onion` (food, `10-foods.js`): new. Both take `grow: true` or `grow: 0..1`, like `carrot`, `radish`,
   `beet` and `turnip`, and are drawn through the shared `vegDraw` with new `VEG` entries (`potato: {top: 46, h: 48}`,
   `onion: {top: 30, h: 68}`). The potato is a lumpy brown tuber with eyes and a short leafy top. The onion is a golden
   bulb with a pointed neck and green shoots. Both show their own colour above the soil at the default grow level.
3. `lilyPad` (pond, `47-rooms.js`): new. Prop `c` (green by default). A 3/4 side-view pad with a notch, rim, veins
   and one small pink flower. Open water space on both sides for a duck or frog.
4. `sandals` (clothes, `30-clothes.js`): redrawn as a pair of summer sandals in side view. Open toe, two clear straps
   and a yellow buckle. Prop `c` colours the straps (orange by default). Outsole and footbed are fixed colours.
5. Train `chimney` part (`60-vehicles.js`): now a funnel with a flared top, rim and a yellow band. Box is still
   `[184, 28, 68, 56]`. Checked in `whole()`, as the `build(['body'])` ghost and as `part('chimney')`. In ghost mode it
   draws as a single dashed silhouette.

All five were checked at 200 px and 96 px in colour and shadow, plus ghost and grey. Default forms stay inside the 100 box.

## Also changed

- `planning/art-tools/preview.html`: potato and onion added to the grow list.
- `planning/art-tools/tools/write_manifest.py`: the grow bullet lists `potato` and `onion`.
- `planning/art-manifest.md`: regenerated. Counts are now objects 166, food 27, pond 5. The scene list also gained
  `nursery`, `hall`, `studio` and `kidsroom`, which the old file did not list.

## Not done / known

- Pre-existing and not fixed: the `carrot`, `radish`, `beet` and `turnip` grow forms overflow the box at `grow: true` and
  `grow: 1`. The new `potato` and `onion` behave the same way at those values. The default (not grown) forms are clean.
- The repo clip tools (`clip.py`, `clip2.py`, `bounds.py`, `silcheck.py`) hard-code `/usr/bin/google-chrome`, which does
  not exist on this machine, so they were not run. Clipping was checked with a separate pixel test instead.
