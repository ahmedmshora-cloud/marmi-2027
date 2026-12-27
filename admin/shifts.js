// The page of the draw's movements, for admin and staff alike: where each bird stood and where it stands now, the reason, the date, and the sheet of it.
import { h, fold, toast, button, pick } from './ui.js?v=20261228g';
import { sheetPages, measure } from './sheets.js?v=20261228g';

const ui = { comp: '', day: '', find: '' }, INK = '#2A1A1F', GREY = '#6D5C62', MAROON = '#7A1130';
export const shiftId = x => [x.at, x.slot, x.k].join('|');
// A move is a bird that left one place for another. The rest of the log (late additions, repeats, new draws) is not one.
export const moved = list => list.filter(x => x.r && x.slot && x.from && x.to && String(x.from) !== String(x.to));

// ---------- the sheet
const small = (t, w, size, least = 8) => { while (size > least && measure(t, size, true) > w) size -= .25; return size; };
// A place: its number in a tile on the right, and beside it the group, the session and the day. The competition is there only when the bird went from one to another.
const across = r => r.from.comp !== r.to.comp, inPlace = (z, r) => across(r) ? z.comp.replace(/^سباق /, '') : '';
const drawPlace = (get, now) => (p, x, y, w, rh, r) => {
  const z = get(r), s = 34, right = x + w - 7, top = y + (rh - s) / 2, room = w - s - 20, lines = [[inPlace(z, r), 10, GREY], [z.group, 13, now ? MAROON : INK], [z.period, 10, INK], [z.day, 10, INK]].filter(l => l[0]);
  p.rect(right - s, top, s, s, now ? MAROON : '#FFFFFF', now ? null : '#CDB9A6', 8); p.text(z.n, right - s / 2, top + s / 2 + 6.2, { size: 18, color: now ? '#F6D88F' : INK });
  const lh = 13.6; let ty = y + rh / 2 - (lines.length - 1) * lh / 2 + 3.6; for (const [t, size, color] of lines) { p.text(t, right - s - 6, ty, { size: small(t, room, size), color, align: 'r' }); ty += lh; }
};
const drawWho = (p, x, y, w, rh, r) => {
  const right = x + w - 8, lines = [[r.name, 12.5, INK], r.chip && [r.chip, 10.5, GREY, true], [r.comp, 10, '#8C6A2B']].filter(Boolean); let ty = y + rh / 2 - (lines.length - 1) * 7.5 + 4;
  for (const [t, size, color, ltr] of lines) { p.text(t, right, ty, { size: small(t, w - 15, size), color, align: 'r', ltr }); ty += 15; }
};
const placeText = (z, r) => [`رقم ${z.n}`, inPlace(z, r), z.group, z.period, z.day].filter(Boolean).join('\n');
export function shiftSheet(rows, date, badge) {
  const tall = 66, cols = [{ head: 'م', w: 5, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'المشارك والشريحة', w: 31, size: 11, align: 'r', pad: 5, tall, draw: drawWho, color: INK, get: r => [r.name, r.chip, r.comp].filter(Boolean).join('\n') },
    { head: 'الترتيب السابق', w: 22, size: 11, tall, draw: drawPlace(r => r.from), color: INK, get: r => placeText(r.from, r) }, { head: 'الترتيب الحالي', w: 22, size: 11, tall, draw: drawPlace(r => r.to, true), color: MAROON, tile: () => '#F7EBD6', get: r => placeText(r.to, r) },
    { head: 'سبب التحويل', w: 17, size: 11.5, get: r => r.why }, { head: 'تاريخ التحويل', headSize: 10.5, w: 13, size: 10.5, get: r => r.date }];
  const o = { date, name: '', noun: '', cols }, groups = [{ title: 'كشف تحركات القرعة', tab: 'تحركات القرعة', ...(badge ? { badge: { label: badge, n: '' } } : {}), rows, foot: `عدد التحركات: ${rows.length}` }];
  return { groups, o, pages: rows.length ? sheetPages('tala', 'names', groups, o) : [] };
}

