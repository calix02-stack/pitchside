// online: every file comes fresh from the server. offline: use the saved copy
const CACHE = 'whot-offline-v1';
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const FILES = ['./', 'index.html', 'manifest.json',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
  'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;800&display=swap'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), own = u.origin === location.origin;
  if (r.method !== 'GET' || r.headers.has('range') || !(own || CDN.includes(u.host))) return;
  e.respondWith(
    (own ? fetch(r.url, { cache: 'no-store', credentials: 'same-origin' }) : fetch(r))
      .then(res => {
        if (res.status === 200 || res.type === 'opaque') {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(r.url, copy)));
        }
        return res;
      })
      .catch(() => caches.match(r.url, { ignoreSearch: own, ignoreVary: true })
        .then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined))
        .then(m => m || Response.error()))
  );
});
