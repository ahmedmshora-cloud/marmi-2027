// A device that sends the same trades again after admin approved changes nothing, and a trade that is really late still goes back. Made-up data. Usage: node tests/late.js
const path = require('path'); let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); };
(async () => {
  const { join, full, LATE } = await import(path.join(__dirname, '../admin/sync.js')), S = 'هدد التحدي', s = x => JSON.stringify(x), why = 'تبديل الشريحة', q = { by: 'Sami', at: '2027-01-01T10:00:02Z' };
  const trade = (at, a, b) => [{ at, by: 'Sami', slot: S, why, k: a, from: [2, 1, 'المجموعة'], to: [1, 1, 'المجموعة'], q: 1 }, { at, by: 'Sami', slot: S, why, k: b, from: [1, 1, 'المجموعة'], to: [2, 1, 'المجموعة'], q: 1 }];
  const doc = (groups, marks, shifts, edited) => full({ draws: { [S]: { groups, approved: true, at: '2026-12-25T00:00:00Z', edited } }, results: { [S]: { marks, at: edited } }, shifts }), T = trade('2027-01-01T10:00:00Z', 'c', 'a');
  const before = doc([['a', 'b'], ['c', 'd']], {}, [], '2026-12-25T00:00:00Z'), sent = doc([['c', 'b'], ['a', 'd']], { c: { s: 'ت', q }, b: { s: 'ح', q } }, T, '2027-01-01T10:00:00Z'), sure = doc([['c', 'b'], ['a', 'd']], { c: { s: 'ت' }, b: { s: 'ح' } }, T, '2027-01-01T12:00:00Z');
  for (const [name, mine] of [['waiting', sent], ['approved', sure]]) { const r = join(before, structuredClone(mine), structuredClone(sure)).doc; ok(`sent again, its results ${name}: nothing is lost`, s(r.results[S].marks) === s(sure.results[S].marks) && s(r.draws[S].groups) === s(sure.draws[S].groups) && r.shifts.length === 2 && !r.acts.some(x => x.col === LATE)); }
  // Admin approved the result of `a` in its own turn, and the trade was made without having heard of it.
  const closed = doc([['a', 'b'], ['c', 'd']], { a: { s: 'ح' }, b: { s: 'ح' } }, [], '2026-12-25T00:00:00Z'), r = join(before, structuredClone(sent), structuredClone(closed)).doc;
  ok('a trade that is really late goes back, and admin is told', s(r.draws[S].groups) === s(closed.draws[S].groups) && r.results[S].marks.a?.s === 'ح' && !r.results[S].marks.c && !r.shifts.length && r.acts.some(x => x.col === LATE));
  console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})();
