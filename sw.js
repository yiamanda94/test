// 離線功能：有網路時抓最新版，沒網路或超過 4 秒改用已存的版本。改版時 CACHE 名稱要跟著改。
const CACHE='lot-014';
const FILES=['./','index.html','m.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('lot-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(r,{ignoreSearch:true});
const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok)c.put(r,res.clone());return res});
if(!hit)return net;
try{const res=await Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]);return res.ok?res:hit}catch(x){net.catch(()=>{});return hit}})())});
