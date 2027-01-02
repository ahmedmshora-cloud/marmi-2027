// The report of the chairman for a day, on the design the user chose (2 Jan 2027): the day as a whole with the next day's programme, then a page for each competition.
// It is drawn from what app.js hands it, final results alone. Measures are those of the design, 1080 by 1527, brought to A4 when they are written down.
import { Page, PORTRAIT, IMAGES, measure } from './sheets.js?v=20270102x';
IMAGES.hero = ['admin/img/report-hero.jpg', 1080 / 400];

const S = PORTRAIT[0] / 1080, W = 1080, H = 1527, SIDE = 52, RIGHT = W - SIDE, ROOM = RIGHT - SIDE, LOW = H - 72, GAP = [20, 64];
const MAROON = '#8A1538', DEEP = '#3D0717', SAND = '#F7EBD6', PALE = '#FBF5E9', LINE = '#E0CDA5', EDGE = '#CDB07A', INK = '#26161B', SOFT = '#5B3A30', GOLD = '#94661B', GREEN = '#1F5232', RED = '#A3171C', BLUE = '#1F3A5F', GREY = '#77706C', WHITE = '#FFFFFF';
// What the birds of a competition came to, in the order of the design: its name, its colour in words, and its colour in a shape.
const PARTS = { went: ['المتأهلون', GOLD, '#C9963F'], again: ['الإعادة', BLUE, BLUE], rest: ['حضر ولم يتأهل', GREEN, GREEN], here: ['الحضور', GREEN, GREEN], away: ['الغياب', RED, RED], out: ['المستبعد', GREY, GREY] };
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'];
const pc = t => t.all ? `${(t.here / t.all * 100).toFixed(1).replace(/\.0$/, '')}%` : '--';

// A page that takes the measures of the design.
class Sheet {
  constructor() { this.p = new Page(PORTRAIT); this.p.size = PORTRAIT; }
  box(x, y, w, h, fill, r = 0, stroke = null) { this.p.rect(x * S, y * S, w * S, h * S, fill, stroke, r * S); }
  rule(x1, y1, x2, y2, color = LINE, w = 1.5) { this.p.line(x1 * S, y1 * S, x2 * S, y2 * S, color, w * S); }
  img(id, x, y, w, h) { this.p.image(id, x * S, y * S, w * S, h * S); }
  // `y` is the middle of the letters. `room`: the words are made smaller until they fit in it.
  say(t, x, y, size, o = {}) { const { room, ...rest } = o, bold = o.bold !== false; t = String(t); if (room) while (size > 12 && wide(t, size, bold) > room) size -= .5; this.p.text(t, x * S, (y + size * .32) * S, { size: size * S, align: 'r', color: INK, ...rest, bold }); return wide(t, size, bold); }
}
const wide = (t, size, bold = true) => measure(String(t), size, bold);

