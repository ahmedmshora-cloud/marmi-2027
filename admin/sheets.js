// One layout for every sheet. It produces positioned pages, which are shown and printed as SVG and written to PDF, so both always match.
export const AGAIN = '#FBEFD2'; // a repeated turn
export const GREEN = '#4C6B3C', LIGHT = '#EEF3E8';
export const INK = '#26161B', MAROON = '#8A1538', SAND = '#F7EBD6', ZEBRA = '#FCF8F1', GRID = '#CDBA94', GREY = '#5B3A30';
const PORTRAIT = [595.28, 841.89], SIDE = 22.5, TOP = 17.25, FOOT = 43, BRAND = 58.5, HERO = 85.5, BODY = TOP + BRAND + 7.5 + HERO + 9; // where the table starts
export const FEST = 'مهرجان قطر الدولي للصقور والصيد', EDITION = '«مرمي 2027» · «النسخة 18»';
const [FEST1, FEST2] = ['مهرجان قطر الدولي', 'للصقور والصيد'];
// Only the box labels use these, so they load with that page and not at the start.
export const LARGE = [['label', 'box-label', 63 / 25], ['plate', 'box-plate', 283 / 196]];
export const IMAGES = Object.fromEntries([['marmi', 'marmi', 1200 / 437], ['band', 'band', 734 / 114], ['wide', 'band-wide', 1062 / 114], ['feather', 'feather', 378 / 27.3], ['section', 'section', 734 / 32], ['green', 'section-green', 734 / 32], ['sand', 'section-sand', 734 / 32], ['gannas', 'gannas-mark', 301 / 201], ...LARGE].map(([id, f, ratio]) => [id, [`admin/img/${f}.png`, ratio]]));

