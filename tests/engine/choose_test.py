"""choose_test.py: the pick-the-right-one engine (Find the Animal): ladder and a full run of 5 picks."""
import asyncio
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        pg=await b.new_page(viewport={'width':1180,'height':820}, has_touch=True); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL+'#play=find'); await pg.wait_for_timeout(1300)
        ok=[]
        def check(n,c,i=''): ok.append(c); print(('PASS ' if c else 'FAIL ')+n, i)
        async def opts():
            want=await pg.locator('.bubble .emo').inner_text()
            o=pg.locator('.opt'); n=await o.count(); texts=[await o.nth(i).inner_text() for i in range(n)]
            return want, o, texts
        want,o,texts=await opts()
        wi=[i for i,t in enumerate(texts) if t.strip()!=want.strip()][0]
        for k in range(3):
            await o.nth(wi).dispatch_event('pointerdown'); await pg.wait_for_timeout(900 if k==1 else 300)
            if k==1: check('2nd wrong tap: the hand taps the right one', await pg.locator('.hinthand').count()==1)
        check('3rd wrong tap: wrong option faded', await pg.locator('.opt.faded').count()>=1)
        for pick in range(5):
            want,o,texts=await opts()
            ri=[i for i,t in enumerate(texts) if t.strip()==want.strip()][0]
            await o.nth(ri).dispatch_event('pointerdown'); await pg.wait_for_timeout(1900)
        await pg.wait_for_timeout(2600)
        check('5 picks end the run on the map', not await pg.locator('.screen.game').count())
        print('mastery', await pg.evaluate("()=>JSON.stringify(WW.Mastery.all().find)"))
        print(errs or 'no page errors', f'{sum(ok)}/{len(ok)}'); await b.close()
asyncio.run(main())
