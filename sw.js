// Site internet olmadan da açılsın diye dosyaları saklar. Önce ağdan en yenisi denenir
const AD = 'adm-8402373366', TEMEL = ['./', 'index.html', 'kilit.js', 'site.kilit', 'site.webmanifest', 'yazitipi.css', 'simge-192.png', 'simge-512.png', 'lib-docx.js', 'lib-jspdf.js', 'lib-jszip.js', 'lib-pdf-isci.js', 'lib-pdf.js', 'video-kutu.js', 'video-ses.js', 'yazi.js', 'yt-inter-latin-ext-wght-normal.woff2', 'yt-inter-latin-wght-normal.woff2', 'yt-space-grotesk-latin-600-normal.woff2', 'yt-space-grotesk-latin-ext-600-normal.woff2', 'ses-isci.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(TEMEL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('adm-') && k !== AD).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), ad = u.pathname.split('/').pop(); if (e.request.method !== 'GET' || u.origin !== location.origin || /^ses-(fahrettin|fettah)-/.test(ad)) return;
  e.respondWith((async () => { const c = await caches.open(AD); try { const r = await fetch(e.request, { signal: AbortSignal.timeout(8000) }); if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; } catch (x) { return await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')) || Promise.reject(x); } })());
});
