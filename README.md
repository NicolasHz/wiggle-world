# Wiggle World 🐻

Tiny, wordless, educational games for toddlers aged **2 to 2½**: big touch targets, friendly characters, happy sounds and wiggles instead of talking, and no way to "fail". A toddler can find games, go back home and pick the next one alone. It runs as an installable web app (PWA) that works offline on iPad, iPhone and Android.

**Play:** https://nicolashz.github.io/wiggle-world/

> **Rebuild in progress on this branch (`rebuild`):** a new engine, an original art set and 16 new games (Release 1). The live site above still runs the old version from `main`. Start with **[HANDOFF.md](HANDOFF.md)** for the status, the plan (`planning/`), and how to build and test (`tests/`).

## Games

**Help a friend (each game remembers your child's level):** Shape Hunt (everyday things into shape outlines) · Bear Family (sizes) · Color Train (colors) · Build a House (shapes) · Feed My Friend (counting) · Who Eats What (matching) · Tidy Up (sorting)

**Drag & sort:** Shape Sorter · Color Sort · Puzzles · Dress Up · Bath Time

**Pick the right one:** Find the Animal · Shadow Match · Hungry Monster · Let's Count

**Tap & play:** Balloon Pop · Fruit Bubbles · Animal Sounds (real recordings) · Things That Go · Music Bars · Peekaboo · My Face · Finger Paint · Grow a Flower · Birthday Cake · Day and Night

**Made for toddlers:** a swipeable map of islands (one per game, no reading), illustrated scenes, real recorded sounds, one back button, a short celebration and an automatic return to the map with the next island highlighted, levels that move up as your child masters a game, a helping hand that shows the move when your toddler is stuck, and grown-up settings behind a gear you press and hold for 3 seconds.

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
- `assets/voice/`: pre-rendered voice clips, one MP3 per line (file name = md5 of the text).
- `assets/animals/`: real animal recordings.

### Talking voice (off)

The games explain themselves with pictures, a helping hand and wiggles, so the build ships **no voice**. The spoken lines are still in `src/data.js`; to bring them back, render them with `python3 tools/gen_voice.py` (Kokoro TTS) and build with `WW_VOICE=1 python3 tools/build.py`.

## Publishing (GitHub Pages)

In the repo, go to **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`**. Every push to `main` then updates the site. Installed copies pick up the update the next time they're opened online.

## Credits

- Farm animal recordings (cow, pig, dog, cat, duck, sheep, chicken, horse, owl): [GCompris](https://gcompris.net) © Bruno Coudoin, **GPL-3.0**.
- Sound effects: GCompris and TuxPaint recordings (GPL) plus instrument sounds made for Wiggle World; details in `assets/sfx/README.md`.
- UI: [Preact](https://preactjs.com) (MIT) and [htm](https://github.com/developit/htm) (Apache-2.0).
- Font: [Fredoka](https://fonts.google.com/specimen/Fredoka) (OFL).
