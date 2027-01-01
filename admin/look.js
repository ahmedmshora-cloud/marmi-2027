// The birds of هدد التحدي that still need an inspection. The status is kept in the notes column, as the registration file has it, so a change is logged, synced and taken back like any other correction.
import { h, fold, ask, button, toast } from './ui.js?v=20270101g';
import { sheetPages } from './sheets.js?v=20270101g';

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
  const card = r => h('article', { class: 'card look' }, h('div', { class: 'who' }, h('h2', {}, r.n), h('bdi', { dir: 'ltr', class: r.c ? 'chip' : 'chip none' }, r.c || 'بدون شريحة'), h('p', {}, [`طلب ${r.no}`, r.nat].filter(Boolean).join(' · '), r.p && !r.p.startsWith('مخفي') && [' · ', h('a', { href: `tel:${r.p}`, dir: 'ltr' }, r.p)]), r.place && h('p', { class: 'muted' }, r.place), r.more && h('p', { class: 'muted' }, r.more)),
    r.no1 && h('p', { class: 'note bad' }, `مرفوضة: ${r.no1.why}`, r.no1.read && [' · المقروءة ', h('bdi', { dir: 'ltr' }, r.no1.read)]),
    h('div', { class: 'row' }, act.match ? [button(r.no1 ? 'إعادة المعاينة' : 'معاينة الطير', () => matchBird(r, act), 'btn'), act.chip && act.chip.can(r) && button(r.c ? 'تعديل الشريحة' : 'إضافة الشريحة', () => giveChip(r, act), 'btn ghost')] : [button('تمت المعاينة', () => act.finish(r), 'btn'), button('تعديل', () => act.edit(r), 'btn ghost')]));
  const look = q => { const t = fold(q).trim(), hits = rows.filter(r => !t || fold(`${r.n} ${r.c} ${r.no} ${r.p}`).includes(t)); list.replaceChildren(...hits.map(card)); if (!hits.length) list.append(h('p', { class: 'muted center' }, 'لا توجد نتائج')); };
  if (rows.length) look('');
  return [h('div', { class: 'head' }, h('h1', {}, 'معاينة الطيور'), act.add && button('تسجيل طير جديد', act.add, 'btn ghost')),
    act.pick, act.pick ? !rows.length && h('section', { class: 'card empty' }, h('p', { role: 'status' }, 'ما في طيور محتاجة معاينة في هذه المجموعة ✓')) : h('section', { class: 'card' }, h('p', { class: 'note', role: 'status' }, rows.length ? `هدد التحدي: باقي ${rows.length} تحتاج معاينة` : 'ما في طيور تحتاج معاينة. كلها تمت معاينتها.'), rows.length > 0 && !act.plain && exportsRow('tala', 'names', groups, o, pages, name),
      act.link && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. تغيير حالة المعاينة يبقى على هذا المتصفح فقط وما يظهر عند باقي الحسابات.'), button('فتح المزامنة', act.link, 'btn ghost small')),
      rows.length > 4 && h('label', {}, 'بحث', h('input', { type: 'search', placeholder: 'الاسم أو الشريحة أو رقم الطلب', oninput: e => look(e.target.value) }))),
    rows.length > 0 && list,
    done.length > 0 && h('details', { class: 'card', open: !!act.match }, h('summary', {}, `${act.match ? 'الطيور المؤكدة' : 'تمت معاينتها'} (${done.length})`), h('ul', { class: 'log' }, done.map(r => h('li', {}, h('span', {}, h('b', {}, r.n), h('small', { class: 'lines' }, [act.match && 'مؤكد ✓', `طلب ${r.no}`, r.c, r.when].filter(Boolean).join(' · '))), button('رجوع إلى تحتاج معاينة', () => act.reopen(r), 'btn ghost small'))))),
    ...pages.length && !act.plain ? [h('h2', {}, 'التقرير'), ...preview(pages)] : []];
}
export const askDone = r => ask({ title: 'تمت المعاينة', body: [r.n, r.c ? `الشريحة ${r.c}` : 'هذا الطير بدون شريحة. اكتبها من «تعديل» بعد قراءتها.', 'ينشال من القائمة والتقرير، وتقدر ترجعه من «تمت معاينتها».'], yes: 'تمت المعاينة' });
// The chip only says which bird it is. What is inspected is the bird itself: its kind and whether it meets the conditions. Twice yes confirms it at once. One no turns it down, with a reason that goes to admin.
// `act`: done(r), refuse(r, why).
const ASK = [['kind', 'فرخ شاهين؟', 'الطير مش فرخ شاهين'], ['fit', 'مطابق للمواصفات؟', 'الطير غير مطابق للمواصفات']], WHY = [...ASK.map(x => x[2]), 'الطير ما حضر'];
function matchBird(r, act) {
  const say = h('div', { class: 'match-say', role: 'status' }), close = () => d.close(), end = (fn, t) => async () => { close(); await fn(); toast(t); }, said = {};
  const rows = ASK.map(([k, t]) => { const tap = (v, x) => h('button', { type: 'button', 'data-v': v ? 'yes' : 'no', onclick: () => { said[k] = v; paint(); } }, x), yes = tap(true, 'نعم'), no = tap(false, 'لا'); return { k, yes, no, row: h('div', { class: 'match-ask', role: 'group', 'aria-label': t, 'data-ask': k }, h('b', {}, t), yes, no) }; });
  const why1 = () => ASK.filter(([k]) => said[k] === false).map(x => x[2]);
  function paint() {
    for (const x of rows) { x.yes.setAttribute('aria-pressed', String(said[x.k] === true)); x.no.setAttribute('aria-pressed', String(said[x.k] === false)); }
    say.replaceChildren(ASK.every(([k]) => said[k]) ? button('اعتماد الطير', end(() => act.done(r), 'الطير مؤكد'), 'btn gold big') : why1().length ? button('رفض الطير', refuse, 'btn danger big') : h('p', { class: 'muted' }, 'عاين الطير وجاوب على السؤالين.'));
  }
  function refuse() {
    const why = h('textarea', { rows: 2, required: true, maxLength: 200, 'aria-label': 'سبب الرفض', placeholder: 'اكتب سبب الرفض' }), miss = h('p', { class: 'note bad', role: 'alert', hidden: true }, 'اكتب سبب الرفض أولًا'); why.value = why1().join('، ');
    body.replaceChildren(h('h2', {}, 'رفض الطير'), h('p', {}, r.n), h('div', { class: 'chips' }, WHY.map(t => h('button', { type: 'button', onclick: () => { why.value = t; why.focus(); } }, t))), why, miss, h('p', { class: 'muted' }, 'السبب يوصل لـ admin في إشعار.'), h('div', { class: 'row end' }, button('تأكيد الرفض', async () => { const t = why.value.trim(); if (!t) { miss.hidden = false; why.focus(); return; } await end(() => act.refuse(r, t), 'انرفض الطير ووصل السبب لـ admin')(); }, 'btn danger'), h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'إلغاء')));
  }
  const body = h('div', {}, h('h2', {}, r.n), h('p', { class: 'muted' }, 'رقم الشريحة'), h('bdi', { dir: 'ltr', class: r.c ? 'chip' : 'chip none' }, r.c || 'بدون شريحة'), !r.c && (act.chip && act.chip.can(r) ? button('إضافة الشريحة', () => { close(); giveChip(r, act); }, 'btn ghost') : h('p', { class: 'note' }, 'إضافة الشريحة من admin فقط.')), rows.map(x => x.row), say, h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'إغلاق')));
  const d = h('dialog', { class: 'ask match-box' }, body);
  d.addEventListener('close', () => d.remove()); document.body.append(d); paint(); d.showModal();
}
// The chip of a bird that was registered without one. `act.chip`: can(r), read() of the camera, valid(text) → the number or '', add(r, number) → whether it was kept.
function giveChip(r, act) {
  const input = h('input', { type: 'text', inputMode: 'numeric', dir: 'ltr', autocomplete: 'off', maxLength: 24, value: r.c || '', placeholder: 'رقم الشريحة كامل', 'aria-label': 'رقم الشريحة', oninput: () => { miss.hidden = true; } }), miss = h('p', { class: 'note bad', role: 'alert', hidden: true }, 'اكتب رقم الشريحة كامل، من 8 أرقام إلى 20.');
  const d = h('dialog', { class: 'ask match-box' }, h('form', { onsubmit: async e => { e.preventDefault(); const v = act.chip.valid(input.value); if (!v) { miss.hidden = false; input.focus(); return; } if (v === r.c) return d.close(); if (await act.chip.add(r, v)) { d.close(); toast(`انضافت الشريحة ${v}`); } } },
    h('h2', {}, r.c ? 'تعديل الشريحة' : 'إضافة الشريحة'), h('p', {}, r.n), r.place && h('p', { class: 'muted' }, r.place), input, miss, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost', onclick: async () => { const t = await act.chip.read(); if (t) { input.value = act.chip.valid(t) || t; miss.hidden = true; } } }, 'مسح بالكاميرا')), h('div', { class: 'row end' }, h('button', { type: 'submit', class: 'btn' }, 'حفظ الشريحة'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'))));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); input.focus();
}
