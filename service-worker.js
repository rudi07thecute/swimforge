// Caches the app shell so the app opens offline after the first visit.
// Bump VERSION whenever app files change so phones download the new version.
const VERSION = 'swim-v9';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './dist/styles.css', './assets/fonts/geist-latin-wght-normal.woff2', './assets/fonts/geist-latin-ext-wght-normal.woff2',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/maskable-512.png', './assets/icons/apple-touch-icon.png',
  './src/js/app.js', './src/js/navigation.js', './src/js/storage.js', './src/js/state.js', './src/js/utilities.js',
  './src/js/validation.js', './src/js/exerciseLibrary.js', './src/js/workoutGenerator.js', './src/js/workoutHistory.js',
  './src/js/progress.js', './src/js/rankings.js', './src/js/themes.js', './src/js/achievements.js', './src/js/swimCapsule.js', './src/js/workoutCalendar.js', './src/js/settings.js',
  './src/js/ui/components.js', './src/js/ui/widgets.js', './src/js/ui/guide.js', './src/js/ui/home.js', './src/js/ui/generator.js', './src/js/ui/workout.js',
  './src/js/ui/stats.js', './src/js/ui/history.js', './src/js/ui/achievementsScreen.js', './src/js/ui/capsule.js', './src/js/ui/calendar.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Network first (so updates show up), falling back to the cache when offline.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
  );
});
