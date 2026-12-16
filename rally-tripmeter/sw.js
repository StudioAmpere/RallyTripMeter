// Offline-ondersteuning voor de rally tripmeter.
// Verhoog VERSIE bij elke nieuwe upload, dan halen toestellen de nieuwe versie op.
const VERSIE = 'tripmeter-v1';
const BESTANDEN = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIE).then(c => c.addAll(BESTANDEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSIE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pagina zelf: eerst online (nieuwste versie), anders uit de cache
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const kopie = res.clone(); caches.open(VERSIE).then(c => c.put('./index.html', kopie)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Lettertypes van Google: na één keer laden uit de cache
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const kopie = res.clone();
        caches.open(VERSIE).then(c => c.put(req, kopie));
        return res;
      }))
    );
    return;
  }

  // Overige eigen bestanden: uit de cache, anders online
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
  }
});
