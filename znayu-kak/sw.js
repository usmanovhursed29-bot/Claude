const C='znayu-v4';
const F=['./','index.html','app.js','data_sleep.js','data_calm.js','data_plants.js','data_aid.js','data_offline.js','data_more.js','data_study.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname==='/ics')return;
e.respondWith((async()=>{const c=await caches.open(C);try{const res=await Promise.race([fetch(r),new Promise((_,j)=>setTimeout(()=>j(0),3500))]);if(res&&res.ok)c.put(r,res.clone());return res}catch(x){return (await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?(await c.match('index.html'))||(await c.match('./')):Response.error())}})())});
