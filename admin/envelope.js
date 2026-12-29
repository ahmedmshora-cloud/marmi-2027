// Envelopes, one for each group: what is inside, the competition, the group and the day it takes part. The society's envelope already carries its logo, falcon and address, so only the text is printed, in the empty part between them.
import { h } from './ui.js?v=20261229k';
import { heavy, measure, fit, IMAGES, MAROON, INK, SAND, LINE } from './sheets.js?v=20261229k';

const MM = 72 / 25.4, C4 = [229, 324];
export const SIZES = { a4: ['A4', 210, 297], c4: ['C4', ...C4], c5: ['C5', 162, 229], own: ['مقاس آخر'] };
// What goes in the envelope, as written on it. The channel only gets the names.
export const INSIDE = { names: 'كشف الأسماء', taf: 'كشف التفريغ', kass: 'قناة الكأس - كشف الأسماء' };
const START = { size: 'a4', w: 210, h: 297, right: 0, down: 0 }, between = (n, lo, hi, or) => Number.isFinite(+n) && n !== '' && n !== null ? Math.max(lo, Math.min(hi, +n)) : or;
// What this device prints on: the size of the envelope, and how far the text is moved to suit the printer.
export function envelopeSet(kept) {
  let x = {}; try { x = JSON.parse(kept) || {}; } catch {}
  const size = SIZES[x.size] ? x.size : START.size, [, w, h] = SIZES[size];
  return { size, w: w || between(x.w, 90, 330, START.w), h: h || between(x.h, 120, 480, START.h), right: between(x.right, -40, 40, 0), down: between(x.down, -60, 60, 0) };
}
IMAGES.envelope = ['admin/img/envelope.jpg', 900 / 1273];

const small = (t, room, size, least = 12) => { while (size > least && heavy(t, size) > room) size--; return size; };
// The name on one line when it can stay large, otherwise on two lines of about the same length.
function nameLines(name, room, size) {
  const one = small(name, room, size), words = name.split(' '); if (one >= size * .72 || words.length < 2) return [[name], one];
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]), widest = c => Math.max(...c.map(t => heavy(t, size))), best = cuts.reduce((a, b) => widest(b) < widest(a) ? b : a);
  return [best, Math.min(small(best[0], room, size * .76), small(best[1], room, size * .76))];
}
// `list` holds { inside, name, label, n, day, period }. Without a group number the envelope is for the whole competition.
export function envelopePages(list, set) {
  const k = Math.min(set.w / C4[0], set.h / C4[1]) * MM, W = set.w * MM, H = set.h * MM, mid = W / 2 + set.right * MM, top = H * .205 + set.down * MM;
  return list.map(x => {
    const ops = [], text = (s, at, y, size, o = {}) => ops.push({ t: 'txt', s, x: at, y: top + y * k, size: +size.toFixed(2), bold: true, color: INK, align: 'c', ...o }), box = (y, w, h, fill, stroke) => ops.push({ t: 'rect', x: mid - w * k / 2, y: top + y * k, w: w * k, h: h * k, fill, stroke, r: 5 * k });
    const f = k / MM, fest = ['مهرجان قطر الدولي', 'للصقور والصيد', 'مرمي 2027'], s = 21 * f, gap = s * .28, w = fest.map(t => measure(t, s, true)), room = w.reduce((a, b) => a + b, gap * 2);
    let from = mid + room / 2; fest.forEach((t, i) => { text(t, from, 3.5, s, { align: 'r', color: i === 1 ? '#A87B32' : MAROON }); from -= w[i] + gap; });
    ops.push({ t: 'img', id: 'feather', x: mid - 55 * k, y: top + 6 * k, w: 110 * k, h: 110 * k / IMAGES.feather[1] });
    const [lines, size] = nameLines(x.name, 188 * k, 52 * f), two = lines.length > 1, grouped = !!x.n;
    const inside = INSIDE[x.inside], is = 25 * f, low = grouped ? 0 : two ? 1 : 4; box(17.5 + low, heavy(inside, is) / k + 20, 14, '#A87B32'); text(inside, mid, 27.7 + low, is, { heavy: true, color: '#FFFFFF' });
    lines.forEach((t, i) => text(t, mid, two ? grouped ? 41 + i * 12.5 : 48 + i * 17 : grouped ? 49 : 58, two && grouped ? size * .72 : size, { heavy: true, color: MAROON }));
    if (grouped) { const y = 59; box(y, 116, 23, MAROON, LINE); text(`${x.label} ${x.n}`, mid, y + 15.8, small(`${x.label} ${x.n}`, 104 * k, 44 * f), { heavy: true, color: '#FFFFFF' }); }
    const y = grouped ? 85.5 : 75; box(y, 150, x.period ? 33 : 25, SAND, LINE); text('تاريخ المشاركة', mid, y + 7.6, 15 * f, { color: MAROON }); text(x.day, mid, y + 18.4, fit(x.day, 140 * k, 27 * f)); if (x.period) text(x.period, mid, y + 28, 19 * f, { color: MAROON });
    return { w: W, h: H, ops, paper: [set.w, set.h] };
  });
}
// On the screen the text stands on a picture of the envelope. The picture is never printed.
export const onEnvelope = pages => pages.map(p => ({ ...p, ops: [{ t: 'img', id: 'envelope', x: 0, y: 0, w: p.w, h: p.h }, ...p.ops] }));

export function envelopeFields(set, change) {
  const number = (t, k, lo, hi, note) => h('label', {}, t, h('input', { type: 'number', min: lo, max: hi, step: 1, value: set[k], onchange: e => change({ ...set, [k]: e.target.value }) }), note && h('small', {}, note));
  return h('details', { class: 'env-set', open: set.size === 'own' || !!(set.right || set.down) }, h('summary', {}, 'مقاس الظرف ومكان الكتابة'), h('div', { class: 'fields' },
    h('label', {}, 'مقاس الظرف', h('select', { onchange: e => change({ ...set, size: e.target.value }) }, Object.entries(SIZES).map(([k, [t, w, l]]) => h('option', { value: k, selected: k === set.size }, w ? `${t} (${w} × ${l} مم)` : t)))),
    ...set.size === 'own' ? [number('العرض (مم)', 'w', 90, 330), number('الطول (مم)', 'h', 120, 480)] : [],
    number('تحريك الكتابة لليمين (مم)', 'right', -40, 40, 'رقم بالسالب يحركها لليسار'), number('تحريك الكتابة لتحت (مم)', 'down', -60, 60, 'رقم بالسالب يحركها لفوق')), h('p', { class: 'muted' }, 'ينحفظ على هذا الجهاز. اطبع ظرف واحد للتجربة، ومن نافذة الطباعة اختر نفس المقاس وبدون هوامش.'));
}
export const insideField = (value, change) => h('label', {}, 'نوع الظرف', h('select', { class: 'env-kind', onchange: e => change(e.target.value) }, Object.entries(INSIDE).map(([k, t]) => h('option', { value: k, selected: k === value }, t))));
