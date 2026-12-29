// The countdown on the dashboard: Qatar's clock on any device, rolling by itself, the day after midnight, and the opening itself. Made-up data. Usage: node tests/countdown.js [phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8411 : 8410, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(70, 10, 2, 10);
Object.assign(data.schedule, { first: '2027-01-01', last: '2027-01-27' });
fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(data)); execFileSync('node', [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED out of time'); process.exit(1); }, 120000);
(async () => {
  const b = await chromium.launch(), open = async (at, more = {}) => { const p = await (await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'Asia/Qatar', ...more })).newPage(); p.on('pageerror', e => ok(`no error: ${e}`, false)); await p.clock.install({ time: at }); await p.goto(`${U}#admin=${env.ADMIN_KEY}`); await p.fill('[name=user]', 'admin'); await p.fill('[name=pass]', env.ADMIN_PASS); await p.click('#login button'); for (let i = 0; i < 60 && !await p.locator('.hm-hero').count(); i++) { await p.clock.runFor(50); await new Promise(r => setTimeout(r, 100)); } return p; };
  const read = p => p.locator('.ct-n').evaluateAll(l => l.map(e => [...e.children].map(b => b.dataset.d).join(''))), secs = l => l.reduce((n, x, i) => n + x * [86400, 3600, 60, 1][i], 0), left = async p => [secs(await read(p)), await p.evaluate(() => (Date.parse('2027-01-01T11:00:00+03:00') - Date.now()) / 1000)];
  const near = ([a, z]) => Math.abs(a - z) < 2.1;
  // 01:19 in Qatar on the 30th, the time of the user's picture, with the device set to another zone.
  for (const timezoneId of ['Asia/Qatar', 'America/New_York']) {
    const p = await open('2026-12-29T22:19:00Z', { timezoneId }), a = await read(p); ok(`${timezoneId}: ${a.join(':')}`, a[0] === '02' && near(await left(p))); ok('the day of Qatar', (await p.getAttribute('.ct', 'aria-label')) === 'يومان على الانطلاق');
    const was = secs(await read(p)); await p.clock.runFor(5000); ok('it runs by itself', Math.abs(was - 5 - secs(await read(p))) <= 1); await p.context().close();
  }
  // A page left open past midnight, and the opening.
  let p = await open('2026-12-30T20:59:00Z'); ok('two days before midnight', (await p.getAttribute('.ct', 'aria-label')) === 'يومان على الانطلاق'); await p.clock.runFor(95000); ok('one day after it, by itself', (await p.getAttribute('.ct', 'aria-label')) === 'يوم واحد على الانطلاق'); await p.context().close();
  p = await open('2027-01-01T07:59:30Z'); ok('the opening today', (await p.getAttribute('.ct', 'aria-label')) === 'الانطلاق اليوم' && (await read(p)).slice(0, 3).join('') === '000000');
  await p.clock.runFor(40000); const h1 = (await p.innerText('.hm-hero h1')).replace(/\s+/g, ' '); ok(`after the opening: ${h1}`, h1 === 'اليوم 1 من 27 يومًا' && !await p.locator('.ct').count()); await p.context().close();
  // An evening session that runs past midnight stays in its day, and a page left open turns at five.
  p = await open('2027-01-02T01:59:00Z'); ok('the first day till five', /اليوم 1 /.test((await p.innerText('.hm-hero h1')).replace(/\s+/g, ' '))); await p.clock.runFor(95000); ok('the second after it, by itself', /اليوم 2 /.test((await p.innerText('.hm-hero h1')).replace(/\s+/g, ' '))); await p.context().close();
  p = await open('2026-12-30T09:00:00Z', { reducedMotion: 'reduce' }); ok('still for who asked for less motion', await p.locator('.ct-n .new').evaluateAll(l => l.every(e => getComputedStyle(e).animationName === 'none'))); ok('nothing wider than the page', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.context().close();
  console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 400)); process.exit(1); });
