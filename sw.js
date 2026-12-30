// Mude a versão sempre que alterar qualquer ficheiro.
const V="sabe-mz-v9";
const F=["./","index.html","perguntas.js","multi.js","privacidade.html","bg-menu.jpg","bg-mix.jpg","bg-hist.jpg","bg-geo.jpg","bg-geral.jpg","bg-mat.jpg","bg-agua.jpg","bg-port.jpg","bg-ing.jpg","bg-desp.jpg","bg-conc.jpg","bg-cien.jpg","banner.jpg","t-mix.jpg","t-hist.jpg","t-geo.jpg","t-geral.jpg","t-mat.jpg","t-agua.jpg","t-port.jpg","t-ing.jpg","t-desp.jpg","t-conc.jpg","t-cien.jpg","manifest.webmanifest","icon-mz-180.png","icon-mz-192.png","icon-mz-512.png","icon-mz-maskable.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("sabe-mz-")&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
