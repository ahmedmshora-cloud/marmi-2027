// The page of news «حصاد اليوم», for the chairman and the head of the committee: the story of a day, its figures, what each competition brought, the repeats,
// the next day, and the report as a file. app.js gives it final results alone and it writes itself from them; nobody types any of it.
import { h, button, plural } from './ui.js?v=20270102r';
import { start, fit, measure, FRAME, PORTRAIT, MAROON, SAND, LINE, GREY } from './sheets.js?v=20270102r';

// Whole photographs of real falcons, each with its author and licence (admin/img/harvest.txt). None is from Marmi, and the page says so. `w`, `h`: the shape of the picture.
export const PHOTOS = [
  { id: 'hur', w: 900, h: 1265, by: 'Qatari', lic: 'CC BY 2.0', alt: 'صقر حر على يد صقاره في بر قطر' },
  { id: 'jeer', w: 900, h: 1251, by: 'P. Hughes', lic: 'CC BY 4.0', alt: 'صقر جير أبيض على وكره في الدوحة' },
  { id: 'saker', w: 900, h: 1350, by: 'GoatBerr', lic: 'CC BY-SA 4.0', alt: 'صقر حر على يد مدربه' },
  { id: 'shahin', w: 1000, h: 667, by: 'Hari K Patibanda', lic: 'CC BY 2.0', alt: 'شاهين لحظة الانطلاق' },
  { id: 'sacre', w: 1000, h: 673, by: 'Quartl', lic: 'CC BY-SA 3.0', alt: 'صقر حر عن قرب' },
  { id: 'burqa', w: 1000, h: 666, by: 'Alha2022', lic: 'CC BY-SA 4.0', alt: 'صقر لابس البرقع' },
];
const DUNE = { by: 'Nmvriend', lic: 'CC BY-SA 4.0' }, src = x => new URL(`./img/falcon-${x.id}.webp`, import.meta.url).href, photoOf = i => PHOTOS[(i % PHOTOS.length + PHOTOS.length) % PHOTOS.length];

export const wentText = n => n === 1 ? 'متأهل واحد' : n === 2 ? 'متأهلان' : `${n} ${n % 100 > 2 && n % 100 < 11 ? 'متأهلين' : 'متأهلًا'}`;
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'];
// A share of the birds that came, of all the birds: one that was given a repeat came.
export const rate = t => t.all ? `${(t.here / t.all * 100).toFixed(1).replace(/\.0$/, '')}%` : '--';
// What a competition says of its day: the winners first, then those who go through.
const headOf = x => x.won.length ? `${x.won[0].name} في المركز ${PLACE[x.won[0].place]}` : x.went.length ? `${wentText(x.went.length)} إلى ${x.next}` : !x.sure || !x.chooses ? 'النتائج مستمرة' : x.t.here ? 'لم يتأهل أحد' : 'لم يحضر أحد';
const rateRow = (name, t) => h('li', {}, h('b', {}, name), h('span', {}, `${t.here} من ${t.all}`), h('i', { dir: 'ltr' }, rate(t)));
const came = (title, t, sure, birds) => h('div', { class: 'hv-came' }, h('div', {}, h('b', { dir: 'ltr' }, sure ? rate(t) : t.here), h('span', {}, title, h('small', {}, `حضر ${birds(t.here)} من ${t.all}`))), h('div', { class: 'hv-bar', 'aria-hidden': 'true' }, h('i', { class: 'k-in', style: `width:${t.all ? t.here / t.all * 100 : 0}%` })));
export function leadOf(d) {
  const x = [...d.races].sort((a, b) => b.won.length - a.won.length || b.went.length - a.went.length)[0];
  if (x?.won.length) return [`${x.won[0].name}، المركز الأول`, x.name];
  if (x?.went.length) return [`${wentText(x.went.length)} إلى ${x.next}`, `حضر ${d.birds(x.t.here)} من ${x.t.all}${x.part ? ` في ${x.part}` : ''}`];
  return [`حضر ${d.birds(d.n.here)} من ${d.n.all}`, d.races.length > 2 ? plural(d.races.length, '', '', 'مسابقات', 'مسابقة') : d.races.map(r => r.name).join(' و')];
}
const TONE = { 'متأهل': 'k-go', 'تأهل للنهائي': 'k-go', 'إعادة': 'k-re', 'لم يحضر': 'k-no', 'مستبعد': 'k-no', 'لم يُسجل': 'k-wait' };

