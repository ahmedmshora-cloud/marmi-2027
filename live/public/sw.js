// Lets a phone install the site, and shows a notice in place of the browser's error page when there is no connection. It stores nothing: names and results always come from the server.
const OFF = `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مرمي</title>
<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center;background:#fdf5ea;color:#2a1519;font:18px/1.6 system-ui,sans-serif}h1{margin:0;color:#8a1538;font-size:28px}p{margin:0}button{margin-top:10px;font:inherit;font-weight:700;color:#fff;background:#8a1538;border:0;border-radius:14px;padding:12px 32px}</style>
<h1>لا يوجد اتصال بالإنترنت</h1><p>تعود النتائج هنا تلقائيًا عند عودة الاتصال.</p><button onclick="location.reload()">إعادة المحاولة</button><script>const back=()=>fetch('/manifest.webmanifest',{cache:'no-store'}).then(r=>{if(r.ok)location.reload()}).catch(()=>{});addEventListener('online',back);setInterval(back,5000)</script></html>`;
addEventListener('install', () => skipWaiting());
// A notice from the site (crowd.js). An iPhone asks that each one is shown. A touch opens the page it speaks of, in the window that is open when there is one.
addEventListener('push', e => { let x = {}; try { x = e.data.json(); } catch { /* shown as it is below */ } e.waitUntil(registration.showNotification(x.title || 'مرمي 2027', { body: x.body || '', tag: x.tag || 'marmi', icon: '/icons/icon-192.png', badge: '/shield.png', dir: 'rtl', lang: 'ar', data: { go: x.go || '/' } })); });
addEventListener('notificationclick', e => { e.notification.close(); const to = new URL(e.notification.data?.go || '/', location.origin).href; e.waitUntil(clients.matchAll({ type: 'window' }).then(async all => { const w = all.find(x => !/^\/(admin|entry)/.test(new URL(x.url).pathname)); if (!w) return clients.openWindow(to); await w.focus(); w.postMessage({ go: new URL(to).pathname }); })); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  // Only the opening of a public page. The committee's site has a worker of its own.
  if (e.request.mode !== 'navigate' || /^\/admin(\/|$)/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFF, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});
