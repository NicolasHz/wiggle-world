# Wiggle World 🐻

25 tiny, wordless, educational games for toddlers aged **2 to 2½**: big touch targets, friendly characters, a warm recorded voice, and no way to "fail". It runs as an installable web app (PWA) that works offline on iPad, iPhone and Android.

**Play:** https://nicolashz.github.io/wiggle-world/

## Games

| | | |
|---|---|---|
| Balloon Pop: colors | Animal Sounds: real recordings | Let's Count: 1–5 |
| Shapes | Colors | Hungry Monster: food words |
| Music Bars: xylophone + "Twinkle Twinkle" | Peekaboo | Fruit Bubbles |
| Find the Animal | Big and Small | My Face: body parts + quiz |
| Finger Paint | **Shape Sorter**: drag shapes into holes | **Dress Up**: bear, bunny or kitty |
| **Puzzles**: 2 and 4 pieces | **Color Sort**: drag into baskets | **Bath Time**: scrub the mud off |
| **Things That Go**: vehicles | **Feelings**: happy, sad, sleepy… | **Shadow Match** |
| **Grow a Flower**: water + sun | **Stop and Go**: traffic light | **Birthday Cake**: count candles, blow |
| **Day and Night** | | |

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

### Adding or changing spoken lines

Edit the text in `src/data.js`, then run `python3 tools/gen_voice.py`. It renders only the lines that don't have a clip yet, using [Kokoro TTS](https://github.com/thewh1teagle/kokoro-onnx) with the `af_heart` voice; setup steps are at the top of the script. Then rebuild.

## Publishing (GitHub Pages)

In the repo, go to **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`**. Every push to `main` then updates the site. Installed copies pick up the update the next time they're opened online.

## Credits

- Voice: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache-2.0.
- Farm animal recordings (cow, pig, dog, cat, duck, sheep, chicken, horse, owl): [GCompris](https://gcompris.net) © Bruno Coudoin, **GPL-3.0**.
- UI: [Preact](https://preactjs.com) (MIT) and [htm](https://github.com/developit/htm) (Apache-2.0).
- Font: [Fredoka](https://fonts.google.com/specimen/Fredoka) (OFL).
