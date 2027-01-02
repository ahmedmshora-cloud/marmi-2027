// What the accounts that only look receive: the same data without phones, personal numbers, how the draw was made, and the work of the staff.
// The hiding happens before anything is sealed for them, here on the working devices and in tools/encrypt.js, so what is hidden never reaches their device. Their key opens this copy only: the key the working devices share is not in it and cannot be worked out from it.
import { NOTES, brief } from './notes.js?v=20270102u';
const enc = new TextEncoder(), hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const mac = async (key, text) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(text));
// From the shared key of the working devices: what the viewers open, what stands for a hidden number, and what lets a working device send the copy.
export async function veilKeys(shared) {
  const raw = Uint8Array.from(shared.match(/../g), x => parseInt(x, 16)), [view, mask, post] = await Promise.all(['view', 'mask', 'post'].map(t => mac(raw, `marmi-${t}-v1`)));
  return { view: hexOf(view), mask: new Uint8Array(mask), post: hexOf(post) };
}
export const HID = 'مخفي';
const SECRET = /الجوال|الشخصي|الهوية|الميلاد/, FIELD = new Set(['p', 'id', 'nid', 'phone', 'phones', 'more']), PLAIN = /الشريحة|المرجع|رقم الطلب|رقم التسجيل/, KEEP = new Set(['k', 'c', 'no', 'chip', 'was', 'slot', 'at', 'edited', 'closed', 'key', 'day']);
const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
// Phones and personal numbers written inside a note, a ring or any other text.
const RING = /حجل/, INSIDE = /(?<![\dA-Za-z])(?:\+?974[ -]?)?[3-7]\d{3}[ -]?\d{4}(?!\d)|(?<![\dA-Za-z])[23]\d{10}(?!\d)/g;
const kindOf = name => PLAIN.test(name) ? 'plain' : RING.test(name) || ['r', 'hr', 'ring'].includes(name) ? 'ring' : '';

// Goes over a value with the columns it belongs to. `on(text)` gives what stands for a hidden value; `known` holds every hidden number, to find it elsewhere too.
// A chip, a request's number and a ring keep their digits, unless the whole of one is a phone.
function walk(x, cols, on, known, kind) {
  const text = s => { const t = s.replace(/\d{7,}/g, m => known.has(m) ? HID : m); return !kind || kind === 'ring' && t.replace(INSIDE, '').trim() === '' ? t.replace(INSIDE, HID) : t; };
  const hide = v => typeof v === 'string' || typeof v === 'number' ? v === '' ? '' : on(String(v)) : Array.isArray(v) ? v.map(hide) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, y]) => [k, ['at', 'by', 'k'].includes(k) ? y : hide(y)])) : v;
  if (typeof x === 'string') return text(x);
  if (Array.isArray(x) && x.length === 3 && typeof x[0] === 'string' && NOTES.test(x[0])) return [x[0], ...x.slice(1).map(y => text(brief(y)))];
  if (Array.isArray(x)) return typeof x[0] === 'string' && x.length === 3 && SECRET.test(x[0]) ? [x[0], hide(x[1]), hide(x[2])] : x.map(y => walk(y, cols, on, known, kind)); // [column, before, after] in the log of a team
  if (!x || typeof x !== 'object') return x;
  const secret = typeof x.col === 'string' && SECRET.test(x.col), note = typeof x.col === 'string' && NOTES.test(x.col);
  return Object.fromEntries(Object.entries(x).map(([k, v]) => {
    if (FIELD.has(k) || SECRET.test(k) || secret && (k === 'from' || k === 'to')) return [k, hide(v)];
    if (note && (k === 'from' || k === 'to')) return [k, text(brief(v))]; if (NOTES.test(k)) return [k, v && typeof v === 'object' ? { ...v, ...('from' in v ? { from: text(brief(v.from)) } : {}), ...('to' in v ? { to: text(brief(v.to)) } : {}) } : text(brief(v))];
    if ((k === 'v' || k === 'base') && Array.isArray(v) && cols) return [k, v.map((y, i) => NOTES.test(cols[i] || '') ? text(brief(y)) : SECRET.test(cols[i] || '') ? hide(y) : walk(y, cols, on, known, kindOf(cols[i] || '')))];
    return [k, KEEP.has(k) && typeof v !== 'object' ? v : walk(v, cols, on, known, kindOf(['from', 'to'].includes(k) && x.col || k))];
  }));
}
const standOf = async (s, mask) => HID + [...new Uint8Array(await mac(mask, digits(s) || s))].slice(0, 5).flatMap(b => [b >> 6, b >> 4 & 3, b >> 2 & 3, b & 3]).map(n => String.fromCharCode(0x2060 + n)).join('');
// The parts are walked twice: once to learn what is hidden, and once to replace it. The same number gets the same stand-in, written in signs that do not show, so that one person's birds still count as one person's.
async function veil(parts, mask) {
  const seen = new Set(), known = new Set(); for (const [x, cols] of parts) walk(x, cols, s => { seen.add(s); return HID; }, known);
  const stand = new Map(); for (const s of seen) { const d = digits(s); if (d.length >= 7) known.add(d); stand.set(s, s.startsWith(HID) ? s : await standOf(s, mask)); }
  return parts.map(([x, cols]) => walk(x, cols, s => stand.get(s), known));
}
// Who did what is between admin and the staff: the log of the work is left out, and so is the name beside a change.
const unsigned = x => Array.isArray(x) ? x.map(unsigned) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'by').map(([k, v]) => [k, unsigned(v)])) : x;
const only = (x, keys) => Object.fromEntries(keys.filter(k => x?.[k] !== undefined).map(k => [k, x[k]])), each = (x, f) => Object.fromEntries(Object.entries(x || {}).map(([k, v]) => [k, f(v)]));
// Of a draw only its outcome: the groups, their numbers and whether it is approved. The birds moved or added after it go along in the published data, for the page of movements.
const drawn = d => only(d, ['groups', 'label', 'seats', 'at', 'approved', 'edited', 'passed']), settings = z => { const { groups, spread, ...x } = z; return x; };
const HOW = /القرعة|قرعة/; // a movement that tells of a draw made again or put back
const DATA = ['updated', 'approved', 'clear', 'reset', 'schedule', 'accepted', 'both', 'boxes', 'struck', 'teams', 'transfers', 'comps', 'draws'];
const WORK = ['finalists', 'results', 'wiped', 'edits', 'log', 'gone', 'moves', 'acts', 'teams', 'boxes', 'whys', 'swaps'];

