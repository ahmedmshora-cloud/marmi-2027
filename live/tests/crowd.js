// The notices of the public: who is told, of what and when, and that nothing is told before it is public. Made-up names, and the phones are opened by the site's own seal being replaced with plain text.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Crowd } from '../crowd.js';
import { publicDraw, publicRace } from '../public/core.js';
const db = new DatabaseSync(':memory:'), sql = { exec: (q, ...a) => { if (!a.length && /;/.test(q)) { db.exec(q); return { toArray: () => [] }; } const s = db.prepare(q); let rows = []; if (/^\s*SELECT/i.test(q)) rows = s.all(...a); else s.run(...a); return { toArray: () => rows }; } };
let now = Date.parse('2027-01-02T10:00:00+03:00'), woken = 0, open = true, answer = 201; Date.now = () => now; const sent = [], b64 = n => 'A'.repeat(n);
const e = (k, n, name, chip) => ({ k, n, name, ring: '', chip }), race = (id, date, period, group, entries) => ({ id, date, period, come: period === 'am' ? 'الساعة 5 فجرا' : 'الساعة 11 صباحا', comp: 'هدد التحدي', kind: 'hadad', group, groups: 25, stage: 'first', entries, marks: {}, pub: {}, pubDone: false });
const races = [race('h3', '2027-01-02', 'pm', 3, [e('a', 1, 'فريق ألف', '1'), e('b', 2, 'شخص باء', '2'), e('c', 3, 'فريق ألف', '3')]), race('h4', '2027-01-03', 'am', 4, [e('d', 7, 'فريق ألف', '4'), e('f', '5 مكرر', 'شخص باء', '9')]), race('h5', '2027-01-03', 'pm', 5, [e('g', 1, 'شخص باء', '5')])];
const ask = async p => !open ? null : p === '/api/draw' ? { races: publicDraw(races) } : { races: races.filter(r => p.endsWith(r.date)).map(publicRace) };
const crowd = new Crowd(sql, { ask, wake: t => { woken = t; }, out: async u => { sent.push(u.split('/').at(-1)); return new Response(null, { status: answer }); } });
// What goes out is sealed for the phone (tests/bell.js opens it), so here the words are read from the list before they are sent.
const key = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = Buffer.from(await crypto.subtle.exportKey('raw', key.publicKey)).toString('base64url'), phone = n => ({ endpoint: `https://web.push.apple.com/${n}`, keys: { p256dh: pub, auth: b64(22) } });
const post = async x => { const r = await crowd.fetch(new Request('https://x/api/crowd', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) })); return { status: r.status, ...await r.json() }; };
const words = [], real = crowd.mail.bind(crowd); crowd.mail = (to, m, mine, tag, until) => { words.push({ to: to.split('/').at(-1), ...m, tag, go: new Set(mine.map(x => x.code)).size }); real(to, m, mine, tag, until); };
const ring = async t => { now = t; words.length = sent.length = 0; await crowd.ring(); return words; };

