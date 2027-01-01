// Everything one participant or one team has in the festival, on one sheet: every bird of every competition with its place in the draw, its day, whether it took part and what it won.
// Two sheets: the full one, and the names alone. Nothing is changed from here; the page only reads. A team stands under its own name, never its owner's.
import { h, fold, button, pick, plural } from './ui.js?v=20270101h';
import { chips } from './records.js?v=20270101h';
import { needsLook } from './look.js?v=20270101h';
import { winners, tally, through, birdOf, once, RULES } from './outcome.js?v=20270101h';
import { start, listPages, measure, wrap, fit, FRAME, INK, MAROON, SAND, GREY, LINE } from './sheets.js?v=20270101h';

const PLACE = ['المركز الأول', 'المركز الثاني', 'المركز الثالث'], TO = { semi: 'تأهل لنصف النهائي', final: 'تأهل للنهائي' }, IN = { semi: 'نصف النهائي', final: 'النهائي' };
const KINDS = ['hadad', 'tala', 'dawo', 'saluki'];
const birds = n => plural(n, 'طير واحد', 'طيران', 'طيور', 'طيرًا'), salukis = n => plural(n, 'سلوقي واحد', 'اثنان', 'سلقان', 'سلوقيًا');
export const whoKey = r => (r.t ? 't|' : 'p|') + fold(r.t || r.n).replace(/\s+/g, ' ').trim();

// What became of every bird of a competition. A result is only said once it is sure: a place or a qualification by time waits until everyone in that round is recorded or the result is approved.
export function standings(c, T) {
  const out = new Map(), rounds = T.stagesOf(c).map(s => {
    const groups = T.orderOf(c, s), marks = T.marksOf(c, s), at = new Map(), last = s === 'final' || T.stagesOf(c).length === 1;
    groups.forEach((g, i) => { const nums = T.numbers(c, g); g.forEach((k, j) => at.set(k, [i + 1, nums[j]])); });
    const live = new Map(once(groups.flat(), marks).map(k => [birdOf(k), k])), sure = T.done(c, s) || !tally([...live.values()], marks).blank;
    const wins = last && (sure || !RULES[c.kind].timed) ? winners(c.kind, groups, marks).keys : [], pass = last || RULES[c.kind].timed && !sure ? [] : through(c.kind, groups, marks, T.passCount(c, s)).keys;
    return { s, groups, marks, at, live, sure, last, drawn: !!T.drawOf(c, s), many: groups.length > 1, wins: wins.map(k => k && birdOf(k)), pass: new Set(pass.map(birdOf)) };
  });
  for (const r of c.rows) {
    const x = { r, c, group: '', turn: '', day: '', period: '', state: 'wait', status: 'لم يشارك بعد', result: '', time: '', place: 0, passed: false, next: null };
    rounds.forEach((R, n) => {
      if (n && !x.going) return; x.going = false;
      const k = R.live.get(r.k); if (!k) return;
      const first = R.at.get(r.k) || R.at.get(k), now = R.at.get(k), m = R.marks[k] || {}, day = T.dayOf(c, R.s, now[0]), period = T.periodOf(c, R.s, now[0]);
      if (!n) { Object.assign(x, { day: T.dayOf(c, R.s, first[0]), period: T.periodOf(c, R.s, first[0]) }); if (R.drawn) Object.assign(x, { group: R.many ? first[0] : '', turn: first[1] }); }
      if (m.t) x.time = m.t;
      if (!(m.s || m.t || m.w)) {
        const again = k !== r.k; x.next = { day, period, stage: R.s, group: R.drawn && R.many ? now[0] : '', turn: R.drawn ? now[1] : '' };
        if (!n) { if (again) Object.assign(x, { state: 'here', status: 'يعاد', result: `إعادة في المجموعة ${now[0]}` }); else if (day && day < T.workday()) x.status = 'لم تُسجل نتيجته'; else if (c.kind === 'hadad' && needsLook(r.v[c.cols.indexOf('الملاحظات')])) x.status = 'يحتاج معاينة'; }
        return;
      }
      const off = m.s === 'غ' ? 'غائب' : m.s === 'م' ? 'مستبعد' : '';
      if (off) { if (n) x.result = `${off} في ${IN[R.s]}`; else Object.assign(x, { state: m.s === 'غ' ? 'away' : 'out', status: off }); return; }
      if (!n) Object.assign(x, { state: 'here', status: 'حضر' });
      if (m.s === 'ع') { x.status = 'يعاد'; x.result = m.to ? `إعادة في المجموعة ${m.to}` : ''; return; }
      const w = R.wins.indexOf(r.k);
      if (w >= 0) { x.place = w + 1; x.result = PLACE[w]; }
      else if (R.pass.has(r.k)) { x.passed = x.going = true; x.result = TO[rounds[n + 1]?.s] || 'متأهل'; }
      else if (R.last) x.result = R.sure ? n ? `شارك في ${IN[R.s]}` : 'بدون مركز' : 'بانتظار النتيجة';
      else x.result = R.sure || !RULES[c.kind].timed && !tally(once(R.groups[now[0] - 1], R.marks), R.marks).blank ? n ? `شارك في ${IN[R.s]}` : 'لم يتأهل' : 'بانتظار النتيجة';
    });
    out.set(r.k, x);
  }
  return out;
}
// A bird that carries its owner's name is left without a name, as in every sheet of الطلع and الدعو. A هدد التحدي bird has none.
const nameOf = (c, r) => { const b = c.kind === 'hadad' ? '' : (r.b || '').trim(), f = fold(b); return c.kind !== 'saluki' && !r.t && f && (f === fold(r.n) || f === fold(r.n).split(' ')[0]) ? '' : b; };
const dayText = (T, x) => x.day ? T.dateText(x.day).replace(/ \d{4}$/, '') : '--', PERIOD = { am: 'الصباحية', pm: 'المسائية' };
// The entries of one participant or team, in the order of the sheet.
export function entriesOf(key, comps, T) {
  return comps.map(c => { const rows = c.rows.filter(r => whoKey(r) === key); if (!rows.length) return null; const st = standings(c, T), list = rows.map(r => ({ ...st.get(r.k), name: nameOf(c, r) })).sort((a, b) => (a.day || '9') < (b.day || '9') ? -1 : (a.day || '9') > (b.day || '9') ? 1 : (a.group || 0) - (b.group || 0) || parseInt(a.turn || 999) - parseInt(b.turn || 999)); return { c, list }; })
    .filter(Boolean).sort((a, b) => KINDS.indexOf(a.c.kind) - KINDS.indexOf(b.c.kind) || ((a.list[0].day || '9') < (b.list[0].day || '9') ? -1 : 1));
}

