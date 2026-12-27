const V='wird-v31';
const DATA='wird-data-v1'; /* المصحف والتفاسير المنزّلة: تبقى بين الإصدارات */
const CORE=['./','index.html','v29.css','v29-facts.js','v29-quran.js','v29-hifz.js','v29-core.js','adhan.umd.min.js','quran.json','manifest.webmanifest','icon-192.png','icon-512.png',
'fonts/cairo-arabic-400-normal.woff2','fonts/cairo-arabic-600-normal.woff2','fonts/cairo-arabic-800-normal.woff2',
'fonts/cairo-latin-400-normal.woff2','fonts/cairo-latin-600-normal.woff2','fonts/cairo-latin-800-normal.woff2',
'fonts/scheherazade-new-arabic-400-normal.woff2','fonts/scheherazade-new-arabic-600-normal.woff2',
'fonts/scheherazade-new-latin-400-normal.woff2','fonts/scheherazade-new-latin-600-normal.woff2',
'fonts/amiri-quran-arabic-400-normal.woff2','fonts/amiri-quran-latin-400-normal.woff2',
'fonts/noto-naskh-arabic-arabic-400-normal.woff2','fonts/noto-naskh-arabic-arabic-600-normal.woff2',
'fonts/noto-naskh-arabic-latin-400-normal.woff2','fonts/noto-naskh-arabic-latin-600-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==DATA).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
  if(u.pathname.includes('/videos/')&&u.pathname.endsWith('.mp4'))return;
  if(u.pathname.includes('/adhan/')){e.respondWith(adhanResp(r));return;}
  const html=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  if(html){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res;}).catch(()=>caches.match(r).then(h=>h||caches.match('index.html'))));
  }else{
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;})));
  }
});
async function adhanResp(r){
  const c=await caches.open(V);let hit=await c.match(r.url);
  if(!hit){const res=await fetch(r.url);if(!res.ok)return res;try{await c.put(r.url,res.clone());}catch(e){}hit=res;}
  const rg=r.headers.get('range');if(!rg)return hit;
  const b=await hit.arrayBuffer();const m=/bytes=(\d*)-(\d*)/.exec(rg)||[];const n=b.byteLength;
  let st=m[1]?+m[1]:0,en=m[2]?Math.min(+m[2],n-1):n-1;
  return new Response(b.slice(st,en+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+st+'-'+en+'/'+n,'Content-Length':String(en-st+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('notificationclick',e=>{e.notification.close();const k=e.notification.data&&e.notification.data.k;e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{if(l.length){if(k)l[0].postMessage({pray:k});return l[0].focus();}return clients.openWindow(k?'./?pray='+k:'./');}));});
