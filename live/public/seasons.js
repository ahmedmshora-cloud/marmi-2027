// Past and present years: the champions of each competition and the numbers of the registration. Used by the server, the pages and the tests.
import { Wrong } from './core.js';
export const GROUPS = ['الطلع', 'الدعو المحلي', 'الدعو الدولي والنخبة', 'الصقار الواعد', 'سباق السلوقي', 'المزاين'];
export const groupOf = comp => /مزاين/.test(comp) ? 'المزاين' : /سلوقي/.test(comp) ? 'سباق السلوقي' : /صقار/.test(comp) ? 'الصقار الواعد' : /طلع/.test(comp) ? 'الطلع' : /دولي|نخبة/.test(comp) ? 'الدعو الدولي والنخبة' : 'الدعو المحلي';
export const UNITS = { s: 'ثانية', p: 'درجة' };
export const fold = s => String(s).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/عبد\s+ال/g, 'عبدال').replace(/\s+/g, ' ').trim();
const text = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
export const emptySeason = year => ({ year: String(year), titles: [], reg: {} });
export function checkYear(year) { if (!/^20\d\d$/.test(String(year))) throw new Wrong('السنة غير صحيحة'); return String(year); }
export function cleanTitle({ comp, unit = '', rows = [] }) {
  comp = text(comp, 80); if (!comp) throw new Wrong('اكتب اسم المسابقة');
  const list = rows.map(r => ({ w: +r.w, name: text(r.name, 90), v: text(r.v, 12).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[،,٫]/g, '.'), ring: text(r.ring, 40) })).filter(r => r.name).sort((a, b) => a.w - b.w);
  if (!list.length) throw new Wrong('اكتب اسم الفائز الأول على الأقل');
  if (new Set(list.map(r => r.w)).size < list.length || list.some(r => ![1, 2, 3].includes(r.w))) throw new Wrong('المراكز غير صحيحة');
  if (list.some(r => r.v && !/^\d+(\.\d+)?$/.test(r.v))) throw new Wrong(unit === 'p' ? 'الدرجة غير صحيحة' : 'التوقيت غير صحيح، مثال: 16.946');
  const timed = list.filter(r => r.v); if (timed.some((r, i) => i && (unit === 'p' ? +r.v > +timed[i - 1].v : +r.v < +timed[i - 1].v))) throw new Wrong('ترتيب المراكز لا يطابق التوقيت أو الدرجة');
  return { comp, group: groupOf(comp), unit: timed.length ? unit === 'p' ? 'p' : 's' : '', rows: list };
}
// `was` is the old name when a competition is renamed.
export function putTitle(season, input, was) { const t = cleanTitle(input), at = season.titles.findIndex(x => x.comp === (was || t.comp)); if (was !== t.comp && season.titles.some((x, i) => x.comp === t.comp && i !== at)) throw new Wrong('هذه المسابقة مسجلة في نفس السنة'); if (at < 0) season.titles.push(t); else season.titles[at] = t; if (input.count !== undefined && input.count !== '') { const n = +input.count; if (!Number.isInteger(n) || n < 1) throw new Wrong('عدد المشاركين غير صحيح'); season.reg[t.comp] = n; } return season; }
export const dropTitle = (season, comp) => { season.titles = season.titles.filter(t => t.comp !== comp); return season; };
// Who stood on the podium most often, golds first between equals.
export function crowned(season) {
  const m = new Map(); for (const t of season.titles) for (const r of t.rows) { const k = fold(r.name), x = m.get(k) || { name: r.name, all: 0, gold: 0 }; x.all++; if (r.w === 1) x.gold++; m.set(k, x); }
  return [...m.values()].sort((a, b) => b.all - a.all || b.gold - a.gold);
}
// Everything a person or a team won, in all years.
// `spelled`: how a name is written in English, for whoever reads the pages in it.
export function search(seasons, q, spelled = () => '') {
  const words = fold(q).toLowerCase().split(' ').filter(Boolean); if (words.join('').length < 2) return [];
  const m = new Map(), seen = new Map(), read = n => { if (!seen.has(n)) seen.set(n, `${fold(n).toLowerCase()} ${spelled(n)}`); return seen.get(n); }, hit = n => words.every(w => read(n).includes(w)), add = (name, x) => { const k = fold(name); if (!m.has(k)) m.set(k, { name, wins: [] }); m.get(k).wins.push(x); };
  for (const s of seasons) { for (const t of s.titles) for (const r of t.rows) if (hit(r.name)) add(r.name, { year: s.year, comp: t.comp, w: r.w, v: r.v, unit: t.unit }); for (const n of s.cars || []) if (hit(n)) add(n, { year: s.year, comp: 'هدد التحدي', car: true }); for (const n of s.won || []) if (hit(n)) add(n, { year: s.year, comp: 'هدد التحدي', won: true }); for (const x of s.qualifiers || []) if (hit(x.name)) add(x.name, { year: s.year, comp: 'هدد التحدي', n: x.n }); }
  return [...m.values()].sort((a, b) => b.wins.length - a.wins.length);
}