// ---------- the full sheet
const LOOK = { here: ['#E3F0E6', '#1F5A35'], away: ['#FBE3E0', '#9B1C15'], out: ['#E9E4E5', '#4A4144'], wait: ['#FBEFD2', '#6D480B'] };
// The marks under which a bird is known: the chip in هدد التحدي, السلوقي and الطلع, the ring in الدعو; the other one, when there is one, stands under it in small.
export function marksOfBird(c, r) {
  const chip = chips(r), ring = r.r || '';
  if (c.kind === 'dawo' && ring) return { main: [ring], sub: chip.some(x => x !== ring) ? ['الشريحة', chip.join(' / ')] : null };
  return chip.length ? { main: chip, sub: ring ? ['الحجل', ring] : null } : { main: [ring ? ring : '--'], sub: null };
}
export function fullSheet(name, sections, o) {
  const all = sections.flatMap(s => s.list), named = o.names && all.some(x => x.name), count = f => all.filter(f).length, { side, W, foot } = FRAME, right = side + W, first = [];
  const cols = named ? [['م', 5], ['الشريحة / الحجل', 25], [o.nameHead, 12], ['المجموعة', 10], ['الترتيب', 8], ['الموعد', 16], ['الحالة', 13], ['النتيجة', 17]] : [['م', 5], ['الشريحة / الحجل', 23], ['المجموعة', 10], ['الترتيب', 8], ['الموعد', 27], ['الحالة', 13], ['النتيجة', 17]];
  const heads = cols.map(([head, w]) => ({ head, w, headSize: 11.5 })), wins = all.filter(x => x.place).sort((a, b) => a.place - b.place);
  if (o.sum) first.push([62, (p, y) => {
    const late = all.some(x => x.status === 'لم تُسجل نتيجته'), out = count(x => x.state === 'out'), gap = 7, tiles = [['شارك', count(x => x.state === 'here'), MAROON], [late ? 'بدون نتيجة' : 'لم يشارك بعد', count(x => x.state === 'wait'), '#8A5D10'], [out ? 'غائب أو مستبعد' : 'غائب', count(x => x.state === 'away') + out, '#B3261E'], ['متأهل', count(x => x.passed), '#2F7347'], ['فائز', wins.length, '#5F0C25']], w = (W - gap * 4) / 5;
    tiles.forEach(([t, n, color], i) => { const x = right - (i + 1) * w - i * gap, gold = i === 4; p.rect(x, y, w, 53, gold ? '#F3DDA6' : '#FFFFFF', gold ? LINE : '#CDBA94', 8); p.rect(x + 10, y + 49, w - 20, 2.6, gold ? LINE : color, null, 1.3); p.text(String(n), x + w / 2, y + 24, { size: 20, color }); p.text(t, x + w / 2, y + 41, { size: 11.5 }); });
  }]);
  const soon = all.filter(x => x.next?.day && x.next.day >= o.workday).sort((a, b) => a.next.day + (a.next.period || '') < b.next.day + (b.next.period || '') ? -1 : 1)[0];
  if (o.next && soon) first.push([35, (p, y) => {
    const n = soon.next, t = [o.dateText(n.day).replace(/ \d{4}$/, ''), PERIOD[n.period] && `الفترة ${PERIOD[n.period]}`, `${IN[n.stage] ? IN[n.stage] + ' ' : ''}${o.nice(soon.c)}`, n.group && `المجموعة ${n.group}`, n.turn && `الترتيب ${n.turn}`].filter(Boolean).join('، ');
    p.rect(side, y, W, 28, SAND, null, 8); p.text('أقرب مشاركة', right - 12, y + 18.4, { size: 12.5, color: MAROON, align: 'r' }); p.text(t, right - 98, y + 18.4, { size: fit(t, W - 112, 12), bold: false, align: 'r' });
  }]);
  for (let i = 0; i < wins.length && o.sum; i += 2) first.push([42, (p, y) => wins.slice(i, i + 2).forEach((x, j) => {
    const w = (W - 8) / 2, at = right - w - j * (w + 8), t = `${PLACE[x.place - 1]}، ${o.nice(x.c)}`, id = marksOfBird(x.c, x.r).main[0], k = x.name && o.names ? `${x.name}` : '';
    p.rect(at, y, w, 37, '#FFFAEE', LINE, 8); p.rect(at + w - 36, y + 5, 27, 27, '#E2B95F', null, 13.5); p.text(x.place, at + w - 22.5, y + 24, { size: 16, color: '#5F0C25' });
    p.text(t, at + w - 44, y + 16, { size: fit(t, w - 54, 12), align: 'r' }); if (k) p.text(k, at + w - 44, y + 30, { size: 11, align: 'r', color: GREY }); p.text(id, k ? at + w - 52 - measure(k, 11, true) : at + w - 44, y + 30, { size: 11, bold: false, align: 'r', ltr: true });
  })]);
  const lead = first.reduce((n, [height]) => n + height, 0), drawLead = (p, y) => { for (const [height, draw] of first) { draw(p, y); y += height; } return y; };
  // One row: the tallest of its cells decides its height.
  const total = cols.reduce((n, [, w]) => n + w, 0), xs = []; { let x = right; for (const [, w] of cols) { const v = w / total * W; x -= v; xs.push({ x, w: v }); } }
  const lines = (x, n) => {
    const id = marksOfBird(x.c, x.r), day = dayText(o, x), per = PERIOD[x.period] || '', wait = x.state === 'wait', room = xs[named ? 5 : 4].w - 6, when = named || !per ? [[day, fit(day, room, 11.5)], ...per ? [[per, 10, 'soft']] : []] : [[`${day}، ${per}`, fit(`${day}، ${per}`, room, 11.5)]], w = xs[1].w - 10;
    const own = id.main.flatMap(t => measure(t, 9.5, true) > w ? wrap(t, w, 11, true).map(z => [z, 11]) : [[t, fit(t, w, 11.5, 9.5)]]).map(([t, s]) => [t, s, 'ltr']);
    const time = x.time ? x.c.kind === 'dawo' ? `${x.time} ثانية` : x.time : '', res = xs.at(-1).w - 8;
    return [[[n, 12, 'no']], [...own, ...id.sub ? [[`${id.sub[0]} ${id.sub[1]}`, 10, 'soft']] : []], ...named ? [wrap(x.name, xs[2].w - 6, 11.5, true).map(t => [t, 11.5])] : [], [[x.group || '--', 12]], [[x.turn || '--', 12]], when, [[x.status, 0, 'pill']], [...x.result ? wrap(x.result, res, 11.5, true).map(t => [t, 11.5, x.place ? 'gold' : x.passed ? 'green' : '']) : [['--', 11, 'soft']], ...time ? [[time, 10, 'soft']] : []]];
  };
  let n = 0; const rows = sections.map(s => ({ s, list: s.list.map(x => { const l = lines(x, ++n); return { x, l, need: Math.max(24, ...l.map(k => k.reduce((a, [, size]) => a + (size || 11) * 1.18, 0) + 6)) }; }) }));
  const BAR = 24, top = FRAME.body + 29, low = foot - 8, plan = extra => {
    const pages = [[]]; let y = top + lead;
    for (const { s, list } of rows) list.forEach((row, i) => { const tall = Math.max(row.need, extra), bar = !i || !pages.at(-1).length ? BAR : 0; if (y + tall + bar > low && pages.at(-1).length) { pages.push([]); y = top; } const head = !i || !pages.at(-1).length; if (head) { pages.at(-1).push({ bar: s, more: i > 0 }); y += BAR; } pages.at(-1).push({ ...row, tall }); y += tall; });
    return pages;
  };
  let extra = 31; const least = plan(24).length; while (extra > 24 && plan(extra).length > least) extra -= .5;
  const pages = plan(extra);
  return pages.map((page, i) => {
    const s = start(FRAME.size, name, heads, { count: all.length, countName: o.countName, sub: o.sub, date: o.date, page: pages.length > 1 ? `صفحة ${i + 1} من ${pages.length}` : '', ...(i ? {} : { lead: drawLead }) }), p = s.p; let y = s.y + 1;
    for (const z of page) {
      if (z.bar) { const t = o.nice(z.bar.c), many = z.bar.c.kind === 'saluki' ? salukis : birds, c = z.more ? 'تابع' : many(z.bar.list.length), a = measure(t + '  ', 13, true), b = measure(c, 11, false); p.text(t, right, y + 16.5, { size: 13, color: MAROON, align: 'r' }); p.text(c, right - a, y + 16, { size: 11, bold: false, color: GREY, align: 'r' }); const e = right - a - b - 10; if (e > side) p.rect(side, y + 12, e - side, 1.1, LINE); y += BAR; continue; }
      const { x, l, tall } = z, hh = tall - 2.6; p.rect(side, y, W, hh, x.place ? '#FFF6DF' : '#FFFFFF', x.place ? '#D9B668' : '#DCCDAA', 6); p.rect(right - xs[0].w, y + .4, xs[0].w - .4, hh - .8, SAND, null, 5.6);
      l.forEach((cell, j) => {
        const mid = xs[j].x + xs[j].w / 2, full = cell.reduce((a, [, size]) => a + (size || 11) * 1.18, 0); let ty = y + hh / 2 - full / 2;
        for (const [t, size, look] of cell) {
          if (look === 'pill') { const [bg, ink] = LOOK[x.state], fs = fit(t, xs[j].w - 12, 11), w = measure(t, fs, true) + 12; p.rect(mid - w / 2, y + hh / 2 - 8.5, w, 17, bg, null, 8.5); p.text(t, mid, y + hh / 2 + fs * .33, { size: fs, color: ink }); continue; }
          const step = size * 1.18; p.text(t, mid, ty + step * .5 + size * .33, { size, bold: look !== 'soft', color: { no: '#7A1130', soft: GREY, gold: '#7B4F07', green: '#1F5A35' }[look] || INK, ltr: look === 'ltr' }); ty += step;
        }
      });
      y += tall;
    }
    return p;
  });
}
// ---------- the names alone
export function namesTable(sections, o) {
  const all = sections.flatMap(s => s.list), any = f => all.some(f), cols = [{ head: 'م', w: 5.5, pad: 1, size: 12, color: '#7A1130', tile: () => SAND, get: (x, i) => i + 1 }];
  const ring = x => x.r.r || '', chip = x => chips(x.r).filter(c => c !== x.r.r).join('\n'), long = any(x => ring(x).length > 8);
  if (any(chip)) cols.push({ head: 'الشريحة', w: 21, size: 11.5, pad: 2, ltr: true, get: chip });
  if (any(ring)) cols.push({ head: 'الحجل', w: long ? 23 : 10, size: 11.5, ltr: true, whole: true, least: 9, get: ring });
  if (o.names && any(x => x.name)) cols.push({ head: o.nameHead, w: 12, size: 11.5, get: x => x.name });
  cols.push({ head: 'المسابقة', w: any(x => x.c.kind === 'dawo') ? 20 : 15, size: 11.5, get: x => o.nice(x.c) }, { head: 'المجموعة', w: 9.5, headSize: 11, size: 12, get: x => x.group || '--' }, { head: 'الترتيب', w: 8, headSize: 11, size: 12, get: x => x.turn || '--' });
  cols.push({ head: 'الموعد', w: long ? 19 : 28, size: 11.5, get: x => [dayText(o, x), PERIOD[x.period]].filter(Boolean).join(long ? '\n' : '، ') });
  return { cols, all };
}
export const namesSheet = (name, sections, o) => { const { cols, all } = namesTable(sections, o); return listPages({ title: name, cols, rows: all, max: 28, footer: { count: all.length, countName: o.countName, sub: o.sub, date: o.date } }); };
export function excelRows(type, sections, o) {
  const all = sections.flatMap(s => s.list), named = o.names && all.some(x => x.name), heads = ['م', 'الشريحة', 'الحجل', ...named ? [o.nameHead] : [], 'المسابقة', 'المجموعة', 'الترتيب', 'التاريخ', 'الفترة', ...type === 'full' ? ['الحالة', 'النتيجة', 'التوقيت'] : []];
  return { heads, rows: all.map((x, i) => [String(i + 1), chips(x.r).filter(c => c !== x.r.r).join(' / '), x.r.r || '', ...named ? [x.name] : [], o.nice(x.c), String(x.group), String(x.turn), x.day ? o.dateText(x.day) : '', PERIOD[x.period] || '', ...type === 'full' ? [x.status, x.result, x.time] : []]) };
}

