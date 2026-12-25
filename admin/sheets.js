// One layout for every sheet. It produces positioned pages, which are shown and printed as SVG and written to PDF, so both always match.
export const AGAIN = '#FBF1D9'; // a repeated turn
export const GREEN = '#4C6B3C', LIGHT = '#EEF3E8';
export const INK = '#222222', MAROON = '#8A1538', SAND = '#EFE4D2', ZEBRA = '#F7F3F4', GRID = '#D8C6CC', GREY = '#555555';
const PORTRAIT = [595.28, 841.89], SIDE = 19.84, TOP = 28.35, FOOT = 34;
export const FEST = 'مهرجان قطر الدولي للصقور والصيد', EDITION = '«مرمي 2027» · «النسخة 18»';
export const IMAGES = { gannas: ['admin/img/gannas-mark.png', 301 / 201], marmi: ['admin/img/marmi.png', 1200 / 437], bar: ['admin/img/bar.png', 1697 / 103], long: ['admin/img/bar-landscape.png', 2450 / 103], badge: ['admin/img/badge.png', 470 / 125], wide: ['admin/img/badge-wide.png', 710 / 125], section: ['admin/img/section.png', 1697 / 74], green: ['admin/img/section-green.png', 1697 / 74], sand: ['admin/img/section-sand.png', 1697 / 74] };

const ctx = document.createElement('canvas').getContext('2d');
const widths = new Map();
export function measure(text, size, bold) {
  const key = (bold ? 'b' : 'r') + text;
  if (!widths.has(key)) { ctx.font = `${bold ? 700 : 400} 100px Tajawal`; widths.set(key, ctx.measureText(text).width / 100); }
  return widths.get(key) * size;
}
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
  rect(x, y, w, h, fill, stroke) { this.ops.push({ t: 'rect', x, y, w, h, fill, stroke }); }
  line(x1, y1, x2, y2, color, width) { this.ops.push({ t: 'line', x1, y1, x2, y2, color, width }); }
  image(id, x, y, w, h) { this.ops.push({ t: 'img', id, x, y, w, h }); }
  text(s, x, y, o = {}) { if (s) this.ops.push({ t: 'txt', s: String(s), x, y, size: 11, bold: true, color: INK, align: 'c', ...o }); }
  // Text is centred vertically in the cell and wraps at its set size; it is never shrunk.
  cell(x, y, w, h, s, o = {}) {
    this.rect(x, y, w, h, o.fill, o.border === false ? null : GRID);
    const size = o.size || 11, bold = o.bold !== false, pad = o.pad ?? 4;
    const lines = Array.isArray(s) ? s : wrap(s, w - pad * 2, size, bold), lh = size * 1.22;
    let ty = y + h / 2 - (lines.length - 1) * lh / 2 + size * 0.31;
    for (const l of lines) { this.text(l, o.align === 'r' ? x + w - pad : o.align === 'l' ? x + pad : x + w / 2, ty, { size, bold, color: o.color || INK, align: o.align || 'c', ltr: o.ltr }); ty += lh; }
  }
}

