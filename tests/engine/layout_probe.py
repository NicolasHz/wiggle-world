"""layout_probe.py: render the 'give', 'pair' and 'assemble' layouts with probe games at 5 viewports; check rules; screenshots."""
import asyncio, json
from playwright.async_api import async_playwright
URL='file://' + __import__('os').environ.get('WW_ROOT', __import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..'))) + '/docs/index.html'
VPS={'ipadL':(1180,820),'ipadP':(820,1180),'mini':(1133,744),'phoneP':(390,844),'phoneL':(844,390)}
PROBES=r"""() => {
  const { html, DropGame, art, critter, uid, registerGame } = WW;
  const mk = (n, kinds) => () => ({ id: uid(), items: kinds.map((k) => ({ id: uid(), k, label: k })),
    targets: n.map((key) => ({ key, accepts: () => true })), itemView: (it) => art(it.k), isDone: () => false });
  // give: one character (the target) in the middle, a supply tray of 3
  registerGame({ id: '_give', name: 'give', hidden: true, scene: 'kitchen',
    comp: () => html`<${DropGame} layout="give" levels=${1} make=${mk(['bunny'], ['carrot', 'apple', 'banana', 'pear'])}
      Scene=${({ tref }) => html`<div ref=${tref('bunny')} style="height:min(50vmin,100%);aspect-ratio:200/304">${critter('bunny', { mood: 'waiting', ground: true })}</div>`}/>` });
  // pair: big and little characters (targets) left and centre, items in a column at the right
  registerGame({ id: '_pair', name: 'pair', hidden: true, scene: 'bedroom',
    comp: () => html`<${DropGame} layout="pair" levels=${1} make=${mk(['big', 'little'], ['beanie', 'scarf'])}
      Scene=${({ tref }) => html`<div style="display:flex;align-items:flex-end;gap:6vmin;height:100%;padding:4vmin 0">
        <div ref=${tref('big')} style="height:min(58vmin,90%);aspect-ratio:200/304">${critter('bear', { size: 'big', ground: true })}</div>
        <div ref=${tref('little')} style="height:min(40vmin,62%);aspect-ratio:200/304">${critter('bunny', { size: 'little', ground: true })}</div></div>`}/>` });
  // assemble: a big silhouette in the middle, parts in a band at the bottom
  registerGame({ id: '_assemble', name: 'assemble', hidden: true, scene: 'garage',
    comp: () => { const v = WW.vehicle('car'); return html`<${DropGame} layout="assemble" levels=${1} make=${() => ({ id: uid(),
      items: ['wheel1', 'wheel2', 'cab'].map((p) => ({ id: uid(), p, label: p })), targets: ['wheel1', 'wheel2', 'cab'].map((key) => ({ key, accepts: (it) => it.p === key })),
      itemView: (it) => (v ? v.part(it.p) : art('?')), isDone: () => false })}
      Scene=${({ tref }) => html`<div style="position:relative;width:min(80vw,70vmin)"><svg viewBox=${v ? v.viewBox : '0 0 300 200'} style="width:100%;display:block">${v ? v.build(['body']) : null}</svg>
        ${v && v.parts.filter((p) => p.id !== 'body' && p.id !== 'light').map((p) => { const [vx, vy, vw, vh] = v.viewBox.split(' ').map(Number), [x, y, w, h] = p.box;
          return html`<div ref=${tref(p.id)} style=${`position:absolute;left:${(x / vw) * 100}%;top:${(y / vh) * 100}%;width:${(w / vw) * 100}%;height:${(h / vh) * 100}%`}></div>`; })}</div>`}/>`; } });
}"""
CHECK=r"""() => { const W = innerWidth, H = innerHeight, out = [];
  document.querySelectorAll('.dtray .ditem:not(.empty)').forEach((e) => { const b = e.getBoundingClientRect();
    if (b.bottom > H - 48 + 1) out.push('item bottom ' + (b.bottom | 0)); if (b.left < 112 && b.top < 112) out.push('item in corner');
    if (b.right > W + 1 || b.left < -1 || b.top < -1) out.push('item off screen'); });
  document.querySelectorAll('[data-target]').forEach((e) => { const b = e.getBoundingClientRect();
    if (b.left < 112 && b.top < 112) out.push('target in corner'); if (b.right > W + 2 || b.bottom > H + 2 || b.top < -2) out.push('target off screen'); });
  return out; }"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME', '/usr/bin/google-chrome'), args=['--disable-background-networking','--no-first-run'])
        rep={}; errs=[]
        for vp,(w,h) in VPS.items():
            pg=await b.new_page(viewport={'width':w,'height':h}, has_touch=True); pg.on('pageerror', lambda e: errs.append(str(e)))
            for gid in ['_give','_pair','_assemble']:
                await pg.goto('about:blank'); await pg.goto(URL); await pg.wait_for_timeout(300)
                await pg.evaluate(PROBES); await pg.evaluate(f"()=>{{location.hash='#play={gid}'}}"); await pg.wait_for_timeout(1300)
                await pg.screenshot(path=f'/tmp/ww-shots/layout{gid}-{vp}.png')
                r=await pg.evaluate(CHECK)
                if r: rep[f'{gid} {vp}']=r
            await pg.close()
        print(json.dumps(rep, indent=1) if rep else 'layouts clean'); print(errs or 'no page errors')
        await b.close()
asyncio.run(main())
