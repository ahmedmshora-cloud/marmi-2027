// The festival's teams: the owner, the phones and last year's standing come from the published list, and the entries are counted from the registrations.
const SHORT = { hadad: 'هدد', dawo: 'الدعو', tala: 'الطلع', saluki: 'السلوقي' }, ORDER = ['hadad', 'dawo', 'tala', 'saluki'];
export const LAST = { same: 'مؤكد، نفس المالك', other: 'مالك مختلف', '': 'فريق جديد' };
export function teamList(comps, info = []) {
  const live = new Map();
  for (const c of comps) for (const r of c.rows) if (r.t) { const x = live.get(r.t) || { n: {}, o: '', p: '' }; x.n[c.kind] = (x.n[c.kind] || 0) + 1; x.o ||= r.o && r.o !== r.t && !r.o.startsWith('فريق') ? r.o : ''; x.p ||= r.p || ''; live.set(r.t, x); }
  const known = new Map(info.map(x => [x.t, x])), one = (t, x = {}) => { const l = live.get(t), n = ORDER.filter(k => l.n[k]).map(k => [SHORT[k], l.n[k]]); return { t, o: x.o || l.o, p: x.p || l.p, more: x.more || [], last: x.last || '', was: x.was || '', n, all: n.reduce((s, [, v]) => s + v, 0) }; };
  const out = [...info.filter(x => live.has(x.t)).map(x => one(x.t, x)), ...[...live.keys()].filter(t => !known.has(t)).map(t => one(t))];
  return [...out.filter(x => x.last), ...out.filter(x => !x.last)].map((x, i) => ({ ...x, i: i + 1 }));
}
// The printed list: the teams of last year on one part, the new ones, with room for a signature, on the other.
export function teamGroups(list, phones) {
  const tile = () => '#F7EBD6', local = p => p.replace(/^\+?974(?=\d{8}$)/, ''), cols = last => [{ head: 'م', w: 6, pad: 1, size: 12, color: '#7A1130', tile, get: r => r.i }, { head: 'اسم الفريق', w: 18, size: 12.5, color: '#7A1130', whole: true, get: r => r.t }, { head: 'مالك الفريق', w: 32, size: 11.5, whole: true, get: r => r.o || 'غير مسجل' },
    ...(phones ? [{ head: 'الجوال', w: 16, size: 11, ltr: true, whole: true, get: r => local(r.p) }] : []), { head: 'المشاركات', w: 13, size: 10.5, get: r => r.n.map(x => x.join(' ')).join('\n') }, last];
  return [['شاركت في 2026', list.filter(x => x.last), { head: 'في مرمي 2026', w: 23, size: 9.5, pad: 2, get: r => LAST[r.last] + (r.was ? `\n${r.was}` : '') }], ['فرق جديدة', list.filter(x => !x.last), { head: 'التوقيع للاعتماد', w: 23, get: () => '' }]]
    .filter(([, rows]) => rows.length).map(([label, rows, last]) => ({ title: 'كشف فرق مرمي 2027', tab: label, badge: { label: label.replace(' ', '\n'), n: '' }, cols: cols(last), rows, foot: `عدد الفرق: ${rows.length}` }));
}
