/* TrivialCast service worker — cache the app shell so it loads instantly
   (game data is generated on the fly, never cached stale). */
const CACHE = 'trivialcast-v17.25';
const ASSETS = [
  './',
  './index.html',
  './receiver.html',
  './manifest.webmanifest',
  './peerjs.min.js',
  './assets/three.min.js',   /* v17.16: local three.js — offline Shield receiver + instant board */
  './icon-192.png',
  './icon-512.png'
];
/* v17.8: precache every shipped GLB game piece (keys mirror PIECE_LIB in
   index.html) so pieces render instantly — even offline / on first launch. */
const PIECE_KEYS = ['alien','anchor','balloon','bear','bishop','bomb','car','castle','cat','clover','comet','crown','diamond','dice-gold','dinosaur','dome','dragon','ghost','heart','king','kite','knight','lantern','lighthouse','medal','mermaid','moon','obelisk','penguin','phoenix','pinwheel','planet','pylon','pyramid','queen','robot-blue','rocket-red','rocket','rook','snowflake','star','temple','totem','tower','treasure','tree','trophy','ufo','unicorn','wizard'];
for (const k of PIECE_KEYS) ASSETS.push('./assets/pieces/' + k + '.glb');

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  /* never cache cast/three/cdn chatter or API calls */
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(hit =>
      hit || fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    )
  );
});