function head(s, d, no, of) {
  s.box(0, 0, W, 9, MAROON); s.say('تقرير رئيس المهرجان', RIGHT, 57, 56, { color: MAROON });
  let x = RIGHT; for (const [i, [t, bold]] of [[d.date, true], [d.year, false], [d.edition, false]].entries()) { if (i) { x -= 18; s.box(x, 88, 2, 28, '#CDA862'); x -= 18; } x -= s.say(t, x, 103, 27, { bold }); }
  s.img('marmi', SIDE, 23, 98 * IMAGES.marmi[1], 98);
  s.box(0, H - 50, W, 50, DEEP); s.box(0, H - 54, W, 4, '#C08A35'); s.say('مهرجان قطر الدولي للصقور والصيد', RIGHT, H - 24, 22, { bold: false, color: '#F6E3B8' }); if (of > 1) s.say(`صفحة ${no} من ${of}`, SIDE, H - 24, 22, { bold: false, color: '#F6E3B8', align: 'l' });
}
function badge(s, x, y, t, fill, color, stroke) { const w = wide(t, 29) + 40; s.box(x - w, y - 23, w, 46, fill, 12, stroke); s.say(t, x - w / 2, y, 29, { color, align: 'c' }); return w; }
// The band of the falcon: whose figures these are, and the attendance above all.
function hero(s, x) {
  const y = 135; s.img('hero', 0, y, W, 400); s.box(0, y + 400, W, 5, '#C08A35');
  const n = s.say(x.name, RIGHT, y + 62, 46, { color: WHITE, room: 420 }); if (x.part) { s.box(RIGHT - n - 22, y + 46, 2, 28, '#CDA862'); s.say(x.part, RIGHT - n - 42, y + 62, 33, { color: '#F6D88F', room: 560 - n - 42 }); }
  let at = RIGHT; if (x.period) at -= s.say(x.period, at, y + 117, 26, { color: '#E9CFC6', bold: false }) + 20;
  for (const [i, t] of x.tags.entries()) at -= badge(s, at, y + 117, t, i ? BLUE : '#E5BE68', i ? WHITE : '#5C0E27', i ? '#5A7FAE' : null) + 12;
  const rate = pc(x.t); s.p.text(rate, RIGHT * S, (y + 262) * S, { size: 140 * S, align: 'r', color: '#FBE9C4', ltr: true }); at = RIGHT - wide(rate, 140) - 26; s.say('نسبة', at, y + 196, 33, { color: WHITE }); s.say('الحضور', at, y + 234, 33, { color: WHITE });
  const chip = (x, t, fill, edge) => { const w = t.reduce((n, [v, z]) => n + wide(v, z) + 10, 34); s.box(x - w, y + 299, w, 62, fill, 12, edge); let c = x - 22; for (const [v, z] of t) c -= s.say(v, c, y + 331, z, { color: WHITE }) + 10; return w; };
  chip(RIGHT - chip(RIGHT, [['حضر', 29], [x.t.here, 46], [`من ${x.of}`, 29]], GREEN, '#4E8A62') - 12, [['غائب', 29], [x.t.away, 46]], RED, '#D4585A');
}

