const V='wird-v3';
const CORE=['./','index.html','quran.json','manifest.webmanifest','icon-192.png','icon-512.png','haram.jpg',
'fonts/cairo-arabic-400-normal.woff2','fonts/cairo-arabic-600-normal.woff2','fonts/cairo-arabic-800-normal.woff2',
'fonts/cairo-latin-400-normal.woff2','fonts/cairo-latin-600-normal.woff2','fonts/cairo-latin-800-normal.woff2',
'fonts/scheherazade-new-arabic-400-normal.woff2','fonts/scheherazade-new-arabic-600-normal.woff2',
'fonts/scheherazade-new-latin-400-normal.woff2','fonts/scheherazade-new-latin-600-normal.woff2',
'fonts/amiri-quran-arabic-400-normal.woff2','fonts/amiri-quran-latin-400-normal.woff2',
'fonts/noto-naskh-arabic-arabic-400-normal.woff2','fonts/noto-naskh-arabic-arabic-600-normal.woff2',
'fonts/noto-naskh-arabic-latin-400-normal.woff2','fonts/noto-naskh-arabic-latin-600-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')return;
  const html=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  if(html){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res;}).catch(()=>caches.match(r).then(h=>h||caches.match('index.html'))));
  }else{
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;})));
  }
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')));});
