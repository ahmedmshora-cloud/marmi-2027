// Envelopes, one for each group, or for several groups of الطلع that run together: what is inside, the competition, the group and the day it takes part. The society's envelope already carries its logo, falcon and address, so only the text is printed, in the empty part between them.
import { h } from './ui.js?v=20270101a';
import { heavy, measure, fit, IMAGES, MAROON, INK, LINE } from './sheets.js?v=20270101a';

const MM = 72 / 25.4, GOLD = '#A87B32';
export const SIZES = { a4: ['A4', 210, 297], c4: ['C4', 229, 324], c5: ['C5', 162, 229], own: ['مقاس آخر'] };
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

const small = (t, room, size, least = 10) => { while (size > least && heavy(t, size) > room) size -= .5; return size; };
// The name on one line when it can stay large, otherwise on two lines of about the same length.
function nameLines(name, room, one, two) {
  const s = small(name, room, one), words = name.split(' '); if (s > two || words.length < 2) return [[name], s];
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]), widest = c => Math.max(...c.map(t => heavy(t, 10))), best = cuts.reduce((a, b) => widest(b) < widest(a) ? b : a);
  return [best, Math.min(...best.map(t => small(t, room, two)))];
}
// Laid out in millimetres on the A4 envelope, where the empty part between the logo and the falcon's head runs from 62 to 167, and scaled for the others. Text and fine lines only, no boxes.
// `list` holds { inside, name, label, n, day, period }. Without a group number the envelope is for the whole competition.
export function envelopePages(list, set) {
  const u = Math.min(set.w / 210, set.h / 297), k = u * MM, W = set.w * MM, H = set.h * MM, mid = W / 2 + set.right * MM, top = H * 64 / 297 + set.down * MM, down = y => top + (y - 64) * k;
  return list.map(x => {
    const ops = [], text = (s, at, y, size, color, o = {}) => ops.push({ t: 'txt', s, x: mid + at * k, y: down(y), size: +(size * u).toFixed(2), bold: true, color, align: 'c', ...o }), line = (from, to, y) => ops.push({ t: 'line', x1: mid + from * k, y1: down(y), x2: mid + to * k, y2: down(y), color: LINE, width: 1.2 * u });
    const fest = ['مهرجان قطر الدولي', 'للصقور والصيد', 'مرمي 2027'], w = fest.map(t => measure(t, 16, true) / MM), gap = 1.6;
    let from = (w.reduce((a, b) => a + b) + gap * 2) / 2; fest.forEach((t, i) => { text(t, from, 64, 16, i === 1 ? GOLD : MAROON, { align: 'r' }); from -= w[i] + gap; });
    const kind = INSIDE[x.inside], ks = small(kind, 116 * MM, 27), side = heavy(kind, ks) / MM / 2 + 6; text(kind, 0, 78.5, ks, GOLD, { heavy: true }); line(-82, -side, 75.3); line(side, 82, 75.3);
    const [lines, size] = nameLines(x.name, 168 * MM, x.n ? 62 : 64, x.n ? 40 : 46), two = lines.length > 1; lines.forEach((t, i) => text(t, 0, (two ? 95 + i * 17 : 101.5) + (x.n ? 0 : 8), size, MAROON, { heavy: true }));
    if (x.n) text(`${x.label} ${x.n}`, 0, two ? 127 : 122, small(`${x.label} ${x.n}`, 168 * MM, 38), INK, { heavy: true });
    ops.push({ t: 'img', id: 'feather', x: mid - 59 * k, y: down(130), w: 118 * k, h: 118 * k / IMAGES.feather[1] });
    text('تاريخ المشاركة', 0, 145, 14, GOLD); text(x.day, 0, 154.8, fit(x.day, 160 * MM, 28), INK); if (x.period) text(x.period, 0, 163.5, 17, MAROON);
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
