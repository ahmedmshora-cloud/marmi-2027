// The payment letters: one page to print on the letterhead of the association, with the list of winners and their bank details, as positioned pages and as a Word file.
import { measure, wrap, IMAGES, INK, MAROON, SAND, GRID, PORTRAIT } from './sheets.js?v=20270101a';

const [W, H] = PORTRAIT, MM = 72 / 25.4, EDGE = 48, LINE = '#6E5A52', RED = '#A3201A';
export const money = n => n.toLocaleString('en-US');

// ---------- amounts in words
const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], HUNDREDS = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
function small(n) { const h = n / 100 | 0, r = n % 100, out = h ? [HUNDREDS[h]] : []; if (r) out.push(r < 20 ? ONES[r] : [ONES[r % 10], TENS[r / 10 | 0]].filter(Boolean).join(' و')); return out.join(' و'); }
// `last`: the counted word follows directly, so the pair loses its last letter (مئتا ألف).
const scale = (n, one, two, few, many) => { const r = n % 100; return n === 1 ? one : n === 2 ? two : `${small(n).replace(/مئتان$/, 'مئتا')} ${r > 2 && r < 11 ? few : many}`; };
export function words(n) {
  if (!n) return 'صفر';
  const m = Math.floor(n / 1e6), t = Math.floor(n % 1e6 / 1000), r = n % 1000, out = [];
  if (m) out.push(scale(m, 'مليون', r || t ? 'مليونان' : 'مليونا', 'ملايين', 'مليون')); if (t) out.push(scale(t, 'ألف', r ? 'ألفان' : 'ألفا', 'آلاف', 'ألف')); if (r) out.push(small(r).replace(/مئتان$/, 'مئتا'));
  return out.join(' و');
}
export const inWords = n => `فقط ${words(n)} ريال قطري لا غير`;

// ---------- the pages
const blank = () => ({ w: W, h: H, ops: [] });
const text = (p, s, x, y, o = {}) => { if (s) p.ops.push({ t: 'txt', s: String(s), x, y, size: 12, bold: true, color: INK, align: 'r', ...o }); };
// Without a colour the watermark of the letterhead shows through.
const box = (p, x, y, w, h, fill) => p.ops.push({ t: 'rect', x, y, w, h, fill, stroke: LINE });
function cell(p, x, y, w, h, s, { size = 11.5, bold = true, ltr, fill, color = INK, align = 'c' } = {}) {
  box(p, x, y, w, h, fill); const lines = wrap(s, w - 8, size, bold), lh = size * 1.25; let at = y + h / 2 - (lines.length - 1) * lh / 2 + size * .32;
  for (const l of lines) { text(p, l, align === 'r' ? x + w - 6 : x + w / 2, at, { size, bold, ltr, color, align }); at += lh; }
}
const shares = (list, w, right) => { const sum = list.reduce((a, b) => a + b, 0); let x = right; return list.map(n => { const c = n / sum * w; x -= c; return [x, c]; }); };
const tall = (cells, at, size, least) => Math.max(least, ...cells.map((s, i) => wrap(s ?? '', at[i][1] + (cells[i + 1] === null ? at[i + 1][1] : 0) - 8, size, true).length * size * 1.25 + 7));

// A table that goes on over as many pages as it needs. `turn` opens the next page and gives the place where it starts.
function table(p, y, bottom, turn, { heads, widths, rows, ltr, size, least, right = W - EDGE, width = W - EDGE * 2, foot }) {
  const at = shares(widths, width, right), top = () => { heads.forEach((t, i) => cell(p, at[i][0], y, at[i][1], least + 1, t, { size: size + .5, fill: SAND, color: MAROON })); y += least + 1; };
  const footRoom = foot ? least + 4 : 0; top();
  rows.forEach((r, n) => {
    const h = tall(r, at, size, least); if (y + h + (n === rows.length - 1 ? footRoom : 0) > bottom) { [p, y] = turn(); top(); }
    // One wide cell in place of several: a winner without bank details is paid by cheque.
    r.forEach((s, i) => { if (s !== null) { const wide = r[i + 1] === null, [x, w] = wide ? [at[i + 1][0], at[i][1] + at[i + 1][1]] : at[i]; cell(p, x, y, w, h, s, { size: wide ? size - .5 : size, ltr: ltr?.[i] && !wide, bold: true }); } }); y += h;
  });
  if (foot) { const [x, w] = at.at(-1); cell(p, x, y, w, least + 4, foot[1], { size: size + .5, fill: SAND }); cell(p, x + w, y, width - w, least + 4, foot[0], { size: size + .5, fill: SAND }); y += least + 4; }
  return [p, y];
}
const winnersTable = (m, size, least) => ({ size, least, heads: ['م', 'اسم الفائز', m.placeHead || 'المركز', 'المبلغ'], widths: [6, 52, 22, 20], rows: m.rows.map((r, i) => [String(i + 1), r.name, r.place, r.amount]), foot: [`الإجمالي (${m.words})`, m.blank ? '' : money(m.total)] });
const bankTable = (m, size, least) => ({ size, least, heads: ['Swift Code', 'Beneficiary IBAN', 'ID.NO', 'Beneficiary Name'], widths: [15, 38, 16, 31], ltr: [true, true, true, true], rows: m.banks.map(b => b.cheque ? [b.cheque, null, b.id, b.en] : [b.swift, b.iban, b.id, b.en]) });