// The group stands in a dark badge with a gold wing at the start of the title bar, on the right, in the same place on every page.
export const LINE = '#C99A3F'; // gold lines
export const BADGE = '#4E0B20', BADGE_TEXT = '#F3E3BD', BADGE_NO = '#E9C46A', BAR = 34;
// How many of the first columns the badge covers in Excel: a group fits over the first one, a date needs more.
export const badgeSpan = (ws, badge) => { if (badge.n !== '') return 1; const total = ws.reduce((a, b) => a + b, 0); let n = 0, w = 0; while (n < ws.length - 1 && w < total * .24) w += ws[n++]; return n; };
const UNIT = (PORTRAIT[0] - SIDE * 2) / 1697, RISE = 22 * UNIT; // the artwork was drawn 1697 wide; the badge rises above the bar
function titleBar(p, y, W, title, badge) {
  const mid = y + BAR / 2, right = SIDE + W, raised = (t, x, by, o) => { p.text(t, x, by + .9, { ...o, color: '#2A0410' }); p.text(t, x, by, o); };
  const unit = UNIT; p.image(W > PORTRAIT[0] ? 'long' : 'bar', SIDE, y, W, BAR);
  if (!badge) return raised(title, SIDE + W / 2, mid + 4.6, { size: 15, color: '#FFFFFF' });
  // The picture of the badge rises a little above the bar. A date needs the wide one.
  const label = measure(badge.label, 13, true), n = String(badge.n), wide = label + (n ? 8 + measure(n, 21, true) : 0) > 78, w = wide ? 710 : 470, free = W - (w - 16) * unit;
  p.image(wide ? 'wide' : 'badge', right - w * unit, y + BAR - 125 * unit, w * unit, 125 * unit);
  raised(badge.label, right - 11, mid + 2.6, { size: 13, color: BADGE_TEXT, align: 'r' });
  if (n) raised(n, right - 11 - label - 8, mid + 5.4, { size: 21, color: BADGE_NO, align: 'r' });
  // In the middle of the page while the badge leaves room for it, otherwise in the middle of what is left beside the gold lines.
  const half = measure(title, 15, true) / 2, middle = W / 2 + half + 8 < free;
  raised(title, SIDE + (middle ? W / 2 : (34 + free) / 2), mid + 4.6, { size: 15, color: '#FFFFFF' });
}
// The heading of a block under the table, in the same style as the title bar.
function section(p, x, y, w, h, title, look = 'section') {
  p.image(look, x, y, w, h);
  if (look !== 'sand') p.text(title, x + w / 2, y + h / 2 + 4.4, { size: 12, color: '#2A0410' });
  p.text(title, x + w / 2, y + h / 2 + 3.7, { size: 12, color: look === 'sand' ? MAROON : '#FFFFFF' });
}
// A label beside an empty field, with a gold line under it.
function label(p, x, y, w, h, t, o) { p.cell(x, y, w, h, t, { fill: SAND, ...o }); p.line(x, y + h - .6, x + w, y + h - .6, LINE, 1.2); }
// The figures of the day above the table: a number, its name and a coloured foot.
const TILES = 78;
function tiles(p, y, W, list) {
  const gap = 8, w = (W - gap * (list.length - 1)) / list.length;
  list.forEach(([name, n, color], i) => {
    const x = SIDE + W - (i + 1) * w - i * gap;
    p.rect(x, y + 10, w, 56, ZEBRA, GRID); p.rect(x, y + 63, w, 3, color);
    p.text(n, x + w / 2, y + 36, { size: 22 }); p.text(name, x + w / 2, y + 54, { size: 11 });
  });
}
function start(size, title, cols, footer) {
  const p = new Page(size), W = p.w - SIDE * 2, right = p.w - SIDE;
  const [, gr] = IMAGES.gannas, [, mr] = IMAGES.marmi;
  p.image('gannas', right - 62 * gr, TOP - 8, 62 * gr, 62);
  p.image('marmi', SIDE, TOP - 3, 52 * mr, 52);
  p.text(FEST, p.w / 2 + 22, TOP + 21, { size: 16, color: MAROON });
  p.text(EDITION, p.w / 2 + 22, TOP + 41, { size: 11.5 });
  p.line(SIDE, TOP + 58, right, TOP + 58, MAROON, 0.8); p.line(p.w / 2 - 45, TOP + 58, p.w / 2 + 45, TOP + 58, LINE, 2);
  let y = TOP + 72;
  titleBar(p, y, W, title, footer.badge); y += BAR;
  if (footer.tiles) { tiles(p, y, W, footer.tiles); y += TILES; }
  if (!cols.length) cols = [{ w: 1, head: '', none: true }];
  const xs = columns(cols, W, right), hh = Math.max(22.5, ...cols.map((c, i) => wrap(c.head, xs[i].w - 4, c.headSize || 11, true).length * 13.5 + 8));
  if (!cols[0].none) { cols.forEach((c, i) => p.cell(xs[i].x, y, xs[i].w, hh, c.head, { fill: SAND, color: MAROON, size: c.headSize || 11, pad: 2 })); p.line(SIDE, y + hh, right, y + hh, LINE, 1.4); }
  const fy = p.h - 25.5;
  p.line(SIDE, fy, right, fy, MAROON, 0.8); p.line(right - 90, fy, right, fy, LINE, 2);
  if (footer.date) { p.text('التاريخ:', right, fy + 13, { size: 9.5, color: MAROON, align: 'r' }); p.text(footer.date, right - measure('التاريخ: ', 9.5, true) - 2, fy + 13, { size: 9.5, bold: false, align: 'r' }); }
  if (footer.total) p.text(footer.total, SIDE, fy + 13, { size: 11, color: MAROON, align: 'l' });
  if (footer.page) p.text(footer.page, p.w / 2, fy + 13, { size: 9.5, bold: false });
  return { p, y: y + hh, xs };
}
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
  p.rect(left, y, W, 24, SAND, GRID); let x = right - 8;
  for (const [k, [t, c]] of Object.entries(LOOK)) {
    if (k !== 'went' && k !== 'here' && k !== 'away' && !all.some(r => r.t[k])) continue;
    const word = k === 'went' ? 'متأهل أو فائز' : t;
    p.rect(x - 11, y + 6.5, 11, 11, c, k === 'blank' ? GREY : null); p.text(word, x - 16, y + 15.8, { size: 11, align: 'r' }); x -= 16 + measure(word, 11, true) + 20;
  }
  p.text('الشريط الكامل = كل طيور المسابقة', left + 8, y + 15.5, { size: 10, bold: false, align: 'l' }); y += 24;
  rows.forEach((r, i) => {
    p.rect(left, y, W, row, i % 2 ? ZEBRA : '#FFFFFF', GRID);
    const mid = y + row / 2, lines = wrap(r.name, names - 12, title, true), base = mid - (lines.length * step - step + 14) / 2 + title * .31, scale = full / Math.max(1, r.t.all);
    lines.forEach((l, k) => p.text(l, right - 7, base + k * step, { size: title, align: 'r' }));
    p.text(`العدد ${r.t.all}${r.when ? ` · ${r.when}` : ''}`, right - 7, base + lines.length * step - 1, { size: title - 2, bold: false, align: 'r', color: GREY });
    const thick = Math.min(34, row * .38), low = Math.min(22, row * .27), top = mid - (thick + low + 4) / 2, under = top + thick + 4;
    const beside = (list, at, by) => p.text(list.join(' · '), at - 6, by + big * .35, { size: big, align: 'r' });
    let at = x0; const out = [];
    for (const k of ['here', 'away', 'out', 'blank']) {
      const n = r.t[k], w = n * scale, text = `${LOOK[k][0]} ${n}`; if (!n && k !== 'away') continue;
      if (n) p.rect(at - w + (w > 4 ? 1.5 : 0), top, w - (w > 4 ? 1.5 : 0), thick, LOOK[k][1], k === 'blank' ? GREY : null);
      if (r.t.blank === r.t.all) { if (k === 'blank') out.push(w > 110 ? '' : 'لم تُسجل النتائج بعد'); if (w > 110) p.text('لم تُسجل النتائج بعد', at - w / 2, top + thick / 2 + big * .35, { size: big, color: GREY }); }
      else if (w > measure(text, big, true) + 8) p.text(text, at - w / 2, top + thick / 2 + big * .35, { size: big, color: k === 'away' ? '#FFFFFF' : INK });
      else out.push(text);
      at -= w;
    }
    beside(out.filter(Boolean), at, top + thick / 2);
    if (r.t.blank === r.t.all) return y += row;
    const n = r.last ? r.won : r.went, w = n * scale;
    if (n) p.rect(x0 - w, under, w, low, LOOK.went[1]);
    beside([n ? `${r.last ? 'فائز' : 'متأهل'} ${n}` : r.last ? 'لم يُحدد الفائزون بعد' : 'لم يُحدد المتأهلون بعد'], x0 - w, under + low / 2);
    y += row;
  });
  p.line(left, y, right, y, MAROON, 1.2);
}
// The chart by itself, for Excel and Word.
const chartParts = (rows, room, row) => { const each = Math.max(1, Math.floor((room - CHART.head) / row)), n = Math.ceil(rows.length / each), size = Math.ceil(rows.length / n); return Array.from({ length: n }, (_, i) => rows.slice(i * size, (i + 1) * size)); };
export const chartPictures = rows => { const W = PORTRAIT[0] - SIDE * 2; return Promise.all(chartParts(rows, 690, least(rows)).map(part => { const row = Math.max(least(rows), Math.min(100, 300 / part.length)), h = chartHeight(part.length, row) + 2, p = new Page([W, h]); chart(p, W, 0, W, rows, part, row); return picture(p, W, h); })); };
// Under the table while both fit on one page, otherwise on pages of its own before the table.
function withChart(g, base, cols, sums) {
  const n = g.chart.length, make = (extra, below) => listPages({ ...base, tail: 58 + extra, drawTail: (p, y, W, right) => { sums(p, y, W, right); below?.(p, y + 58, W, right); } });
  for (const row of CHART.rows.filter(x => x >= least(g.chart))) {
    const pages = make(chartHeight(n, row) + 6, (p, y, W, right) => chart(p, right, y + 4, W, g.chart, g.chart, row));
    if (pages.length === 1) return pages;
  }
  const size = PORTRAIT, W = size[0] - SIDE * 2, y = TOP + 72 + BAR + TILES, room = size[1] - FOOT - y - 6, parts = chartParts(g.chart, room, least(g.chart)), row = Math.min(CHART.rows[0], (room - CHART.head) / parts[0].length);
  return [...parts.map((part, i) => { const s = start(size, g.title, [], { ...base.footer, page: parts.length > 1 ? `الرسم البياني ${i + 1} من ${parts.length}` : '' }); chart(s.p, size[0] - SIDE, y, W, g.chart, part, row); s.p.chart = true; return s.p; }), ...listPages({ ...base, footer: { ...base.footer, tiles: null }, tail: 58, drawTail: sums })];
}

