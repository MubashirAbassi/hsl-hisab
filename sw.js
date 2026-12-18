// HSL Hisab service worker.
// NETWORK FIRST: when online you always get the newest files, so a new
// deployment shows up immediately. The cache is only a fallback for when
// the phone is offline (the app shell opens; saved data still needs internet).
const CACHE = 'hsl-hisab-v8';
const SHELL = [
  './', 'index.html', 'manifest.json', 'favicon.png',
  'css/style.css', 'js/config.js', 'js/api.js', 'js/app.js', 'js/auth.js', 'img/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;   // never touch Supabase / CDN calls

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
      )
  );
});
