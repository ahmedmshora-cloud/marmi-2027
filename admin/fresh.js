// Keeps an open or cached page from staying on an old version: it compares its own version with the published one and offers to move on.
// Entered results, the device's activation and the login are all kept in the browser's storage, so a reload loses none of them.
const SITE = new URL('../', import.meta.url), TRIED = 'marmi-fresh', RETURN = 'marmi-return', GAP = 60e3, EVERY = 5 * 60e3, QUIET = 60e3, TURNS = 3;
export const VERSION = new URL(import.meta.url).searchParams.get('v') || '';
let bar, last = 0, later = 0, newer = '', used = Date.now();
for (const e of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(e, () => { used = Date.now(); }, { passive: true, capture: true });
// A page nobody is working on moves on by itself: no window open, nothing being typed, nothing still unsaved. Coming back to the tab is such a moment too. Up to three times for each version, in case the new one was not everywhere yet.
let back = false;
const idle = () => (back || Date.now() - used > QUIET) && !document.querySelector('dialog[open], .lost') && !document.activeElement?.closest?.('input, textarea, select');
function first() { try { const [tag, n] = (sessionStorage.getItem(TRIED) || '').split('|'), turn = tag === newer ? +n || 1 : 0; if (turn >= TURNS) return false; sessionStorage.setItem(TRIED, `${newer}|${turn + 1}`); return true; } catch { return false; } }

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
  try { sessionStorage.setItem(RETURN, '1'); } catch { /* it opens on the first page */ }
  location.reload(); return true;
}
function button(text, style, onclick) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = onclick;
  b.style.cssText = `font:inherit;font-weight:700;min-height:44px;padding:4px 18px;border-radius:10px;cursor:pointer;${style}`; return b;
}
function show() {
  if (Date.now() < later) return;
  if (!bar) {
    const text = document.createElement('span'); text.textContent = 'فيه نسخة جديدة من الموقع. نتائجك المسجلة تبقى.'; text.style.flex = '0 1 auto';
    const go = button('تحديث الموقع', 'background:#8a1538;color:#fff;border:0', async () => {
      go.disabled = true; text.textContent = 'جاري التحديث...';
      if (await move().catch(() => false)) return;
      go.disabled = false; text.textContent = navigator.onLine ? 'النسخة الجديدة لسه توصل، جرب بعد دقيقة.' : 'ما في إنترنت، جرب لما يرجع.';
    });
    bar = document.createElement('div'); bar.className = 'fresh'; bar.setAttribute('role', 'status'); bar.dir = 'rtl';
    bar.style.cssText = 'position:sticky;top:0;z-index:8;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;padding:12px 16px;background:#f0cf7e;color:#3d0818;border-bottom:3px solid #8a1538;box-shadow:0 4px 18px #0004;font:700 18px/1.45 Tajawal,sans-serif';
    bar.append(text, go, button('بعدين', 'background:none;color:#3d0818;border:1px solid #8a153880', () => { later = Date.now() + 10 * 60e3; bar.remove(); }));
  }
  if (!bar.isConnected) document.body.prepend(bar);
}
export async function check(force) {
  if (!navigator.onLine || !force && (document.hidden || Date.now() - last < GAP)) return;
  try { if (await look() && !(idle() && first() && await move().catch(() => false))) show(); } catch { /* no signal: the next check asks again */ }
}
// Asked for by hand: true when the page is on its way to a newer version. Work the browser refused to store keeps the page where it is.
export const renew = async () => !!await look() && !document.querySelector('.lost') && await move();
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
  const returned = async () => { if (document.hidden) return; back = true; await check(); back = false; }; addEventListener('visibilitychange', returned); addEventListener('focus', () => check()); addEventListener('online', () => check(true));
  try {
    if (!await look()) return;
    if (!untouched() || !first() || !await move()) show();
  } catch { /* no signal */ }
}