const p100 = (p, x, y, w, n) => { p.rect(x, y - 3.5, w, 7, '#E9DFE2'); if (n) p.rect(x + w * (1 - n), y - 3.5, w * n, 7, GREEN); };
export function listPages({ title, cols, rows, max = 28, tail = 0, drawTail, footer, size = PORTRAIT, tight = 15.6, onePage = 20 }) {
  const W = size[0] - SIDE * 2, xs = columns(cols, W, size[0] - SIDE);
  const headH = Math.max(22.5, ...cols.map((c, i) => wrap(c.head, xs[i].w - 4, c.headSize || 11, true).length * 13.5 + 8));
  const room = size[1] - FOOT - (TOP + 72 + BAR + headH + (footer.tiles ? TILES : 0));
  const lines = rows.map((r, n) => cols.map((c, i) => c.draw ? [] : wrap(c.get(r, n), xs[i].w - (c.pad ?? 4) * 2, c.size || 11, c.bold !== false)));
  const needs = lines.map(row => Math.max(...row.map((l, i) => l.length > 1 ? l.length * (cols[i].size || 11) * 1.22 + 2 : (cols[i].size || 11) * 1.3)));
  // One page while the rows stay easy to write in, then as few pages as the set font size allows, with the rows as tall as those pages take.
  const easy = Math.min(max, onePage);
  let low = easy, count = paginate(needs, low, room, tail).length;
  if (count > 2) { low = tight; count = paginate(needs, low, room, tail).length; }
  let h = max;
  while (h > low && paginate(needs, h, room, tail).length > count) h -= 0.5;
  const plan = paginate(needs, h, room, tail);
  return plan.map((list, k) => {
    const s = start(size, title, cols, { ...footer, page: plan.length > 1 ? `صفحة ${k + 1} من ${plan.length}` : '' });
    let y = s.y;
    s.p.rowHeight = h; s.p.list = list;
    for (const i of list) {
      const rh = Math.max(h, needs[i]), fill = rows[i].again ? AGAIN : i % 2 ? ZEBRA : '#FFFFFF';
      cols.forEach((c, j) => {
        s.p.cell(s.xs[j].x, y, s.xs[j].w, rh, lines[i][j], { ...c, fill });
        if (c.draw === 'bar') {
          const n = c.share(rows[i]), at = s.xs[j], full = at.w - 48;
          p100(s.p, at.x + 6, y + rh / 2, full, n); s.p.text(c.get(rows[i], i), at.x + at.w - 6, y + rh / 2 + 3.6, { size: 11, align: 'r' });
        }
        if (c.draw === 'time') for (const f of [1 / 3, 2 / 3]) s.p.text(':', s.xs[j].x + s.xs[j].w * f, y + rh / 2 + 4, { size: 12, color: GREY });
      });
      y += rh;
    }
    s.p.line(SIDE, s.y, size[0] - SIDE, s.y, LINE, 1.4); if (list.length) s.p.line(SIDE, y, size[0] - SIDE, y, MAROON, 1.2);
    if (k === plan.length - 1 && drawTail) drawTail(s.p, y, W, size[0] - SIDE);
    return s.p;
  });
}

