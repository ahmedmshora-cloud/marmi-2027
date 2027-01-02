import assert from 'node:assert/strict';
// The page's own parts are not needed here: only what is worked out from the hour and the announced results.
globalThis.matchMedia = () => ({ matches: true }); globalThis.navigator ??= {}; globalThis.HTMLElement = class {}; globalThis.customElements = { get() {}, define() {} }; globalThis.addEventListener = () => {}; globalThis.ResizeObserver = class {}; globalThis.setInterval = () => 0; globalThis.setTimeout = () => 0;
const pen = new Proxy({}, { get: () => () => ({ width: 0 }), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen }), documentElement: { dataset: {} }, addEventListener() {}, querySelectorAll: () => [], hidden: false };
const { field, stateOf } = await import('../public/field.js');
const row = n => ({ n, name: 'x' + n }), race = (id, date, period, comp, group, rows = [row(1), row(2)]) => ({ id, date, period, come: period === 'am' ? 'الساعة 5 فجرا' : 'الساعة 11 صباحا', comp, group, groups: 25, stage: 'first', rows });
const v = { events: [{ date: '2027-01-04', period: 'pm', title: 'الصقار الواعد' }], races: [race('h2', '2027-01-02', 'am', 'هدد التحدي', 2, [row(1), row(2), row('1 مكرر')]), race('t1', '2027-01-02', 'am', 'الطلع', 1), race('t2', '2027-01-02', 'am', 'الطلع', 2), race('h3', '2027-01-02', 'pm', 'هدد التحدي', 3), race('h4', '2027-01-03', 'am', 'هدد التحدي', 4)] };
const d = '2027-01-02', at = h => Date.parse(`${d}T${h}:00+03:00`), states = f => f.today.map(x => x.state);
let f = field(v, d, null, at('04:00')); assert.equal(f.on, null); assert.equal(f.next.period, 'am'); assert.deepEqual(states(f), ['soon', 'soon']);
f = field(v, d, null, at('06:00')); assert.equal(f.on.period, 'am'); assert.deepEqual(f.on.list.map(x => [x.t, x.g, x.n]), [['هدد التحدي', 'المجموعة 2', 2], ['الطلع', 'المجموعتان 1 و2', 4]], 'a bird that runs again is not one more'); assert.equal(f.next.period, 'pm');
f = field(v, d, null, at('11:30')); assert.deepEqual(states(f), ['wait', 'on']); assert.equal(f.next.date, '2027-01-03');
// Announced means closed for the public. A result of another day, or one that is not closed, changes nothing.
const day = { date: d, races: [{ id: 'h2', done: true }, { id: 't1', done: true }, { id: 't2', done: false }] }, before = stateOf(f); f = field(v, d, day, at('11:30')); assert.deepEqual(f.today[0].list.map(x => x.over), [true, false]); assert.equal(f.today[0].state, 'wait'); assert.notEqual(stateOf(f), before);
assert.equal(stateOf(field(v, d, { ...day, date: '2027-01-03' }, at('11:30'))), before);
f = field(v, d, { date: d, races: [{ id: 'h3', done: true }] }, at('12:00')); assert.equal(f.on, null, 'a group that is announced is no longer on'); assert.equal(f.next.date, '2027-01-03');
f = field(v, d, null, at('19:00')); assert.deepEqual(states(f), ['wait', 'wait']); f = field(v, '2027-01-04', null, Date.parse('2027-01-04T12:00:00+03:00')); assert.equal(f.on.list[0].t, 'الصقار الواعد'); assert.equal(f.next, null);
// A day that was put off whole is passed over: the next one is the first day with something on it.
f = field({ ...v, races: v.races.map(r => r.date === '2027-01-03' ? { ...r, off: true } : r) }, d, null, at('19:00')); assert.equal(f.next.date, '2027-01-04');
console.log('field ok');
