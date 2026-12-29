// The page of the draw's movements, for admin and staff alike: where each bird stood and where it stands now, the reason, the date, and the sheet of it.
import { h, fold, toast, button, pick } from './ui.js?v=20261229o';
import { sheetPages, measure } from './sheets.js?v=20261229o';

const ui = { comp: '', day: '', find: '' }, INK = '#2A1A1F', GREY = '#6D5C62', MAROON = '#7A1130';
export const shiftId = x => [x.at, x.slot, x.k].join('|');
// A move is a bird that left one place for another. The rest of the log (late additions, repeats, new draws) is not one.
export const moved = list => list.filter(x => x.r && x.slot && x.from && x.to && String(x.from) !== String(x.to));

export const MOVE = 'نقل إلى مجموعة أخرى', UNMOVE = 'تراجع عن النقل';
// A move that was taken back is no movement any more: both entries go.
export const settled = list => { const out = []; for (const x of [...list].sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0)) { if (x.why !== UNMOVE) { out.push(x); continue; } const i = out.findLastIndex(y => y.k === x.k && y.slot === x.slot && y.from && y.to); if (i >= 0) out.splice(i, 1); } return out; };

// Trades the committee cancelled (`struck` in the data: the draw, the two birds and the day). They go from the movements once every bird is back where it stood before them; the staff report keeps them.
export const unstruck = (list, struck, trades, dayOf, home = () => false) => (struck || []).reduce((l, s) => {
  const mine = x => x.slot === s.slot && s.keys.includes(x.k) && trades.includes(x.why) && dayOf(x.at) === s.day;
  const own = new Map(s.keys.map(k => [k, l.filter(x => mine(x) && x.k === k).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0)])); if (![...own.values()].every(z => z.length)) return l;
  const back = [...own.values()].every(z => [0, 1].every(i => z[0].from[i] === z.at(-1).to[i]));
  return back || home(s, k => own.get(k)[0].from.slice(0, 2)) ? l.filter(x => !mine(x)) : l;
}, list);

