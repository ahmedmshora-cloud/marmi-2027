// One participant or team on one address: every bird, when it runs, and what was announced of it. Made only of what the public already sees: the draw and the published results. Used by the server, the pages and the tests.
import { again, order, startOf } from './core.js';
import { mark } from './proof.js';
import { fold } from './seasons.js';
// The address holds no name, only a mark made of it.
export const codeFor = name => mark(fold(name)), CODE = /^[0-9a-z]{7}$/;
const LATER = { semi: 1, final: 1 }, base = comp => comp.replace(/^(?:نصف )?نهائي /, '');
// `races`: the public draw. `told`: the same races as the public sees their results, by id.
export function personOf(races, told, code) {
  const mine = []; let name = ''; for (const r of races) for (const x of r.rows) if (codeFor(x.name) === code) { name = x.name; mine.push({ r, x }); } if (!mine.length) return null;
  const first = new Set(races.filter(r => !LATER[r.stage]).map(r => base(r.comp))), turns = new Map();
  for (const { r, x } of mine) {
    if (!turns.has(r.id)) { const { rows, ...of } = r, t = told.get(r.id); turns.set(r.id, { ...of, kind: t?.kind, done: !!t?.done, birds: [] }); }
    const t = told.get(r.id), y = t?.rows.find(y => String(y.n) === String(x.n));
    // A bird that was given a second run is said to run again, once the result of its group is out.
    const more = !again(x.n) && t?.done && x.chip && mine.some(e => e.r !== r && again(e.x.n) && e.x.chip === x.chip && e.r.comp === r.comp);
    turns.get(r.id).birds.push({ n: x.n, ...(x.ring && { ring: x.ring }), ...(x.chip && { chip: x.chip }), ...(x.bird && { bird: x.bird }), ...(y && { t: y.t, q: !!y.q, w: y.w, ...(y.place && { place: y.place }), ...(y.no && { no: y.no }) }), ...(more && { more: true }) });
  }
  const all = [...turns.values()].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order(a, b));
  // A bird that runs again, or that reached a later round, is not one more entry.
  return { code, name, races: all, all: mine.filter(({ r, x }) => !again(x.n) && !(LATER[r.stage] && first.has(base(r.comp)))).length, through: all.reduce((n, r) => n + (r.done && !LATER[r.stage] ? r.birds.filter(b => b.q).length : 0), 0) };
}
// A group runs for some hours after its people are called (field.js says the same of the day).
export const running = (r, now = Date.now()) => { const t = now - startOf(r); return !r.done && t >= 0 && t < (r.period === 'am' ? 6 : 7) * 36e5; };
// What is said of one bird. `now`: the hour, which parts a turn to come from one that waits to be announced.
export function wordOf(r, b, now = Date.now()) {
  const PLACE = ['', 'الأول', 'الثاني', 'الثالث'], w = b.w || (r.stage === 'final' || r.groups === 1 && r.done && b.place <= 3 && !b.q ? b.place : 0);
  if (w >= 1 && w <= 3) return { k: 'won', t: `المركز ${PLACE[w]}` };
  if (b.q) return { k: 'won', t: 'متأهل' }; if (b.more) return { k: 'more', t: 'له إعادة' }; if (b.t) return { k: 'over', t: 'أُعلنت النتيجة' }; if (r.done) return { k: 'over', t: 'انتهت المشاركة' };
  return +startOf(r) > now ? { k: 'soon', t: '' } : { k: 'wait', t: '' };
}
