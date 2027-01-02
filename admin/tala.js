// The report of who goes through in الطلع, in the form that was approved on 2 January 2027: the table of those who go through, a summary of every
// group, and the same results drawn. Every figure is worked out from the results it is given.
import { Page, start, fit, measure, picture, FRAME, PORTRAIT, MAROON, INK, GREY, GRID, SAND, LINE, LIGHT } from './sheets.js?v=20270102m';

const { side: SIDE, W, body: BODY } = FRAME, RIGHT = SIDE + W, LOW = PORTRAIT[1] - 48, GOLD = '#B8862D', TRACK = '#F0DFBC', CARD = '#FFFDF9', SOFT = '#7A6257', SHEET = '#8A1538';
export const wentWord = n => n === 1 || n > 10 ? 'متأهل' : 'متأهلين';
const sum = (l, k) => l.reduce((n, x) => n + x[k], 0), NONE = 'لم يتأهل أحد', bare = t => t.replace(/^0(?=\d)/, '');
const seconds = t => { const [a, b, c] = t.split(':').map(Number); return a * 60 + b + c / 100; }, clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const share = (a, b) => b ? Math.round(a / b * 100) : 0;
const inARow = l => l.every((x, i) => !i || x.g === l[i - 1].g + 1);

// ---------- drawing: shapes are written in the page's own points
const BIRD = [['M', -15, 1], ['C', -11, -1, -7, -2, -4, -1.5], ['C', 0, -9, 7, -15, 16, -18], ['C', 12, -12, 9, -6, 7, -1.5], ['C', 10, -1, 13, .5, 15, 3], ['C', 11, 4.5, 7, 4.5, 4, 4], ['C', 2, 6, -2, 7, -5, 6], ['C', -9, 9, -14, 11, -19, 11], ['C', -16, 8, -14, 6, -11, 4], ['C', -13, 3.5, -15, 2.5, -15, 1], ['Z']];
const n2 = v => +v.toFixed(2), put = (list, fn) => list.map(([c, ...v]) => c + Array.from({ length: v.length / 2 }, (_, i) => fn(v[i * 2], v[i * 2 + 1]).map(n2).join(' ')).join(' ')).join('');
function falcon(p, x, y, size, color, { turn = 0, flip = false, ahead = 0, down = 0 } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn); p.path(put(BIRD, (a, b) => { const u = (a * size + ahead) * (flip ? -1 : 1), v = b * size + down; return [x + u * c - v * s, y + u * s + v * c]; }), { fill: color });
}
// A part of a circle from its top, with the clock, in short curves.
function arc(cx, cy, r, part) {
  const all = part * 2 * Math.PI, n = Math.max(1, Math.ceil(part * 8)), d = all / n, k = 4 / 3 * Math.tan(d / 4), at = a => [Math.cos(a), Math.sin(a)]; let a = -Math.PI / 2; const [x, y] = at(a), out = [`M${n2(cx + r * x)} ${n2(cy + r * y)}`];
  for (let i = 0; i < n; i++, a += d) { const [c1, s1] = at(a), [c2, s2] = at(a + d); out.push(`C${[cx + r * (c1 - k * s1), cy + r * (s1 + k * c1), cx + r * (c2 + k * s2), cy + r * (s2 - k * c2), cx + r * c2, cy + r * s2].map(n2).join(' ')}`); }
  return out.join('');
}
function ring(p, cx, cy, r, width, part) {
  p.path(arc(cx, cy, r, 1) + 'Z', { stroke: TRACK, width }); if (part > 0) p.path(arc(cx, cy, r, Math.min(1, part)) + (part >= 1 ? 'Z' : ''), { stroke: SHEET, width, round: part < 1 });
}
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function card(p, x, y, w, h, title) { p.rect(x, y, w, h, CARD, GRID, 9); p.text(title, x + w - 12, y + 20.5, { size: fit(title, w - 24, 12.5), color: MAROON, align: 'r' }); }

