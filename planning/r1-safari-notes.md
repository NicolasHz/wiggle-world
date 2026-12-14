# Release 1: Safari on iPad (WebKit) QA notes

Branch r1-safari. Author: QA engineer for Safari. Date: 2026-12-14.

## Summary (read this first)

WebKit never ran. `python -m playwright install webkit` fails on every mirror with
`self-signed certificate in certificate chain` (a TLS-intercepting proxy on this machine). I did not switch TLS
verification off. So everything below that says "WebKit" is a code audit or a script that has only run on Chrome.

- Task 1 (live WebKit smoke): script written and validated on Chromium with the same iPad context. Not run on WebKit.
- Task 2 (WebKit vs Chrome screenshot diff): NOT done. It needs a WebKit binary. Nothing in this file claims a
  rendering difference was observed. Section (b) lists what to look at first.
- Task 3 (audit): done, from the source.
- Task 4 (fixes): two small ones in `src/app.js`.

To finish tasks 1 and 2 on a machine where WebKit installs:
`cd tests/engine && python -m playwright install webkit && python webkit_smoke.py`

## (a) What ran, and the results

`tests/engine/webkit_smoke.py` (new). Context: Playwright `iPad Pro 11` descriptor (iPad Safari UA, DSF 2, touch,
mobile), viewport overridden to 1180x820 and 820x1180. Network is blocked (the web font is aborted, not logged).

Input: taps (islands, back button, balloons, pokes) are real touch, `page.touchscreen.tap`. Playwright has no touch
drag, so drags are untrusted `PointerEvent`s with `pointerType:'touch'` dispatched on the dragged element
(down, 6 moves, up). They test the app's drag code. They do NOT test WebKit's own touch-to-pointer path or real
`setPointerCapture`. That gap needs the real-iPad checklist (section e).

Results on **Chromium 159 (script validation only, not Safari)**, `python webkit_smoke.py --browser chromium`:

```
PASS map 1180x820: map shows islands (25)
PASS map 1180x820: every island opens, pokes, goes back (25)
PASS map 1180x820: no page or console errors
PASS map 820x1180: (same three lines)
PASS rotate shapebox: game screen fills the viewport after landscape -> portrait -> landscape, no clip left
PASS run shapebox / yummy / snack / picnic / dressup / buildit 1180x820: 3 rounds each, back on map in 2.6 s
PASS run pop 1180x820: 32 touch taps, back on map after 19 s
PASS run shapebox / yummy / snack 820x1180, PASS run pop 820x1180 (41 taps, 25 s)
18 passed, 0 failed
```

WebKit result: none (could not install). Existing Chrome suites after the fixes: engine_tests 30/30, registry_tests
27/27, hooks_test 14/14, smoke.py 1180x820 "no errors".

## (b) Rendering differences

Not measured (no WebKit). Read from the source; nothing in the engine CSS looks unsupported in Safari 16+.
The risks to eyeball first on a real iPad or a WebKit run, in order:

1. Games with `preserveAspectRatio="none"` hills and `slice` backdrops (pop.js hill, scene backdrops): check no seams.
2. SVG `clip-path="url(#id)"` on nested `<svg x y>` in `src/games/biglittle.js:73`, `src/games/dressup.js:87`,
   `src/games/picpuzzle.js:93,122`. WebKit resolves clipPath ids per document, so the ids must be unique (they use a
   generated id). Look at the dressup wardrobe thumbnails and the picture-puzzle pieces.
3. `aspect-ratio` with `--ar` custom property inside `max()`/`calc()` in `src/games/buildit.js:78,85` (27vmin floor).
4. Map float animation on about 25 islands: smoothness, not looks.
5. Wipe: the circle clip-path is animated with WAAPI. The fill is now removed after the grow (see (d)).

No game-file Safari bug was found by reading, so none is reported with file and line. Items 2 and 3 are
"check", not "bug".

## (c) Code audit (safe / at risk / broken)