// ---------- how many birds each group holds, and why
// `sizes` are the counts now and `steps` what went in or out since the draw. What is left when they are taken back is how the draw itself shared the birds.
export function sizesOf({ comp, slot, label, sizes, steps, normal, when }) {
  const start = sizes.map((n, i) => n - steps.filter(x => x.to?.[0] === i + 1).length + steps.filter(x => x.from?.[0] === i + 1 && !x.again).length), total = start.reduce((a, b) => a + b, 0), G = start.length, low = Math.floor(total / G), usual = normal || [...start].sort((a, b) => a - b)[G >> 1];
  const place = (p, c) => `${c ? c + ' ' : ''}${label} ${p[0]}`, tail = x => [x.day, x.reason].filter(Boolean).join('، ');
  const rows = sizes.map((now, i) => {
    const n = i + 1, why = []; if (start[i] !== usual) why.push(total % G && (start[i] === low || start[i] === low + 1) ? `من أصل القرعة: ${total} طير على ${G} مجموعة ما تنقسم بالتساوي` : `عددها في أصل القرعة ${start[i]}، والسبب غير مسجل`);
    for (const x of steps) {
      if (x.to?.[0] === n) why.push(x.again ? `زاد إعادة ${x.name} من ${place(x.was)}` : x.was ? `زاد ${x.name}، انتقل من ${place(x.was, x.fromComp)}\n${tail(x)}` : `زاد ${x.name}، انضاف بعد القرعة برقم ${x.to[1]}\n${tail(x)}`);
      if (x.from?.[0] === n && !x.again) why.push(x.will ? `نقص ${x.name}، انتقل إلى ${place(x.will, x.toComp)}\n${tail(x)}` : `نقص ${x.name}، انحذف\n${tail(x)}`);
    }
    return { n, comp, group: `${label} ${n}`, now, usual, why, ...when(n) };
  });
  return { comp, slot, usual, total: sizes.reduce((a, b) => a + b, 0), groups: G, rows: rows.filter(r => r.now !== usual || r.why.length) };
}
const gap = r => r.now === r.usual ? 'بدون فرق' : r.now > r.usual ? `زيادة ${r.now - r.usual}` : `نقص ${r.usual - r.now}`;
export const sizeLine = r => `${gap(r)}: ${r.why.join('. ').replace(/\n/g, '، ')}`;
const restOf = x => `${x.comp}: ${x.groups === x.rows.length ? '' : `باقي المجموعات (${x.groups - x.rows.length}) عددها ${x.usual}، و`}الإجمالي ${x.total}`;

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
const drawCount = (p, x, y, w, rh, r) => { const s = 32, more = r.now > r.usual, less = r.now < r.usual; p.rect(x + (w - s) / 2, y + (rh - s) / 2, s, s, more ? MAROON : less ? '#8C6A2B' : '#FFFFFF', more || less ? null : '#CDB9A6', 8); p.text(r.now, x + w / 2, y + rh / 2 + 6, { size: 17, color: more ? '#F6D88F' : less ? '#FFFFFF' : INK }); };
function sizeSheet(counts) {
  const many = counts.length > 1, cols = [{ head: 'المجموعة', w: 23, size: 12, align: 'r', pad: 8, get: r => [r.group, many && r.comp].filter(Boolean).join('\n') }, { head: 'الموعد', w: 21, size: 10.5, get: r => [r.day, r.period].filter(Boolean).join('\n') || '--' }, { head: 'العدد المعتاد', headSize: 10.5, w: 12, size: 13, get: r => r.usual }, { head: 'العدد الحالي', headSize: 10.5, w: 12, size: 13, tall: 44, draw: drawCount, color: MAROON, get: r => r.now }, { head: 'الفرق', w: 13, size: 11.5, get: gap }, { head: 'السبب', w: 49, size: 10.5, align: 'r', pad: 8, get: r => r.why.join('\n') || 'غير مسجل' }];
  return { title: 'أعداد المجموعات وسبب الزيادة والنقص', tab: 'أعداد المجموعات', rows: counts.flatMap(x => x.rows), cols, foot: many ? `المجموعات غير المذكورة بالعدد المعتاد. الإجمالي: ${counts.map(x => `${x.comp.replace(/^سباق /, '')} ${x.total}`).join('، ')}` : counts.map(restOf).join() };
}
export function shiftSheet(rows, date, badge, counts = []) {
  const tall = 66, cols = [{ head: 'م', w: 5, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'المشارك والشريحة', w: 31, size: 11, align: 'r', pad: 5, tall, draw: drawWho, color: INK, get: r => [r.name, r.chip, r.comp].filter(Boolean).join('\n') },
    { head: 'الترتيب السابق', w: 22, size: 11, tall, draw: drawPlace(r => r.from), color: INK, get: r => placeText(r.from, r) }, { head: 'الترتيب الحالي', w: 22, size: 11, tall, draw: drawPlace(r => r.to, true), color: MAROON, tile: () => '#F7EBD6', get: r => placeText(r.to, r) },
    { head: 'سبب التحويل', w: 17, size: 11.5, get: r => r.why }, { head: 'تاريخ التحويل', headSize: 10.5, w: 13, size: 10.5, get: r => r.date }];
  const o = { date, name: '', noun: '', cols }, sized = sizeSheet(counts), groups = [rows.length && { title: 'كشف تحركات القرعة', tab: 'تحركات القرعة', ...(badge ? { badge: { label: badge, n: '' } } : {}), rows, foot: `عدد التحركات: ${rows.length}` }, sized.rows.length && { ...sized, ...(badge ? { badge: { label: badge, n: '' } } : {}) }].filter(Boolean);
  return { groups, o, pages: groups.length ? sheetPages('tala', 'names', groups, o) : [] };
}