// ---------- the flights: how long each of those who go through took, the shortest first
const STEP = 39, lanesHigh = n => 66 + n * STEP;
function flights(p, x, y, w, h, list, max, title, empty) {
  card(p, x, y, w, h, title); const x0 = x + w - 14, far = w - 66, step = [30, 60, 120, 300, 600].find(s => max / s <= 6) || 1200, top = Math.ceil(max * 1.1 / step) * step, px = v => x0 - v / top * far, end = y + 56 + STEP * list.length - 10;
  if (!list.length) return p.text(empty, x + w / 2, y + h / 2 + 6, { size: 15, bold: false, color: GREY });
  for (let v = 0; v <= top; v += step) { p.line(px(v), y + 36, px(v), end, '#E6DAC2', .7); p.text(clock(v), px(v), end + 10, { size: 8.5, bold: false, color: SOFT, ltr: true }); }
  list.forEach((r, i) => {
    const mid = y + 62 + i * STEP, e = px(seconds(r.time)), group = `المجموعة ${r.g}`, room = w - 30 - measure(group, 9.5, false);
    p.rect(px(top), mid - 4.5, far, 9, '#F6EEDF', null, 4.5);
    p.rect(e, mid - 4.5, Math.min(12, x0 - e), 9, SHEET, null, 4.5); const from = Math.min(x0, e + 5), parts = Math.max(1, Math.round((x0 - from) / 5));
    for (let k = 0; k < parts; k++) { const a = from + (x0 - from) * k / parts, b = Math.min(x0, from + (x0 - from) * (k + 1) / parts + .4); if (b > a) p.rect(a, mid - 4.5, b - a, 9, mix(SHEET, '#C98A9B', parts > 1 ? k / (parts - 1) : 0)); }
    falcon(p, e - 4, mid + 1, .58, SHEET, { flip: true }); p.text(bare(r.time), e - 20, mid + 4.3, { size: 12.5, heavy: true, color: SHEET, align: 'r', ltr: true });
    p.text(r.name, x0, mid - 13, { size: fit(r.name, room, 10.8), align: 'r' }); p.text(group, x + 11, mid - 13, { size: 9.5, bold: false, color: GREY, align: 'l' });
  });
}
// ---------- the share of the birds that came, of all and of each group
const ringRows = n => Math.ceil(n / 5), ringsHigh = n => 222 + (ringRows(n) - 1) * 74;
function presence(p, x, y, w, h, groups) {
  card(p, x, y, w, h, 'نسبة الحضور'); const here = sum(groups, 'here'), all = sum(groups, 'all'), cx = x + w / 2, cy = y + 80, r = 41, part = all ? here / all : 0;
  p.path(arc(cx, cy, 30, 1) + 'Z', { fill: '#FBF3E2' }); ring(p, cx, cy, r, 11, part);
  if (part > 0 && part < 1) { const a = part * 2 * Math.PI - Math.PI / 2; falcon(p, cx + r * Math.cos(a), cy + r * Math.sin(a), .78, GOLD, { turn: a + Math.PI / 2, ahead: 13, down: 2 }); }
  p.text(`${share(here, all)}%`, cx, cy + 5, { size: 25, heavy: true, color: SHEET, ltr: true }); p.text(`${here} من ${all}`, cx, cy + 18, { size: 9.5, bold: false });
  p.rect(x + 13, y + 136.6, w - 26, .8, '#E3D6BC');
  for (let row = 0; row < ringRows(groups.length); row++) {
    const l = groups.slice(row * 5, row * 5 + 5), gap = 41.2, base = y + 163 + row * 74;
    l.forEach((g, i) => { const c = cx + ((l.length - 1) / 2 - i) * gap, t = `مجموعة ${g.g}`; ring(p, c, base, 15, 4.8, g.all ? g.here / g.all : 0); p.text(`${share(g.here, g.all)}%`, c, base + 3.3, { size: 9, heavy: true, ltr: true }); p.text(t, c, base + 31, { size: fit(t, gap - 4, 8.4, 6), color: MAROON }); p.text(`${g.here} من ${g.all}`, c, base + 43.5, { size: 9.5, bold: false }); });
  }
}

