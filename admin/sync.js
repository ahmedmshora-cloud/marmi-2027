// Keeps the admin devices equal: joins what each device changed, and stores the encrypted result in a private GitHub repository.
export const SPACE = { owner: 'ahmedmshora-cloud', repo: 'marmi-sync', file: 'admin.json' };

import { moveTurn, numberOf, saidOf, regrouped, birdOf } from './outcome.js?v=20270102w';

// ---------- the draw belongs to admin
// A page left open on an older version can still send a bird moved by a staff account. A move made after the lock is undone wherever work is joined, the latest first; older ones stay, and so do trades where results are entered.
export const LOCKED = '2026-12-29T16:45:00.000Z';
export function onlyAdmin(doc, since = LOCKED) {
  const bad = (doc.shifts || []).filter(x => x.by && x.by !== 'admin' && x.at > since && /^نقل إلى مجموعة أخرى$|^تراجع عن النقل$/.test(x.why)).sort((a, b) => a.at < b.at ? 1 : -1); if (!bad.length) return doc;
  const out = { ...doc, draws: { ...doc.draws }, shifts: doc.shifts.filter(x => !bad.includes(x)) };
  for (const x of bad) {
    const d = out.draws[x.slot], g = d ? d.groups.findIndex(l => l.includes(x.k)) : -1; if (g < 0 || g + 1 !== x.to[0] || numberOf(d.seats, g + 1, d.groups[g].indexOf(x.k)) !== x.to[1]) continue;
    const { seats, ...rest } = d, back = moveTurn(d.groups, seats, x.k, x.from[0], x.from[1]); out.draws[x.slot] = { ...rest, groups: back.groups, ...(back.seats ? { seats: back.seats } : {}) };
  }
  return out;
}

// ---------- what admin approved is closed
// A change written without internet can arrive after the approval. The approved result stays as it is, and admin finds what came late in `acts`.
export const LATE = 'بعد الاعتماد', AGAIN = 'إعادة';
const note = (late, x) => { if (!late.some(z => z.slot === x.slot && z.k === x.k && z.at === x.at)) late.push({ ...x, col: LATE }); };
// The trades one side made with a bird whose result the other side approved meanwhile go back, and every trade after that touched the same birds.
// A trade that both sides know was joined before the approval, so it is not late: a device that lost its place and sends it again changes nothing.
export function inTime(base, one, other, late) {
  const old = new Set([...base.shifts || [], ...other.shifts || []].map(x => [x.at, x.slot, x.k].join('|'))), fresh = (one.shifts || []).filter(x => x.q && x.from && x.to && /التبديل$|^تبديل الشريحة$/.test(x.why) && !old.has([x.at, x.slot, x.k].join('|'))); if (!fresh.length) return one;
  const out = { ...one, draws: { ...one.draws }, results: { ...one.results } }, drop = new Set();
  for (const slot of new Set(fresh.map(x => x.slot))) {
    const was = base.results[slot], now = other.results[slot], list = fresh.filter(x => x.slot === slot), pairs = []; for (let i = 0; i + 1 < list.length; i += 2) pairs.push([list[i], list[i + 1]]);
    const shut = now?.done && !was?.done, hit = new Set(Object.keys(now?.marks || {}).filter(k => !now.marks[k].q && !same(now.marks[k], was?.marks?.[k]))), bad = new Set();
    for (let n = -1; n !== bad.size;) { n = bad.size; for (const p of pairs) if (!bad.has(p) && (shut || p.some(x => hit.has(x.k)))) { bad.add(p); for (const x of p) hit.add(x.k); } }
    if (!bad.size) continue; const r = out.results[slot] && { ...out.results[slot], marks: { ...out.results[slot].marks } }; let groups = out.draws[slot]?.groups;
    for (const [a, b] of pairs.filter(p => bad.has(p)).reverse()) {
      groups = groups?.map(g => g.map(z => z === a.k ? b.k : z === b.k ? a.k : z)); drop.add(a); drop.add(b);
      if (r) for (const { k } of [a, b]) { if (was?.marks?.[k]) r.marks[k] = was.marks[k]; else delete r.marks[k]; }
      note(late, { at: b.at, by: b.by, slot, k: b.k, from: '', to: 'تبديل شريحة ما انحفظ، لأن النتيجة كانت معتمدة' });
    }
    if (r) { if (was?.undo) r.undo = was.undo; else delete r.undo; out.results[slot] = r; }
    if (groups) out.draws[slot] = same(groups, base.draws[slot]?.groups) ? base.draws[slot] : { ...out.draws[slot], groups };
  }
  return drop.size ? { ...out, shifts: one.shifts.filter(x => !drop.has(x)) } : one;
}

