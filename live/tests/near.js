// The copies kept next to the visitors: a crowd is one question, a change is seen within the second, and a closed site stays closed.
import assert from 'node:assert/strict';
import { near } from '../near.js';
let t = 1e6, asked = 0, text = 'one', status = 200, broken = false; const at = near(() => t);
const ask = async () => { asked++; if (broken) throw new Error('overloaded'); return new Response(text, { status, headers: { 'cache-control': 'no-store' } }); };
const get = async (path, headers = {}, method = 'GET') => { const r = await at(new Request('https://x.test' + path, { method, headers }), ask); return r.status + ' ' + await r.text(); };

await get('/api/day'); for (let i = 0; i < 500; i++) assert.equal(await get('/api/day'), '200 one'); assert.equal(asked, 1);
text = 'two'; t += 999; assert.equal(await get('/api/day'), '200 one'); t += 1;
// At the turn of the second one of the crowd asks, and the others do not wait.
asked = 0; const crowd = await Promise.all(Array.from({ length: 300 }, () => get('/api/day'))); assert.equal(asked, 1); assert.equal(crowd.filter(x => x === '200 two').length, 1); assert.equal(await get('/api/day'), '200 two');
// Each day is its own; a login, a key and a strange address always reach the object.
asked = 0; await get('/api/day?d=2027-01-02'); await get('/api/day?d=2027-01-02'); await get('/api/day?d=2027'); assert.equal(asked, 2);
asked = 0; for (const [p, h] of [['/api/day', { cookie: 'a=1; marmi=head.1.x' }], ['/api/day', { authorization: 'Bearer x' }], ['/api/day?d=x', {}], ['/api/draw?y=1', {}], ['/api/calendar?name=x', {}], ['/api/desk', {}], ['/api/view', {}]]) { await get(p, h); await get(p, h); } assert.equal(asked, 14);
// A write is seen at once by the one who wrote.
text = 'three'; await get('/api/enter', {}, 'POST'); assert.equal(await get('/api/day'), '200 three');
// An object that is too busy: the last copy, and not for ever.
t += 2000; broken = true; assert.equal(await get('/api/day'), '200 three'); t += 20000; assert.equal(await get('/api/day'), '200 three'); t += 9000; await assert.rejects(get('/api/day')); broken = false;
await get('/api/day'); t += 2000; status = 503; assert.equal(await get('/api/day'), '200 three'); t += 40000; assert.match(await get('/api/day'), /^503/);
// Closed: within the second nothing is handed out, and an older copy does not come back.
status = 200; await get('/api/day'); t += 1000; status = 403; text = 'closed'; assert.equal(await get('/api/day'), '403 closed'); assert.equal(await get('/api/day'), '403 closed'); broken = true; await assert.rejects(get('/api/day'));
console.log('near ok');
