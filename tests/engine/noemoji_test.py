"""No-text check: opens the map and every game through its island and fails if any visible text node inside .screen
holds an emoji or pictograph, or any letter or digit. The grown-ups' gear panel (.panelwrap) is exempt.
Usage: python3 noemoji_test.py [WxH]   (WW_ROOT picks the checkout, like smoke.py)"""
import asyncio, sys, os
from playwright.async_api import async_playwright
URL = 'file://' + os.environ.get('WW_ROOT', os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
SCAN = r"""() => {
  const bad = [], root = document.querySelector('.screen') || document.body;
  const pict = /\p{Extended_Pictographic}|[←-⇿⌀-⏿①-➿⤀-⯿️‍]|[\u{1F000}-\u{1FAFF}]/u;
  const alnum = /[\p{L}\p{N}]/u;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const t = n.nodeValue.trim(); if (!t) continue;
    const p = n.parentElement; if (!p) continue;
    if (p.closest('.panelwrap, style, script, title, [hidden]')) continue;
    if (!p.getClientRects().length) continue;
    const cs = getComputedStyle(p); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (pict.test(t) || alnum.test(t)) bad.push((p.className && p.className.baseVal !== undefined ? p.className.baseVal : p.className) + ' <' + p.tagName.toLowerCase() + '> "' + t.slice(0, 30) + '"');
  }
  return bad;
}"""
async def main():
    w, h = (int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1180x820').split('x'))
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=__import__('chrome').chrome(), args=__import__('chrome').ARGS)
        pg = await b.new_page(viewport={'width': w, 'height': h}, has_touch=True)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        for bad in await pg.evaluate(SCAN): errs.append('map: ' + bad)
        names = await pg.locator('.island').evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))')
        print(len(names), 'islands')
        for nm in names:
            isl = pg.locator(f'.island[aria-label="{nm}"]')
            if not await isl.count(): await pg.goto(URL); await pg.wait_for_timeout(800)
            await isl.evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1300)
            if not await pg.locator('.screen.game').count(): errs.append(f'{nm}: game screen did not open'); continue
            for bad in await pg.evaluate(SCAN): errs.append(f'{nm}: ' + bad)
            # poke the first tappable things and scan again (feedback bubbles, counters, labels)
            for sel in ['.opt', '.acard', '.citem', '.part', '.sky-orb', '.ditem', '.piece', '.garment', '.toolbtn']:
                if await pg.locator(sel).count():
                    try:
                        await pg.locator(sel).first.dispatch_event('pointerdown', {'pointerId': 1, 'clientX': 10, 'clientY': 10, 'isPrimary': True})
                        await pg.wait_for_timeout(80)
                        if await pg.locator(sel).count(): await pg.locator(sel).first.dispatch_event('pointerup', {'pointerId': 1, 'clientX': 10, 'clientY': 10, 'isPrimary': True})
                    except Exception: pass
                    await pg.wait_for_timeout(500)
                    for bad in await pg.evaluate(SCAN): errs.append(f'{nm} (after tap): ' + bad)
                    break
            await pg.locator('.backbtn').click(); await pg.wait_for_timeout(900)
        await b.close()
    errs = list(dict.fromkeys(errs))
    print('\n'.join(errs) or 'no emoji or text')
    sys.exit(1 if errs else 0)
asyncio.run(main())
