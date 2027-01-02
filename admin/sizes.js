// How many birds each group of a competition has: the draw, and the repeats that were given to it. The same rows as its printed sheet.
import { birdOf } from './outcome.js?v=20270103a';
import { h, button, plural, birdsText } from './ui.js?v=20270103a';
import { sheetPages } from './sheets.js?v=20270103a';
// `groups` are the groups as the sheets show them, where a repeat is `bird@group`. With `sure`, a repeat counts once the result that gave it is approved: what an account that only looks is told.
export function sizesOf(groups, marks, sure = false) {
  const waits = id => { const b = birdOf(id), to = +id.split('@')[1]; return !Object.entries(marks).some(([k, m]) => birdOf(k) === b && m.to === to && !m.q); };
  const list = groups.map((g, i) => { const again = g.filter(k => k.includes('@') && !(sure && waits(k))).length, own = g.filter(k => !k.includes('@')).length; return { n: i + 1, own, again, all: own + again }; });
  return { list, own: list.reduce((n, x) => n + x.own, 0), again: list.reduce((n, x) => n + x.again, 0), all: list.reduce((n, x) => n + x.all, 0) };
}

const groupsSaid = n => plural(n, 'مجموعة واحدة', 'مجموعتان', 'مجموعات', 'مجموعة'), sumOf = (l, k) => l.reduce((n, x) => n + x[k], 0);
// `rows`: n, own, again, all, day, word (the day in words), period, done. The ones that are left, in the order they run.
const inOrder = l => [...l].sort((a, b) => (a.day || '9') < (b.day || '9') ? -1 : (a.day || '9') > (b.day || '9') ? 1 : (a.period || '') < (b.period || '') ? -1 : (a.period || '') > (b.period || '') ? 1 : a.n - b.n);
const TIME = { am: 'الفترة الصباحية', pm: 'الفترة المسائية' };
export function sizesSheet(rows, date, year, name) {
  const left = inOrder(rows.filter(r => !r.done)), own = sumOf(left, 'own'), again = sumOf(left, 'again'), all = own + again;
  const cols = [{ head: 'المجموعة', w: 13, size: 15, get: r => r.n }, { head: 'اليوم', w: 29, size: 12.5, get: r => r.word || '--' }, { head: 'الفترة', w: 23, size: 12, get: r => TIME[r.period] || '--' }, { head: 'الطيور', w: 15, size: 13, get: r => r.own }, { head: 'الإعادات', w: 15, size: 13, get: r => r.again || '--' }, { head: 'العدد الكلي', w: 19, size: 15, get: r => r.all }];
  const g = { title: `أعداد مجموعات ${name} المتبقية`, tab: 'المجموعات المتبقية', badge: { label: 'المجموعات', n: left.length }, rows: left, facts: [[all, 'طير متبقي'], ...again ? [[again, 'منها إعادة']] : []], sum: ['المتبقي', groupsSaid(left.length), '', own, again || '--', all], foot: 'المتبقي يشمل الإعادات.' }, o = { date, name: '', noun: '', cols };
  return { left, own, again, all, groups: [g], o, pages: left.length ? sheetPages('tala', 'names', [g], o) : [], name: `تقرير أعداد المجموعات المتبقية ${name} ${year}` };
}
// The same numbers as a message, for whoever asks.
export const sizesText = (s, date, year, name) => [`*${name}، ${year}*`, `أعداد المجموعات المتبقية بعد الإعادات`, date, '', ...s.left.map(r => `المجموعة ${r.n}: *${r.all}* طير${r.again ? ` (منها ${r.again} إعادة)` : ''}${r.word ? `، ${r.word} ${r.period === 'am' ? 'صباحًا' : r.period === 'pm' ? 'مساءً' : ''}` : ''}`.trim()), '', `المتبقي: *${s.all}* طير في ${groupsSaid(s.left.length).replace('مجموعتان', 'مجموعتين')}`].join('\n');
// The line on the home page that opens them.
export function sizesDoor(rows, open) {
  const left = rows.filter(r => !r.done); if (!left.length) return null;
  return h('button', { type: 'button', class: 'sz-door', 'data-free': '', onclick: open }, h('b', {}, 'أعداد المجموعات'), h('span', {}, `المتبقي ${groupsSaid(left.length)}`), h('strong', {}, sumOf(left, 'all'), h('small', {}, 'طير')));
}
// A press on a group tells its day, its period and what its number is made of.
function told(r, open) {
  const d = h('dialog', { class: 'ask sz-ask' }), line = (t, v) => h('div', {}, h('dt', {}, t), h('dd', {}, v));
  d.append(h('h2', {}, `المجموعة ${r.n}`), h('dl', {}, line('اليوم', r.word || 'بدون موعد'), TIME[r.period] && line('الفترة', TIME[r.period].split(' ')[1]), line('الطيور الأصلية', r.own), line('الإعادات', r.again || 'بدون إعادات'), line('العدد الكلي', h('b', {}, birdsText(r.all)))),
    h('div', { class: 'row' }, open && button('فتح المجموعة', () => { d.close(); open(r.n); }, 'btn'), h('button', { type: 'button', class: 'btn ghost', 'data-free': '', onclick: () => d.close() }, 'إغلاق')));
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
// Only the groups that are left. One that is over leaves the page at once.
export function sizesView(rows, { date, year, name, open, share, exportsRow, preview }) {
  const s = sizesSheet(rows, date, year, name);
  const tile = r => h('button', { type: 'button', 'data-free': '', 'data-n': r.n, class: `sz${r.again ? ' plus' : ''}`, onclick: () => told(r, open) }, h('span', {}, 'مجموعة ', h('b', {}, r.n)), h('strong', {}, r.all), r.again > 0 && h('em', {}, `${r.again} إعادة`));
  return [h('div', { class: 'head' }, h('h1', {}, 'أعداد المجموعات'), s.left.length > 0 && button('إرسال الأعداد واتساب', () => share(sizesText(s, date, year, name)), 'btn wa')),
    h('div', { class: 'sz-list' }, s.left.map(tile)),
    ...s.left.length ? [h('section', { class: 'card' }, h('h2', {}, 'تقرير المجموعات المتبقية'), h('p', { class: 'muted' }, 'يتحدث بعد تسجيل نتائج كل مجموعة وإضافة الإعادات.'), exportsRow('tala', 'names', s.groups, s.o, s.pages, s.name)), ...preview(s.pages)] : [h('section', { class: 'card empty' }, h('p', {}, 'انتهت كل المجموعات.'))]];
}