// ---------- the page. `rows` come ready to show, the newest first. `store` keeps a reason.
export function shiftsView(rows, store, again, { today, year, exportsRow, preview }) {
  const comps = [...new Set(rows.map(r => r.comp))], days = [...new Map(rows.map(r => [r.day, r.date.replace('\n', ' ')])).entries()]; if (!comps.includes(ui.comp)) ui.comp = ''; if (!days.some(([d]) => d === ui.day)) ui.day = '';
  const list = rows.filter(r => (!ui.comp || r.comp === ui.comp) && (!ui.day || r.day === ui.day)), set = act => { const y = scrollY; act(); again(); scrollTo(0, y); };
  const { groups, o, pages } = shiftSheet(list, today, ui.comp), name = `كشف تحركات القرعة${ui.comp ? ' ' + ui.comp : ''} ${year}`;
  const reason = r => {
    const text = h('input', { value: r.why, maxLength: 60, autocomplete: 'off', placeholder: 'مثال: عن طريق اللجنة', list: 'whys' }), used = [...new Set(rows.map(x => x.why).filter(Boolean))];
    const d = h('dialog', { class: 'ask' }, h('form', { method: 'dialog', onsubmit: async e => { e.preventDefault(); d.close(); await store.keep(r.id, text.value.trim().replace(/\s+/g, ' ')); toast('انحفظ السبب'); } }, h('h2', {}, 'سبب التحويل'), h('p', {}, r.name), h('label', {}, 'السبب', text), h('datalist', { id: 'whys' }, used.map(t => h('option', { value: t }))),
      h('div', { class: 'row end' }, h('button', { class: 'btn' }, 'حفظ'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); text.focus();
  };
  const place = (z, title, cls) => h('div', { class: 'spot ' + cls }, h('small', {}, title), h('i', {}, z.n), h('div', {}, h('b', {}, z.group), h('span', {}, z.comp), h('span', {}, [z.period, z.day].filter(Boolean).join('، '))));
  const cards = h('div', { class: 'shifts' }), look = q => {
    const t = fold(q).trim(), hits = list.filter(r => !t || fold(`${r.name} ${r.chip} ${r.why}`).includes(t));
    cards.replaceChildren(...hits.map(r => h('article', { class: 'card shift' }, h('header', {}, h('h2', {}, r.name), h('bdi', {}, r.chip)), h('div', { class: 'path' }, place(r.from, 'الترتيب السابق', 'was'), h('span', { class: 'to', 'aria-hidden': 'true' }, '←'), place(r.to, 'الترتيب الحالي', 'now')),
      h('dl', {}, h('div', {}, h('dt', {}, 'سبب التحويل'), h('dd', { class: r.why ? '' : 'none' }, r.why || 'غير مسجل')), h('div', {}, h('dt', {}, 'تاريخ التحويل'), h('dd', {}, r.date.replace('\n', ' '))), button(r.why ? 'تعديل السبب' : 'إضافة السبب', () => reason(r), 'btn ghost small')))));
    if (!hits.length) cards.append(h('p', { class: 'muted center' }, 'لا توجد نتائج'));
  };
  look(ui.find);
  return [h('div', { class: 'head' }, h('h1', {}, 'تحركات القرعة')),
    h('section', { class: 'card' }, !rows.length ? h('p', { class: 'note' }, 'ما في تحركات على القرعة حتى الآن.') : [
      comps.length > 1 && pick('المسابقة', [['', 'الكل'], ...comps.map(c => [c, c])], ui.comp, v => set(() => { ui.comp = v; })),
      h('div', { class: 'fields' }, days.length > 1 && h('label', {}, 'تاريخ التحويل', h('select', { onchange: e => { const v = e.target.value; set(() => { ui.day = v; }); } }, h('option', { value: '' }, 'كل الأيام'), days.map(([d, t]) => h('option', { value: d, selected: d === ui.day }, t)))),
        rows.length > 4 && h('label', {}, 'بحث في التحركات', h('input', { type: 'search', value: ui.find, placeholder: 'الاسم أو الشريحة أو السبب', oninput: e => { ui.find = e.target.value; look(ui.find); } }))),
      h('p', { class: 'note', role: 'status' }, `عدد التحركات: ${list.length}`),
      list.length ? exportsRow('tala', 'names', groups, o, pages, name) : h('p', { class: 'note' }, 'ما في تحركات بهذا الاختيار.'),
      !store.linked && store.changed && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. تعديل السبب يبقى على هذا المتصفح فقط وما يظهر عند باقي الحسابات.'), button('فتح المزامنة', store.link, 'btn ghost small'))]),
    rows.length > 0 && cards, ...pages.length ? preview(pages) : []];
}
