// The site as an icon on the visitor's phone: an offer that shows once, a button at the foot of every page, and the steps for the phone in hand.
import { h } from './ui.js';
const UA = navigator.userAgent, IOS = /iPhone|iPod/.test(UA), DROID = /Android/.test(UA), KEY = 'phone-offer', LONG = 3 * 36e5;
const INSIDE = /Instagram|FBAN|FBAV|Snapchat|musical_ly|TikTok|Twitter|; wv\)/.test(UA);
const DRAW = {
  share: '<path d="M12 15V3.5M8 7l4-4 4 4M7.5 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1.5"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>', more: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.4"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>', tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', open: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
};
const pic = k => { const e = h('i', { class: 'pic', 'aria-hidden': 'true' }); e.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${DRAW[k]}</svg>`; return e; };
function steps() {
  if (INSIDE) return [['open', `افتح الموقع marmi.live في ${IOS ? 'سفاري' : 'كروم'}، فهذه الصفحة مفتوحة داخل تطبيق آخر`], ['plus', 'اضغط «أضف مرمي إلى شاشة جوالك» أسفل الصفحة']];
  if (DROID) return [['more', 'اضغط قائمة المتصفح'], ['plus', 'اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»'], ['tick', 'أكّد، فتظهر أيقونة مرمي على شاشتك']];
  const safari = !/CriOS|FxiOS|EdgiOS/.test(UA), at = safari ? +(UA.match(/Version\/(\d+)/)?.[1] || 0) : 0;
  return [safari && at >= 26 ? ['dots', 'اضغط زر القائمة بجانب عنوان الموقع، ثم «مشاركة»'] : ['share', safari ? 'اضغط زر المشاركة أسفل الشاشة' : 'اضغط زر المشاركة بجانب عنوان الموقع'],
    ['plus', 'مرّر لأسفل واختر «إضافة إلى الشاشة الرئيسية»'], ['tick', at >= 26 ? 'اترك «فتح كتطبيق ويب» مفعّلًا، ثم اضغط «إضافة»' : 'اضغط «إضافة»، فتظهر أيقونة مرمي على شاشتك']];
}

export function phone() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
    // An app that slept for hours opens on the newest version of the site.
    let since = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) since = Date.now(); else if (since && Date.now() - since > LONG && navigator.onLine) location.reload(); }); return;
  }
  if (!IOS && !DROID) return;
  const root = document.documentElement, seen = () => { try { return localStorage.getItem(KEY); } catch { return '1'; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch { /* a private window */ } };
  let ask = null;
  const leave = () => { offer.hidden = true; mark(); };
  const box = h('dialog', { class: 'to-phone-box', 'aria-label': 'إضافة مرمي إلى شاشة الجوال', onclick: e => { if (e.target === box) box.close(); } });
  async function begin() {
    leave(); if (ask) { const a = ask; ask = null; a.prompt(); return; }
    box.replaceChildren(h('div', { class: 'in' }, h('header', {}, h('img', { src: '/icons/icon-192.png', alt: '' }), h('div', {}, h('h2', {}, 'مرمي على شاشة جوالك'), h('p', {}, 'يفتح بشاشة كاملة، بلمسة واحدة.'))),
      h('ol', {}, steps().map(([k, t]) => h('li', {}, pic(k), h('span', {}, t)))), h('button', { class: 'ok', onclick: () => box.close() }, 'حسنًا'))); box.showModal();
  }
  const offer = h('aside', { class: 'to-phone-offer', hidden: true, 'aria-label': 'إضافة مرمي إلى شاشة الجوال' }, h('img', { src: '/icons/icon-192.png', alt: '' }), h('p', {}, h('b', {}, 'مرمي على شاشة جوالك'), h('span', {}, 'النتائج بلمسة واحدة')), h('button', { class: 'add', onclick: begin }, 'إضافة'), h('button', { class: 'no', 'aria-label': 'إغلاق', onclick: leave }, '×'));
  document.body.append(offer, box); root.classList.add('can-add');
  addEventListener('to-phone', begin);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { ask = null; leave(); root.classList.remove('can-add'); });
  if (!seen()) setTimeout(() => { if (!seen() && !box.open && !document.querySelector('.shut:not([hidden])')) offer.hidden = false; }, 12000);
}
