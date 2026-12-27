// The labels of the numbered boxes: sizes, choosing boxes, PDF and print, and that the staff login has no such page. Made-up data. Usage: node tests/boxes.js [phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8321 : 8320, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(35, 10, 2, 10); data.boxes = process.env.BOXES ? JSON.parse(fs.readFileSync(process.env.BOXES, 'utf8')) : Array.from({ length: 50 }, (_, i) => i === 11 ? 'صندوق طويل الاسم جدًا' : `علامة ${'ابتثجحخد'[i % 8]}`);
fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(data)); execFileSync('node', [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'text/plain'); fs.createReadStream(f).pipe(r); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED out of time'); process.exit(1); }, 150000);
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const enter = async (link, user, pass) => {
    const p = await (await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 }, serviceWorkers: 'block', acceptDownloads: true, timezoneId: 'Asia/Qatar' })).newPage(); p.setDefaultTimeout(30000); p.on('pageerror', e => ok(`no error: ${e}`, false));
    await p.addInitScript(() => { window.print = () => { window.printed = document.querySelector('.print style').textContent; setTimeout(() => dispatchEvent(new Event('afterprint')), 50); }; });
    await p.goto(U + link); await p.fill('[name=user]', user); await p.fill('[name=pass]', pass); await p.click('#login button'); await p.waitForSelector('.tiles'); return p;
  };
  const p = await enter(`#admin=${env.ADMIN_KEY}`, 'admin', env.ADMIN_PASS);
  if (phone) await p.selectOption('.phone select', 'boxes'); else await p.click('nav [data-c="boxes"]');
  await p.waitForSelector('.preview svg');
  const main = p.locator('main'), press = t => main.locator(`button:text-is("${t}")`).click(), box = n => main.locator('.chips button').nth(n), save = async f => { const [d] = await Promise.all([p.waitForEvent('download'), press('PDF')]); if (process.env.SHOTS) await d.saveAs(`${process.env.SHOTS}/${f}.pdf`); return [d.suggestedFilename(), fs.readFileSync(await d.path()).toString('latin1')]; };
  const count = s => +(s.match(/\/Count (\d+)/)?.[1] || 0), printed = async () => { await p.evaluate(() => { window.printed = ''; }); await press('طباعة'); await p.waitForFunction(() => window.printed); return [await p.evaluate(() => window.printed), await p.locator('.print .sheet').count()]; };
  ok('every box at first', /كل الصناديق \(50\)/.test(await main.innerText())); ok('thirty of the same on a sheet', await p.locator('.preview .sheet').first().evaluate(x => x.querySelectorAll('image').length === 30 && new Set([...x.querySelectorAll('text')].map(t => t.textContent)).size === 2));
  ok('no text leaves its label', await p.evaluate(() => [...document.querySelectorAll('.preview text')].every(t => { const r = t.getBoundingClientRect(), s = t.closest('.sheet').getBoundingClientRect(); return r.width < s.width * .215; })));
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/boxes-${phone ? 'phone' : 'laptop'}.png` });
  let [n, s] = await save('all'); ok(`file ${n}`, n === 'ليبل الصناديق كل رقم 30 مرة مرمي 2027.pdf'); let [css, k] = await printed(); ok(`fifty A4 sheets, ${css}`, k === 50 && css.includes('A4 portrait'));
  await box(7).click(); ok('one box', await p.locator('.preview .sheet').count() === 1 && await p.locator('.preview text').nth(1).textContent() === '07'); await box(12).click(); ok('two boxes', await p.locator('.preview .sheet').count() === 2); await box(7).click(); ok('a second tap takes it out', await p.locator('.preview text').nth(1).textContent() === '12');
  [n] = await save('one'); ok(`file ${n}`, /صندوق 12/.test(n) && !/_| {2}/.test(n));
  await press('لوحة A4'); [css, k] = await printed(); ok(`plate, ${css}`, k === 1 && css.includes('A4 landscape')); await save('a4');
  await press('لوحة A5'); [css, k] = await printed(); ok(`plate, ${css}`, k === 1 && css.includes('A5 landscape')); await box(0).click(); [n] = await save('a5'); ok(`file ${n}`, n === 'لوحات الصناديق A5 مرمي 2027.pdf');
  ok('nothing wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const q = await enter(`#staff=${env.STAFF_KEY}`, 'Sami', 'Test@1'); ok('not for staff', await q.locator('[data-c="boxes"], option[value="boxes"]').count() === 0);
  console.log(failed ? `${failed} failed` : 'all passed'); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 900)); process.exit(1); });
