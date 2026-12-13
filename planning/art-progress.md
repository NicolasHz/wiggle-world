# Art progress log
Build: parts in planning/art-tools/parts/*.js are concatenated into src/art.js by planning/art-tools/build.sh (syntax-checked).
Preview: planning/art-tools/preview.html?sec=obj96,obj180,shadow,colours,patterns,critters,worn,variants,vehicles,scenes,iter ; shots via shoot.py
Checks: tools/clip.py (objects inside box), tools/clip2.py (critters x sizes x moods x outfits, Wiggles, builds), tools/silcheck.py (silhouettes pure ink), tools/manifest.js (manifest tables from the registry)

## Done
- [x] skeleton, specs read, core painter (base + shade + highlight + outline), registry and export
- [x] 163 objects: food, animal, toy, shape, clothes, home, container, room, pond, nature, game
- [x] critters: 16 kinds, 5 moods, big/little, recolour, look; worn layer (array or slot object, size-mismatch fit, ghost items, legacy app.js names, balloon)
- [x] Build It: car, truck, train, boat, house (parts view/ghost/box, whole, build, part)
- [x] ART.shelf(shapes), ART.shapeBox(shapes) with slot boxes and lid; shapePiece; ART.wiggle
- [x] scenes: meadow farm kitchen bedroom(night) bathroom beach garage garden + snowy picnic pond playroom
- [x] coordinator list 1 (clothes names, rooms, singles, pond, garden grow, house build)
- [x] iteration 1 (bird, towel, rug, nest, coatRack, window) and iteration 2 (bird wing, banana highlight, hay, yoyo, toolbox, chicken tail, kitchen)
- [x] clipping: 0 objects, 0 of 647 critter/outfit/wiggle/build renders
- [x] silhouettes: checked visually, then made filter-free (release1-plan: no CSS filter); 163/163 pure ink
- [x] release1-plan names cross-checked; added shapePiece, shapeBox, easel, xylophone, basket/toyBox fill, worn ghost

- [x] art-manifest.md regenerated from the registry (tools/write_manifest.py); tools/check_manifest.js: 850 code spans, no problems
- [x] full screenshot set: 32 files planning/pictures/art/final_*.png, no render errors
- [x] final report sent
