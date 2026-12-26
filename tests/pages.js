// A long الدعو race asked for on three pages, and another of the same length that keeps to the usual two. Made-up data. Usage: node tests/pages.js
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '..'), phone = process.argv[2] === 'phone', port = phone ? 8311 : 8310, U = `http://localhost:${port}/`, env = { ADMIN_PASS: 'only-for-tests', ADMIN_KEY: 'A'.repeat(22), STAFF_KEY: 'S'.repeat(22), STAFF: '{"Sami":"Test@1"}' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marmi-')), data = require('./data.js')(35, 10, 4, 67), LONG = 'دعو فرخ جير شاهين', PAIR = 'دعو قرناس جير', THREE = 'دعو قرناس جير شاهين';
{ const c = data.comps[2], old = c.name; for (const o of [data.draws, data.schedule.plan]) { o[LONG] = o[old]; delete o[old]; } c.name = LONG; { const q = data.comps[5], was = q.name; for (const o of [data.draws, data.schedule.plan]) { o[THREE] = o[was]; delete o[was]; } q.name = THREE; q.rows.length = 55; data.draws[THREE].groups[0].length = 55; } const q = data.comps[4], was = q.name; for (const o of [data.draws, data.schedule.plan]) { o[PAIR] = o[was]; delete o[was]; } q.name = PAIR; q.rows.length = 34; data.draws[PAIR].groups[0].length = 34; q.rows[20].r = 'FALCONCENTER.COM26 0023 WS10'; q.rows[20].v = q.rows[20].v.map(x => /^QA/.test(x) ? 'QA FALCONCENTER.COM26 0023 WS10' : x); q.rows[20].r = 'QA1 FALCONCENTER.COM26 0023 WS1'; q.rows[10].r = 'QALCONCENTERCOM250423 GN3'; for (const i of [3, 20, 41]) c.rows[i].c += ` / 888${c.rows[i].c.slice(3)}`; } fs.mkdirSync(tmp + '/admin'); fs.writeFileSync(tmp + '/a.json', JSON.stringify(data)); execFileSync(process.execPath, [SITE + '/tools/encrypt.js', tmp + '/a.json', tmp], { env: { ...process.env, ...env } });
const type = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, U).pathname); if (p === '/') p = '/index.html'; const f = /^\/admin\/(data|staff)\.json$/.test(p) ? tmp + p : SITE + p; if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[path.extname(f)] || 'text/plain'); r.end(fs.readFileSync(f)); }).listen(port);
let failed = 0; const arabic = n => /^[\u0621-\u064aA-Za-z0-9 -]+ مرمي 2027[\u0621-\u064a0-9 -]*\.(pdf|xlsx|docx)$/.test(n) && !/ {2}|_/.test(n), ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }; setTimeout(() => { console.log('FAILED: took too long'); process.exit(2); }, 110000);
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } }), p = await (await b.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block', acceptDownloads: true, timezoneId: 'Asia/Qatar' })).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => ok(`no error in the page: ${e.message}`, false));
  await p.goto(`${U}#admin=${env.ADMIN_KEY}`); await p.fill('[name=user]', 'admin'); await p.fill('[name=pass]', env.ADMIN_PASS); await p.click('#login button'); await p.waitForSelector('.tiles', { timeout: 30000 });
  const open = async (c, t) => { await p.click(`nav [data-c="${c}"]`); await p.click('[role=tab]:text-is("الكشوف")'); await p.click(`button:text-is("${t}")`); }, rows = () => p.locator('.preview .sheet').evaluateAll(l => l.map(x => [...x.querySelectorAll('text')].filter(t => /^QA(\d|L)/.test(t.textContent)).length));
  for (const [t, file] of [['الأسماء فقط', 'names'], ['التفريغ فقط', 'taf']]) {
    await open(LONG, t); const n = await rows(); ok(`${file}: three pages, ${n}`, n.length === 3 && (file === 'taf' || n.join() === '23,23,21'));
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('main .exports button:text-is("PDF")')]); if (process.env.SHOTS) await d.saveAs(`${process.env.SHOTS}/pages-${file}.pdf`);
    for (const x of ['إكسل', 'Word']) { const [d] = await Promise.all([p.waitForEvent('download'), p.click(`main .exports button:text-is("${x}")`)]); ok(`${file} in ${x}`, fs.statSync(await d.path()).size > 5000); if (process.env.SHOTS) await d.saveAs(`${process.env.SHOTS}/pages-${file}.${x === 'Word' ? 'docx' : 'xlsx'}`); }
    await open(data.comps[3].name, t); const m = await rows(); ok(`${file}: the other race stays on two, ${m}`, m.length === 2);
  }
  for (const [t, file] of [['الأسماء فقط', 'names'], ['التفريغ فقط', 'taf']]) {
    await open(PAIR, t); const n = await rows(); ok(`${file}: 17 on each page, ${n}`, n.join() === '17,17' || n.join() === '17,16');
    if (file === 'taf') { const l = await p.locator('.preview .sheet text').allTextContents(); ok('a long ring breaks before its number', l.includes('QALCONCENTERCOM') && l.some(x => x.startsWith('250423'))); }
    for (const [x, e] of [['PDF', 'pdf'], ['إكسل', 'xlsx'], ['Word', 'docx']]) { const [d] = await Promise.all([p.waitForEvent('download'), p.click(`main .exports button:text-is("${x}")`)]); if (process.env.SHOTS) await d.saveAs(`${process.env.SHOTS}/pair-${file}.${e}`); }
  }
  for (const [t, file] of [['الأسماء فقط', 'names'], ['التفريغ فقط', 'taf']]) {
    await open(THREE, t); const n = await rows(); ok(`${file}: 55 on three pages, ${n}`, n.join() === '19,19,17');
    for (const [x, e] of [['PDF', 'pdf'], ['إكسل', 'xlsx'], ['Word', 'docx']]) { const [d] = await Promise.all([p.waitForEvent('download'), p.click(`main .exports button:text-is("${x}")`)]); if (process.env.SHOTS) await d.saveAs(`${process.env.SHOTS}/three-${file}.${e}`); }
  }
  await open(LONG, 'الاثنين معًا'); ok('both together are six', (await rows()).length === 6);
  console.log(failed ? `${failed} failed` : 'all passed'); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAILED', String(e).slice(0, 900)); process.exit(1); });
