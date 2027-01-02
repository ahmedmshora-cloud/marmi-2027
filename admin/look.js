// The birds of هدد التحدي that still need an inspection. The status is kept in the notes column, as the registration file has it, so a change is logged, synced and taken back like any other correction.
import { h, fold, button, toast } from './ui.js?v=20270102q';
import { sheetPages } from './sheets.js?v=20270102q';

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

export function lookSheet(rows, date, year, placed = false) {
  const cols = [{ head: 'م', w: 6, pad: 2, size: 11.5, get: (r, i) => i + 1, bold: false }, ...placed ? [['المجموعة', 0], ['الترتيب', 1]].map(([head, i]) => ({ head, w: 9, headSize: 10.5, size: 12, get: r => r.at?.[i] ?? '--' })) : [{ head: 'رقم الطلب', headSize: 10.5, w: 10, size: 12, get: r => r.no }], { head: 'الاسم', w: placed ? 38 : 40, size: 12, align: 'r', pad: 6, whole: true, get: r => r.n }, { head: 'الجنسية', w: 12, size: 11.5, get: r => r.nat || '--' }, { head: 'الجوال', w: 19, size: 11.5, ltr: true, get: r => r.p || '--' }, { head: 'الشريحة', w: placed ? 25 : 22, size: 11.5, ltr: true, get: r => r.c || '--' }];
  const nats = [...rows.reduce((m, r) => r.nat ? m.set(r.nat, (m.get(r.nat) || 0) + 1) : m, new Map())].sort((a, b) => b[1] - a[1]).map(([t, n]) => [n, t]);
  const o = { date, name: '', noun: '', cols }, groups = [{ title: 'طيور هدد التحدي الباقي لها قرض', tab: 'باقي القرض', rows, facts: nats, foot: `العدد: ${rows.length}` }];
  return { groups, o, pages: rows.length ? sheetPages('tala', 'names', groups, o) : [], name: `تقرير قرض الطيور هدد التحدي ${year}` };
}

