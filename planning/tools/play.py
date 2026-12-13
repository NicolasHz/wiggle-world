import json, time
from playwright.sync_api import sync_playwright
URL='file://docs/index.html'
OUT='planning/pictures/ux-review/'
def openg(pg,g):
    pg.locator(f'.island[aria-label="{g}"]').evaluate("e=>{e.scrollIntoView({inline:'center'}); e.click()}")
    pg.wait_for_selector('.backbtn'); 
def box(pg,sel,i=0):
    return pg.evaluate("([s,i])=>{const e=document.querySelectorAll(s)[i];if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]}",[sel,i])
def drag(pg,a,b,shot=None,steps=8):
    pg.mouse.move(a[0],a[1]); pg.mouse.down()
    for k in range(1,steps+1): pg.mouse.move(a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps)
    if shot: pg.screenshot(path=OUT+shot)
    pg.mouse.up()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1180,'height':820},has_touch=True)
    pg=ctx.new_page(); pg.goto(URL); pg.wait_for_selector('.island'); pg.wait_for_timeout(500)
    # settings: short tap then hold
    g=box(pg,'.gear'); pg.mouse.move(g[0],g[1]); pg.mouse.down(); pg.wait_for_timeout(500); pg.screenshot(path=OUT+'ipadL-gear-holding.png'); pg.wait_for_timeout(700); pg.mouse.up(); pg.wait_for_timeout(400)
    pg.screenshot(path=OUT+'ipadL-settings.png'); print('panel',box(pg,'.panel'),box(pg,'.prow'))
    pg.mouse.click(30,400); pg.wait_for_timeout(300)
    # home-tap latency
    t=time.time(); openg(pg,'Who Eats What'); print('open ms',round((time.time()-t)*1000))
    pg.wait_for_timeout(200); pg.screenshot(path=OUT+'ipadL-eats-enter-200ms.png')
    # hint hand: firstHint
    for ms in (3300,3900,4600):
        pass
    t0=time.time(); seen=None
    while time.time()-t0<9:
        if pg.locator('.hinthand').count(): seen=time.time()-t0; break
        pg.wait_for_timeout(100)
    print('hint first seen s',seen)
    pg.wait_for_timeout(900); pg.screenshot(path=OUT+'ipadL-eats-hint.png')
    # miss in empty space
    it=box(pg,'.ditem',0); drag(pg,it,(100,400),'ipadL-eats-dragging.png'); pg.wait_for_timeout(200); pg.screenshot(path=OUT+'ipadL-eats-miss-200ms.png'); pg.wait_for_timeout(500)
    # play through: brute force drop over grid of scene
    def solve(maxs=120):
        t0=time.time()
        while time.time()-t0<maxs:
            if pg.locator('.endcard').count(): return True
            n=pg.locator('.dtray .ditem').count()
            if n==0: pg.wait_for_timeout(400); continue
            sc=box(pg,'.dscene'); it=box(pg,'.ditem',0)
            done=False
            for fy in (0.5,0.7,0.35,0.85):
                for fx in (0.5,0.35,0.65,0.2,0.8,0.42,0.58,0.28,0.72):
                    tgt=(sc[0]-sc[2]/2+sc[2]*fx, sc[1]-sc[3]/2+sc[3]*fy)
                    it=box(pg,'.ditem',0)
                    if not it: done=True;break
                    drag(pg,it,tgt,steps=4); pg.wait_for_timeout(60)
                    if pg.locator('.dtray .ditem').count()<n: done=True;break
                if done:break
        return False
    t=time.time(); ok=solve(); print('eats solved',ok,round(time.time()-t,1),'s')
    pg.wait_for_timeout(1200); pg.screenshot(path=OUT+'ipadL-endcard.png')
    print('end',{s:box(pg,s) for s in ('.endbox','.bigbtn.again','.bigbtn.home','.tile.mini','.endtop')}, [box(pg,'.tile.mini',i) for i in range(3)])
    print('back visible under endcard', pg.evaluate("()=>{const b=document.querySelector('.backbtn').getBoundingClientRect();return document.elementFromPoint(b.left+40,b.top+40).className}"))
    pg.locator('.bigbtn.home').evaluate('e=>e.click()'); pg.wait_for_selector('.island')
    # wrong-target shot in Bear Family
    openg(pg,'Bear Family'); pg.wait_for_timeout(1200)
    it=box(pg,'.ditem',0); drag(pg,it,(730,560),'ipadL-bears-dragging.png',steps=10); pg.wait_for_timeout(250); pg.screenshot(path=OUT+'ipadL-bears-after-drop.png')
    pg.wait_for_timeout(8500); pg.screenshot(path=OUT+'ipadL-bears-idle-hint.png')
    pg.locator('.backbtn').evaluate('e=>e.click()'); pg.wait_for_selector('.island')
    # choose game: wrong and right
    openg(pg,'Shapes'); pg.wait_for_timeout(1000)
    ans=pg.evaluate("()=>[...document.querySelectorAll('.opt')].map(e=>e.getAttribute('aria-label'))"); print('opts',ans)
    for i in range(2):
        o=box(pg,'.opt',i); pg.mouse.click(o[0],o[1]); pg.wait_for_timeout(350); pg.screenshot(path=OUT+f'ipadL-shapes-tap{i}.png'); 
        if pg.locator('.opt.win').count(): break
    pg.locator('.backbtn').evaluate('e=>e.click()'); pg.wait_for_selector('.island')
    for g in ('Find the Animal','Feelings','Shadow Match','Things That Go','Fruit Bubbles','My Face','Grow a Flower','Day and Night'):
        openg(pg,g); pg.wait_for_timeout(1400); pg.screenshot(path=OUT+'ipadL-'+g.lower().replace(' ','-')+'.png'); pg.locator('.backbtn').evaluate('e=>e.click()'); pg.wait_for_selector('.island'); pg.wait_for_timeout(200)
    ctx.close()
    # phone landscape end card + settings
    for vn,(w,h) in {'phoneL':(844,390),'phoneP':(390,844),'ipadP':(820,1180)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True); pg=ctx.new_page(); pg.goto(URL); pg.wait_for_selector('.island')
        openg(pg,'Who Eats What'); pg.wait_for_timeout(800); print(vn,'solved',solve(90)); pg.wait_for_timeout(1200); pg.screenshot(path=OUT+f'{vn}-endcard.png')
        print(vn,'end',{s:box(pg,s) for s in ('.endbox','.bigbtn.again','.bigbtn.home','.tile.mini')})
        ctx.close()
    b.close()
