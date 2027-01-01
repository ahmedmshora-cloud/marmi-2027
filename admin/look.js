// The birds of هدد التحدي that still need an inspection. The status is kept in the notes column, as the registration file has it, so a change is logged, synced and taken back like any other correction.
import { h, fold, ask, button, toast } from './ui.js?v=20261231e';
import { sheetPages } from './sheets.js?v=20261231e';

const NEEDS = /[يت]حتاج\s+(?:[إا]لى\s+|ل)?معاينة/, DONE = /تمت المعاينة(?:\s+\d{1,2}-\d{1,2}-\d{4})?/, NEED = 'يحتاج معاينة';
export const EARLY = 'تسجيل مبكر';
export const needsLook = note => NEEDS.test(note || ''), wasLooked = note => !needsLook(note) && DONE.test(note || '');
// A bird that was turned down: why, and the chip that was read. It stays among those that need an inspection, and the words go when it passes.
const TURNED = /[؛\s]*المعاينة مرفوضة: ([^؛]*?)(?: \(المقروءة (\S+)\))?\s*(?=؛|$)/;
export const turned = note => { const m = String(note || '').match(TURNED); return m ? { why: m[1], read: m[2] || '' } : null; };
export const setTurned = (note, why, read = '') => { const s = String(note || '').replace(TURNED, '').trim(); return why ? [s, `المعاينة مرفوضة: ${why.replace(/؛/g, '،').replace(/\s+/g, ' ').trim()}${read ? ` (المقروءة ${read})` : ''}`].filter(Boolean).join('؛ ') : s; };
// `day` as 28-12-2026. Without it the words are only taken away.
export function setLook(note, need, day = '') {
  const s = need ? String(note || '') : setTurned(note, '');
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
    r.no1 && h('p', { class: 'note bad' }, `مرفوضة: ${r.no1.why}`, r.no1.read && [' · المقروءة ', h('bdi', { dir: 'ltr' }, r.no1.read)]),
    h('div', { class: 'row' }, act.match ? button(r.no1 ? 'إعادة المعاينة' : 'معاينة الطير', () => matchBird(r, act), 'btn') : [button('تمت المعاينة', () => act.finish(r), 'btn'), button('تعديل', () => act.edit(r), 'btn ghost')]));
  const look = q => { const t = fold(q).trim(), hits = rows.filter(r => !t || fold(`${r.n} ${r.c} ${r.no} ${r.p}`).includes(t)); list.replaceChildren(...hits.map(card)); if (!hits.length) list.append(h('p', { class: 'muted center' }, 'لا توجد نتائج')); };
  if (rows.length) look('');
  return [h('div', { class: 'head' }, h('h1', {}, 'معاينة الطيور'), act.add && button('تسجيل طير جديد', act.add, 'btn ghost')),
    act.pick, act.pick ? !rows.length && h('section', { class: 'card empty' }, h('p', { role: 'status' }, 'ما في طيور محتاجة معاينة في هذه المجموعة ✓')) : h('section', { class: 'card' }, h('p', { class: 'note', role: 'status' }, rows.length ? `هدد التحدي: باقي ${rows.length} تحتاج معاينة` : 'ما في طيور تحتاج معاينة. كلها تمت معاينتها.'), rows.length > 0 && !act.plain && exportsRow('tala', 'names', groups, o, pages, name),
      act.link && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. تغيير حالة المعاينة يبقى على هذا المتصفح فقط وما يظهر عند باقي الحسابات.'), button('فتح المزامنة', act.link, 'btn ghost small')),
      rows.length > 4 && h('label', {}, 'بحث', h('input', { type: 'search', placeholder: 'الاسم أو الشريحة أو رقم الطلب', oninput: e => look(e.target.value) }))),
    rows.length > 0 && list,
    done.length > 0 && h('details', { class: 'card' }, h('summary', {}, `تمت معاينتها (${done.length})`), h('ul', { class: 'log' }, done.map(r => h('li', {}, h('span', {}, h('b', {}, r.n), h('small', { class: 'lines' }, [`طلب ${r.no}`, r.c, r.when].filter(Boolean).join(' · '))), button('رجوع إلى تحتاج معاينة', () => act.reopen(r), 'btn ghost small'))))),
    ...pages.length && !act.plain ? [h('h2', {}, 'التقرير'), ...preview(pages)] : []];
}
export const askDone = r => ask({ title: 'تمت المعاينة', body: [r.n, r.c ? `الشريحة ${r.c}` : 'هذا الطير بدون شريحة. اكتبها من «تعديل» بعد قراءتها.', 'ينشال من القائمة والتقرير، وتقدر ترجعه من «تمت معاينتها».'], yes: 'تمت المعاينة' });
// The chip is read from the bird and compared with the registered one. The one who inspects passes the bird or turns it down with a reason; a bird with another chip than its own cannot pass.
// `act`: read() → the scanner's text, clean(text) → a whole chip or '', same(r, chip), done(r, chip), refuse(r, why, chip), put(r, chip) → false when it was not kept.
const WHY = ['الشريحة غير مطابقة', 'الشريحة ما تنقرا', 'الطير ما حضر', 'الطير غير مطابق للشروط'];
function matchBird(r, act) {
  const say = h('div', { class: 'match-say', role: 'status' }), close = () => d.close(), end = (fn, t) => async () => { close(); if (await fn() !== false) toast(t); };
  let v = '', odd = false;
  const look = () => {
    v = act.clean(input.value); odd = !!v && !!r.c && !act.same(r, v); const red = h('bdi', { dir: 'ltr' }, v);
    if (!v) return say.replaceChildren(h('p', { class: 'muted' }, input.value.trim() ? 'اكتب رقم الشريحة كامل.' : 'اقرا شريحة الطير بالجهاز أو الكاميرا، أو اكتبها.'));
    if (odd) return say.replaceChildren(h('p', { class: 'note bad' }, 'غير مطابقة. المسجل ', h('bdi', { dir: 'ltr' }, r.c), ' والمقروء ', red));
    if (r.c) return say.replaceChildren(h('p', { class: 'note match-ok' }, 'مطابقة ✓'), button('اعتماد المعاينة', end(() => act.done(r, v), 'تمت المعاينة'), 'btn gold big'));
    say.replaceChildren(h('p', { class: 'note' }, 'هذا الطير مسجل بدون شريحة. ', act.put ? 'تنضاف له ' : 'المقروء ', red, act.put ? ' وتنعتمد معاينته.' : '. إضافة الشريحة من admin، اكتبها له في سبب الرفض.'), act.put ? button('إضافة الشريحة واعتماد المعاينة', end(async () => { if (await act.put(r, v) === false) return false; await act.done(r, v); }, 'انضافت الشريحة وتمت المعاينة'), 'btn gold big') : '');
  };
  const refuse = () => {
    const why = h('textarea', { rows: 2, required: true, maxLength: 200, 'aria-label': 'سبب الرفض', placeholder: 'اكتب سبب الرفض' }), bad = h('p', { class: 'note bad', role: 'alert', hidden: true }, 'اكتب سبب الرفض أولًا'); if (odd) why.value = WHY[0];
    body.replaceChildren(h('h2', {}, `رفض معاينة ${r.n}`), h('div', { class: 'chips' }, WHY.map(t => h('button', { type: 'button', onclick: () => { why.value = t; why.focus(); } }, t))), why, bad, h('p', { class: 'muted' }, 'السبب يوصل لـ admin في إشعار.'), h('div', { class: 'row end' }, button('رفض المعاينة', async () => { const t = why.value.trim(); if (!t) { bad.hidden = false; why.focus(); return; } await end(() => act.refuse(r, t, v), 'انرفضت المعاينة ووصل السبب لـ admin')(); }, 'btn danger'), h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'إلغاء'))); why.focus();
  };
  const input = h('input', { inputMode: 'numeric', dir: 'ltr', autocomplete: 'off', 'aria-label': 'الشريحة المقروءة', placeholder: 'الشريحة المقروءة', oninput: look });
  const body = h('div', {}, h('h2', {}, r.n), h('p', { class: 'muted' }, 'الشريحة المسجلة'), h('bdi', { dir: 'ltr', class: r.c ? 'chip' : 'chip none' }, r.c || 'بدون شريحة'), h('div', { class: 'row' }, input, button('مسح', async () => { const t = await act.read(); if (t) { input.value = t; look(); } }, 'btn ghost')), say, h('div', { class: 'row end' }, button('رفض', refuse, 'btn ghost remove'), h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'إغلاق')));
  const d = h('dialog', { class: 'ask match-box' }, body);
  d.addEventListener('close', () => d.remove()); document.body.append(d); look(); d.showModal(); input.focus();
}