// ---------- the page. `rows` come ready to show, the newest first. `store` keeps a reason.
export function shiftsView(rows, sizes, store, again, { today, year, exportsRow, preview }) {
  const comps = [...new Set([...rows.map(r => r.comp), ...sizes.map(x => x.comp)])], days = [...new Map(rows.map(r => [r.day, r.date.replace('\n', ' ')])).entries()]; if (!comps.includes(ui.comp)) ui.comp = ''; if (!days.some(([d]) => d === ui.day)) ui.day = '';
  const list = rows.filter(r => (!ui.comp || r.comp === ui.comp) && (!ui.day || r.day === ui.day)), set = act => { const y = scrollY; act(); again(); scrollTo(0, y); };
  const counts = sizes.filter(x => !ui.comp || x.comp === ui.comp), { groups, o, pages } = shiftSheet(list, today, ui.comp, counts), name = `كشف تحركات القرعة${ui.comp ? ' ' + ui.comp : ''} ${year}`;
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
      h('dl', {}, h('div', {}, h('dt', {}, 'سبب التحويل'), h('dd', { class: r.why ? '' : 'none' }, r.why || 'غير مسجل')), h('div', {}, h('dt', {}, 'تاريخ التحويل'), h('dd', {}, r.date.replace('\n', ' '))), h('div', { class: 'row' }, r.undo && button('تراجع عن النقل', r.undo, 'btn ghost small'), button(r.why ? 'تعديل السبب' : 'إضافة السبب', () => reason(r), 'btn ghost small'))))));
    if (!hits.length) cards.append(h('p', { class: 'muted center' }, 'لا توجد نتائج'));
  };
  look(ui.find);
  const sized = counts.filter(x => x.rows.length).map(x => h('section', { class: 'card sizes' }, h('h2', {}, `أعداد المجموعات: ${x.comp}`), h('p', { class: 'muted' }, restOf(x).replace(`${x.comp}: `, '')), h('ul', {}, x.rows.map(r => h('li', {}, h('i', { class: r.now > r.usual ? 'more' : r.now < r.usual ? 'less' : '' }, r.now), h('div', {}, h('b', {}, `${r.group}، ${gap(r)}`), h('small', {}, [r.day, r.period].filter(Boolean).join('، ')), r.why.map(t => h('p', {}, t))))))));
  return [h('div', { class: 'head' }, h('h1', {}, 'تحركات القرعة'), store.move && button('نقل طير لمجموعة ثانية', store.move, 'btn big')),
    h('section', { class: 'card' }, !rows.length && !sized.length ? h('p', { class: 'note' }, 'ما في تحركات على القرعة حتى الآن.') : [
      comps.length > 1 && pick('المسابقة', [['', 'الكل'], ...comps.map(c => [c, c])], ui.comp, v => set(() => { ui.comp = v; })),
      h('div', { class: 'fields' }, days.length > 1 && h('label', {}, 'تاريخ التحويل', h('select', { onchange: e => { const v = e.target.value; set(() => { ui.day = v; }); } }, h('option', { value: '' }, 'كل الأيام'), days.map(([d, t]) => h('option', { value: d, selected: d === ui.day }, t)))),
        rows.length > 4 && h('label', {}, 'بحث في التحركات', h('input', { type: 'search', value: ui.find, placeholder: 'الاسم أو الشريحة أو السبب', oninput: e => { ui.find = e.target.value; look(ui.find); } }))),
      h('p', { class: 'note', role: 'status' }, `عدد التحركات: ${list.length}`),
      groups.length ? exportsRow('tala', 'names', groups, o, pages, name) : h('p', { class: 'note' }, 'ما في تحركات بهذا الاختيار.'),
      !store.linked && store.changed && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. النقل وأسبابه تبقى على هذا المتصفح فقط وما تظهر عند باقي الحسابات.'), button('فتح المزامنة', store.link, 'btn ghost small'))]),
    rows.length > 0 && cards, ...sized, ...pages.length ? preview(pages) : []];
}
