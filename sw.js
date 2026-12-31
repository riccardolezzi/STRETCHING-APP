// Senza internet l'app si apre con l'ultima versione salvata; con internet prende sempre la più recente.
const C = 'mobilita-12', F = ['./', 'index.html', 'style.css', 'figure.js', 'data.js', 'data2.js', 'videos.js', 'flow.js', 'sensor.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); skipWaiting(); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mobilita-') && x != C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method != 'GET' || (u.origin != location.origin && !/^fonts\./.test(u.hostname))) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode == 'navigate' ? caches.match('index.html') : Response.error()))));
});
