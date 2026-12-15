# Findings and ideas, Dec 14 (owner review + coordinator session)

This branch, `findings-dec14`, starts from the fork's latest `rebuild` (a886542, the content of PR #2). It adds only notes, one new test and the files in `planning/findings-dec14/`. No game code is changed. Work through the items below, then merge the fixes the usual way.

## 1. Bug: the dragged piece shows behind the holes in Shape Box (fix first)
- **Seen by the owner on the iPad.** While dragging a shape over the box, the hole is drawn on top of the piece, so the child can't see it land. Screenshot: `planning/findings-dec14/shapebox-drag-bug.png` (the orange square held over the circle hole, behind it).
- **Cause:**
  - `dragStart` (`src/app.js`) gives the dragged `.ditem` z-index 60, but only inside its tray.
  - The tray `.lay-items` (`src/style.css`) has `position:relative; z-index:2`, so it forms its own stacking layer.
  - Shape Box's holes (`.sbx-slots`, z-index 4 in `src/games/shapebox.css`) paint above that whole layer, dragged piece included.
- **Suggested fix:** keep one rule for every game rather than patching Shape Box alone.
  - While a piece is dragged or gliding, lift its tray too: in `dragStart`, set the `.lay-items` ancestor (or every ancestor with a z-index) to 70, and restore it when the piece settles.
  - Keep the back button and the hint hand above that (80).
  - Watch for two pieces overlapping (one gliding while the next is picked up). Count the raises, so the restore doesn't leave a tray stuck at 70.
- **New test:** `tests/engine/drag_layer_test.py` (added on this branch).
  - For every drag game it picks up the first piece and hovers it over each target.
  - At each target it asks the page what is painted at that point.
  - Scene layers have `pointer-events:none`, so the probe turns pointer events on for the check. Without that, hit-testing skips the holes and wrongly passes.
  - Results on a886542 at 1180x820: **Shape Box FAILS** (both holes), the other 14 drag games pass.
  - Not yet run at 820x1180 and 844x390. Run `python3 tests/engine/drag_layer_test.py` (all three sizes) before and after the fix, and add it to `tests/run_all.sh`.
- **Process lesson:** the earlier tests only took screenshots before and after a drop, never mid-drag. Every drag game's test should capture a mid-drag frame over its target.

## 2. Build It: more parts for the car (owner idea)
Details are in `planning/backlog.md`. In short:
- Level 1 always asks for just the two wheels, and the whole car has only 5 parts.
- Rotate which 2 parts are missing at L1.
- Draw more car parts (door, bumpers, exhaust, spoiler, back light) for 8 to 10 parts in all, then scale up per level.

## 3. Sounds: friendlier for toddlers (owner: "animals sound too realistic and kind of creepy"; reaction sounds "not that well put")
- **Why the animals feel creepy:** they are real farm recordings, full volume, up to 2.7 s long, some harsh (owl, horse). Toddler apps use short, soft, cartoon-style calls. Good references:
  - Google's kids guidance: only essential sounds and visuals.
  - Pok Pok: "nothing loud and overstimulating".
- **Samples to compare:** `planning/findings-dec14/animal-sound-samples.html` (open in a browser). It has the 10 animals in three versions, with a tick for the favourite:
  - **Now:** the current file.
  - **Softer:**
    ```
    ffmpeg -i in.mp3 -af "silenceremove=start_periods=1:start_threshold=-40dB,atrim=0:0.9,asetrate=44100*1.19,aresample=44100,atempo=0.84,highpass=f=160,afade=t=in:d=0.03,afade=t=out:st=0.6:d=0.3,loudnorm=I=-22:TP=-3" -ac 1 -b:a 64k out.mp3
    ```
    About +3 semitones, under 1 s, faded, quieter.
  - **Toy-like:**
    ```
    atrim=0:0.6, asetrate=44100*1.5 + aresample + atempo=0.667, highpass=220, lowpass=7000, fades, aecho=0.8:0.6:40:0.25, loudnorm=I=-22
    ```
    About +7 semitones, with a short echo.
  - The owner has not picked yet. When he does, regenerate `assets/animals/` with the chosen recipe.
- **Options, best first:**
  1. The owner (or family) records playful "moo", "meow", "woof" himself. Most toddler apps use a cheerful human doing the animal. He rejected *synthetic* voices, not real ones.
  2. Baby-animal recordings: OpenGameArt "baby animals sounds pack" (CC0: calf, foal, chick, piglet, puppy, kitten).
  3. Cartoon sets:
     - Mixkit cartoon animals (cartoon meow, happy puppy barks). Mixkit License, not CC0: check that raw files may sit in a public repo before using them.
     - Avoid Zapsplat (own license).
  4. Soften the current files (the samples page above).
- **Reaction sounds (tap, pop, right, wrong):** look at CC0 sets that sound like toys rather than electronics:
  - OpenGameArt "squeak toy sounds" (CC0)
  - Soundza cartoon effects (CC0)
  - SFXMint (CC0 boings, chomps, squeaks)
  - OpenGameArt "100 CC0 SFX"

  Keep each under about 0.6 s and soft. The wrong-try sound must never sound like a buzzer.
- **Network note:** the coordinator's workspace could not download from these sites (network allowlist), so none of these packs are in the repo yet. Verify each pack's license file before adding it, and list it in `assets/sfx/README`.

## 4. Playtest reviews to run (owner request)
The owner asked for three reviewers to play the current build and report:
1. **Toddler playtester:** plays like a 2.5-year-old. Random taps, drags that stop halfway, dropping on the wrong thing, tapping the back button by accident, losing interest mid-round. It reports where a child would get stuck, confused or frustrated.
2. **Kids' UI designer:** layout, sizes, contrast, motion and sound, at iPad and phone sizes, *including mid-drag frames*.
3. **Toddler education specialist:** does each game teach its one skill, and do the levels step up one idea at a time?

Existing reviews to build on: `planning/qa-r1-education.md`, `planning/qa-r1-ux.md`, `planning/qa-r1.md`. There's no toddler-playtester report yet. Write the new reports as `planning/qa-r2-*.md`.

## 5. Publishing notes (from the owner's questions)
- **PWA:** add the game to the home screen from Safari. After one load with internet it works offline. On the iPad, close and reopen the app (sometimes twice) to pick up an update.
- **Going live:** merging `rebuild` into `main` publishes it. GitHub Pages serves `main` /docs, so it's live within a minute or two.
- **Before merging to `main`:**
  - Fix item 1.
  - Test on a real iPad.
  - Delete the replaced legacy games' code.
- **App Store (later, optional):**
  - Needs the Apple Developer Program ($99/year) even for a free app.
  - Wrap the web game (e.g. with Capacitor), then build in Xcode on a Mac.
  - Apple reviews it under the Kids category rules.
  - The free web app needs none of this.

## 6. Status of the branches (Dec 14)
- `NicolasHz/wiggle-world` `rebuild`: Release 1 (PR #1 merged), plus `planning/backlog.md`.
- PR #2 (fork `rebuild` → `rebuild`, a886542): open and mergeable. It holds the polish pass: the old games redrawn, the new sounds and music, layout, Safari and offline.
- `findings-dec14` (this branch) = PR #2's code + these notes + `drag_layer_test.py` + `planning/backlog.md`.
- Preview of PR #2's build: the owner's claude.ai artifact "Wiggle World: new version preview".
