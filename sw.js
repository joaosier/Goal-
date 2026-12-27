// Ao mudar qualquer arquivo do app, aumente a versão.
const V='caixa-1',ARQ=['./','local.js','archivo.woff2','manifest.webmanifest','icone-180.png','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('caixa-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// tudo sai da cópia guardada: abre na hora e sem internet; a versão nova entra na abertura seguinte
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
