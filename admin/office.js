// Excel and Word versions of the same sheets, in the approved format.
import { BADGE, BADGE_TEXT, BADGE_NO, BAR, badgeSpan, special, totalOf, countText, AGAIN, HADAD, GREEN, LIGHT, sheetColumns, resultRows, resultSecond, COMMITTEE, FEST, EDITION, IMAGES, wrap } from './sheets.js?v=20261225r';
const RED = '8A1538', SAND = 'EFE4D2', ZEB = 'F7F3F4', GRID = 'D8C6CC', INK = '222222', GREY = '555555';
const bytes = async id => (await fetch(new URL(IMAGES[id][0], document.baseURI))).arrayBuffer();
const chipText = s => String(s ?? '');

// ---------- Excel
const thin = { style: 'thin', color: { argb: 'FF' + GRID } }, box = { top: thin, bottom: thin, left: thin, right: thin };
const font = (size, bold = true, color = INK) => ({ name: 'Tajawal', size, bold, color: { argb: 'FF' + color } });
const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } });
const mid = { horizontal: 'center', vertical: 'middle', wrapText: true, readingOrder: 'rtl' };
const letter = n => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
const tab = (used, name) => { const clean = name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31); let n = clean, i = 2; while (used.has(n)) n = clean.slice(0, 27) + ' ' + i++; used.add(n); return n; };