// One try at the letter with everything on one page, `air` more between its parts. Returns how far down it reaches.
const PARTS = 8;
function lay(m, k, whole, air = 0) {
  const p = blank(), right = W - EDGE, wide = W - EDGE * 2, s = n => n * k; let y = m.top * MM + s(13);
  if (m.head) p.ops.push({ t: 'img', id: m.head, x: 0, y: 0, w: W, h: H });
  text(p, `التاريخ: ${m.date}`, right, y, { size: s(11.5) }); if (m.ref) text(p, `الرقم: ${m.ref}`, EDGE, y, { size: s(11.5), align: 'l' }); y += s(29) + air;
  m.to.forEach((t, i) => { text(p, t, right, y, { size: s(15.5) }); if (!i) text(p, m.respect, EDGE + 24, y, { size: s(15.5), align: 'l' }); y += s(21.5); }); y += s(4) + air / 2;
  text(p, m.greeting, right, y, { size: s(14.5) }); y += s(33) + air;
  for (const t of wrap(`الموضوع: ${m.subject}`, wide, s(15), true)) { const w = measure(t, s(15), true); text(p, t, W / 2, y, { size: s(15), align: 'c' }); p.ops.push({ t: 'line', x1: W / 2 - w / 2, x2: W / 2 + w / 2, y1: y + s(4.4), y2: y + s(4.4), color: INK, width: .8 }); y += s(21); } y += s(9) + air / 2;
  for (const t of wrap(m.body, wide, s(14), false)) { text(p, t, right, y, { size: s(14), bold: false }); y += s(whole ? 21 : 25); } y += s(whole ? -4 : 14) + air / 2;
  if (whole) {
    [, y] = table(p, y, 1e9, null, winnersTable(m, s(12), s(m.blank ? m.room : 24))); y += s(19) + air / 2;
    if (m.note) { for (const t of wrap(m.note, wide, s(12.5), true)) { text(p, t, right, y, { size: s(12.5) }); y += s(18); } y += s(5); }
    if (m.banks.length) { text(p, 'البيانات البنكية:', right, y, { size: s(13), color: RED }); [, y] = table(p, y + s(8), 1e9, null, bankTable(m, s(9.6), s(m.blank ? m.room - 2 : 21))); y += s(26) + air; }
  } else if (m.note) { for (const t of wrap(m.note, wide, s(13), true)) { text(p, t, right, y, { size: s(13) }); y += s(20); } y += s(12); }
  text(p, m.closing, W / 2, y, { size: s(15), align: 'c' }); y += s(29) + air;
  // The attachments on the right, and the signature beside them with room to sign above the name.
  let at = y; text(p, 'المرفقات:', right, at, { size: s(10.5) }); at += s(15); for (const t of m.attach) { text(p, `- ${t}`, right, at, { size: s(10.5), bold: false }); at += s(14.5); }
  y += s(46) + air * 2; m.sign.forEach((t, i) => { text(p, t, EDGE + 118, y, { size: s(i ? 14 : 15.5), align: 'c' }); y += s(20); });
  return [p, Math.max(y - s(14), at - s(8))];
}
const signed = m => ({ ...m, sign: m.sign.filter(Boolean) });
// The bank details start on a page of their own when they would be cut in two.
const apart = m => m.rows.length + m.banks.length > 22;
// A short list stands inside the letter. A long one, or one that would make the letter too small to read, goes on pages of its own after it.
export function letterPages(model) {
  const m = signed(model), bottom = H - m.bottom * MM, fit = (x, whole, least) => { for (let k = 1; k >= least; k -= .02) { const [p, y] = lay(x, k, whole); if (y <= bottom) return lay(x, k, whole, Math.min(14, (bottom - y) / PARTS))[0]; } return null; };
  const one = m.rows.length <= 8 && fit(m, true, .76); if (one) return [one];
  const long = { ...m, body: m.long }, pages = [fit(long, false, .6) || lay(long, .6, false)[0]];
  const fresh = title => { const p = blank(), y = m.top * MM + 16; if (m.head) p.ops.push({ t: 'img', id: m.head, x: 0, y: 0, w: W, h: H }); text(p, title, W / 2, y, { size: 14, align: 'c', color: MAROON }); pages.push(p); return [p, y + 12]; };
  const list = `كشف أسماء الفائزين ب${m.of}`; let [p, y] = fresh(list); [p, y] = table(p, y, bottom, () => fresh(list), winnersTable(m, 11.5, 22));
  if (m.banks.length) { const title = `البيانات البنكية للفائزين ب${m.of}`; if (apart(m)) [p, y] = fresh(title); else { y += 26; text(p, title, W / 2, y, { size: 14, align: 'c', color: MAROON }); y += 12; } table(p, y, bottom, () => fresh(title), bankTable(m, 9.4, 21)); }
  pages.forEach((x, i) => text(x, `${i + 1} / ${pages.length}`, W / 2, bottom + 11, { size: 9, bold: false, align: 'c', ltr: true }));
  return pages;
}
// On the screen the place of the letterhead is shown, but it is not printed.
export const withGuide = (pages, top, bottom) => pages.map(p => ({ ...p, ops: [{ t: 'rect', x: 0, y: 0, w: W, h: top * MM - 4, fill: '#F3EEE8' }, { t: 'rect', x: 0, y: H - bottom * MM + 16, w: W, h: bottom * MM - 16, fill: '#F3EEE8' }, { t: 'txt', s: 'مكان ترويسة الجمعية، ما ينطبع', x: W / 2, y: top * MM / 2, size: 13, bold: true, color: '#9A8A80', align: 'c' }, ...p.ops] }));

