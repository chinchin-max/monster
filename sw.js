/* Monster Quest offline service worker */
const CACHE = 'mq-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './00_monsters.js',
  './01_map_audio.js',
  './02_data_save.js',
  './03_explore.js',
  './04_shop.js',
  './05_catch.js',
  './06_battle.js',
  './07_arena.js',
  './08_inventory.js',
  './09_features.js',
  './10_keyboard.js',
  './11_mobile.js',
  './12_main.js',
  './13_sound_ui.js',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE).then(function(cache) {
      return cache.addAll(ASSETS).catch(function() {
        // บางไฟล์เสียง/ไอคอนอาจไม่มี — แคชเท่าที่มี
        return Promise.all(ASSETS.map(function(url) {
          return cache.add(url).catch(function() {});
        }));
      });
    }).then(function() { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req).then(function(cached) {
      if (cached) return cached;
      return fetch(req).then(function(res) {
        // แคชไฟล์เสียง/สคริปต์ที่โหลดทีหลัง
        try {
          var url = new URL(req.url);
          if (url.origin === location.origin) {
            var copy = res.clone();
            caches.open(CACHE).then(function(cache) { cache.put(req, copy); });
          }
        } catch (e) {}
        return res;
      }).catch(function() {
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
