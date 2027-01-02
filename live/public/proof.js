// The code on the card of a winner. It holds no name: only the year and a mark made of the competition and the place, so what it opens is always what the site itself says.
import { fold } from './seasons.js';
export const mark = s => { let n = 2166136261; for (const b of new TextEncoder().encode(s)) n = Math.imul(n ^ b, 16777619) >>> 0; return n.toString(36).padStart(7, '0'); };
export const HADAD = 'هدد التحدي', codeOf = ({ year, comp, car, w }) => String(year).slice(2) + mark(`${year}|${fold(comp)}|${car ? 'car' : w}`), linkOf = x => `https://marmi.live/v/${codeOf(x)}`;
// Everyone the site records under a code: one winner, or more when a place is shared.
export function proven(seasons, code) {
  const s = seasons.find(x => String(x.year).slice(2) === code.slice(0, 2)); if (!s) return null; const year = s.year;
  if ((s.cars || []).length && codeOf({ year, comp: HADAD, car: true }) === code) return { year, comp: HADAD, car: true, w: 1, names: s.cars };
  for (const t of s.titles) for (const r of t.rows) for (const car of [false, true]) if (codeOf({ year, comp: t.comp, car, w: r.w }) === code) { const rows = t.rows.filter(x => car ? x.w < 3 : x.w === r.w); return { year, comp: t.comp, car, w: r.w, names: rows.map(x => x.name), mark: rows.length === 1 && r.v, unit: t.unit, ring: rows.length === 1 && r.ring }; }
  return null;
}
