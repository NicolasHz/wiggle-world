"""registry_tests.py: WW API, registry order, hidden example game via #play=, a broken game is contained."""
import asyncio, sys, json, re
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from play import solve_item, URL
from playwright.async_api import async_playwright
OK=[]; BAD=[]
def check(name, cond, info=''):
    (OK if cond else BAD).append(name); print(('PASS ' if cond else 'FAIL ')+name, info)
async def run_rounds(pg, n=3):
    for rnd in range(n):
        await pg.wait_for_timeout(500)
        for _ in range(30):
            if await pg.locator('.dgame.done').count(): break
            its=await pg.query_selector_all('.dtray .ditem:not(.empty)')
            if not its: break
            await solve_item(pg, its[0])
        await pg.wait_for_timeout(2700 if rnd<n-1 else 600)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('chrome').chrome(), args=__import__('chrome').ARGS)
        for vp in [(1180,820),(390,844)]:
            pg=await b.new_page(viewport={'width':vp[0],'height':vp[1]}, has_touch=True); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(700)
            if vp[0]==1180:
                api=await pg.evaluate("()=>['h','html','useState','useEffect','useRef','useMemo','art','Art','DropGame','dragStart','useTimers','useIdleHint','HintHand','sfx','playSfx','xylo','mastery','Mastery','useRun','boop','Blob','Critter','Shape','SceneBg','Party','rand','pick','shuffle','sample','uid','registerGame','Mini','App'].filter(k=>WW[k]==null)")
                check('WW exposes the engine API', not api, f'missing={api}')
                ids=await pg.evaluate("()=>WW.games().map(g=>g.id)")
                orders=await pg.evaluate("()=>WW.games().map(g=>[g.tier,g.order])")   # new games (tier 0) lead, each tier in educator order
                check('map sorted by tier, then educator order', orders==sorted(orders), str(ids[:8]))
                n_islands=await pg.locator('.island').count()
                check('hidden example not on the map', '_example' not in ids and not await pg.locator('.island[data-id="_example"]').count())
                check('example registered', await pg.evaluate("()=>!!WW.game('_example')"))
                # a registered game with a name order lands in the right place (registry only, no render needed)
                pos=await pg.evaluate("""()=>{const g=WW.registerGame({id:'_t_big',name:'t',order:'Big and Little',comp:()=>null}); const all=WW.games(), ids=all.map(x=>x.id);
                  const lead=ids.indexOf('_t_big')>=0 && ids.indexOf('_t_big')<all.findIndex(x=>x.tier>0);   // ahead of every older game
                  const first=ids[0]; WW.registerGame({id:'_t_big2',name:'t',order:'Pop!',comp:()=>null}); const ids2=WW.games().map(x=>x.id);
                  WW.registerGame({id:'_t_big',name:'t',order:9,tier:1,comp:()=>null}); const all3=WW.games(), ids3=all3.map(x=>x.id), i=ids3.indexOf('_t_big');
                  const r={order:g.order, newFirst:lead?'_t_big':first, newOrder:ids2.filter(x=>x.startsWith('_t_big')), tier1:[ids3[i-1],ids3[i+1]], around:[all3[i-1],all3[i+1]].map(x=>x?[x.tier,x.order]:null)};
                  ['_t_big','_t_big2'].forEach(id=>WW.registerGame({id,name:'t',hidden:true,comp:()=>null})); return r;}""")
                check("new games lead the map, in educator order (Release 1 map rule)", pos['order']==9 and pos['newFirst']=='_t_big' and pos['newOrder']==['_t_big2','_t_big'], str(pos))
                ar=pos['around']   # whichever older games are still on the map: the one before has a lower number, the one after a higher one
                check("with tier 1, 'Big and Little' (9) sits among the older games, in educator order", ar[0] and ar[1] and ar[0][0]==1 and ar[1][0]==1 and ar[0][1]<=9<=ar[1][1], f"{pos['tier1']} {ar}")
                bad=await pg.evaluate("()=>WW.registerGame({id:'nocomp'})")
                check('registerGame rejects a game without comp', bad is None)
            await pg.goto('about:blank'); await pg.goto(URL+'#play=_example'); await pg.wait_for_timeout(1300)
            check(f'{vp} #play=_example opens the example', await pg.locator('.dgame .ex-holes').count()==1)
            n0=await pg.locator('[data-target]').count()
            await pg.screenshot(path=f'/tmp/ww-shots/example-{vp[0]}x{vp[1]}.png')
            # layout: items 48 px clear of the bottom, nothing interactive in the back-button corner
            geo=await pg.evaluate("""()=>{const it=[...document.querySelectorAll('.dtray .ditem:not(.empty)')].map(e=>e.getBoundingClientRect());
              const tg=[...document.querySelectorAll('[data-target]')].map(e=>e.getBoundingClientRect());
              const host=document.querySelector('.lay-host'); const hr=host&&host.getBoundingClientRect();
              return {bottom:Math.max(...it.map(r=>r.bottom)), minItem:Math.min(...it.map(r=>r.width)), minTarget:Math.min(...tg.map(r=>Math.min(r.width,r.height))),
                corner:[...it,...tg].some(r=>r.left<112&&r.top<112), host:hr?Math.round(hr.height):0, vmin:Math.min(innerWidth,innerHeight)}}""")
            check(f'{vp} example layout: items clear of bottom 48 px', geo['bottom']<=vp[1]-48+1, json.dumps(geo))
            check(f'{vp} example: item >= 96 px, target >= 26vmin', geo['minItem']>=96-1 and geo['minTarget']>=0.26*geo['vmin']-1)
            check(f'{vp} example: back-button corner clear', not geo['corner'])
            await run_rounds(pg)
            m=await pg.evaluate("()=>WW.Mastery.all()._example")
            check(f'{vp} example run saved to mastery (clean streak 1, level unchanged)', m and m.get('lv')==0 and m.get('streak')==1, json.dumps(m))
            await pg.wait_for_timeout(2600)
            check(f'{vp} example returns to the map by itself', not await pg.locator('.screen.game').count())
            await pg.goto('about:blank'); await pg.goto(URL+'#play=_example'); await pg.wait_for_timeout(1300)
            await run_rounds(pg)
            m=await pg.evaluate("()=>WW.Mastery.all()._example")
            check(f'{vp} second clean run in a row moves the level up', m and m.get('lv')==1, json.dumps(m))
            await pg.wait_for_timeout(2600)
            await pg.goto('about:blank'); await pg.goto(URL+'#play=_example'); await pg.wait_for_timeout(1300)
            n1=await pg.locator('[data-target]').count()
            check(f'{vp} example starts at the saved level after reload', n1==3 and n0==2, f'holes {n0} -> {n1}')
            print(errs or 'no page errors'); await pg.close()
        # ---- a broken game file is contained
        html=open(__import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html').read()
        inj="<script>WW.registerGame({id:'_broken',name:'Broken',order:1.2,comp:()=>{throw new Error('boom')}});</script>\n<script>throw new Error('broken game file');</script>\n"
        i=html.index('<script>/* src/boot.js:')
        open('/tmp/ww-broken.html','w').write(html[:i]+inj+html[i:])
        pg=await b.new_page(viewport={'width':1180,'height':820}, has_touch=True); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///tmp/ww-broken.html'); await pg.wait_for_timeout(800)
        n_broken=await pg.locator('.island').count()   # the normal map plus the broken game's own island
        check('broken file: map still renders', n_broken==n_islands+1, f'{n_broken} islands, normal map {n_islands}')
        await pg.locator('.island[data-id="_broken"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1200)
        check('crashing game shows the quiet fallback', await pg.locator('.gameerr').count()==1)
        await pg.locator('.backbtn').click(); await pg.wait_for_timeout(700)
        check('back works from a crashed game', not await pg.locator('.screen.game').count())
        await pg.locator('.island[data-id="shapebox"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}"); await pg.wait_for_timeout(1200)
        check('other games still open after a crash', await pg.locator('.dgame').count()==1)
        print('errors seen (expected: the two injected ones):', [e[:40] for e in errs])
        print(f'{len(OK)} passed, {len(BAD)} failed', BAD)
        await b.close()
asyncio.run(main())
