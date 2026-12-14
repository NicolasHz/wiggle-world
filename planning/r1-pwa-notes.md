# r1-pwa notes: offline, install, start-up and runtime cost

Branch r1-pwa. Tests: `tests/engine/offline_test.py`, `tests/engine/perf_measure.py [--quick]`. Both run with the venv Python and serve `docs/` from http://127.0.0.1 on a random port.

## 1. Offline and update results

`offline_test.py` ends with "offline test: no failures". Five sections:

1. Online first load: the map shows 25 islands and the service worker takes control.
2. Offline (the server is stopped and the context is set offline): reload works and shows the same build with 25 islands. Two games open and return to the map (Pop!, Grow a Flower). All 21 embedded sounds decode, and `WW.playSfx` and `playRec` run. No request fails except the two Google Fonts hosts. No page errors.
3. Update: a second build is published. The first open still shows the old build (cached). The new worker takes over, the old cache is deleted, and the new cache holds the new index.html. The second open shows the new build and it works offline.
4. Update while a game is open: a third build is installed while Finger Paint is open. The game keeps running, is not reloaded, and the map still works. This is safe because the app is one inlined page and nothing is fetched lazily afterwards.
5. Partial install: one core file is missing. The install fails as a whole (it is atomic), no worker takes control, and the app still works online. The next visit installs the worker.

Does 127.0.0.1 register the worker? Yes, it is a secure context. `http://localhost` is not used for registration on purpose (see boot.js below), so `npm run serve` never leaves a stale cache.

Fonts offline: Fredoka does not load (no font sheet, 0 faces). The font stack falls back to ui-rounded, Arial Rounded MT Bold, system-ui. The app is wordless, so this is only cosmetic.

### Bug found by the test and fixed

GitHub Pages sends `Cache-Control: max-age=600`. The old install used `cache.addAll(['./index.html', ...])`, which can be answered from the browser HTTP cache. A new worker then stored the OLD index.html under the NEW cache name, so the "new version" showed the old build indefinitely. The test reproduced this. Fix: the install fetches with `cache:'reload'`.

## 2. Manifest and iOS home screen

Checked, no change needed except where listed below:

- Icons `docs/icon-180.png`, `icon-192.png`, `icon-512.png` exist at 180, 192 and 512 px (RGB, full-bleed blue). The bunny sits inside the maskable safe zone, so the 512 file is safe as maskable.
- Meta tags present: `viewport-fit=cover`, `apple-mobile-web-app-capable`, status bar `black-translucent`, app title, `theme-color #8fd6ff`, `apple-touch-icon` (180).
- iOS shows a blank launch screen in the page background colour until the page paints (there is no apple-touch-startup-image). A colour is enough here. The CSS body background (`#bfe9ff`) was only set after the stylesheet parsed, so the build now writes `html{background:#8fd6ff}` first in the style block. The launch colour now matches `theme-color`.
- Manifest: the icon list now has `any` 192, `any` 512 and `maskable` 512 (same file), and the manifest and icon bytes are part of the version hash. Before, an icon or manifest change did not change the cache name, so installed copies kept the old one.

## 3. What changed in the build

`tools/build.py`:
- sw.js install: `cache:'reload'` (bug above). Core list is index.html, the manifest and the three icons.
- Navigations always map to `./index.html` (one cached copy for `./` and `index.html`).
- Refresh requests use `cache:'no-cache'` (revalidate) instead of trusting the HTTP cache. A refreshed copy is stored only if the ETag changed; `res.clone()` is taken before the body is used.
- Only same-origin requests and the two Google Fonts hosts are handled. Opaque font responses are cached; `ok` or `opaque` only. Growth is bounded: one cache, deleted on activate when the version changes, and a handful of versioned font URLs.
- Offline fallback for a failed navigation: the cached page.
- Version hash now covers manifest and icon bytes. `html{background:#8fd6ff}` added. Manifest icon list as above.

`src/boot.js`: register the worker on https or on hostname `127.0.0.1` (needed for the test, still not on `localhost`).

Update model, for the record: stale-while-revalidate. After publishing, the first open shows the old build and the second shows the new one (skipWaiting and clients.claim, old caches deleted on activate). A toddler app rarely needs faster than this. First visit going offline before the cache fills cannot be fixed: nothing is cached yet; it is a few hundred ms window on a normal connection.

## 4. Start-up cost

Page weight (docs/index.html 949 KB; 0.97 MB built):

| part | size | share |
|---|---|---|
| audio base64 (window.SFX, RECS, VOICE) | 363 KB | 38% |
| app.js (engine and UI) | 170 KB | 18% |
| art.js (SVG art) | 164 KB | 17% |
| games (js) | 131 KB | 14% |
| CSS (app and games) | 92 KB | 10% |
| libraries (preact, hooks, htm) | 16 KB | 2% |
| data.js | 12 KB | 1% |
| markup, boot.js, glue | 2 KB | 0% |

Audio: SFX 12 clips (202 KB base64), RECS 9 clips (161 KB), VOICE empty (0 clips) by default. Decoding is lazy: `decodeB64` and a buffer cache run on the first play, inside an AudioContext created on the first gesture. Nothing is decoded at start.

Start-up, median of 3 runs, headless Chrome, CDP CPU throttle, cold = empty caches, warm = reload served by the worker (ms from navigation start):