| Pitfall | Verdict | Where / notes |
|---|---|---|
| Audio unlock on first gesture | safe | `src/app.js:~135` `unlock()`; listeners on pointerdown/touchend/click (~2169). |
| `resume()` unhandled rejection | was at risk, fixed | `src/app.js:122` `ac()` now catches. |
| `interrupted` state (call, Siri, lock) | safe | `src/app.js:2170` resumes on visibilitychange when state is not `running`; `ac()` resumes on the next sound. |
| Silent switch | safe on iOS 16.4+, at risk before | `src/app.js:136` sets `navigator.audioSession.type='playback'`. Older iOS: a muted switch silences WebAudio. Needs a device. |
| `decodeAudioData` callback vs promise | safe | `decodeB64` (~190) passes callbacks and also handles the returned promise, so it works on old and new WebKit. |
| Pointer events, `setPointerCapture`, `pointercancel` | safe | `dragStart` (262-380): capture in try/catch, cancel returns the item, one drag at a time. Games use pointer events only. |
| `touch-action` | safe | `src/style.css:10` `manipulation` on body, `pan-x` on `.map` (464). |
| Double-tap zoom, pinch | safe, needs device | meta `user-scalable=no` (iOS 10+ ignores it) plus `touch-action:manipulation` plus gesturestart/dblclick handlers (~2171). |
| Back-swipe / pull-to-refresh / rubber band | safe | `overflow:hidden` + `overscroll-behavior:none` (style.css:10, iOS 16+). Standalone has no browser edge-swipe. In Safari tab, an edge swipe may still go back: use the home-screen app. |
| Text selection, callout | safe | `user-select:none`, `-webkit-touch-callout:none` (style.css:10). |
| `100vh` | safe | Layout uses `position:fixed; inset:0` (style.css:14). Only the `rise` keyframe uses `100vh` (158), and it only needs "far enough". |
| Safe-area insets, `viewport-fit=cover` | safe | In build head (tools/build.py); `.screen` pads all four insets (14); back button and corner use them (29, 301); drag engine reads them (`insets()` ~290). |
| Home indicator vs the 48 px bottom margin | safe | The 48 px margin sits inside the bottom inset padding; the drag engine adds both. |
| `localStorage` in standalone | at risk, by design | Separate store from the Safari tab: progress made in the tab is not seen in the home-screen app. Code is try/catch guarded (engine_tests "no storage" passes). iOS can evict site data after 7 days of no use for tab sites; home-screen apps are exempt. |
| Orientation change | safe | `.screen` is fixed, games read `innerWidth` on use; rotation test passes on Chromium. The old wipe clip stayed on the screen: fixed. |
| `position:fixed` inside transformed parents | safe | `.screen`, `.confetti`, `.burst` are top-level, not inside transformed ancestors. |
| Sticky `:hover` | safe | No `:hover` rule in style.css. |
| `filter: drop-shadow` count | at risk, perf | style.css lines 119, 172-173, 215, 239, 282, 510, 512 (drop-shadow on dragged items and tray). Fine on a modern iPad; a large `filter` on an animating layer can drop frames on older ones. |
| `backdrop-filter`, `will-change`, SVG filters, masks | safe | None used. |
| Many animating SVGs on the map | at risk, perf | `.island` floats forever (style.css 470-490). The engine already pauses off-screen ones (IntersectionObserver). Needs a device check on an older iPad. |
| Individual `translate` property | at risk | Needs iOS 14.1+. Fine for any iPad that gets Safari 16. |
| Google Fonts offline | safe | Falls back to `ui-rounded` / system. No layout depends on font metrics (wordless app). |
| Finger-paint canvas memory | safe | DPR capped at 2; about 2360x1400 px on iPad, far below the iOS canvas limit. |
| Pop! balloons | safe | `onPointerDown` on a CSS-animated element; hit-testing follows transforms in WebKit. |

## (d) What was fixed

1. `src/app.js` `wipe()` (line ~2054): the "grow" wipe used `fill:'forwards'` and was never cancelled, so the game
   screen kept `clip-path: circle(R)` for its whole life. Cost: a permanent clip on a full-screen layer (paint cost
   on iPad), and after rotating, the screen was still clipped to the old circle (R is computed from the old size).
   Now the animation is cancelled on finish when growing. Checked in `webkit_smoke.py` (no leftover clip after
   opening every island, and after a rotation).
2. `src/app.js` `ac()` (line 122): `actx.resume()` returns a promise that rejects when iOS refuses (no gesture yet).
   It is now caught, like the other resume call at ~2170.

Not changed (needs a device to judge, or is a design choice): localStorage split between the tab and the home-screen app,
silent switch on iOS before 16.4, filter and float-animation cost.

## (e) 5-minute real-iPad checklist for a parent

Use Safari, then "Share, Add to Home Screen", then open it from the home screen. Test with the silent switch ON.

1. (30 s) Open from the home screen. The app fills the whole screen, no browser bars. The back button and the
   top-right corner button are not under the clock or the camera.
2. (30 s) Tap a game island. A circle opens from the tap. Rotate the iPad while the game is open: the picture
   stays full screen, nothing is cut off in a circle, nothing is stuck.
3. (60 s) Tap a sound: with the silent switch ON you should still hear it (iOS 16.4 or newer). If not, note the iOS version.
4. (60 s) Drag items with one finger, then with two fingers at once, then drag and swipe up from the bottom
   edge. The item must spring back, never freeze or stay "picked up".
5. (60 s) Try to break it: double-tap fast on empty sky, pinch, swipe in from the left edge, pull down from the
   top. The page must not zoom, go back, or refresh.
6. (60 s) Play Pop! for one round: balloons rise smoothly, taps pop the right one, no stutter when many are on screen.
   Scroll the map left and right: smooth, islands keep floating.
7. (30 s) Lock the iPad, wait, unlock; also take a phone call or ask Siri. Tap something: sound comes back by itself.
8. Note anything that looks different from Chrome (cut-off art, seams in the hills, missing shadows) and send a screenshot.
