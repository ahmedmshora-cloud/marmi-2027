// The accounts of the working team: a name and a password, from any device, with no link to open first. Admin makes them, gives each its work, resets and stops them (users.js), and the server of marmi.live keeps them (live/team.js).
// The password never leaves the device. Two things are worked out from it: a proof the server knows the account by, and a key that opens the account's own envelope. The envelope holds the key of the data, so the server hands out what it cannot read.
const enc = new TextEncoder(), hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), rawOf = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
const text64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const mac = async (key, text) => hexOf(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(text)));
const aes = hex => crypto.subtle.importKey('raw', rawOf(hex), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function shut(hex, value) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: text64(iv), box: text64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(hex), enc.encode(JSON.stringify(value)))) }; }
export async function unshut(hex, x) { const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(x.iv) }, await aes(hex), raw(x.box)).catch(() => null); return plain && JSON.parse(new TextDecoder().decode(plain)); }

// From the key the working devices share: what the team's data is sealed under, and what lets such a device take part in the shared copy. Neither leads back to it.
export const teamKeys = async shared => ({ team: await mac(rawOf(shared), 'marmi-team-v1'), work: await mac(rawOf(shared), 'marmi-team-post-v1') });
// From the admin login alone: what the server knows admin by, and what seals the keys of the accounts for admin.
export const bossKeys = async secret => ({ boss: await mac(enc.encode(secret), 'marmi-boss-v1'), safe: await mac(enc.encode(secret), 'marmi-boss-safe-v1') });

