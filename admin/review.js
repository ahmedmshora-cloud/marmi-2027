// What is missing or does not agree in the registrations. It only points things out: nothing is changed here.
import { fold } from './ui.js?v=20270102k';
import { chips, lacks, LACK, ringTwins } from './records.js?v=20270102k';

const norm = s => fold(s).replace(/\s+/g, ' ').trim(), local = p => String(p || '').replace(/[\s+-]/g, '').replace(/^(00)?974(?=\d{8}$)/, '');
export function findings(comps, { checks, nice = c => c.name }) {
  const at = (c, test) => c.cols.findIndex(t => test.test(t)), ID = /الشخصي|الهوية/, NAT = /الجنسية/;
  // A bird registered in two competitions is one record, so it is looked at once.
  const seen = new Map(); for (const c of comps) for (const r of c.rows) if (seen.has(r.k)) seen.get(r.k).comps.push(c); else seen.set(r.k, { r, c, comps: [c] });
  const all = [...seen.values()].map(x => { const v = t => { const i = at(x.c, t); return i < 0 ? null : String(x.r.v[i] ?? '').trim(); }; return { ...x, id: v(ID), nat: v(NAT), p: local(x.r.p) }; });
  const item = (x, text = '') => ({ k: x.r.k, c: x.c, name: x.r.n, no: x.r.no, where: x.comps.map(nice).join('، '), text }), out = [], add = (bad, title, items, note) => { if (items.length) out.push({ bad, title, items, note }); };
  const group = (key, value) => { const m = new Map(); for (const x of all) { const k = key(x), v = value(x); if (!k || !v) continue; const e = m.get(k) || { rows: [], values: new Map() }; e.rows.push(x); e.values.set(norm(v), v); m.set(k, e); } return [...m.values()].filter(e => e.values.size > 1); };
  const alone = x => !x.r.t, list = (e, value) => e.rows.map(x => item(x, value(x)));
  const found = new Map(); for (const c of comps) for (const [t, chip, who, more] of checks(c)) if (t !== 'حجل مكرر' && !Object.values(LACK).includes(t)) { const id = t + chip + (chip ? '' : who); if (!found.has(id)) found.set(id, [c, t, chip, who, more]); }
  const byType = new Map(); for (const [c, t, chip, who, more] of found.values()) { const hits = all.filter(x => x.comps.some(y => y.kind === c.kind) && (chips(x.r).includes(chip) || x.r.c === chip || chip && (x.r.r === chip || x.r.hr === chip))); byType.set(t, [...byType.get(t) || [], ...hits.map(x => item(x, [chip, more].filter(Boolean).join(' · ')))]); }
  for (const [t, items] of byType) add(!t.startsWith('تنبيه'), t, items);
  add(true, 'حجل مكرر', ringTwins(comps).flatMap(l => l.map(x => ({ k: x.r.k, c: x.c, name: x.r.n, no: x.r.no, where: seen.get(x.r.k).comps.map(nice).join('، '), text: `${x.type} ${x.ring} · ${new Set(l.map(y => y.r.o)).size > 1 ? 'مالك مختلف' : 'نفس المالك'}` }))), 'حجل واحد على أكثر من طير. الطير المسجل في مسابقتين لا يُحسب هنا.');
  add(true, 'رقم شخصي واحد بأكثر من اسم', group(x => alone(x) && x.id, x => x.r.n).flatMap(e => list(e, x => x.id)), 'ممكن يكون نفس الشخص مكتوب بأكثر من شكل.');
  add(true, 'مشارك له أكثر من رقم شخصي', group(x => alone(x) && norm(x.r.n), x => x.id).flatMap(e => list(e, x => x.id)), 'ممكن يكونون شخصين بنفس الاسم.');
  add(true, 'مشارك له أكثر من جوال', group(x => alone(x) && norm(x.r.n), x => x.p).flatMap(e => list(e, x => x.p)));
  add(true, 'فريق له أكثر من مالك', group(x => x.r.t && norm(x.r.t), x => x.r.o !== x.r.t && !/^فريق/.test(x.r.o || '') && x.r.o).flatMap(e => list(e, x => x.r.o)), 'اسم المالك هنا للمراجعة فقط، وما يظهر في الكشوف.');
  const lack = (x, t) => x.comps.some(c => lacks(c, x.r.v).includes(t)), miss = (title, test) => add(false, title, all.filter(test).map(x => item(x)));
  add(true, LACK.only, all.filter(x => lack(x, LACK.only)).map(x => item(x, x.r.c)), 'الدعو يتطلب حجل الجمعية أو حجل المزرعة.');
  miss(LACK.society, x => lack(x, LACK.society)); miss(LACK.chip, x => lack(x, LACK.chip)); miss('بدون رقم شخصي', x => x.id === ''); miss('بدون جوال', x => !x.p); miss('بدون جنسية', x => x.nat === ''); miss(LACK.ring, x => lack(x, LACK.ring));
  return out;
}
