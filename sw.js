// Offline support. Program files + page texts: network first (always the latest), cached copy when there is no signal.
// Page images: cache first – their file names change whenever the image changes.
const SHELL='huskies-shell-1', IMG='huskies-img';
const NEED=['./','matrix.html','data.js','engine.js','anim.js','book/','manifest.webmanifest','icons/icon-192.png'], NICE=['book/pages.json'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(SHELL);
  const put=async u=>{const r=await fetch(u,{cache:'no-cache'}); if(!r.ok)throw new Error(u); await c.put(new URL(u,self.registration.scope).href,r);};
  await Promise.all(NEED.map(put)); await Promise.all(NICE.map(u=>put(u).catch(()=>{}))); self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('huskies-')&&k!==SHELL&&k!==IMG)await caches.delete(k); await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
  if(u.pathname.includes('/book/img/')){e.respondWith(caches.open(IMG).then(async c=>(await c.match(u.href))||fetch(e.request)));return;}
  u.search='';u.hash=''; const key=u.href.replace(/index\.html$/,'');
  e.respondWith((async()=>{
    const c=await caches.open(SHELL), old=await c.match(key);
    const net=fetch(key,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r;});
    if(!old)return net;
    net.catch(()=>{}); // weak signal: do not wait longer than 3 s
    return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(z=>setTimeout(()=>z(old),3000))]);
  })());
});
