# Wiggle World 🐻

Tiny, wordless, educational games for toddlers aged **2 to 2½**: big touch targets, friendly characters, happy sounds and wiggles instead of talking, and no way to "fail". A toddler can find games, go back home and pick the next one alone. It runs as an installable web app (PWA) that works offline on iPad, iPhone and Android.

**Play:** https://nicolashz.github.io/wiggle-world/

> **Rebuild in progress on this branch (`rebuild`):** a new engine, an original art set and 16 new games (Release 1). The live site above still runs the old version from `main`. Start with **[HANDOFF.md](HANDOFF.md)** for the status, the plan (`planning/`), and how to build and test (`tests/`).

## Games

Every game remembers your child's level and moves it up or down by itself. A run is three short rounds.

**Sort and match**
- **Shape Box:** shapes into the holes of the toy box.
- **Shape Shelf:** everyday things into the cubby with their outline (a ball is a circle, a gift is a square).
- **Color Train:** each rider into the wagon of its own colour.
- **Shadow Match:** each toy onto its shadow on the wall.
- **Tidy Up:** toys in the toy box, clothes in the wardrobe, food in the fridge; and at the pond, fish in the bowl, rubbish in the bin.
- **Yummy!:** give each animal the food it eats.

**Big and little, one, two, three**
- **Big and Little:** the big hat for Big Bear, the little one for Little Bunny.
- **Snack Time:** fill a friend's plate with one, two or three pieces.
- **Picnic for Two:** share the strawberries so both friends get the same.

**Parts and wholes**
- **Picture Puzzle:** put a picture back together.
- **Build It:** build a car, a truck, a train, a boat or a house from its parts.
- **Dress Up:** dress a friend, then dress it for the sun or the snow.

**Give what is asked for**
- **What Do I Want?:** a friend thinks of a thing; give it the same one.

**Free play**
- **Pop!:** pop the balloons.
- **Music Bars:** a xylophone, and a bunny who dances.
- **Finger Paint:** paint with a finger.

**Older games, to be redrawn later:** Peekaboo, Animal Sounds, Bear Family, Bath Time, Grow a Flower, Birthday Cake, My Face, Color Sort, Day and Night.

**Made for toddlers:** a swipeable map of islands (one per game, no reading), illustrated scenes, real recorded sounds, one back button, a short celebration and an automatic return to the map with the next island highlighted, a helping hand that shows the move when your toddler is stuck, no way to fail, and grown-up settings behind a gear you press and hold for 3 seconds.

## For parents

- **Play together**, at least the first week with each game. Say the words the app does not: name what you see ("duck", "pond", "in!"), then wait five seconds before you help.
- **One sitting is 10 to 15 minutes**, once or twice a day. After four games the map turns to evening and the moon comes out: say "all done" and put it away. Nothing is locked; you decide.
- Count it inside your child's screen time for the day. Less is better at this age.
- Not in the hour before bed, not at meals, and not as the only way to calm a tantrum. For a quiet moment there is **Calm mode** (no music, no confetti, softer sounds).
- Follow your child: repeating one game ten times is learning. Wrong tries are part of the game; the app gives a gentle hint, and so can you.
- Use a stand or a table, with the room light on and the volume low.
- Settings for grown-ups: press and hold the gear (top right of the map) for 3 seconds. Sound, Music, Calm mode, the rest cue, and a reset of the levels are there.

## Put it on an iPad

1. Open the Play link above in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. Open it once while online. After that it works offline, full screen, from its own icon.
4. Optional: **Settings → Accessibility → Guided Access** keeps your toddler inside the app (triple-click the side button).

If there's no sound, check that the iPad isn't on silent: Safari mutes web audio in silent mode.

## Develop

```bash
npm install                 # preact + htm (inlined into the page at build time)
python3 tools/build.py      # → docs/index.html (single self-contained file) + PWA files
npm run serve               # http://localhost:8080
```

- `src/app.js`: the engine (drag, hints, saved levels, layout template), the app shell and the built-in games (Preact + htm, no bundler). Exposes everything a game needs as `window.WW`.
- `src/games/*.js` (+ optional `.css`): one file per game, registered with `WW.registerGame(...)`; inlined after `app.js`, sorted by name. `src/games/_example.js` is the template.
- `src/boot.js`: renders the app after every game file has registered.
- `src/art.js`: the art set (`window.ART`); names and options are listed in the art manifest that ships with it.
- `src/data.js`: content (colors, animals, shapes…) and the spoken lines (unused while voice is off).
- `src/style.css`: styles.
- Open `docs/index.html#play=<id>` to jump straight into one game while developing.
- Tests: `bash tests/run_all.sh` (Python Playwright driving Chrome; setup and details in [HANDOFF.md](HANDOFF.md) section 4). `python3 tests/lint_games.py` checks the game files without a browser.
- `assets/voice/`: pre-rendered voice clips, one MP3 per line (file name = md5 of the text).
- `assets/animals/`: real animal recordings.

### Talking voice (off)

The games explain themselves with pictures, a helping hand and wiggles, so the build ships **no voice**. The spoken lines are still in `src/data.js`; to bring them back, render them with `python3 tools/gen_voice.py` (Kokoro TTS) and build with `WW_VOICE=1 python3 tools/build.py`.

## Publishing (GitHub Pages)

In the repo, go to **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`**. Every push to `main` then updates the site. Installed copies pick up the update the next time they're opened online.

## Credits

- Sounds and music: CC0 recordings and CC0 instrument samples, chosen by ear; every file's author and source is in [assets/sfx/README.md](assets/sfx/README.md). Three sounds are from [GCompris](https://gcompris.net) © Bruno Coudoin, **GPL-3.0**: the duck, the owl and the munch.
- UI: [Preact](https://preactjs.com) (MIT) and [htm](https://github.com/developit/htm) (Apache-2.0).
- Font: [Fredoka](https://fonts.google.com/specimen/Fredoka) (OFL).
