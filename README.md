# Wiggle World 🐻

32 tiny, wordless, educational games for toddlers aged **2 to 2½**: big touch targets, friendly characters, happy sounds and wiggles instead of talking, and no way to "fail". A toddler can find games, go back home and pick the next one alone. It runs as an installable web app (PWA) that works offline on iPad, iPhone and Android.

**Play:** https://nicolashz.github.io/wiggle-world/

## Games

**Help a friend (3 levels each):** Shape Hunt (everyday things into shape outlines) · Bear Family (sizes) · Color Train (colors) · Build a House (shapes) · Feed My Friend (counting) · Who Eats What (matching) · Tidy Up (sorting)

**Drag & sort:** Shape Sorter · Color Sort · Puzzles · Dress Up · Bath Time

**Pick the right one:** Shapes · Colors · Find the Animal · Big and Small · Feelings · Shadow Match · Hungry Monster · Let's Count

**Tap & play:** Balloon Pop · Fruit Bubbles · Animal Sounds (real recordings) · Things That Go · Music Bars · Peekaboo · My Face · Finger Paint · Grow a Flower · Stop and Go · Birthday Cake · Day and Night

**Made for toddlers:** a swipeable map of islands (one per game, no reading), illustrated scenes, real recorded sounds, a one-tap home button, a "what's next" screen after each game, a helping hand that shows how to drag when your toddler is stuck, and grown-up settings behind a gear you press and hold.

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

- `src/data.js`: all content (colors, animals, shapes…) and **every spoken line**.
- `src/app.js`: the games (Preact + htm, no bundler).
- `src/style.css`: styles.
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
