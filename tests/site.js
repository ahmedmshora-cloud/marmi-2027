// Opens the whole site with made-up data and checks the work the festival depends on. Usage: node tests/site.js [laptop|phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = process.env.SITE || path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8302 : 8301, U = `http://localhost:${port}/`;
const env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1","Omar":"Test@2"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(); fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/admin.json', JSON.stringify(data));
execFileSync(process.execPath, [path.join(__dirname, '../tools/encrypt.js'), tmp + '/admin.json', tmp], { env: { ...process.env, ...env } });
// The view-only login keeps its data inside the page; here that is replaced with made-up rows.
const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', crypto.pbkdf2Sync('viewer\nview-1', salt, 600000, 32, 'sha256'), iv), rows = data.comps.map(x => [x.name, x.rows.map((r, i) => [i + 1, r.n, r.r || '', r.c, '', ''])]);
const box = Buffer.concat([c.update(JSON.stringify(rows), 'utf8'), c.final(), c.getAuthTag()]), page0 = fs.readFileSync(SITE + '/index.html', 'utf8').replace(/const S='[^']+',V='[^']+',C='[^']+';/, `const S='${salt.toString('base64')}',V='${iv.toString('base64')}',C='${box.toString('base64')}';`);
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') { r.setHeader('content-type', 'text/html'); return r.end(page0); } const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : path.join(SITE, p); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'text/plain'); r.end(fs.readFileSync(f)); }).listen(port);
const t0 = Date.now(); let failed = 0, passed = 0; const ok = (t, x) => { x ? passed++ : failed++; if (!x) console.log('FAILED', t); else console.log('ok', t, `${((Date.now() - t0) / 1000).toFixed(1)}s`); };
setTimeout(() => { console.log('FAILED: took too long'); process.exit(2); }, 170000);
(async () => {
  const b = await chromium.launch(), cloud = { box: null, sha: 0 };
  const device = async (o = {}) => {
    const cx = await b.newContext({ ...(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), acceptDownloads: true, serviceWorkers: 'block', timezoneId: 'Asia/Qatar', permissions: ['clipboard-read', 'clipboard-write'], ...o });
    // No made-up password is ever tried on the real server.
    await cx.route('https://marmi.live/api/**', r => r.abort());
    // The private store the devices exchange through.
    await cx.route('https://api.github.com/**', async r => { const q = r.request(); if (q.method() === 'GET') return cloud.box ? r.fulfill({ json: { sha: `s${cloud.sha}`, content: cloud.box } }) : r.fulfill({ status: /contents/.test(q.url()) ? 404 : 200, json: {} }); const x = q.postDataJSON(); if ((x.sha || 's0') !== `s${cloud.sha}`) return r.fulfill({ status: 409, json: {} }); cloud.box = x.content; cloud.sha++; return r.fulfill({ json: { content: { sha: `s${cloud.sha}` } } }); });
    const p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => ok(`no error in the page: ${e.message}`, false)); return p;
  };
  const nav = (p, k) => phone ? p.selectOption('.phone select', k) : p.click(`nav [data-c="${k}"]`), tab = (p, t) => p.click(`[role=tab]:text-is("${t}")`), rest = p => p.waitForTimeout(250);
  const enter = async (p, user, pass) => { await p.fill('[name=user]', user); await p.fill('[name=pass]', pass); await p.click('#login button'); };
  const app = p => p.waitForSelector('.app main > *', { timeout: 40000 }), store = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k), marks = async (p, k) => (await store(p, k))?.results?.['هدد التحدي']?.marks || {};
  const synced = async p => { await nav(p, 'keep'); await p.waitForTimeout(300); const seen = p.waitForResponse(r => /admin\.json/.test(r.url()) && r.request().method() === 'GET'); await p.click('button:text-is("مزامنة الآن")'); await seen; await p.waitForTimeout(1500); await p.waitForFunction(() => /متزامن/.test(document.querySelector('.link-state')?.textContent)); };
  const A = 'marmi-admin-v1', S = A + '-staff', save = async (p, act) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }), act()]); return d; };

  // ---------- the view-only login
  const v = await device(); await v.goto(U); await enter(v, 'viewer', 'view-1'); await v.waitForSelector('.race');await v.click('#tabs [data-i="0"]');await v.waitForSelector('#tb tr'); ok('view-only login opens the lists', await v.locator('#tb tr').count() === 879);
  const q = await device(); await q.goto(U); await enter(q, 'Sami', 'Test@1'); await q.waitForFunction(() => /رابط التفعيل/.test(document.getElementById('msg').textContent)); ok('a staff password alone opens nothing', !await q.locator('.app').count());

  // ---------- admin
  const a = await device(); await a.goto(`${U}#admin=${env.ADMIN_KEY}`); await enter(a, 'admin', 'wrong'); await a.waitForFunction(() => /غير صحيحة/.test(document.getElementById('msg').textContent)); ok('a wrong admin password is refused', true);
  await enter(a, 'admin', env.ADMIN_PASS); await app(a); ok('admin opens', true);
  await nav(a, 'هدد التحدي'); await tab(a, 'النتائج'); await a.locator('.marks li').nth(0).locator('[data-s="ح"]').click(); await a.locator('.marks li').nth(3).locator('[data-s="غ"]').click(); ok('admin results are stored', Object.keys(await marks(a, A)).length === 2);
  await nav(a, 'keep'); await a.fill('input[placeholder^=github]', 'github_pat_' + 'x'.repeat(30)); await a.click('button:text-is("ربط")'); await a.waitForSelector('button:text-is("ربط جهاز ثاني")');
  await a.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined }); navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; });
  await a.click('button:text-is("رابط تفعيل جهاز موظف")'); await a.waitForFunction(() => window.copied); const link = await a.evaluate(() => window.copied); ok('admin gets a staff link', link.startsWith(`${U}#staff=${env.STAFF_KEY}.`)); ok('the link holds no key in the clear', !link.includes('github_pat'));

  // ---------- a staff device
  const s = await device(); await s.goto(link); await enter(s, 'Sami', 'Test@2'); await s.waitForFunction(() => /غير صحيحة/.test(document.getElementById('msg').textContent)); ok("another account's password is refused", true);
  await enter(s, 'sami', 'Test@1'); await app(s); ok('the staff account shows its name', (await s.innerText('.top')).includes('Sami'));
  await s.waitForFunction(k => Object.keys(JSON.parse(localStorage.getItem(k) || '{}').results?.['هدد التحدي']?.marks || {}).length === 2, S); ok('results of admin reach the staff device', true);
  ok('no staff report in the staff menu', !await s.locator('nav [data-c=staff]').count());
  await nav(s, 'هدد التحدي'); await tab(s, 'القرعة'); await rest(s); ok('staff see the draw without any way to change it', await s.locator('.groups article').count() === 26 && !await s.locator('main button:not([role=tab]):has-text("القرعة"), main button:has-text("إعادة"), main details').count());
  await tab(s, 'النتائج'); const li = n => s.locator('.marks li').nth(n); await li(0).locator('[data-s="ت"]').click(); await li(4).locator('[data-s="ح"]').click();
  await li(7).locator('button:text-is("تبديل")').click(); await s.locator('.bird-pick:not(:disabled)').first().click(); await rest(s); ok('staff can trade a bird', (await store(s, S)).draws['هدد التحدي'].groups[0][7] === 'H8');
  await tab(s, 'سجل المشاركين'); await s.fill('main input[type=search]', 'التجريبي 10'); await rest(s); await s.locator(phone ? '.record' : 'td.act button').first().click(); ok('staff have no delete button', !await s.locator('dialog .remove').count());
  ok('staff cannot change a name, a team or a chip', await s.evaluate(() => { const off = t => [...document.querySelectorAll('dialog .fields label')].find(l => l.textContent.startsWith(t)).querySelector('input').disabled; return off('الاسم') && off('اسم الفريق') && off('رقم الشريحة') && !off('الجوال') && !off('الرقم الشخصي'); }));
  await s.fill('dialog .fields label:has-text("الجوال") input', '00009999'); await s.click('dialog button[type=submit]'); await rest(s); ok('staff can correct a phone', !await s.locator('dialog[open]').count());
  ok('staff cannot add a participant', !await s.locator('button:text-is("إضافة مشارك")').count()); await nav(s, 'moves'); ok('staff see transfers without recording any', !await s.locator('.deal').count()); await nav(s, 'shifts'); ok('staff cannot move a bird', !await s.locator('main button:has-text("نقل طير")').count());
  await nav(s, 'keep'); ok('staff cannot put an old copy back or clear anything', !await s.locator('main button:has-text("استرجاع"), main button:has-text("مسح"), main button:has-text("ربط جهاز")').count()); await synced(s);
  await nav(s, 'teams'); ok('the teams page shows each team with its owner and entries', await s.locator('.team').count() === 2 && /مالك تجريبي/.test(await s.innerText('.team >> nth=0')) && /فريق جديد/.test(await s.innerText('.team >> nth=1'))); await s.fill('main input[type=search]', '00001111'); ok('a team is found by its phone', await s.locator('.team').count() === 1); { const d = await save(s, () => s.click('button:text-is("PDF")')); ok('the teams list downloads as a PDF', fs.readFileSync(await d.path()).subarray(0, 5).toString() === '%PDF-'); }
  await nav(s, 'review'); ok('the review page opens for staff', await s.locator('.find-miss').count() > 0);

  // ---------- what admin sees of it
  await synced(a); const acts = (await store(a, A)).acts || []; ok('each staff result is written down once', acts.filter(x => x.col === 'نتيجة').length === 2 && acts.every(x => x.by === 'Sami'));
  ok('the changed result keeps before and after', acts.some(x => x.k === 'H0' && x.from === 'حضر' && x.to === 'متأهل')); ok('the result of the other device arrived', (await marks(a, A)).H0?.s === 'ت' && (await marks(a, A)).H4?.s === 'ح');
  await nav(a, 'staff'); await a.waitForTimeout(400); const said = await a.innerText('main'); for (const t of ['نتيجة جديدة: 1', 'تعديل نتيجة: 1', 'تعديل بيانات: 1', 'تبديل طير: 1']) ok(`report says ${t}`, said.includes(t)); ok('report shows both values of the phone', said.includes('00009999'));
  if (process.env.SHOTS) await a.screenshot({ path: `${process.env.SHOTS}/staff-${phone ? 'phone' : 'laptop'}.png`, fullPage: true });
  const pdf = await save(a, () => a.click('main .exports button:text-is("PDF")')); ok('the report is a PDF', fs.readFileSync(await pdf.path()).subarray(0, 4).toString() === '%PDF'); if (process.env.SHOTS) await pdf.saveAs(`${process.env.SHOTS}/staff.pdf`);
  const xl = await save(a, () => a.click('main .exports button:text-is("إكسل")')); ok('the report is an Excel file', fs.statSync(await xl.path()).size > 5000);
  await nav(a, 'home'); await a.click('main button:text-is("إضافة مشارك")'); await a.fill('dialog .fields label:has-text("الاسم") >> nth=0 >> input', 'مشارك تجريبي جديد'); await a.click('dialog button[type=submit]'); await rest(a); if (await a.locator('dialog .found li').count()) await a.click('dialog button[type=submit]'); await a.locator('dialog[open]:has-text("انضاف المشارك") button').last().click(); await rest(a); ok('admin adds a participant', !await a.locator('dialog[open]').count());
  await nav(a, 'review'); const found = await a.innerText('main'); ok('the review page finds the missing phone and ID', /بدون جوال \(2\)/.test(found) && /بدون رقم شخصي \(2\)/.test(found)); await a.locator('.find-miss summary').first().click(); if (process.env.SHOTS) await a.screenshot({ path: `${process.env.SHOTS}/review-${phone ? 'phone' : 'laptop'}.png` });
  await nav(a, 'هدد التحدي'); await a.click('.pg-logo'); await rest(a); ok('the logo opens the first page', await a.locator('.hm-hero').count() === 1);
  if (!phone) { await nav(a, 'هدد التحدي'); await tab(a, 'النتائج'); await a.evaluate(() => scrollTo(0, 1200)); await rest(a); ok('the way back stays in sight', await a.locator('.back.stay').isVisible()); if (process.env.SHOTS) await a.screenshot({ path: `${process.env.SHOTS}/back.png` }); await a.click('.back.stay'); await rest(a); ok('and goes to the first page', await a.locator('.hm-hero').count() === 1 && !await a.locator('.back.stay').isVisible()); }

  // ---------- the browser refuses to store
  await nav(a, 'هدد التحدي'); await tab(a, 'النتائج'); const had = Object.keys(await marks(a, A)).length;
  await a.evaluate(k => { const o = window.old = Storage.prototype.setItem; Storage.prototype.setItem = function (x, y) { if (x === k) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, x, y); }; }, A);
  await a.locator('.marks li').nth(10).locator('[data-s="ح"]').click(); await rest(a); ok('a refused save is announced', await a.locator('.lost').isVisible()); await a.locator('.marks li').nth(11).locator('[data-s="غ"]').click(); await a.evaluate(() => { Storage.prototype.setItem = window.old; }); await a.click('.lost button:text-is("حفظ الآن")'); await rest(a);
  const now = await marks(a, A); ok('nothing entered meanwhile is lost', Object.keys(now).length === had + 2 && !await a.locator('.lost').count());

  // ---------- the backup file on a device that never saw this work
  await nav(a, 'keep'); const copy = await save(a, () => a.click('button:text-is("تنزيل نسخة كاملة")')), file = tmp + '/copy.json'; await copy.saveAs(file); ok('the backup holds nothing readable', !/[\u0600-\u06ff]|00009999/.test(fs.readFileSync(file, 'utf8')));
  const n = await device(); await n.goto(`${U}#admin=${env.ADMIN_KEY}`); await enter(n, 'admin', env.ADMIN_PASS); await app(n); await nav(n, 'keep'); await n.setInputFiles('input[type=file]', file); await n.click('dialog button[value=yes]'); await n.waitForFunction(k => JSON.parse(localStorage.getItem(k) || '{}').results?.['هدد التحدي'], A); await rest(n);
  ok('the backup brings every result back', JSON.stringify(await marks(n, A)) === JSON.stringify(await marks(a, A))); ok('and the draw with its trade', JSON.stringify((await store(n, A)).draws) === JSON.stringify((await store(a, A)).draws)); ok('and what staff did', (await store(n, A)).acts.length === (await store(a, A)).acts.length);
  await nav(n, 'staff'); await rest(n); ok('and the corrections', (await n.innerText('main')).includes('00009999'));

  // ---------- the quick search
  const seek = async t => { if (!await n.locator('.finder').count()) await n.click(phone ? '.dock button:has-text("بحث")' : '.top button:text-is("بحث سريع")'); await n.fill('.finder input', t); await n.waitForSelector('.finder .hit'); await rest(n); return n.innerText('.finder .cards'); };
  const team = await seek('FARM-77'); ok('a search names the team and its owner', team.includes('فريق الأول') && /مالك الفريق: مالك تجريبي/.test(team)); ok('and shows both rings and the place', team.includes('حجل المزرعة') && team.includes('FARM-77') && /QA\d+/.test(team) && team.includes('الترتيب 1')); if (process.env.SHOTS) await n.screenshot({ path: `${process.env.SHOTS}/find-${phone ? 'phone' : 'laptop'}.png` });
  ok('the search fits its window', await n.evaluate(() => { const d = document.querySelector('.finder .cards'); return d.scrollWidth <= d.clientWidth + 1; })); const plain = await seek('999100000000011'); ok('a hadad bird shows its chip', plain.includes('999100000000011') && !plain.includes('مالك الفريق')); if (process.env.SHOTS) await n.screenshot({ path: `${process.env.SHOTS}/find2-${phone ? 'phone' : 'laptop'}.png` });
  await n.click('.finder .hit button:text-is("تسجيل النتيجة")'); await rest(n); ok('and leads to its result', await n.locator('.marks li.flash').count() === 1 && !await n.locator('.finder').count());
  await tab(n, 'الكشوف والطباعة'); ok('the sheets keep the owner hidden', !(await n.evaluate(async () => { document.querySelector('nav [data-c="الطلع"]').click(); await new Promise(r => setTimeout(r, 400)); return document.querySelector('main').innerText; })).includes('مالك الفريق:'));

  // ---------- the schedule
  await nav(n, 'plan'); const plan = await n.innerText('main'); ok('the schedule shows its event and its note', plan.includes('شوط النخبة (محلي)') && plan.includes('ملاحظة تجريبية عن المواعيد')); const sched = await save(n, () => n.click('main .exports button:text-is("PDF")')); ok('the schedule is a PDF', fs.statSync(await sched.path()).size > 20000); if (process.env.SHOTS) await sched.saveAs(`${process.env.SHOTS}/plan.pdf`);

  // ---------- printing
  await nav(n, 'هدد التحدي'); await tab(n, 'الكشوف والطباعة'); const names = await save(n, () => n.click('main .exports button:text-is("PDF")')); ok('the names sheet is a PDF', fs.statSync(await names.path()).size > 20000);
  ok('no sideways scroll', await n.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
  console.log(`${passed} passed, ${failed} failed`); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 900)); process.exit(1); });
