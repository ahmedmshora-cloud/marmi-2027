// The movements of the draw: the published ones, a change by hand, the reason, the filters and the sheet, for admin and staff. Made-up data. Usage: node tests/shifts.js [phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8331 : 8330, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(70, 10, 2, 10);
// One bird moved to the next group under the same number, one that came from another competition, and entries that are no movement.
const D = data.draws['هدد التحدي']; D.groups[1].splice(5, 0, D.groups[0].splice(4, 1)[0]); D.seats = { 1: D.groups[0].map((_, i) => i < 4 ? i + 1 : i + 2), 2: D.groups[1].map((_, i) => i < 5 ? i + 1 : i) };
D.moves = [{ k: '', why: 'إعادة القرعة', at: '2026-12-26T08:00:00.000Z', from: null, to: null }, { k: 'H4', why: 'نقل', reason: 'عن طريق اللجنة', at: '2026-12-28T08:00:00.000Z', from: [1, 5, 'المجموعة'], to: [2, 5, 'المجموعة'] }, { k: 'H9', why: 'إضافة', at: '2026-12-27T08:00:00.000Z', from: null, to: [1, 9, 'المجموعة'] }];
data.draws['الطلع'].moves = [{ k: 'T5', why: 'نقل', at: '2026-12-25T08:00:00.000Z', from: [1, 7, 'المجموعة'], to: [1, 6, 'المجموعة'] }, { k: 'T3', why: 'نقل', at: '2026-12-27T08:00:00.000Z', from: [1, 7, 'المجموعة', 'دعو فرخ تجريبي 1'], to: [1, 4, 'المجموعة'] }];
fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(data)); execFileSync('node', [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'text/plain'); fs.createReadStream(f).pipe(r); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED out of time'); process.exit(1); }, 150000);
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const enter = async (link, user, pass) => {
    const p = await (await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 }, serviceWorkers: 'block', acceptDownloads: true, timezoneId: 'Asia/Qatar' })).newPage(); p.setDefaultTimeout(30000); p.on('pageerror', e => ok(`no error: ${e}`, false));
    await p.clock.setSystemTime('2026-12-29T09:00:00Z'); await p.addInitScript(() => { window.print = () => { window.printed = document.querySelector('.print style').textContent; setTimeout(() => dispatchEvent(new Event('afterprint')), 50); }; });
    await p.goto(U + link); await p.fill('[name=user]', user); await p.fill('[name=pass]', pass); await p.click('#login button'); await p.waitForSelector('.tiles'); return p;
  };
  const visit = async (p, k) => { if (phone) await p.selectOption('.phone select', k); else await p.click(`nav [data-c="${k}"]`); };
  const p = await enter(`#admin=${env.ADMIN_KEY}`, 'admin', env.ADMIN_PASS), main = p.locator('main'), cards = main.locator('.shift'), says = async (q = p, i = 0) => (await q.locator('main .shift').nth(i).innerText()).replace(/\s+/g, ' ');
  await visit(p, 'shifts'); await p.waitForSelector('.shift'); ok('only real movements', await cards.count() === 2);
  const first = await says(); ok(`before and now: ${first}`, /الترتيب السابق 5 المجموعة 1 .*الترتيب الحالي 5 المجموعة 2 /.test(first) && first.includes('عن طريق اللجنة') && first.includes('الإثنين 28 ديسمبر 2026') && !first.includes('مكرر'));
  const second = await says(p, 1); ok('from another competition, without a reason', second.includes('تجريبي 1') && second.includes('غير مسجل'));
  ok('the sheet has both', (t => t.includes('كشف تحركات القرعة') && t.includes('عدد التحركات: 2'))(await main.locator('.preview').innerText()));
  ok('no text leaves the sheet cells', await p.evaluate(() => [...document.querySelectorAll('.preview text')].every(t => { const r = t.getBoundingClientRect(), s = t.closest('.sheet').getBoundingClientRect(); return r.left >= s.left && r.right <= s.right; })));
  ok('fits the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const t of ['PDF', 'Word', 'إكسل']) { const [d] = await Promise.all([p.waitForEvent('download'), main.locator(`.exports button:text-is("${t}")`).click()]); ok(`file ${d.suggestedFilename()}`, /^كشف تحركات القرعة مرمي 2027\.(pdf|docx|xlsx)$/.test(d.suggestedFilename()) && fs.statSync(await d.path()).size > 5000); }
  await main.locator('.seg button').nth(1).click(); ok('one competition', await cards.count() === 1); await main.locator('.seg button').nth(0).click();
  await main.locator('select').selectOption('2026-12-27'); ok('one day', await cards.count() === 1 && (await says()).includes('غير مسجل')); await main.locator('select').selectOption('');
  const write = async (q, i, t) => { await q.locator('main .shift').nth(i).locator('button').click(); await q.fill('dialog input', t); await q.click('dialog button:text-is("حفظ")'); await q.waitForFunction(([i, t]) => document.querySelectorAll('main .shift')[i]?.innerText.includes(t), [i, t]); };
  await write(p, 1, 'طلب المالك'); ok('a reason is written, on the sheet too', (await main.locator('.preview').innerText()).includes('طلب المالك'));
  // Two birds changed by hand in the draw become two movements.
  if (phone) await p.selectOption('.phone select', { label: await p.locator('.phone select option').evaluateAll(l => l.find(o => o.textContent.includes('هدد التحدي')).textContent) }); else await p.click('nav [data-c="هدد التحدي"]');
  await p.click('[role=tab]:text-is("القرعة")'); ok('a way from the draw', await main.locator('button:text-is("كشف التحركات")').count() === 1); await main.locator('button:text-is("تعديل القرعة يدويًا")').click(); await p.check('dialog input[type=checkbox]'); await p.click('dialog button:text-is("تعديل القرعة")');
  await main.locator('.bird[data-k="H1"]').click(); await main.locator('.bird[data-k="H40"]').click(); await main.locator('button:text-is("خلصت")').click(); await main.locator('button:text-is("كشف التحركات")').click();
  await p.waitForSelector('.shift'); ok(`a change by hand: ${await says()}`, await cards.count() === 4 && (await says()).includes('غير مسجل')); await write(p, 0, 'تبديل باتفاق الطرفين');
  await p.reload(); await p.waitForSelector('.tiles'); await visit(p, 'shifts'); await p.waitForSelector('.shift'); ok('kept on this device', (await says()).includes('تبديل باتفاق الطرفين') && (await says(p, 3)).includes('طلب المالك'));
  const q = await enter(`#staff=${env.STAFF_KEY}`, 'Sami', 'Test@1'); await visit(q, 'shifts'); await q.waitForSelector('.shift'); ok('for staff too', await q.locator('main .shift').count() === 2 && (await says(q)).includes('عن طريق اللجنة')); await write(q, 1, 'من الموظف'); ok('staff write a reason', true);
  // Two devices: the newest reason stays, and an older version does not remove any.
  const { join, full } = await p.evaluate(async () => { const m = await import('/admin/sync.js'), w = (t, at) => ({ whys: { a: { t, at } } }); return { join: m.join(m.full({}), m.full(w('قديم', '1')), m.full(w('جديد', '2'))).doc.whys.a.t, full: m.join(m.full(w('ثابت', '1')), m.full(w('ثابت', '1')), { draws: {} }).doc.whys.a.t }; });
  ok('devices agree', join === 'جديد' && full === 'ثابت');
  // The counts: a bird that left, one that came, one added after the draw, and what the records do not explain.
  ok('counts on the page', /34 المجموعة 1، نقص 1 .*انتقل إلى المجموعة 2 .*عن طريق اللجنة/.test((await q.locator('main .sizes').first().innerText()).replace(/\s+/g, ' ')) && (await q.locator('main .preview').innerText()).includes('سبب الزيادة'));
  const sized = await p.evaluate(async () => (await import('/admin/shifts.js')).sizesOf({ comp: 'أ', slot: 'أ', label: 'المجموعة', normal: 35, when: () => ({}), sizes: [36, 34, 36, 35, 36, 35], steps: [{ name: 'س', from: [2, 5], to: [3, 5], was: [2, 5], will: [3, 5], day: 'اليوم', reason: 'اللجنة' }, { name: 'ص', from: null, to: [5, 36], was: null, will: [5, 36], day: 'اليوم', reason: '' }] }).rows.map(r => [r.n, r.now, r.why.join()]));
  ok(`counts ${JSON.stringify(sized)}`, sized.map(x => x[0]).join() === '1,2,3,5' && /ما تنقسم/.test(sized[0][2]) && /نقص س، انتقل إلى المجموعة 3\n.*اللجنة/.test(sized[1][2]) && /زاد س، انتقل من المجموعة 2\n/.test(sized[2][2]) && /انضاف بعد القرعة برقم 36/.test(sized[3][2]));
  ok('no reason is made up', await p.evaluate(async () => (await import('/admin/shifts.js')).sizesOf({ comp: 'أ', slot: 'أ', label: 'المجموعة', normal: 35, when: () => ({}), sizes: [35, 32, 35], steps: [] }).rows.map(r => r.why.join()).join()) === 'عددها في أصل القرعة 32، والسبب غير مسجل');
  await b.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 700)); process.exit(1); });
