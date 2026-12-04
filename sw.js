// Service worker: keeps a copy of the whole game on the device so it opens and plays offline.
// Bump VERSION whenever the game files change, so installed copies pick up the update.
const VERSION = 'ember-v23';
const FILES = [
  "./",
  "index.html",
  "style.css",
  "manifest.webmanifest",
  "assets/logo.svg",
  "assets/fonts/pixelify-sans-latin.woff2",
  "assets/fonts/ember-digits.woff2",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "src/ai.js",
  "src/audio.js",
  "src/battle.js",
  "src/campaign.js",
  "src/data.js",
  "src/editor.js",
  "src/effects.js",
  "src/game.js",
  "src/main.js",
  "src/maps.js",
  "src/render.js",
  "src/sprites.js",
  "src/storage.js",
  "src/skins.js",
  "src/progress.js",
  "src/chest.js",
  "src/crest-fx.js",
  "src/surround.js",
  "src/unit-art.js",
];

self.addEventListener('install', event => {
  // cache: 'reload' skips the browser's own HTTP cache, so a new version never stores stale files.
  event.waitUntil(caches.open(VERSION)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Serve from the device straight away, and refresh the stored copy in the background when online.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(VERSION).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req).then(res => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || fresh;
    }),
  );
});
