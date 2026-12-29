// What each competition asks of a registration, one ring on two birds, and the days of the festival. Made-up data. Usage: node tests/rules.js [phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8391 : 8390, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(70, 10, 2, 10), of = k => data.comps.filter(c => c.kind === k), put = (c, i, x) => { for (const [t, v] of Object.entries(x)) { const at = c.cols.indexOf(t); if (at < 0) throw new Error(t); c.rows[i].v[at] = v; } };
const [D1, D2] = of('dawo'), [T] = of('tala'), [S] = of('saluki'), RING = { 'حجل القناص': '', 'حجل المزرعة': '', 'الشريحة 1': '', 'الشريحة 2': '' };
for (const c of [D1, D2, T]) c.rows.forEach((r, i) => put(c, i, { ...RING, 'حجل القناص': `9${data.comps.indexOf(c)}${100 + i}`, 'الشريحة 1': `90021500${data.comps.indexOf(c)}${String(100000 + i)}` }));
put(D1, 0, { ...RING, 'حجل المزرعة': 'QA 77-1' }); put(D1, 1, { ...RING, 'الشريحة 1': '900215000999001' }); put(D2, 0, { ...RING, 'حجل المزرعة': 'qa771' });
put(T, 0, { ...RING, 'حجل القناص': '55501', 'حجل المزرعة': 'AB55501' }); put(T, 1, { ...RING, 'حجل القناص': '55502' }); put(T, 2, { ...RING, 'الشريحة 1': '900215000999002' });
Object.assign(data.schedule, { first: '2027-01-01', last: '2027-01-27' });
for (const c of [D1, D2, T]) for (const r of c.rows) { const v = t => r.v[c.cols.indexOf(t)]; r.r = v('حجل القناص') || v('حجل المزرعة'); r.c = v('الشريحة 1'); r.hr = ''; }
if (S) { const i = S.cols.indexOf('رقم الشريحة'); S.rows[1].v[i] = S.rows[0].v[i]; S.rows[1].c = S.rows[0].c; }
fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(data)); execFileSync('node', [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED out of time'); process.exit(1); }, 120000);
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 900 }, serviceWorkers: 'block', timezoneId: 'Asia/Qatar' })).newPage(); p.on('pageerror', e => ok(`no error: ${e}`, false));
  await p.clock.setSystemTime('2026-12-29T09:00:00Z'); await p.goto(`${U}#admin=${env.ADMIN_KEY}`); await p.fill('[name=user]', 'admin'); await p.fill('[name=pass]', env.ADMIN_PASS); await p.click('#login button'); await p.waitForSelector('.hm-hero');
  const visit = k => phone ? p.selectOption('.phone select', k) : p.click(`nav [data-c="${k}"]`), titles = () => p.locator('main summary').allInnerTexts();
  await visit('review'); const all = await titles(); console.log(all.join(' | '));
  const has = t => all.some(x => x.trim() === t);
  ok('a ring on two birds is told', has('حجل مكرر (2)')); ok('a dawo bird with a chip alone is an error', has('مسجل بشريحة فقط بدون حجل (1)')); ok('a tala bird needs the ring of the society', has('بدون حجل الجمعية (1)'));
  ok('a farm ring stands for the chip, and no ring is asked of هدد', !all.some(x => /^بدون حجل \(/.test(x.trim())));
  const none = data.comps.find(c => c.kind === 'hadad').rows.filter(r => !r.c).length + 1; ok(`only هدد and the bird of tala without a farm ring need a chip (${none})`, has(`بدون شريحة (${none})`));
  if (S) ok('a chip twice in السلوقي is a notice', all.some(x => /^تنبيه: شريحة مكررة/.test(x.trim())) && await p.locator('.find-miss summary:has-text("تنبيه: شريحة مكررة")').count() === 1);
  // The add form tells of a ring that is registered already.
  await visit(phone ? D1.name : D1.name); await p.locator('[role=tab]').nth(3).click(); await p.click('button:text-is("إضافة مشارك")'); await p.fill('dialog .fields label:has-text("اسم المالك") input', 'مشارك تجريبي'); await p.fill('dialog .fields label:has-text("حجل المزرعة") input', 'Qa 771'); await p.click('dialog button[type=submit]');
  const said = await p.innerText('dialog .found'); ok(`the form tells of the ring: ${said.slice(0, 90)}`, /حجل المزرعة Qa 771 مسجل باسم/.test(said) && !/بدون شريحة/.test(said)); await p.click('dialog button:text-is("إلغاء")');
  // No day before the first or after the last.
  for (const [k, sel] of [['enter', '.pager option'], ['day', '.days button']]) { await visit(k); const l = await p.locator(`main ${sel}`).evaluateAll(x => x.map(o => o.value || o.textContent)); ok(`${k}: ${l[0]} to ${l.at(-1)}`, l.length > 0 && !l.some(d => /-12$|^2026/.test(d))); }
  await visit('day'); await p.fill('main input[type=date]', '2026-12-28'); await p.locator('main input[type=date]').first().blur(); ok('a day before the festival is refused', await p.locator('main input[type=date]').first().inputValue() >= '2027-01-01');
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 500)); process.exit(1); });
