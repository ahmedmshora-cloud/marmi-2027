// Corrections made by the admin. The registration file stays as it came; corrections are laid over it, so both the old and the new value are always known.
import { latin } from './ui.js?v=20270102w';
import { NOTES, brief } from './notes.js?v=20270102w';

const FALCON = ['اسم المالك', 'اسم الفريق', 'الجوال', 'رقم الهوية', 'حجل القناص', 'حجل المزرعة', 'الشريحة 1', 'الشريحة 2', 'إسم الصقر', 'ملاحظات'];
export const FIELDS = {
  hadad: ['الاسم', 'اسم الفريق', 'مالك الفريق', 'الجوال', 'رقم الشريحة', 'الرقم الشخصي', 'الجنسية', 'الملاحظات'],
  tala: FALCON, dawo: FALCON,
  saluki: ['اسم المالك', 'الفريق', 'رقم الجوال', 'رقم الشريحة', 'اسم السلوقي', 'الجنس', 'اللون', 'الرقم الشخصي', 'ملاحظات'],
};
const NUMBER = /الجوال|الشريحة|الشخصي|الهوية/;
export const isNumber = col => NUMBER.test(col);
export const tidy = (col, s) => { const t = String(s ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(); return NUMBER.test(col) ? latin(t) : t; };
export const isPhone = s => /^(974)?[3-7]\d{7}$/.test(s);

// What a new participant needs beyond the fields that can be corrected later.
export const NEW = { hadad: ['الكشف', 'رقم الطلب'], tala: ['رقم التسجيل', 'نوع الصقر'], dawo: ['رقم التسجيل', 'نوع الصقر'], saluki: ['رقم الطلب'] };
// A change in one of these is a transfer to another owner or a corrected name.
export const OWNER = ['الاسم', 'اسم الفريق', 'مالك الفريق', 'اسم المالك', 'الفريق'];
const numberOf = c => Math.max(c.cols.indexOf('رقم الطلب'), c.cols.indexOf('رقم التسجيل'));
export const personOf = (c, v) => { const x = derive(c.kind, c.cols, v), i = c.cols.findIndex(t => /الشخصي|الهوية/.test(t)); return { n: x.n, t: x.t || '', p: x.p || '', id: v[i] || '', o: x.o || '', nat: v[c.cols.indexOf('الجنسية')] || '' }; };
// Participants added here join the registration file, and removed ones are left out. Nothing is erased, so both can be undone.
export function compose(comps, added, gone) {
  for (const c of comps) {
    c.source ||= c.rows; const has = new Set(c.source.map(r => r.k));
    c.full = [...c.source, ...(added[c.name] || []).filter(x => !has.has(x.k)).map(x => ({ k: x.k, v: x.v, base: x.v, no: x.v[numberOf(c)] || '', added: x.at, ...(x.fee ? { fee: 1 } : {}), ...derive(c.kind, c.cols, x.v) }))];
    c.rows = c.full.filter(r => !gone[`${c.name}|${r.k}`]);
  }
}

// A team takes part under its own name. Its owner (o) only serves the draw, to keep relatives apart, and is not shown.
const shown = (person, team) => ({ n: team || person, t: team, o: person });
export const teamFirst = r => { if (r.o === undefined) Object.assign(r, shown(r.n, r.t || '')); };
const PERSON = ['الاسم', 'اسم المالك'], TEAMOWNER = 'مالك الفريق';
export const holdsOwner = (r, col, value) => !!value && (col === TEAMOWNER || !!r.t && PERSON.includes(col) && value !== r.t && !value.startsWith('فريق'));
// هدد التحدي writes a person in three columns: the name, the team and the team's owner. The form asks for the person and the team only: `whoOf` reads the two out of a row, and `setWho` writes them back, touching no column that already says so.
export function whoOf(cols, v) {
  const at = c => v[cols.indexOf(c)] || '', name = at('الاسم'), team = at('اسم الفريق') || (name.startsWith('فريق') ? name : '');
  return { person: at(TEAMOWNER) || (name === team ? '' : name), team };
}
export function setWho(cols, v, person, team) {
  if (!team && person.startsWith('فريق')) [person, team] = ['', person];
  const was = whoOf(cols, v), at = c => v[cols.indexOf(c)] || '', set = (c, to) => { const i = cols.indexOf(c); if (i >= 0 && at(c) !== to) v[i] = to; }; if (was.person === person && was.team === team) return v;
  if (!team) { set('الاسم', person); set('اسم الفريق', ''); set(TEAMOWNER, ''); return v; }
  if (team === was.team && person && !at(TEAMOWNER) && at('الاسم') !== team) { set('الاسم', person); return v; }
  if (team !== was.team || at('الاسم') !== team) { set('الاسم', team); set('اسم الفريق', team); }
  set(TEAMOWNER, person); return v;
}
// Notes name the owners too, in more than one spelling.
const spelled = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[اأإآ]/g, '[اأإآ]').replace(/[يى]/g, '[يى]').replace(/[هة]/g, '[هة]').replace(/ /g, '\\s+');
let owners = null, short = new Map();
export function learnOwners(comps) {
  const names = new Set(), of = new Map();
  for (const c of comps) for (const r of c.full || c.rows) if (r.t && r.o && r.o !== r.t && !r.o.startsWith('فريق')) { names.add(r.o); of.set(r.t, (of.get(r.t) || new Set()).add(r.o.split(' ').slice(0, 2).join(' '))); }
  owners = names.size ? new RegExp([...names].sort((a, b) => b.length - a.length).map(spelled).join('|'), 'g') : null;
  short = new Map([...of].map(([t, s]) => [t, new RegExp(`(?:${[...s].map(spelled).join('|')})(?=[»)،.]|$)`, 'g')]));
}
const HID = '(مخفي)';
const quiet = (text, team) => { let s = owners ? text.replace(owners, HID) : text; if (short.has(team)) s = s.replace(short.get(team), HID); return s; };
// What a registration column shows on the screen and in the files. The notes are for admin and the staff: for every other account only the inspection is left of them, and in a file that goes out too.
let hushed = false; export const hushNotes = on => { hushed = on; };
export const outside = (r, col, value = '') => NOTES.test(col) ? brief(value) : visible(r, col, value);
export const visible = (r, col, value = '') => { value = String(value ?? ''); return col === TEAMOWNER ? '' : holdsOwner(r, col, value) ? r.t : /ملاحظات/.test(col) ? quiet(hushed ? brief(value) : value, r.t) : value; };
// In the logs, the words of the file for the inspection are said as the page says them.
const asCut = t => t.replace(/[يت]حتاج\s+(?:[إا]لى\s+|ل)?معاينة/, 'يحتاج قرض').replace('تمت المعاينة', 'تم القرض');
export const inLog = (r, col, value) => !value ? 'فاضي' : holdsOwner(r, col, value) ? HID : /ملاحظات/.test(col) ? asCut(visible(r, col, value)) : visible(r, col, value);