// A repeat that ran in its group stays there, when another device had moved it to a later one without knowing.
function ranThere(doc, sides, late) {
  const ran = m => !!m && !!(m.s || m.t || m.w);
  for (const [slot, r] of Object.entries(doc.results)) for (const [k, m] of Object.entries(r.marks || {})) {
    if (!m.to || ran(r.marks[`${birdOf(k)}@${m.to}`])) continue; const was = sides.map(z => z.results[slot]?.marks?.[k]).find(x => x?.to && x.to !== m.to && x.s === m.s && ran(r.marks[`${birdOf(k)}@${x.to}`])); if (!was) continue;
    r.marks[k] = { ...m, to: was.to, at: was.at }; const act = [...sides.flatMap(z => z.acts || [])].filter(x => x.slot === slot && x.k === k && x.col === AGAIN && x.at >= (m.at || '')).sort((a, b) => a.at < b.at ? -1 : 1)[0]; if (act) note(late, { at: act.at, by: act.by, slot, k, from: '', to: `نقل الإعادة للمجموعة ${m.to} ما انحفظ، لأن نتيجتها مسجلة في المجموعة ${was.to}` });
  }
}

// ---------- joining two devices
const isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
export const same = (a, b) => {
  if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a).filter(x => a[x] !== undefined), n = Object.keys(b).filter(x => b[x] !== undefined); return k.length === n.length && k.every(x => same(a[x], b[x]));
};
export const stampOf = d => d?.edited || d?.at || '';
const idOf = x => typeof x !== 'object' || !x ? JSON.stringify(x) : Array.isArray(x) ? JSON.stringify(x) : [x.at, x.slot, x.k, x.col, x.why].join('|');
// Lists only grow or lose whole entries, so each entry is followed by itself.
function lists(base = [], mine = [], theirs = [], path, clash) {
  const id = path[0] === 'added' ? x => x.k : idOf, map = l => new Map(l.map(x => [id(x), x])), B = map(base), M = map(mine), T = map(theirs), out = [];
  for (const k of new Set([...M.keys(), ...T.keys()])) {
    const b = B.get(k), m = M.get(k), t = T.get(k);
    if (m === undefined) { if (b === undefined || !same(b, t)) out.push(t); } else if (t === undefined) { if (b === undefined || !same(b, m)) out.push(m); }
    else if (same(m, t) || same(b, t)) out.push(m); else if (same(b, m)) out.push(t); else { clash.push({ path: [...path, k], mine: m, theirs: t }); out.push(m); }
  }
  if (path[0] === 'log' || path[0] === 'moves') out.sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0); else if (path[0] === 'shifts' || path[0] === 'acts') out.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  return out;
}
// Values that only make sense whole: a draw, the marks of one bird, one corrected field.
const whole = p => p[0] === 'draws' && p.length === 2 || p[0] === 'results' && (p[2] === 'marks' && p.length === 4 || p[2] === 'undo' && p.length === 4 || p[2] === 'gate' && p.length === 4) || p[0] === 'edits' && p.length === 3 || ['gone', 'boxes', 'whys', 'swaps', 'seen'].includes(p[0]) && p.length === 2;
function three(base, mine, theirs, path, clash) {
  // What admin approved or wrote comes before a first chip of the committee (`f`). That one is never taken out, only marked off: missing on a side, it was not known there.
  if (path[0] === 'swaps' && path.length === 2) { const one = mine || theirs; if (!mine || !theirs) { if (one?.f) return one; } else if (!mine.f !== !theirs.f && !same(base, mine.f ? theirs : mine)) return mine.f ? theirs : mine; }
  const each = path[0] === 'swaps' && path.length === 1 && isMap(mine) && isMap(theirs);
  if (!each && (same(mine, theirs) || same(base, theirs))) return mine;
  if (!each && same(base, mine)) return theirs;
  if (!whole(path)) {
    if (Array.isArray(mine) && Array.isArray(theirs)) return lists(Array.isArray(base) ? base : [], mine, theirs, path, clash);
    if (isMap(mine) && isMap(theirs)) { const out = {}; for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) { const v = three(isMap(base) ? base[k] : undefined, mine[k], theirs[k], [...path, k], clash); if (v !== undefined) out[k] = v; } return out; }
  }
  // The group of a repeat may be given after the approval, so it is joined apart from the result itself: the newest group, and the result waits only if it did on both sides or was opened again.
  if (path[0] === 'results' && path[2] === 'marks' && path.length === 4 && regrouped(mine, theirs)) { const { q, ...m } = (theirs.at || '') > (mine.at || '') ? theirs : mine, held = base && !base.q ? mine.q || theirs.q : mine.q && theirs.q; return held ? { ...m, q: held } : m; }
  // A result that admin approved does not give way to a change, or a removal, that had not heard of it.
  if (path[0] === 'results' && path[2] === 'marks' && path.length === 4 && (!base || base.q)) { const won = [mine, theirs].find(m => m && !m.q), lost = won === mine ? theirs : mine; if (won && (!lost || lost.q)) { const q = lost?.q || base?.q; if (saidOf(won) !== saidOf(lost)) note(clash.late, { at: q.at, by: q.by, slot: path[1], k: path[3], from: saidOf(won), to: saidOf(lost) }); return won; } }
  // Changed on one device and removed on the other: the changed one stays.
  if (mine === undefined) return theirs; if (theirs === undefined) return mine;
  // An approved draw is never replaced by one that is still a trial.
  if (path[0] === 'draws') { const take = !mine.approved === !theirs.approved ? stampOf(theirs) > stampOf(mine) : !!theirs.approved, [win, lose] = take ? [theirs, mine] : [mine, theirs]; if (!same(win.groups, lose.groups)) clash.push({ path, draw: true, lose }); return win; }
  // The name of a box or the reason of a move is a small thing: the newest one stays, without asking.
  if (['boxes', 'whys', 'swaps', 'seen'].includes(path[0])) return stampOf(theirs) > stampOf(mine) ? theirs : mine;
  if (path[0] === 'wiped' || path[0] === 'results' && path[2] === 'at') return mine > theirs ? mine : theirs;
  if (path[0] === 'results' && path[2] === 'gate') return (theirs.at || '') > (mine.at || '') ? theirs : mine;
  if (path[0] === 'results' && path[2] === 'done') return false;
  if (path[0] === 'results' && path[2] !== 'marks') return mine;
  // A result that waits for admin gives way to one that admin approved or corrected.
  if (path[0] === 'results' && path[2] === 'marks' && !mine.q !== !theirs.q) return mine.q ? theirs : mine;
  clash.push({ path, mine, theirs }); return mine;
}
// Trials that were cleared on one device do not come back from another one that had not heard of it yet.
export function forget(doc, w, base) {
  const x = structuredClone(doc), had = x.wiped || {};
  if ((w.results || '') > (had.results || '')) { const old = v => (v || '') <= w.results; for (const [id, r] of Object.entries(x.results)) { if (old(r.at)) delete x.results[id]; else for (const [k, m] of Object.entries(r.marks || {})) if (same(m, base.results[id]?.marks?.[k])) delete r.marks[k]; } for (const [id, d] of Object.entries(x.draws)) if (id.includes('|') && old(stampOf(d))) delete x.draws[id]; x.finalists = {}; }
  if ((w.data || '') > (had.data || '')) {
    const late = v => (v.at || '') > w.data; x.log = x.log.filter(late); x.moves = x.moves.filter(late); x.shifts = x.shifts.filter(late); x.kin = {};
    for (const [k, e] of Object.entries(x.edits)) { for (const col of Object.keys(e)) if (!late(e[col])) delete e[col]; if (!Object.keys(e).length) delete x.edits[k]; }
    for (const [c, l] of Object.entries(x.added)) { x.added[c] = l.filter(late); if (!x.added[c].length) delete x.added[c]; } for (const [k, g] of Object.entries(x.gone)) if (!late(g)) delete x.gone[k]; for (const [k, z] of Object.entries(x.swaps)) if (!late(z)) delete x.swaps[k];
  }
  // A fresh start of the whole site: also draws that were never approved, and days moved off the schedule.
  if ((w.fresh || '') > (had.fresh || '')) { for (const [id, d] of Object.entries(x.draws)) if (!d.approved && stampOf(d) <= w.fresh) delete x.draws[id]; for (const z of Object.values(x.set)) { delete z.days; delete z.periods; } }
  return x;
}
const EMPTY = { draws: {}, finalists: {}, results: {}, set: {}, shifts: [], wiped: {}, edits: {}, log: [], kin: {}, added: {}, gone: {}, moves: [], acts: [], teams: {}, boxes: {}, whys: {}, swaps: {}, seen: {} };
export const full = x => ({ ...structuredClone(EMPTY), ...x });
export function join(base, mine, theirs) {
  // A device on an older version does not know a newer list, so what it leaves out is unchanged, not removed.
  const clash = [], late = clash.late = [], m = full(mine), b = full(base), t = full({ ...Object.fromEntries(Object.keys(EMPTY).filter(k => base?.[k] !== undefined && theirs?.[k] === undefined).map(k => [k, structuredClone(base[k])])), ...theirs }), w = {}; for (const k of ['results', 'data', 'fresh']) w[k] = [m.wiped[k], t.wiped[k]].filter(Boolean).sort().at(-1) || ''; const [B, M0, T0] = [b, m, t].map(x => forget(onlyAdmin(x), w, b)), M = inTime(B, M0, T0, late), T = inTime(B, T0, M0, late), out = {};
  for (const k of Object.keys(EMPTY)) out[k] = three(B[k], M[k], T[k], [k], clash) ?? structuredClone(EMPTY[k]);
  ranThere(out, [M, T, B], late);
  for (const x of late) if (!out.acts.some(z => idOf(z) === idOf(x))) out.acts.push(x); if (late.length) out.acts.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  return { doc: out, clash };
}