// The published data. What is not named here is left out, so something new stays hidden until it is added on purpose.
export async function veilData(data, mask) {
  const { comps, draws, ...rest } = only(data, DATA), [head, moves, ...lists] = await veil([[rest, null], [each(draws, d => (d.moves || []).filter(x => x.k && !HOW.test(x.why || ''))), null], ...comps.map(c => [c, c.cols])], mask);
  return { ...unsigned(head), comps: lists, draws: Object.fromEntries(Object.entries(draws || {}).map(([c, d]) => [c, { ...drawn(d), run: true, ...(moves[c].length ? { moves: unsigned(moves[c]) } : {}) }])), ...(data.finance?.items ? { prizes: data.finance.items.map(x => only(x, ['id', 'name', 'label', 'prizes', 'each', 'rest', 'comp'])) } : {}) };
}
// A bird the committee or the staff cut waits for admin: until admin approves it (`seen`), the bird stays among those that are left, for every account but the one of the section that did it.
// What was done before this rule stands as it is.
const SINCE = '2027-01-01T18:00:00.000Z', CUTS = 'معاينة', NOTE = 'الملاحظات';
export const cutId = x => `look|${x.at}|${x.k}`;
export const wasSure = (x, seen) => x.at <= SINCE || !!seen?.[cutId(x)];
export const heldCuts = doc => (doc.acts || []).filter(x => x.col === CUTS && x.to === 'اعتماد' && !wasSure(x, doc.seen) && doc.edits?.[x.k]?.[NOTE]?.at === x.at);
export function sureEdits(doc) { const held = heldCuts(doc); if (!held.length) return doc.edits; const out = { ...doc.edits }; for (const { k } of held) { const { [NOTE]: _, ...rest } = out[k]; if (Object.keys(rest).length) out[k] = rest; else delete out[k]; } return out; }
// The work of the devices since then.
// A result that admin has not approved yet is not sent to them. A bird that runs again is one too: it joins the sheet of its other group once approved.
// `again` keeps those that wait, as it was before.
export const approved = (r, again = false) => { const { undo, back, ...x } = r; return { ...x, marks: Object.fromEntries(Object.entries(r.marks || {}).filter(([, m]) => !m.q || again && m.s === 'ع')) }; };
export const nameless = ({ acts, log, ...rest }) => unsigned(rest);
export const veilWork = async (...x) => nameless(await hidden(...x));
// The copy carries the work it was made from and how it was made, so one from before a change of what is hidden is made again.
export const copyOf = sha => `${sha}-5`;
async function hidden(all, cols, mask) {
  const doc = { ...all, results: each(all.results, r => approved(r)), ...(all.edits ? { edits: sureEdits(all) } : {}) };
  const added = Object.entries(doc.added || {}), out = await veil([[only(doc, WORK), null], ...added.map(([c, l]) => [l, cols(c)])], mask);
  return { ...out[0], added: Object.fromEntries(added.map(([c], i) => [c, out[i + 1]])), draws: each(doc.draws, drawn), set: each(doc.set, settings), shifts: (doc.shifts || []).filter(x => x.k && x.from && x.to && !HOW.test(x.why || '')), kin: {} };
}