// ---------- the page
const FLOW = [[30, 23.5], [27, 21.5], [24.5, 19.5], [22.5, 18]], EACH = 12, CW = 223, GAP = 8.5;
const flown = m => m.groups.flatMap(g => g.wins.map(w => ({ ...w, g: g.g }))), timed = m => flown(m).filter(x => x.time).sort((a, b) => seconds(a.time) - seconds(b.time));
// The drawings, as blocks that are not divided between two pages.
function blocks(m) {
  const list = timed(m), max = Math.max(30, ...list.map(x => seconds(x.time))), title = 'توقيت المتأهلين، من الأقل إلى الأعلى', high = Math.max(ringsHigh(m.groups.length), lanesHigh(Math.min(EACH, list.length))), out = [];
  out.push({ h: high, draw: (p, y) => { flights(p, SIDE + CW + GAP, y, W - CW - GAP, high, list.slice(0, EACH), max, title, flown(m).length ? 'التوقيت غير مسجل' : NONE); presence(p, SIDE, y, CW, high, m.groups); } });
  for (let i = EACH; i < list.length; i += EACH) { const l = list.slice(i, i + EACH), h = lanesHigh(l.length); out.push({ h, draw: (p, y) => flights(p, SIDE, y, W, h, l, max, title + ' (تابع)') }); }
  return out;
}
export const factsOfTala = m => [[String(flown(m).length), wentWord(flown(m).length)], [String(sum(m.groups, 'here')), 'حضور'], [String(sum(m.groups, 'away')), 'غياب'], ...sum(m.groups, 'out') ? [[sum(m.groups, 'out'), 'مستبعد']] : []];
const qCols = [['م', 8], ['الاسم', 42], ['الحجل', 14], ['التوقيت', 15], ['متأهل من المجموعة', 21]], sCols = out => [['المجموعة', 13], ['الطيور', 12], ['الحضور', 12], ['الغياب', 12], ...out ? [['المستبعد', 12]] : [], ['المتأهل', out ? 39 : 51]];
function lay(m, [tall, low]) {
  const pages = []; let p, y;
  const open = () => {
    const badge = m.groups.length === 1 ? { label: 'المجموعة', n: m.groups[0].g } : inARow(m.groups) ? { label: 'المجموعات', n: ' ' } : { label: 'مجموعات', n: m.groups.length };
    ({ p } = start(PORTRAIT, m.title, [], { badge, facts: factsOfTala(m), date: m.when || '', dateName: 'تاريخ المشاركة' })); y = BODY; p.size = PORTRAIT;
    if (badge.n === ' ') { const at = RIGHT - 56, yy = BODY - 9 - 85.5 + 62, a = String(m.groups[0].g), b = String(m.groups.at(-1).g), s = Math.min(32, fit(`${a} - ${b}`, 64, 32)), d = measure('-', s, true) / 2 + s * .22; p.text('-', at, yy, { size: s, color: '#F6D88F' }); p.text(a, at + d, yy, { size: s, color: '#F6D88F', align: 'l' }); p.text(b, at - d, yy, { size: s, color: '#F6D88F', align: 'r' }); }
    const fy = PORTRAIT[1] - 21; p.text(m.issued, SIDE, fy, { size: 10.5, bold: false, align: 'l' }); p.text('التاريخ:', SIDE + measure(m.issued + ' ', 10.5, false) + 1, fy, { size: 10.5, color: MAROON, align: 'l' });
    pages.push(p);
  };
  const need = h => { if (y + h > LOW) { open(); return true; } return false; };
  const row = (cols, cells, h) => { const total = sum(cols.map(c => ({ w: c[1] })), 'w'); let x = RIGHT + 1.9; cols.forEach(([, w], i) => { const cw = w / total * (W + 3.8); x -= cw; cells[i](x, cw); }); y += h; };
  const head = cols => row(cols, cols.map(([t]) => (x, w) => { p.rect(x + 1.9, y, w - 3.8, 24, LINE, null, 6); p.rect(x + 1.9, y, w - 3.8, 22.5, MAROON, null, 6); p.text(t, x + w / 2, y + 15, { size: fit(t, w - 8, 11.5), color: '#FFFFFF' }); }), 25.5);
  const cell = (t, h, o = {}) => (x, w) => p.cell(x, y, w, h, Array.isArray(t) ? t : [String(t)], { size: fit(Array.isArray(t) ? t.reduce((a, b) => measure(a, 12, true) > measure(b, 12, true) ? a : b, '') : String(t), w - (o.align ? 16 : 8), 12.5), ...o, ...(o.align ? { pad: 8 } : {}) });
  const title = (t, more) => { need(27 + more); y += 8; p.text(t, RIGHT, y + 12, { size: 13.5, color: MAROON, align: 'r' }); p.rect(SIDE, y + 7, W - measure(t, 13.5, true) - 9, 1, LINE); y += 19; };
  open(); head(qCols); const won = flown(m);
  if (!won.length) { p.cell(SIDE - 1.9, y, W + 3.8, tall, NONE, { size: 13, color: GREY }); y += tall; }
  won.forEach((r, i) => { if (need(tall)) head(qCols); row(qCols, [cell(i + 1, tall, { fill: MAROON, border: false, color: '#FFFFFF' }), cell(r.name, tall, { align: 'r' }), cell(r.ring || '--', tall, { ltr: true }), cell(r.time || '--', tall, { fill: SAND, color: MAROON, ltr: true }), cell(r.g, tall)], tall); });
  const out = sum(m.groups, 'out') > 0, cols = sCols(out), figures = g => [g.all, g.here, g.away || '--', ...out ? [g.out || '--'] : []];
  title('ملخص المجموعات', 25.5 + low); head(cols);
  m.groups.forEach((g, i) => { const names = g.wins.map(w => w.name), h = Math.max(low, names.length * 15 + 5); if (need(h + (i === m.groups.length - 1 ? low : 0))) head(cols); row(cols, [cell(g.g, h), ...figures(g).map(v => cell(v, h)), names.length ? cell(names, h, { align: 'r' }) : cell(NONE, h, { align: 'r', bold: false, color: GREY })], h); });
  const last = { fill: MAROON, border: false, color: '#FFFFFF' }; if (need(low)) head(cols);
  row(cols, [cell('المجموع', low, last), ...[sum(m.groups, 'all'), sum(m.groups, 'here'), sum(m.groups, 'away'), ...out ? [sum(m.groups, 'out')] : []].map(v => cell(v, low, last)), cell(won.length ? `${won.length} ${wentWord(won.length)}` : NONE, low, { ...last, align: 'r' })], low);
  const draw = blocks(m); title('النتائج بالرسم', draw[0].h); draw.forEach((b, i) => { if (i) need(b.h + 6); b.draw(p, y); y += b.h + 8; });
  if (pages.length > 1) pages.forEach((q, i) => q.text(`صفحة ${i + 1} من ${pages.length}`, PORTRAIT[0] / 2, PORTRAIT[1] - 21, { size: 10.5, bold: false }));
  return pages;
}
// `m`: title, when (the day of the competition), issued, and the groups: g, all, here, away, out and wins (name, ring, time).
// The rows are as tall as the fewest pages allow.
export function talaPages(m) { const all = FLOW.map(f => lay(m, f)), least = Math.min(...all.map(x => x.length)); return all.find(x => x.length === least); }
// The same for Excel and Word: two tables, and the drawings as pictures under the second.
export function talaTables(m) {
  const won = flown(m), out = sum(m.groups, 'out') > 0, badge = { label: m.badge, n: '' }, facts = factsOfTala(m), cols = (l, get) => l.map(([head, w], i) => ({ head, w, size: 12, ...get[i] })), name = { align: 'r', pad: 5 };
  const first = { title: m.title, tab: 'المتأهلون', badge, facts, date: m.when, dateName: 'تاريخ المشاركة', rows: won, foot: won.length ? `عدد المتأهلين: ${won.length}` : NONE, cols: cols(qCols, [{ get: (r, i) => i + 1 }, { ...name, get: r => r.name }, { ltr: true, get: r => r.ring }, { ltr: true, get: r => r.time }, { get: r => r.g }]) };
  const figures = [{ get: r => r.g }, { get: r => r.all }, { get: r => r.here }, { get: r => r.away || '--' }, ...out ? [{ get: r => r.out || '--' }] : []];
  const second = { title: 'ملخص المجموعات', tab: 'ملخص المجموعات', badge, facts, date: m.when, dateName: 'تاريخ المشاركة', rows: m.groups, foot: `التاريخ: ${m.issued}`, sum: ['المجموع', sum(m.groups, 'all'), sum(m.groups, 'here'), sum(m.groups, 'away'), ...out ? [sum(m.groups, 'out')] : [], won.length ? `${won.length} ${wentWord(won.length)}` : NONE],
    cols: cols(sCols(out), [...figures, { ...name, get: r => r.wins.map(w => w.name).join('\n') || NONE }]), pictures: () => Promise.all(blocks(m).map(b => { const p = new Page([PORTRAIT[0], b.h + 2]); b.draw(p, 1); for (const o of p.ops) if (o.t === 'path') o.dx = -SIDE; else if (o.t === 'line') { o.x1 -= SIDE; o.x2 -= SIDE; } else o.x -= SIDE; return picture(p, W, b.h + 2); })) };
  return won.length ? [first, second] : [second];
}