const ctx = document.createElement('canvas').getContext('2d');
const widths = new Map();
export function measure(text, size, bold) {
  const key = (bold ? 'b' : 'r') + text;
  if (!widths.has(key)) { ctx.font = `${bold ? 700 : 400} 100px Tajawal`; widths.set(key, ctx.measureText(text).width / 100); }
  return widths.get(key) * size;
}
export const heavy = (text, size) => { ctx.font = '900 100px Tajawal'; return ctx.measureText(text).width / 100 * size; };
export function wrap(text, width, size, bold) {
  const lines = [];
  for (const part of String(text ?? '').split('\n')) {
    let line = '';
    for (let word of part.split(' ').filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (measure(next, size, bold) <= width) { line = next; continue; }
      if (line) lines.push(line);
      while (measure(word, size, bold) > width) {
        let n = word.length - 1;
        while (n > 1 && measure(word.slice(0, n), size, bold) > width) n--;
        // A ring too long for its column breaks between its letters and its digits where it can, never inside a number that would then be misread.
        for (let i = n; i > n / 2; i--) if (/\d/.test(word[i]) !== /\d/.test(word[i - 1])) { n = i; break; }
        lines.push(word.slice(0, n)); word = word.slice(n);
      }
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines;
}

class Page {
  constructor([w, h]) { this.w = w; this.h = h; this.ops = []; }
  rect(x, y, w, h, fill, stroke, r = 0) { this.ops.push({ t: 'rect', x, y, w, h, fill, stroke, r: Math.min(r, w / 2, h / 2) }); }
  line(x1, y1, x2, y2, color, width) { this.ops.push({ t: 'line', x1, y1, x2, y2, color, width }); }
  // A shape of any form, in the page's own points: `round` gives a line round ends.
  path(d, o) { this.ops.push({ t: 'path', d, ...o }); }
  image(id, x, y, w, h) { this.ops.push({ t: 'img', id, x, y, w, h }); }
  text(s, x, y, o = {}) { if (s) this.ops.push({ t: 'txt', s: String(s), x, y, size: 11, bold: true, color: INK, align: 'c', ...o }); }
  // Every cell is a tile of its own, with a little room around it. Text is centred in it and wraps at its set size.
  cell(x, y, w, h, s, o = {}) {
    const gx = 1.9, gy = Math.min(1.5, h * .06); this.rect(x + gx, y + gy, w - gx * 2, h - gy * 2, o.fill || '#FFFFFF', o.border === false ? null : GRID, Math.min(6, h * .24));
    const size = o.size || 11, bold = o.bold !== false, pad = o.pad ?? 4;
    const lines = Array.isArray(s) ? s : wrap(s, w - pad * 2, size, bold), lh = size * 1.22;
    let ty = y + h / 2 - (lines.length - 1) * lh / 2 + size * 0.31;
    for (const l of lines) { this.text(l, o.align === 'r' ? x + w - pad : o.align === 'l' ? x + pad : x + w / 2, ty, { size, bold, color: o.color || INK, align: o.align || 'c', ltr: o.ltr }); ty += lh; }
  }
}

export const LINE = '#C9A25A'; // gold lines
export const BADGE = MAROON, BADGE_NO = '#FFFFFF';
// The size at which a text stands on one line of width `w`, not under `least`.
const fit = (t, w, size, least = 7) => { while (size > least && measure(t, size, true) > w) size -= .25; return size; };
// The head of a page: the festival's name over the feather, the Marmi logo, and the band with the group, the title and the counts.
function headOf(p, W, title, { badge, facts = [], count, countName = 'العدد', sub, mark }) {
  const right = SIDE + W, px = .75;
  let x = right; for (const [t, c] of [[FEST1, MAROON], [FEST2, '#A8752A']]) { p.text(t, x, TOP + 24, { size: 18.75, color: c, align: 'r' }); x -= measure(t + ' ', 18.75, true); }
  p.image('feather', right - 283.5, TOP + 32, 283.5, 20.5); p.image('marmi', SIDE, TOP + 1, 57 * IMAGES.marmi[1], 57);
  const y = TOP + BRAND + 7.5; p.image(W > PORTRAIT[0] ? 'wide' : 'band', SIDE, y, W, HERO);
  // the edition, on the left
  const ed = SIDE + 61 * px, l = measure('مرمي ', 17, true), m = l + measure('2027', 17, true);
  p.text('مرمي', ed + m / 2, y + 40, { size: 17, color: '#FFFFFF', align: 'r' }); p.text('2027', ed + m / 2 - l, y + 40, { size: 17, color: '#F6D88F', align: 'r' }); p.text('النسخة 18', ed, y + 60, { size: 15, color: '#F6E3B8' });
  // the group, the day or the number of rows, on the right
  const at = right - 56, gold = '#F6D88F', b = badge || (mark ? { label: mark, n: '' } : { label: countName, n: count });
  if (b.n !== '' && b.n != null) { p.text(b.label, at, y + 27, { size: fit(b.label, 100, 13.5), color: '#FFFFFF' }); p.text(b.n, at, y + 64, { size: fit(String(b.n), 78, 40), color: gold }); }
  else {
    const day = b.label.match(/^(\S+) (\d+ \S+) (\d{4})$/), lines = day ? day.slice(1) : wrap(b.label, 92, 15, true), step = lines.length > 2 ? 21 : 23, size = lines.length > 2 ? 15 : 17;
    lines.forEach((t, i) => p.text(t, at + (i ? (i > 1 ? 4 : 2) : 0), y + HERO / 2 + (i - (lines.length - 1) / 2) * step + 5.5, { size: fit(t, 90, size), color: day && i !== 1 ? '#FFFFFF' : gold }));
  }
  // the title, on one line or two, and under it the counts
  const from = SIDE + 183 * px, to = right - 205 * px, mid = (from + to) / 2, room = to - from, wide = room + (facts.length ? 44 * px : 0); let size = fit(title, wide, 22.5, 13.5), lines = [title]; // over the counts the feathers stand further apart
  if (measure(title, size, true) > wide) { size = facts.length ? 14 : 15.5; lines = wrap(title, room, size, true); }
  const top = sub ? HERO / 2 + size * .34 - (lines.length - 1) * size * .6 - 10 : facts.length ? (lines.length > 1 ? 15 : 26) : HERO / 2 + size * .34 - (lines.length - 1) * size * .6;
  lines.forEach((t, i) => p.text(t, mid, y + top + i * size * 1.15, { size, color: '#FFFFFF' }));
  if (sub) p.text(sub, mid, y + top + (lines.length - 1) * size * 1.15 + 22, { size: fit(sub, room, 12.5), color: '#F6E3B8' }); // a line under the title: what the sheet is, when the title itself is a name
  if (facts.length) strip(p, to, y + 37, room, facts);
}
// The number of birds in a light tile, then the repeats and every nationality: the number over its name, on two lines beside it when there are many.
function strip(p, right, y, room, facts) {
  const many = facts.length > 5, few = facts.length < 3, gap = 4.5, h = 38, F = 18.75, f = many ? 10.9 : 12, pill = facts.length > 7 ? 35 : many ? 37 : 0;
  if (facts.length > 7) {
    const rest = facts.slice(1), half = Math.ceil(rest.length / 2); p.rect(right - pill, y, pill, h, '#F6E3B8', null, 7); p.text(facts[0][0], right - pill / 2, y + 17, { size: 15, color: '#7A1130' }); p.text(facts[0][1], right - pill / 2, y + 31, { size: 11, color: '#7A1130' });
    for (const [k, line] of [rest.slice(0, half), rest.slice(half)].entries()) {
      const size = 9.4, w = line.map(([n, t]) => measure(`${n} `, 12, true) + measure(t, size, true)), free = Math.max(2, (room - pill - 4 - w.reduce((a, b) => a + b, 0)) / line.length); let x = right - pill - 4 - free / 2;
      line.forEach(([n, t], i) => { const a = measure(`${n} `, 12, true); p.text(n, x, y + 14 + k * 18, { size: 12, color: '#F9DD96', align: 'r' }); p.text(t, x - a, y + 13.6 + k * 18, { size, color: '#FFFFFF', align: 'r' }); x -= w[i] + free; });
    }
    return;
  }
  const words = facts.map(([n, t]) => Math.max(measure(t, f, true), measure(String(n), F, true)) + 4), spare = many ? (room - pill - gap * facts.length - words.slice(1).reduce((a, b) => a + b, 0)) / (facts.length - 1) : 0;
  const w = facts.map((_, i) => few ? 69 : many ? (i ? words[i] + spare : pill) : (room - gap * (facts.length - 1)) / facts.length); let x = right - (room - w.reduce((a, b) => a + b, 0) - gap * (facts.length - 1)) / 2;
  facts.forEach(([n, t], i) => {
    if (!i) p.rect(x - w[0], y, w[0], h, '#F6E3B8', null, 7.5); else if (i > 1) p.rect(x + gap / 2 - .5, y + 6, 1, h - 11, '#D3A248');
    p.text(n, x - w[i] / 2, y + 19, { size: F, color: i ? '#F9DD96' : '#7A1130' }); p.text(t, x - w[i] / 2, y + 32.6, { size: f, color: i ? '#FFFFFF' : '#7A1130' }); x -= w[i] + gap;
  });
}
// The heading of a block under the table, in the same style as the title bar.
function section(p, x, y, w, h, title, look = 'section') {
  p.image(look, x, y, w, h); p.text(title, x + w / 2, y + h / 2 + h * .19, { size: Math.max(12, h * .55), color: look === 'sand' ? MAROON : '#FFFFFF' });
}
// A label beside an empty field.
function label(p, x, y, w, h, t, o) { p.cell(x, y, w, h, t, { fill: SAND, color: MAROON, ...o }); }
// The figures of the day above the table: a number, its name and a coloured foot.
const TILES = 68;
function tiles(p, y, W, list) {
  const gap = 8, w = (W - gap * (list.length - 1)) / list.length;
  list.forEach(([name, n, color], i) => {
    const x = SIDE + W - (i + 1) * w - i * gap;
    p.rect(x, y, w, 58, ZEBRA, GRID, 8); p.rect(x + 10, y + 53, w - 20, 2.6, color, null, 1.3);
    p.text(n, x + w / 2, y + 27, { size: 22 }); p.text(name, x + w / 2, y + 45, { size: 11 });
  });
}
// No word of a heading is broken: it is written smaller when its column is narrow.
export const headSize = (c, w) => Math.min(...c.head.split(/\s+/).map(t => fit(t, w - 6, c.headSize || 11.5)));
const headHeight = (cols, xs) => Math.max(27, ...cols.map((c, i) => wrap(c.head, xs[i].w - 5, headSize(c, xs[i].w), true).length * 13.5 + 10)) + 1.5;
function start(size, title, cols, footer) {
  const p = new Page(size), W = p.w - SIDE * 2, right = p.w - SIDE; let y = BODY;
  headOf(p, W, title, footer);
  if (footer.tiles) { tiles(p, y, W, footer.tiles); y += TILES; }
  if (footer.lead) y = footer.lead(p, y); // a sheet's own block above its table
  const xs = columns(cols, W + EDGE * 2, right + EDGE), hh = cols.length ? headHeight(cols, xs) : 0;
  cols.forEach((c, i) => { const { x, w } = xs[i]; p.rect(x + EDGE, y, w - EDGE * 2, hh - 1.5, LINE, null, 6); p.rect(x + EDGE, y, w - EDGE * 2, hh - 3, MAROON, null, 6); const s = headSize(c, w), l = wrap(c.head, w - 5, s, true); l.forEach((t, k) => p.text(t, x + w / 2, y + (hh - 3) / 2 + s * .33 + (k - (l.length - 1) / 2) * 13.5, { size: s, color: '#FFFFFF' })); });
  const fy = p.h - 36;
  p.rect(SIDE, fy, W, 1.2, MAROON); p.rect(right - 112, fy - .8, 112, 2.5, '#C08A35', null, 1.2);
  if (footer.date) { const t = `${footer.dateName || 'التاريخ'}:`; p.text(t, right, fy + 15, { size: 10.5, color: MAROON, align: 'r' }); p.text(footer.date, right - measure(`${t} `, 10.5, true) - 1, fy + 15, { size: 10.5, bold: false, align: 'r' }); }
  if (footer.total) p.text(footer.total, SIDE, fy + 15, { size: 10.5, color: MAROON, align: 'l' });
  if (footer.page) p.text(footer.page, p.w / 2, fy + 15, { size: 10.5, bold: false });
  return { p, y: y + hh, xs };
}
const EDGE = 1.9; // the tiles keep this much on each side, so a table is that much wider than what is seen
function columns(cols, W, right) {
  const total = cols.reduce((n, c) => n + c.w, 0); let x = right;
  return cols.map(c => { const w = c.w / total * W; x -= w; return { x, w }; });
}

// Splits the rows over pages. The closing block stays with the last rows.
function paginate(needs, h, room, tail) {
  const pages = [[]]; let used = 0;
  needs.forEach((n, i) => { const rh = Math.max(h, n); if (used + rh > room && pages.at(-1).length) { pages.push([]); used = 0; } pages.at(-1).push(i); used += rh; });
  const sum = list => list.reduce((n, i) => n + Math.max(h, needs[i]), 0);
  if (sum(pages.at(-1)) + tail > room) {
    const last = pages.at(-1), moved = [];
    while (last.length > 1 && sum(last) + tail > room) moved.unshift(last.pop());
    if (!moved.length && last.length) moved.unshift(last.pop());
    if (!last.length) pages.pop();
    // Keep the pages even instead of leaving a stray row beside the closing block.
    pages.push(moved);
  }
  if (pages.length > 1) {
    const each = Math.ceil(needs.length / pages.length), even = [];
    for (let i = 0; i < needs.length; i += each) even.push(needs.map((_, k) => k).slice(i, i + each));
    if (even.length === pages.length && even.every((l, i) => sum(l) + (i === even.length - 1 ? tail : 0) <= room)) return even;
  }
  return pages;
}

// ---------- the chart of a day: one block for each competition; a full bar is everyone in it, so a group of 5 reads as easily as one of 70
// Above, everyone who was entered: present, absent, excluded and not recorded yet. Below, those who went through or won. Every number is written with its name, so it also reads in black and white.
const LOOK = { here: ['حضور', '#6F9C57'], away: ['غياب', '#8A1538'], out: ['مستبعد', '#A79FA2'], blank: ['لم يُسجل', '#FFFFFF'], went: ['متأهل', LINE] };
const CHART = { row: 44, rows: [120, 100, 80, 64, 54, 44], head: 25 + 24 };
const least = rows => Math.max(CHART.row, ...rows.map(r => wrap(r.name, (PORTRAIT[0] - SIDE * 2) * .3 - 12, 12, true).length * 15 + 20)); // a long name stands on two lines
const chartHeight = (n, row = CHART.row) => CHART.head + n * row;
function chart(p, right, y, W, all, rows, row) {
  const left = right - W, names = W * .3, x0 = right - names - 6, big = Math.max(11, Math.min(15, row * .16)), title = Math.max(12, big), step = title * 1.25, full = W - names - 6 - 122 * big / 11;
  section(p, left, y, W, 25, 'الحضور والغياب والمتأهلون في كل مسابقة'); y += 25;
  p.rect(left, y + 1.5, W, 21.5, SAND, GRID, 6); let x = right - 8;
  for (const [k, [t, c]] of Object.entries(LOOK)) {
    if (k !== 'went' && k !== 'here' && k !== 'away' && !all.some(r => r.t[k])) continue;
    const word = k === 'went' ? 'متأهل أو فائز' : t;
    p.rect(x - 11, y + 6.5, 11, 11, c, k === 'blank' ? GREY : null); p.text(word, x - 16, y + 15.8, { size: 11, align: 'r' }); x -= 16 + measure(word, 11, true) + 20;
  }
  p.text('الشريط الكامل = كل طيور المسابقة', left + 8, y + 15.5, { size: 10, bold: false, align: 'l' }); y += 24;
  rows.forEach((r, i) => {
    p.rect(left, y + 1, W, row - 2, i % 2 ? ZEBRA : '#FFFFFF', GRID, 7);
    const mid = y + row / 2, lines = wrap(r.name, names - 12, title, true), base = mid - (lines.length * step - step + 14) / 2 + title * .31, scale = full / Math.max(1, r.t.all);
    lines.forEach((l, k) => p.text(l, right - 7, base + k * step, { size: title, align: 'r' }));
    p.text(`العدد ${r.t.all}${r.when ? ` · ${r.when}` : ''}`, right - 7, base + lines.length * step - 1, { size: title - 2, bold: false, align: 'r', color: GREY });
    const thick = Math.min(34, row * .38), low = Math.min(22, row * .27), top = mid - (thick + low + 4) / 2, under = top + thick + 4;
    const beside = (list, at, by) => p.text(list.join(' · '), at - 6, by + big * .35, { size: big, align: 'r' });
    let at = x0; const out = [];
    for (const k of ['here', 'away', 'out', 'blank']) {
      const n = r.t[k], w = n * scale, text = `${LOOK[k][0]} ${n}`; if (!n && k !== 'away') continue;
      if (n) p.rect(at - w + (w > 4 ? 1.5 : 0), top, w - (w > 4 ? 1.5 : 0), thick, LOOK[k][1], k === 'blank' ? GREY : null, 3);
      if (r.t.blank === r.t.all) { if (k === 'blank') out.push(w > 110 ? '' : 'لم تُسجل النتائج بعد'); if (w > 110) p.text('لم تُسجل النتائج بعد', at - w / 2, top + thick / 2 + big * .35, { size: big, color: GREY }); }
      else if (w > measure(text, big, true) + 8) p.text(text, at - w / 2, top + thick / 2 + big * .35, { size: big, color: k === 'away' ? '#FFFFFF' : INK });
      else out.push(text);
      at -= w;
    }
    beside(out.filter(Boolean), at, top + thick / 2);
    if (r.t.blank === r.t.all) return y += row;
    const n = r.last ? r.won : r.went, w = n * scale;
    if (n) p.rect(x0 - w, under, w, low, LOOK.went[1], null, 3);
    beside([n ? `${r.last ? 'فائز' : 'متأهل'} ${n}` : r.last ? 'لم يُحدد الفائزون بعد' : 'لم يُحدد المتأهلون بعد'], x0 - w, under + low / 2);
    y += row;
  });
}
// The chart by itself, for Excel and Word.
const chartParts = (rows, room, row) => { const each = Math.max(1, Math.floor((room - CHART.head) / row)), n = Math.ceil(rows.length / each), size = Math.ceil(rows.length / n); return Array.from({ length: n }, (_, i) => rows.slice(i * size, (i + 1) * size)); };
export const chartPictures = rows => { const W = PORTRAIT[0] - SIDE * 2; return Promise.all(chartParts(rows, 600, least(rows)).map(part => { const row = Math.max(least(rows), Math.min(100, 300 / part.length)), h = chartHeight(part.length, row) + 2, p = new Page([W, h]); chart(p, W, 0, W, rows, part, row); return picture(p, W, h); })); };
// Under the table while both fit on one page, otherwise on pages of its own before the table.
function withChart(g, base, cols, sums) {
  const n = g.chart.length, make = (extra, below) => listPages({ ...base, tail: 58 + extra, drawTail: (p, y, W, right) => { sums(p, y, W, right); below?.(p, y + 58, W, right); } });
  for (const row of CHART.rows.filter(x => x >= least(g.chart))) {
    const pages = make(chartHeight(n, row) + 6, (p, y, W, right) => chart(p, right - EDGE, y + 4, W - EDGE * 2, g.chart, g.chart, row));
    if (pages.length === 1) return pages;
  }
  const size = PORTRAIT, W = size[0] - SIDE * 2, y = BODY + TILES, room = size[1] - FOOT - y - 6, parts = chartParts(g.chart, room, least(g.chart)), row = Math.min(CHART.rows[0], (room - CHART.head) / parts[0].length);
  return [...parts.map((part, i) => { const s = start(size, g.title, [], { ...base.footer, page: parts.length > 1 ? `الرسم البياني ${i + 1} من ${parts.length}` : '' }); chart(s.p, size[0] - SIDE, y, W, g.chart, part, row); s.p.chart = true; return s.p; }), ...listPages({ ...base, footer: { ...base.footer, tiles: null }, tail: 58, drawTail: sums })];
}

// Whether a text stands whole on one line. A ring that would become too small to read goes on two.
export const isWhole = (c, v, w) => c.whole && (!c.least || measure(String(v ?? ''), c.least, true) <= w - 6 - (c.pad ?? 4));
const p100 = (p, x, y, w, n) => { p.rect(x, y - 3.5, w, 7, '#EADFCB', null, 3.5); if (n) p.rect(x + w * (1 - n), y - 3.5, w * n, 7, GREEN, null, 3.5); };
export function listPages({ title, cols, rows, max = 28, tail = 0, drawTail, footer, size = PORTRAIT, tight = 15.6, onePage = 20, two, split, even, first, more = 0 }) {
  const W = size[0] - SIDE * 2 + EDGE * 2, xs = columns(cols, W, size[0] - SIDE + EDGE);
  const room = size[1] - FOOT - (BODY + headHeight(cols, xs) + (footer.tiles ? TILES : 0));
  const lines = rows.map((r, n) => cols.map((c, i) => c.draw ? [] : isWhole(c, c.get(r, n), xs[i].w) ? [String(c.get(r, n) ?? '')] : wrap(c.get(r, n), xs[i].w - (c.pad ?? 4) * 2, c.size || 11, c.bold !== false)));
  const needs = lines.map(row => Math.max(...row.map((l, i) => cols[i].tall ? cols[i].tall : l.length > 1 ? l.length * (cols[i].size || 11) * 1.22 + 5 : (cols[i].size || 11) * 1.3)));
  const sizes = rows.map((r, n) => cols.map((c, i) => isWhole(c, c.get?.(r, n), xs[i].w) ? fit(lines[n][i][0], xs[i].w - 6 - (c.pad ?? 4), c.size || 11) : c.size)); // a name stays whole on one line: only one longer than its column is written smaller
  // One page while the rows stay easy to write in, then as few pages as the set font size allows, with the rows as tall as those pages take.
  const easy = Math.min(max, onePage);
  let low = easy, count = paginate(needs, low, room, tail).length;
  if (count > 2) { low = tight; count = paginate(needs, low, room, tail).length; }
  let h = max;
  while (h > low && paginate(needs, h, room, tail).length > count) h -= 0.5;
  let plan = paginate(needs, h, room, tail);
  // هدد التحدي: the rows are shared evenly between two pages, as tall as those take, and a third page comes only when they would be too low.
  // `split` asks for that number of pages: evenly, or where the last page also holds the committee's part, with fewer rows there so that all rows stay tall enough to write in.
  if (split && tail > 60) { for (h = max; h > tight && paginate(needs, h, room, tail).length > split; h -= .25); plan = paginate(needs, h, room, tail); }
  else if (two || split) {
    const N = rows.length; plan = null;
    for (let n = split || (N > 18 ? 2 : 1); !plan; n++) for (h = max; h >= tight; h -= .25) {
      const each = Math.ceil(N / n), l = Array.from({ length: n }, (_, k) => rows.map((_, i) => i).slice(k * each, (k + 1) * each)).filter(x => x.length);
      if (l.every((x, k) => x.reduce((a, i) => a + Math.max(h, needs[i]), 0) + (k === l.length - 1 ? tail : 0) <= room)) { plan = l; break; }
    }
  }
  // `even`: the same number of rows on each page, and each page's rows as tall as it takes.
  const tall = plan.map(() => h);
  if (even) {
    const N = rows.length, n = even, each = Math.ceil(N / n); plan = Array.from({ length: n }, (_, k) => rows.map((_, i) => i).slice(k * each, (k + 1) * each)).filter(x => x.length);
    plan.forEach((l, k) => { let x = max; while (x > tight && l.reduce((a, i) => a + Math.max(x, needs[i]), 0) + (k === plan.length - 1 ? tail : 0) > room) x -= .25; tall[k] = x; });
  }
  // `first`: a full first page of that many rows, and the rest on the next with rows of the same height.
  if (first) { plan = [rows.map((_, i) => i).slice(0, first), rows.map((_, i) => i).slice(first)].filter(x => x.length); let x = max; while (x > tight && plan.some((l, k) => l.reduce((a, i) => a + Math.max(x, needs[i]), 0) + (k === plan.length - 1 ? tail : 0) > room)) x -= .25; plan.forEach((_, k) => { tall[k] = x; }); }
  return plan.map((list, k) => {
    const h = tall[k], s = start(size, title, cols, { ...footer, page: plan.length + more > 1 ? `صفحة ${k + 1} من ${plan.length + more}` : '' });
    let y = s.y;
    s.p.rowHeight = h; s.p.list = list;
    for (const i of list) {
      const rh = Math.max(h, needs[i]), fill = rows[i].again ? AGAIN : i % 2 ? ZEBRA : '#FFFFFF';
      cols.forEach((c, j) => {
        const v = c.get?.(rows[i], i), again = rows[i].again, blank = v === '' && !again;
        s.p.cell(s.xs[j].x, y, s.xs[j].w, rh, lines[i][j], { ...c, size: sizes[i][j], fill: again ? fill : c.tile?.(v) || (blank ? '#FFFFFF' : fill), ...(c.tint?.(v) ? { color: c.tint(v) } : {}) });
        if (c.draw === 'bar') {
          const n = c.share(rows[i]), at = s.xs[j], full = at.w - 48;
          p100(s.p, at.x + 6, y + rh / 2, full, n); s.p.text(c.get(rows[i], i), at.x + at.w - 6, y + rh / 2 + 3.6, { size: 11, align: 'r' });
        }
        if (typeof c.draw === 'function') c.draw(s.p, s.xs[j].x, y, s.xs[j].w, rh, rows[i]);
        if (c.draw === 'time') for (const f of [1 / 3, 2 / 3]) s.p.text(':', s.xs[j].x + s.xs[j].w * f, y + rh / 2 + 4, { size: 12, color: GREY });
      });
      y += rh;
    }
    if (k === plan.length - 1 && drawTail) drawTail(s.p, y, W, size[0] - SIDE + EDGE);
    return s.p;
  });
}

// ---------- what each sheet holds
const chipLines = r => (r.c || '').split(/\s*[\/-]\s*/).filter(Boolean).join('\n');
const tile = () => '#F7EBD6', order = { head: 'الترتيب', w: 8, pad: 1, size: 12, color: '#7A1130', tile, get: (r, i) => r.pos ?? i + 1 };
const person = (o, w, head) => ({ head, w, size: 12, align: 'r', pad: 7, whole: true, get: r => r.n + (r.fee && o.fees ? ' (رسوم)' : '') });
const ring = w => ({ head: 'الحجل', w, size: 11.5, ltr: true, whole: true, least: 9, get: r => r.r });
const chip = (w, head = 'الشريحة') => ({ head, w, size: 10, pad: 2, ltr: true, get: chipLines });
const saluki = [{ head: 'اسم السلوقي', w: 14, size: 12, get: r => r.b }, { head: 'الجنس', w: 8, size: 11, bold: false, get: r => r.x }, { head: 'اللون', w: 10, size: 11, bold: false, get: r => r.l }];

export function sheetColumns(kind, type, o) {
  if (o.cols) return o.cols;
  if (kind === 'saluki') return [order, person(o, 36, 'اسم المشارك'), ...saluki, chip(20, 'رقم الشريحة')];
  if (kind === 'hadad') {
    const big = { ...order, w: 8.1, size: 14.25, get: (r, i) => r.pos ?? i + 1 }, name = w => ({ ...person(o, w, 'اسم المشارك'), size: 14.25 }), no = { ...chip(19.2), size: 12, pad: 1 }, qatari = v => /^قطر/.test(v);
    if (type === 'taf' && special(kind, o)) return [{ ...big, head: 'م', w: 6.4 }, name(49.4), no, { head: 'الحمام', w: 12.5, get: () => '' }, { head: 'الحكم 1', w: 12.5, get: () => '' }];
    return type === 'taf' ? [order, person(o, 46, 'الاسم'), chip(22), { head: 'التوقيت', w: 14, draw: 'time' }, { head: 'ملاحظات', w: 12, get: () => '' }] : [big, name(52), no, { head: 'الجنسية', w: 10, size: 11.6, pad: 1, color: GREY, get: r => r.nat || '', tile: v => v && !qatari(v) ? '#F5E0B4' : '', tint: v => v && !qatari(v) ? '#7A1130' : '' }, { head: 'ملاحظات', w: 10.7, size: 9.4, pad: 1, get: r => r.again ? `إعادة من\nالمجموعة ${r.from}` : '' }];
  }
  const tala = kind === 'tala';
  if (type === 'taf') return [order, person(o, tala ? 38 : 36, 'الاسم'), ring(tala ? 13 : 22), chip(16), { head: 'التوقيت', w: 12, draw: 'time' }, { head: 'ملاحظات', w: tala ? 12 : 9, get: () => '' }];
  return [order, person(o, tala ? 39 : 36, 'اسم المشارك'), ring(tala ? 14 : 25), chip(17), { head: 'اسم الطير', w: tala ? 20 : 15, size: 11.5, get: r => r.b }];
}
export const COMMITTEE = { tala: 'الطلع', dawo: 'الدعو', saluki: 'السلوقي', hadad: 'هدد التحدي' };
const PLACES = ['المركز الأول', 'المركز الثاني', 'المركز الثالث'];
export function resultRows(o) {
  if (o.stage === 'final') return { head: 'الفائزون', rows: PLACES, first: 'المركز' };
  if (!o.qualify) return null;
  return o.qualify === 1 ? { head: 'نتيجة المجموعة', rows: ['المتأهل'], first: '' } : { head: 'المتأهلون', rows: Array.from({ length: o.qualify }, (_, i) => String(i + 1)), first: 'م' };
}
export const resultSecond = kind => ({ saluki: 'اسم السلوقي', hadad: 'الشريحة' })[kind] || 'الحجل';

// The report of a هدد التحدي group, on a page of its own after its تفريغ.
export const HADAD = { through: 8, again: 6 };
export const special = (kind, o) => kind === 'hadad' && o.stage !== 'final';
function hadadReport(g, footer, page) {
  const { p } = start(PORTRAIT, g.title.replace('كشف تفريغ', 'تقرير'), [], { ...footer, page }), W = PORTRAIT[0] - SIDE * 2, right = PORTRAIT[0] - SIDE, edge = GRID; let y = BODY;
  const third = (W - 18) / 3;
  ['عدد الحضور', 'عدد الغياب', 'الإجمالي'].forEach((t, i) => { const x = right - third - i * (third + 9); p.rect(x, y, third, 39, '#FFFFFF', edge, 9); p.rect(x + third - 88, y, 88, 39, SAND, edge, 9); p.text(t, x + third - 44, y + 24, { size: 13.5, color: MAROON }); });
  y += 50;
  const block = (title, look, n, color, body) => {
    const rows = Math.ceil(n / 2), h = 27 + 8 + rows * 34.5 + 2, half = (W - 25) / 2; p.rect(right - W, y, W, h, '#FFFFFF', edge, 10); section(p, right - W, y, W, 27, title, look);
    for (let i = 0; i < n; i++) { const x = i % 2 ? right - W + 8 : right - 8 - half, top = y + 35 + Math.floor(i / 2) * 34.5; p.rect(x, top, half, 28.5, body, look === 'green' ? '#94B07F' : edge, 7); p.rect(x + half - 32, top, 32, 28.5, color, null, 7); p.text(i + 1, x + half - 16, top + 19.4, { size: 15, color: '#FFFFFF' }); }
    y += h + 11;
  };
  block('المتأهلون', 'section', HADAD.through, MAROON, '#FDF8EF'); block('الإعادات', 'green', HADAD.again, GREEN, '#F3F8EF');
  const sign = 50, h = p.h - FOOT - 8 - y - sign - 11; p.rect(right - W, y, W, h, '#FFFFFF', edge, 10); section(p, right - W, y, W, 27, 'ملاحظات', 'sand'); y += h + 11;
  p.rect(right - W, y, W, sign, '#FFFFFF', edge, 9); p.rect(right - 202, y, 202, sign, SAND, edge, 9); p.text('يعتمد رئيس لجنة هدد التحدي', right - 101, y + 30, { size: 13.5, color: MAROON });
  p.report = true; p.list = []; return p;
}
// `side`: the title of the committee's notes stands beside their box instead of above it, which leaves the rows more height.
export function tafTail(kind, o, low, side) {
  const res = resultRows(o), rh = res && res.rows.length > 4 ? 26 : res && res.rows.length === 4 ? 30 : 42, gap = low ? 7 : 12, notes = low ? 46 : 79; // `low`: a long list keeps to two pages
  const line = side ? 34 : 36, box = 48, height = side ? 10 + line + 8 + box : (res ? gap + 25 + 23 + rh * res.rows.length : 0) + gap + 36 + gap + 26 + notes;
  return { height, draw(p, y, W, right) {
    if (res && !side) {
      y += gap; section(p, right - W + EDGE, y, W - EDGE * 2, 25, res.head); y += 26;
      const w = [W * .18, W * .5, W * .32], x = [right - w[0], right - w[0] - w[1], right - W];
      [res.first, 'الاسم', resultSecond(kind)].forEach((t, i) => p.cell(x[i], y, w[i], 23, t, { fill: SAND, color: MAROON })); y += 23;
      for (const r of res.rows) { p.cell(x[0], y, w[0], rh, r, { fill: BADGE, color: BADGE_NO, border: false, size: 12 }); p.cell(x[1], y, w[1], rh, ''); p.cell(x[2], y, w[2], rh, ''); y += rh; }
    }
    y += side ? 10 : gap; let x = right;
    for (const [t, f] of [['عدد الحضور', .12], ['', .1], ['عدد الغياب', .12], ['', .1], [`اعتماد رئيس لجنة ${COMMITTEE[kind]}`, .26], ['', .3]]) { const w = W * f; x -= w; if (t) label(p, x, y, w, line, t, { pad: 2 }); else p.cell(x, y, w, line, '', { fill: '#FFFFFF' }); }
    if (side) { y += line + 8; const w = W * .22; label(p, right - w, y, w, box, 'ملاحظات اللجنة', { pad: 2 }); p.cell(right - W, y, W - w, box, '', { fill: '#FFFFFF' }); return; }
    y += 36 + gap; section(p, right - W + EDGE, y, W - EDGE * 2, 25, 'ملاحظات اللجنة'); p.cell(right - W, y + 26, W, notes, '');
  } };
}
// The total counts every turn on the sheet, the repeats too, and then says how many of them are repeats.
export const countText = (noun, g, unit = '') => { const again = g.rows.filter(r => r.again).length; return `${noun}: ${g.rows.length}${unit}${again ? `، منها ${again} إعادة` : ''}`; };
// The number of birds stands in the footer of a هدد التحدي تفريغ sheet.
export const totalOf = (kind, type, g, o) => special(kind, o) && !o.cols && !g.cols ? countText('المجموع', g, ' طير') : '';
// What stands under the title: the number of birds with the repeats, then every nationality on a names sheet, or how many of them are repeats on another. The footer always says the repeats.
function factsOf(kind, type, g, o) {
  if (g.facts) return g.facts;
  if (o.cols || g.cols) return [];
  const again = g.rows.filter(r => r.again).length, nats = type === 'names' ? [...g.rows.reduce((m, r) => r.nat ? m.set(r.nat, (m.get(r.nat) || 0) + 1) : m, new Map())].sort((a, b) => b[1] - a[1]) : [];
  if (!g.badge && !nats.length) return [];
  return [[g.rows.length, kind === 'saluki' ? 'سلوقي' : 'طير'], ...(again && !nats.length ? [[again, 'منها إعادة']] : []), ...nats.map(([t, n]) => [n, t])];
}
export function sheetPages(kind, type, groups, o) {
  return groups.flatMap((g, at) => {
    // Groups of several competitions may share one file; each then brings its own kind and settings.
    if (g.o) ({ kind, o } = g);
    const cols = g.cols || sheetColumns(kind, type, o);
    const mark = pages => { for (const p of pages) p.group = at; return pages; };
    const base = { title: g.title, cols, rows: g.rows, footer: { badge: g.badge, mark: g.mark, count: g.rows.length, facts: factsOf(kind, type, g, o), tiles: g.tiles, date: g.date ?? o.date, dateName: g.dateName, total: totalOf(kind, type, g, o) }, split: g.split, even: g.even, first: g.first, max: o.cols ? 34 : g.even || g.first ? type === 'taf' ? 34 : 32 : kind === 'tala' ? 42 : type === 'taf' ? 42 : 28 };
    if (kind === 'hadad' && !o.cols && !g.cols && special(kind, o)) {
      const taf = type === 'taf', pages = listPages({ ...base, two: true, max: 32, tight: 25.5, more: taf ? 1 : 0 });
      return mark(taf ? [...pages, hadadReport(g, base.footer, `صفحة ${pages.length + 1} من ${pages.length + 1}`)] : pages);
    }
    if (type === 'taf' && (g.even || g.first)) { const t = tafTail(kind, o, false, !!g.even); return mark(listPages({ ...base, tail: t.height, drawTail: t.draw })); }
    if (type === 'taf') {
      const make = (low, more) => { const t = tafTail(kind, o, low); return listPages({ ...base, tail: t.height, drawTail: t.draw, ...more }); };
      let pages = make(); if (pages.length > 2 && !g.split) { const two = make(true, { tight: 14.4 }); if (two.length < pages.length) pages = two; }
      return mark(pages);
    }
    // A last row with the totals, for the day's report.
    if (g.sum) { const sums = (p, y, W, right) => { columns(cols, W, right).forEach((x, i) => p.cell(x.x, y, x.w, 34, g.sum[i], { fill: MAROON, border: false, color: '#FFFFFF', size: 13, align: cols[i].align, pad: cols[i].pad })); p.text(g.foot, right, y + 50, { size: 11, align: 'r' }); }; return mark(g.chart ? withChart(g, base, cols, sums) : listPages({ ...base, tail: 58, drawTail: sums })); }
    // A هدد التحدي group of 35 or 36 names stays on one page.
    return mark(listPages({ ...base, ...(g.onePage || kind === 'hadad' && !o.cols ? { onePage: g.onePage || 15.6 } : {}), tail: 20, drawTail: (p, y, W, right) => p.text(g.foot ?? countText(o.noun, g), right, y + 15, { size: 11, align: 'r' }) }));
  });
}
// ---------- the undertaking a team's manager signs for the society, filled in or left empty to be written by hand
// Its words are those of the society's own form. `x`: t, o, id, p, sort; `date` is written as day / month / year.
export function teamForm(x = {}, date = '') {
  const p = new Page(PORTRAIT), W = p.w - 88, right = p.w - 44, left = 44, mid = p.w / 2, gold = '#C08A35', name = String(x.t || '').replace(/^فريق\s+/, '');
  p.rect(18, 16, p.w - 36, p.h - 32, '#FFFFFF', LINE, 12); p.rect(22, 20, p.w - 44, p.h - 40, null, GRID, 9);
  p.image('gannas', mid - 63, 34, 126, 126 / IMAGES.gannas[1]);
  p.text('التاريخ:', left + 128, 62, { size: 13, color: MAROON, align: 'r' }); p.text(date || '..... / ..... / 20.....', left + 44, 62, { size: 13, bold: !!date, ltr: true });
  p.image('section', left, 130, W, 36); p.text('طلب تسجيل فريق وتعهد المسؤول', mid, 154, { size: 18.5, color: '#FFFFFF' });
  p.text('السادة / جمعية القناص القطرية', right, 200, { size: 16.5, align: 'r' }); p.text('المحترمين', left + 20, 200, { size: 16.5, align: 'l' });
  p.text('السلام عليكم ورحمة الله وبركاته', right, 225, { size: 13.5, bold: false, align: 'r' });
  p.rect(left, 242, W, 50, SAND, LINE, 10); p.text('اسم الفريق', right - 48, 273, { size: 14, color: MAROON }); p.rect(right - 98, 250, 1, 34, LINE);
  if (name) p.text(name, left + (W - 98) / 2, 275, { size: fit(name, W - 130, 23, 12), color: MAROON }); else p.text('.'.repeat(78), left + (W - 98) / 2, 275, { size: 13, bold: false, color: GREY });
  // Every word is placed by itself, so that a line fills its width; a name in Latin letters is one word.
  const say = t => t.split(' ').map(s => ({ s })), put = (v, dots) => !v ? [{ s: '.'.repeat(dots) }] : /[\u0621-\u064a]/.test(v) ? v.split(' ').map(s => ({ s, bold: true })) : [{ s: v, bold: true, ltr: true }], size = 15, step = 29;
  const birds = x.sort || 'الطيور', words = [...say('أقر أنا الموقع أدناه السيد /'), ...put(x.o, 74), ...say('بأنني المسؤول الرسمي عن فريق'), ...put(name, 42), ...say(`وبأن ${birds} المسجلة جميعًا باسم الفريق تكون من ضمن مسؤوليتي، وأنه في حال الفوز فإن الجوائز تصرف باسمي الشخصي وذلك عن طريق حوالة بنكية على الحساب الخاص بي، وأتعهد بتحمل كامل المسؤولية تجاه أي تصرف أو أمر أو ضرر يصدر من قبلي أو من قبل أحد أعضاء الفريق.`)].map(w => ({ ...w, w: measure(w.s, size, !!w.bold) })), gap = measure('ا ا', size, false) - 2 * measure('ا', size, false), lines = [[]];
  for (const w of words) { const l = lines.at(-1), used = l.reduce((n, a) => n + a.w + gap, 0); if (l.length && used + w.w > W) lines.push([w]); else l.push(w); }
  let y = 326; lines.forEach((l, i) => { const free = W - l.reduce((n, a) => n + a.w, 0), g = i < lines.length - 1 && l.length > 1 ? Math.min(free / (l.length - 1), gap * 3.2) : gap; let at = right; for (const w of l) { p.text(w.s, at, y, { size, bold: !!w.bold, align: 'r', ltr: w.ltr, color: w.bold ? MAROON : INK }); at -= w.w + g; } y += step; });
  y += 4; p.text('وتفضلوا بقبول وافر الاحترام', mid, y, { size: 15.5 }); y += 20;
  const row = (t, v, h, o = {}) => { p.rect(left, y, W, h, '#FFFFFF', GRID, 8); p.rect(right - 118, y, 118, h, SAND, GRID, 8); p.text(t, right - 59, y + h / 2 + 5, { size: 14, color: MAROON }); if (v) p.text(v, right - 132, y + h / 2 + 5.5, { size: fit(v, W - 150, 16, 10), align: 'r', ...o }); y += h + 5; };
  row('الاسم', x.o, 35, x.o && !/[\u0621-\u064a]/.test(x.o) ? { ltr: true } : {}); row('الرقم الشخصي', x.id, 35, { ltr: true }); row('الجوال', x.p, 35, { ltr: true }); row('التوقيع', '', 46);
  y += 5; const H = p.h - 34 - y; p.rect(left, y, W, H, ZEBRA, LINE, 10); p.image('sand', left, y, W, 25); p.text('اعتماد إدارة الجمعية', mid, y + 17.5, { size: 14, color: MAROON });
  const line = (t, at, to, base) => { p.text(t, at, base, { size: 13, align: 'r' }); const from = at - measure(t, 13, true) - 6; p.line(to, base + 2, from, base + 2, GREY, .6); };
  let c = y + 48; for (const [t, at] of [['لا مانع', right - 14], ['غير موافق', right - 100]]) { p.rect(at - 14, c - 11, 14, 14, '#FFFFFF', GREY, 3); p.text(t, at - 20, c, { size: 13, align: 'r' }); }
  line('التاريخ:', left + 190, left + 14, c); c += 34; line('الاسم:', right - 14, mid + 14, c); line('التوقيع والختم:', mid - 2, left + 14, c);
  p.group = 0; p.list = []; return p;
}

// ---------- a request to move birds from a seller to a buyer, to be signed by both and by the committee
// `x`: day and issued (written dates), noun, from and to ({ name, id, p, nat }), birds ({ where: lines, chip, ring }). What is not known is left as a line to write on.
const EACH = 5;
export function transferForm(x) {
  const n = Math.max(1, Math.ceil(x.birds.length / EACH)), many = x.birds.length > 1, saluki = x.noun === 'سلوقي';
  return Array.from({ length: n }, (_, k) => {
    const { p } = start(PORTRAIT, 'طلب نقل ملكية', [], { badge: { label: x.day, n: '' }, date: x.issued, page: n > 1 ? `صفحة ${k + 1} من ${n}` : '' }), W = p.w - SIDE * 2, right = p.w - SIDE, mid = p.w / 2, list = x.birds.slice(k * EACH, (k + 1) * EACH), roomy = list.length < 4;
    const dots = (from, to, y) => p.line(to, y, from, y, GREY, .6), gap = 10, half = (W - gap) / 2; let y = BODY;
    section(p, SIDE, y, W, 25, saluki ? 'بيانات السلوقي' : many ? 'بيانات الطيور' : 'بيانات الطير'); y += 28;
    const cols = [['م', 6], ['المسابقة والترتيب في القرعة', 46], ['الشريحة', 26], ['الحجل', 22]], at = columns(cols.map(([head, w]) => ({ head, w })), W + EDGE * 2, right + EDGE);
    cols.forEach(([t], i) => p.cell(at[i].x, y, at[i].w, 25, t, { fill: SAND, color: MAROON, size: 12 })); y += 25;
    list.forEach((b, i) => {
      const cells = [String(k * EACH + i + 1), b.where.join('\n'), b.chip.split(' / ').join('\n'), b.ring], size = [12, 12, 12, 12], lines = cells.map((t, j) => wrap(t, at[j].w - 8, size[j], true)), h = Math.max(roomy ? 36 : 29, ...lines.map(l => l.length * 14.7 + 6));
      cells.forEach((_, j) => p.cell(at[j].x, y, at[j].w, h, lines[j], { size: size[j], ltr: j > 1, fill: i % 2 ? ZEBRA : '#FFFFFF' })); y += h;
    });
    y += 9;
    // The two parties beside each other: the seller on the right, the buyer on the left.
    const rows = [['الاسم', 'name'], ['الرقم الشخصي', 'id'], ['الجوال', 'p'], ['الجنسية', 'nat']], rh = roomy ? 33 : 28, sides = [['البائع (المالك السابق)', x.from, right - half], ['المشتري (المالك الجديد)', x.to, SIDE]];
    for (const [t, who, left] of sides) {
      section(p, left, y, half, 25, t, t.startsWith('البائع') ? 'section' : 'green');
      rows.forEach(([name, key], i) => { const top = y + 28 + i * rh, v = who[key] || '', ltr = !/[\u0621-\u064a]/.test(v), room = half - 106; label(p, left + half - 92, top, 92 + EDGE, rh, name, { size: 11.5 }); p.cell(left - EDGE, top, half - 92 + EDGE * 2, rh, v ? [v] : [], { size: v ? fit(v, room, i ? 13 : 13.5, 8) : 12, ltr, color: i ? INK : MAROON }); if (!v) dots(left + half - 106, left + 12, top + rh * .72); });
    }
    y += 28 + rows.length * rh + (roomy ? 18 : 14);
    const what = saluki ? 'السلوقي المبين' : many ? 'الطيور المبينة' : 'الطير المبين', said = `نقر نحن الموقعين أدناه بصحة البيانات المذكورة، وبموافقتنا على نقل ملكية ${what} في هذا الطلب من البائع إلى المشتري بتاريخ ${x.day}، ولا يتغير المكان في القرعة.`;
    for (const t of wrap(said, W - 8, 13, false)) { p.text(t, right - 4, y + 4, { size: 13, bold: false, align: 'r' }); y += 20; }
    y += 1; const sh = roomy ? 70 : 60;
    for (const [t,, left] of sides) { p.rect(left, y, half, sh, '#FFFFFF', LINE, 8); p.text(`توقيع ${t.split(' ')[0]}`, left + half / 2, y + 18, { size: 13, color: MAROON }); dots(left + half - 34, left + 34, y + sh - 15); }
    y += sh + 9; const H = p.h - 46 - y; p.rect(SIDE, y, W, H, ZEBRA, LINE, 10); section(p, SIDE, y, W, 25, 'اعتماد اللجنة', 'sand');
    const line = (t, from, to, base) => { p.text(t, from, base, { size: 13, align: 'r' }); dots(from - measure(t, 13, true) - 6, to, base + 2); }, step = Math.min(38, (H - 25) / 3.2); let c = y + 25 + step * .78;
    for (const [t, r] of [['موافق', right - 14], ['غير موافق', right - 90]]) { p.rect(r - 14, c - 11, 14, 14, '#FFFFFF', GREY, 3); p.text(t, r - 20, c, { size: 13, align: 'r' }); }
    line('التاريخ:', SIDE + 190, SIDE + 14, c); c += step; line('ملاحظات:', right - 14, SIDE + 14, c); c += step; line('الاسم:', right - 14, mid + 14, c); line('التوقيع والختم:', mid - 2, SIDE + 14, c);
    p.group = 0; p.list = []; return p;
  });
}

export function dataPages(title, heads, rows, o) {
  const size = [PORTRAIT[1], PORTRAIT[0]];
  const cols = heads.map((head, i) => {
    const longest = Math.max(6, ...rows.map(r => Math.min(String(r[i] ?? '').length, 26)));
    return { head, headSize: 8, w: longest + 1.5, size: 8, pad: 2, bold: false, ltr: /^[\x00-\x7f\s]*$/.test(rows.map(r => r[i]).join('')), get: r => r[i] };
  });
  return listPages({ title, cols, rows, max: 18, tight: 13, size, footer: { date: o.date, count: rows.length } });
}

// ---------- screen and print
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f = n => +n.toFixed(2);
export function toSvg(p) {
  const out = p.ops.map(o => {
    if (o.t === 'rect') return `<rect x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width=".7"` : ''}${o.r ? ` rx="${f(o.r)}"` : ''}/>`;
    if (o.t === 'line') return `<path d="M${f(o.x1)} ${f(o.y1)}L${f(o.x2)} ${f(o.y2)}" stroke="${o.color}" stroke-width="${o.width}"${o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : ''}/>`;
    if (o.t === 'path') return `<path d="${o.d}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.width}"${o.round ? ' stroke-linecap="round"' : ''}` : ''}/>`;
    if (o.t === 'img') return `<image href="${IMAGES[o.id][0]}" x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}" preserveAspectRatio="none"/>`;
    const dir = o.ltr ? 'ltr' : 'rtl', anchor = o.align === 'c' ? 'middle' : (o.align === 'r') === (dir === 'rtl') ? 'start' : 'end';
    return `<text x="${f(o.x)}" y="${f(o.y)}" font-size="${o.size}" font-weight="${o.heavy ? 900 : o.bold ? 700 : 400}" fill="${o.color}" direction="${dir}" text-anchor="${anchor}">${esc(o.s)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${p.w} ${p.h}" font-family="Tajawal">${out.join('')}</svg>`;
}

// ---------- pictures of the title bar and the block headings, for Excel and Word
const loaded = new Map(), load = id => { if (!loaded.has(id)) loaded.set(id, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(IMAGES[id][0], document.baseURI); })); return loaded.get(id); };
export async function picture(p, w, h, k = 2.6, type = 'image/png') {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); c.scale(k, k); if (type === 'image/jpeg') { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); }
  for (const o of p.ops) {
    if (o.t === 'img') {
      const i = await load(o.id), s = i.naturalHeight / o.h, cap = Math.min(110, o.w / 2 - 1);
      // The ends of a heading keep their shape and only the middle is stretched.
      if (!['section', 'green', 'sand'].includes(o.id)) c.drawImage(i, o.x, o.y, o.w, o.h);
      else { const n = i.naturalWidth, e = cap * s; c.drawImage(i, 0, 0, e, i.naturalHeight, o.x, o.y, cap, o.h); c.drawImage(i, e, 0, n - 2 * e, i.naturalHeight, o.x + cap - .2, o.y, o.w - 2 * cap + .4, o.h); c.drawImage(i, n - e, 0, e, i.naturalHeight, o.x + o.w - cap, o.y, cap, o.h); }
    } else if (o.t === 'rect') { c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, o.r || 0); if (o.fill) { c.fillStyle = o.fill; c.fill(); } if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = .7; c.stroke(); } }
    else if (o.t === 'path') { const d = new Path2D(o.d); c.save(); c.translate(o.dx || 0, 0); if (o.fill) { c.fillStyle = o.fill; c.fill(d); } if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.width; c.lineCap = o.round ? 'round' : 'butt'; c.stroke(d); } c.restore(); }
    else if (o.t === 'line') { c.strokeStyle = o.color; c.lineWidth = o.width; c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke(); }
    else if (o.t === 'txt') { c.font = `${o.heavy ? 900 : o.bold ? 700 : 400} ${o.size}px Tajawal`; c.fillStyle = o.color; c.direction = o.ltr ? 'ltr' : 'rtl'; c.textAlign = o.align === 'r' ? 'right' : o.align === 'l' ? 'left' : 'center'; c.fillText(o.s, o.x, o.y); }
  }
  const blob = await new Promise(ok => canvas.toBlob(ok, type, .92));
  return { data: await blob.arrayBuffer(), w, h };
}
// The whole head of a page, `w` wide on paper, as one picture: Excel and Word show it above the table.
export const HEAD = BRAND + 7.5 + HERO + 3;
export const headPicture = (title, facts, w = PORTRAIT[0] - SIDE * 2) => { const p = new Page([w, HEAD]); headOf(p, w, title, facts); for (const o of p.ops) { o.x -= SIDE; o.y -= TOP; } return picture(p, w, HEAD); };
export { factsOf, fit, PORTRAIT, Page, start };
export const FRAME = { size: PORTRAIT, side: SIDE, W: PORTRAIT[0] - SIDE * 2, body: BODY, foot: PORTRAIT[1] - FOOT };
export const sectionPicture = (title, look, h = 25, w = PORTRAIT[0] - SIDE * 2) => { const p = new Page([w, h]); section(p, 0, 0, w, h, title, look); return picture(p, w, h); };

