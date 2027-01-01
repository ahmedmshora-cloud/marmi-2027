// Labels for the numbered boxes: small ones on an A4 sheet with cutting lines, thirty to a sheet, or one big plate for each sheet. The names of the boxes come with the encrypted data.
import { plural } from './ui.js?v=20270101e';
import { heavy, picture } from './sheets.js?v=20270101e';

const MM = 72 / 25.4, A4 = [595.28, 841.89], MAROON = '#7A1230', CREAM = '#F8E3B4', CUT = '#9A9A9A';
const SMALL = { w: 66, h: 28, left: 6, top: 8.5, across: 3, down: 10 };
export const SIZES = [['label', 'صغير'], ['a5', 'A5'], ['a4', 'A4']];
export const ORDERS = [['same', 'تكرار 1111 2222'], ['turn', 'تسلسل 123456']];
export const FULL = SMALL.across * SMALL.down;
// Every label to print, in its turn: all the copies of a box together, or the whole row of boxes once for each copy.
export const labelList = (picked, order, copies) => order === 'same' ? picked.flatMap(b => Array(copies).fill(b)) : Array.from({ length: copies }, () => picked).flat();
export const labelName = (size, order, copies, picked) => `ليبل الصناديق ${size === 'label' ? 'صغير' : size.toUpperCase()}${copies > 1 ? ` ${order === 'same' ? 'مكرر' : 'متسلسل'} ${plural(copies, '', 'مرتين', 'مرات', 'مرة')}` : ''} مرمي 2027${picked.length === 1 ? ` صندوق ${picked[0].n} ${picked[0].name}` : ''}`;
// The published boxes with what was renamed, added or deleted since. A box keeps its number when another one is deleted.
export function boxList(names, edits) {
  const all = names.map((name, i) => ({ id: `b${i + 1}`, n: i + 1, name })), known = new Set(all.map(b => b.id));
  for (const id of Object.keys(edits)) if (!known.has(id)) all.push({ id });
  return all.map(b => ({ ...b, ...edits[b.id] })).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1));
}
const two = n => String(n).padStart(2, '0');
// The baseline that centres a line of the heavy weight on `y`.
const middle = (y, size) => y + size * .143;
const rounded = (size, width, room) => { const r = width / room; return r > 1 ? size / r : size; };

// One small label with its corner at `x`, `y`.
function card(box, x, y) {
  const name = rounded(22, heavy(box.name, 22), 42 * MM), mid = x + 41.6 * MM;
  return [{ t: 'img', id: 'label', x, y, w: 63 * MM, h: 25 * MM },
    { t: 'txt', s: box.name, x: mid, y: middle(y + 7.5 * MM, name), size: name, heavy: true, color: '#FFFFFF', align: 'c' },
    { t: 'rect', x: mid - 10 * MM, y: y + 13 * MM, w: 20 * MM, h: 10 * MM, fill: CREAM, r: 2.2 * MM },
    { t: 'txt', s: two(box.n), x: mid, y: middle(y + 19.45 * MM, 25), size: 25, heavy: true, color: MAROON, align: 'c', ltr: true }];
}
// A sheet of small labels, filled from the right like the rest of the page.
function small(boxes) {
  const ops = [], [w, h] = A4, line = (x1, y1, x2, y2) => ops.push({ t: 'line', x1, y1, x2, y2, color: CUT, width: .57, dash: [2, 2] });
  for (let i = 0; i <= SMALL.across; i++) { const x = (SMALL.left + i * SMALL.w) * MM; line(x, 0, x, h); }
  for (let i = 0; i <= SMALL.down; i++) { const y = (SMALL.top + i * SMALL.h) * MM; line(0, y, w, y); }
  boxes.forEach((box, i) => ops.push(...card(box, (SMALL.left + (SMALL.across - 1 - i % SMALL.across) * SMALL.w + 1.5) * MM, (SMALL.top + Math.floor(i / SMALL.across) * SMALL.h + 1.5) * MM)));
  return { w, h, ops };
}
function plate(box, k) {
  const mm = x => x * MM * k, name = rounded(120, heavy(box.name, 120), 165 * MM) * k, digits = rounded(180, heavy(two(box.n), 180), 98 * MM) * k, mid = mm(200.5);
  return { w: mm(297), h: mm(210), ops: [{ t: 'img', id: 'plate', x: mm(7), y: mm(7), w: mm(283), h: mm(196) },
    { t: 'txt', s: box.name, x: mid, y: middle(mm(58), name), size: name, heavy: true, color: '#FFFFFF', align: 'c' },
    { t: 'rect', x: mid - mm(56), y: mm(99), w: mm(112), h: mm(72), fill: CREAM, r: mm(14) },
    { t: 'txt', s: two(box.n), x: mid, y: middle(mm(145.5), digits), size: digits, heavy: true, color: MAROON, align: 'c', ltr: true },
    { t: 'txt', s: 'مرمي 2027', x: mid, y: mm(194) - 24 * k * .457, size: 24 * k, bold: true, color: '#FBDF9F', align: 'c' }] };
}
const scale = size => size === 'a5' ? 210 / 297 : 1;
export function labelPages(size, list) {
  if (size !== 'label') { const made = new Map(); return list.map(b => made.get(b) || made.set(b, plate(b, scale(size))).get(b)); }
  return Array.from({ length: Math.ceil(list.length / FULL) }, (_, i) => small(list.slice(i * FULL, (i + 1) * FULL)));
}
// Word and Excel hold each box as a picture. `w` and `h` are its size on paper in millimetres.
export async function labelPicture(size, box) {
  if (size === 'label') return { ...await picture({ ops: card(box, 0, 0) }, 63 * MM, 25 * MM, 4.5, 'image/jpeg'), w: 63, h: 25 };
  const k = scale(size), p = plate(box, k); for (const o of p.ops) { o.x -= 7 * MM * k; o.y -= 7 * MM * k; }
  return { ...await picture(p, 283 * MM * k, 196 * MM * k, 2.4 / k, 'image/jpeg'), w: 283 * k, h: 196 * k };
}