// The short fields used by the draw and the sheets, worked out from the registration columns.
export function derive(kind, cols, v) {
  const at = c => v[cols.indexOf(c)] || '';
  if (kind === 'hadad') {
    const name = at('الاسم'), team = at('اسم الفريق'), owner = at('مالك الفريق'), isTeam = name.startsWith('فريق');
    return { ...shown(owner || name, team || (isTeam ? name : '')), c: at('رقم الشريحة'), p: at('الجوال') };
  }
  if (kind === 'saluki') return { ...shown(at('اسم المالك'), at('الفريق')), c: at('رقم الشريحة'), b: at('اسم السلوقي'), x: at('الجنس'), l: at('اللون'), p: at('رقم الجوال') };
  const a = at('حجل القناص'), farm = at('حجل المزرعة'), r = farm && (isPhone(a) || !/\d/.test(a)) ? farm : a;
  return { ...shown(at('اسم المالك'), at('اسم الفريق')), r, hr: a && a !== r ? a : '', c: [at('الشريحة 1'), at('الشريحة 2')].filter(Boolean).join(' / '), b: at('إسم الصقر'), p: at('الجوال') };
}

// Lays the corrections over the rows. A correction whose starting value no longer matches a newer registration file is not applied; it is returned for review.
// A bird brought in place of the registered one (`swaps`) changes the chip alone, as long as the registration still has the chip it stood for.
// The chip a committee gave to a bird that had none (`f`) counts only where `first` says it may: the lock is here, on every device that reads, whatever was sent.
export function applyEdits(comps, edits, swaps = {}, first = () => false) {
  const clash = [];
  for (const c of comps) for (const r of c.rows) {
    r.base ||= r.v;
    const e = edits[r.k], z = swaps[`${c.name}|${r.k}`]; r.swap = null; if (!e && !z && r.v === r.base) continue;
    const v = [...r.base]; let changed = false;
    for (const [col, x] of Object.entries(e || {})) {
      const i = c.cols.indexOf(col); if (i < 0 || r.base[i] === x.to) continue;
      if (r.base[i] !== x.from && !(hushed && NOTES.test(col) && r.base[i] && r.base[i] === brief(x.from))) { if (!clash.some(z => z.k === r.k && z.col === col)) clash.push({ k: r.k, col, now: r.base[i], ...x }); continue; }
      v[i] = r.base[i] !== x.from ? brief(x.to) : x.to; changed = true;
    }
    const chip = c.cols.indexOf('رقم الشريحة'); if (z && !z.off && chip >= 0 && (v[chip] ?? '') === z.was && (!z.f || !z.was && first(c, r.base, v, z.c))) { v[chip] = z.c; changed = true; r.swap = z; }
    r.v = changed ? v : r.base; Object.assign(r, derive(c.kind, c.cols, r.v)); r.edited = changed;
  }
  return clash;
}
export const chips = r => (r.c || '').split(/\s*[\/،,\n-]\s*/).filter(Boolean);

