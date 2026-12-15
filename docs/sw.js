// offline cache. The version changes with every build, so the browser installs a new worker and the new cache replaces the old one.
// The whole app is one page (index.html), so a cached copy of it is a complete, working app.
const CACHE='wiggle-eefac835';
const PAGE='./index.html';
const CORE=[PAGE,'./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
const FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
// 'reload' skips the HTTP cache (GitHub Pages sends max-age=600), so a new worker never stores a stale copy of the page.
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url),own=u.origin===self.location.origin;
  if(!own&&!FONTS.test(r.url))return;
  // every page load (./, ./index.html, ?query) is the one cached index.html
  const key=r.mode==='navigate'?PAGE:r;
  e.respondWith(caches.match(key,{ignoreSearch:true}).then(hit=>{
    // refresh in the background; keep the worker alive until it is stored. Own files revalidate, so the next open has the new build.
    const net=fetch(key,own?{cache:'no-cache'}:undefined).then(res=>{
      if(!res||!(res.ok||res.type==='opaque'))return res;
      const same=hit&&res.headers.get('etag')&&res.headers.get('etag')===hit.headers.get('etag');
      if(!same){const cp=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(key,cp)));}
      return res;
    }).catch(()=>hit||(r.mode==='navigate'?caches.match(PAGE):Response.error()));
    if(hit)e.waitUntil(net.catch(()=>{}));
    return hit||net;
  }));
});