// ---------- what each sheet holds
const chipLines = r => (r.c || '').split(/\s*[\/-]\s*/).filter(Boolean).join('\n');
const order = { head: 'الترتيب', w: 7.5, pad: 2, size: 11, bold: false, color: GREY, get: (r, i) => r.pos ?? i + 1 };
const person = (o, w, head) => ({ head, w, size: 12, align: 'r', pad: 5, get: r => r.n + (r.fee && o.fees ? ' (رسوم)' : '') });
const ring = w => ({ head: 'الحجل', w, size: 11.5, ltr: true, get: r => r.r });
const chip = (w, head = 'الشريحة') => ({ head, w, size: 10, pad: 2, ltr: true, get: chipLines });
const saluki = [{ head: 'اسم السلوقي', w: 14, size: 12, get: r => r.b }, { head: 'الجنس', w: 8, size: 11, bold: false, get: r => r.x }, { head: 'اللون', w: 10, size: 11, bold: false, get: r => r.l }];

export function sheetColumns(kind, type, o) {
  if (o.cols) return o.cols;
  if (kind === 'saluki') return [order, person(o, 36, 'اسم المشارك'), ...saluki, chip(20, 'رقم الشريحة')];
  if (kind === 'hadad') {
    if (type === 'taf' && special(kind, o)) return [{ ...order, head: 'م', w: 9, bold: true, color: MAROON }, person(o, 42, 'الاسم'), chip(20), { head: 'الحمام', w: 9.5, get: () => '' }, { head: 'الحكم 1', w: 9.5, get: () => '' }, { head: 'الجنسية', w: 10, size: 11, pad: 2, color: MAROON, get: r => r.nat }];
    return type === 'taf' ? [order, person(o, 46, 'الاسم'), chip(22), { head: 'التوقيت', w: 14, draw: 'time' }, { head: 'ملاحظات', w: 12, get: () => '' }] : [order, person(o, 46, 'اسم المشارك'), chip(22), { head: 'ملاحظات', w: 25, size: 11, get: r => r.again ? `إعادة من المجموعة ${r.from}` : '' }];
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

// The closing block of a هدد التحدي تفريغ sheet, after the form the user supplied.
export const HADAD = { through: 8, again: 4 };
export const special = (kind, o) => kind === 'hadad' && o.stage !== 'final';
function hadadTail(p, y, W, right) {
  const half = (W - 8) / 2, bar = (t, look) => { section(p, right - W, y, W, 21, t, look); y += 21 + 4; };
  const slots = (n, fill, dark, light) => { for (let i = 0; i < n; i++) { const x = i % 2 ? right - W : right - half; p.rect(x, y, half, 25, fill, GRID); p.cell(x + half - 24, y, 24, 25, i + 1, { fill: dark, size: 12, color: light, pad: 1 }); if (i % 2 || i === n - 1) y += 25 + 3; } y += 3; };
  y += 7; let x = right;
  for (const [t, f] of [['عدد الحضور', .16], ['', .14], ['عدد الغياب', .16], ['', .14], ['الإجمالي', .16], ['', .24]]) { const w = W * f; x -= w; if (t) label(p, x, y, w, 25, t, { pad: 2 }); else p.cell(x, y, w, 25, '', { fill: '#FFFFFF' }); }
  y += 25 + 6; bar('المتأهلون'); slots(HADAD.through, '#FFFFFF', BADGE, BADGE_NO);
  bar('الإعادات', 'green'); slots(HADAD.again, LIGHT, '#33491F', '#FFFFFF');
  bar('ملاحظات', 'sand'); y -= 4; p.cell(right - W, y, W, 42, ''); y += 42 + 6;
  label(p, right - W * .36, y, W * .36, 28, 'يعتمد رئيس لجنة هدد التحدي'); p.cell(right - W, y, W * .64, 28, '');
}
const HADAD_TAIL = 7 + 31 + 25 + 115 + 25 + 59 + 21 + 48 + 28;
export function tafTail(kind, o) {
  if (special(kind, o)) return { height: HADAD_TAIL, draw: hadadTail };
  const res = resultRows(o), rh = res && res.rows.length > 4 ? 26 : res && res.rows.length === 4 ? 30 : 42, gap = 12;
  const height = (res ? gap + 25 + 23 + rh * res.rows.length : 0) + gap + 36 + gap + 25 + 80;
  return { height, draw(p, y, W, right) {
    if (res) {
      y += gap; section(p, right - W, y, W, 25, res.head); y += 25;
      const w = [W * .18, W * .5, W * .32], x = [right - w[0], right - w[0] - w[1], right - W];
      [res.first, 'الاسم', resultSecond(kind)].forEach((t, i) => p.cell(x[i], y, w[i], 23, t, { fill: SAND })); y += 23;
      for (const r of res.rows) { p.cell(x[0], y, w[0], rh, r, { fill: BADGE, color: BADGE_NO, size: 12 }); p.cell(x[1], y, w[1], rh, ''); p.cell(x[2], y, w[2], rh, ''); y += rh; }
    }
    y += gap; let x = right;
    for (const [t, f] of [['عدد الحضور', .12], ['', .1], ['عدد الغياب', .12], ['', .1], [`اعتماد رئيس لجنة ${COMMITTEE[kind]}`, .26], ['', .3]]) { const w = W * f; x -= w; if (t) label(p, x, y, w, 36, t, { pad: 2 }); else p.cell(x, y, w, 36, '', { fill: '#FFFFFF' }); }
    y += 36 + gap; section(p, right - W, y, W, 25, 'ملاحظات اللجنة'); p.cell(right - W, y + 25, W, 80, '');
  } };
}
export const countText = (noun, g) => { const again = g.rows.filter(r => r.again).length; return `${noun}: ${g.rows.length - again}${again ? ` + إعادة ${again}` : ''}`; };
// The number of birds stands in the footer of a هدد التحدي تفريغ sheet.
export const totalOf = (kind, type, g, o) => type === 'taf' && special(kind, o) ? countText('المجموع', g) : '';
export function sheetPages(kind, type, groups, o) {
  return groups.flatMap((g, at) => {
    // Groups of several competitions may share one file; each then brings its own kind and settings.
    if (g.o) ({ kind, o } = g);
    const cols = g.cols || sheetColumns(kind, type, o);
    const mark = pages => { for (const p of pages) p.group = at; return pages; };
    const base = { title: g.title, cols, rows: g.rows, footer: { badge: g.badge, tiles: g.tiles, date: g.date ?? o.date, total: totalOf(kind, type, g, o) }, max: o.cols ? 34 : kind === 'tala' ? 42 : type === 'taf' ? 42 : 28 };
    if (type === 'taf') { const t = tafTail(kind, o); return mark(listPages({ ...base, tail: t.height, drawTail: t.draw })); }
    // A last row with the totals, for the day's report.
    if (g.sum) { const sums = (p, y, W, right) => { columns(cols, W, right).forEach((x, i) => p.cell(x.x, y, x.w, 34, g.sum[i], { fill: MAROON, color: '#FFFFFF', size: 13, align: cols[i].align, pad: cols[i].pad })); p.text(g.foot, right, y + 50, { size: 11, align: 'r' }); }; return mark(g.chart ? withChart(g, base, cols, sums) : listPages({ ...base, tail: 58, drawTail: sums })); }
    // A هدد التحدي group of 35 or 36 names stays on one page.
    return mark(listPages({ ...base, ...(g.onePage || kind === 'hadad' && !o.cols ? { onePage: g.onePage || 15.6 } : {}), tail: 20, drawTail: (p, y, W, right) => p.text(g.foot ?? countText(o.noun, g), right, y + 15, { size: 11, align: 'r' }) }));
  });
}
export function dataPages(title, heads, rows, o) {
  const size = [PORTRAIT[1], PORTRAIT[0]];
  const cols = heads.map((head, i) => {
    const longest = Math.max(6, ...rows.map(r => Math.min(String(r[i] ?? '').length, 26)));
    return { head, headSize: 8, w: longest + 1.5, size: 8, pad: 2, bold: false, ltr: /^[\x00-\x7f\s]*$/.test(rows.map(r => r[i]).join('')), get: r => r[i] };
  });
  return listPages({ title, cols, rows, max: 18, tight: 13, size, footer: { date: o.date } });
}

// ---------- screen and print
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f = n => +n.toFixed(2);
export function toSvg(p) {
  const out = p.ops.map(o => {
    if (o.t === 'rect') return `<rect x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width=".6"` : ''}/>`;
    if (o.t === 'line') return `<path d="M${f(o.x1)} ${f(o.y1)}H${f(o.x2)}" stroke="${o.color}" stroke-width="${o.width}"/>`;
    if (o.t === 'img') return `<image href="${IMAGES[o.id][0]}" x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}"/>`;
    const dir = o.ltr ? 'ltr' : 'rtl', anchor = o.align === 'c' ? 'middle' : (o.align === 'r') === (dir === 'rtl') ? 'start' : 'end';
    return `<text x="${f(o.x)}" y="${f(o.y)}" font-size="${o.size}" font-weight="${o.bold ? 700 : 400}" fill="${o.color}" direction="${dir}" text-anchor="${anchor}">${esc(o.s)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${p.w} ${p.h}" font-family="Tajawal">${out.join('')}</svg>`;
}

// ---------- pictures of the title bar and the block headings, for Excel and Word
const loaded = new Map(), load = id => { if (!loaded.has(id)) loaded.set(id, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = new URL(IMAGES[id][0], document.baseURI); })); return loaded.get(id); };
async function picture(p, w, h) {
  const k = 2.6, canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); c.scale(k, k);
  for (const o of p.ops) {
    if (o.t === 'img') {
      const i = await load(o.id), s = i.naturalHeight / o.h, cap = 40;
      // The ends of a bar keep their shape and only the middle is stretched.
      if (o.id === 'badge' || o.id === 'wide') c.drawImage(i, o.x, o.y, o.w, o.h);
      else { const n = i.naturalWidth, e = cap * s; c.drawImage(i, 0, 0, e, i.naturalHeight, o.x, o.y, cap, o.h); c.drawImage(i, e, 0, n - 2 * e, i.naturalHeight, o.x + cap - .2, o.y, o.w - 2 * cap + .4, o.h); c.drawImage(i, n - e, 0, e, i.naturalHeight, o.x + o.w - cap, o.y, cap, o.h); }
    } else if (o.t === 'rect') { if (o.fill) { c.fillStyle = o.fill; c.fillRect(o.x, o.y, o.w, o.h); } if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = .6; c.strokeRect(o.x, o.y, o.w, o.h); } }
    else if (o.t === 'line') { c.strokeStyle = o.color; c.lineWidth = o.width; c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke(); }
    else if (o.t === 'txt') { c.font = `${o.bold ? 700 : 400} ${o.size}px Tajawal`; c.fillStyle = o.color; c.direction = 'rtl'; c.textAlign = o.align === 'r' ? 'right' : o.align === 'l' ? 'left' : 'center'; c.fillText(o.s, o.x, o.y); }
  }
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
  return { data: await blob.arrayBuffer(), w, h };
}
// The bar with its title and badge, `w` wide; the badge takes `RISE` more at the top.
export { RISE };
export const barPicture = (title, badge, w = PORTRAIT[0] - SIDE * 2) => { const p = new Page([w, BAR + RISE]); titleBar(p, RISE, w, title, badge); for (const o of p.ops) o.x -= SIDE; return picture(p, w, BAR + RISE); };
export const sectionPicture = (title, look, h = 25, w = PORTRAIT[0] - SIDE * 2) => { const p = new Page([w, h]); section(p, 0, 0, w, h, title, look); return picture(p, w, h); };

