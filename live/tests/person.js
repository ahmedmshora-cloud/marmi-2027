// The page of one participant: every bird with what was announced of it, and nothing that was not. All names are made up.
import assert from 'node:assert/strict';
import { codeFor, CODE, personOf, running, wordOf } from '../public/person.js';
import { publicDraw, publicRace } from '../public/core.js';
const e = (k, n, name, chip) => ({ k, n, name, ring: '', chip }), race = (id, date, comp, kind, group, entries, more = {}) => ({ id, date, period: 'am', come: 'الساعة 5 فجرا', comp, kind, group, groups: 25, stage: 'first', entries, marks: {}, pub: {}, ...more });
const q = { t: '', q: true, w: 0, at: 'x' }, races = [
  race('h1', '2027-01-01', 'هدد التحدي', 'hadad', 1, [e('a', 1, 'فريق تجريبي', '11'), e('b', 2, 'فريق تجريبى', '12'), e('c', 3, 'شخص آخر', '13')], { pubDone: true, marks: { a: q }, pub: { a: q }, no: { a: 7 } }),
  race('h2', '2027-01-02', 'هدد التحدي', 'hadad', 2, [e('d', 4, 'فريق تجريبي', '14')], { done: true, marks: { d: q } }),
  race('h9', '2027-01-05', 'هدد التحدي', 'hadad', 9, [e('b2', '2 مكرر', 'فريق تجريبي', '12')]),
  race('hf', '2027-01-25', 'نهائي هدد التحدي', 'hadad', 1, [e('f', 1, 'فريق تجريبي', '11')], { stage: 'final', groups: 1 })];
const told = new Map(races.map(r => [r.id, publicRace(r)])), at = Date.parse('2027-01-02T09:00:00+03:00'), code = codeFor('فريق تجريبي'), x = personOf(publicDraw(races), told, code), say = (r, i = 0) => wordOf(x.races[r], x.races[r].birds[i], at);
assert.match(code, CODE); assert.equal(code, codeFor(' فريق  تجريبى ')); assert.notEqual(code, codeFor('شخص آخر')); assert.equal(personOf(publicDraw(races), told, '0000000'), null);
assert.equal(x.all, 3, 'a second run and a final are not more entries'); assert.equal(x.through, 1); assert.deepEqual(x.races.map(r => r.id), ['h1', 'h2', 'h9', 'hf']); assert.ok(!JSON.stringify(x).includes('شخص آخر'));
assert.equal(say(0).t, 'متأهل'); assert.equal(x.races[0].birds[0].no, 7); assert.equal(say(0, 1).t, 'له إعادة');
// Entered by the committee and not approved: the page says nothing of it.
assert.equal(x.races[1].done, false); assert.equal(x.races[1].birds[0].q, undefined); assert.deepEqual(say(1), { k: 'wait', t: '' }); assert.equal(running(x.races[1], at), true); assert.equal(running(x.races[1], at + 36e5 * 4), false); assert.equal(say(2).k, 'soon');
assert.equal(wordOf({ ...x.races[1], done: true }, { n: 1 }, at).t, 'انتهت المشاركة'); assert.equal(wordOf({ ...x.races[3], done: true }, { n: 1, w: 2 }, at).t, 'المركز الثاني');
console.log('person ok');
