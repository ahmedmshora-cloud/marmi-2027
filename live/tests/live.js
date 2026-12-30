// The whole way: the real server, the entry screen on a phone, and two visitors watching. All names are made up.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const port = 8799, at = `http://localhost:${port}`, dir = mkdtempSync('/tmp/marmi-live-');
const server = spawn('npx', ['wrangler', 'dev', '--port', port, '--persist-to', dir, '--var', 'ENTRY_CODE:entry-test', '--var', 'HEAD_CODE:head-test', '--var', 'DATA_KEY:data-test-key-long-enough-1'], { detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
let log = ''; server.stdout.on('data', x => { log += x; }); server.stderr.on('data', x => { log += x; });
let browser;
try {
  for (let i = 0; ; i++) { try { if ((await fetch(at + '/api/day')).status === 403) break; } catch { /* starting */ } if (i > 80) throw new Error('server did not start\n' + log); await new Promise(r => setTimeout(r, 500)); }
  const post = (path, body, cookie = '') => fetch(at + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
  const entries = (p, n, ring) => Array.from({ length: n }, (_, i) => ({ k: p + i, n: i + 1, name: `متسابق تجريبي ${p}${i + 1}`, ring: ring ? `QA${i}` : '', chip: `97400000000${p.charCodeAt(0)}${i}` }));
  const program = { year: '2027', events: [], races: [{ id: 'd', date: '2027-01-02', period: 'am', comp: 'دعو تجريبي', kind: 'dawo', group: 1, groups: 1, stage: 'first', entries: entries('d', 4, true) }, { id: 'h', date: '2027-01-02', period: 'pm', comp: 'هدد التحدي', kind: 'hadad', group: 3, groups: 25, stage: 'first', entries: entries('h', 5) }] };
  assert.equal((await post('/api/program', program)).status, 401); assert.equal((await post('/api/login', { code: 'no' })).status, 401);
  const cookie = async code => (await post('/api/login', { code })).headers.get('set-cookie').split(';')[0], head = await cookie('head-test'), clerk = await cookie('entry-test');
  // A stranger is turned away before anything of a long message is kept.
  assert.equal((await post('/api/login', { code: 'x'.repeat(5000) })).status, 400); assert.equal((await post('/api/program', { x: 'x'.repeat(3e6) })).status, 401);
  { const r = await fetch(at + '/'), x = r.headers; assert.match(x.get('content-security-policy'), /default-src 'self'.*frame-ancestors 'none'.*object-src 'none'/); assert.match(x.get('strict-transport-security'), /max-age/); assert.match(x.get('permissions-policy'), /camera=\(\)/); assert.match((await fetch(at + '/admin/')).headers.get('permissions-policy'), /^camera=\(self\)/); assert.equal((await fetch(at + '/api/day')).headers.get('x-content-type-options'), 'nosniff'); }
  assert.equal((await post('/api/program', program, clerk)).status, 403); assert.deepEqual(await (await post('/api/program', program, head)).json(), { races: 2, kept: [] });
  // The assistant's key changes data and nothing else, and does not open the closed pages.
  const send = (path, body, key = 'data-test-key-long-enough-1') => fetch(at + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  assert.equal((await send('/api/program', program)).status, 200); assert.equal((await send('/api/desk', {})).status, 200); for (const k of ['data-test-key-long-enough-2', 'undefined', 'x']) assert.equal((await send('/api/program', program, k)).status, 401);
  assert.equal((await fetch(at + '/api/desk', { method: 'POST', headers: { 'content-type': 'application/json', authorization: ' data-test-key-long-enough-1 ' }, body: '{}' })).status, 200); assert.match(await (await send('/api/desk', {}, 'x')).text(), /غير مطابق/);
  for (const p of ['/api/open', '/api/reset', '/api/mode', '/api/approve']) assert.equal((await send(p, { open: true, year: '2027', direct: true, id: 'd' })).status, 403, p);
  assert.equal((await fetch(at + '/api/day', { headers: { authorization: 'Bearer data-test-key-long-enough-1' } })).status, 403);
  // Closed: no name leaves the server without a code, by any road.
  for (const p of ['/api/day', '/api/day?d=2027-01-02', '/api/archive', '/api/draw', '/api/calendar?name=x', '/api/desk', '/ws']) { const r = await fetch(at + p); assert.ok([401, 403].includes(r.status), p); assert.ok(!(await r.text()).includes('متسابق')); }
  assert.equal((await post('/api/open', { open: true }, clerk)).status, 403); assert.equal((await post('/api/reset', { year: '2027' }, clerk)).status, 403);
  assert.equal((await fetch(at + '/api/day?d=2027-01-02', { headers: { cookie: clerk } })).status, 200);
  assert.equal((await post('/api/mode', { direct: false }, clerk)).status, 403); assert.equal((await post('/api/enter', { id: 'd', k: 'd0', t: '1' }, clerk.replace('entry', 'head'))).status, 401);

  browser = await chromium.launch(); const problems = [], open = async (path, o) => { const p = await (await browser.newContext(o)).newPage(); p.on('pageerror', e => problems.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40[013]/.test(m.text())) problems.push(m.text()); }); await p.goto(at + path); return p; };
  const early = await open('/2027/01-02', { viewport: { width: 390, height: 844 } }); await early.getByRole('heading', { name: 'قريبًا' }).waitFor(); assert.ok(!(await early.content()).includes('متسابق')); await early.close();
  // Someone with a code sees the real pages while they are closed, and can wipe what was tried.
  const own = await open('/entry', { viewport: { width: 390, height: 844 } }); await own.getByLabel('رمز الدخول').fill('head-test'); await own.getByRole('button', { name: 'دخول' }).click(); await own.getByText('الموقع مغلق عن الجمهور').waitFor();
  await post('/api/enter', { id: 'h', k: 'h1', q: true }, clerk); await own.goto(at + '/2027/01-02'); await own.getByText('تجربة خاصة').waitFor(); await own.locator('.race').getByText('متسابق تجريبي h2').waitFor();
  await own.goto(at + '/entry'); await own.getByRole('button', { name: 'مسح نتائج التجربة' }).click(); await own.getByRole('button', { name: 'تأكيد مسح كل نتائج 2027' }).click(); await own.getByText('مُسحت نتائج التجربة').waitFor();
  assert.ok(!JSON.stringify(await (await fetch(at + '/api/day?d=2027-01-02', { headers: { cookie: head } })).json()).includes('متسابق')); await own.getByRole('button', { name: 'فتح الموقع للجمهور' }).click(); await own.getByRole('button', { name: 'تأكيد الفتح للجميع' }).click(); await own.getByText('الموقع مفتوح للجمهور').waitFor(); assert.equal((await post('/api/reset', { year: '2027' }, head)).status, 400);
  const phone = { viewport: { width: 390, height: 844 } }, a = await open('/2027/01-02', phone), b = await open('/2027/01-02'), e = await open('/entry', phone);
  await a.getByText('مباشر', { exact: true }).waitFor(); await b.getByText('مباشر', { exact: true }).waitFor();
  await e.getByLabel('رمز الدخول').fill('entry-test'); await e.getByRole('button', { name: 'دخول' }).click(); await e.locator('#desk-day').selectOption('2027-01-02');
  await e.getByRole('button', { name: /دعو تجريبي/ }).click(); await e.locator('#td2').fill('21'); await e.locator('#td1').fill('19525');
  const t0 = Date.now(); await e.locator('#td1').press('Enter'); await Promise.all([a, b].map(p => p.locator('.race .num', { hasText: '19.525' }).waitFor())); const ms = Date.now() - t0;
  assert.equal(await e.locator('#td2').inputValue(), '21', 'what is half typed elsewhere stays'); assert.equal(await e.locator('#td1').inputValue(), '19.525');
  // With approval, the public waits for the head.
  await post('/api/mode', { direct: false }, head); await e.locator('#td2').fill('18000'); await e.locator('#td2').press('Enter'); await e.getByText('بانتظار الاعتماد، لم تظهر للجمهور').waitFor(); assert.equal(await a.locator('.race .num', { hasText: '18.000' }).count(), 0);
  assert.equal((await post('/api/approve', { id: 'd' }, clerk)).status, 403); await post('/api/approve', { id: 'd' }, head); await a.locator('.race .num', { hasText: '18.000' }).waitFor(); assert.match(await a.locator('.race li').first().innerText(), /d3/);
  // Files of two versions at once, as while publishing: the page opens itself again until it is whole.
  { const p = await (await browser.newContext(phone)).newPage(); let n = 0; await p.route('**/stage.js', r => n++ ? r.continue() : r.fulfill({ contentType: 'text/javascript', body: 'export const old = 1;' })); await p.goto(at + '/'); await p.getByText('جارٍ تحديث الموقع').waitFor(); await p.getByRole('heading', { name: 'قرعة مرمي' }).waitFor(); await p.close(); }
  // A new draw keeps the results with the bird.
  program.races[0].entries.reverse().forEach((x, i) => { x.n = i + 1; }); await post('/api/program', program, head); const day = await (await fetch(at + '/api/day?d=2027-01-02')).json(); assert.equal(day.races.find(r => r.id === 'd').rows[0].name, 'متسابق تجريبي d3'); assert.ok(!JSON.stringify(day).includes('"k"'));
  await b.goto(at + '/2027'); await b.getByRole('button', { name: /السبت 2 يناير/ }).click(); await b.getByRole('heading', { name: 'نتائج السبت 2 يناير' }).waitFor(); assert.ok(b.url().endsWith('/2027/01-02'));
  // The draw: found by chip, by ring, by group and day, and a correction reaches a page that is open.
  const l = await open('/', phone), look = async (q, n) => { await l.locator('#lot').fill(q); await l.locator('.found li').first().waitFor(); assert.equal(await l.locator('.found li').count(), n, q); };
  await l.getByRole('heading', { name: 'قرعة مرمي 2027' }).waitFor(); await look('974000000001002', 1); await look('qa2', 1); await look('المجموعة ٣', 5); await look('2 يناير', 9); await look('2/1/2027 دعو', 4);
  await l.locator('#lot').fill('لا أحد'); await l.getByText('لا توجد نتيجة').waitFor(); await l.locator('#lot').fill('اسم مصحح'); program.races[1].entries[0].name = 'اسم مصحح'; await send('/api/program', program); await l.locator('.found').getByText('اسم مصحح').waitFor(); assert.equal(await l.locator('#lot').inputValue(), 'اسم مصحح');
  await l.locator('#lot').fill(''); await l.locator('.deck button', { hasText: 'هدد التحدي' }).click(); await l.locator('.lot li').first().waitFor(); assert.ok(await l.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // The archive: recorded on the phone by the head, seen by whoever has the page open.
  await post('/api/season', { year: '2026', titles: [], reg: { 'هدد التحدي': 5, 'دعو تجريبي': 9 } }, head); await post('/api/season', { year: '2027', titles: [], reg: { 'هدد التحدي': 7, 'دعو تجريبي': 4 } }, head);
  assert.equal((await post('/api/title', { year: '2025', title: { comp: 'x', rows: [{ w: 1, name: 'y' }] } }, clerk)).status, 403);
  await b.getByRole('link', { name: 'الأبطال' }).click(); assert.ok(b.url().endsWith('/champions')); const f = await open('/entry', phone); await f.getByLabel('رمز الدخول').fill('head-test'); await f.getByRole('button', { name: 'دخول' }).click();
  await f.getByRole('button', { name: /نتائج السنوات والأبطال/ }).click(); await f.getByLabel('السنة').selectOption('2025'); await f.getByRole('button', { name: 'إضافة نتيجة في 2025' }).click();
  await f.locator('#p-comp').fill('دعو تجريبي'); for (const [w, n, v] of [[1, 'بطل أول', '17.5'], [2, 'بطل ثاني', '17.2']]) { await f.locator(`#p-n${w}`).fill(n); await f.locator(`#p-v${w}`).fill(v); }
  await f.getByRole('button', { name: 'حفظ ونشر' }).click(); await f.getByText('ترتيب المراكز لا يطابق التوقيت أو الدرجة').waitFor(); assert.equal(await f.locator('#p-n2').inputValue(), 'بطل ثاني');
  await f.locator('#p-v2').fill('17.9'); await f.getByRole('button', { name: 'حفظ ونشر' }).click(); await f.getByText('حُفظت نتيجة دعو تجريبي 2025').waitFor(); await b.getByRole('button', { name: '2025' }).click(); await b.getByText('بطل أول').waitFor();
  await b.locator('#find').fill('بطل ثانى'); await b.locator('.people').getByText('المركز الثاني').waitFor(); await b.getByRole('link', { name: 'الإحصائيات' }).click(); await b.getByRole('heading', { name: 'مجموع البطولات المشتركة' }).waitFor(); assert.deepEqual(await b.locator('.panel h2').allInnerTexts(), ['مرمي 2027 في لمحة', 'هدد التحدي', 'الدعو المحلي', 'مجموع البطولات المشتركة']);
  // The numbers climb to what was recorded.
  await b.locator('.donut').scrollIntoViewIfNeeded(); await b.locator('.donut b', { hasText: /^11$/ }).waitFor(); await b.locator('.panel.rose > header').scrollIntoViewIfNeeded(); await b.locator('.panel.rose > header b', { hasText: /^7$/ }).waitFor();
  await b.getByRole('link', { name: 'مرمي، الصفحة الرئيسية' }).click(); await b.getByRole('heading', { name: 'قرعة مرمي 2027' }).waitFor(); assert.equal(new URL(b.url()).pathname, '/'); await b.goBack(); await b.getByRole('heading', { name: 'مجموع البطولات المشتركة' }).waitFor();
  // The champions: the competitions stand right under the search, and each shows its own names only.
  await send('/api/season', { year: '2023', titles: [{ comp: 'دعو فرخ حر', group: 'الدعو المحلي', rows: [{ w: 1, name: 'بطل الدعو' }] }], cars: ['فائز بسيارة', 'فائز ثان'], won: ['فائز آخر'], qualifiers: [{ name: 'متأهل تجريبي', n: 1 }], birds: ['متأهل تجريبي'], reg: {} });
  const c = await open('/champions/2023', phone); await c.locator('.hadad').getByText('فائز بسيارة').waitFor(); assert.equal(await c.locator('.find + .comps + .found').count(), 1); assert.equal(await c.getByText('متأهل تجريبي').count(), 0); await c.getByText('بطل الدعو').waitFor(); await c.locator('.cars .share').first().click(); await c.locator('.send-card canvas[aria-label*="فائز بسيارة، الفائز بسيارة لكزس، هدد التحدي، مرمي 2023"]').waitFor(); await c.locator('.send-card .shut-it').click();
  await c.getByRole('button', { name: 'عرض المتأهلين للنهائي' }).click(); await c.getByText('متأهل تجريبي').waitFor(); assert.equal(await c.getByText('بطل الدعو').count(), 0); await c.locator('.comps button', { hasText: 'الدعو' }).click(); await c.getByText('بطل الدعو').waitFor(); assert.equal(await c.locator('.hadad').count(), 0);
  await c.locator('#find').fill('متأهل'); await c.locator('.people').getByText('طير متأهل').waitFor(); await c.locator('#find').fill('فائز آخر'); await c.locator('.people').getByText('فائز في النهائي').waitFor();
  // The prepared files go in through the entry screen.
  await f.getByRole('button', { name: 'رجوع' }).click(); await f.locator('#desk-file').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(program)) }); await f.getByText('القرعة: 2 مجموعة').waitFor(); assert.equal((await post('/api/file', program, clerk)).status, 403);
  await f.locator('#desk-file').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ seasons: [{ year: '2024', titles: [], reg: { 'هدد التحدي': 3 } }] })) }); await f.getByText('نتائج السنوات: 1').waitFor();
  // The broadcast: only the head turns it on, the page follows at once, and YouTube alone plays inside.
  await b.getByRole('link', { name: 'بث مباشر' }).click(); await b.getByText('البث لم يبدأ').waitFor(); assert.equal((await post('/api/cast', { on: true, link: 'https://youtu.be/abcdefghijk' }, clerk)).status, 403); assert.equal((await post('/api/cast', { on: true, link: 'javascript:alert(1)' }, head)).status, 400);
  await f.getByLabel('رابط البث').fill('https://www.instagram.com/example/live/'); await f.getByRole('button', { name: 'تشغيل البث' }).click(); await b.getByRole('link', { name: 'شاهد البث على إنستجرام' }).waitFor(); assert.equal(await b.locator('iframe').count(), 0);
  await post('/api/cast', { on: true, link: 'https://www.youtube.com/live/abcdefghijk?feature=share' }, head); await b.locator('iframe[src^="https://www.youtube-nocookie.com/embed/abcdefghijk"]').waitFor(); await post('/api/cast', { on: false, link: '' }, head); await b.getByText('البث لم يبدأ').waitFor();
  // The moving line speaks of the next day with a programme, and a result joins it by itself.
  assert.ok((await b.locator('.ticker .half').first().innerText()).includes('دعو تجريبي')); await b.getByRole('button', { name: 'إيقاف الشريط' }).click(); assert.equal(await b.locator('.track').evaluate(x => getComputedStyle(x).animationPlayState), 'paused'); await b.getByRole('button', { name: 'تشغيل الشريط' }).click();
  // A final that closes on the live board becomes that year's champions.
  await post('/api/mode', { direct: true }, head); program.races.push({ id: 'z', date: '2027-01-17', period: 'am', comp: 'دعو النهائي التجريبي', kind: 'dawo', group: 1, groups: 1, stage: 'final', entries: entries('z', 3) }); await post('/api/program', program, head);
  const m = await open('/stats', phone); await m.locator('.state.on:visible').waitFor();
  for (const [k, t] of [['z0', '18000'], ['z1', '17000']]) await post('/api/enter', { id: 'z', k, t }, clerk); await post('/api/close', { id: 'z', done: true }, clerk);
  assert.equal((await (await fetch(at + '/api/archive')).json()).seasons[0].titles[0].rows[0].name, 'متسابق تجريبي z2');
  // Every phone sees the cup of a final that has just ended, once, and it closes. A corrected winner is shown again.
  await m.locator('.moment[open] .who', { hasText: 'متسابق تجريبي z2' }).waitFor(); await m.locator('.moment .send').click(); await m.locator('.send-card canvas[aria-label*="متسابق تجريبي z2، المركز الأول، دعو النهائي التجريبي"]').waitFor(); assert.match(decodeURIComponent(await m.locator('.send-card a').getAttribute('href')), /المركز الأول في دعو النهائي التجريبي/); await m.locator('.send-card .shut-it').click(); await m.locator('.moment .no').click(); await m.reload(); await m.locator('.state.on:visible').waitFor(); assert.equal(await m.locator('.moment').count(), 0);
  await post('/api/enter', { id: 'z', k: 'z0', t: '16000' }, clerk); await m.locator('.moment[open] .who', { hasText: 'متسابق تجريبي z1' }).waitFor(); await m.locator('.shut-it').click(); await m.locator('.moment[open]').waitFor({ state: 'detached' });
  // «متى دورك؟» leads to the search, the name is kept on the phone, and the next visit begins with it.
  await m.locator('.my-turn').click(); await m.waitForFunction(() => document.activeElement.id === 'lot', null, { timeout: 5000 }); await m.locator('#lot').fill('متسابق تجريبي h2'); await m.locator('.hold').first().click(); await m.locator('.mine .left').waitFor(); await m.reload(); await m.locator('.mine', { hasText: 'متسابق تجريبي h2' }).waitFor();
  const ics = await fetch(at + await m.locator('.mine .cal').getAttribute('href')); assert.match(ics.headers.get('content-type'), /text\/calendar/); assert.match(await ics.text(), /DTSTART:20270102T080000Z/); assert.equal((await fetch(at + '/api/calendar?name=x')).status, 404);
  // A second name stands beside the first, and each is removed by itself. Nothing of it leaves the phone.
  await m.getByRole('button', { name: 'إضافة اسم آخر' }).click(); await m.locator('#lot').fill('متسابق تجريبي h3'); await m.getByRole('button', { name: 'أضفه إلى مواعيدي' }).first().click(); await m.locator('.names button').nth(1).waitFor(); assert.equal(await m.locator('.names [aria-pressed=true]').getAttribute('aria-label'), 'متسابق تجريبي h3');
  await m.reload(); await m.locator('.names button', { hasText: 'h2' }).click(); await m.locator('.mine .fit', { hasText: 'h2' }).waitFor(); await m.getByRole('button', { name: 'إزالة هذا الاسم' }).click(); await m.locator('.mine .fit', { hasText: 'h3' }).waitFor(); assert.equal(await m.locator('.names').count(), 0);
  await m.evaluate(() => { localStorage.removeItem('my-names'); localStorage.setItem('my-name', JSON.stringify({ name: 'متسابق تجريبي h2', chips: [] })); }); await m.reload(); await m.locator('.mine .fit', { hasText: 'h2' }).waitFor();
  await m.getByRole('button', { name: 'إزالة' }).click(); await m.locator('.mine').waitFor({ state: 'detached' });
  // A pull at the top of the page asks once for the newest, and again only after a while. A touch that goes the other way asks for nothing.
  { await m.evaluate(() => scrollTo(0, 0)); const cd = await m.context().newCDPSession(m), asked = []; m.on('request', r => { if (r.url().includes('/api/day')) asked.push(1); }); assert.match(await (await fetch(at + '/version.txt')).text(), /^[0-9a-f]{16}$/);
    const pull = async (from, to) => { const go = (type, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 190, y }] }); await go('touchStart', from); for (let i = 1; i <= 10; i++) { await go('touchMove', from + (to - from) * i / 10); await m.waitForTimeout(12); } await go('touchEnd'); };
    await pull(500, 420); await m.evaluate(() => scrollTo(0, 0)); await m.waitForTimeout(300); assert.equal(asked.length, 0); await pull(200, 430); await m.locator('.fresh.done').waitFor(); await m.waitForFunction(() => !document.querySelector('.pulled')); assert.equal(asked.length, 1); await pull(200, 430); await m.locator('.fresh.done').waitFor(); assert.equal(asked.length, 1); await m.waitForFunction(() => !document.querySelector('.pulled')); }
  for (const p of [a, e, f, m]) assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  for (let i = 0; i < 8; i++) await post('/api/login', { code: 'x' }); assert.equal((await post('/api/login', { code: 'x' })).status, 429);
  assert.deepEqual(problems, []); console.log(`live ok: a result reached both visitors ${ms} ms after Enter`);
} finally { await browser?.close(); process.kill(-server.pid); }
