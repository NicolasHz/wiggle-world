"""Screenshot the map and every Release 1 game (level 1, fresh storage) in WebKit and Chromium, same iPad context,
at 1180x820 and 820x1180; plus payoff states and the entry wipe paused half way; then rank pairs by pixel difference.

    python webkit_shots.py [outdir]        # default /tmp/wwshots; prints a ranking, writes <outdir>/<browser>__<name>.png
    python webkit_shots.py --diff-only     # re-rank existing shots

Differences from animation phase (float, wiggle) are expected noise: look at the top of the ranking with your eyes."""
import os, sys, glob
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import webkit_smoke as W

OUT = next((a for a in sys.argv[1:] if not a.startswith('--')), '/tmp/wwshots')
GAMES = sorted(os.path.basename(p)[:-3] for p in glob.glob(os.path.join(W.ROOT, 'src', 'games', '*.js')) if not os.path.basename(p).startswith('_'))
PAYOFF = ['shapeshelf', 'picnic', 'dressup']

def shoot_all(rig, tag):
    def save(pg, name): pg.screenshot(path=f'{OUT}/{tag}__{name}.png')
    for size in (W.LAND, W.PORT):
        sz = f'{size[0]}x{size[1]}'
        pg = rig.page(size, tag); pg.goto(W.URL); pg.wait_for_timeout(2000); save(pg, f'map_{sz}')
        # entry wipe, paused half way: the first island that is on screen
        isl = pg.locator('.island').first
        W.tap(pg, isl)
        pg.evaluate("""()=>{const t=Date.now();const f=()=>{const a=document.getAnimations().find(x=>{try{return x.effect.getKeyframes().some(k=>k.clipPath)}catch(e){return false}});
          if(a){a.pause();a.currentTime=(a.effect.getTiming().duration||400)*0.5;window.__wiped=true}else if(Date.now()-t<1500)requestAnimationFrame(f)};f()}""")
        pg.wait_for_timeout(350); save(pg, f'wipe_{sz}')
        pg.context.close()
        for g in GAMES:
            pg = W.start(rig, size, g, f'{tag} {g}'); pg.wait_for_timeout(500); save(pg, f'{g}_{sz}')
            pg.context.close()
        if size == W.LAND:
            for g in PAYOFF:
                pg = W.start(rig, size, g, f'{tag} {g}')
                W.solve_round(pg); pg.wait_for_timeout(1800); save(pg, f'payoff1_{g}_{sz}')
                pg.wait_for_timeout(1000)
                for i in range(2):
                    W.solve_round(pg)
                    if i == 0: pg.wait_for_timeout(2700)
                pg.wait_for_timeout(700); save(pg, f'payoffEnd_{g}_{sz}')
                pg.context.close()
    print(tag, 'errors:', rig.take_errors()[:3])

def rank():
    from PIL import Image, ImageChops, ImageStat
    rows = []
    for w in sorted(glob.glob(f'{OUT}/webkit__*.png')):
        name = os.path.basename(w)[len('webkit__'):]
        c = f'{OUT}/chromium__{name}'
        if not os.path.exists(c): continue
        a, b = Image.open(w).convert('RGB'), Image.open(c).convert('RGB')
        if a.size != b.size: rows.append((999, name, f'SIZE {a.size} vs {b.size}')); continue
        a, b = a.resize((a.width // 4, a.height // 4)), b.resize((b.width // 4, b.height // 4))
        d = ImageChops.difference(a, b).convert('L')
        mean = ImageStat.Stat(d).mean[0]
        big = sum(1 for v in d.getdata() if v > 48) / (d.width * d.height) * 100   # % of pixels clearly different
        rows.append((big, name, f'mean {mean:.1f}, {big:.1f}% pixels differ a lot'))
        ImageChops.difference(a, b).save(f'{OUT}/diff__{name}')
    for big, name, info in sorted(rows, reverse=True): print(f'{big:6.2f}  {name:40s} {info}')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if '--diff-only' not in sys.argv:
        with sync_playwright() as pw:
            for b, tag in (('webkit', 'webkit'), ('chromium', 'chromium')):
                rig = W.Rig(pw, b)
                try: shoot_all(rig, tag)
                finally: rig.close()
    rank()
