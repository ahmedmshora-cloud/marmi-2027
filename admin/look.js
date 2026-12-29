// The birds of هدد التحدي that still need an inspection. The status is kept in the notes column, as the registration file has it, so a change is logged, synced and taken back like any other correction.
import { h, fold, ask, button } from './ui.js?v=20261229e';
import { sheetPages } from './sheets.js?v=20261229e';

const NEEDS = /[يت]حتاج\s+(?:[إا]لى\s+|ل)?معاينة/, DONE = /تمت المعاينة(?:\s+\d{1,2}-\d{1,2}-\d{4})?/, NEED = 'يحتاج معاينة';
export const EARLY = 'تسجيل مبكر';
export const needsLook = note => NEEDS.test(note || ''), wasLooked = note => !needsLook(note) && DONE.test(note || '');
// `day` as 28-12-2026. Without it the words are only taken away.
export function setLook(note, need, day = '') {
  const s = String(note || '');
  if (need) return needsLook(s) ? s : DONE.test(s) ? s.replace(DONE, NEED) : [NEED, s].filter(Boolean).join('؛ ');
  return day ? s.replace(NEEDS, `تمت المعاينة ${day}`) : s.replace(NEEDS, '').replace(/^[\s؛.،]+/, '').trim();
}

export function lookSheet(rows, date, year) {
  const cols = [{ head: 'م', w: 6, pad: 2, size: 11.5, get: (r, i) => i + 1, bold: false }, { head: 'رقم الطلب', headSize: 10.5, w: 10, size: 12, get: r => r.no }, { head: 'الاسم', w: 40, size: 12, align: 'r', pad: 6, whole: true, get: r => r.n }, { head: 'الجنسية', w: 12, size: 11.5, get: r => r.nat || '--' }, { head: 'الجوال', w: 19, size: 11.5, ltr: true, get: r => r.p || '--' }, { head: 'الشريحة', w: 22, size: 11.5, ltr: true, get: r => r.c || '--' }];
  const nats = [...rows.reduce((m, r) => r.nat ? m.set(r.nat, (m.get(r.nat) || 0) + 1) : m, new Map())].sort((a, b) => b[1] - a[1]).map(([t, n]) => [n, t]);
  const o = { date, name: '', noun: '', cols }, groups = [{ title: 'طيور هدد التحدي التي تحتاج معاينة', tab: 'تحتاج معاينة', rows, facts: nats, foot: `العدد: ${rows.length}` }];
  return { groups, o, pages: rows.length ? sheetPages('tala', 'names', groups, o) : [], name: `تقرير الطيور التي تحتاج معاينة هدد التحدي ${year}` };
}

// `rows` and `done` come ready to show. `act`: finish, reopen, edit; `link` is given while this device is not joined to the others.
export function lookView(rows, done, act, { date, year, exportsRow, preview }) {
  const { groups, o, pages, name } = lookSheet(rows, date, year), list = h('div', { class: 'looks' });
  const card = r => h('article', { class: 'card look' }, h('div', { class: 'who' }, h('h2', {}, r.n), h('bdi', { dir: 'ltr', class: r.c ? 'chip' : 'chip none' }, r.c || 'بدون شريحة'), h('p', {}, [`طلب ${r.no}`, r.nat].filter(Boolean).join(' · '), r.p && [' · ', h('a', { href: `tel:${r.p}`, dir: 'ltr' }, r.p)]), r.place && h('p', { class: 'muted' }, r.place), r.more && h('p', { class: 'muted' }, r.more)),
    h('div', { class: 'row' }, button('تمت المعاينة', () => act.finish(r), 'btn'), button('تعديل', () => act.edit(r), 'btn ghost')));
  const look = q => { const t = fold(q).trim(), hits = rows.filter(r => !t || fold(`${r.n} ${r.c} ${r.no} ${r.p}`).includes(t)); list.replaceChildren(...hits.map(card)); if (!hits.length) list.append(h('p', { class: 'muted center' }, 'لا توجد نتائج')); };
  if (rows.length) look('');
  return [h('div', { class: 'head' }, h('h1', {}, 'طيور تحتاج معاينة'), act.add && button('تسجيل طير جديد', act.add, 'btn ghost')),
    h('section', { class: 'card' }, h('p', { class: 'note', role: 'status' }, rows.length ? `هدد التحدي: باقي ${rows.length} تحتاج معاينة` : 'ما في طيور تحتاج معاينة. كلها تمت معاينتها.'), rows.length > 0 && exportsRow('tala', 'names', groups, o, pages, name),
      act.link && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. تغيير حالة المعاينة يبقى على هذا المتصفح فقط وما يظهر عند باقي الحسابات.'), button('فتح المزامنة', act.link, 'btn ghost small')),
      rows.length > 4 && h('label', {}, 'بحث', h('input', { type: 'search', placeholder: 'الاسم أو الشريحة أو رقم الطلب', oninput: e => look(e.target.value) }))),
    rows.length > 0 && list,
    done.length > 0 && h('details', { class: 'card' }, h('summary', {}, `تمت معاينتها (${done.length})`), h('ul', { class: 'log' }, done.map(r => h('li', {}, h('span', {}, h('b', {}, r.n), h('small', { class: 'lines' }, [`طلب ${r.no}`, r.c, r.when].filter(Boolean).join(' · '))), button('رجوع إلى تحتاج معاينة', () => act.reopen(r), 'btn ghost small'))))),
    ...pages.length ? [h('h2', {}, 'التقرير'), ...preview(pages)] : []];
}
export const askDone = r => ask({ title: 'تمت المعاينة', body: [r.n, r.c ? `الشريحة ${r.c}` : 'هذا الطير بدون شريحة. اكتبها من «تعديل» بعد قراءتها.', 'ينشال من القائمة والتقرير، وتقدر ترجعه من «تمت معاينتها».'], yes: 'تمت المعاينة' });