// `d`: day, date, index (which day of the festival), races, n, parts, again, next, past, birds(n). `site`: days, turn(day), strip, pdf(), whats().
export function harvestView(d, site) {
  if (!d) return [h('div', { class: 'hv-top' }, h('h1', {}, 'حصاد اليوم')), h('p', { class: 'note' }, 'الأخبار تظهر هنا لوحدها أول ما تُعتمد نتيجة.')];
  const lead = photoOf(d.index), second = photoOf(d.index + 1), [title, under] = leadOf(d), used = [...new Set([lead, second, ...d.past.map(p => photoOf(p.index))])];
  const pic = (x, cls) => h('img', { class: cls, src: src(x), width: x.w, height: x.h, alt: x.alt }), firm = l => l.filter(Boolean), told = d.races.filter(x => x.t.all > x.t.blank);
  const news = (kind, head, list, img) => h('article', { class: 'hv-news' }, h('div', { class: img ? 'hv-side' : '' }, h('div', {}, kind && h('p', { class: 'hv-kind' }, kind), h('h3', {}, head)), img), list.length > 0 && h('ul', {}, list.map(([a, b, ltr]) => h('li', {}, h('b', {}, a), b && h(ltr ? 'bdi' : 'span', ltr ? { dir: 'ltr' } : {}, b)))));
  return firm([h('div', { class: 'hv-top' }, h('h1', {}, 'حصاد اليوم'), site.strip),
    h('figure', { class: 'hv-lead' }, h('figcaption', {}, h('h2', {}, title), h('p', {}, under), h('small', {}, d.date)), pic(lead, '')),
    d.off.length > 0 && h('section', { class: 'hv-sec hv-put' }, h('h2', {}, 'المنافسات المؤجلة'), d.off.map(x => news(x.date, x.title, x.races)), h('p', { class: 'hv-late' }, d.off[0].then)),
    ...told.map((x, i) => h('section', { class: 'hv-sec hv-race' }, h('h2', {}, x.name), h('p', { class: 'hv-kind' }, [x.part, x.late, ...x.put].filter(Boolean).join('، ')), came(x.sure ? 'نسبة الحضور' : 'الحضور حتى الآن', x.t, x.sure, d.birds),
      x.groups.length > 1 && h('ul', { class: 'hv-rates' }, x.groups.map(g => rateRow(g.name, g.t))),
      h('dl', { class: 'hv-nums' }, x.parts.map(([n, t]) => h('div', { class: TONE[t] || 'k-in' }, h('dd', {}, n), h('dt', {}, t)))),
      news('', headOf(x), [...x.won.map(w => [w.name, `المركز ${PLACE[w.place]}`]), ...x.went.map(w => [w.name, w.time || w.at, !!w.time])], i === told.length - 1 && !x.went.length && !x.won.length && pic(second, 'hv-thumb')),
      x.repeats.length > 0 && news('الإعادات', plural(x.repeats.length, 'إعادة واحدة', 'إعادتان', 'إعادات', 'إعادة') + (x.sameAgain ? `، ${x.sameAgain}` : ''), x.repeats.map(r => [r.name, x.sameAgain ? '' : r.when])))),
    d.all.rows.length > 0 && h('section', { class: 'hv-sec hv-day' }, h('h2', {}, d.all.full ? 'حضور اليوم' : 'الحضور حتى الآن'), h('ul', { class: 'hv-rates' }, d.all.rows.map(x => rateRow([x.name, x.part].filter(Boolean).join('، '), x.n))),
      came(d.all.full ? 'اليوم كامل' : 'كل النتائج المعتمدة', d.n, true, d.birds), !d.all.full && h('p', { class: 'hv-late' }, `لم تُعتمد بعد: ${d.all.late.join('، ')}`)),
    d.next && h('section', { class: 'hv-next' }, h('h2', {}, d.next.title), h('p', {}, [d.next.date, d.next.total].filter(Boolean).join('، ')), d.next.periods.map(p => h('div', { class: 'hv-when' }, h('h3', {}, p.clock && h('b', {}, p.clock[0], h('small', {}, p.clock[1])), h('span', {}, p.name)), h('ul', {}, p.races.map(r => h('li', {}, h('b', {}, r.name), h('span', {}, r.part), h('i', {}, r.birds)))))), d.next.off && h('div', { class: 'hv-off' }, h('h3', {}, d.next.off.title), h('ul', {}, d.next.off.races.map(t => h('li', {}, t))), h('p', {}, d.next.off.then))),
    site.pdf && h('section', { class: 'hv-sec' }, h('h2', {}, 'تقرير رئيس المهرجان'), h('p', {}, d.date), h('div', { class: 'hv-file' }, button('تنزيل التقرير PDF', site.pdf, 'btn big'), button('إرسال لواتساب', site.whats, 'btn ghost big'))),
    d.past.length > 0 && h('section', { class: 'hv-sec' }, h('h2', {}, 'الأيام السابقة'), d.past.map(p => h('button', { type: 'button', class: 'hv-old', 'data-free': '', onclick: () => site.turn(p.day) }, pic(photoOf(p.index), ''), h('span', {}, h('b', {}, p.date), h('span', {}, p.say))))),
    h('p', { class: 'hv-by' }, 'الصور للتعبير وليست من مرمي. تصوير: ', [...used, d.next && DUNE].filter(Boolean).map((x, i) => [i ? '، ' : '', h('bdi', {}, `${x.by}, ${x.lic}`)]), '.')]);
}

