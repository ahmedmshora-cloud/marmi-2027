// Excel and Word versions of the same sheets, in the approved format.
import { chartPictures, LINE, HEAD, headPicture, factsOf, fit, isWhole, headSize, sectionPicture, BADGE, BADGE_NO, special, totalOf, countText, AGAIN, HADAD, GREEN, LIGHT, sheetColumns, resultRows, resultSecond, COMMITTEE, wrap } from './sheets.js?v=20270103b';
const RED = '8A1538', SAND = 'F7EBD6', ZEB = 'FCF8F1', GRID = 'CDBA94', INK = '26161B', GREY = '5B3A30';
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
  // Pictures go into the file once, however many pages show them.
  const kept = new Map(), add = async (key, make) => { if (!kept.has(key)) kept.set(key, wb.addImage({ buffer: (await make()).data, extension: 'png' })); return kept.get(key); };
  return { wb, used: new Set(), add, kept };
}
const gold = { style: 'medium', color: { argb: 'FF' + LINE.slice(1) } };
// What the head of a sheet shows, and the key under which its picture is kept.
const infoOf = (kind, type, g, o) => ({ badge: g.badge, mark: g.mark, count: g.rows.length, facts: factsOf(kind, type, g, o) }), headKey = (title, info) => JSON.stringify([title, info]);
const reportTitle = title => title.replace('كشف تفريغ', 'تقرير');
// A picture laid over the rows from r to `to`, from the first column to the last, that follows the widths of the columns.
const cover = (ws, id, r, n, to = r) => ws.addImage(id, { tl: { nativeCol: 0, nativeColOff: 0, nativeRow: r - 1, nativeRowOff: 0 }, br: { nativeCol: n, nativeColOff: 0, nativeRow: to, nativeRowOff: 0 }, editAs: 'twoCell' });
const wideOf = (ws, n) => { let w = 0; for (let i = 1; i <= n; i++) w += ws.getColumn(i).width * 7 + 5; return w * .75; };
const FLAT = 800; // the widest head, in points; a wider table has it over its first columns only
// The head at the top of a printed page: one picture, with the title kept in the cells under it for searching. Returns the next free row.
function head(b, ws, r, title, info, n) {
  const all = wideOf(ws, n), w = Math.min(all, FLAT), high = HEAD * (all > FLAT ? 1 : w / (info.w || 550.28)), id = b.kept.get(headKey(title, info));
  for (let i = 0; i < 4; i++) ws.getRow(r + i).height = high / 4;
  ws.mergeCells(r + 3, 1, r + 3, n); Object.assign(ws.getCell(r + 3, 1), { value: info.badge ? `${title} ${info.badge.label} ${info.badge.n}`.trim() : title, font: font(12, true, RED), alignment: mid });
  if (all > FLAT) ws.addImage(id, { tl: { col: 0, row: r - 1 }, ext: { width: w / .75, height: high / .75 } }); else cover(ws, id, r, n, r + 3);
  return r + 4;
}
const edge = { style: 'medium', color: { argb: 'FFFFFFFF' } };
function top(b, ws, r, title, heads, info, sizes = []) {
  r = head(b, ws, r, title, info, heads.length);
  heads.forEach((h, i) => Object.assign(ws.getCell(r, i + 1), { value: h, font: font(sizes[i] || 11.5, true, 'FFFFFF'), fill: fill(RED), alignment: mid, border: { left: edge, right: edge, bottom: gold } })); ws.getRow(r).height = 28;
  return r + 1;
}
function begin(b, name, title, heads, widths, o, landscape) {
  const ws = b.wb.addWorksheet(tab(b.used, name), { views: [{ rightToLeft: true, showGridLines: false }] });
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  top(b, ws, 1, title, heads, o.info, o.sizes);
  ws.pageSetup = { paperSize: 9, orientation: landscape ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .3, right: .3, top: .4, bottom: .6, header: .2, footer: .3 }, ...(landscape ? { printTitlesRow: '1:5' } : {}) };
  ws.headerFooter.oddFooter = `&C&"Tajawal,Regular"&9${landscape ? '&P' : ''}${o.total ? `&L&"Tajawal,Bold"&11${o.total}` : ''}&R&"Tajawal,Bold"&10${o.date ? `${o.dateName || 'التاريخ'}: ${o.date}` : ''}`;
  return ws;
}
function band(ws, r, c1, c2, text, { red, h, plain } = {}) {
  if (c2 > c1) ws.mergeCells(r, c1, r, c2);
  for (let c = c1; c <= c2; c++) ws.getCell(r, c).border = box;
  if (!plain) Object.assign(ws.getCell(r, c1), { value: text, font: font(red ? 12 : 11, true, red ? 'FFFFFF' : INK), fill: fill(red ? RED : SAND), alignment: mid, border: { ...box, bottom: gold } });
  ws.getRow(r).height = Math.max(ws.getRow(r).height || 0, h || 25);
}
// The report of a هدد التحدي group, on a page of its own.
function hadadXlsx(b, ws, r, n, title, info) {
  r = head(b, ws, r, title, info, n); ws.getRow(r++).height = 6;
  for (const t of ['عدد الحضور', 'عدد الغياب', 'الإجمالي']) { band(ws, r, 1, 2, t, { h: 32 }); band(ws, r++, 3, n, '', { plain: true }); } ws.getRow(r++).height = 8;
  for (const [title, count, look, body] of [['المتأهلون', HADAD.through, 'section', null], ['الإعادات', HADAD.again, 'green', LIGHT]]) {
    heading(b, ws, r++, n, title, look, 28);
    for (let i = 0; i < count; i += 2) {
      band(ws, r, 1, 1, i + 1, { h: 34 }); band(ws, r, 2, 2, '', { plain: true }); band(ws, r, 3, 3, i + 2); band(ws, r, 4, n, '', { plain: true }); dark(ws, r, 1, look); dark(ws, r, 3, look);
      if (body) for (const c of [2, 4]) ws.getCell(r, c).fill = fill(body.slice(1));
      r++;
    }
    ws.getRow(r++).height = 8;
  }
  heading(b, ws, r++, n, 'ملاحظات', 'sand', 28); band(ws, r, 1, n, '', { plain: true, h: 150 }); r++; ws.getRow(r++).height = 8;
  band(ws, r, 1, 2, 'يعتمد رئيس لجنة هدد التحدي', { h: 50 }); band(ws, r, 3, n, '', { plain: true });
  return r;
}
// A block heading, and a dark number cell beside the fields to fill in.
function heading(b, ws, r, n, text, look, h) { band(ws, r, 1, n, text, { h }); Object.assign(ws.getCell(r, 1), { fill: { type: 'pattern', pattern: 'none' }, border: {} }); cover(ws, b.kept.get(`${text}|${look}`), r, n); }
const dark = (ws, r, c, look) => Object.assign(ws.getCell(r, c), { fill: fill(look === 'green' ? GREEN.slice(1) : BADGE.slice(1)), font: font(12, true, BADGE_NO.slice(1)), border: box });
// The first column has room for the group above it; the widest column gives the difference.
const firstWide = (ws, badge) => { const more = badge && badge.n !== '' ? 10.8 - ws[0] : 0; if (more <= 0) return ws; const wide = ws.indexOf(Math.max(...ws)); return ws.map((w, i) => i === 0 ? w + more : i === wide ? w - more : w); };
const headings = (kind, o) => special(kind, o) ? [['المتأهلون', 'section', 27], ['الإعادات', 'green', 27], ['ملاحظات', 'sand', 27]] : [...resultRows(o) ? [[resultRows(o).head, 'section', 25]] : [], ['ملاحظات اللجنة', 'section', 25]];
// The drawings that stand under a table.
const picturesOf = async g => g.pictures ? g.pictures() : g.chart ? chartPictures(g.chart) : [];
export async function sheetsXlsx(ExcelJS, kind, type, groups, o, plans) {
  const b = await book(ExcelJS);
  for (const [gi, g] of groups.entries()) {
    if (g.o) ({ kind, o } = g);
    const cols = g.cols || sheetColumns(kind, type, o), total = cols.reduce((n, c) => n + c.w, 0), n = cols.length;
    const info = infoOf(kind, type, g, o), report = type === 'taf' && special(kind, o) && { ...info }, make = (t, x) => b.add(headKey(t, x), () => headPicture(t, x)); await make(g.title, info); if (report) await make(reportTitle(g.title), report);
    for (const [t, look, h] of type === 'taf' ? headings(kind, o) : []) await b.add(`${t}|${look}`, () => sectionPicture(t, look, h));
    // Every printed page gets its own block with the logos, because Excel does not repeat pictures from page to page.
    const plan = plans[gi].filter(p => !p.chart && !p.report), breaks = new Map(plan.slice(1).map(p => [p.list[0], p])), widths = firstWide(cols.map(c => c.w / total * 118), kind === 'hadad' ? null : g.badge), sizes = cols.map(c => headSize(c, c.w / total * 550)), ws = begin(b, g.tab, g.title, cols.map(c => c.head), widths, { ...o, info, sizes, date: g.date ?? o.date, dateName: g.dateName, total: totalOf(kind, type, g, o) });
    // A sheet of several pages is printed at 82%, so its rows are given the room that is left on the fullest page.
    const highs = g.rows.map((x, i) => Math.max(plan[0].rowHeight, 4 + 14 * Math.max(1, ...cols.map(c => { const v = c.draw === 'time' ? '' : c.get(x, i); return isWhole(c, v, c.w / total * 554) ? 1 : wrap(String(v ?? ''), c.w / total * 540 - 8, c.size || 11, true).length; }))));
    const res = type === 'taf' && !report && resultRows(o), closing = type !== 'taf' ? 18 : report ? 0 : 190 + (res ? 70 + res.rows.length * 42 : 0);
    const long = plan.length < 2 ? 1 : Math.min(1.14, ...plan.map((p, k) => (735 - (k === plan.length - 1 ? closing : 0)) / p.list.reduce((n, i) => n + highs[i], 0)));
    let r = 6;
    g.rows.forEach((x, i) => {
      if (breaks.has(i)) { ws.getRow(r - 1).addPageBreak(); r = top(b, ws, r, g.title, cols.map(c => c.head), info, sizes); }
      cols.forEach((c, j) => {
        const v = c.draw === 'time' ? '        :        :        ' : c.get(x, i), cell = ws.getCell(r, j + 1);
        cell.value = v === '' || v == null ? null : v; cell.border = box;
        cell.font = font(c.size || 11, c.bold !== false, (c.tint?.(v) || c.color || (c.draw ? GREY : INK)).replace('#', ''));
        cell.alignment = { ...mid, horizontal: c.align === 'r' ? 'right' : 'center', ...(c.align === 'r' ? { indent: 1 } : {}), ...(c.ltr ? { readingOrder: 'ltr' } : {}), ...(isWhole(c, v, c.w / total * 554) ? { wrapText: false, shrinkToFit: true } : {}) };
        if (typeof v === 'string') cell.numFmt = '@';
        const tile = !x.again && c.tile?.(v); if (tile || x.again || i % 2 && v !== '') cell.fill = fill(x.again ? AGAIN.slice(1) : tile ? tile.slice(1) : ZEB);
      });
      ws.getRow(r++).height = highs[i] * long;
    });
    if (g.sum) { g.sum.forEach((v, j) => Object.assign(ws.getCell(r, j + 1), { value: v === '' ? null : v, font: font(12, true, 'FFFFFF'), fill: fill(RED), border: box, alignment: mid })); ws.getRow(r++).height = 32; }
    if (report) { ws.getRow(r - 1).addPageBreak(); r = hadadXlsx(b, ws, r, n, reportTitle(g.title), report); }
    else if (type === 'taf') {
      r++;
      if (res) {
        heading(b, ws, r++, n, res.head, 'section', 25);
        band(ws, r, 1, 1, res.first); band(ws, r, 2, 2, 'الاسم'); band(ws, r++, 3, n, resultSecond(kind));
        for (const p of res.rows) { const h = res.rows.length > 3 ? 28 : 42; band(ws, r, 1, 1, p, { h }); dark(ws, r, 1); band(ws, r, 2, 2, '', { h, plain: true }); band(ws, r++, 3, n, '', { h, plain: true }); }
        r++;
      }
      band(ws, r, 1, 1, 'عدد الحضور', { h: 36 }); band(ws, r, 2, 2, '', { plain: true, h: 36 }); band(ws, r, 3, 3, 'عدد الغياب', { h: 36 }); band(ws, r, 4, 4, '', { plain: true, h: 36 });
      band(ws, r, 5, 5, `اعتماد رئيس لجنة ${COMMITTEE[kind]}`, { h: 36 }); ws.getCell(r, 5).font = font(9); band(ws, r, 6, 6, '', { plain: true, h: 36 }); r += 2;
      heading(b, ws, r++, n, 'ملاحظات اللجنة', 'section', 25); band(ws, r, 1, n, '', { plain: true, h: 80 });
    } else { ws.getCell(r, 1).value = g.foot ?? countText(o.noun, g); ws.getCell(r, 1).font = font(11); ws.getCell(r, 1).alignment = { horizontal: 'right', readingOrder: 'rtl' }; }
    // The day's chart stands under the table, or on pages of its own when the table fills one.
    const apart = plans[gi].some(p => p.chart); let more = report ? 1 : 0;
    for (const x of await picturesOf(g)) {
      if (apart) { ws.getRow(r).addPageBreak(); more++; } r += 2;
      const wide = widths.reduce((a, w) => a + w * 7 + 5, 0), high = wide * x.h / x.w, lines = Math.ceil(high * .75 / 20);
      for (let i = 0; i < lines; i++) ws.getRow(r + i).height = 20;
      ws.addImage(b.wb.addImage({ buffer: x.data, extension: 'png' }), { tl: { col: 0, row: r - 1 }, ext: { width: wide, height: high } }); r += lines;
    }
    // Excel ignores page breaks while it fits to pages, so a sheet of several pages is printed at a fixed scale.
    if (plan.length + more > 1) { ws.pageSetup.fitToPage = false; ws.pageSetup.scale = 82; } else ws.pageSetup.fitToHeight = 1;
    ws.pageSetup.printArea = `A1:${letter(n)}${r}`;
  }
  return b.wb.xlsx.writeBuffer();
}
export async function dataXlsx(ExcelJS, parts, o) {
  const b = await book(ExcelJS);
  for (const { name, title, sub, heads, rows } of parts) {
    const widths = heads.map((h, i) => Math.min(44, Math.max(10, h.length + 4, ...rows.map(r => String(r[i] ?? '').length + 3))));
    const info = { count: rows.length, ...(sub ? { sub } : {}), w: Math.min(FLAT, widths.reduce((n, w) => n + w * 7 + 5, 0) * .75) }; await b.add(headKey(title, info), () => headPicture(title, info, Math.max(550.28, info.w)));
    const ws = begin(b, name, title, heads, widths, { ...o, info }, true);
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
    const cols = [['الترتيب', 9, (r, i) => r.pos ?? i + 1], ['الاسم', 42, r => r.n], !hadad && ['الحجل', 30, r => r.r], ['الشريحة', 34, r => chipText(r.c)], [o.birdHead, 20, r => hadad ? '' : r.b]].filter(Boolean);
    ws.addRow(cols.map(c => c[0]));
    g.rows.forEach((r, i) => ws.addRow(cols.map(c => c[2](r, i))));
    cols.forEach((c, i) => { const x = ws.getColumn(i + 1); x.width = c[1]; if (/الحجل|الشريحة/.test(c[0])) x.numFmt = '@'; });
  }
  return wb.xlsx.writeBuffer();
}