async function book(ExcelJS) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'جمعية القناص القطرية';
  const img = {}; for (const id of ['gannas', 'marmi']) img[id] = wb.addImage({ buffer: await bytes(id), extension: 'png' });
  return { wb, img, used: new Set() };
}
// The logos, the title and the column heads at the top of a printed page. Returns the next free row.
function top({ img }, ws, r, title, heads, badge) {
  const n = heads.length;
  [34, 24, 8].forEach((h, i) => { ws.getRow(r + i).height = h; });
  for (let i = 1; i <= n; i++) ws.getCell(r + 2, i).border = { bottom: { style: 'medium', color: { argb: 'FF' + RED } } };
  for (const [i, t, s, c] of [[0, FEST, 16, RED], [1, EDITION, 12, INK]]) {
    ws.mergeCells(r + i, 2, r + i, Math.max(3, n - 2));
    Object.assign(ws.getCell(r + i, 2), { value: t, font: font(s, true, c), alignment: mid });
  }
  ws.addImage(img.gannas, { tl: { col: 0.1, row: r - 1 + 0.05 }, ext: { width: 111, height: 74 } });
  // The Marmi logo ends with the last column, whatever the widths of the columns are.
  let left = 172, c = n; const px = i => ws.getColumn(i).width * 7 + 5; while (c > 1 && left > px(c)) left -= px(c--);
  ws.addImage(img.marmi, { tl: { nativeCol: c - 1, nativeColOff: Math.round((px(c) - left) * 9525), nativeRow: r - 1, nativeRowOff: 80000 }, ext: { width: 170, height: 62 } });
  const k = badge ? badgeSpan(heads.map((_, i) => ws.getColumn(i + 1).width), badge) : 0;
  if (n - k > 1) ws.mergeCells(r + 3, k + 1, r + 3, n);
  Object.assign(ws.getCell(r + 3, k + 1), { value: title, font: font(14, true, 'FFFFFF'), fill: fill(RED), alignment: mid }); ws.getRow(r + 3).height = BAR;
  if (badge) {
    if (k > 1) ws.mergeCells(r + 3, 1, r + 3, k);
    Object.assign(ws.getCell(r + 3, 1), { value: badge.n === '' ? badge.label : { richText: [{ font: font(10, true, BADGE_TEXT.slice(1)), text: badge.label + '\n' }, { font: font(15, true, BADGE_NO.slice(1)), text: String(badge.n) }] }, fill: fill(BADGE.slice(1)), font: font(13, true, BADGE_TEXT.slice(1)), alignment: { ...mid, wrapText: badge.n !== '' }, border: { left: { style: 'medium', color: { argb: 'FFFFFFFF' } }, right: { style: 'medium', color: { argb: 'FFFFFFFF' } } } });
  }
  heads.forEach((h, i) => Object.assign(ws.getCell(r + 4, i + 1), { value: h, font: font(11, true, RED), fill: fill(SAND), alignment: mid, border: box })); ws.getRow(r + 4).height = 26;
  return r + 5;
}
function begin(b, name, title, heads, widths, o, landscape) {
  const ws = b.wb.addWorksheet(tab(b.used, name), { views: [{ rightToLeft: true, showGridLines: false, state: 'frozen', ySplit: 5 }] });
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  top(b, ws, 1, title, heads, o.badge);
  ws.pageSetup = { paperSize: 9, orientation: landscape ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .3, right: .3, top: .4, bottom: .6, header: .2, footer: .3 }, ...(landscape ? { printTitlesRow: '1:5' } : {}) };
  ws.headerFooter.oddFooter = `&C&"Tajawal,Regular"&9${landscape ? '&P' : ''}${o.total ? `&L&"Tajawal,Bold"&11${o.total}` : ''}&R&"Tajawal,Bold"&10${o.date ? 'التاريخ: ' + o.date : ''}`;
  return ws;
}
function band(ws, r, c1, c2, text, { red, h, plain } = {}) {
  if (c2 > c1) ws.mergeCells(r, c1, r, c2);
  for (let c = c1; c <= c2; c++) ws.getCell(r, c).border = box;
  if (!plain) Object.assign(ws.getCell(r, c1), { value: text, font: font(red ? 12 : 11, true, red ? 'FFFFFF' : INK), fill: fill(red ? RED : SAND), alignment: mid });
  ws.getRow(r).height = Math.max(ws.getRow(r).height || 0, h || 25);
}
function hadadXlsx(ws, r, n) {
  const paint = (c, color, ink) => Object.assign(ws.getCell(r, c), { fill: fill(color.replace('#', '')), font: font(12, true, ink) });
  ['عدد الحضور', '', 'عدد الغياب', '', 'الإجمالي', ''].forEach((t, i) => band(ws, r, i + 1, i + 1, t, { plain: !t, h: 28 })); r += 2;
  for (const [title, count, head, body] of [['المتأهلون', HADAD.through, '#' + RED, null], ['الإعادات', HADAD.again, GREEN, LIGHT]]) {
    band(ws, r, 1, n, title, { h: 23 }); paint(1, head, 'FFFFFF'); r++;
    for (let i = 0; i < count; i += 2) {
      band(ws, r, 1, 1, i + 1, { h: 27 }); band(ws, r, 2, 2, '', { plain: true }); band(ws, r, 3, 3, i + 2); band(ws, r, 4, n, '', { plain: true });
      if (body) for (const c of [2, 4]) ws.getCell(r, c).fill = fill(body.slice(1));
      r++;
    }
    r++; ws.getRow(r - 1).height = 6;
  }
  band(ws, r++, 1, n, 'ملاحظات', { h: 23 }); band(ws, r, 1, n, '', { plain: true, h: 46 }); r += 1; ws.getRow(r++).height = 6;
  band(ws, r, 1, 2, 'يعتمد رئيس لجنة هدد التحدي', { h: 32 }); band(ws, r, 3, n, '', { plain: true });
  return r;
}
// The first column has room for the group above it; the widest column gives the difference.
const firstWide = (ws, badge) => { const more = badge && badge.n !== '' ? 10.8 - ws[0] : 0; if (more <= 0) return ws; const wide = ws.indexOf(Math.max(...ws)); return ws.map((w, i) => i === 0 ? w + more : i === wide ? w - more : w); };
export async function sheetsXlsx(ExcelJS, kind, type, groups, o, plans) {
  const b = await book(ExcelJS);
  for (const [gi, g] of groups.entries()) {
    if (g.o) ({ kind, o } = g);
    const cols = g.cols || sheetColumns(kind, type, o), total = cols.reduce((n, c) => n + c.w, 0), n = cols.length;
    // Every printed page gets its own block with the logos, because Excel does not repeat pictures from page to page.
    const plan = plans[gi], breaks = new Map(plan.slice(1).map(p => [p.list[0], p])), widths = firstWide(cols.map(c => c.w / total * 118), g.badge), ws = begin(b, g.tab, g.title, cols.map(c => c.head), widths, { ...o, badge: g.badge, date: g.date ?? o.date, total: totalOf(kind, type, g, o) });
    let r = 6;
    g.rows.forEach((x, i) => {
      if (breaks.has(i)) { ws.getRow(r - 1).addPageBreak(); r = top(b, ws, r, g.title, cols.map(c => c.head), g.badge); }
      let lines = 1;
      cols.forEach((c, j) => {
        const v = c.draw === 'time' ? '        :        :        ' : c.get(x, i), cell = ws.getCell(r, j + 1);
        cell.value = v === '' || v == null ? null : v; cell.border = box;
        cell.font = font(c.size || 11, c.bold !== false, (c.color || (c.draw ? GREY : INK)).replace('#', ''));
        cell.alignment = { ...mid, horizontal: c.align === 'r' ? 'right' : 'center', ...(c.align === 'r' ? { indent: 1 } : {}), ...(c.ltr ? { readingOrder: 'ltr' } : {}) };
        if (typeof v === 'string') cell.numFmt = '@';
        if (x.again || i % 2) cell.fill = fill(x.again ? AGAIN.slice(1) : ZEB);
        lines = Math.max(lines, wrap(String(v ?? ''), c.w / total * 540 - 8, c.size || 11, true).length);
      });
      ws.getRow(r++).height = Math.max(plan[0].rowHeight, lines * 16 + 6);
    });
    if (g.sum) { g.sum.forEach((v, j) => Object.assign(ws.getCell(r, j + 1), { value: v === '' ? null : v, font: font(12, true, 'FFFFFF'), fill: fill(RED), border: box, alignment: mid })); ws.getRow(r++).height = 32; }
    if (type === 'taf' && special(kind, o)) r = hadadXlsx(ws, r + 1, n);
    else if (type === 'taf') {
      const res = resultRows(o); r++;
      if (res) {
        band(ws, r++, 1, n, res.head, { red: true });
        band(ws, r, 1, 1, res.first); band(ws, r, 2, 2, 'الاسم'); band(ws, r++, 3, n, resultSecond(kind));
        for (const p of res.rows) { const h = res.rows.length > 3 ? 28 : 42; band(ws, r, 1, 1, p, { h }); band(ws, r, 2, 2, '', { h, plain: true }); band(ws, r++, 3, n, '', { h, plain: true }); }
        r++;
      }
      band(ws, r, 1, 1, 'عدد الحضور', { h: 36 }); band(ws, r, 2, 2, '', { plain: true, h: 36 }); band(ws, r, 3, 3, 'عدد الغياب', { h: 36 }); band(ws, r, 4, 4, '', { plain: true, h: 36 });
      band(ws, r, 5, 5, `اعتماد رئيس لجنة ${COMMITTEE[kind]}`, { h: 36 }); ws.getCell(r, 5).font = font(9); band(ws, r, 6, 6, '', { plain: true, h: 36 }); r += 2;
      band(ws, r++, 1, n, 'ملاحظات اللجنة', { red: true }); band(ws, r, 1, n, '', { plain: true, h: 80 });
    } else { ws.getCell(r, 1).value = g.foot ?? countText(o.noun, g); ws.getCell(r, 1).font = font(11); ws.getCell(r, 1).alignment = { horizontal: 'right', readingOrder: 'rtl' }; }
    // Excel ignores page breaks while it fits to pages, so a sheet of several pages is printed at a fixed scale.
    if (plan.length > 1) { ws.pageSetup.fitToPage = false; ws.pageSetup.scale = 82; } else ws.pageSetup.fitToHeight = 1;
    ws.pageSetup.printArea = `A1:${letter(n)}${r}`;
  }
  return b.wb.xlsx.writeBuffer();
}
export async function dataXlsx(ExcelJS, parts, o) {
  const b = await book(ExcelJS);
  for (const { name, title, heads, rows } of parts) {
    const widths = heads.map((h, i) => Math.min(44, Math.max(10, h.length + 4, ...rows.map(r => String(r[i] ?? '').length + 3))));
    const ws = begin(b, name, title, heads, widths, o, true);
    rows.forEach((row, i) => {
      row.forEach((v, j) => { const c = ws.getCell(6 + i, j + 1); c.value = v || null; c.numFmt = '@'; c.font = font(11, false); c.border = box; c.alignment = mid; if (i % 2) c.fill = fill(ZEB); });
      ws.getRow(6 + i).height = Math.max(22, ...row.map((v, j) => Math.ceil(String(v ?? '').length / widths[j]) * 17 + 5));
    });
    ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5 + rows.length, column: heads.length } };
  }
  return b.wb.xlsx.writeBuffer();
}
// Plain names sheet for the sensor device: no formatting and no logo.
export async function sensorXlsx(ExcelJS, groups, o) {
  const wb = new ExcelJS.Workbook(), used = new Set();
  for (const g of groups) {
    const ws = wb.addWorksheet(tab(used, g.tab), { views: [{ rightToLeft: true }] });
    const hadad = o.ringHead !== 'الحجل'; // these birds have no ring and no name
    const cols = [['الترتيب', 9, (r, i) => r.pos ?? i + 1], ['الاسم', 42, r => o.team && r.t || r.n], !hadad && ['الحجل', 30, r => r.r], ['الشريحة', 34, r => chipText(r.c)], [o.birdHead, 20, r => hadad ? '' : r.b]].filter(Boolean);
    ws.addRow(cols.map(c => c[0]));
    g.rows.forEach((r, i) => ws.addRow(cols.map(c => c[2](r, i))));
    cols.forEach((c, i) => { const x = ws.getColumn(i + 1); x.width = c[1]; if (/الحجل|الشريحة/.test(c[0])) x.numFmt = '@'; });
  }
  return wb.xlsx.writeBuffer();
}