// ---------- what a page is made of. A block knows its height and draws itself from a height down; `gap` is what stands before it, and without one it begins a new part of the page.
const title = (t, side = '') => ({ h: 54, keep: true, t, draw: (s, y) => { s.box(SIDE, y, ROOM, 45, MAROON, 13); s.say(t, W / 2, y + 23, 31, { color: WHITE, align: 'c', room: ROOM - (side ? 2 * wide(side, 27) + 90 : 40) }); if (side) s.say(side, SIDE + 24, y + 23, 27, { color: '#F6D88F', align: 'l' }); } });
const note = t => ({ h: 34, gap: 10, draw: (s, y) => s.say(t, W / 2, y + 18, 25, { bold: false, color: SOFT, align: 'c', room: ROOM }) });
const firstLine = (t, n, y, s) => { s.box(RIGHT - 6, y, 6, 40, MAROON); const w = s.say(n, SIDE, y + 21, 27, { color: GOLD, align: 'l' }); s.say(t, RIGHT - 22, y + 21, 34, { color: MAROON, room: ROOM - 60 - w }); };
const partsOf = t => (t.told ? ['went', 'again', 'rest'] : ['here']).concat('away', 'out').map(k => [k, t[k]]).filter(([k, n]) => n || t.told && ['went', 'rest', 'away'].includes(k) || k === 'away');
// The day: one bar, then each part with its number.
const whole = (t, name, count) => ({ h: 182, draw: (s, y) => {
  firstLine(name, count, y, s); const list = partsOf(t), some = list.filter(([, n]) => n), sum = some.reduce((a, [, n]) => a + n, 0) || 1, room = ROOM - 6 * (some.length - 1); let x = RIGHT; for (const [k, n] of some) { const w = room * n / sum; s.box(x - w, y + 50, w, 34, PARTS[k][2], 8); x -= w + 6; }
  const w = ROOM / list.length; list.forEach(([k, n], i) => { const c = RIGHT - w * (i + .5); if (i) s.rule(RIGHT - w * i, y + 98, RIGHT - w * i, y + 180); s.say(n, c, y + 121, 54, { color: PARTS[k][1], align: 'c' }); s.say(PARTS[k][0], c, y + 165, 26, { color: PARTS[k][1], align: 'c' }); });
} });
// A competition: a dot for each bird while they are few enough to be told apart.
const dots = (t, name, count) => t.all > 45 ? whole(t, name, count) : { h: 200, draw: (s, y) => {
  firstLine(name, count, y, s); const list = partsOf(t).filter(([, n]) => n), sum = list.reduce((a, [, n]) => a + n, 0) || 1, each = Math.min(40, (ROOM - 14 * (list.length - 1)) / sum), r = Math.min(28, each - 3); let x = RIGHT;
  // A name wider than its dots stays inside the page, and off the name before it.
  let edge = RIGHT; for (const [k, n] of list) { const w = each * n, c = x - w / 2, half = wide(PARTS[k][0], 25) / 2, at = Math.max(SIDE + half, Math.min(c, edge - half)); edge = at - half - 14; s.say(n, c, y + 66, 31, { color: PARTS[k][1], align: 'c' }); for (let i = 0; i < n; i++) s.box(x - each * (i + .5) - r / 2, y + 84, r, r, PARTS[k][2], r / 2); s.say(PARTS[k][0], at, y + 130, 25, { color: PARTS[k][1], align: 'c' }); x -= w + 14; }
  const here = t.here, n = t.here + t.away || 1, a = (ROOM - 10) * Math.max(.16, Math.min(.84, here / n)), b = ROOM - 10 - a; if (!here || !t.away) { s.box(SIDE, y + 152, ROOM, 44, here ? '#E9F4EA' : '#FBE1E1', 10); s.say(here ? `الحضور ${here}` : `الغياب ${t.away}`, W / 2, y + 175, 29, { color: here ? GREEN : RED, align: 'c' }); return; }
  s.box(RIGHT - a, y + 152, a, 44, '#E9F4EA', 10); s.say(`الحضور ${here}`, RIGHT - a / 2, y + 175, 29, { color: GREEN, align: 'c' }); s.box(SIDE, y + 152, b, 44, '#FBE1E1', 10); s.say(`الغياب ${t.away}`, SIDE + b / 2, y + 175, 29, { color: RED, align: 'c' });
} };
// A table of figures. Each row is a block of its own, so a long one goes on to the next page under its heads.
function table(first, rows, tall = 62) {
  const out = rows.some(r => r.t?.out), cols = [['الطيور', 'all', INK], ['الحضور', 'here', GREEN], ['الغياب', 'away', RED], ...out ? [['المستبعد', 'out', GREY]] : [], ['نسبة الحضور', 'rate', GREEN], ['المتأهلون', 'went', INK], ['الإعادة', 'again', INK]], name = out ? 280 : 325, w = (ROOM - name) / (cols.length + .7), mid = []; let x = RIGHT - name; for (const c of cols) { const cw = c[1] === 'rate' ? w * 1.7 : w; mid.push(x - cw / 2); x -= cw; }
  const top = { h: 42, gap: 0, keep: true, draw: (s, y) => { s.box(SIDE, y, ROOM, 42, SAND); s.say(first, RIGHT - 16, y + 22, 24, { color: MAROON }); cols.forEach((c, i) => s.say(c[0], mid[i], y + 22, 24, { color: MAROON, align: 'c', room: (c[1] === 'rate' ? w * 1.7 : w) - 8 })); s.rule(SIDE, y, RIGHT, y, EDGE); } };
  return [top, ...rows.map((r, n) => ({ h: tall, gap: 0, again: top, keep: n === rows.length - 2, draw: (s, y) => {
    if (r.sum) s.box(SIDE, y, ROOM, tall, PALE); s.rule(SIDE, y, RIGHT, y); const m = y + tall / 2; for (const e of [SIDE, RIGHT]) s.rule(e, y, e, y + tall, EDGE); if (n === rows.length - 1) s.rule(SIDE, y + tall, RIGHT, y + tall, EDGE);
    const at = r.small ? m - 12 : m, a = s.say(r.name, RIGHT - 16, at, 27, { color: r.sum ? MAROON : INK, room: name - 30 }); if (r.part) s.say(r.part, RIGHT - 24 - a, at, 27, { bold: false, room: Math.max(60, name - 44 - a) }); if (r.small) s.say(r.small, RIGHT - 16, m + 18, 21, { bold: false, color: SOFT });
    if (r.say) return void s.say(r.say, SIDE + (ROOM - name) / 2, m, 28, { color: r.soft ? SOFT : RED, align: 'c', room: ROOM - name - 20 });
    cols.forEach((c, i) => s.say(c[1] === 'rate' ? pc(r.t) : r.t[c[1]] || 0, mid[i], m, 31, { align: 'c', color: r.sum && c[2] === INK ? MAROON : c[2], ...c[1] === 'rate' ? { ltr: true } : {} }));
  } }))];
}
// A numbered line with its name and what is told beside it: each of `cells` is [width, words, a second line, strong].
const person = (n, name, cells, h, blue) => ({ h, gap: 9, draw: (s, y) => {
  s.box(SIDE, y, ROOM, h, WHITE, 13, EDGE); const m = y + h / 2; s.box(RIGHT - 50, m - 19, 38, 38, blue ? BLUE : '#E5BE68', 19); s.say(n, RIGHT - 31, m, 24, { color: blue ? WHITE : '#5C0E27', align: 'c' });
  let x = SIDE; for (const [w, a, b, strong] of [...cells].reverse()) { if (b) { s.say(a, x + w / 2, m - 14, 26, { align: 'c', color: MAROON, room: w - 16 }); s.say(b, x + w / 2, m + 17, 23, { align: 'c', bold: false, color: SOFT, room: w - 16 }); } else s.say(a, x + w / 2, m, strong ? 29 : 24, { align: 'c', bold: !!strong, color: strong ? MAROON : SOFT, ltr: !!strong && /^[\d:.]+$/.test(a), room: w - 16 }); x += w; s.rule(x, y + 11, x, y + h - 11); }
  s.say(name, RIGHT - 62, m, 27, { room: RIGHT - 62 - x - 12 });
} });
// Names alone, two on a line.
const pairs = names => Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => ({ h: 54, gap: 0, draw: (s, y) => { for (const j of [0, 1]) { const t = names[i * 2 + j]; if (!t) continue; const r = RIGHT - j * (ROOM / 2 + 10), w = ROOM / 2 - 10; s.box(r - 42, y + 6, 42, 42, '#E5BE68', 21); s.say(i * 2 + j + 1, r - 21, y + 27, 26, { color: '#5C0E27', align: 'c' }); s.say(t, r - 55, y + 27, 26, { room: w - 60 }); s.rule(r - w, y + 54, r, y + 54); } } }));
// The attendance of each group, five on a line.
const cards = groups => Array.from({ length: Math.ceil(groups.length / 5) }, (_, i) => ({ h: groups.length > 10 ? 120 : 158, gap: i ? 10 : 0, draw: (s, y) => { const list = groups.slice(i * 5, i * 5 + 5), n = Math.min(5, groups.length), w = (ROOM - 12 * (n - 1)) / n, low = groups.length > 10, h = low ? 120 : 158; list.forEach((g, j) => { const x = RIGHT - j * (w + 12) - w, c = x + w / 2, share = g.t.all ? g.t.here / g.t.all : 0, bar = w - 24, at = y + (low ? 82 : 104); s.box(x, y, w, h, WHITE, 13, EDGE); s.say(g.name, c, y + (low ? 20 : 27), low ? 23 : 27, { bold: false, align: 'c', room: w - 16 }); s.say(pc(g.t), c, y + (low ? 54 : 70), low ? 38 : 48, { color: GREEN, align: 'c', ltr: true }); s.box(x + 12, at, bar, 12, '#E9B9BA', 6); if (share) s.box(x + 12 + bar * (1 - share), at, bar * share, 12, GREEN, 6); s.say(`${g.t.here} من ${g.t.all}`, c, at + (low ? 25 : 34), low ? 21 : 25, { bold: false, color: SOFT, align: 'c' }); }); } }));
// The next day: a card for each of its periods, and a period that was put off says so and keeps no hour.
function programme(next) {
  const P = next.periods, n = P.length, w = (ROOM - 12 * (n - 1)) / n, line = 58, h = 50 + line * Math.max(...P.map(p => p.races.length + p.off.length), P.length > 1 ? 2 : 1);
  return [title(`${next.title}، ${next.date}`, next.total), { h, gap: 0, draw: (s, y) => P.forEach((p, i) => {
    const r = RIGHT - i * (w + 12), x = r - w, gone = !p.races.length, list = [...p.races.map(t => [t]), ...p.off.map(t => [t, true])], tall = (h - 50) / list.length; s.box(x, y, w, h, WHITE, 14, EDGE); s.box(x + 1, y + 1, w - 2, 48, SAND, 13); s.say(p.name, r - 16, y + 26, 28, { color: '#7A1130' });
    if (gone) { s.box(x + 16, y + 7, 100, 36, RED, 9); s.say('تأجلت', x + 66, y + 25, 25, { color: WHITE, align: 'c' }); } else if (p.clock) { let at = x + 16; at += s.say(p.clock[1], at, y + 26, 23, { bold: false, align: 'l', color: '#7A1130' }) + 8; at += s.say(p.clock[0], at, y + 26, 37, { align: 'l', ltr: true, color: '#7A1130' }) + 8; s.say('التواجد', at, y + 26, 23, { bold: false, align: 'l', color: '#7A1130' }); }
    list.forEach(([t, off], j) => { const m = y + 50 + tall * (j + .5); if (j) s.rule(x, m - tall / 2, r, m - tall / 2); const side = off ? gone ? 0 : 104 : 88; if (off && !gone) s.say('تأجلت', x + 52, m, 25, { color: RED, align: 'c' }); if (!off) { s.rule(x + 88, m - tall / 2, x + 88, m + tall / 2); s.say(t.birds, x + 44, m, 35, { color: '#7A1130', align: 'c' }); } const a = s.say(t.name, r - 16, m, 28, { color: off ? SOFT : INK, room: w - side - 40 }); if (t.part) s.say(t.part, r - 24 - a, m, 26, { bold: false, color: off ? SOFT : INK, room: Math.max(50, w - side - 40 - a) }); });
  }) }, ...P.some(p => p.off.length) ? [note('تُعلن المواعيد الجديدة للمسابقات المؤجلة لاحقًا.')] : []];
}

