"""play.py WxH [game names...] [--max] : plays drag games (DropGame) through a full run with a glow-probe solver.
The right target is found the way a child would: hover the item over each target; only the right one glows.
Without names it plays every game on the map that is a DropGame (the others are opened and left). --max: every level at its top."""
import asyncio, sys, json
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
MAX='--max' in sys.argv
async def center(h):
    b=await h.bounding_box(); return (b['x']+b['width']/2, b['y']+b['height']/2) if b else None
async def solve_item(pg, item, sloppy=False):
    """drag one item to its target. returns 'placed' | 'stuck'"""
    c=await center(item)
    if not c: return 'gone'
    await pg.mouse.move(*c); await pg.mouse.down()
    targets=await pg.query_selector_all('[data-target]')
    chosen=None
    for t in targets:
        tc=await center(t)
        if not tc: continue
        await pg.mouse.move(tc[0], tc[1], steps=5); await pg.wait_for_timeout(40)
        if await t.evaluate("e=>e.classList.contains('near')"): chosen=t; break
    if chosen is None:   # no target wants this item (a wrong choice in a give game): put it back where it was
        await pg.mouse.move(*c, steps=3); await pg.mouse.up(); await pg.wait_for_timeout(120); return 'stuck'
    await pg.mouse.up(); await pg.wait_for_timeout(420)
    return 'placed' if not await item.evaluate("e=>e.isConnected") else 'stuck'
async def play_game(pg, name, log):
    isl=pg.locator(f'.island[aria-label="{name}"]')
    if not await isl.count(): log.append(f'{name}: not on the map'); return [], 'missing'
    await isl.evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
    await pg.wait_for_timeout(900)
    if not await pg.locator('.dgame').count(): return [], 'not-dropgame'
    rounds=[]
    for rnd in range(6):
        await pg.wait_for_timeout(500)
        if not await pg.locator('.dgame').count(): break
        info=await pg.evaluate("()=>({items:document.querySelectorAll('.dtray .ditem:not(.empty)').length, targets:document.querySelectorAll('[data-target]').length})")
        placed=0; stuck=0
        for _ in range(40):
            if await pg.locator('.dgame.done').count(): break
            items=await pg.query_selector_all('.dtray .ditem:not(.empty)')
            if not items: break
            r='stuck'
            for it in items:   # the first item that some target glows for
                r=await solve_item(pg, it)
                if r=='placed': break
            if r=='placed': placed+=1
            else: stuck+=1
            if stuck>6: log.append(f'{name}: round {rnd+1} stuck'); break
        done=await pg.locator('.dgame.done').count()>0
        rounds.append((info['items'],info['targets'],placed,done))
        if not done: break
        # next round arrives after 2.5 s, or the run ends
        await pg.wait_for_timeout(2700)
        if await pg.locator('.endcard').count() or not await pg.locator('.screen.game').count() or await pg.locator('.finale').count(): break
    end='endcard' if await pg.locator('.endcard').count() else 'finale' if await pg.locator('.finale').count() else 'map' if not await pg.locator('.screen.game').count() else 'game'
    return rounds, end
async def main():
    w,h=(int(x) for x in sys.argv[1].split('x')); names=[a for a in sys.argv[2:] if not a.startswith('--')]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('chrome').chrome(), args=__import__('chrome').ARGS)
        ctx=await b.new_context(viewport={'width':w,'height':h}, has_touch=True)
        pg=await ctx.new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        if MAX:
            await pg.evaluate("()=>{const m={};WW.games().forEach(g=>{m[g.id]={lv:9,best:9,streak:0,at:Date.now()}});localStorage.setItem('ww-mastery',JSON.stringify(m))}")
            await pg.reload(); await pg.wait_for_timeout(800)
        names=names or await pg.locator('.island').evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))')
        log=[]; played=0
        for nm in names:
            rounds,end=await play_game(pg, nm, log)
            if end!='not-dropgame':
                played+=1; ok=end=='map' and len(rounds)==3 and all(r[3] for r in rounds)
                print(f'{"PASS" if ok else "FAIL"} {nm:18s} rounds(items,targets,placed,done)={rounds} end={end}')
            if await pg.locator('.endcard').count(): await pg.locator('.bigbtn.home').click(); await pg.wait_for_timeout(500)
            for _ in range(8):
                if not await pg.locator('.screen.game').count(): break
                await pg.wait_for_timeout(500)
            if await pg.locator('.screen.game').count(): await pg.locator('.backbtn').click(); await pg.wait_for_timeout(700)
        print('mastery:', await pg.evaluate("()=>localStorage.getItem('ww-mastery')"))
        print(f'{played} DropGame games played')
        print('\n'.join(log+errs) or 'no errors')
        await b.close()
if __name__ == "__main__": asyncio.run(main())