| throttle | FCP | map built | map painted (interactive) | long tasks | long task total | longest | blocking over 50 ms |
|---|---|---|---|---|---|---|---|
| 1x cold | 60 | 36 | 60 | 0 | 0 | 0 | 0 |
| 1x warm | 44 | 23 | 40 | 0 | 0 | 0 | 0 |
| 4x cold | 224 | 152 | 244 | 2 | 129 | 66 | 29 |
| 4x warm | 116 | 85 | 133 | 0 | 0 | 0 | 0 |
| 6x cold | 344 | 241 | 377 | 2 | 194 | 98 | 94 |
| 6x warm | 176 | 132 | 201 | 1 | 53 | 53 | 3 |

No start-up change was made. Experiment: a build with `window.RECS` and `window.SFX` emptied (363 KB less to parse, 600 KB page instead of 970 KB), 5 runs per rate, two rounds each:

| variant | 4x cold map painted | 6x cold map painted |
|---|---|---|
| shipped | 227, 222 | 368, 344 |
| audio removed | 227, 225 | 337, 340 |

At 4x there is no difference. At 6x the best case is about 5% (within noise). The base64 literals are cheap to parse; the two long tasks are script evaluation of the libraries, art, app and games, then the first render of 25 islands. Moving or splitting the audio would add build complexity for no measurable gain, so it was left alone. Over the network the audio is the largest part of the first install (GitHub Pages gzips it, base64 audio compresses poorly), but that happens once and then comes from the cache.

## 5. Runtime cost at 4x (and 8x)

Frame times are measured with requestAnimationFrame in headless Chrome. The CPU throttle slows the main thread only. Paint and compositing run in software and are not throttled, so these numbers show main-thread jank only. Real iPad GPU raster and compositing cost is not measured here.

4x, CSS animations as shipped:

| scene | fps | p50 | p95 | max | % frames over 16.7 | main thread busy % |
|---|---|---|---|---|---|---|
| map idle | 60 | 16.7 | 16.7 | 16.8 | 0 | 8 |
| map scrolling | 60 | 16.7 | 16.8 | 16.8 | 0 | 7 |
| yummy idle | 60 | 16.7 | 16.7 | 16.8 | 0 | 2 |
| yummy drag | 60 | 16.7 | 16.8 | 16.8 | 0 | 11 |
| tidyup pond idle | 60 | 16.7 | 16.7 | 16.8 | 0 | 3 |
| tidyup pond drag | 60 | 16.7 | 16.7 | 16.8 | 0 | 8 |

At 8x no frame goes over budget. Busiest: tidyup pond drag 23%, map idle 15%. With all CSS animations switched off at 4x (measurement only), map idle drops 8% to 6%, map scrolling 7% to 2%, yummy drag 11% to 7%. So most of the idle cost is the 26 island animations; the rest is the base page.

DOM counts:

| screen | DOM nodes | svg elements | svg nodes | running animations |
|---|---|---|---|---|
| map | 2793 | 95 | 2560 | 26 |
| yummy | 3043 | 101 | 2785 | 27 |
| tidyup pond (heaviest) | 3193 | 105 | 2917 | 36 |

A CPU profile at 4x showed no JS function above noise: the map idle second was 3977 ms idle against 118 ms of "program" time; yummy drag 519 ms program, almost all of it layout, style and my own `getBoundingClientRect` calls. Engine and game JavaScript is not a cost problem on this hardware.

Nothing exceeds 16.7 ms here. The risks that remain are the ones this setup cannot see: GPU raster of about 2800 SVG nodes with filters on a real iPad (A9 to A12 class), and the memory for 25 animated island layers.

## 6. Recommended engine and game fixes (not made, outside my files)

Ranked by expected gain on an older iPad. All are guesses to confirm on a real device.

1. Map `.island` animation (src/style.css line 490, `@keyframes float` on `translate`, with `.island` at about line 470). 25 permanently running animations are about 3/4 of the idle map cost (8% to 6% busy, scrolling 7% to 2%). Pause islands that are scrolled out of view (an IntersectionObserver that toggles a class with `animation-play-state:paused`), or give the animation only to the three or four islands on screen. Expected: 70% less idle and scroll cost on the map. The rule at line 463 already pauses animations when the map is hidden; extend it to off-screen islands.
2. `.map` onScroll (src/app.js line 2029): every scroll event calls `sessionStorage.setItem`. This is synchronous storage I/O during scrolling. Write on `scrollend` or throttle to 250 ms. Expected: removes the 1% script share while scrolling; larger on iOS, where storage writes are slower than in headless Chrome.
3. SVG node count on the map: 2560 SVG nodes for 25 islands is about 100 per island. Simplify the island art or render the far islands as one `<use>` of a shared symbol (src/art.js). Expected: 2793 to about 1500 DOM nodes, cheaper style recalculation and less memory. Lower priority because style cost is already small.
4. `filter:drop-shadow` on large SVG (src/style.css lines 239, 282, 510, 512: `.tub`, `.sky-orb svg`, `.hslot2>svg`, `.inslot svg`). Each filtered element is rastered on its own on iOS. The sky orb has a blur radius of 3vmin, the most expensive one. Replace with a flat offset duplicate shape (the other three are zero-blur offsets so a duplicate path in the art is exact) and drop the orb glow or bake it as a radial gradient. Expected: fewer offscreen passes per frame on iPad; not visible in headless Chrome.
5. Tidy Up pond has 36 running animations and 3193 nodes, the highest of all screens (src/games, tidyup). Stop animations on items already placed. Expected: busy 8% to about 5% at 4x on the idle pond.

## Caveats

- Headless software paint, CPU throttle on the main thread only. Treat the numbers as lower bounds for compositing cost.
- Chrome, not Safari: Safari timing, service worker eviction rules (iOS may clear a home-screen app cache after weeks without use) and storage quotas are not covered. WebKit checks belong to the Safari QA task.
