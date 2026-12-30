// Lets a phone install the site, and shows a notice in place of the browser's error page when there is no connection. It stores nothing: names and results always come from the server.
const OFF = `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مرمي</title>
<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center;background:#fdf5ea;color:#2a1519;font:18px/1.6 system-ui,sans-serif}h1{margin:0;color:#8a1538;font-size:28px}p{margin:0}button{margin-top:10px;font:inherit;font-weight:700;color:#fff;background:#8a1538;border:0;border-radius:14px;padding:12px 32px}</style>
<h1>لا يوجد اتصال بالإنترنت</h1><p>تعود النتائج هنا تلقائيًا عند عودة الاتصال.</p><button onclick="location.reload()">إعادة المحاولة</button><script>if((()=>{try{return localStorage.getItem('lang')}catch{}})()==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr';document.title='Marmi';const[a,b,c]=['h1','p','button'].map(x=>document.querySelector(x));a.textContent='No internet connection';b.textContent='The results come back by themselves when the connection returns.';c.textContent='Try again'}const back=()=>fetch('/manifest.webmanifest',{cache:'no-store'}).then(r=>{if(r.ok)location.reload()}).catch(()=>{});addEventListener('online',back);setInterval(back,5000)</script></html>`;
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  // Only the opening of a public page. The committee's site has a worker of its own.
  if (e.request.mode !== 'navigate' || /^\/admin(\/|$)/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFF, { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});
