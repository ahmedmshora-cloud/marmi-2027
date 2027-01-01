// The look of a viewing account: every tool is there, and those that change something are dim and closed. The page is only the sign: app.js refuses to save for such an account, and its device holds no key that writes.
// A new button is closed until its words are named here, or it carries data-free.
import { h, toast, button } from './ui.js?v=20270101m';
export const HINT = 'للعرض فقط، التعديل من حساب admin';

// What only opens, looks for, prints or downloads.
const OPENS = /^(PDF|Word|إكسل|واتساب|إرسال لواتساب|طباعة|معاينة$|عرض |فتح |كل |كشف التحركات|اللوحة الرئيسية|رجوع$|رجوع للإعادات|السابقة|التالية|التالي:|التقرير اليومي|ملفات قناة|مسح الباركود|الباركود|تحديث |تنزيل (?!نسخة)|مشاركة|استمارة |قرض الطير \(|رصد النتائج|مراجعة النتائج|متابعة|ابدأ: |استكمال النتائج|بحث|إضافة$|إلغاء|إغلاق|تمام$)/;
const FIELDS = /^تاريخ المنافسة|^الفترة|^إظهار|متأهلين|يتأهل/; // the date of a group, how many go through, and the phones that are not here
export const shut = e => {
  if (e.closest('[data-free]')) return false;
  if (e.matches('button')) return e.matches('.marks button') || e.matches('.btn') && !OPENS.test(e.textContent.trim());
  if (e.matches('[type=search]')) return false;
  return !!e.closest('.marks, .deal, dialog') || e.matches('[type=file], textarea') || FIELDS.test(e.closest('label')?.textContent.trim() || '');
};
// The ways a sheet leaves the site, for an account that was not given printing.
export const prints = e => e.matches('button') && /^(طباعة|PDF|Word|إكسل|واتساب|إرسال لواتساب|كل المسابقات في ملف إكسل|تجهيز كل الملفات)/.test(e.textContent.trim());
let closed = shut, hint = HINT;
function mark() {
  for (const e of document.querySelectorAll('main button, main input, main select, main textarea, dialog button, dialog input, dialog select, dialog textarea')) {
    const on = closed(e); if (on === e.classList.contains('lk')) continue;
    e.classList.toggle('lk', on); if (e.matches('button')) on ? e.setAttribute('aria-disabled', 'true') : e.removeAttribute('aria-disabled'); else if (on) e.disabled = true;
    if (on) e.title = hint;
  }
}
// The card of a participant on a phone is one button that opens its form: it stays readable and closed.
const held = t => t.closest?.(document.documentElement.classList.contains('works') ? '.lk' : '.lk, main .record') || (t.closest?.('label')?.querySelector('.lk') ?? null);
// The prizes of every competition, and who has won them so far. The names come from the recorded results; a team stands under its own name.
const RANK = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'], cash = v => typeof v === 'number' ? `${v.toLocaleString('en')} ريال` : String(v ?? '');
export function prizesView(items, site) {
  const closed = t => button(t, () => toast(HINT), 'btn ghost small');
  return [h('div', { class: 'head' }, h('h1', {}, 'مالية الجوائز')), h('p', { class: 'note' }, 'المبالغ حسب جدول الجوائز المعتمد. البيانات البنكية والمرفقات وكتب الصرف عند admin فقط.'),
    !items.length && h('section', { class: 'card empty' }, h('p', {}, 'جدول الجوائز غير متاح.')),
    ...items.map(it => { const found = it.comp ? site(it.comp) : null, won = found?.lines || [], amount = x => x.kind === 'through' ? it.each : x.rank ? it.prizes[x.rank - 1] ?? it.rest : it.rest;
      return h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, it.name), h('div', { class: 'row' }, closed('إصدار كتاب الصرف'), closed('البيانات البنكية'))),
        h('ul', { class: 'log' }, it.prizes.map((v, i) => h('li', {}, h('span', {}, h('b', {}, `المركز ${RANK[i] || i + 1}`), won.filter(x => x.kind !== 'through' && x.rank === i + 1).map(x => `: ${x.team || x.name}`)), h('bdi', {}, cash(v)))),
          it.rest ? h('li', {}, h('b', {}, 'باقي الفائزين بالنهائي، لكل واحد'), h('bdi', {}, cash(it.rest))) : null, it.each ? h('li', {}, h('b', {}, 'كل متأهل'), h('bdi', {}, cash(it.each))) : null,
          won.filter(x => x.kind === 'through' || !it.prizes[x.rank - 1]).map(x => h('li', {}, h('span', {}, x.kind === 'through' ? `متأهل، المجموعة ${x.group}: ` : 'فائز: ', x.team || x.name), h('bdi', {}, cash(amount(x)))))),
        h('p', { class: 'muted' }, !won.length ? 'الفائزون يظهرون هنا بعد تسجيل النتائج.' : found.done ? 'النتيجة معتمدة.' : 'النتيجة لم تُعتمد بعد.')); })].filter(Boolean);
}
export function guard(rule = shut, say = HINT) {
  closed = rule; hint = say; const looks = say === HINT; document.documentElement.classList.add('viewer'); document.documentElement.classList.toggle('works', !looks);
  document.head.append(h('style', {}, `
    .viewer .lk{opacity:.5;cursor:not-allowed;filter:saturate(.45);box-shadow:none;transform:none}
    .viewer button.btn.lk::before{content:"";display:inline-block;width:.95em;height:.95em;margin-inline-end:.4em;vertical-align:-.12em;background:currentColor;-webkit-mask:var(--lk) center/contain no-repeat;mask:var(--lk) center/contain no-repeat}
    .viewer .marks .lk{opacity:.62}.viewer .marks .lk[aria-pressed=true]{opacity:1;filter:none}.viewer .marks input.lk{opacity:.85}
    .viewer .top .up{display:block}.viewer .top .btn{flex:none}
    .viewer main .record{cursor:default}.viewer main .record>i{opacity:.5}
    .viewer{--lk:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 10V7a5 5 0 0 1 10 0v3h1.500A1.500 1.500 0 0 1 20 11.500v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19.500v-8A1.500 1.500 0 0 1 5.500 10zm2.200 0h5.600V7a2.800 2.800 0 0 0-5.600 0z'/%3E%3C/svg%3E")}`));
  const stop = e => { const t = held(e.target); if (!t || t.closest('[data-free]')) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click') toast(hint); };
  for (const type of ['click', 'change', 'input', 'beforeinput', 'drop']) document.addEventListener(type, stop, true);
  // A form that was opened some other way is never sent. The small questions of the site close as usual.
  document.addEventListener('submit', e => { if (looks && !e.target.closest('dialog.ask') || e.submitter?.classList.contains('lk')) { e.preventDefault(); e.stopImmediatePropagation(); toast(hint); } }, true);
  new MutationObserver(mark).observe(document.body, { childList: true, subtree: true }); mark();
}
