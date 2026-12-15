/* src/boot.js: starts the app. tools/build.py inlines it last, after app.js (the engine, window.WW and the
   built-in games) and after every src/games/*.js (their WW.registerGame calls), so the first render already
   has every game on the map. */
(function () {
  var WW = window.WW, root = document.getElementById('app');
  if (!WW || !WW.App) { console.error('[boot] the engine did not load'); return; }
  WW.render(WW.html`<${WW.App}/>`, root);
  // offline cache: https (GitHub Pages) and http://127.0.0.1 (a secure context: tests/engine/offline_test.py uses it).
  // Not http://localhost, so `npm run serve` never leaves a stale cache behind while developing.
  var sw = location.protocol === 'https:' || location.hostname === '127.0.0.1';
  if (sw && 'serviceWorker' in navigator) { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} }
})();
