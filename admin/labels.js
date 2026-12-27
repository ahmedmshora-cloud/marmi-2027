// Labels for the numbered boxes: thirty small ones of the same box on an A4 sheet with cutting lines, or one big plate for each sheet. The names of the boxes come with the admin data.
import { heavy } from './sheets.js?v=20261228d';

const MM = 72 / 25.4, A4 = [595.28, 841.89], MAROON = '#7A1230', CREAM = '#F8E3B4', CUT = '#9A9A9A';
const SMALL = { w: 66, h: 28, left: 6, top: 8.5, across: 3, down: 10 };
export const SIZES = [['label', '30 ليبل في الورقة'], ['a4', 'لوحة A4'], ['a5', 'لوحة A5']];
const FILE = { label: 'ليبل الصناديق كل رقم 30 مرة', a4: 'لوحات الصناديق A4', a5: 'لوحات الصناديق A5' };
export const labelName = (size, picked) => `${FILE[size]} مرمي 2027${picked.length === 1 ? ` صندوق ${picked[0].n} ${picked[0].name}` : ''}`;
const two = n => String(n).padStart(2, '0');
// The baseline that centres a line of the heavy weight on `y`.
const middle = (y, size) => y + size * .143;
const rounded = (size, width, room) => { const r = width / room; return r > 1 ? size / r : size; };

function small(box) {
  const ops = [], [W, H] = A4, mm = x => x * MM, name = rounded(22, heavy(box.name, 22), mm(42));
  for (let i = 0; i <= SMALL.across; i++) { const x = mm(SMALL.left + i * SMALL.w); ops.push({ t: 'line', x1: x, y1: 0, x2: x, y2: H, color: CUT, width: .57, dash: [2, 2] }); }
  for (let i = 0; i <= SMALL.down; i++) { const y = mm(SMALL.top + i * SMALL.h); ops.push({ t: 'line', x1: 0, y1: y, x2: W, y2: y, color: CUT, width: .57, dash: [2, 2] }); }
  for (let i = 0; i < SMALL.across * SMALL.down; i++) {
    const x = SMALL.left + i % SMALL.across * SMALL.w, y = SMALL.top + Math.floor(i / SMALL.across) * SMALL.h, mid = mm(x + 43.1);
    ops.push({ t: 'img', id: 'label', x: mm(x + 1.5), y: mm(y + 1.5), w: mm(63), h: mm(25) },
      { t: 'txt', s: box.name, x: mid, y: middle(mm(y + 9), name), size: name, heavy: true, color: '#FFFFFF', align: 'c' },
      { t: 'rect', x: mid - mm(10), y: mm(y + 14.5), w: mm(20), h: mm(10), fill: CREAM, r: mm(2.2) },
      { t: 'txt', s: two(box.n), x: mid, y: middle(mm(y + 20.95), 25), size: 25, heavy: true, color: MAROON, align: 'c', ltr: true });
  }
  return { w: W, h: H, ops };
}
function plate(box, k) {
  const mm = x => x * MM * k, name = rounded(120, heavy(box.name, 120), 165 * MM) * k, mid = mm(200.5);
  return { w: mm(297), h: mm(210), ops: [{ t: 'img', id: 'plate', x: mm(7), y: mm(7), w: mm(283), h: mm(196) },
    { t: 'txt', s: box.name, x: mid, y: middle(mm(58), name), size: name, heavy: true, color: '#FFFFFF', align: 'c' },
    { t: 'rect', x: mid - mm(56), y: mm(99), w: mm(112), h: mm(72), fill: CREAM, r: mm(14) },
    { t: 'txt', s: two(box.n), x: mid, y: middle(mm(145.5), 180 * k), size: 180 * k, heavy: true, color: MAROON, align: 'c', ltr: true },
    { t: 'txt', s: 'مرمي 2027', x: mid, y: mm(194) - 24 * k * .457, size: 24 * k, bold: true, color: '#FBDF9F', align: 'c' }] };
}
export const labelPages = (size, picked) => picked.map(b => size === 'label' ? small(b) : plate(b, size === 'a5' ? 210 / 297 : 1));
