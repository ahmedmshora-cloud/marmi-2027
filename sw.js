// Keeps the admin area working where there is no signal. Everything stored here is what the site already serves; the data stays encrypted.
const TAG = '20270103b', CACHE = 'marmi-' + TAG, v = f => `admin/${f}?v=${TAG}`;
const FILES = ['./', 'admin/data.json', 'admin/staff.json', 'admin/view.json', ...['app.js', 'app.css', 'ui.js', 'draw.js', 'kin.js', 'records.js', 'outcome.js', 'sheets.js', 'office.js', 'sync.js', 'transfer.js', 'scan.js', 'fresh.js', 'review.js', 'shifts.js', 'sizes.js', 'tala.js', 'harvest.js', 'shot.js', 'report.js', 'stats.js', 'veil.js', 'viewer.js', 'crew.js', 'users.js', 'move.js', 'look.js', 'notes.js', 'again.js', 'known.js', 'teams.js', 'person.js', 'edition.js', 'show.js', 'labels.js', 'boxes.js', 'envelope.js', 'purse.js', 'letter.js', 'finance.js', 'shell.js', 'night.js', 'live.js', 'touches.js', 'push.js', 'pass.js', 'bar.js', 'shell.css'].map(v),
  'admin/img/harvest-dune.webp', 'admin/img/report-hero.jpg', ...['top.webp', 'foot.webp', 'sky.webp', 'ribbon.svg'].map(n => `admin/img/ad-${n}`),
  'admin/lib/zxing.min.js?v=0.23.0', 'admin/fonts/Tajawal-Regular.ttf', 'admin/fonts/Tajawal-Bold.ttf', 'admin/fonts/Tajawal-Regular.woff2', 'admin/fonts/Tajawal-Bold.woff2', 'admin/fonts/Tajawal-Black.ttf', 'admin/fonts/Tajawal-Black.woff2', ...['gannas-mark', 'marmi', 'band', 'band-wide', 'feather', 'section', 'section-sand', 'section-green', 'box-label', 'box-plate'].map(f => `admin/img/${f}.png`), 'admin/img/envelope.jpg', 'admin/img/falcon.svg', 'admin/img/falcon.webp', 'manifest.webmanifest', ...['shield', 'app-192'].map(f => `admin/img/${f}.png`),
  ...['pdf-lib', 'fontkit.umd', 'exceljs', 'docx'].map(f => `admin/lib/${f}.min.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('marmi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (u.searchParams.has('v')) return await c.match(r) || fetch(r);
    // The newest copy comes first; the stored one only when there is no signal or it is too slow.
    const kept = () => c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true }), net = fetch(r, r.mode === 'navigate' ? { cache: 'no-cache' } : undefined).then(x => { if (x.ok && !u.search) c.put(r.mode === 'navigate' ? './' : r, x.clone()); return x; });
    const slow = new Promise(ok => setTimeout(async () => { const k = await kept(); if (k) ok(k); }, 8000));
    try { return await Promise.race([net, slow]); } catch (x) { const k = await kept(); if (k) return k; throw x; }
  })());
});
// A notice from the server (live/push.js). An iPhone asks that each one is shown.
self.addEventListener('push', e => { let x = {}; try { x = e.data.json(); } catch { /* shown as it is below */ } e.waitUntil(Promise.all([self.registration.showNotification(x.title || 'إدارة مرمي 2027', { body: x.body || '', tag: x.tag || 'marmi', icon: 'admin/img/app-192.png', badge: 'admin/img/shield.png', dir: 'rtl', lang: 'ar', data: { go: x.go || '' } }), x.badge && self.navigator.setAppBadge?.(x.badge).catch(() => {})])); });
self.addEventListener('notificationclick', e => { e.notification.close(); const go = e.notification.data?.go; e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async all => { const w = all[0]; if (!w) return self.clients.openWindow(self.registration.scope); await w.focus(); w.postMessage({ go }); })); });
