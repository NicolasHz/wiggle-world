"""ww_test.py: helpers for Wiggle World play-through scripts (Python Playwright, sync API).

    from ww_test import Session, VIEWPORTS
    with Session() as s:                                   # one Chrome for the whole script
        pg = s.open('_example', (1180, 820), level=0)      # index.html#play=<id>, saved level forced, fresh storage
        res = s.play_run(pg)                               # plays a DropGame run with the glow probe; waits for the map
        s.shot(pg, 'name')                                 # review/tests/shots/name.png
        assert res['back_on_map'] and not s.errors

The glow probe finds the right target the way a child would: an item is held over each target in turn and only the
right one glows (.near). That needs no knowledge of the game's data, so it works for every DropGame game.
An item that no target glows for (a wrong choice in a give game) is put back, and the next item is tried.
Games that are not DropGame (taps, custom drags) write their own round solver and reuse open(), shot(), errors."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine'))
from chrome import chrome, ARGS   # $CHROME, or the first Chrome found on this machine; launch arguments (no network)

ROOT = os.environ.get('WW_ROOT', os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')))  # a phase-2 engineer points this at their worktree
URL = f'file://{ROOT}/docs/index.html'
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
VIEWPORTS = {'ipadL': (1180, 820), 'ipadP': (820, 1180), 'mini': (1133, 744), 'phoneP': (390, 844), 'phoneL': (844, 390)}

class Session:
    def __init__(self, chrome_path=None):
        self.chrome, self.errors = chrome_path or chrome(), []
    def __enter__(self):
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch(executable_path=self.chrome, args=ARGS)
        return self
    def __exit__(self, *a):
        self.browser.close(); self.pw.stop()

    def open(self, game_id, viewport=(1180, 820), level=None, wait=1300):
        """New page with fresh storage, the game opened through #play=<id>. level: saved level to start at (0-based)."""
        ctx = self.browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, has_touch=True)
        init = "try{sessionStorage.setItem('ww-nudged','1');"
        if level is not None:  # written once per tab, so a reload or again() keeps what the runs saved
            # seed only while nothing is saved: a reload (again()) must keep what the runs saved. The old sessionStorage flag was lost at random (engineer B).
            init += ("if(!localStorage.getItem('ww-mastery')){"
                     "localStorage.setItem('ww-mastery',JSON.stringify({%s:{lv:%d,best:%d,streak:0,at:Date.now()}}));}" % (json.dumps(game_id), level, level))
        ctx.add_init_script(init + "}catch(e){}")
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: self.errors.append(f'{game_id} {viewport}: {e}'))
        pg.goto(f'{URL}#play={game_id}')
        pg.wait_for_timeout(wait)
        return pg

    @staticmethod
    def _centre(h):
        b = h.bounding_box()
        return (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2) if b else None

    def drag_to_right_target(self, pg, item):
        """Hold the item over each [data-target]; drop where it glows. Returns True when the item was placed."""
        c = self._centre(item)
        if not c: return False
        pg.mouse.move(*c); pg.mouse.down()
        targets, chosen = pg.query_selector_all('[data-target]'), None
        for t in targets:
            tc = self._centre(t)
            if not tc: continue
            pg.mouse.move(*tc, steps=5); pg.wait_for_timeout(40)
            if t.evaluate("e => e.classList.contains('near')"): chosen = t; break
        if chosen is None:   # no target wants this item (a wrong choice in a give game): put it back where it was
            pg.mouse.move(*c, steps=3); pg.mouse.up(); pg.wait_for_timeout(120); return False
        pg.mouse.up(); pg.wait_for_timeout(420)
        return not item.evaluate('e => e.isConnected')

    def solve_round(self, pg, max_moves=40):
        """Place tray items until the round is done (.dgame.done). Returns the number of items placed.
        Each move tries the tray items in turn and places the first one that some target glows for."""
        placed = 0
        for _ in range(max_moves):
            if pg.locator('.dgame.done').count(): break
            items = pg.query_selector_all('.dtray .ditem:not(.empty)')
            if not items or not any(self.drag_to_right_target(pg, it) for it in items): break
            placed += 1
        return placed

    def play_run(self, pg, rounds=3, on_round=None):
        """Play a whole run; on_round(pg, i) is called at the start of each round (screenshots, checks)."""
        log = []
        for i in range(rounds):
            pg.wait_for_timeout(500)
            if on_round: on_round(pg, i)
            n = self.solve_round(pg)
            log.append({'round': i + 1, 'placed': n, 'done': pg.locator('.dgame.done').count() > 0})
            if i < rounds - 1: pg.wait_for_timeout(2700)      # PACE.round = 2500 ms
        t0 = time.time()
        while pg.locator('.screen.game').count() and time.time() - t0 < 6: pg.wait_for_timeout(100)
        return {'rounds': log, 'back_on_map': pg.locator('.screen.game').count() == 0, 'seconds_to_map': round(time.time() - t0, 2)}

    def again(self, pg, game_id, wait=1300):
        """Reload the page and open the game again (saved levels are kept)."""
        pg.goto('about:blank'); pg.goto(f'{URL}#play={game_id}'); pg.wait_for_timeout(wait)

    def level(self, pg, game_id):
        return pg.evaluate(f"() => (WW.Mastery.all()[{json.dumps(game_id)}] || {{}}).lv")

    def record(self, pg, game_id):
        """The saved mastery record: { lv, best, streak, at }. A level moves up after WW.UP_AFTER (2) clean runs in a row."""
        return pg.evaluate(f"() => WW.Mastery.all()[{json.dumps(game_id)}] || null")

    def layout(self, pg):
        """Rule checks for the current screen (ux.md addendum): returns a list of problems."""
        return pg.evaluate("""() => { const W = innerWidth, H = innerHeight, vmin = Math.min(W, H), out = [];
          const r = (e) => e.getBoundingClientRect();
          document.querySelectorAll('.dtray .ditem:not(.empty)').forEach((e) => { const b = r(e);
            if (b.bottom > H - 48 + 1) out.push('item within 48 px of the bottom');
            if (Math.min(b.width, b.height) < 95) out.push('item under 96 px'); if (b.left < 112 && b.top < 112) out.push('item in the back-button corner'); });
          document.querySelectorAll('[data-target]').forEach((e) => { const b = r(e);
            if (Math.max(b.width, b.height) < 0.26 * vmin - 1) out.push('target under 26vmin'); if (b.left < 112 && b.top < 112) out.push('target in the back-button corner'); });
          const tw = document.createTreeWalker(document.querySelector('.screen.game') || document.body, NodeFilter.SHOW_TEXT); let n;
          while ((n = tw.nextNode())) if (/[A-Za-z]{3,}/.test(n.textContent)) out.push('visible text: ' + n.textContent.trim().slice(0, 20));
          return [...new Set(out)]; }""")

    def shot(self, pg, name):
        os.makedirs(SHOTS, exist_ok=True)
        path = os.path.join(SHOTS, name + '.png'); pg.screenshot(path=path); return path
