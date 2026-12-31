// The look of a viewing account: every tool is there, and those that change something are dim and closed. The page is only the sign: app.js refuses to save for such an account, and its device holds no key that writes.
// A new button is closed until its words are named here, or it carries data-free.
import { h, toast } from './ui.js?v=20261231c';
export const HINT = 'للعرض فقط، التعديل من حساب admin';

// What only opens, looks for, prints or downloads.
const OPENS = /^(PDF|Word|إكسل|واتساب|إرسال لواتساب|طباعة|معاينة$|عرض |فتح |كل |كشف التحركات|اللوحة الرئيسية|رجوع$|السابقة|التالية|التالي:|التقرير اليومي|ملفات قناة|مسح الباركود|الباركود|تحديث |تنزيل (?!نسخة)|مشاركة|استمارة |طيور تحتاج|رصد النتائج|مراجعة النتائج|متابعة|ابدأ: |استكمال النتائج|بحث|إضافة$|إلغاء|إغلاق|تمام$)/;
const FIELDS = /^تاريخ المنافسة|^الفترة|^إظهار|متأهلين|يتأهل/; // the date of a group, how many go through, and the phones that are not here
const shut = e => {
  if (e.closest('[data-free]')) return false;
  if (e.matches('button')) return e.matches('.marks button') || e.matches('.btn') && !OPENS.test(e.textContent.trim());
  if (e.matches('[type=search]')) return false;
  return !!e.closest('.marks, .deal, dialog') || e.matches('[type=file], textarea') || FIELDS.test(e.closest('label')?.textContent.trim() || '');
};
function mark() {
  for (const e of document.querySelectorAll('main button, main input, main select, main textarea, dialog button, dialog input, dialog select, dialog textarea')) {
    const on = shut(e); if (on === e.classList.contains('lk')) continue;
    e.classList.toggle('lk', on); if (e.matches('button')) on ? e.setAttribute('aria-disabled', 'true') : e.removeAttribute('aria-disabled'); else if (on) e.disabled = true;
    if (on) e.title = HINT;
  }
}
// The card of a participant on a phone is one button that opens its form: it stays readable and closed.
const held = t => t.closest?.('.lk, main .record') || (t.closest?.('label')?.querySelector('.lk') ?? null);
export function guard() {
  document.documentElement.classList.add('viewer');
  document.head.append(h('style', {}, `
    .viewer .lk{opacity:.5;cursor:not-allowed;filter:saturate(.45);box-shadow:none;transform:none}
    .viewer button.btn.lk::before{content:"";display:inline-block;width:.95em;height:.95em;margin-inline-end:.4em;vertical-align:-.12em;background:currentColor;-webkit-mask:var(--lk) center/contain no-repeat;mask:var(--lk) center/contain no-repeat}
    .viewer .marks .lk{opacity:.62}.viewer .marks .lk[aria-pressed=true]{opacity:1;filter:none}.viewer .marks input.lk{opacity:.85}
    .viewer main .record{cursor:default}.viewer main .record>i{opacity:.5}
    .viewer{--lk:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 10V7a5 5 0 0 1 10 0v3h1.500A1.500 1.500 0 0 1 20 11.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19.500v-8A1.500 1.500 0 0 1 5.500 10zm2.200 0h5.600V7a2.800 2.800 0 0 0-5.600 0z'/%3E%3C/svg%3E")}`));
  const stop = e => { const t = held(e.target); if (!t || t.closest('[data-free]')) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click') toast(HINT); };
  for (const type of ['click', 'change', 'input', 'beforeinput', 'drop']) document.addEventListener(type, stop, true);
  // A form that was opened some other way is never sent. The small questions of the site close as usual.
  document.addEventListener('submit', e => { if (!e.target.closest('dialog.ask') || e.submitter?.classList.contains('lk')) { e.preventDefault(); e.stopImmediatePropagation(); toast(HINT); } }, true);
  new MutationObserver(mark).observe(document.body, { childList: true, subtree: true }); mark();
}