// ---------- the phones, for the offices admin gave them to: what each stand-in stands for. Phones alone: a personal number keeps its stand-in.
const TEL = /الجوال/, TELS = new Set(['p', 'phone', 'phones', 'more']);
export async function phoneBook(comps, rest, mask) {
  const all = new Set(), add = v => { if (Array.isArray(v)) v.forEach(add); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, y]) => ['at', 'by', 'k'].includes(k) || add(y)); else { const s = String(v ?? ''), d = digits(s); if (d.length >= 7 && !/^[23]\d{10}$/.test(d) && !s.startsWith(HID)) all.add(s); } };
  const go = x => { if (Array.isArray(x)) { if (typeof x[0] === 'string' && x.length === 3 && TEL.test(x[0])) add(x.slice(1)); else x.forEach(go); } else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (TELS.has(k) || TEL.test(k) || ['from', 'to'].includes(k) && TEL.test(x.col || '')) add(v); else go(v); };
  for (const c of comps) { const at = c.cols.flatMap((t, i) => TEL.test(t) ? [i] : []); for (const r of new Set([...c.source || [], ...c.rows])) for (const v of [r.v, r.base]) if (v) for (const i of at) add(v[i]); } go(rest);
  const out = {}; for (const s of [...all].sort()) out[await standOf(s, mask)] ||= s; return out;
}
export const withPhones = (x, book) => typeof x === 'string' ? x.startsWith(HID) ? book[x] ?? x : x : Array.isArray(x) ? x.map(y => withPhones(y, book)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, withPhones(v, book)])) : x;

// ---------- what one section of the festival gets, for the accounts that work in it or look at it alone (crew.js)
// The published data of a section: its competitions, their draws and nothing of the others. Of a team only its name. `seen` is what the viewing accounts get, so the phones are hidden already.
export function sectionData(seen, kind) {
  const comps = seen.comps.filter(c => c.kind === kind), has = new Set(comps.map(c => c.name)), of = x => has.has(String(x.comp || x.slot || '').split('|')[0]), teams = new Set(comps.flatMap(c => c.rows.map(r => r.t))), { prizes, boxes, viewers, staff, ...rest } = seen;
  return { ...rest, comps, order: seen.comps.flatMap((c, i) => c.kind === kind ? [i] : []), draws: Object.fromEntries(Object.entries(seen.draws || {}).filter(([id]) => has.has(id.split('|')[0]))), ...(seen.transfers ? { transfers: seen.transfers.filter(of) } : {}), ...(seen.struck ? { struck: seen.struck.filter(of) } : {}), ...(seen.teams ? { teams: seen.teams.filter(x => teams.has(x.t)).map(x => only(x, ['t', 'last', 'was', 'sort'])) } : {}) };
}
// Whether a correction holds what a section does not get: a phone, a personal number, or text that hides one.
export const secret = (col, ...values) => SECRET.test(col || '') || NOTES.test(col || '') && values.some(v => brief(v) !== String(v ?? '')) || values.some(v => { const s = String(v ?? ''); return s.includes(HID) || walk(s, null, x => x, new Set(), kindOf(col || '')) !== s; });
// Of the work of the devices, what each section needs beside its own: who was added, removed and moved, and corrections whose text hides a number.
export async function openParts(doc, comps, row, mask) {
  const x = await hidden(doc, n => comps.find(c => c.name === n)?.cols || [], mask), out = {};
  for (const kind of new Set(comps.map(c => c.kind))) {
    const has = new Set(comps.filter(c => c.kind === kind).map(c => c.name)), mine = o => Object.fromEntries(Object.entries(o || {}).filter(([id]) => has.has(id.split('|')[0]))), edits = {};
    for (const [k, e] of Object.entries(doc.edits || {})) if (row(k) === kind) for (const [col, y] of Object.entries(e)) if (!SECRET.test(col) && secret(col, y.from, y.to)) (edits[k] ||= {})[col] = x.edits[k][col];
    out[`open:${kind}`] = { added: mine(x.added), gone: mine(x.gone), moves: (x.moves || []).filter(m => has.has(m.comp)), teams: Object.fromEntries(Object.entries(x.teams || {}).map(([k, t]) => [k, only(t, ['t', 'gone', 'last', 'was', 'sort', 'at'])])), wiped: x.wiped || {}, whys: Object.fromEntries(Object.entries(x.whys || {}).filter(([id]) => has.has((id.split('|')[1] || '')))), edits };
  }
  return out;
}
// A section writes on a text whose phone it does not see. The phone goes back in its place on the devices that hold it.
export function unveil(text, ...had) { if (typeof text !== 'string' || !text.includes(HID)) return text; const l = had.map(v => String(v ?? '').match(INSIDE)).find(Boolean) || []; let i = 0; return text.replace(new RegExp(`${HID}[\u2060-\u2063]*`, 'g'), m => l[i++] ?? m); }

// ---------- the copy on marmi.live: a working device leaves it there, and the viewers read it. It is sealed, and reading it gives no way to write.
export const PLACE = 'https://marmi.live/api/view';
export async function lastCopy(have = '') { const r = await fetch(`${PLACE}?have=${encodeURIComponent(have)}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`view ${r.status}`); return r.json(); }
export async function leaveCopy(post, body) { const r = await fetch(PLACE, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${post}` }, body: JSON.stringify(body) }); if (r.status === 409) return false; if (!r.ok) throw new Error(`view ${r.status}`); return true; }