// ---------- the page
export function personView(st, T) {
  const rows = T.rows(), groups = new Map(); for (const [c, r] of rows) { const k = whoKey(r), g = groups.get(k) || { k, n: r.t || r.n, all: 0 }; g.all++; groups.set(k, g); }
  const list = h('div', { class: 'who-list' }), who = groups.get(st.key), choose = g => { Object.assign(st, { key: g.k, q: g.n, off: [] }); T.again(); };
  const look = q => {
    const hits = T.matches(rows, q); if (!hits) return list.replaceChildren(...who ? [] : [h('p', { class: 'muted' }, 'اكتب اسم الشخص أو الفريق، أو جزءًا منه. الجوال والشريحة والحجل تنفع بعد.')]);
    const words = fold(q).split(/\s+/).filter(Boolean), own = g => words.every(w => fold(g.n).includes(w)), found = [...new Set(hits.map(([, r]) => whoKey(r)))].map(k => groups.get(k)).sort((a, b) => own(b) - own(a) || b.all - a.all);
    list.replaceChildren(...found.slice(0, 12).map(g => h('button', { type: 'button', 'aria-pressed': String(g.k === st.key), onclick: () => choose(g) }, h('b', {}, g.n), h('span', {}, plural(g.all, 'مشاركة واحدة', 'مشاركتان', 'مشاركات', 'مشاركة')))), !found.length ? h('p', { class: 'muted' }, 'لا توجد نتائج') : found.length > 12 ? h('p', { class: 'muted' }, `أول 12 من ${found.length}، اكتب أكثر لتضييق البحث`) : '');
  };
  look(st.q || '');
  const find = h('section', { class: 'card' }, h('label', { class: 'field' }, 'الشخص أو الفريق', h('input', { type: 'search', value: st.q || '', placeholder: 'اسم الشخص أو الفريق', autocomplete: 'off', oninput: e => { st.q = e.target.value; look(st.q); } })), list), head = h('div', { class: 'head' }, h('h1', {}, 'كشف طيور شخص أو فريق'));
  if (!who) return [head, find];
  const every = entriesOf(st.key, T.comps(), T), off = st.off || [], full = st.type !== 'names', set = (k, v) => { st[k] = v; T.again(); }, box = (on, text, change) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: e => change(e.target.checked) }), text);
  const some = full && st.only, sections = every.filter(s => !off.includes(s.c.name)).map(s => ({ ...s, list: some ? s.list.filter(x => x.place || x.passed) : s.list })).filter(s => s.list.length), dogs = sections.every(s => s.c.kind === 'saluki'), played = sections.some(s => s.list.some(x => x.state !== 'wait'));
  const o = { ...T, date: T.dateText(T.today()), workday: T.workday(), names: st.names !== false, sum: st.sum !== false, next: st.next !== false, nameHead: dogs ? 'اسم السلوقي' : sections.some(s => s.c.kind === 'saluki') ? 'الاسم' : 'اسم الطير', countName: dogs ? 'عدد السلق' : sections.some(s => s.c.kind === 'saluki') ? 'العدد' : 'عدد الطيور', sub: some ? 'الفائزون والمتأهلون' : full ? played ? 'كشف مشاركات ونتائج الطيور' : 'كشف مشاركات وحالة الطيور' : 'كشف أسماء بجميع الطيور' };
  if (dogs) o.sub = o.sub.replace('الطيور', 'السلق'); if (off.length && !some) o.sub = o.sub.replace('بجميع ', '');
  const pages = sections.length ? (full ? fullSheet : namesSheet)(who.n, sections, o) : [], name = `${full ? 'كشف طيور' : 'كشف أسماء طيور'} ${who.n} ${T.year}`;
  return [head, find,
    h('section', { class: 'card' }, h('h2', {}, who.n), pick('نوع الكشف', [['full', 'كشف كامل'], ['names', 'أسماء فقط']], full ? 'full' : 'names', v => set('type', v)), h('p', { class: 'muted' }, full ? 'القرعة والموعد والحالة والنتيجة، ومعها ملخص الفوز.' : 'الطيور ومواعيدها بدون حالة أو نتيجة.'),
      sections.length ? h('div', { class: 'row exports' }, button('طباعة', () => T.print(pages, name), 'btn big'), button('PDF', () => T.pdf(pages, name)), T.waButton(() => [pages, name]), button('إكسل', async () => { const x = excelRows(full ? 'full' : 'names', sections, o); T.download(name + '.xlsx', await (await T.office()).dataXlsx(await T.lib('exceljs.min.js', 'ExcelJS'), [{ name: full ? 'كشف كامل' : 'أسماء', title: who.n, sub: o.sub, ...x }], { name, date: o.date }), T.XLSX); })) : h('p', { class: 'note' }, some ? 'ما في فائز أو متأهل إلى الآن.' : 'اختر مسابقة واحدة على الأقل.')),
    h('section', { class: 'card' }, h('h2', {}, 'المسابقات'), every.map(s => box(!off.includes(s.c.name), `${T.nice(s.c)} (${s.list.length})`, on => set('off', on ? off.filter(x => x !== s.c.name) : [...off, s.c.name]))), h('h2', {}, 'يظهر في الكشف'),
      full && box(st.sum !== false, 'ملخص الأعداد والفوز', v => set('sum', v)), full && box(st.next !== false, 'أقرب مشاركة قادمة', v => set('next', v)), box(st.names !== false, 'اسم الطير', v => set('names', v)), full && box(!!st.only, 'الفائزون والمتأهلون فقط', v => set('only', v))),
    ...pages.length ? T.preview(pages) : []];
}
