// 汪汪快拍 service worker：讓「加到主畫面」後打開更快，網路不穩也能先打開畫面
const CACHE = 'puppycam-v2.16.7';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
               './icon-maskable-512.png', './apple-touch-icon.png', './favicon.png',
               './lib/peerjs.min.js', './lib/jsQR.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          // ntfy、PeerJS 伺服器一律直接上網
  if (req.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(url.pathname)) return;   // poll.html 等其他頁面直接上網，不要蓋掉快拍的快取
    // 頁面：先上網拿最新版，失敗才用快取（例如學校網路很慢時）
    e.respondWith(fetch(req).then(r => {
      const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