// The scissors: the sign of this step wherever it stands.
export const CUT = '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.120 15.880M14.470 14.480 20 20M8.120 8.120 12 12"/>';
export const cutIcon = (size = 26) => { const s = h('span', { class: 'cut-ic', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${CUT}</svg>`; return s; };
// `rows` and `done` come ready to show. `act`: done(r) confirms at one press, reopen(r) takes it back, last is the one just confirmed; edit for who may; `link` is given while this device is not joined to the others.
// Only the birds that are left are listed. A bird that is done leaves the list at once.
export function lookView(rows, done, act, { date, year, exportsRow, preview }) {
  const { groups, o, pages, name } = lookSheet(rows, date, year, !!act.byGroup), list = h('div', { class: act.byGroup ? 'looks by-group' : 'looks' }), plain = !!act.plain, last = done.find(r => r.k === act.last), bare = act.chip ? done.filter(r => act.chip.can(r)) : [];
  const chipButton = r => button(r.c ? 'تعديل الشريحة' : 'إضافة الشريحة', () => giveChip(r, act), 'btn ghost');
  const card = r => { const go = r.held ? act.approve && button('اعتماد القرض', () => act.approve([r.held]), 'btn gold') : act.done && button('قرض الطير', () => act.done(r), 'btn cut'); if (go) go.prepend(cutIcon());
    return h('article', { class: 'card look', 'data-k': r.k }, h('div', { class: 'who' }, h('h2', {}, r.n), h('bdi', { dir: 'ltr', class: r.c ? 'chip' : 'chip none' }, r.c || 'بدون شريحة'), !plain && h('p', {}, [`طلب ${r.no}`, r.nat].filter(Boolean).join(' · '), r.p && !r.p.startsWith('مخفي') && [' · ', h('a', { href: `tel:${r.p}`, dir: 'ltr' }, r.p)]), r.place && h('p', { class: 'muted' }, plain && r.at ? `المجموعة ${r.at[0]} · الترتيب ${r.at[1]}` : r.place), !plain && r.more && h('p', { class: 'muted' }, r.more)),
      r.held && h('p', { class: 'note held' }, `انقرض، بانتظار اعتماد admin · سجله ${r.held.by} ${r.held.time}`),
      r.no1 && h('p', { class: 'note bad' }, `مرفوضة: ${r.no1.why}`, r.no1.read && [' · المقروءة ', h('bdi', { dir: 'ltr' }, r.no1.read)]),
      h('div', { class: 'row' }, go, act.chip && act.chip.can(r) && chipButton(r), act.edit && button('تعديل', () => act.edit(r), 'btn ghost'))); };
  const look = q => { const t = fold(q).trim(), hits = rows.filter(r => !t || fold(`${r.n} ${r.c} ${r.no} ${r.p}`).includes(t)); list.replaceChildren(...act.byGroup ? inGroups(hits, act.byGroup) : hits.map(card)); if (!hits.length) list.append(h('p', { class: 'muted center' }, 'لا توجد نتائج')); };
  if (rows.length) look('');
  const undo = last && h('div', { class: 'cut-undo', role: 'status' }, h('span', {}, '✓ ', last.n, ' ', h('b', {}, 'مؤكد')), button('تراجع', () => act.reopen(last), 'btn ghost small'));
  const link = act.link && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. قرض الطير يبقى على هذا المتصفح فقط وما يظهر عند باقي الحسابات.'), button('فتح المزامنة', act.link, 'btn ghost small'));
  // Confirmed without a chip, and apart from them those whose new chip admin has not approved yet: it can still be put right.
  const chipless = [['مؤكدة وباقي شريحتها', 'cut-bare', bare.filter(r => !r.c)], ['شرائح انضافت، بانتظار اعتماد الإدارة', 'cut-new', bare.filter(r => r.c)]].filter(x => x[2].length).map(([t, cls, l]) => h('section', { class: `card ${cls}` }, h('h2', {}, `${t} (${l.length})`), h('ul', { class: 'log' }, l.map(r => h('li', { 'data-k': r.k }, h('span', {}, h('b', {}, r.n), h('small', { class: 'lines' }, [r.place, r.c].filter(Boolean).join(' · '))), chipButton(r))))));
  if (plain) return [h('div', { class: 'ez-head cut-head' }, cutIcon(40), h('h1', {}, 'قرض الطير'), h('p', { role: 'status' }, rows.length ? ['باقي ', h('b', {}, rows.length)] : 'انتهى القرض ✓')), link, rows.length > 0 && list, undo, ...chipless, act.pick];
  return [h('div', { class: 'head' }, h('h1', {}, 'قرض الطير'), act.add && button('تسجيل طير جديد', act.add, 'btn ghost')),
    h('section', { class: 'card' }, h('p', { class: 'note', role: 'status' }, rows.length ? `هدد التحدي: باقي ${rows.length} للقرض${rows.some(r => r.held) ? `، منها ${rows.filter(r => r.held).length} بانتظار اعتماد admin` : ''}` : 'انتهى القرض، وكل الطيور مؤكدة ✓'), rows.length > 0 && exportsRow('tala', 'names', groups, o, pages, name), link,
      rows.length > 4 && h('label', {}, 'بحث', h('input', { type: 'search', placeholder: 'الاسم أو الشريحة أو رقم الطلب', oninput: e => look(e.target.value) }))),
    undo, rows.length > 0 && list, ...chipless,
    done.length > 0 && h('details', { class: 'card' }, h('summary', {}, `الطيور المؤكدة (${done.length})`), h('ul', { class: 'log' }, done.map(r => h('li', {}, h('span', {}, h('b', {}, r.n), h('small', { class: 'lines' }, ['مؤكد ✓', `طلب ${r.no}`, r.c, r.when].filter(Boolean).join(' · '))), act.reopen && button('رجوع إلى القرض', () => act.reopen(r), 'btn ghost small'))))),
    ...pages.length ? [h('h2', {}, 'التقرير'), ...preview(pages)] : []];
}
// For who only looks: the groups that have such birds, in their order, each with its birds by their numbers.
function inGroups(rows, head) {
  const by = new Map(); for (const r of rows) { const g = r.at?.[0] ?? 0; by.set(g, [...by.get(g) || [], r]); }
  return [...by].map(([g, l]) => h('section', { class: 'card cut-group', 'data-g': g }, h('div', { class: 'cg-head' }, h('b', { class: 'cg-n' }, g || '--'), h('div', {}, h('h2', {}, g ? `المجموعة ${g}` : 'بدون مجموعة'), g > 0 && h('small', {}, head(g))), h('span', { class: 'cg-c' }, cutIcon(16), ' ', l.length)),
    h('ol', {}, l.map(r => h('li', { 'data-k': r.k }, h('i', {}, r.at?.[1] ?? ''), h('div', {}, h('b', {}, r.n), h('small', {}, [r.nat, r.p && !r.p.startsWith('مخفي') && h('a', { href: `tel:${r.p}`, dir: 'ltr' }, r.p)].filter(Boolean).flatMap((x, i) => i ? [' · ', x] : [x]))), h('bdi', { dir: 'ltr', class: r.c ? '' : 'none' }, r.c || 'بدون شريحة'))))));
}
// The chip of a bird that was registered without one. `act.chip`: can(r), read() of the camera, valid(text) → the number or '', add(r, number) → whether it was kept.
function giveChip(r, act) {
  const input = h('input', { type: 'text', inputMode: 'numeric', dir: 'ltr', autocomplete: 'off', maxLength: 24, value: r.c || '', placeholder: 'رقم الشريحة كامل', 'aria-label': 'رقم الشريحة', oninput: () => { miss.hidden = true; } }), miss = h('p', { class: 'note bad', role: 'alert', hidden: true }, 'اكتب رقم الشريحة كامل، من 8 أرقام إلى 20.');
  const d = h('dialog', { class: 'ask match-box' }, h('form', { onsubmit: async e => { e.preventDefault(); const v = act.chip.valid(input.value); if (!v) { miss.hidden = false; input.focus(); return; } if (v === r.c) return d.close(); if (await act.chip.add(r, v)) { d.close(); toast(`انضافت الشريحة ${v}`); } } },
    h('h2', {}, r.c ? 'تعديل الشريحة' : 'إضافة الشريحة'), h('p', {}, r.n), r.place && h('p', { class: 'muted' }, r.place), h('button', { type: 'button', class: 'btn cut shoot', onclick: async () => { const t = await act.chip.read(); if (t) { input.value = act.chip.valid(t) || t; miss.hidden = true; } } }, 'صوّر الشريحة', h('small', {}, 'وجّه الجوال على الرقم')), h('p', { class: 'muted center' }, 'أو اكتب الرقم'), input, miss, h('button', { type: 'submit', class: 'btn big save' }, 'حفظ الشريحة'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء')));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); if (innerWidth >= 760) input.focus();
}