// ---------- Word
async function word(D, sections, o, landscape, feet = [], art = new Map()) {
  const reg = await (await fetch(new URL('admin/fonts/Tajawal-Regular.ttf', document.baseURI))).arrayBuffer();
  const W = Math.round((landscape ? 841.89 : 595.28) * 20 - 800), line = { style: D.BorderStyle.SINGLE, size: 4, color: GRID }, borders = { top: line, bottom: line, left: line, right: line }, none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nob = { top: none, bottom: none, left: none, right: none };
  const run = (text, { size = 11, bold = true, color = INK, ltr, br } = {}) => new D.TextRun({ text, size: Math.round(size * 2), bold, color, font: 'Tajawal', rightToLeft: !ltr, ...(br ? { break: 1 } : {}) });
  const par = (kids, align = 'center', extra = {}) => new D.Paragraph({ children: kids, bidirectional: !extra.ltr, alignment: align === 'right' ? D.AlignmentType.START : align === 'left' ? D.AlignmentType.END : D.AlignmentType.CENTER, spacing: { before: 0, after: 0 }, ...extra });
  const cell = (s, w, st = {}) => new D.TableCell({ width: { size: Math.round(w), type: D.WidthType.DXA }, columnSpan: st.span, verticalAlign: D.VerticalAlign.CENTER, borders: st.nob ? nob : st.gold ? { ...borders, bottom: { style: D.BorderStyle.SINGLE, size: 10, color: LINE.slice(1) } } : borders, margins: { left: 60, right: 60, top: 0, bottom: 0 }, ...(st.fill ? { shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: st.fill } } : {}), children: st.kids || [par(String(s ?? '').split('\n').map((t, i) => run(t, { ...st, br: i > 0 })), st.align, st.ltr ? { ltr: true } : {})] });
  const row = (cells, h, head) => new D.TableRow({ children: cells, tableHeader: head, cantSplit: true, height: { value: Math.round(h * 20), rule: D.HeightRule.ATLEAST } });
  const table = (rows, widths) => new D.Table({ rows, width: { size: W, type: D.WidthType.DXA }, columnWidths: widths.map(Math.round), layout: D.TableLayoutType.FIXED, visuallyRightToLeft: true });
  const px = n => n / 20 / 72 * 96, wide = (p, text, span) => { const s = p.h / p.w; return new D.TableCell({ width: { size: W, type: D.WidthType.DXA }, columnSpan: span, borders: nob, margins: { left: 0, right: 0, top: 0, bottom: 0 }, children: [new D.Paragraph({ bidirectional: true, spacing: { before: 0, after: 0 }, run: { size: 2 }, children: [new D.ImageRun({ type: 'png', data: p.data, transformation: { width: Math.round(px(W)), height: Math.round(px(W) * s) }, altText: { title: text, description: text, name: text } })] })] }); };
  const small = () => new D.Paragraph({ children: [new D.TextRun({ text: '', size: 8 })], spacing: { before: 0, after: 0 } });
  const kit = { D, W, run, par, cell, row, table, small, wide, art };
  const foot = f => [...(f.date ? [run(`${f.dateName || 'التاريخ'}: `, { size: 9.5, color: RED }), run(f.date, { size: 9.5, bold: false })] : [run('')]), ...(f.total ? [run('\t'), run(f.total, { size: 11, color: RED })] : [])];
  const doc = new D.Document({
    creator: 'جمعية القناص القطرية', title: o.name, fonts: [{ name: 'Tajawal', data: new Uint8Array(reg) }],
    styles: { default: { document: { run: { font: 'Tajawal', size: 22 } } } },
    sections: sections.map((draw, at) => ({
      properties: { page: { size: { width: 11906, height: 16838, orientation: landscape ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT }, margin: { top: 340, bottom: 500, left: 400, right: 400, header: 200, footer: 250 } } },
      footers: { default: new D.Footer({ children: [par(foot({ ...o, ...feet[at] }), 'right', { tabStops: [{ type: 'right', position: W }], border: { top: { style: D.BorderStyle.SINGLE, size: 8, color: RED, space: 4 } } })] }) },
      children: draw(kit),
    })),
  });
  return D.Packer.toBlob(doc);
}
const listTable = (k, title, cols, rows, heights, info, last, from = 0) => {
  const total = cols.reduce((n, c) => n + c.w, 0), ws = cols.map(c => c.w / total * k.W);
  const line = (cells, ...rest) => k.row(cells.map(([text, st], i) => k.cell(text, ws[i], st)), ...rest);
  return k.table([
    k.row([k.wide(k.art.get(headKey(title, info)), info.badge ? `${title} ${info.badge.label} ${info.badge.n}` : title, cols.length)], HEAD, true),
    line(cols.map((c, i) => [c.head, { fill: RED, color: 'FFFFFF', size: headSize(c, ws[i] / 20 - 2), gold: true }]), 27, true),
    ...rows.map((r, at) => [r, at + from]).map(([r, n]) => line(cols.map((c, i) => { const v = c.draw === 'time' ? ':          :' : c.get(r, n), tile = c.tile?.(v); return [v, { size: isWhole(c, v, ws[i] / 20) ? fit(String(v ?? ''), ws[i] / 20 - 9, c.size || 11) : c.size || 11, bold: c.bold !== false, color: (c.tint?.(v) || c.color || INK).replace('#', ''), align: c.align === 'r' ? 'right' : 'center', ltr: c.ltr, fill: r.again ? AGAIN.slice(1) : tile ? tile.slice(1) : n % 2 && v !== '' ? ZEB : undefined }]; }), heights)),
    ...last ? [line(last.map(v => [v, { fill: RED, color: 'FFFFFF', size: 12 }]), 32)] : [],
  ], ws);
};
const block = (k, title, look, span, h) => k.row([k.wide(k.art.get(`${title}|${look}`), title, span)], h);
function hadadDocx(k, title, info) {
  const share = [.06, .44, .06, .44].map(x => x * k.W), six = [.16, .17, .16, .17, .16, .18].map(x => x * k.W);
  const slots = (title, count, look, body, no) => k.table([block(k, title, look, 4, 27), ...Array.from({ length: count / 2 }, (_, i) => k.row([k.cell(i * 2 + 1, share[0], no), k.cell('', share[1], { fill: body }), k.cell(i * 2 + 2, share[2], no), k.cell('', share[3], { fill: body })], 33))], share);
  return [new k.D.Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0 }, children: [new k.D.TextRun({ text: '', size: 2 })] }), k.table([k.row([k.wide(k.art.get(headKey(title, info)), title, 1)], HEAD)], [k.W]), k.table([k.row(['عدد الحضور', '', 'عدد الغياب', '', 'الإجمالي', ''].map((t, i) => k.cell(t, six[i], t ? { fill: SAND, color: RED, size: 13 } : {})), 38)], six), k.small(), slots('المتأهلون', HADAD.through, 'section', undefined, { fill: BADGE.slice(1), color: BADGE_NO.slice(1), size: 14 }), k.small(), slots('الإعادات', HADAD.again, 'green', LIGHT.slice(1), { fill: GREEN.slice(1), color: 'FFFFFF', size: 14 }), k.small(),
    k.table([block(k, 'ملاحظات', 'sand', 1, 27), k.row([k.cell('', k.W)], 120)], [k.W]), k.small(), k.table([k.row([k.cell('يعتمد رئيس لجنة هدد التحدي', k.W * .36, { fill: SAND, color: RED, size: 13 }), k.cell('', k.W * .64)], 46)], [k.W * .36, k.W * .64])];
}
export async function sheetsDocx(D, kind, type, groups, o, plans) {
  const art = new Map(), charts = new Map();
  for (const g of groups) if (g.chart || g.pictures) charts.set(g, await picturesOf(g));
  const infos = groups.map(g => infoOf(g.o ? g.kind : kind, type, g, g.o || o));
  for (const [i, g] of groups.entries()) for (const t of type === 'taf' && special(kind, o) ? [g.title, reportTitle(g.title)] : [g.title]) art.set(headKey(t, infos[i]), await headPicture(t, infos[i]));
  if (type === 'taf') for (const [t, look, h] of headings(kind, o)) art.set(`${t}|${look}`, await sectionPicture(t, look, h));
  return word(D, groups.map((g, gi) => k => {
    const cols = g.cols || sheetColumns(kind, type, o);
    // Word breaks a long table by itself: the rows of هدد التحدي are of a height that breaks it after the same bird as on the other sheets.
    const pages = plans[gi].filter(p => !p.chart && !p.report), first = pages[0].list.length, room = 795 - HEAD - 28;
    // With a set number of birds on each page, every page is a table of its own.
    const need = l => l.reduce((n, i) => n + Math.max(0, ...cols.map(c => c.draw ? 0 : wrap(String(c.get(g.rows[i], i) ?? ''), c.w / cols.reduce((n, c) => n + c.w, 0) * 540 - 8, c.size || 11).length - 2)) * 14, 0);
    const out = g.even || g.first ? pages.flatMap((p, i) => [...i ? [new k.D.Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0 }, children: [new k.D.TextRun({ text: '', size: 2 })] })] : [], listTable(k, g.title, cols, p.list.map(x => g.rows[x]), Math.min(p.rowHeight, (room - 8 - need(p.list) - (i ? 16 : 0) - (i < pages.length - 1 ? 0 : type === 'taf' ? g.even ? 138 : 190 : 24)) / p.list.length), infos[gi], null, p.list[0])]) : [listTable(k, g.title, cols, g.rows, kind === 'hadad' && pages.length > 1 ? (room / first + room / (first + 1)) / 2 : pages[0].rowHeight, infos[gi], g.sum)];
    if (type !== 'taf') return [...out, ...kind === 'hadad' && !g.foot ? [k.small()] : [k.par([k.run(g.foot ?? countText(o.noun, g))], 'right', { spacing: { before: 80 } })], ...(charts.get(g) || []).flatMap(x => [k.small(), k.table([k.row([k.wide(x, 'رسم الحضور والغياب والمتأهلين', 1)], x.h)], [k.W])])];
    if (special(kind, o)) return [...out, ...hadadDocx(k, reportTitle(g.title), infos[gi])];
    const res = resultRows(o);
    if (res) {
      const w = [k.W * .18, k.W * .5, k.W * .32], h = res.rows.length > 4 ? 26 : res.rows.length === 4 ? 30 : 42;
      out.push(k.small(), k.table([block(k, res.head, 'section', 3, 25), k.row([res.first, 'الاسم', resultSecond(kind)].map((t, i) => k.cell(t, w[i], { fill: SAND })), 23), ...res.rows.map(r => k.row([k.cell(r, w[0], { fill: BADGE.slice(1), color: BADGE_NO.slice(1), size: 12 }), k.cell('', w[1]), k.cell('', w[2])], h))], w));
    }
    const w = [.12, .1, .12, .1, .26, .3].map(x => x * k.W);
    out.push(k.small(), k.table([k.row(['عدد الحضور', '', 'عدد الغياب', '', `اعتماد رئيس لجنة ${COMMITTEE[kind]}`, ''].map((t, i) => k.cell(t, w[i], t ? { fill: SAND, gold: true } : {})), 36)], w));
    if (g.even) out.push(k.small(), k.table([k.row([k.cell('ملاحظات اللجنة', k.W * .22, { fill: SAND, gold: true }), k.cell('', k.W * .78)], 48)], [k.W * .22, k.W * .78]), k.small());
    else out.push(k.small(), k.table([block(k, 'ملاحظات اللجنة', 'section', 1, 25), k.row([k.cell('', k.W)], 78)], [k.W]), k.small());
    return out;
  }), o, false, groups.map(g => ({ date: g.date ?? o.date, dateName: g.dateName, total: totalOf(kind, type, g, o) })), art);
}
export async function dataDocx(D, title, heads, rows, o) {
  const info = { count: rows.length }, art = new Map([[headKey(title, info), await headPicture(title, info, 796.89)]]);
  const cols = heads.map((head, i) => ({ head, headSize: 8, size: 8, bold: false, w: Math.max(6, ...rows.map(r => Math.min(26, String(r[i] ?? '').length))) + 1.5, get: r => r[i] }));
  return word(D, [k => [listTable(k, title, cols, rows, 18, info), k.small()]], o, true, [], art);
}

