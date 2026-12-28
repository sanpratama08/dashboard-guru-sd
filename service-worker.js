const CACHE_NAME = 'sdit-nurussiroj-v7';

const ASSETS_TO_CACHE = [  
  './',
  './index.html',
  './login.html',
  './manifest.json',
  './logo.jpg',
  './css/style.css',
  './js/absensi.js',
  './js/app.js',
  './js/auth.js',
  './js/hafalan.js',
  './js/jadwal.js',
  './js/nilai.js',
  './js/profil.js',
  './js/statistik.js',
  './js/storage.js',
  './js/tabungan.js',
  './js/tarik-data.js',
  './js/ui.js',
  './js/config.js',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

// Install: simpan semua file ke cache browser
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

// Activate: bersihkan cache versi lama jika ada update
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: ambil dari cache dulu (offline-first), baru dari jaringan
self.addEventListener('fetch', (event) => {
  // Abaikan request non-GET dan ekstensi browser (chrome-extension://)
  if (
    event.request.method !== 'GET' ||
    !event.request.url.startsWith('http')
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      return fetch(event.request)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === 'basic'
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Jika offline dan halaman tidak ditemukan di cache
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});