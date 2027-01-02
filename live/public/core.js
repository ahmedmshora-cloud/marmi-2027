// What a race holds, how a result is entered, and what the public sees of it. Used by the server, the pages and the tests.
// timed: ranked by time. through: how many go to the next round by time.
export const KINDS = { hadad: {}, tala: { clock: 'm' }, dawo: { clock: 's', timed: true, through: 10 }, saluki: {} };
export const isFinal = race => race.stage === 'final';

// Digits alone are enough: 19525 is 19.525 in الدعو, 3410 is 00:34:10 in الطلع. null: not a time.
export function readTime(text, clock) {
  const s = String(text).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim().replace(/[،,٫]/g, '.'); if (!s) return '';
  if (clock === 's') {
    const m = s.match(/^(\d{1,3})\.(\d{1,3})$/) || s.match(/^(\d{1,3})(\d{3})$/);
    return m ? `${m[1].padStart(2, '0')}.${m[2].padEnd(3, '0')}` : null;
  }
  const p = s.split(/[:.]/), list = p.length === 3 ? p.map(x => x.padStart(2, '0')) : p.length === 1 && /^\d{3,6}$/.test(s) ? s.padStart(6, '0').match(/../g) : null;
  return list && list.every(x => /^\d\d$/.test(x)) && +list[1] < 60 ? list.join(':') : null;
}
export const value = t => t.includes(':') ? t.split(':').reduce((n, x, i) => n + x * [6000, 100, 1][i], 0) : +t * 1000;

const core = m => m ? { t: m.t || '', q: !!m.q, w: m.w || 0 } : null;
const same = (a, b) => JSON.stringify(core(a)) === JSON.stringify(core(b));
const empty = m => !m || !m.t && !m.q && !m.w;
// A bird that runs again is «5 مكرر»: the number it had, in the group it was moved to. It stands after the number 5 of that group, and is not one more bird of the competition.
export const again = n => /مكرر/.test(n), seat = n => parseInt(n) + (again(n) ? 0.5 : 0);
// The birds that run again from this day on, the nearest first. Each leaves the list when its day is over.
// The groups that were put off, one line for each competition and period.
export const delays = races => { const m = new Map(); for (const r of races.filter(r => r.off).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order(a, b))) { const k = [r.date, r.period, r.comp].join('|'); if (!m.has(k)) m.set(k, { date: r.date, period: r.period, comp: r.comp, groups: [] }); if (r.groups > 1) m.get(k).groups.push(r.group); } return [...m.values()]; };
export const repeats = (races, now = Date.now()) => races.filter(r => !r.off && startOf(r) > now).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order(a, b)).flatMap(r => r.rows.filter(x => again(x.n)).map(x => ({ at: +startOf(r), date: r.date, period: r.period, come: r.come, comp: r.comp, group: r.group, n: x.n, name: x.name, chip: x.chip })));
// Entered but not yet what the public sees.
export const pending = race => race.entries.filter(e => !same(race.marks[e.k], race.pub[e.k])).map(e => e.k);
export const waiting = race => pending(race).length + (!!race.done !== !!race.pubDone ? 1 : 0);

export class Wrong extends Error {}
// One change to one participant. Fields left out stay as they are. Returns the race; the caller stores it.
export function enter(race, { k, t, q, w }, { direct, at }) {
  if (!race.entries.some(e => e.k === k)) throw new Wrong('المشارك غير موجود في هذه المجموعة');
  const kind = KINDS[race.kind], m = { ...core(race.marks[k]) ?? { t: '', q: false, w: 0 } };
  if (t !== undefined) { const v = kind.clock ? readTime(t, kind.clock) : null; if (v === null) throw new Wrong('التوقيت غير صحيح'); m.t = v; }
  if (q !== undefined) m.q = !!q;
  if (w !== undefined) {
    if (![0, 1, 2, 3].includes(w)) throw new Wrong('المركز غير صحيح');
    const other = w && race.entries.find(e => e.k !== k && race.marks[e.k]?.w === w); if (other) throw new Wrong(`المركز مسجل باسم ${other.name}. امسحه أولًا`);
    m.w = w;
  }
  if (empty(m)) delete race.marks[k]; else race.marks[k] = { ...m, at };
  if (direct) show(race, k, at);
  return race;
}
function show(race, k, at) { if (empty(race.marks[k])) delete race.pub[k]; else if (!same(race.marks[k], race.pub[k])) race.pub[k] = { ...race.marks[k], at }; race.at = at; }
export function close(race, done, { direct, at }) { race.done = !!done; if (direct) { race.pubDone = race.done; race.at = at; } return race; }
export function approve(race, at) { for (const k of pending(race)) show(race, k, at); race.pubDone = !!race.done; race.at = at; return race; }

// Every bird that qualifies for the final of هدد التحدي has one number, counted from the first group to the last. It is given when its group is over, in the order of the draw, and stays with the bird for good:
// a correction later takes the next number, and the number of a cancelled one is left empty, so that no card already sent becomes wrong. `last`: the highest number given in the other groups. Says whether a number was given.
export function number(race, last) {
  if (race.kind !== 'hadad' || isFinal(race) || !race.pubDone) return false; const no = race.no ||= {}; let top = Math.max(last, ...Object.values(no)), any = false;
  for (const e of race.entries.filter(e => race.pub[e.k]?.q && !no[e.k]).sort((a, b) => seat(a.n) - seat(b.n))) { no[e.k] = ++top; any = true; }
  return any;
}