// ---------- Word
async function word(D, sections, o, landscape, feet = []) {
  const [g, m, reg] = [await bytes('gannas'), await bytes('marmi'), await (await fetch(new URL('admin/fonts/Tajawal-Regular.ttf', document.baseURI))).arrayBuffer()];
  const W = Math.round((landscape ? 841.89 : 595.28) * 20 - 800), line = { style: D.BorderStyle.SINGLE, size: 4, color: GRID }, borders = { top: line, bottom: line, left: line, right: line }, none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nob = { top: none, bottom: none, left: none, right: none };
  const run = (text, { size = 11, bold = true, color = INK, ltr, br } = {}) => new D.TextRun({ text, size: Math.round(size * 2), bold, color, font: 'Tajawal', rightToLeft: !ltr, ...(br ? { break: 1 } : {}) });
  const par = (kids, align = 'center', extra = {}) => new D.Paragraph({ children: kids, bidirectional: !extra.ltr, alignment: align === 'right' ? D.AlignmentType.START : align === 'left' ? D.AlignmentType.END : D.AlignmentType.CENTER, spacing: { before: 0, after: 0 }, ...extra });
  const cell = (s, w, st = {}) => new D.TableCell({ width: { size: Math.round(w), type: D.WidthType.DXA }, columnSpan: st.span, verticalAlign: D.VerticalAlign.CENTER, borders: st.nob ? nob : borders, margins: { left: 60, right: 60, top: 0, bottom: 0 }, ...(st.fill ? { shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: st.fill } } : {}), children: st.kids || [par(String(s ?? '').split('\n').map((t, i) => run(t, { ...st, br: i > 0 })), st.align, st.ltr ? { ltr: true } : {})] });
  const row = (cells, h, head) => new D.TableRow({ children: cells, tableHeader: head, cantSplit: true, height: { value: Math.round(h * 20), rule: D.HeightRule.ATLEAST } });
  const table = (rows, widths) => new D.Table({ rows, width: { size: W, type: D.WidthType.DXA }, columnWidths: widths.map(Math.round), layout: D.TableLayoutType.FIXED, visuallyRightToLeft: true });
  const pic = (data, w, h) => new D.ImageRun({ type: 'png', data, transformation: { width: w, height: h } });
  const small = () => new D.Paragraph({ children: [new D.TextRun({ text: '', size: 8 })], spacing: { before: 0, after: 0 } });
  const kit = { D, W, run, par, cell, row, table, small };
  const foot = f => [...(f.date ? [run('التاريخ: ', { size: 9.5, color: RED }), run(f.date, { size: 9.5, bold: false })] : [run('')]), ...(f.total ? [run('\t'), run(f.total, { size: 11, color: RED })] : [])];
  const doc = new D.Document({
    creator: 'جمعية القناص القطرية', title: o.name, fonts: [{ name: 'Tajawal', data: new Uint8Array(reg) }],
    styles: { default: { document: { run: { font: 'Tajawal', size: 22 } } } },
    sections: sections.map((draw, at) => ({
      properties: { page: { size: { width: 11906, height: 16838, orientation: landscape ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT }, margin: { top: 500, bottom: 500, left: 400, right: 400, header: 300, footer: 300 } } },
      headers: { default: new D.Header({ children: [table([row([
        cell('', W * .18, { nob: true, kids: [par([pic(g, 100, 67)], 'right')] }),
        cell('', W * .5, { nob: true, kids: [par([run(FEST, { size: 16, color: RED })]), par([run(EDITION, { size: 11.5 })])] }),
        cell('', W * .32, { nob: true, kids: [par([pic(m, 165, 60)], 'left')] })], 50)], [W * .18, W * .5, W * .32]), new D.Paragraph({ children: [], border: { top: { style: D.BorderStyle.SINGLE, size: 8, color: RED, space: 1 } }, spacing: { before: 0, after: 60 } })] }) },
      footers: { default: new D.Footer({ children: [par(foot({ ...o, ...feet[at] }), 'right', { tabStops: [{ type: 'right', position: W }], border: { top: { style: D.BorderStyle.SINGLE, size: 8, color: RED, space: 4 } } })] }) },
      children: draw(kit),
    })),
  });
  return D.Packer.toBlob(doc);
}
const listTable = (k, title, cols, rows, heights, badge, last) => {
  const total = cols.reduce((n, c) => n + c.w, 0), ws = cols.map(c => c.w / total * k.W), spans = cols.map(() => 1);
  // The badge ends inside a column, so that column is two in the grid and its cells cover both.
  let grid = ws, at = 0; const wide = k.W * (badge?.n === '' ? .3 : .18);
  if (badge) { let before = 0; while (before + ws[at] < wide) before += ws[at++]; spans[at] = 2; grid = [...ws.slice(0, at), wide - before, before + ws[at] - wide, ...ws.slice(at + 1)]; at++; }
  const line = (cells, ...rest) => k.row(cells.map(([text, st], i) => k.cell(text, ws[i], spans[i] > 1 ? { ...st, span: spans[i] } : st)), ...rest);
  return k.table([
    k.row([...badge ? [k.cell('', wide, { span: at, fill: BADGE.slice(1), kids: [k.par([k.run(badge.label + (badge.n === '' ? '' : '  '), { size: 13, color: BADGE_TEXT.slice(1) }), k.run(String(badge.n), { size: 19, color: BADGE_NO.slice(1) })])] })] : [], k.cell(title, badge ? k.W - wide : k.W, { span: grid.length - at, fill: RED, color: 'FFFFFF', size: 14 })], BAR, true),
    line(cols.map(c => [c.head, { fill: SAND, color: RED, size: c.headSize || 11 }]), 22.5, true),
    ...rows.map((r, n) => line(cols.map(c => [c.draw === 'time' ? ':          :' : c.get(r, n), { size: c.size || 11, bold: c.bold !== false, color: (c.color || INK).replace('#', ''), align: c.align === 'r' ? 'right' : 'center', ltr: c.ltr, fill: r.again ? AGAIN.slice(1) : n % 2 ? ZEB : undefined }]), heights)),
    ...last ? [line(last.map(v => [v, { fill: RED, color: 'FFFFFF', size: 12 }]), 32)] : [],
  ], grid);
};
function hadadDocx(k) {
  const share = [.06, .44, .06, .44].map(x => x * k.W), six = [.16, .14, .16, .14, .16, .24].map(x => x * k.W);
  const slots = (title, count, head, body) => k.table([k.row([k.cell(title, k.W, { span: 4, fill: head, color: 'FFFFFF', size: 12 })], 21), ...Array.from({ length: count / 2 }, (_, i) => k.row([k.cell(i * 2 + 1, share[0], { fill: SAND, color: RED }), k.cell('', share[1], { fill: body }), k.cell(i * 2 + 2, share[2], { fill: SAND, color: RED }), k.cell('', share[3], { fill: body })], 25))], share);
  return [k.small(), k.table([k.row(['عدد الحضور', '', 'عدد الغياب', '', 'الإجمالي', ''].map((t, i) => k.cell(t, six[i], t ? { fill: SAND } : {})), 25)], six), k.small(), slots('المتأهلون', HADAD.through, RED), k.small(), slots('الإعادات', HADAD.again, GREEN.slice(1), LIGHT.slice(1)), k.small(),
    k.table([k.row([k.cell('ملاحظات', k.W, { fill: SAND, color: RED, size: 12 })], 21), k.row([k.cell('', k.W)], 42)], [k.W]), k.small(), k.table([k.row([k.cell('يعتمد رئيس لجنة هدد التحدي', k.W * .36, { fill: SAND }), k.cell('', k.W * .64)], 28)], [k.W * .36, k.W * .64]), k.small()];
}
export function sheetsDocx(D, kind, type, groups, o, plans) {
  return word(D, groups.map((g, gi) => k => {
    const cols = g.cols || sheetColumns(kind, type, o);
    const out = [listTable(k, g.title, cols, g.rows, plans[gi][0].rowHeight - (type === 'taf' && special(kind, o) ? 1.5 : 0), g.badge, g.sum)];
    if (type !== 'taf') return [...out, k.par([k.run(g.foot ?? countText(o.noun, g))], 'right', { spacing: { before: 80 } })];
    if (special(kind, o)) return [...out, ...hadadDocx(k)];
    const res = resultRows(o);
    if (res) {
      const w = [k.W * .18, k.W * .5, k.W * .32], h = res.rows.length > 4 ? 26 : res.rows.length === 4 ? 30 : 42;
      out.push(k.small(), k.table([k.row([k.cell(res.head, k.W, { span: 3, fill: RED, color: 'FFFFFF', size: 12 })], 25), k.row([res.first, 'الاسم', resultSecond(kind)].map((t, i) => k.cell(t, w[i], { fill: SAND })), 23), ...res.rows.map(r => k.row([k.cell(r, w[0], { fill: SAND }), k.cell('', w[1]), k.cell('', w[2])], h))], w));
    }
    const w = [.12, .1, .12, .1, .26, .3].map(x => x * k.W);
    out.push(k.small(), k.table([k.row(['عدد الحضور', '', 'عدد الغياب', '', `اعتماد رئيس لجنة ${COMMITTEE[kind]}`, ''].map((t, i) => k.cell(t, w[i], t ? { fill: SAND } : {})), 36)], w));
    out.push(k.small(), k.table([k.row([k.cell('ملاحظات اللجنة', k.W, { fill: RED, color: 'FFFFFF', size: 12 })], 25), k.row([k.cell('', k.W)], 78)], [k.W]), k.small());
    return out;
  }), o, false, groups.map(g => ({ date: g.date ?? o.date, total: totalOf(kind, type, g, o) })));
}
export function dataDocx(D, title, heads, rows, o) {
  const cols = heads.map((head, i) => ({ head, headSize: 8, size: 8, bold: false, w: Math.max(6, ...rows.map(r => Math.min(26, String(r[i] ?? '').length))) + 1.5, get: r => r[i] }));
  return word(D, [k => [listTable(k, title, cols, rows, 18), k.small()]], o, true);
}
