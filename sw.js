/* 형광펜 오프라인 지원: 앱 화면은 저장해두고, 로그인·기록 서버 요청은 저장하지 않아요. */
const CACHE = 'hgp-v12';
const SHELL = ['./', './index.html', './privacy.html', './account-deletion.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-64.png'];
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function save(req, res) {
  if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
  return res;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      // 새 버전을 먼저 받아오고, 인터넷이 없으면 저장된 화면을 보여줘요.
      e.respondWith(fetch(req).then(res => save(new Request(url.pathname), res))
        .catch(() => caches.match(url.pathname, {ignoreSearch: true}).then(m => m || caches.match('./index.html'))));
      return;
    }
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => save(req, res))));
    return;
  }
  if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => save(req, res))));
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const tag = e.notification.tag || '', act = e.action || '';
  const study = tag === 'study-timer' || tag === 'study-done';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    for (const c of cs) {
      if (act) c.postMessage({type: 'notif-action', action: act, tag});
      if ('focus' in c) return c.focus();
    }
    return self.clients.openWindow(study ? (act === 'pause' ? './?go=pause#timer' : './#timer') : './#calendar');
  }));
});