open = false; assert.equal((await post({ sub: phone('a'), names: ['فريق ألف'] })).status, 403, 'a closed site takes nobody'); open = true;
for (const bad of [{ endpoint: 'https://example.com/x', keys: phone('a').keys }, { endpoint: 'https://web.push.apple.com.example.com/x', keys: phone('a').keys }]) assert.equal((await post({ sub: bad, names: ['x'] })).status, 400);
assert.ok((await post({ sub: phone('a'), names: ['فريق  الف'], test: true })).ok); assert.deepEqual(sent, ['a']); assert.ok((await post({ sub: phone('b'), names: ['شخص باء', 'فريق ألف'], tells: { day: false } })).ok);
assert.ok(!JSON.stringify(db.prepare('SELECT * FROM phones').all().concat(db.prepare('SELECT * FROM follows').all())).includes('شخص'), 'no name is kept');
assert.equal(woken, now + 1000, 'the hour before the evening groups is the next thing');
await ring(now); assert.deepEqual(words.map(x => x.to), ['a'], 'the other one turned this kind off'); assert.match(words[0].body, /فريق ألف: المجموعة 3، الترتيب: 1، 3/); assert.deepEqual(sent, ['a']); assert.equal((await ring(now + 1000)).length, 0, 'once');
// The evening before: one message for each phone, with all its turns.
assert.equal(woken, Date.parse('2027-01-02T20:00:00+03:00')); await ring(woken); const a = words.find(x => x.to === 'a'), b = words.find(x => x.to === 'b'); assert.equal(words.length, 2); assert.equal(a.title, 'دورك غدًا: هدد التحدي، المجموعة 4'); assert.match(a.body, /الترتيب 7\. التواجد الساعة 5 فجرا/); assert.equal(b.title, 'لك 3 أدوار غدًا'); assert.match(b.body, /5 مكرر/);
// A result that waits for approval is not told, even when the object is asked to look.
const h = races[0]; h.marks = h.pub = {}; h.marks = { a: { t: '', q: true, w: 0 } }; h.done = true; now = Date.parse('2027-01-02T21:00:00+03:00'); await crowd.told({ id: 'h3', date: h.date }); assert.equal(woken, now + 120e3); assert.equal((await ring(woken)).length, 0, 'not approved, not told');
h.pub = { a: { t: '', q: true, w: 0, at: 'x' } }; h.pubDone = true; await crowd.told({ id: 'h3', date: h.date }); await crowd.told({ id: 'h3', date: h.date }); await ring(woken); assert.deepEqual(words.map(x => [x.to, x.title]).sort(), [['a', 'مبروك التأهل'], ['b', 'مبروك التأهل']]); assert.ok(!words.some(x => x.body.includes('شخص باء')));
await crowd.told({ id: 'h3', date: h.date }); assert.equal((await ring(woken)).length, 0, 'a result is told once'); h.pub.b = { t: '', q: true, w: 0, at: 'x' }; await crowd.told({ id: 'h3', date: h.date }); await ring(woken); assert.deepEqual(words.map(x => [x.to, x.title]), [['b', 'تحديث النتيجة']], 'only whose result changed');
// A bird that runs again: told when it enters the draw. The one that was there from the beginning is not news.
await crowd.told({}); assert.equal((await ring(woken)).length, 0); races.push(race('h9', '2027-01-05', 'pm', 9, [e('z', '3 مكرر', 'فريق ألف', '3')])); await crowd.told({}); await ring(woken); assert.equal(words.length, 2); assert.match(words[0].body, /المجموعة 9، الترتيب 3 مكرر، الثلاثاء 5\/1، التواجد الساعة 11 صباحا/); assert.equal((await crowd.told({}), await ring(woken)).length, 0);
// Closed for a while: nothing goes out, and what is late by more than an hour is dropped.
open = false; const t = Date.parse('2027-01-03T04:00:00+03:00'); assert.equal((await ring(t)).length, 0); assert.equal(woken, t + 600e3); open = true; await ring(woken); assert.deepEqual(words.map(x => x.to), ['a']);
// A crowd goes out a few at a time. A phone that is gone is forgotten, and one that did not answer is tried twice more.
for (let i = 0; i < 90; i++) assert.ok((await post({ sub: phone('m' + i), names: ['شخص باء'] })).ok); now = Date.parse('2027-01-03T10:00:00+03:00'); await ring(now); assert.equal(sent.length, 40); await ring(now + 1000); assert.equal(sent.length, 40); answer = 410; await ring(now + 1000); assert.equal(sent.length, 10); assert.equal(crowd.size, 82);
answer = 500; crowd.sql.exec('DELETE FROM mail'); crowd.sql.exec('INSERT INTO mail (endpoint, text, due, until) VALUES (?, ?, ?, ?)', phone('a').endpoint, '{"title":"x"}', now, now + 9e9); let n = 0; for (let i = 0; i < 6; i++) { await ring(now + 120e3); n += sent.length; } assert.equal(n, 3);
assert.ok((await post({ off: phone('a').endpoint })).ok); assert.ok((await post({ sub: phone('b'), names: [] })).off); assert.equal(crowd.size, 80); assert.equal(db.prepare('SELECT count(*) AS n FROM follows').get().n, 80);
console.log('crowd ok');
