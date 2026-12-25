// A bird that changes hands: finding the bird by its chip, finding the buyer among everyone registered, and what the registration row becomes.
import { fold } from './ui.js?v=20261225zc';
import { chips } from './records.js?v=20261225zc';

const norm = s => fold(s).replace(/\s+/g, ' ').trim();
const cell = (c, r, test) => { const i = c.cols.findIndex(t => test.test(t)); return i < 0 ? '' : r.v[i] || ''; };
const local = p => String(p || '').replace(/[\s-]/g, '').replace(/^\+?974(?=\d{8}$)/, '');

// Birds whose chip or ring matches, each once with every competition it is in. The last digits of a chip are enough.
export function findBirds(comps, q) {
  const w = norm(q).replace(/\s/g, ''), hits = new Map(); if (w.length < 4) return [];
  for (const c of comps) for (const r of c.rows) {
    const all = chips(r), rings = [r.r, r.hr, cell(c, r, /حجل القناص/), cell(c, r, /حجل المزرعة/)].map(x => norm(x || '').replace(/\s/g, '')).filter(Boolean);
    const rank = all.includes(w) || rings.includes(w) ? 0 : all.some(x => x.endsWith(w)) ? 1 : w.length > 5 && all.some(x => x.includes(w)) || rings.some(x => x.includes(w)) ? 2 : -1;
    if (rank < 0) continue;
    if (hits.has(r.k)) hits.get(r.k).comps.push(c); else hits.set(r.k, { k: r.k, r, comps: [c], rank });
  }
  const list = [...hits.values()], best = Math.min(...list.map(x => x.rank));
  return list.filter(x => best > 0 || x.rank === 0);
}

// Everyone who can buy: people and teams already registered, and those named in earlier transfers, with all that is known of each.
export function directory(comps, moves) {
  const all = new Map(), count = (m, v) => v && m.set(v, (m.get(v) || 0) + 1), top = m => [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const entry = (name, team) => { const key = (team ? 'T|' : 'N|') + norm(team || name); if (!all.has(key)) all.set(key, { key, team: !!team, name: new Map(), owner: new Map(), id: new Map(), p: new Map(), nat: new Map(), born: new Map(), no: new Map(), birds: new Map() }); return all.get(key); };
  for (const c of comps) for (const r of c.full || c.rows) {
    if (!r.n) continue; const e = entry(r.n, r.t);
    count(e.name, r.n); if (r.t && r.o !== r.t) count(e.owner, r.o);
    count(e.id, cell(c, r, /الشخصي|الهوية/)); count(e.p, local(r.p)); count(e.nat, cell(c, r, /الجنسية/)); count(e.born, cell(c, r, /تاريخ الميلاد/)); count(e.no, cell(c, r, /رقم المالك/));
    if (c.rows.includes(r)) e.birds.set(r.k, [c, r]);
  }
  for (const m of moves) for (const x of [m.from, m.to]) if (x?.n) { const e = entry(x.n, x.t || (x.n.startsWith('فريق ') ? x.n : '')); count(e.name, x.t || x.n); count(e.owner, x.t && x.o !== x.t && x.o); count(e.id, x.id); count(e.p, local(x.p)); count(e.nat, x.nat); }
  return [...all.values()].map(e => { const x = { ...e, name: top(e.name)[0], birds: [...e.birds.values()] }; for (const f of ['owner', 'id', 'p', 'nat', 'born', 'no']) x[f] = top(e[f]); x.text = norm([x.name, ...x.owner, ...x.id, ...x.p].join(' ')); return x; });
}
export function findPeople(list, q) {
  const text = norm(q), words = text.split(' ').filter(Boolean); if (text.length < 2) return [];
  const rank = x => x.id.includes(text) || x.p.includes(local(text)) || norm(x.name) === text ? 0 : norm(x.name).startsWith(text) ? 1 : 2;
  return list.filter(x => words.every(w => x.text.includes(w))).sort((a, b) => rank(a) - rank(b) || b.birds.length - a.birds.length);
}
export const samePerson = (list, x) => list.filter(y => x.id && y.id.includes(x.id) && norm(y.name) !== norm(x.name) || norm(y.name) === norm(x.name));

// The registration columns after the sale. Whatever belonged to the seller and is not known of the buyer becomes empty.
export function boughtBy(c, x) {
  const team = x.team ? x.name : '', person = x.team ? x.owner || '' : x.name;
  const to = c.kind === 'hadad' ? { 'الاسم': team || person, 'اسم الفريق': team, 'مالك الفريق': team ? person : '', 'الرقم الشخصي': x.id, 'الجنسية': x.nat, 'تاريخ الميلاد': x.born, 'الجوال': x.p }
    : c.kind === 'saluki' ? { 'اسم المالك': person || team, 'الفريق': team, 'الرقم الشخصي': x.id, 'الجنسية': x.nat, 'رقم الجوال': x.p }
      : { 'اسم المالك': person || team, 'اسم الفريق': team, 'رقم الهوية': x.id, 'رقم المالك': x.no, 'الجوال': /^\d{8}$/.test(x.p) ? '974' + x.p : x.p }; // that registration writes phones with the country code
  return Object.entries(to).filter(([col]) => c.cols.includes(col)).map(([col, v]) => [col, c.cols.indexOf(col), v || '']);
}