// The name people read, where it differs from the name a race is stored under. Results, draws and backups on every device are kept under the stored name, so that one never changes.
const CALLED = { 'دعو فرخ مخلوط كل الفئات إنتاج محلي': 'دعو فرخ إنتاج محلي - كل الفئات' };
export const called = name => CALLED[name] || name;
// What the festival asks of each registration. هدد التحدي: a chip, and no ring at all. الطلع: the society's ring and a chip, and the chip may be left out beside a farm's ring. الدعو: a ring, never a chip alone; beside a ring the chip may be left out. المزاين: a chip only. الصقار الواعد and السلوقي ask for nothing here.
export const LACK = { chip: 'بدون شريحة', society: 'بدون حجل الجمعية', ring: 'بدون حجل', only: 'مسجل بشريحة فقط بدون حجل' };
export function lacks(comp, v) {
  const at = t => String(v[comp.cols.indexOf(t)] ?? '').trim(), chip = chips(derive(comp.kind, comp.cols, v)).length > 0, society = !!at('حجل القناص'), farm = !!at('حجل المزرعة');
  if (/الواعد/.test(comp.name) || comp.kind === 'saluki') return [];
  if (/مزاين/.test(comp.name) || comp.kind === 'hadad') return chip ? [] : [LACK.chip];
  if (comp.kind === 'tala') return [!society && LACK.society, !chip && !farm && LACK.chip].filter(Boolean);
  if (/دولي/.test(comp.name)) return [!chip && LACK.chip, !society && !farm && LACK.ring].filter(Boolean);
  return society || farm ? [] : [chip ? LACK.only : LACK.ring];
}
// One ring on more than one bird of الدعو and الطلع, written with or without spaces and signs. A bird that runs in two races is one bird. A phone or a name in the ring's place is another alert.
export const RINGS = { 'حجل القناص': 'حجل الجمعية', 'حجل المزرعة': 'حجل المزرعة' };
const ringKey = s => latin(String(s ?? '')).replace(/[^\p{L}\p{N}]/gu, '').toUpperCase(), ringsOf = (c, v) => Object.entries(RINGS).map(([col, type]) => [type, String(v[c.cols.indexOf(col)] ?? '').trim()]).filter(([, x]) => x && /\d/.test(x) && !isPhone(x.replace(/[\s+]/g, '')));
export function ringTwins(comps) {
  const by = new Map(); for (const c of comps) if (['tala', 'dawo'].includes(c.kind)) for (const r of c.rows) for (const [type, ring] of ringsOf(c, r.v)) { const k = ringKey(ring), m = by.get(k) || new Map(); if (!m.has(r.k)) m.set(r.k, { c, r, type, ring }); by.set(k, m); }
  return [...by.values()].filter(m => m.size > 1).map(m => [...m.values()]);
}
// What to warn about before a correction is saved.
export function warnings(comps, comp, row, v, accepted) {
  const next = derive(comp.kind, comp.cols, v), out = [], mine = chips(next);
  for (const chip of new Set(mine)) {
    if (!chips(row).includes(chip) && !accepted.includes(chip)) for (const c of comps) for (const r of c.rows) if (r.k !== row.k && chips(r).includes(chip)) out.push(`${comp.kind === 'saluki' && c.kind === 'saluki' ? 'للتنبيه فقط: ' : ''}الشريحة ${chip} مسجلة باسم ${r.n} في ${called(c.name)}، طلب ${r.no}`);
    if (!/^\d{15}$/.test(chip)) out.push(`الشريحة ${chip} ليست 15 رقمًا`);
  }
  if (new Set(mine).size < mine.length) out.push('نفس الشريحة مكتوبة مرتين');
  const had = row.fresh ? [] : lacks(comp, row.v); for (const t of lacks(comp, v)) if (!had.includes(t)) out.push(`السجل ${t}`);
  if (['tala', 'dawo'].includes(comp.kind)) { const had = row.fresh ? [] : ringsOf(comp, row.v).map(x => ringKey(x[1])); for (const [type, ring] of ringsOf(comp, v)) if (!had.includes(ringKey(ring))) for (const c of comps) if (['tala', 'dawo'].includes(c.kind)) for (const r of c.rows) if (r.k !== row.k && ringsOf(c, r.v).some(x => ringKey(x[1]) === ringKey(ring))) out.push(`${type} ${ring} مسجل باسم ${r.n} في ${called(c.name)}، طلب ${r.no}`); }
  if (!next.n) out.push('الاسم فاضي');
  if (next.r && next.r !== row.r) { if (isPhone(next.r)) out.push('الحجل يشبه رقم جوال'); else if (!/\d/.test(next.r)) out.push('الحجل اسم وليس رقم'); }
  return out;
}
