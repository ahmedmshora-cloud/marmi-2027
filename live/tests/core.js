import assert from 'node:assert/strict';
import { readTime, enter, approve, close, publicRace, waiting, startDay } from '../public/core.js';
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
// The English of the pages. A name is never changed, and a sentence with a name in it changes around the name.
{ const { en, loose, naming, spelled } = await import('../public/lang.js');
  for (const [a, b] of [['دعو فرخ جير شاهين', "Da'o – Farkh Gyr Shaheen"], ['دعو قرناس الجير', "Da'o – Qarnas Gyr"], ['دعو فرخ حر إنتاج محلي', "Da'o – Farkh Hurr, Locally Bred"], ['الدعو الدولي جير شاهين وجير تبع', "International Da'o – Gyr Shaheen & Gyr Taba"], ['هدد التحدي (النهائي)', 'Hadad Al Tahaddi – Final'], ['الطلع، المجموعة 4', 'Al Talaa, Group 4'], ['الجمعة 1 يناير 2027', 'Friday 1 January 2027'], ['الساعة 5 فجرا', '5:00 AM'], ['5 مشاركين', '5 participants'], ['المركز الثاني', '2nd Place']]) assert.equal(en(a), b);
  for (const n of ['محمد احمد جابر', 'فريق الشحانية', 'QA 123', '', 'مسابقة لا نعرفها']) assert.equal(en(n), n); assert.equal(en('فريق الزم، هدد التحدي، المجموعة 2'), '\u2068فريق الزم\u2069, Hadad Al Tahaddi, Group 2');
  // The committee's list of names: one person is written one way however the Arabic was typed, a name that is not on it stays, and each is found by its parts and by its other spellings.
  naming({ 'خالد تجريبي الكواري': 'KHALID T AL-KUWARI', 'فريق الزم': 'AL ZAMM TEAM' }); for (const n of ['خالد تجريبي الكوارى', 'خالد تجريبي الكواري']) assert.equal(en(n), 'KHALID T AL-KUWARI'); assert.equal(en('محمد احمد جابر'), 'محمد احمد جابر'); assert.equal(en('فريق الزم، هدد التحدي، المجموعة 2'), 'AL ZAMM TEAM, Hadad Al Tahaddi, Group 2'); assert.match(en('ابحث باسم المشارك أو الفريق'), /team$/);
  for (const q of ['al-kuwari', 'al kuwari', 'alkuwari', 'khalid']) assert.ok(spelled('خالد تجريبي الكوارى').includes(q), q); assert.equal(spelled('محمد احمد جابر'), ''); assert.equal(loose('Khaled Mohamed'), loose('khalid mohammed'));
  naming({}); assert.equal(en('فريق الزم'), 'فريق الزم'); }
console.log('core ok');