// Lays the parts on as many pages as they need: what is left of a page opens the room between them, and a table that goes on takes its heads along.
function lay(blocks, first) {
  const pages = []; let list = [], y = 555, top = 555, part = ''; const shut = () => { pages.push({ top, list, used: y }); list = []; top = y = 160; };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], gap = list.length ? b.gap ?? GAP[0] : 0; let need = b.h; for (let j = i; blocks[j]?.keep && blocks[j + 1]; j++) need += (blocks[j + 1].gap ?? GAP[0]) + blocks[j + 1].h;
    if (list.length && y + gap + need > LOW) { shut(); if (b.gap != null) for (const a of [title(`${part}، تابع`), b.again].filter(Boolean)) { list.push({ ...a, y, free: false }); y += a.h; } }
    if (b.t) part = b.t; const before = list.length ? b.gap ?? GAP[0] : 0; y += before; list.push({ ...b, y, free: list.length > 0 && b.gap == null }); y += b.h;
  }
  shut();
  return pages.map((p, i) => s => { if (!i) hero(s, first); else { s.box(0, 135, W, 4, '#C08A35'); } const free = p.list.filter(b => b.free).length, more = free ? Math.min(GAP[1], Math.max(0, LOW - p.used) / free) : 0; let add = 0; for (const b of p.list) { if (b.free) add += more; b.draw(s, b.y + add); } });
}
const many = n => n === 1 ? 'متأهل واحد' : n === 2 ? 'متأهلان' : `${n} ${n % 100 > 2 && n % 100 < 11 ? 'متأهلين' : 'متأهلًا'}`, tagsOf = (t, won) => [won ? 'الفائزون' : !t.told ? '' : t.went ? many(t.went) : 'لم يتأهل أحد', t.again && `الإعادة ${t.again}`];