// ---------- the report of the chairman, on the festival's own paper: the day in one table, who goes through, the repeats, and the next day.
const { side: SIDE, W, body: BODY } = FRAME, RIGHT = SIDE + W, LOW = PORTRAIT[1] - 48, ROW = 26;
export function reportPages(d) {
  const pages = []; let p, y;
  const firm = d.all.rows.length ? d.races.filter(x => x.sure) : d.races, went = firm.reduce((n, x) => n + x.went.length, 0), again = firm.reduce((n, x) => n + x.again, 0), out = d.n.out > 0, wait = d.n.blank > 0;
  const facts = [[String(d.n.here), 'حضور'], [String(d.n.away), 'غياب'], ...went ? [[String(went), 'متأهل']] : [], ...d.again.length ? [[String(d.again.length), 'إعادة']] : []].slice(0, 4);
  const open = () => { ({ p } = start(PORTRAIT, 'تقرير رئيس المهرجان', [], { badge: { label: d.date, n: '' }, facts, date: d.date, dateName: 'اليوم' })); p.size = PORTRAIT; y = BODY; pages.push(p); };
  const need = n => { if (y + n <= LOW) return false; open(); return true; };
  const row = (cols, cells, hh) => { const all = cols.reduce((n, c) => n + c[1], 0); let x = RIGHT + 1.9; cols.forEach(([, w], i) => { const cw = w / all * (W + 3.8); x -= cw; cells[i](x, cw); }); y += hh; };
  const head = cols => row(cols, cols.map(([t]) => (x, w) => { p.rect(x + 1.9, y, w - 3.8, 24, LINE, null, 6); p.rect(x + 1.9, y, w - 3.8, 22.5, MAROON, null, 6); p.text(t, x + w / 2, y + 15, { size: fit(t, w - 8, 11.5), color: '#FFFFFF' }); }), 25.5);
  const cell = (t, o = {}) => (x, w) => p.cell(x, y, w, ROW, [String(t)], { size: fit(String(t), w - (o.align ? 16 : 8), 12.5), ...o, ...(o.align ? { pad: 8 } : {}) });
  const title = (t, side = '') => { need(27 + 25.5 + ROW); if (y > BODY) y += 9; p.text(t, RIGHT, y + 12, { size: 14, color: MAROON, align: 'r' }); const a = measure(t, 14, true) + 9, b = side ? measure(side, 12.5, true) + 9 : 0; if (side) p.text(side, SIDE, y + 12, { size: 12.5, align: 'l', color: '#8C6A2B' }); p.rect(SIDE + b, y + 7, W - a - b, 1, LINE); y += 20; };
  const table = (name, cols, rows, side) => { title(name, side); head(cols); for (const r of rows) { if (need(ROW)) head(cols); row(cols, r, ROW); } };
  const dark = { fill: MAROON, border: false, color: '#FFFFFF' }, right = { align: 'r' }, no = n => n || '--';
  open();
  const figures = (t, a, b, o) => [cell(t.all, o), cell(no(t.here), o), cell(no(t.away), o), ...out ? [cell(no(t.out), o)] : [], ...wait ? [cell(no(t.blank), o)] : [], cell(rate(t), { ltr: true, ...o }), cell(no(a), o), cell(no(b), o)];
  table(d.all.full ? 'حضور اليوم' : 'الحضور حتى الآن', [['المسابقة', 42], ['الطيور', 11], ['الحضور', 11], ['الغياب', 11], ...out ? [['المستبعد', 11]] : [], ...wait ? [['لم يُسجل', 11]] : [], ['نسبة الحضور', 15], ['المتأهلون', 13], ['الإعادة', 11]],
    [...firm.map(x => [cell([x.name, x.part].filter(Boolean).join('، '), right), ...figures(x.t, x.went.length, x.again, {})]), ...firm.length > 1 ? [[cell(d.all.full ? 'اليوم كامل' : 'المجموع', { ...dark, ...right }), ...figures(d.n, went, again, dark)]] : []]);
  if (!d.all.full && d.all.late.length) { const t = `لم تُعتمد بعد: ${d.all.late.join('، ')}`; p.text(t, RIGHT, y + 13, { size: fit(t, W, 11.5), align: 'r', color: GREY }); y += 18; }
  if (d.put.length) { const t = `تأجلت: ${d.put.join('، ')}`; p.text(t, RIGHT, y + 13, { size: fit(t, W, 11.5), align: 'r', color: GREY }); y += 18; }
  for (const x of d.races.filter(x => x.won.length)) table(`الفائزون، ${x.name}`, [['المركز', 14], ['الاسم', 60], ['التوقيت', 18]], x.won.map(w => [cell(PLACE[w.place], dark), cell(w.name, right), cell(w.time || '--', { ltr: true, fill: SAND, color: MAROON })]));
  for (const x of d.races.filter(x => x.went.length)) { const clock = x.went.some(w => w.time), at = x.went.some(w => w.at); table(`المتأهلون إلى ${x.next}`, [['م', 8], ['الاسم', 54], ...at ? [['المجموعة', 18]] : [], ...clock ? [['التوقيت', 18]] : []], x.went.map((w, i) => [cell(i + 1, dark), cell(w.name, right), ...at ? [cell(w.at || '--')] : [], ...clock ? [cell(w.time || '--', { ltr: true, fill: SAND, color: MAROON })] : []]), wentText(x.went.length)); }
  if (d.again.length) table('الإعادات', [['م', 8], ['الاسم', 46], ['موعد الإعادة', 46]], d.again.map((x, i) => [cell(i + 1, dark), cell(x.name, right), cell(x.when)]));
  if (d.next) table(d.next.title, [['الفترة', 32], ['المسابقة', 58], ['العدد', 12]], d.next.periods.flatMap(q => q.races.map(r => [cell([q.name, q.clock && q.clock.join(' ')].filter(Boolean).join('، '), { fill: SAND }), cell([r.name, r.part].filter(Boolean).join('، '), right), cell(r.birds)])).concat((d.next.off ? d.next.off.races : []).map(t => [cell('تأجلت', { fill: SAND }), cell(t, right), cell('--')])), [d.next.date, d.next.total].filter(Boolean).join('، '));
  if (pages.length > 1) pages.forEach((q, i) => q.text(`صفحة ${i + 1} من ${pages.length}`, SIDE, PORTRAIT[1] - 21, { size: 10.5, bold: false, align: 'l' }));
  return pages;
}