// An empty letter to fill in by hand: the same wording and layout, with room to write.
export function blankLetter(m, count, places) {
  const dots = n => '.'.repeat(n), rows = Array.from({ length: count }, (_, i) => ({ name: '', place: places[i], amount: '' }));
  return { ...m, blank: true, room: count > 3 ? 25 : 31, date: `${dots(8)} / ${dots(8)} / ${dots(10)}`, ref: '', rows, total: 0, words: `فقط ${dots(40)} ريال قطري لا غير`, note: '', banks: rows.map(() => ({ en: '', id: '', iban: '', swift: '', cheque: '' })) };
}

// ---------- the documents of the winners: each picture on a page, the two sides of a card together
let made = 0;
// `pdf` is the same picture as a drawing, for a sharper PDF.
export function useImage(blob, ratio, pdf) { const id = `up${++made}`; IMAGES[id] = [URL.createObjectURL(blob), ratio, pdf]; return id; }
export function imagePages(list, title) {
  const out = [], half = list.length > 1 && list.every(x => x.card), each = half ? 2 : 1;
  for (let i = 0; i < list.length; i += each) {
    const p = blank(); text(p, title, W - 36, 34, { size: 12.5, color: MAROON }); p.ops.push({ t: 'line', x1: 36, x2: W - 36, y1: 43, y2: 43, color: GRID, width: 1 });
    const room = (H - 92) / each; list.slice(i, i + each).forEach(({ id }, n) => { const r = IMAGES[id][1], w = Math.min(W - 72, (room - 16) * r), h = w / r; p.ops.push({ t: 'img', id, x: (W - w) / 2, y: 58 + n * room + (half ? (room - 16 - h) / 2 : 0), w, h }); }); out.push(p);
  }
  return out;
}