// `d`: date, year, edition, total and races of the day, `count` for the birds, next. A race that is not final or was put off has `say` in place of its figures.
export function dayReport(d) {
  const sure = d.races.filter(x => !x.say), parts = [];
  const tags = t => { const l = tagsOf(t); return [!t.told ? '' : t.went ? `المتأهلون ${t.went}` : l[0], l[1]].filter(Boolean); };
  parts.push(...lay([whole(d.t, d.full ? 'نتائج اليوم' : 'النتائج حتى الآن', `إجمالي ${d.noun}: ${d.t.all}`), title('ملخص مسابقات اليوم'), ...table('المسابقة', [...d.races.map(x => ({ name: x.name, part: x.part, small: x.period, t: x.t, say: x.say, soft: x.soft })), { name: 'المجموع', t: d.t, sum: true }], d.races.length > 5 ? 66 : 76), ...d.next ? programme(d.next) : []],
    { name: 'إجمالي اليوم', part: d.races.length > 1 ? 'جميع المسابقات' : '', tags: tags(d.t), t: d.t, of: d.birds(d.t.all) }));
  for (const x of sure) {
    const on = [x.name, x.part].filter(Boolean).join('، '), long = x.went.length + x.repeats.length > 8, blocks = [dots(x.t, `نتائج ${on}`, `إجمالي ${d.noun}: ${x.t.all}`)];
    if (x.won.length) blocks.push(title(`الفائزون في ${x.name}`), ...x.won.map(w => person(w.place, w.name, [[190, `المركز ${PLACE[w.place]}`, '', true], ...w.ring ? [[190, `الحجل ${w.ring}`]] : [], ...w.time ? [[160, w.time, '', true]] : []], 66)));
    if (x.went.length) { const rich = x.went.some(w => w.time || w.at || w.ring); blocks.push(title(rich ? `المتأهلون إلى ${x.next}` : `المتأهلون في ${on}`), ...rich ? x.went.map((w, i) => person(i + 1, w.name, [...x.went.some(w => w.at) ? [[150, w.at || '--']] : [], ...x.went.some(w => w.ring) ? [[190, w.ring ? `الحجل ${w.ring}` : '--']] : [], ...x.went.some(w => w.time) ? [[150, w.time || '--', '', true]] : []], long ? 54 : 66)) : pairs(x.went.map(w => w.name))); if (x.none) blocks.push(note(x.none)); }
    if (x.repeats.length) blocks.push(title(`الإعادات في ${on}، وموعد المشاركة`), ...x.repeats.map((r, i) => person(i + 1, r.name, [[170, r.group || '--', r.turn], [270, r.date || 'الموعد يتحدد لاحقًا', r.period]], long ? 68 : 80, true)));
    if (x.groups.length > 1 && x.groups.length <= 20) blocks.push(title('نسبة الحضور في كل مجموعة'), ...cards(x.groups));
    if (x.sofar.length > 1) blocks.push(title(`${x.name} حتى الآن`), ...table('المجموعة', x.sofar, long ? 50 : 62));
    if (x.late) blocks.push(note(x.late));
    parts.push(...lay(blocks, { name: x.name, part: x.part, period: x.period, tags: tagsOf(x.t, x.won.length > 0).filter(Boolean), t: x.t, of: d.birds(x.t.all) }));
  }
  return parts.map((draw, i) => { const s = new Sheet(); head(s, d, i + 1, parts.length); draw(s); return s.p; });
}
