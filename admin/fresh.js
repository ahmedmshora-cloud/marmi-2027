// Keeps an open or cached page from staying on an old version: it compares its own version with the published one and offers to move on.
// Entered results, the device's activation and the login are all kept in the browser's storage, so a reload loses none of them.
const SITE = new URL('../', import.meta.url), TRIED = 'marmi-fresh', GAP = 60e3, EVERY = 5 * 60e3, QUIET = 2 * 60e3;
export const VERSION = new URL(import.meta.url).searchParams.get('v') || '';
let bar, last = 0, later = 0, newer = '', used = Date.now();
for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(e, () => { used = Date.now(); }, { passive: true, capture: true });
// A page nobody is working on moves on by itself: no window open, nothing being typed, nothing still unsaved. Once for each version.
const idle = () => Date.now() - used > QUIET && !document.querySelector('dialog[open], .lost') && !document.activeElement?.closest?.('input, textarea, select');
function first() { try { const was = sessionStorage.getItem(TRIED) === newer; sessionStorage.setItem(TRIED, newer); return !was; } catch { return false; } }

async function published() {
  const r = await fetch(new URL(`sw.js?t=${Date.now()}`, SITE), { cache: 'no-store' });
  return r.ok ? (await r.text()).match(/TAG = '(\w+)'/)?.[1] || '' : '';
}
// Versions sort by name, so a slow server that still answers with the old one never takes the page back.
async function look() { last = Date.now(); const tag = await published(); newer = tag > VERSION ? tag : ''; return newer; }
async function move() {
  const page = await (await fetch(location.origin + location.pathname, { cache: 'reload' })).text();
  if (!page.includes(`v=${newer}`)) return false;
  navigator.serviceWorker?.getRegistration(SITE).then(r => r?.update()).catch(() => {});
  location.reload(); return true;
}
function button(text, style, onclick) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = onclick;
  b.style.cssText = `font:inherit;font-weight:700;min-height:44px;padding:4px 18px;border-radius:10px;cursor:pointer;${style}`; return b;
}
function show() {
  if (Date.now() < later) return;
  if (!bar) {
    const text = document.createElement('span'); text.textContent = 'فيه نسخة جديدة من الموقع. نتائجك المسجلة تبقى.'; text.style.flex = '1 1 200px';
    const go = button('تحديث الموقع', 'background:#f0cf7e;color:#5f0c25;border:0', async () => {
      go.disabled = true; text.textContent = 'جاري التحديث...';
      if (await move().catch(() => false)) return;
      go.disabled = false; text.textContent = navigator.onLine ? 'النسخة الجديدة لسه توصل، جرب بعد دقيقة.' : 'ما في إنترنت، جرب لما يرجع.';
    });
    bar = document.createElement('div'); bar.className = 'fresh'; bar.setAttribute('role', 'status'); bar.dir = 'rtl';
    bar.style.cssText = 'position:fixed;inset-inline:12px;margin:auto;max-width:620px;z-index:8;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:12px 16px;border-radius:14px;background:#5f0c25;color:#fff;border:1px solid #b08a45;box-shadow:0 8px 28px #0005;font:400 17px/1.45 Tajawal,sans-serif';
    bar.append(text, go, button('بعدين', 'background:none;color:#fff;border:1px solid #ffffff80', () => { later = Date.now() + 10 * 60e3; bar.remove(); }));
  }
  bar.style.bottom = `${(document.querySelector('.dock')?.offsetHeight || 0) + 12}px`;
  if (!bar.isConnected) document.body.append(bar);
}
export async function check(force) {
  if (!navigator.onLine || !force && (document.hidden || Date.now() - last < GAP)) return;
  try { if (await look() && !(idle() && first() && await move().catch(() => false))) show(); } catch { /* no signal: the next check asks again */ }
}
// The version, with a button that asks for a newer one at once.
export function versionLine() {
  const p = document.createElement('p'), say = document.createElement('span'), code = document.createElement('bdi'); p.className = 'version';
  p.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:center;font-size:15px;color:#6d5c62;margin:18px 0 0'; code.textContent = VERSION; say.append('النسخة ', code);
  const b = button('تحديث الموقع', 'background:none;color:#8a1538;border:1px solid #d9c3ca;font-size:15px', async () => {
    b.disabled = true; let t = 'عندك آخر نسخة ';
    try { if (await look()) { if (await move()) return; t = 'النسخة الجديدة لسه توصل، جرب بعد دقيقة. نسختك '; } } catch { t = 'ما في إنترنت الحين. نسختك '; }
    b.disabled = false; say.replaceChildren(t, code);
  });
  p.append(say, b); return p;
}
// Nothing is typed yet when the page opens on the login, so it moves to the new version by itself, once for each version.
export async function start(untouched) {
  setInterval(check, EVERY);
  addEventListener('visibilitychange', () => check()); addEventListener('focus', () => check()); addEventListener('online', () => check(true));
  try {
    if (!await look()) return;
    if (!untouched() || !first() || !await move()) show();
  } catch { /* no signal */ }
}
