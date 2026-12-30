// Tiene l'app sul dispositivo, così si apre anche senza internet; quando c'è rete prende la versione nuova
const V='voliera-16',F=['./','index.html','modello.js','cortile.js','piante.js','scena.js','vetro.js','persona.js','bestie.js','vita.js','suoni.js','meteo.js','regole.js','mappa.js','cose.js','catalogo.js','pilota.js','lavori.js','gioco.js','app.js','progetto.js','pieno.js','manifest.webmanifest','trame.jpg','cielo.jpg','bosco.webp','leccio.webp','erba.webp','viso.webp','catalogo.webp','icone/icona-180.png','icone/icona-192.png','icone/icona-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const rete=fetch(r,{cache:'no-cache'}).then(async q=>{if(q.ok)await(await caches.open(V)).put(r,q.clone());return q});
  e.respondWith(Promise.race([rete,new Promise((_,no)=>setTimeout(no,2500))]).catch(async()=>await caches.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await caches.match('./'):null)||rete))});
