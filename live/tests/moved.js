// What admin is told when the days of the groups change. Made-up data.
import assert from 'node:assert/strict';
import { moved } from '../moved.js';
const r = (group, date, period, x = {}) => ({ id: `t${group}`, comp: 'الطلع', group, groups: 25, date, period, ...x }), before = [6, 7, 8, 9, 10].map(n => r(n, '2027-01-03', 'am')).concat(r(11, '2027-01-04', 'am'), r(1, '2027-01-01', 'am'));
const off = before.map(x => x.group > 5 && x.group < 11 ? { ...x, off: true } : x), today = '2027-01-02', say = (a, b) => moved(a, b, today).map(x => `${x.title} | ${x.body}`);
assert.deepEqual(say(before, before), []); assert.deepEqual(say(off, off), [], 'told once');
assert.deepEqual(say(before, off), ['تأجيل الطلع، المجموعات 6 إلى 10 | كان الموعد الأحد 3 يناير، الفترة الصباحية. الموعد الجديد يُعلن لاحقًا.']);
assert.deepEqual(say(off, off.map(x => x.off && x.group < 8 ? { ...x, off: undefined, date: '2027-01-09', period: 'pm' } : x)), ['موعد جديد: الطلع، المجموعات 6، 7 | السبت 9 يناير، الفترة المسائية. كانت مؤجلة من الأحد 3 يناير، الفترة الصباحية.']);
assert.deepEqual(say(off, off.filter(x => !x.off)), [], 'a group that left has no new day'); assert.match(say(off, before)[0], /رجعت لموعدها الأحد 3 يناير/);
assert.deepEqual(say(before, before.map(x => x.group === 11 ? { ...x, date: '2027-01-06' } : x)), ['تأجيل الطلع، المجموعة 11 | من الاثنين 4 يناير، الفترة الصباحية إلى الأربعاء 6 يناير، الفترة الصباحية.']);
assert.deepEqual(say(before, before.map(x => x.group === 1 ? { ...x, off: true } : x)), [], 'a day that is over'); assert.equal(moved(before, before.map((x, i) => ({ ...x, date: `2027-01-1${i}` })), today).length, 4);
console.log('moved ok');
