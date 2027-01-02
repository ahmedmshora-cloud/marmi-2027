import assert from 'node:assert/strict';
import { readTime, enter, approve, close, publicRace, waiting, startDay, number, repeats } from '../public/core.js';
const race = (kind, n, stage = 'first') => ({ id: 'x', date: '2027-01-02', period: 'am', comp: 'تجربة', kind, group: 1, groups: 1, stage, entries: Array.from({ length: n }, (_, i) => ({ k: 'k' + i, n: i + 1, name: 'متسابق ' + i, ring: 'R' + i })), marks: {}, pub: {} });
assert.equal(readTime('19525', 's'), '19.525'); assert.equal(readTime('٣٤١٠', 'm'), '00:34:10'); assert.equal(readTime('19.5', 's'), '19.500'); assert.equal(readTime('007500', 'm'), null); assert.equal(readTime('abc', 's'), null); assert.equal(readTime('', 's'), '');
const now = { direct: true, at: '1' }, later = { direct: false, at: '2' };
let r = race('dawo', 12); for (let i = 0; i < 12; i++) enter(r, { k: 'k' + i, t: String(20000 - (i > 1 ? i : 2) * 100) }, now);
assert.equal(publicRace(r).rows[0].name, 'متسابق 11'); assert.ok(!publicRace(r).rows.some(x => x.q)); close(r, true, now);
assert.equal(publicRace(r).rows.filter(x => x.q).length, 12, 'a tie on the last place takes them all'); assert.ok(!JSON.stringify(publicRace(r)).includes('"k"'));
r = race('hadad', 3); enter(r, { k: 'k1', q: true }, later); assert.equal(publicRace(r).rows.length, 0); assert.equal(waiting(r), 1); approve(r, '3'); assert.equal(publicRace(r).rows[0].name, 'متسابق 1');
enter(r, { k: 'k1', q: false }, later); assert.equal(publicRace(r).rows.length, 1, 'a correction waits as well'); approve(r, '4'); assert.equal(publicRace(r).rows.length, 0);
r = race('saluki', 3, 'final'); enter(r, { k: 'k0', w: 1 }, now); assert.throws(() => enter(r, { k: 'k1', w: 1 }, now)); assert.throws(() => enter(r, { k: 'zz', q: true }, now));
assert.equal(startDay([{ date: '2027-01-01' }, { date: '2027-01-03' }], '2027-01-02'), '2027-01-03');
// Who qualifies in هدد التحدي is numbered when the group is over, in the order of the draw, and keeps the number.
r = race('hadad', 5); for (const k of ['k3', 'k1']) enter(r, { k, q: true }, now); assert.equal(number(r, 4), false); assert.ok(!publicRace(r).rows.some(x => x.no)); close(r, true, now); assert.equal(number(r, 4), true); assert.equal(number(r, 4), false);
const nos = () => Object.fromEntries(publicRace(r).rows.map(x => [x.n, x.no])); assert.deepEqual(nos(), { 2: 5, 4: 6 }); enter(r, { k: 'k1', q: false }, now); enter(r, { k: 'k0', q: true }, now); number(r, 9); assert.deepEqual(nos(), { 1: 10, 4: 6 }); enter(r, { k: 'k1', q: true }, now); number(r, 9); assert.deepEqual(nos(), { 1: 10, 2: 5, 4: 6 });
r = race('hadad', 2, 'final'); enter(r, { k: 'k0', w: 1 }, now); close(r, true, now); assert.equal(number(r, 0), false);
// A bird that runs again keeps its old number with «مكرر», and stands after that number.
r = race('hadad', 6); r.entries.push({ k: 'again', n: '2 مكرر', name: 'طير الإعادة' }); for (const k of ['again', 'k4', 'k1']) enter(r, { k, q: true }, now); close(r, true, now); assert.equal(number(r, 0), true); assert.deepEqual(publicRace(r).rows.map(x => [x.n, x.no]), [[2, 1], ['2 مكرر', 2], [5, 3]]);
{ const one = (date, period, group, n) => ({ date, period, comp: 'هدد التحدي', group, rows: [{ n, name: 'x', chip: '1' }, { n: 4, name: 'y', chip: '2' }] }); const all = [one('2027-01-05', 'pm', 9, '18 مكرر'), one('2027-01-05', 'am', 8, '1 مكرر'), one('2027-01-04', 'am', 7, '3 مكرر')], at = t => repeats(all, new Date(t + '+03:00')).map(x => x.n); assert.deepEqual(at('2027-01-04T20:00'), ['1 مكرر', '18 مكرر']); assert.deepEqual(at('2027-01-05T04:59'), ['1 مكرر', '18 مكرر']); assert.deepEqual(at('2027-01-05T05:00'), ['18 مكرر'], 'the morning has begun'); assert.deepEqual(at('2027-01-05T11:00'), []); }
console.log('core ok');
