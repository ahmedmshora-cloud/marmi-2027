// One private page with both screens and no server, to look at before launch: node tools/preview.mjs program.json seasons.json preview/index.html
import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const p = f => read(new URL('../public/' + f, import.meta.url), 'utf8'), b64 = f => read(new URL('../public/' + f, import.meta.url)).toString('base64');
const [src, old, out] = process.argv.slice(2), data = JSON.parse(read(src, 'utf8')), years = JSON.parse(read(old, 'utf8'));
const plain = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, ''), logo = `data:image/png;base64,${b64('marmi.png')}`;
const css = (p('base.css') + p('board.css') + p('desk.css')).replace(/url\(\/(Tajawal-\w+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
const demo = `
const data = JSON.parse(document.getElementById('data').textContent), races = data.races.map(r => ({ ...r, marks: {}, pub: {} })), today = '2027-01-02'; let direct = true;
const of = d => races.filter(r => r.date === d).sort(order), ev = d => data.events.filter(e => e.date === d), sum = d => summary(d, of(d), ev(d).map(e => e.title)), dates = [...new Set([...races, ...data.events].map(x => x.date))].sort();
const view = d => ({ type: 'day', today, years: ['2027'], year: '2027', days: dates.map(sum), date: d || today, races: of(d || today).map(publicRace), events: ev(d || today) });
const example = () => { let i = 0; const at = () => new Date(Date.now() - 36e5 + i++ * 6e4).toISOString(); for (const r of races) {
  if (r.kind === 'tala' && r.group <= 3) r.entries.forEach((e, j) => enter(r, { k: e.k, t: '0' + (3 + j % 3) + String(1000 + (j * 1137 + r.group * 411) % 4900), q: j === r.group }, { direct: true, at: at() }));
  if (r.kind === 'hadad' && r.group === 2) for (const j of [3, 9, 17]) enter(r, { k: r.entries[j].k, q: true }, { direct: true, at: at() });
  if (r.date === '2027-01-13' && r.kind === 'dawo') r.entries.forEach((e, j) => enter(r, { k: e.k, t: String(17800 + (j * 773 + 311) % 6200) }, { direct: true, at: at() }));
  if (r.kind === 'tala' && r.group <= 2 || r.date === '2027-01-13' && r.kind === 'dawo' || r.kind === 'hadad' && r.group === 2) close(r, true, { direct: true, at: at() }); } };
example();
const pub = document.getElementById('pub'), rooms = [0, 1].map(() => pub.appendChild(document.createElement('div'))), logo = ${JSON.stringify(logo)};
const seasons = JSON.parse(document.getElementById('years').textContent).seasons, archived = () => structuredClone({ seasons });
const go = (path, turn) => { if (!turn) return; const m = path.match(/(champions|stats)/); rooms[0].hidden = !!m; rooms[1].hidden = !m; if (m) old.show(m[1]); scrollTo(0, 0); };
const old = archive(rooms[1], { go, logo, shield: ${JSON.stringify(`data:image/png;base64,${b64('shield.png')}`)} }); old.take(archived()); old.online(true); const page = board(rooms[0], { go, logo }); page.load = d => page.take(view(d)); page.take(view()); page.online(true); go('/champions', true);
const tell = r => page.take({ type: 'race', race: publicRace(r), day: sum(r.date) });
const screen = desk(document.getElementById('entry'), async (path, b) => {
  const at = new Date().toISOString(), how = { direct, at }, r = b?.id && races.find(x => x.id === b.id), back = () => structuredClone({ role: 'head', direct, race: r || undefined });
  if (path.startsWith('/api/desk')) { const d = path.split('=')[1] || today; return structuredClone({ role: 'head', open: false, direct, today, date: d, days: dates.map(sum), races: of(d) }); }
  if (path === '/api/archive') return archived();
  if (path === '/api/title') { let s = seasons.find(x => x.year === b.year); if (!s) { s = emptySeason(b.year); seasons.push(s); seasons.sort((x, y) => y.year - x.year); } b.drop ? dropTitle(s, b.drop) : putTitle(s, b.title, b.was); old.take(archived()); return archived(); }
  if (path === '/api/enter') enter(r, b, how); if (path === '/api/close') close(r, b.done, how); if (path === '/api/approve') approve(r, at); if (path === '/api/mode') direct = b.direct;
  if (r && (direct || path === '/api/approve')) tell(r); return back();
});
document.getElementById('clear').onclick = () => { for (const r of races) Object.assign(r, { marks: {}, pub: {}, done: false, pubDone: false, at: '' }); page.take(view(page.date)); screen.load(); document.getElementById('clear').hidden = true; document.getElementById('said').textContent = 'مسودة خاصة: اكتب نتيجة وشوفها تظهر للجمهور.'; };
for (const b of document.querySelectorAll('[data-to]')) b.onclick = () => { document.body.dataset.show = b.dataset.to; for (const x of document.querySelectorAll('[data-to]')) x.setAttribute('aria-pressed', x === b); scrollTo(0, 0); };`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مسودة موقع نتائج مرمي</title>
<meta name="claude:search" content="Draft of a live results site for a falconry festival, in Arabic. Shows past champions by competition, registration statistics, daily results and the phone entry screen together. January 2027 results are examples.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}
.try{position:sticky;top:0;z-index:9;background:#2a1519;color:#fff;padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;font-size:15px}.try span{flex:1 1 220px;font-weight:700}
.try button{min-height:44px;border-radius:10px;border:1px solid #d9ac55;background:none;color:#fff;font-weight:700;padding:0 14px}.try button[aria-pressed=true]{background:#d9ac55;color:#2a1519}
.both{display:grid;grid-template-columns:minmax(0,1fr) 420px;align-items:start}.both #entry{border-inline-start:4px solid #2a1519}
@media(min-width:1000px){.try [data-to]{display:none}}
@media(max-width:999px){.try span{flex-basis:100%}.try button{flex:1;padding:0 6px;white-space:nowrap}.both{display:block}body[data-show=pub] #entry,body[data-show=entry] #pub{display:none}}
</style></head><body data-show="pub">
<div class="try"><span id="said">مسودة خاصة: أبطال 2026 والإحصائيات حقيقية، ونتائج يناير 2027 أمثلة.</span><button data-to="pub" aria-pressed="true">شاشة الجمهور</button><button data-to="entry" aria-pressed="false">شاشة الإدخال</button><button id="clear">مسح الأمثلة</button></div>
<div class="both"><div id="pub"></div><div id="entry"></div></div>
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="years">${JSON.stringify(years).replace(/</g, '\\u003c')}</script>
<script type="module">{
${['core.js', 'ui.js', 'seasons.js'].map(f => plain(p(f))).join('\n')}
const { board } = (() => { ${plain(p('board.js'))}; return { board }; })(), { archive } = (() => { ${plain(p('archive.js'))}; return { archive }; })(), { past } = (() => { ${plain(p('past.js'))}; return { past }; })(), { desk } = (() => { ${plain(p('desk.js'))}; return { desk }; })();
${demo}
}</script></body></html>`);