// ---------- PDF
const AR = /[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/, LAT = /[A-Za-z0-9\u00c0-\u024f]/, SWAP = { '(': ')', ')': '(', '[': ']', ']': '[', '«': '»', '»': '«', '<': '>', '>': '<' };
export function visualRuns(text, ltr) {
  const chars = [...text], base = ltr ? 'L' : 'R', kind = chars.map(c => AR.test(c) ? 'R' : LAT.test(c) ? 'L' : 'N');
  for (let i = 0; i < kind.length; i++) if (kind[i] === 'N') {
    let j = i; while (j < kind.length && kind[j] === 'N') j++;
    const before = i ? kind[i - 1] : base, after = j < kind.length ? kind[j] : base;
    kind.fill(before === after ? before : base, i, j); i = j - 1;
  }
  const runs = [];
  chars.forEach((c, i) => { if (runs.length && runs.at(-1).k === kind[i]) runs.at(-1).s += c; else runs.push({ k: kind[i], s: c }); });
  for (const r of runs) if (r.k === 'R') { r.s = r.s.replace(/[()[\]«»<>]/g, c => SWAP[c]); if (!AR.test(r.s)) r.s = [...r.s].reverse().join(''); }
  return ltr ? runs : runs.reverse();
}
export async function toPdf(pages, { PDFLib, fontkit, title }) {
  const { PDFDocument, rgb } = PDFLib, doc = await PDFDocument.create();
  doc.registerFontkit(fontkit); doc.setTitle(title); doc.setLanguage('ar'); doc.catalog.getOrCreateViewerPreferences().setReadingDirection('R2L'); // pages side by side start from the right
  const get = async u => (await fetch(new URL(u, document.baseURI))).arrayBuffer();
  const used = [...new Set(pages.flatMap(p => p.ops.filter(o => o.t === 'img').map(o => o.id)))], [reg, bold, ...files] = await Promise.all([get('admin/fonts/Tajawal-Regular.ttf'), get('admin/fonts/Tajawal-Bold.ttf'), ...used.map(id => get(IMAGES[id][0]))]);
  const fonts = { r: await doc.embedFont(reg), b: await doc.embedFont(bold) }, img = {}; for (const [i, id] of used.entries()) img[id] = await doc.embedPng(files[i]);
  const col = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  for (const p of pages) {
    const page = doc.addPage([p.w, p.h]), Y = y => p.h - y;
    for (const o of p.ops) {
      if (o.t === 'rect') page.drawRectangle({ x: o.x, y: Y(o.y + o.h), width: o.w, height: o.h, ...(o.fill ? { color: col(o.fill) } : { opacity: 0 }), ...(o.stroke ? { borderColor: col(o.stroke), borderWidth: .6 } : {}) });
      else if (o.t === 'line') page.drawLine({ start: { x: o.x1, y: Y(o.y1) }, end: { x: o.x2, y: Y(o.y2) }, color: col(o.color), thickness: o.width });
      else if (o.t === 'img') page.drawImage(img[o.id], { x: o.x, y: Y(o.y + o.h), width: o.w, height: o.h });
      else {
        const font = fonts[o.bold ? 'b' : 'r'], runs = visualRuns(o.s, o.ltr).map(r => ({ ...r, w: font.widthOfTextAtSize(r.s, o.size) }));
        const w = runs.reduce((n, r) => n + r.w, 0); let x = o.align === 'c' ? o.x - w / 2 : o.align === 'r' ? o.x - w : o.x;
        for (const r of runs) { page.drawText(r.s, { x, y: Y(o.y), size: o.size, font, color: col(o.color) }); x += r.w; }
      }
    }
  }
  return doc.save();
}
