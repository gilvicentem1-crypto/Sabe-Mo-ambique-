// Mude a versão sempre que alterar qualquer ficheiro.
const V="sabe-mz-v6";
const F=["./","index.html","perguntas.js","multi.js","privacidade.html","manifest.webmanifest","icon-mz-180.png","icon-mz-192.png","icon-mz-512.png","icon-mz-maskable.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("sabe-mz-")&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
