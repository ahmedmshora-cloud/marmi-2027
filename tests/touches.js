// The touches of the application: figures, rings, the welcome, the countdown to a period, the card of a bird that goes through, and the night look. Made-up data. Usage: node tests/touches.js
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), port = 8347, U = `http://localhost:${port}/admin/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')); fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(require('./data.js')())); execFileSync(process.execPath, [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
// Served under /admin/, as at marmi.live. `bump` plays a new publication.
let bump = ''; const TAG = fs.readFileSync(SITE + '/sw.js', 'utf8').match(/TAG = '(\w+)'/)[1];
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (!p.startsWith('/admin/')) { r.statusCode = 404; return r.end(); } p = p.slice(6); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff|view|team)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'text/plain'); let x = fs.readFileSync(f); if (bump && /\.(js|html|css)$/.test(f)) x = Buffer.from(x.toString().replaceAll(TAG, bump)); r.end(x); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED: took too long'); process.exit(2); }, 170000);
(async () => {
  const b = await chromium.launch(), mk = async (at, o = {}) => {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true, serviceWorkers: 'block', timezoneId: 'Europe/London', ...o }), p = await cx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => ok(`no error in the page: ${e.message}`, false));
    await p.clock.install({ time: new Date(at) }); await p.goto(`${U}#admin=${env.ADMIN_KEY}`); await p.fill('[name=user]', 'admin'); await p.fill('[name=pass]', env.ADMIN_PASS); await p.click('#login button'); await p.waitForSelector('.hm-hero', { timeout: 40000 }); return p;
  }, nav = (p, k) => p.selectOption('.phone select', k), soon = p => p.evaluate(() => document.querySelector('.soon')?.innerText.replace(/\s+/g, ' ').trim() || '');

  // The half hour before a period, on Qatar's clock though the device stands in London.
  const a = await mk('2027-01-02T04:29:40+03:00'); ok('before the half hour there is no countdown', !await soon(a)); ok('the welcome of the morning', /^صباح الخير/.test(await a.innerText('.hi')) && /برنامج اليوم: مجموعتين/.test(await a.innerText('.hi')));
  await a.fill('.hm-seek input', 'سالم'); await a.clock.runFor(25000); const t = await soon(a); ok(`it comes by itself (${t})`, /الفترة الصباحية تبدأ الساعة 5:00/.test(t) && /29:\d\d/.test(t)); ok('and leaves what is being typed alone', await a.inputValue('.hm-seek input') === 'سالم' && await a.evaluate(() => document.activeElement?.matches('.hm-seek input')));
  await a.clock.runFor(1800000); ok('it goes when the period begins', !await soon(a));
  const o = await mk('2027-01-01T10:45:00+03:00'); ok('no second countdown beside the one of the opening', !await soon(o) && await o.locator('.ct').count() === 1);

  // Figures keep their true text while they run, and a ring follows what is recorded.
  await nav(o, 'enter'); const [real, runs] = await o.evaluate(() => { const l = [...document.querySelectorAll('.pg-nums dd')]; return [l.map(e => e.textContent), l.filter(e => e.classList.contains('runs')).length]; }); ok(`figures run over the true ones (${real})`, runs > 0 && real[0] === '0/13' && real[1] === '474'); await o.clock.runFor(1200); await o.waitForFunction(() => !document.querySelector('dd.runs')); ok('and end', true);
  const ring = () => o.locator('.rings button').first().innerText(); ok('a ring for each group of the day', await o.locator('.rings button').count() === 13 && /^0%/.test(await ring())); await o.locator('.rings button').first().click(); await o.waitForSelector('.marks li');
  const li = n => o.locator('.marks li').nth(n), tap = (n, s) => li(n).locator(`[data-s="${s}"]`).click();
  await tap(0, 'ت'); const name = (await li(0).locator('.who b').innerText()).trim(); ok('the one who goes through is celebrated by name', (await o.innerText('.cheer strong')) === name && /المجموعة 1/.test(await o.innerText('.cheer'))); ok('and no chip stands on the card', !/\d{9,}/.test(await o.innerText('.cheer')));
  const [d] = await Promise.all([o.waitForEvent('download'), o.click('.cheer .btn')]), png = fs.readFileSync(await d.path()); ok(`the card is a picture (${d.suggestedFilename()})`, png.readUInt32BE(16) === 1080 && png.readUInt32BE(20) === 1350);
  await o.clock.runFor(400); await tap(1, 'غ'); ok('the next tap does its work and sends the card away', await li(1).locator('[data-s="غ"]').getAttribute('aria-pressed') === 'true'); await o.clock.runFor(600); ok('nothing of it stays', !await o.locator('.cheer,.cheer-rain').count()); await tap(0, 'ت'); ok('taking it back is not celebrated', !await o.locator('.cheer').count());
  await nav(o, 'enter'); ok(`the ring moves with the work (${(await ring()).replace(/\s+/g, ' ')})`, /^2%/.test(await ring()));

  // The night look: dark page, white sheet, and kept for the next time.
  await o.clock.runFor(2000); await o.click('.night-b'); await o.clock.runFor(1500); const light = (p, s) => p.evaluate(s => { const [r, g, b] = getComputedStyle(document.querySelector(s)).backgroundColor.match(/[\d.]+/g).map(Number); return (r + g + b) / 3; }, s); ok('the page and its cards turn dark', await light(o, 'body') < 40 && await light(o, '.card') < 60); ok('the words turn light', await o.evaluate(() => getComputedStyle(document.body).color.match(/\d+/g).every(x => x > 200)));
  await nav(o, 'الطلع'); await o.click('[role=tab]:text-is("الكشوف والطباعة")'); await o.waitForSelector('.preview svg'); ok('the sheet keeps its own colours', await light(o, '.pg-paper') > 180);
  await o.reload(); await o.waitForSelector('.app main > *', { timeout: 40000 }); ok('it is kept on the device', await o.evaluate(() => document.documentElement.classList.contains('night'))); await o.click('.night-b'); await o.clock.runFor(1500); ok('and the day comes back', await light(o, 'body') > 200);
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 900)); process.exit(1); });