// Only published results leave the server: no chips, and nothing about who was absent or is still waiting.
export function publicRace(race) {
  const kind = KINDS[race.kind], final = isFinal(race);
  let rows = race.entries.filter(e => race.pub[e.k]).map(e => { const m = race.pub[e.k]; return { n: e.n, name: e.name, ring: e.ring || '', t: m.t, q: m.q, w: m.w, at: m.at, ...(m.q && race.pubDone && race.no?.[e.k] && { no: race.no[e.k] }) }; });
  if (kind.timed) {
    rows = rows.filter(r => r.t).sort((a, b) => value(a.t) - value(b.t) || seat(a.n) - seat(b.n));
    rows.forEach((r, i) => { r.place = i && value(rows[i - 1].t) === value(r.t) ? rows[i - 1].place : i + 1; });
    // Who goes through is known only when everybody has run. A tie on the last place takes them all.
    if (race.pubDone && !final) for (const r of rows) r.q = r.place <= kind.through;
  } else rows.sort((a, b) => (a.w || 9) - (b.w || 9) || b.q - a.q || seat(a.n) - seat(b.n));
  return { id: race.id, date: race.date, period: race.period, come: race.off ? '' : race.come || '', ...(race.off && { off: true }), comp: race.comp, kind: race.kind, group: race.group, groups: race.groups, stage: race.stage, count: race.entries.length, done: !!race.pubDone, at: race.at || '', rows };
}
// The draw: who takes part, where and when. Everything of the draw sheet, and no results.
export const publicDraw = races => races.filter(r => r.entries.length).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order(a, b)).map(r => ({ id: r.id, date: r.date, period: r.period, come: r.off ? '' : r.come || '', ...(r.off && { off: true }), comp: r.comp, group: r.group, groups: r.groups, stage: r.stage, rows: r.entries.map(e => ({ n: e.n, name: e.name, ring: e.ring || '', chip: e.chip || '', ...(e.bird && { bird: e.bird }) })) }));
// The order the festival announces its winners in, for the results, the champions and the draw. A competition not named here goes to the end of its family.
const LINE = [[/^هدد/], [/طلع/], [/^دعو/, 'قرناس حر', 'فرخ حر', 'قرناس شاهين', 'قرناس جير', 'فرخ جير', 'فرخ جير شاهين', 'قرناس جير شاهين', 'فرخ حر إنتاج محلي', 'فرخ إنتاج محلي - كل الفئات'], [/دولي/, 'حر', 'الجير والقرموشة', 'جير شاهين وجير تبع', 'قرناس شاهين'], [/نخبة/], [/صقار/, 'تبع', 'قرموشة'], [/سلوقي/, 'ذكور', 'إناث', 'العربي'], [/مزاين/, 'الحر الوحش الأبيض والأشقر', 'الحر الوحش الأسود والأدهم']];
export const place = comp => { const f = LINE.findIndex(([is]) => is.test(comp)), name = comp.replace(/^(الدعو الدولي|الصقار الواعد|سباق السلوقي|المزاين|دعو) /, '').replace(/^(فرخ|قرناس) الجير/, '$1 جير'), at = f < 0 ? -1 : LINE[f].indexOf(name); return (f < 0 ? LINE.length : f) * 100 + (at < 0 ? 99 : at); };
export const order = (a, b) => (a.period === 'am' ? 0 : 1) - (b.period === 'am' ? 0 : 1) || place(a.comp) - place(b.comp) || (a.comp === b.comp ? a.group - b.group : a.comp < b.comp ? -1 : 1);
export const summary = (date, races, events = []) => ({ date, comps: [...new Set(races.map(r => r.comp)), ...events], shown: races.reduce((n, r) => n + Object.keys(r.pub).length, 0) });
// The day in Qatar, whatever the clock of the device.
export const qatarDay = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Qatar' }).format(now);
// When a group or an event begins: the hour its people are asked to be there, in Doha.
// A group that was put off begins at no known hour, so it is ahead of everything.
export function startOf(x) { if (x.off) return new Date(864e13); const m = (x.come || '').match(/(\d{1,2})(?::(\d\d))?/), n = m ? +m[1] % 12 + (/مساء|عصر|ظهر/.test(x.come) ? 12 : 0) : x.period === 'am' ? 5 : 11; return new Date(`${x.date}T${String(n).padStart(2, '0')}:${m?.[2] || '00'}:00+03:00`); }
// Today when it has a programme, otherwise the next day that has one, otherwise the last.
export const startDay = (days, today) => (days.find(d => d.date >= today) || days.at(-1))?.date || today;
// What the broadcast link of the committee head points to. Only YouTube is played inside the page. Instagram, TikTok and the rest open in their own app.
export function castOf(link) {
  let u; try { u = new URL(String(link || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.username) return null;
  const at = u.hostname.replace(/^(www|m)\./, ''), id = at === 'youtu.be' ? u.pathname.slice(1).split('/')[0] : at === 'youtube.com' ? u.searchParams.get('v') || u.pathname.match(/^\/(?:live|embed)\/([^/]+)/)?.[1] : '';
  const app = { 'instagram.com': 'إنستجرام', 'youtube.com': 'يوتيوب', 'youtu.be': 'يوتيوب', 'tiktok.com': 'تيك توك', 'facebook.com': 'فيسبوك', 'fb.watch': 'فيسبوك', 'x.com': 'إكس', 'snapchat.com': 'سناب شات' }[at] || '';
  return { link: u.href, app, id: /^[\w-]{11}$/.test(id || '') ? id : '' };
}
