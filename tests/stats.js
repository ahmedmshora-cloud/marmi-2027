// The statistics page: the numbers match the registrations, follow every change by themselves, and give away nothing private. Made-up data. Usage: node tests/stats.js [phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8341 : 8340, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(70, 10, 2, 10);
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
  const p = await enter(`#admin=${env.ADMIN_KEY}`, 'admin', env.ADMIN_PASS), main = p.locator('main'), page = async q => (await q.locator('.stx').innerText()).replace(/\s+/g, ' '), total = q => q.locator('.stx .hero b').first().innerText();
  await main.locator('button:text-is("الإحصائيات بالتفصيل")').click(); await p.waitForSelector('.stx'); ok('all the entries', await total(p) === '100');
  const bars = q => q.evaluate(() => Object.fromEntries([...document.querySelectorAll('.stx .b')].map(b => [b.children[0].textContent, b.children[2].children[0].textContent]))), one = await bars(p);
  ok(`the numbers alone, nothing after them ${one['فريق الأول']}`, one['فريق الأول'] === '2' && one['فريق الثاني'] === '1' && one['هدد التحدي'] === '70' && await p.evaluate(() => [...document.querySelectorAll('.stx .b>b')].every(b => /^\d+(\d*\.?\d+%)?$/.test(b.textContent) && [...b.childNodes].every(n => n.nodeType === 1))));
  const nat = {}; for (const r of data.comps[0].rows) nat[r.v[8]] = (nat[r.v[8]] || 0) + 1; ok('nationalities', Object.entries(nat).every(([t, n]) => one[t] === String(n)));
  const text = await page(p); ok('no phone, ID, chip or team owner', !/\b0000\d{4}\b|\b\d{11,}\b/.test(text) && !text.includes('مالك تجريبي') && !text.includes('مالك ثاني'));
  ok('fits the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok('jumps to a part', await (async () => { await p.click('.stx .jump button:text-is("الفرق")'); await p.waitForTimeout(900); return p.evaluate(() => { const y = document.getElementById('st-teams').getBoundingClientRect().top; return y < innerHeight && y > -40; }); })());
  for (const t of ['PDF', 'Word', 'إكسل']) { const [d] = await Promise.all([p.waitForEvent('download'), main.locator(`.exports button:text-is("${t}")`).click()]); ok(`file ${d.suggestedFilename()}`, /^الإحصائيات بالتفصيل مرمي 2027\.(pdf|docx|xlsx)$/.test(d.suggestedFilename()) && fs.statSync(await d.path()).size > 5000); }
  // A participant added by hand is counted at once.
  await visit(p, 'home'); await p.waitForSelector('.tiles'); await main.locator('button:text-is("إضافة مشارك")').click(); await p.waitForSelector('dialog');
  await p.fill('dialog .fields label:has-text("الاسم") >> nth=0 >> input', 'مشارك تجريبي جديد'); await p.click('dialog button[type=submit]'); await p.waitForTimeout(600); if (await p.locator('dialog .found li').count()) await p.click('dialog button[type=submit]');
  await p.waitForTimeout(600); if (await p.locator('dialog[open]').count()) await p.keyboard.press('Escape'); await visit(p, 'stats'); await p.waitForSelector('.stx'); ok(`counted after adding: ${await total(p)}`, await total(p) === '101' && (await bars(p))['هدد التحدي'] === '71');
  await p.reload(); await p.waitForSelector('.tiles'); await visit(p, 'stats'); await p.waitForSelector('.stx'); ok('still counted', await total(p) === '101');
  const q = await enter(`#staff=${env.STAFF_KEY}`, 'Sami', 'Test@1'); await visit(q, 'stats'); await q.waitForSelector('.stx'); ok('for staff too', await total(q) === '100');
  await b.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 700)); process.exit(1); });
