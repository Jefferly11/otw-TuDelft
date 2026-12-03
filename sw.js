const CACHE_NAME = 'taalhuis-nl-v3';
const ASSETS = [
  './',
  './index.html',
  './pelafalan.js',
  './belajar.js',
  './data.js',
  './icon.svg',
  './manifest.json',
  './kata-01.js', './kata-02.js', './kata-03.js', './kata-04.js', './kata-05.js',
  './kata-06.js', './kata-07.js', './kata-08.js', './kata-09.js', './kata-10.js',
  './kata-11.js', './kata-12.js', './kata-13.js', './kata-14.js', './kata-15.js',
  './kata-16.js', './kata-17.js', './kata-18.js', './kata-19.js', './kata-20.js',
  './kata-21.js', './kata-22.js', './kata-23.js', './kata-24.js', './kata-25.js',
  './kata-26.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const net = fetch(e.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