// ---------- box labels: `list` holds a box for each label, and `made` its picture
export async function labelsXlsx(ExcelJS, size, list, made) {
  const wb = new ExcelJS.Workbook(), ids = new Map([...made].map(([b, p]) => [b, wb.addImage({ buffer: p.data, extension: 'jpeg' })])), small = size === 'label', ws = wb.addWorksheet('ليبل الصناديق', { views: [{ rightToLeft: true, showGridLines: false }] });
  const one = [...made.values()][0], EMU = 36000, across = small ? 3 : 1, w = small ? 66 : one.w, h = small ? 28 : one.h + 1.5, parts = small ? 1 : 2, page = small ? 10 : parts, gap = small ? 1.2 : 0;
  for (let i = 1; i <= across; i++) ws.getColumn(i).width = ((small ? 65.4 : w) / 25.4 * 96 - 5) / 7;
  const rows = Math.ceil(list.length / across) * parts, cut = { style: 'dashed', color: { argb: 'FF9A9A9A' } };
  for (let r = 1; r <= rows; r++) {
    const row = ws.getRow(r); row.height = h / parts / 25.4 * 72; if (r % page === 0 && r < rows) row.addPageBreak();
    if (small) for (let i = 1; i <= across; i++) row.getCell(i).border = { top: cut, bottom: cut, left: cut, right: cut };
  }
  list.forEach((b, i) => { const p = made.get(b); ws.addImage(ids.get(b), { tl: { nativeCol: i % across, nativeColOff: gap * EMU, nativeRow: Math.floor(i / across) * parts, nativeRowOff: gap * EMU }, ext: { width: p.w / 25.4 * 96, height: p.h / 25.4 * 96 }, editAs: 'oneCell' }); });
  const side = small ? .1 : .15, top = small ? .3 : .12;
  ws.pageSetup = { paperSize: size === 'a5' ? 11 : 9, orientation: small ? 'portrait' : 'landscape', scale: 100, horizontalCentered: true, margins: { left: side, right: side, top, bottom: small ? .2 : .08, header: 0, footer: 0 }, printArea: `A1:${letter(across)}${rows}` };
  return wb.xlsx.writeBuffer();
}
export async function labelsDocx(D, size, list, made) {
  const small = size === 'label', tw = mm => Math.round(mm / 25.4 * 1440), px = mm => mm / 25.4 * 96, tight = { before: 0, after: 0 };
  const run = b => { const p = made.get(b); return new D.ImageRun({ type: 'jpg', data: p.data, transformation: { width: px(p.w), height: px(p.h) }, altText: { title: b.name, description: `صندوق ${b.n} ${b.name}`, name: `صندوق ${b.n}` } }); };
  const page = (w, h, top, side, bottom) => ({ page: { size: { width: tw(Math.min(w, h)), height: tw(Math.max(w, h)), orientation: w > h ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT }, margin: { top: tw(top), bottom: tw(bottom), left: tw(side), right: tw(side), header: 0, footer: 0 } } });
  let children, properties;
  if (small) {
    const cut = { style: D.BorderStyle.DASHED, size: 4, color: '9A9A9A' }, borders = { top: cut, bottom: cut, left: cut, right: cut }, rows = [];
    for (let i = 0; i < list.length; i += 3) rows.push(new D.TableRow({ cantSplit: true, height: { value: tw(28), rule: D.HeightRule.EXACT }, children: [0, 1, 2].map(j => new D.TableCell({ width: { size: tw(66), type: D.WidthType.DXA }, borders, verticalAlign: D.VerticalAlign.CENTER, margins: { left: 0, right: 0, top: 0, bottom: 0 }, children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: tight, children: list[i + j] ? [run(list[i + j])] : [] })] })) }));
    children = [new D.Table({ visuallyRightToLeft: true, layout: D.TableLayoutType.FIXED, alignment: D.AlignmentType.CENTER, width: { size: tw(198), type: D.WidthType.DXA }, columnWidths: [tw(66), tw(66), tw(66)], rows }), new D.Paragraph({ spacing: { ...tight, line: 20, lineRule: D.LineRuleType.EXACT }, children: [] })]; properties = page(210, 297, 8, 6, 5);
  } else { const k = size === 'a5' ? 210 / 297 : 1; children = list.map((b, i) => new D.Paragraph({ pageBreakBefore: i > 0, alignment: D.AlignmentType.CENTER, spacing: tight, children: [run(b)] })); properties = page(297 * k, 210 * k, 6 * k, 5 * k, 2 * k); }
  return D.Packer.toBlob(new D.Document({ styles: { default: { document: { run: { font: 'Tajawal' } } } }, sections: [{ properties, children }] }));
}