// ---------- what an account may open and change. A list of marks: `p:…` is a menu it sees, a bare name is a menu it also changes.
// [menu, its name, what changing it is called (none: it is only looked at)]. The home page and the saving page are always there.
export const MENUS = [['stats', 'إحصائيات المهرجان'], ['person', 'كشف شخص أو فريق'], ['enter', 'رصد النتائج', 'results'], ['look', 'قرض الطير', 'look'], ['names', 'كشوف أسماء الأيام الباقية'], ['day', 'التقرير اليومي'], ['kass', 'ملفات قناة الكأس'], ['plan', 'جدول المهرجان والمواعيد', 'plan'], ['shifts', 'سجل تحركات القرعة'], ['moves', 'نقل الملكية'], ['teams', 'الفرق المشاركة', 'teams'], ['boxes', 'ملصقات الصناديق', 'boxes'], ['draw', 'القرعة والمجموعات'], ['sheets', 'الكشوف والطباعة'], ['data', 'سجل المشاركين', 'data'], ['money', 'مالية الجوائز'], ['staff', 'سجل عمل الموظفين']];
// Some of the sections only. None named is all of them.
export const ONLY = [['hadad', 'هدد التحدي'], ['tala', 'الطلع'], ['dawo', 'الدعو'], ['saluki', 'السلوقي']];
const EDITS = MENUS.map(x => x[2]).filter(Boolean), SECTIONS = ONLY.map(x => x[0]);
export const MAY = [...MENUS.map(([k]) => `p:${k}`), ...EDITS, 'print', 'wait', 'swap', 'phones', ...SECTIONS];
// `wait`: what it records is not final until admin approves it. `swap`: it may put another registered bird of the same participant in the turn. A bird that was never registered is added by admin, or by who corrects the data.
export const writes = may => may.some(x => EDITS.includes(x));
export const covers = (may, kind) => !may.some(x => SECTIONS.includes(x)) || may.includes(kind);
// ---------- what reaches the device of an account. Phones, personal numbers and the whole work go only to one that corrects the participants' data or the teams (`deep`).
// Any other that works, or that was given some of the sections, is `narrow`: it gets its own sections, without phones and personal numbers, each under a key of its own. Who only looks at everything gets the copy of the viewing accounts.
export const deep = may => may.includes('data') || may.includes('teams');
export const narrow = may => !deep(may) && (writes(may) || may.some(x => SECTIONS.includes(x)));
export const sectionsOf = may => SECTIONS.filter(k => covers(may, k));
// The key of one part. From the key of a section nobody can work out that of another, nor the team's.
export const partKey = async (team, part) => { const [what, kind] = part.split(':'); return kind || what === 'boxes' ? mac(rawOf(team), `marmi-part-v1:${kind || what}`) : team; };
// What opens the prizes, for the accounts whose menu of money is open and no other.
export const cashKey = team => mac(rawOf(team), 'marmi-prizes-v1');
// What opens the phones, for an account that only looks at everything and was given them (`phones`). They are never published, not even sealed: the server hands them to such an account alone (live/team.js).
export const phonesKey = team => mac(rawOf(team), 'marmi-phones-v1');
export const sees = may => may.includes('phones') && !deep(may) && !narrow(may);
// The envelope of an account. `k` seals what its own device keeps.
export async function envelopeOf(may, user, team, veil) {
  const k = await mac(rawOf(team), `marmi-device-v1:${user}`), m = may.includes('p:money') && !writes(may) ? { m: await cashKey(team) } : {};
  if (deep(may)) return { w: team, k, veil }; if (!narrow(may)) return { w: veil.view, ...m, ...(sees(may) ? { p: await phonesKey(team) } : {}) };
  const s = {}; for (const x of sectionsOf(may)) s[x] = await partKey(team, `race:${x}`); return { s, k, ...m, ...(mayRead(may, 'boxes') ? { b: await partKey(team, 'boxes') } : {}) };
}
// The shared work travels in parts, each sealed by itself under its name, so the server can refuse a part an account was not given, and not hand it out either, without reading it.
// `race`, `set`, `edits` (the notes, where an inspection is written) and `acts` of a section are its work. A first chip for a bird that had none (`f`, records.js) goes with `race` until admin approves it. `swaps` (new chips) and `fixes` (every other correction) it only reads. `open` is what a section needs of the rest, with phones and personal numbers hidden; the devices that hold everything make it (veil.js). `edits`, `teams` and `base` hold the phones.
export function mayRead(may, part) { if (deep(may)) return true; if (!narrow(may)) return false; const [what, kind] = part.split(':'); return kind ? covers(may, kind) : what === 'boxes' && (may.includes('boxes') || may.includes('p:boxes')); }
export function mayWrite(may, part) {
  const [what, kind] = part.split(':'), any = (...l) => l.some(x => may.includes(x));
  if (!kind) return what === 'edits' ? any('data') : what === 'teams' || what === 'boxes' ? any(what) : what === 'acts' && deep(may);
  return what === 'open' ? deep(may) : covers(may, kind) && (what === 'race' ? any('results') : what === 'set' ? any('results', 'plan') : what === 'edits' ? any('data', 'look') : what === 'fixes' || what === 'swaps' ? any('data') : what === 'acts' && writes(may));
}
// ---------- what admin approved is closed to everyone else (the user's rule, 2 January 2027)
// It is kept once more in a part of its own (`sure`), which the server takes from admin alone. Every device lays it over the work it reads, so whatever another device sent (an old page, one that was asleep for a day), the results, the birds of a closed group, their chips and its date stay as admin approved them.
// A group is closed once every bird of it has an approved result, for admin too (the user's word, the same day): only a button of admin opens it, for admin alone, and its approval closes it again. `gate` in the results says when admin last touched a group, and if it is `open`. A device of admin that changes a closed group without that button changes nothing either.
const SURE = 'sure:', settled = m => !!m && !m.q, pick = (x, k) => x?.[k] ?? null;
export function sureParts(doc, kind, draws = {}) {
  const out = {}; for (const [id, r] of Object.entries(doc.results || {})) {
    const all = r?.marks || {}, d = doc.draws?.[id] || draws[id], one = (d?.groups || []).length <= 1, done = one && !!r?.done, gate = r?.gate || {}, shut = new Set((d?.groups || []).flatMap((g, i) => g.length && (gate[i + 1]?.open || g.every(k => settled(all[k]))) ? [i + 1] : [])); if (!shut.size && !done) continue;
    const turn = k => +k.split('@')[1] || (d?.groups || []).findIndex(g => g.includes(k)) + 1, marks = Object.fromEntries(Object.entries(all).filter(([k, m]) => settled(m) && (done || shut.has(turn(k))))), x = { marks, gate: Object.fromEntries([...shut].filter(n => gate[n]).map(n => [n, gate[n]])), groups: {}, seats: {}, swaps: {}, days: {}, periods: {}, ...(done ? { done: true } : {}) };
    (d?.groups || []).forEach((g, i) => { if (!shut.has(i + 1)) return; x.groups[i] = g; if (d.seats?.[i + 1]) x.seats[i] = d.seats[i + 1]; for (const k of ['days', 'periods']) x[k][i + 1] = pick(doc.set?.[id]?.[k], i + 1); for (const k of g) { const z = doc.swaps?.[`${id}|${k}`]; if (z) x.swaps[k] = z; } });
    (out[`${SURE}${kind(id)}`] ||= { sure: {}, wiped: doc.wiped || {} }).sure[id] = x;
  } return structuredClone(out);
}
const gateAt = (g, n) => g?.[n]?.at || '';
// For a device of admin: a closed group stays as the server has it, unless it was opened or approved here since.
export function keepOwn(doc, parts) {
  const out = { ...doc, results: { ...doc.results } };
  for (const [n, p] of Object.entries(parts || {})) { if (!n.startsWith(SURE) || !p?.sure || (doc.wiped?.results || '') > (p.wiped?.results || '')) continue;
    for (const [id, x] of Object.entries(p.sure)) { const r = out.results[id]; if (!r) continue; const marks = { ...r.marks }, base = Object.values(x.groups).flat();
      const free = t => gateAt(r.gate, t) > gateAt(x.gate, t) || !!r.gate?.[t]?.open && gateAt(r.gate, t) === gateAt(x.gate, t), turn = k => +k.split('@')[1] || +(Object.entries(x.groups).find(([, g]) => g.includes(k))?.[0] ?? -1) + 1;
      for (const k of new Set([...base, ...Object.keys(x.marks)])) { const t = turn(k), m = x.marks[k], now = marks[k]; if (!t || free(t) || m && now && !now.q && now.s === m.s && now.t === m.t && now.w === m.w && now.to) continue; if (m) marks[k] = structuredClone(m); else delete marks[k]; }
      out.results[id] = { ...r, marks };
    }
  } return out;
}
export function keepSure(doc, parts) {
  const out = { ...doc, draws: { ...doc.draws }, results: { ...doc.results }, set: { ...doc.set }, swaps: { ...doc.swaps } }, as = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const [n, p] of Object.entries(parts || {})) { if (!n.startsWith(SURE) || !p?.sure) continue; out.wiped = structuredClone(p.wiped);
    for (const [id, x] of Object.entries(structuredClone(p.sure))) {
      const r = { ...out.results[id], marks: { ...out.results[id]?.marks } }, d = out.draws[id], keys = new Set(Object.values(x.groups).flat());
      // A bird that runs again and has no group yet may still be given one.
      for (const [k, m] of Object.entries(x.marks)) { const now = r.marks[k]; r.marks[k] = !m.to && now?.to && now.s === m.s && (m.s === 'ع' || m.s === 'غ' && k.includes('@')) ? { ...m, to: now.to, at: now.at } : m; } if (x.done) r.done = true; for (const k of keys) if (!x.marks[k]) delete r.marks[k]; if (x.gate && Object.keys(x.gate).length) r.gate = { ...r.gate, ...x.gate }; out.results[id] = r;
      if (d && Object.entries(x.groups).some(([i, g]) => !as(d.groups[i], g))) { const left = Object.keys(x.groups).flatMap(i => (d.groups[i] || []).filter(k => !keys.has(k))), G = d.groups.map((g, i) => x.groups[i] || g.map(k => keys.has(k) ? left.shift() : k).filter(Boolean)); if (left.length) G.at(-1).push(...left); out.draws[id] = { ...d, groups: G }; }
      if (out.draws[id]) for (const i of Object.keys(x.groups)) { const e = out.draws[id], was = e.seats?.[+i + 1]; if (as(was, x.seats[i])) continue; const seats = { ...e.seats }; if (x.seats[i]) seats[+i + 1] = x.seats[i]; else delete seats[+i + 1]; out.draws[id] = { ...e, seats }; }
      for (const part of ['days', 'periods']) for (const [i, v] of Object.entries(x[part])) if (pick(out.set[id]?.[part], i) !== v) { const l = { ...out.set[id]?.[part] }; if (v === null) delete l[i]; else l[i] = v; out.set[id] = { ...out.set[id], [part]: l }; }
      for (const k of keys) { const at = `${id}|${k}`; if (x.swaps[k]) out.swaps[at] = x.swaps[k]; else if (doc.draws?.[id] || out.swaps[at]) delete out.swaps[at]; }
    }
  } return out;
}
const BY_SLOT = ['draws', 'results', 'finalists'], REST = ['added', 'gone', 'moves', 'kin', 'wiped', 'whys', 'seen'], split = (x, f) => { const a = {}, b = {}; for (const [k, v] of Object.entries(x || {})) (f(k) ? a : b)[k] = v; return [a, b]; }, filled = x => Object.keys(x).length > 0;
// How a draw was made is not the work of a section: it stays with the devices that hold everything.
const NOTES = /^(ال)?ملاحظات$/;
const OUTCOME = ['groups', 'label', 'seats', 'at', 'approved', 'edited', 'passed', 'run', 'official'], MADE = ['groups', 'spread'], REMADE = /قرعة/;
// `of`: kind(slot) and row(key of a participant) give the section, secret(column, ...values) says what a section does not get.
// `boss`: this is admin, whose work carries what it approved (`draws` are the published ones).
export function parted(doc, { kind, row, secret, boss, draws }) {
  const out = { edits: { edits: {}, log: [] }, teams: { teams: doc.teams }, boxes: { boxes: doc.boxes }, base: { ...Object.fromEntries(REST.map(k => [k, doc[k]])), how: {}, ways: {}, shifts: [] } }, at = (n, k, list) => (out[n] ||= {})[k] ||= list ? [] : {};
  for (const k of BY_SLOT) for (const [id, v] of Object.entries(doc[k] || {})) { const [x, how] = k === 'draws' ? split(v, y => OUTCOME.includes(y)) : [v, {}]; at(`race:${kind(id)}`, k)[id] = x; if (filled(how)) out.base.how[id] = how; }
  for (const [id, v] of Object.entries(doc.set || {})) { const [ways, x] = split(v, y => MADE.includes(y)); at(`set:${kind(id)}`, 'set')[id] = x; if (filled(ways)) out.base.ways[id] = ways; }
  for (const [id, v] of Object.entries(doc.swaps || {})) at(`${v.f ? 'race' : 'swaps'}:${kind(id)}`, 'swaps')[id] = v;
  for (const x of doc.shifts || []) (x.k && !REMADE.test(x.why || '') ? at(`race:${kind(x.slot)}`, 'shifts', 1) : out.base.shifts).push(x);
  for (const x of doc.acts || []) at(x.slot ? `acts:${kind(x.slot)}` : 'acts', 'acts', 1).push(x);
  const home = (k, col, ...v) => { const s = row(k); return s && !secret(col, ...v) ? `${NOTES.test(col) ? 'edits' : 'fixes'}:${s}` : 'edits'; }; for (const k of SECTIONS) { at(`swaps:${k}`, 'swaps'); at(`fixes:${k}`, 'edits'); }
  for (const [k, e] of Object.entries(doc.edits || {})) for (const [col, x] of Object.entries(e)) (at(home(k, col, x.from, x.to), 'edits')[k] ||= {})[col] = x; for (const x of doc.log || []) at(home(x.k, x.col, x.from, x.to), 'log', 1).push(x); return boss ? { ...out, ...sureParts(doc, kind, draws) } : out;
}
// What a section may not write is not taken from the parts it writes either: a new chip or a corrected field put there by hand is left out. Parts from before that division (no `fixes` yet) are taken as they are.
function allowed(parts) {
  return Object.fromEntries(Object.entries(parts).map(([n, p]) => { const [what, kind] = n.split(':'); if (!kind || !parts[`fixes:${kind}`]) return [n, p]; if (what === 'race') { const { swaps, ...x } = p, first = Object.fromEntries(Object.entries(swaps || {}).filter(([, z]) => z?.f)); return [n, filled(first) ? { ...x, swaps: first } : x]; }
    return [n, what === 'edits' ? { ...p, edits: Object.fromEntries(Object.entries(p.edits || {}).map(([k, e]) => [k, split(e, c => NOTES.test(c))[0]]).filter(([, e]) => filled(e))), log: (p.log || []).filter(x => NOTES.test(x.col)) } : p]; }));
}
// For an account of a section, while the server still has the older parts: they stay as they were, with its own work in them.
export function folded(now, was) {
  for (const [n, p] of Object.entries(was)) { const [what, kind] = n.split(':'); if (!kind || was[`fixes:${kind}`]) continue; if (what === 'race' && p.swaps) (now[n] ||= {}).swaps = { ...p.swaps, ...now[n]?.swaps };
    if (what === 'edits') { const x = now[n] ||= {}; x.edits ||= {}; x.log = [...x.log || [], ...(p.log || []).filter(y => !NOTES.test(y.col))].sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0); for (const [k, e] of Object.entries(p.edits || {})) { const [, y] = split(e, c => NOTES.test(c)); if (filled(y)) x.edits[k] = { ...y, ...x.edits[k] }; } } }
  return now;
}
// Put together again. A device that holds everything has no use for the parts made for the sections.
export function whole(given, some = false) {
  const parts = allowed(given);
  const LISTS = ['shifts', 'log', 'acts', 'moves'], out = { draws: {}, results: {}, finalists: {}, set: {}, swaps: {}, edits: {}, shifts: [], log: [], acts: [] }, names = Object.keys(parts).filter(n => !n.startsWith(SURE) && (some || !n.startsWith('open:'))).sort((a, b) => b.startsWith('open:') - a.startsWith('open:')), { how = {}, ways = {} } = parts.base || {};
  for (const n of names) for (const [k, v] of Object.entries(parts[n])) {
    if (k === 'how' || k === 'ways' || v === undefined) continue; if (LISTS.includes(k)) { (out[k] ||= []).push(...v); continue; }
    // The same field corrected in two places: the newest stays.
    if (k === 'edits') for (const [r, e] of Object.entries(v)) for (const [col, x] of Object.entries(e)) { const o = out.edits[r] ||= {}; if (!o[col] || (x.at || '') >= (o[col].at || '')) o[col] = x; } else if (k === 'swaps') for (const [id, z] of Object.entries(v)) { if (!out.swaps[id] || !z.f) out.swaps[id] = z; } else out[k] = { ...out[k], ...v };
  }
  for (const [id, x] of Object.entries(how)) if (out.draws[id]) out.draws[id] = { ...x, ...out.draws[id] }; for (const [id, x] of Object.entries(ways)) out.set[id] = { ...out.set[id], ...x };
  for (const [k, n] of [['shifts', 1], ['acts', 1], ['log', -1], ['moves', -1]]) out[k]?.sort((a, b) => a.at < b.at ? -n : a.at > b.at ? n : 0); return out;
}
// Ready choices. Each is only a start: admin changes any of it, for any account, at any time.
const see = (...l) => l.map(k => `p:${k}`), ALL = see(...MENUS.map(x => x[0]).filter(k => k !== 'money' && k !== 'staff')), race = kind => [...see('stats', 'person', 'enter', 'day', 'plan', 'draw', 'sheets'), 'results', 'print', kind];
export const KINDS = [['الإدارة العليا، عرض القوائم بدون المالية', [...ALL, 'print']], ['الإعلام، عرض فقط', see('stats', 'enter', 'day', 'kass', 'plan', 'draw')], ['المحاسب', [...see('money', 'enter', 'person'), 'print']], ['التجهيزات والطباعة', [...see('day', 'kass', 'plan', 'boxes', 'draw', 'sheets'), 'print']], ['رصد هدد التحدي، بمراجعة admin', [...see('enter', 'names', 'look'), 'results', 'look', 'hadad', 'wait', 'swap']], ['رصد الطلع', race('tala')], ['رصد الدعو', race('dawo')], ['قرض الطير', [...see('look', 'draw', 'sheets'), 'look', 'print', 'hadad']], ['بيانات المشاركين والفرق', [...see('stats', 'person', 'teams', 'draw', 'sheets', 'data'), 'teams', 'data', 'print']]];
// The accounts asked for on 1 January 2027, made with one button while there are none. Each carries the name of its office. One that has a viewing account from before is not made twice (users.js).
export const FIRST = [['هدد التحدي', 4], ['هدد التحدي 02', 4], ['رئيس الجمعية', 0], ['مدير المهرجان', 0], ['نائب مدير المهرجان', 0], ['رئيس اللجنة الإدارية والمالية', 0], ['اللجنة الإعلامية', 1], ['المحاسب', 2], ['التجهيزات', 3], ['الطلع', 5]].map(([t, i]) => [t, KINDS[i][1]]);
// A number for everyone, and the names admin chose for two accounts.
export const USER = /^(marmi\d{2,3}|chairman|director)$/;
const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
export const userOf = s => latin(s).toLowerCase().replace(/\s/g, '');
// Letters and digits that are not taken for one another. Twelve of them cannot be guessed, and the dashes need not be typed.
const SIGNS = 'abcdefghjkmnpqrstuvwxyz23456789';
export function newPassword() { let s = ''; while (s.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && s.length < 12) s += SIGNS[x % 31]; return s.match(/.{4}/g).join('-'); }
export async function keysOf(user, password) {
  const k = await crypto.subtle.importKey('raw', enc.encode(latin(password).toLowerCase().replace(/[^a-z0-9]/g, '')), 'PBKDF2', false, ['deriveBits']);
  const root = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`marmi-team-v1\n${user}`), iterations: 600000 }, k, 256));
  return { proof: await mac(root, 'proof'), wrap: await mac(root, 'wrap') };
}
// The same for admin itself, whose password is taken with every sign it has. What its envelope holds is the key of an activated device, so a new device needs the password alone.
export const adminKeys = password => keysOf('admin', hexOf(enc.encode(String(password).trim().toLowerCase())));
// Shorter than this, the password stands for too little to be all there is.
export const firm = password => String(password).trim().length >= 8;

// ---------- the server
const HOST = 'https://marmi.live';
export class Gone extends Error {}
export async function call(path, { key, body, method = body ? 'POST' : 'GET', headers = {} } = {}) {
  let r; try { r = await fetch(HOST + path, { method, cache: 'no-store', signal: AbortSignal.timeout(20000), headers: { ...headers, ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { authorization: `Bearer ${key}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); } catch { throw new Error('تعذر الوصول للسيرفر. تأكد من الإنترنت وجرب مرة ثانية'); }
  const x = await r.json().catch(() => ({})); if (r.ok) return x; if (r.status === 401 && x.gone) throw new Gone(x.error); throw Object.assign(new Error(x.error || 'السيرفر ما رد، جرب مرة ثانية'), { status: r.status });
}
// The shared copy of the work, read and written like the private repository (sync.js). An unchanged copy is not sent again.
export const desk = key => ({
  read: have => call(`/api/work?have=${encodeURIComponent(have || '')}`, { key }),
  // Only the parts that changed are sent.
  async write(parts, was) { try { return (await call('/api/work', { key, body: { v: 3, was: was || '', parts } })).sha; } catch (e) { if (e.status === 409) return false; throw e; } },
});