// ---------- Word
export async function letterDocx(D, model, art) {
  const m = signed(model), one = letterPages(m).length === 1, font = await (await fetch(new URL('admin/fonts/Tajawal-Regular.ttf', document.baseURI))).arrayBuffer(), full = 11906 - 1600;
  const run = (s, { size = 13, bold = true, color = INK, ltr, underline } = {}) => new D.TextRun({ text: s, size: Math.round(size * 2), bold, color: color.slice(1), font: 'Tajawal', rightToLeft: !ltr, ...(underline ? { underline: {} } : {}) });
  const par = (kids, align = 'START', after = 80, more = {}) => new D.Paragraph({ children: [kids].flat(), bidirectional: true, alignment: D.AlignmentType[align], spacing: { before: 0, after }, ...more });
  const side = { style: D.BorderStyle.SINGLE, size: 6, color: LINE.slice(1) }, borders = { top: side, bottom: side, left: side, right: side }, none = { style: D.BorderStyle.NONE, size: 0, color: 'auto' }, half = Math.round(full * .47);
  const make = ({ heads, widths, rows, ltr, foot }, size) => { // rows that are filled in by hand (m.room) are taller
    const sum = widths.reduce((a, b) => a + b, 0), w = widths.map(x => Math.round(x / sum * full)), tc = (s, i, o = {}) => new D.TableCell({ width: { size: o.w || w[i], type: D.WidthType.DXA }, columnSpan: o.span, borders, verticalAlign: D.VerticalAlign.CENTER, margins: { left: 60, right: 60, top: 30, bottom: 30 }, ...(o.fill ? { shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: SAND.slice(1) } } : {}), children: [new D.Paragraph({ bidirectional: !o.ltr, alignment: D.AlignmentType.CENTER, spacing: { before: 0, after: 0 }, children: [run(s, { size, color: o.color, ltr: o.ltr })] })] }), tr = (children, head) => new D.TableRow({ children, cantSplit: true, tableHeader: head, ...(m.blank && !head ? { height: { value: m.room * 18, rule: D.HeightRule.ATLEAST } } : {}) });
    return new D.Table({ width: { size: full, type: D.WidthType.DXA }, columnWidths: w, layout: D.TableLayoutType.FIXED, visuallyRightToLeft: true, rows: [tr(heads.map((t, i) => tc(t, i, { fill: true, color: MAROON, ltr: ltr?.[i] })), true), ...rows.map(r => tr(r.flatMap((s, i) => s === null ? [] : [r[i + 1] === null ? tc(s, i, { span: 2, w: w[i] + w[i + 1] }) : tc(s, i, { ltr: ltr?.[i] })]))), ...(foot ? [tr([tc(foot[0], 0, { span: w.length - 1, w: full - w.at(-1), fill: true }), tc(foot[1], 0, { w: w.at(-1), fill: true })])] : [])] });
  };
  const winners = make(winnersTable(m), 11.5), banks = m.banks.length ? [par(run('البيانات البنكية:', { size: 13, color: RED }), 'START', 60, { spacing: { before: 160, after: 60 }, pageBreakBefore: !one && apart(m) }), make(bankTable(m), 9)] : [], left = { tabStops: [{ type: 'right', position: full - 200 }] };
  const page = [
    par([run(`التاريخ: ${m.date}`, { size: 11.5 }), ...(m.ref ? [run('\t'), run(`الرقم: ${m.ref}`, { size: 11.5 })] : [])], 'START', 200, left),
    ...m.to.map((t, i) => par([run(t, { size: 15 }), ...(i ? [] : [run('\t'), run(m.respect, { size: 15 })])], 'START', 20, left)), par(run(m.greeting, { size: 14 }), 'START', 200),
    par(run(`الموضوع: ${m.subject}`, { size: 14.5, underline: true }), 'CENTER', 140), par(run(one ? m.body : m.long, { size: 13.5, bold: false }), 'BOTH', 120), ...(one ? [winners] : []),
    ...(m.note ? [par(run(m.note, { size: 12.5 }), 'START', 60, { spacing: { before: 140, after: 60 } })] : []), ...(one ? banks : []),
    par(run(m.closing, { size: 14.5 }), 'CENTER', 160, { spacing: { before: 220, after: 160 } }),     new D.Table({ width: { size: full, type: D.WidthType.DXA }, columnWidths: [half, full - half], layout: D.TableLayoutType.FIXED, visuallyRightToLeft: true, borders: D.TableBorders.NONE, rows: [new D.TableRow({ cantSplit: true, children: [
      [par(run('المرفقات:', { size: 10.5 }), 'START', 0), ...m.attach.map(t => par(run(`- ${t}`, { size: 10.5, bold: false }), 'START', 0))],
      m.sign.length ? m.sign.map((t, i) => par(run(t, { size: i ? 14 : 15 }), 'CENTER', 0, { spacing: { before: i ? 0 : 640, after: 0 } })) : [par(run(''))],
    ].map((children, i) => new D.TableCell({ width: { size: i ? full - half : half, type: D.WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children })) })] }),
  ];
  if (!one) page.push(par(run(`كشف أسماء الفائزين ب${m.of}`, { size: 14, color: MAROON }), 'CENTER', 120, { pageBreakBefore: true }), winners, ...banks);
  const head = art && new D.Header({ children: [new D.Paragraph({ children: [new D.ImageRun({ type: art.type, data: art.data, transformation: { width: 794, height: 1123 }, floating: { horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true, wrap: { type: D.TextWrappingType.NONE } } })] })] });
  return D.Packer.toBlob(new D.Document({ creator: 'جمعية القناص القطرية', title: m.subject, fonts: [{ name: 'Tajawal', data: new Uint8Array(font) }], styles: { default: { document: { run: { font: 'Tajawal', size: 26 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: Math.round(m.top * 56.7), bottom: Math.round(m.bottom * 56.7), left: 800, right: 800, header: 300, footer: 300 } } }, ...(head ? { headers: { default: head } } : {}), children: page }] }));
}