// ---------- the private repository
const pack = async (text, way) => new Response(new Blob([text]).stream().pipeThrough(way)).arrayBuffer();
export const zip = async value => pack(JSON.stringify(value), new CompressionStream('gzip'));
export const unzip = async bytes => JSON.parse(new TextDecoder().decode(await pack(bytes, new DecompressionStream('gzip'))));
export class Refused extends Error {}
export function space(token) {
  const at = `https://api.github.com/repos/${SPACE.owner}/${SPACE.repo}/contents/${SPACE.file}`, call = (url, o = {}) => fetch(url, { cache: 'no-store', ...o, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` } });
  const check = r => { if (r.status === 401) throw new Refused('المفتاح غير صحيح أو انتهت مدته'); if (r.status === 403 && r.headers.get('x-ratelimit-remaining') !== '0') throw new Refused('المفتاح ما عنده صلاحية الكتابة'); if (!r.ok) throw new Error(`GitHub ${r.status}`); };
  return {
    async read() {
      const r = await call(at); if (r.status === 404) { const home = await call(`https://api.github.com/repos/${SPACE.owner}/${SPACE.repo}`); if (home.status === 404) throw new Refused('المفتاح ما يوصل لمساحة المزامنة. تأكد إنك اخترت marmi-sync'); check(home); return { sha: null, box: null }; }
      check(r); const x = await r.json(); return { sha: x.sha, box: JSON.parse(atob(x.content.replace(/\s/g, ''))) };
    },
    // False when another device wrote first: read again and join.
    async write(box, sha) {
      const r = await call(at, { method: 'PUT', body: JSON.stringify({ message: 'sync', content: btoa(JSON.stringify(box)), ...(sha ? { sha } : {}) }) });
      if (r.status === 409 || r.status === 422) return false; check(r); return (await r.json()).content.sha;
    },
  };
}