// ---------- PDF
const AR = /[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/, LAT = /[A-Za-z0-9\u00c0-\u024f]/, LETTER = /[\u0620-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/, SWAP = { '(': ')', ')': '(', '[': ']', ']': '[', '«': '»', '»': '«', '<': '>', '>': '<' };
export function visualRuns(text, ltr) {
  const chars = [...text], base = ltr ? 'L' : 'R', kind = chars.map(c => AR.test(c) ? 'R' : LAT.test(c) ? 'L' : 'N');
  for (let i = 0; i < kind.length; i++) if (kind[i] === 'N') {
    let j = i; while (j < kind.length && kind[j] === 'N') j++;
    const before = i ? kind[i - 1] : base, after = j < kind.length ? kind[j] : base;
    kind.fill(before === after ? before : base, i, j); i = j - 1;
  }
  const runs = [];
  chars.forEach((c, i) => { if (runs.length && runs.at(-1).k === kind[i]) runs.at(-1).s += c; else runs.push({ k: kind[i], s: c }); });
  for (const r of runs) if (r.k === 'R') { r.s = r.s.replace(/[()[\]«»<>]/g, c => SWAP[c]); if (!LETTER.test(r.s)) r.s = [...r.s].reverse().join(''); }
  return ltr ? runs : runs.reverse();
}
export async function toPdf(pages, { PDFLib, fontkit, title }) {
  const { PDFDocument, rgb } = PDFLib, doc = await PDFDocument.create();
  doc.registerFontkit(fontkit); doc.setTitle(title); doc.setLanguage('ar'); doc.catalog.getOrCreateViewerPreferences().setReadingDirection('R2L'); // pages side by side start from the right
  const get = async u => (await fetch(new URL(u, document.baseURI))).arrayBuffer();
  const used = [...new Set(pages.flatMap(p => p.ops.filter(o => o.t === 'img').map(o => o.id)))], dark = pages.some(p => p.ops.some(o => o.heavy)), [reg, bold, black, ...files] = await Promise.all([get('admin/fonts/Tajawal-Regular.ttf'), get('admin/fonts/Tajawal-Bold.ttf'), dark && get('admin/fonts/Tajawal-Black.ttf'), ...used.map(id => get(IMAGES[id][0]))]);
  const fonts = { r: await doc.embedFont(reg), b: await doc.embedFont(bold), ...(dark ? { h: await doc.embedFont(black) } : {}) }, img = {}; for (const [i, id] of used.entries()) img[id] = await (IMAGES[id][2] ? doc.embedPdf(IMAGES[id][2]).then(l => l[0]) : new Uint8Array(files[i])[0] === 0xff ? doc.embedJpg(files[i]) : doc.embedPng(files[i])); // photographs are JPEG, and the letterhead brings its own drawing
  const col = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  for (const p of pages) {
    const page = doc.addPage([p.w, p.h]), Y = y => p.h - y;
    for (const o of p.ops) {
      if (o.t === 'rect' && o.r) { // pdf-lib draws a path from its top left corner, downwards
        const { w, h, r } = o, k = r * .4477; page.drawSvgPath(`M${r} 0H${w - r}C${w - k} 0 ${w} ${k} ${w} ${r}V${h - r}C${w} ${h - k} ${w - k} ${h} ${w - r} ${h}H${r}C${k} ${h} 0 ${h - k} 0 ${h - r}V${r}C0 ${k} ${k} 0 ${r} 0Z`, { x: o.x, y: Y(o.y), ...(o.fill ? { color: col(o.fill) } : {}), ...(o.stroke ? { borderColor: col(o.stroke), borderWidth: .7 } : {}) });
      } else if (o.t === 'rect') page.drawRectangle({ x: o.x, y: Y(o.y + o.h), width: o.w, height: o.h, ...(o.fill ? { color: col(o.fill) } : { opacity: 0 }), ...(o.stroke ? { borderColor: col(o.stroke), borderWidth: .6 } : {}) });
      else if (o.t === 'path') page.drawSvgPath(o.d, { x: 0, y: p.h, ...(o.fill ? { color: col(o.fill) } : {}), ...(o.stroke ? { borderColor: col(o.stroke), borderWidth: o.width, borderLineCap: o.round ? 1 : 0 } : {}) });
      else if (o.t === 'line') page.drawLine({ start: { x: o.x1, y: Y(o.y1) }, end: { x: o.x2, y: Y(o.y2) }, color: col(o.color), thickness: o.width, ...(o.dash ? { dashArray: o.dash } : {}) });
      else if (o.t === 'img') page[IMAGES[o.id][2] ? 'drawPage' : 'drawImage'](img[o.id], { x: o.x, y: Y(o.y + o.h), width: o.w, height: o.h });
      else {
        const font = fonts[o.heavy ? 'h' : o.bold ? 'b' : 'r'], runs = visualRuns(o.s, o.ltr || /^\d+%$/.test(o.s)).map(r => ({ ...r, w: font.widthOfTextAtSize(r.s, o.size) }));
        const w = runs.reduce((n, r) => n + r.w, 0); let x = o.align === 'c' ? o.x - w / 2 : o.align === 'r' ? o.x - w : o.x;
        for (const r of runs) { page.drawText(r.s, { x, y: Y(o.y), size: o.size, font, color: col(o.color) }); x += r.w; }
      }
    }
  }
  return doc.save();
}
