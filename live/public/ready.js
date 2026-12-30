// One address for everybody: names kept on a phone belong to the address they were kept under.
if (location.hostname === 'www.marmi.live') location.replace('https://marmi.live' + location.pathname + location.search);
// Arabic for everybody, until the visitor asks for English with the button at the top or opens a link that ends with ?lang=en. The choice stays on this device.
(() => {
  const u = new URL(location.href), asked = u.searchParams.get('lang'); let to = asked === 'en' || asked === 'ar' ? asked : '';
  try { if (to) localStorage.setItem('lang', to); else to = localStorage.getItem('lang'); } catch { /* a private window */ }
  if (asked !== null) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u); }
  if (to !== 'en') return; globalThis.marmiNames = fetch('/api/names').then(r => r.ok ? r.json() : {}).catch(() => ({})); const e = document.documentElement; e.lang = 'en'; e.dir = 'ltr'; document.title = 'Marmi Live Results'; const t = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (t) t.content = 'Marmi';
})();
// While a new version is being published, a visitor can be handed files of both versions for a few seconds, and then nothing would show. The page says so and opens itself again until it is whole.
(() => {
  const KEY = 'again', empty = () => !document.getElementById('app')?.childElementCount; let waiting = false;
  addEventListener('error', () => {
    if (waiting || !empty()) return; const n = +(sessionStorage.getItem(KEY) || 0); if (n > 14) return; waiting = true;
    const show = () => { const p = document.createElement('p'); p.textContent = document.documentElement.lang === 'en' ? 'One moment, the site is being updated' : 'لحظات، جارٍ تحديث الموقع'; p.style.cssText = 'text-align:center;padding:38vh 20px 0;font-size:22px;font-weight:700;color:#8a1538'; document.body.append(p); };
    document.body ? show() : addEventListener('DOMContentLoaded', show); sessionStorage.setItem(KEY, n + 1); setTimeout(() => location.reload(), 2000 + n * 500);
  }, true);
  addEventListener('load', () => setTimeout(() => { if (!empty()) sessionStorage.removeItem(KEY); }, 1000));
})();
// Opened from its icon on a phone: the mark of the festival for a moment, over the page that is already loading. Once for each opening.
(() => {
  if (!(navigator.standalone || matchMedia('(display-mode: standalone)').matches) || sessionStorage.getItem('opened') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('readystatechange', () => {
    if (!document.body || document.querySelector('.splash') || !document.querySelector('link[href="/board.css"]')) return; sessionStorage.setItem('opened', '1');
    const s = document.createElement('div'); s.className = 'splash'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><img src="/shield.png" alt="">'; document.body.append(s); setTimeout(() => s.remove(), 1500);
  });
})();
