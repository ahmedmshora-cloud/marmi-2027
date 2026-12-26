// The festival's teams: the owner, the phones and last year's standing come from the published list, and the entries are counted from the registrations.
import { fold, latin } from './ui.js?v=20261227m';

const SHORT = { hadad: 'هدد', dawo: 'الدعو', tala: 'الطلع', saluki: 'السلوقي' }, ORDER = ['hadad', 'dawo', 'tala', 'saluki'];
export const LAST = { same: 'مؤكد، نفس المالك', other: 'مالك مختلف', '': 'فريق جديد' };
const top = m => [...m].sort((a, b) => b[1] - a[1])[0]?.[0] || '', real = r => r.o && r.o !== r.t && !r.o.startsWith('فريق') ? r.o : '';
// `mine` holds the teams added or corrected on the site, under `t|<published name>` or an id of their own.
export function teamList(comps, info = [], mine = {}) {
  const live = new Map();
  for (const c of comps) for (const r of c.rows) if (r.t) { const x = live.get(r.t) || { n: {}, o: '', p: '', id: new Map() }, id = r.v[c.cols.findIndex(t => /الشخصي|الهوية/.test(t))]; if (id) x.id.set(id, (x.id.get(id) || 0) + 1); x.n[c.kind] = (x.n[c.kind] || 0) + 1; x.o ||= real(r); x.p ||= r.p || ''; live.set(r.t, x); }
  const known = new Map(info.map(x => [x.t, x])), own = new Map();
  for (const [key, m] of Object.entries(mine)) { if (m.gone || !m.t) continue; const old = key.startsWith('t|') ? key.slice(2) : '', src = known.get(m.t) || known.get(old); own.set(m.t, { key, ...src, ...m, old: src?.t || '' }); }
  const one = (t, x = {}) => { const l = live.get(t) || { n: {}, o: '', p: '', id: new Map() }, n = ORDER.filter(k => l.n[k]).map(k => [SHORT[k], l.n[k]]); return { t, key: x.key || `t|${t}`, added: !!x.key && !x.key.startsWith('t|'), o: x.o || l.o, p: x.p || l.p, id: x.id || top(l.id), sort: x.sort || (n.length === 1 && l.n.saluki ? 'السلقان' : l.n.saluki ? 'الطيور والسلقان' : 'الطيور'), more: x.more || [], last: x.last || '', was: x.was || '', n, all: n.reduce((s, [, v]) => s + v, 0) }; };
  const moved = new Map([...own.values()].filter(x => x.old).map(x => [x.old, x])), out = [...info.filter(x => live.has(x.t) || moved.has(x.t)).map(x => moved.has(x.t) ? one(moved.get(x.t).t, moved.get(x.t)) : one(x.t, x)), ...[...own.values()].filter(x => !x.old).map(x => one(x.t, x)), ...[...live.keys()].filter(t => !known.has(t) && !own.has(t)).map(t => one(t))];
  return [...out.filter(x => x.last), ...out.filter(x => !x.last)].map((x, i) => ({ ...x, i: i + 1 }));
}
// ---------- is this team here already?
// Two spellings of one name: with or without «فريق» and «ال», with ى for ي, ه for ة, any hamza, and any spacing.
const bare = s => fold(s).replace(/[\u064b-\u065f\u0640]/g, '').replace(/[ؤئء]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(w => w !== 'فريق').map(w => w.replace(/^ال(?=..)/, '')).join('');
const near = (a, b) => { if (a.replace(/[هاي]$/, '') === b.replace(/[هاي]$/, '')) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, miss = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++miss > 1) return false; if (a.length >= b.length) i++; if (b.length >= a.length) j++; } return miss + (a.length - i) + (b.length - j) <= 1; };
const phoneOf = s => latin(s).replace(/\D/g, '').replace(/^(00)?974(?=\d{8}$)/, ''), idOf = s => latin(s).replace(/\D/g, '');
// `same`: the team that already carries this name. `close`: names one letter away. `by`: other teams of the same manager, with what gave them away.
export function teamLike(list, x, key = '') {
  const others = list.filter(y => y.key !== key), name = bare(x.t || ''), who = bare(x.o || ''), id = idOf(x.id || ''), p = phoneOf(x.p || '');
  const same = name ? others.find(y => bare(y.t) === name) || null : null, close = name.length > 1 ? others.filter(y => y !== same && near(bare(y.t), name)) : [];
  const by = others.filter(y => y !== same).map(y => [y, who && bare(y.o) === who ? 'نفس المسؤول' : id.length > 5 && idOf(y.id) === id ? 'نفس الرقم الشخصي' : p.length > 6 && [y.p, ...y.more].some(z => phoneOf(z) === p) ? 'نفس الجوال' : '']).filter(([, why]) => why);
  return { same, close, by };
}
// What a corrected team changes in its entries: [column, new value]. The name and the manager change everywhere; a phone or an ID only where the old one, or nothing, was written.
export function teamEdits(c, r, was, now) {
  const at = t => r.v[c.cols.indexOf(t)] ?? '', out = [], set = (cols, to, when = () => true) => { for (const t of cols) if (c.cols.includes(t) && at(t) !== to && when(at(t))) out.push([t, to]); };
  if (now.t !== was.t) { set(['اسم الفريق', 'الفريق'], now.t); set(['الاسم'], now.t, v => v === was.t); }
  if (now.o && now.o !== was.o) { set([c.kind === 'hadad' ? 'مالك الفريق' : 'اسم المالك'], now.o); if (c.kind === 'hadad') set(['الاسم'], now.o, v => v && v === was.o); }
  if (now.id && now.id !== was.id) set(['الرقم الشخصي', 'رقم الهوية'], now.id, v => !v || idOf(v) === idOf(was.id));
  if (now.p && now.p !== was.p) set(['الجوال', 'رقم الجوال'], ['tala', 'dawo'].includes(c.kind) && /^\d{8}$/.test(now.p) ? '974' + now.p : now.p, v => !v || phoneOf(v) === phoneOf(was.p));
  return out;
}
// The printed list: the teams of last year on one part, the new ones, with room for a signature, on the other.
export function teamGroups(list, phones) {
  const tile = () => '#F7EBD6', local = p => p.replace(/^\+?974(?=\d{8}$)/, ''), cols = last => [{ head: 'م', w: 6, pad: 1, size: 12, color: '#7A1130', tile, get: r => r.i }, { head: 'اسم الفريق', w: 18, size: 12.5, color: '#7A1130', whole: true, get: r => r.t }, { head: 'مالك الفريق', w: 32, size: 11.5, whole: true, get: r => r.o || 'غير مسجل' },
    ...(phones ? [{ head: 'الجوال', w: 16, size: 11, ltr: true, whole: true, get: r => local(r.p) }] : []), { head: 'المشاركات', w: 13, size: 10.5, get: r => r.n.map(x => x.join(' ')).join('\n') || '--' }, last];
  return [['شاركت في 2026', list.filter(x => x.last), { head: 'في مرمي 2026', w: 23, size: 9.5, pad: 2, get: r => LAST[r.last] + (r.was ? `\n${r.was}` : '') }], ['فرق جديدة', list.filter(x => !x.last), { head: 'التوقيع للاعتماد', w: 23, get: () => '' }]]
    .filter(([, rows]) => rows.length).map(([label, rows, last]) => ({ title: 'كشف فرق مرمي 2027', tab: label, badge: { label: label.replace(' ', '\n'), n: '' }, cols: cols(last), rows, foot: `عدد الفرق: ${rows.length}` }));
}
