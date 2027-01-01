// The same site at its second address, marmi.live/admin: a device moves over with one button, the logins and menus are the same, and work done at one address reaches the other. Made-up data. Usage: node tests/twin.js [laptop|phone]
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8321 : 8320, U = `http://localhost:${port}/`, T = 'https://marmi.live/admin/';
const env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1","Omar":"Test@2"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')); fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/admin.json', JSON.stringify(require('./data.js')()));
execFileSync(process.execPath, [path.join(__dirname, '../tools/encrypt.js'), tmp + '/admin.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
const file = p => { const f = p === '/' ? SITE + '/index.html' : /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : path.join(SITE, p); return fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: type[path.extname(f)] || 'text/plain' } : null; };
http.createServer((q, r) => { const x = file(decodeURIComponent(new URL(q.url, U).pathname)); if (!x) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', x.contentType); r.end(x.body); }).listen(port);
let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED: took too long'); process.exit(2); }, 170000);
(async () => {
  const b = await chromium.launch(), cloud = { box: null, sha: 0 }; let down = false;
  const device = async () => {
    const cx = await b.newContext({ ...(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 800 } }), serviceWorkers: 'block', timezoneId: 'Asia/Qatar' });
    await cx.route('https://api.github.com/**', async r => { const q = r.request(); if (down) return r.fulfill({ status: 500, json: {} }); if (q.method() === 'GET') return cloud.box ? r.fulfill({ json: { sha: `s${cloud.sha}`, content: cloud.box } }) : r.fulfill({ status: /contents/.test(q.url()) ? 404 : 200, json: {} }); const x = q.postDataJSON(); if ((x.sha || 's0') !== `s${cloud.sha}`) return r.fulfill({ status: 409, json: {} }); cloud.box = x.content; cloud.sha++; return r.fulfill({ json: { content: { sha: `s${cloud.sha}` } } }); });
    await cx.route(`${T}**`, r => { const x = file(new URL(r.request().url()).pathname.slice('/admin'.length)); return r.fulfill(x || { status: 404, body: '' }); });
    // The server of the team never answers here: the devices linked through the private repository must not wait for it.
    await cx.route('https://marmi.live/api/work**', () => {});
    const p = await cx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => ok(`no error in the page: ${e.message}`, false)); return p;
  };
  const nav = (p, k) => phone ? p.selectOption('.phone select', k) : p.click(`nav [data-c="${k}"]`), app = p => p.waitForSelector('.app main > *', { state: 'attached', timeout: 40000 }), H = 'هدد التحدي', go = 'button:has-text("فتح marmi.live/admin")';
  const enter = async (p, user, pass) => { if (user) await p.fill('[name=user]', user); await p.fill('[name=pass]', pass); await p.click('#login button'); await app(p); };
  const mark = async (p, n, s) => { await nav(p, H); await p.click('[role=tab]:text-is("النتائج")'); await p.locator('.marks li').nth(n).locator(`[data-s="${s}"]`).click(); };
  const has = (p, key, k, s) => p.waitForFunction(([key, k, s, H]) => JSON.parse(localStorage.getItem(key) || '{}').results?.[H]?.marks?.[k]?.s === s, [key, k, s, H], { timeout: 40000 }).then(() => true, () => false);
  const menu = p => p.evaluate(() => [...document.querySelectorAll('.phone select option')].map(o => o.textContent)), A = 'marmi-admin-v1', S = A + '-staff';

  const a = await device(); await a.goto(`${U}#admin=${env.ADMIN_KEY}`); await enter(a, 'admin', env.ADMIN_PASS); await nav(a, 'keep'); ok('no way over before the device is linked', !await a.locator(go).count());
  await a.fill('input[placeholder^=github]', 'github_pat_' + 'x'.repeat(30)); await a.click('button:text-is("ربط")'); await a.waitForSelector(go); const adminMenu = await menu(a);
  down = true; await mark(a, 0, 'ح'); await nav(a, 'keep'); await a.click(go); await a.waitForSelector('text=لسه ما انرسل', { timeout: 30000 }); ok('work that is not sent yet keeps the device where it is', a.url().startsWith(U)); down = false;
  await a.waitForFunction(() => /متزامن/.test(document.querySelector('.link-state')?.textContent), null, { timeout: 45000 }); await a.click(go); await a.waitForURL(`${T}**`); ok('the address holds no key after opening', !a.url().includes(env.ADMIN_KEY));
  await enter(a, '', env.ADMIN_PASS); ok('the admin work is there', await has(a, A, 'H0', 'ح')); ok('the admin menu is the same', JSON.stringify(await menu(a)) === JSON.stringify(adminMenu) && adminMenu.length > 10); await nav(a, 'keep'); ok('no button to itself', !await a.locator(go).count());
  // A second admin device by hand, as on a phone's home screen: the activation at the login, then the joining link in its own field.
  await a.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined }); navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; }); await a.click('button:text-is("ربط جهاز ثاني")'); await a.waitForFunction(() => window.copied); const join = await a.evaluate(() => { const t = window.copied; window.copied = null; return t; });
  const c = await device(); await c.goto(U); await c.fill('[name=user]', 'admin'); await c.fill('[name=pass]', env.ADMIN_PASS); await c.click('#login button'); await c.fill('[name=code]:visible', `${T}#admin=${env.ADMIN_KEY}`); await c.click('#login button'); await app(c); await nav(c, 'keep');
  const tap = async t => { await c.fill('[name=sync]', t); await c.click('button:text-is("ربط الجهاز")'); }; await tap(`${T}#admin=${env.ADMIN_KEY}`); await c.waitForSelector('text=هذا رابط تفعيل'); ok('an activation link does not join', await c.locator('[name=sync]').count() === 1); if (process.env.SHOTS) await c.screenshot({ path: `${process.env.SHOTS}/join.png`, fullPage: true });
  ok('fits the screen', await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await tap(` ${join}\n`); await c.waitForSelector('button:text-is("ربط جهاز ثاني")'); ok('joined by the pasted link', await has(c, A, 'H0', 'ح')); await c.context().close();
  // A staff device that works at the first address, and moves over.
  await a.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined }); navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; }); await a.click('button:text-is("رابط تفعيل جهاز موظف")'); await a.waitForFunction(() => window.copied); const link = await a.evaluate(() => window.copied); ok('new staff links lead to the new address', link.startsWith(`${T}#staff=`));
  const s = await device(); await s.goto(link.replace(T, U)); await enter(s, 'Sami', 'Test@1'); ok('work of the new address reaches the first one', await has(s, S, 'H0', 'ح')); const staffMenu = await menu(s); await mark(s, 4, 'غ'); ok('work of the first address reaches the new one', await has(a, A, 'H4', 'غ'));
  await nav(s, 'keep'); await s.waitForFunction(() => /متزامن/.test(document.querySelector('.link-state')?.textContent), null, { timeout: 45000 }); await s.click(go); await s.waitForURL(`${T}**`); await enter(s, 'Sami', 'Test@1');
  ok('the staff work is there', await has(s, S, 'H4', 'غ')); ok('the staff menu is the same, and shorter than that of admin', JSON.stringify(await menu(s)) === JSON.stringify(staffMenu) && staffMenu.length < adminMenu.length);
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', e); process.exit(1); });
