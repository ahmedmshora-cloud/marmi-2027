// Printing on the envelopes: one for each group, with its competition, number and day; the picture of the envelope is on the screen only; the size and place are kept on the device. Made-up data. Usage: node tests/envelope.js [phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8361 : 8360, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(105, 10, 2, 10);
fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(data)); execFileSync('node', [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'text/plain'); fs.createReadStream(f).pipe(r); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED out of time'); process.exit(1); }, 150000);
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  for (const [link, user, pass] of [[`#admin=${env.ADMIN_KEY}`, 'admin', env.ADMIN_PASS], [`#staff=${env.STAFF_KEY}`, 'Sami', 'Test@1']]) {
    const p = await (await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 }, serviceWorkers: 'block', acceptDownloads: true, timezoneId: 'Asia/Qatar' })).newPage(); p.setDefaultTimeout(30000); p.on('pageerror', e => ok(`no error: ${e}`, false));
    await p.addInitScript(() => { window.print = () => { window.printed = { css: document.querySelector('.print style').textContent, sheets: [...document.querySelectorAll('.print .sheet')].map(s => [...s.querySelectorAll('text')].map(t => t.textContent)), photo: document.querySelectorAll('.print image[href*="envelope"]').length }; setTimeout(() => dispatchEvent(new Event('afterprint')), 50); }; });
    await p.goto(U + link); await p.fill('[name=user]', user); await p.fill('[name=pass]', pass); await p.click('#login button'); await p.waitForSelector('.tiles');
    const visit = async k => { if (phone) await p.selectOption('.phone select', k); else await p.click(`nav [data-c="${k}"]`); }, main = p.locator('main'), print = async (t = 'طباعة') => { await p.evaluate(() => { window.printed = null; }); await main.locator(`button:text-is("${t}")`).first().click(); await p.waitForFunction(() => window.printed); return p.evaluate(() => window.printed); };
    const shot = () => p.evaluate(() => [...document.querySelectorAll('.preview .sheet')].map(s => !!s.querySelector('image[href*="envelope"]')));
    await visit('هدد التحدي'); await p.click('[role=tab]:has-text("الكشوف")'); await main.locator('button:text-is("طباعة الأظرف")').click();
    let x = await print(); ok(`${user}: first group ${JSON.stringify(x.sheets)}`, x.sheets.length === 1 && x.sheets[0].includes('هدد التحدي') && x.sheets[0].includes('مرمي 2027') && x.sheets[0].includes('المجموعة 1') && x.sheets[0].includes('تاريخ المشاركة') && x.sheets[0].some(t => / 2027$/.test(t)));
    ok('the envelope is on the screen and not on paper', (await shot()).every(Boolean) && x.photo === 0); ok(`A4 paper ${x.css}`, x.css.includes('size:210mm 297mm;margin:0'));
    await main.locator('.chips button:text-is("الكل")').click(); x = await print(); ok('one for each group', x.sheets.length === 3 && x.sheets.every((s, i) => s.includes(`المجموعة ${i + 1}`)));
    const [d] = await Promise.all([p.waitForEvent('download'), main.locator('.exports button:text-is("PDF")').click()]); ok(`file ${d.suggestedFilename()}`, d.suggestedFilename() === 'أظرف كشف الأسماء هدد التحدي مرمي 2027.pdf' && fs.readFileSync(await d.path()).length > 5000);
    // What is inside is chosen from a list, and written on every envelope.
    ok('names first', x.sheets.every(s => s.includes('كشف الأسماء'))); ok('three kinds', (await main.locator('.env-kind option').allInnerTexts()).join() === 'كشف الأسماء,كشف التفريغ,قناة الكأس - كشف الأسماء');
    for (const [k, t] of [['taf', 'كشف التفريغ'], ['kass', 'قناة الكأس - كشف الأسماء']]) { await main.locator('.env-kind').selectOption(k); x = await print(); ok(`envelopes: ${t}`, x.sheets.length === 3 && x.sheets.every((s, i) => s.includes(t) && !s.includes('كشف الأسماء') && s.includes(`المجموعة ${i + 1}`))); }
    // All three together, a group's envelopes one after the other, whatever the list shows.
    const kinds = ['كشف الأسماء', 'كشف التفريغ', 'قناة الكأس - كشف الأسماء'], together = (x, n) => x.sheets.length === n * 3 && x.photo === 0 && x.sheets.every((s, i) => s.includes(kinds[i % 3]) && s.some(t => / 2027$/.test(t)));
    x = await print('طباعة جميع الأظرف'); ok('all kinds in one job', together(x, 3) && x.sheets.every((s, i) => s.includes(`المجموعة ${(i / 3 | 0) + 1}`)));
    const [e] = await Promise.all([p.waitForEvent('download'), main.locator('button:text-is("PDF لجميع الأظرف")').click()]); ok(`file ${e.suggestedFilename()}`, e.suggestedFilename() === 'جميع الأظرف هدد التحدي مرمي 2027.pdf');
    // Size and place are kept, and nothing else changes.
    await main.locator('.env-set summary').click(); await main.locator('.env-set select').selectOption('own'); const set = async (t, v) => { await main.locator(`.env-set label:has-text("${t}") input`).fill(v); await main.locator(`.env-set label:has-text("${t}") input`).press('Tab'); };
    await set('العرض', '250'); await set('الطول', '353'); const at = () => p.evaluate(() => { const t = [...document.querySelectorAll('.preview .sheet text')].find(t => t.textContent === 'هدد التحدي'); return [+t.getAttribute('x'), +t.getAttribute('y')]; }), before = await at(); await set('لليمين', '10'); await set('لتحت', '-5'); const after = await at();
    ok(`moved ${before} ${after}`, Math.abs(after[0] - before[0] - 28.35) < .1 && Math.abs(after[1] - before[1] + 14.17) < .1); x = await print(); ok('own size', x.css.includes('size:250mm 353mm'));
    ok('nothing outside the envelope', await p.evaluate(() => [...document.querySelectorAll('.preview .sheet svg')].every(s => { const o = s.getBoundingClientRect(); return [...s.querySelectorAll('text,rect')].every(t => { const r = t.getBoundingClientRect(); return r.left >= o.left && r.right <= o.right && r.top >= o.top && r.bottom <= o.bottom; }); })));
    // A competition without groups, and the other sheets as they were.
    await visit('دعو فرخ تجريبي 1'); await p.click('[role=tab]:has-text("الكشوف")'); x = await print(); ok(`no group number ${JSON.stringify(x.sheets)}`, x.sheets.length === 1 && !x.sheets[0].some(t => t.startsWith('المجموعة')) && x.css.includes('250mm'));
    await main.locator('button:text-is("كشف الأسماء")').click(); x = await print(); ok('names sheet still A4', x.css.includes('size:A4 portrait') && !(await shot()).some(Boolean));
    // The whole day in one job.
    await visit('enter'); const all = main.locator('button:has-text("طباعة أظرف اليوم")'), n = +(await all.innerText()).match(/\d+/)[0]; await p.evaluate(() => { window.printed = null; }); await all.click(); await p.waitForFunction(() => window.printed); x = await p.evaluate(() => window.printed); ok(`envelopes of the day ${n}`, n > 0 && x.sheets.length === n && x.photo === 0 && x.sheets.every(s => s.includes('قناة الكأس - كشف الأسماء')));
    await p.evaluate(() => { window.printed = null; }); await main.locator('button:has-text("طباعة جميع الأظرف")').click(); await p.waitForFunction(() => window.printed); ok('all kinds of the day', together(await p.evaluate(() => window.printed), n));
    ok('fits the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.context().close();
  }
  console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message.slice(0, 500)); process.exit(1); });
