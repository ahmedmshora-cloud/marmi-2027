// The site as an icon on the visitor's phone: an offer that shows once, a button at the foot of every page, and the steps for the phone in hand.
import { asIs, h } from './ui.js';
import { alone } from './app.js';
const UA = navigator.userAgent, IOS = /iPhone|iPod/.test(UA), DROID = /Android/.test(UA), KEY = 'phone-offer', LONG = 3 * 36e5;
// Opened inside another application, which cannot add anything to the phone. On an iPhone such a page does not call itself Safari.
const INSIDE = /Instagram|FBAN|FBAV|Snapchat|musical_ly|TikTok|Twitter|GSA\/|; wv\)/.test(UA) || IOS && !/Safari\//.test(UA);
const DRAW = {
  share: '<path d="M12 15V3.500M8 7l4-4 4 4M7.500 10.500H6A1.500 1.500 0 0 0 4.500 12v7A1.500 1.500 0 0 0 6 20.500h12a1.500 1.500 0 0 0 1.500-1.500v-7a1.500 1.500 0 0 0-1.500-1.500h-1.500"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>', more: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.4"/>', page: '<rect x="4.500" y="4" width="15" height="10" rx="2.500"/><path d="M4.500 17.500h15M4.500 21h9"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>', back: '<path d="m14.500 5-7 7 7 7"/>', on: '<path d="m9.500 5 7 7-7 7"/>', again: '<path d="M18.500 9A7.500 7.500 0 1 0 19.500 13M19 4.500V9h-4.500"/>', book: '<path d="M12 6.500C10 5 7 4.800 4 5.300v13c3-.5 6-.3 8 1.200 2-1.500 5-1.700 8-1.200v-13c-3-.5-6-.3-8 1.200zv13"/>', tabs: '<rect x="4" y="8" width="12" height="12" rx="2.500"/><path d="M8 8V6.500A2.500 2.500 0 0 1 10.500 4h7A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H16"/>',
};
const pic = (k, hit) => { const e = h('i', { class: 'pic' + (hit ? ' hit' : ''), 'aria-hidden': 'true' }); e.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${DRAW[k]}</svg>`; return e; };
// Every word here is written in both languages, whatever the phone speaks, and the names of the buttons are as each phone writes them.
const en = t => h('span', { class: 'en', lang: 'en', dir: 'ltr' }, t), two = (ar, e) => [h('span', {}, asIs(ar)), en(e)];
// Pictures of the phone's own bars, with the button to press lit in them. In Arabic the address turns round, and the dots stay at the right.
const site = (...x) => h('span', { class: 'site' }, ...(/^ar/.test(navigator.language) ? x.reverse() : x)), url = () => h('b', {}, 'marmi.live');
const bar = (...x) => h('div', { class: 'bar', 'aria-hidden': 'true' }, ...x), row = (k, ar, e) => h('div', { class: 'row hit' }, h('div', {}, two(ar, e)), pic(k)), key = (ar, e) => h('div', { class: 'key hit' }, two(ar, e));
const safari = IOS && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(UA), at = safari ? +(UA.match(/Version\/(\d+)/)?.[1] || 0) : 0;
function steps() {
  const press = ['اضغط هذا الزر', 'Tap this button'], pick = ['ثم اختر', 'Then choose'];
  if (DROID) return [[press, bar(site(url()), pic('more', true))], [pick, row('plus', 'إضافة إلى الشاشة الرئيسية', 'Add to Home screen')], [['ثم اضغط', 'Then tap'], key('تثبيت', 'Install')]];
  const share = [pick, row('share', 'مشاركة', 'Share')];
  const first = !safari ? [[press, bar(site(url(), pic('share', true)))]]
    : at >= 27 ? [[press, bar(pic('back'), site(pic('page', true), url(), pic('again')), pic('dots'))], share]
    : at === 26 ? [[press, bar(pic('back'), site(pic('page'), url(), pic('again')), pic('dots', true))], share]
    : [[press, bar(pic('back'), pic('on'), pic('share', true), pic('book'), pic('tabs'))]];
  return [...first, [['مرّر لأسفل واختر', 'Then scroll to'], row('plus', 'إضافة إلى الشاشة الرئيسية', 'Add to Home Screen')], [['ثم اضغط', 'Then tap'], key('إضافة', 'Add')]];
}
const note = (ar, e) => [h('p', { class: 'hint' }, ...ar), h('p', { class: 'hint en', lang: 'en', dir: 'ltr' }, ...e)];
const hint = () => { if (at < 26) return []; const other = at >= 27 ? 'dots' : 'page'; return note(['لم تجد «مشاركة»؟ اضغط ', pic(other), ' أو ', pic('share')], ['No Share there? Tap ', pic(other), ' or ', pic('share')]); };

export function phone() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (alone) {
    // An app that slept for hours opens on the newest version of the site.
    let since = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) since = Date.now(); else if (since && Date.now() - since > LONG && navigator.onLine) location.reload(); }); return;
  }
  if (!IOS && !DROID) return;
  const root = document.documentElement, seen = () => { try { return localStorage.getItem(KEY); } catch { return '1'; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch { /* a private window */ } };
  let ask = null, came = () => {};
  const leave = () => { offer.hidden = true; mark(); }, done = () => { ask = null; leave(); if (box.open) box.close(); root.classList.remove('can-add'); };
  const box = h('dialog', { class: 'to-phone-box', 'aria-label': 'إضافة مرمي إلى شاشة الجوال', onclick: e => { if (e.target === box) box.close(); }, onclose: () => { came = () => {}; } });
  const READY = ['يفتح بشاشة كاملة، بلمسة واحدة.', 'Add Marmi to your Home Screen.'];
  const show = (say, ...x) => { box.replaceChildren(h('div', { class: 'in' }, h('header', {}, h('img', { src: '/icons/icon-192.png', alt: '' }), h('div', {}, h('h2', {}, 'مرمي على شاشة جوالك'), h('p', {}, two(...say)))), ...x, h('button', { class: 'shut-box', onclick: () => box.close() }, two('إغلاق', 'Close')))); if (!box.open) box.showModal(); box.scrollTop = 0; };
  const list = () => h('ol', {}, steps().map(([t, p]) => h('li', {}, two(...t), p)));
  // The phone's own window for adding, which opens only at a touch. It returns false when the phone did not allow it.
  const install = async () => { try { await ask.prompt(); ask = null; if (box.open) box.close(); return true; } catch { return false; } };
  const button = () => h('button', { class: 'ok', onclick: install }, two('أضف مرمي الآن', 'Add Marmi now'));
  async function begin(e) {
    leave(); if (ask && e && await install()) return;
    if (INSIDE) {
      const to = IOS ? 'x-safari-https://marmi.live/?add' : 'intent://marmi.live/?add#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fmarmi.live%2F;end', name = IOS ? 'سفاري' : 'كروم', e = IOS ? 'Safari' : 'Chrome';
      return show([`الإضافة تتم من ${name}، وهذه الصفحة داخل تطبيق آخر.`, `This page is inside another app. Add Marmi from ${e}.`], h('a', { class: 'ok', href: to }, two(`افتح في ${name}`, `Open in ${e}`)),
        ...note(['لم يفتح؟ اضغط ', pic('dots'), ` واختر الفتح في المتصفح، أو اكتب marmi.live في ${name}.`], ['Did not open? Tap ', pic('dots'), ` and open it in the browser, or type marmi.live in ${e}.`]));
    }
    if (IOS) return show(READY, list(), ...hint());
    if (ask) return show(READY, button());
    // The phone is still making its window ready. If it does not come, the steps are shown, and the button takes their place as soon as it does.
    show(['لحظة، جارٍ التجهيز.', 'One moment, getting ready.']); const late = setTimeout(() => { if (box.open) show(READY, list()); }, 2500);
    came = async () => { came = () => {}; clearTimeout(late); if (!await install() && box.open) show(READY, button()); };
  }
  const offer = h('aside', { class: 'to-phone-offer', hidden: true, 'aria-label': 'إضافة مرمي إلى شاشة الجوال' }, h('img', { src: '/icons/icon-192.png', alt: '' }), h('p', {}, h('b', {}, 'مرمي على شاشة جوالك'), h('span', {}, 'النتائج بلمسة واحدة')), h('button', { class: 'add', onclick: begin }, 'إضافة'), h('button', { class: 'no', 'aria-label': 'إغلاق', onclick: leave }, '×'));
  document.body.append(offer, box); root.classList.add('can-add');
  addEventListener('to-phone', begin);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; came(); });
  addEventListener('appinstalled', done);
  // Already on this phone: Android tells, and there is nothing to offer. An iPhone does not tell a page of Safari.
  navigator.getInstalledRelatedApps?.().then(x => { if (x.length) done(); }).catch(() => {});
  // Sent here from inside another application, to go on with the adding.
  if (/[?&]add\b/.test(location.search)) { history.replaceState(null, '', location.pathname); if (!document.querySelector('.shut:not([hidden])')) begin(); }
  if (!seen()) setTimeout(() => { if (!seen() && !box.open && !document.querySelector('.shut:not([hidden])')) offer.hidden = false; }, 12000);
}
