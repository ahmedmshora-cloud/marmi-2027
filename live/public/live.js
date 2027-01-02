// Keeps the public page connected: a socket, and plain requests while the socket is not available.
import { board } from './board.js';
import { archive } from './archive.js';
import { drawing } from './draw.js';
import { casting } from './cast.js';
import { one } from './one.js';
import { ticker } from './ticker.js';
import { qatarDay } from './core.js';
import { h, raceTitle } from './ui.js';
import { metals } from './art.js';
import { phone } from './install.js';
import { moment } from './moment.js';
import { through } from './stage.js';
import { opened } from './notice.js';
import { myTurn, pull, reopen, slide, swipe, tab, turn } from './app.js';
document.body.append(metals());
const place = () => { const m = location.pathname.match(/^\/(\d{4})(?:\/(\d\d-\d\d))?\/?$/); return { date: m?.[2] ? `${m[1]}-${m[2]}` : null, year: m && !m[2] ? m[1] : null }; };
const app = document.getElementById('app'), rooms = ['live', 'past', 'draw', 'cast', 'one'].map(() => app.appendChild(document.createElement('div')));
// `turn`: a link of the main menu, which also changes the page being shown.
// The button of the home page also asks for the newest, as the pull does.
let fresh = () => {};
const go = (path, page, first, from = tab(location.pathname)) => {
  if (page === 'home') setTimeout(() => fresh(), path === location.pathname ? 0 : 420);
  if (!page) return history.pushState(null, '', path); if (path === location.pathname && scrollY > 0) return scrollTo({ top: 0, behavior: 'smooth' });
  const way = slide(from, tab(path)); history.pushState(null, '', path); turn(() => { first?.(); route(); scrollTo({ top: 0, behavior: 'instant' }); }, way);
};
const page = board(rooms[0], { go }), past = archive(rooms[1], { go }), lots = drawing(rooms[2], { go, past: () => get('/api/archive') }), air = casting(rooms[3], { go }), him = one(rooms[4], { go, get: path => get(path), past: () => get('/api/archive') });
addEventListener('kept', () => lots.kept());
// Closed to the public: nothing but a notice, and a slow look whether it has opened.
const shut = app.appendChild(h('div', { class: 'shut', hidden: true }, h('img', { src: '/marmi.png', alt: 'مرمي، مهرجان قطر الدولي للصقور والصيد' }), h('h1', {}, 'قريبًا'), h('p', {}, 'قرعة مرمي 2027 ونتائجه لحظة إعلانها.'), h('a', { href: '/entry' }, 'دخول اللجنة')));
const trial = app.insertBefore(h('p', { class: 'trial', hidden: true }, 'تجربة خاصة: الموقع مغلق ولا يراه الجمهور. ', h('a', { href: '/entry' }, 'شاشة الإدخال')), app.firstChild);
const wire = ticker(app.appendChild(document.createElement('aside'))), getNews = () => get('/api/day').then(x => { level(x); hall(x); lots.told(x.days); wire.take(x); newest(x.races); moment.day(x.races); }).catch(() => {});
let closed = false, latest = '', now = null, before = null;
// The heading of the draw lists who went through today, and until today has somebody, those of the last day that had.
async function hall(x) {
  if (x) now = x; if (!now) return; lots.now(now); if (through(now).length) return lots.hall(now); const d = now.days.filter(y => y.shown && y.date < now.date).at(-1)?.date; if (!d) return lots.hall(null);
  if (before?.date !== d) try { before = await get(`/api/day?d=${d}`); } catch { return; } lots.hall(through(now).length ? now : before);
}
function newest(races) { const x = races.flatMap(r => r.rows.map(x => ({ at: x.at, name: x.name, t: x.t, where: raceTitle(r) }))).sort((a, b) => a.at < b.at ? 1 : -1)[0]; if (x && x.at >= latest) { latest = x.at; lots.last(x); } }
function gate(x) { closed = x; shut.hidden = !x; if (x) { wire.clear(); moment.clear(); trial.hidden = true; for (const r of rooms) r.hidden = true; } }
// A request that hangs on a weak line is given up after a while, so that it can be asked again.
async function get(path) { const r = await fetch(path, { signal: AbortSignal.timeout?.(20000) }), x = await r.json(); if (x.closed) gate(true); if (!r.ok) throw new Error(r.status); if (closed) { gate(false); route(); getNews(); } return x; }
// A page that has nothing to show yet asks again by itself, more slowly each time, until the server answers.
const again = {}; const sure = (path, room, take) => { const t = again[path] ||= { n: 0, timer: 0 }; clearTimeout(t.timer); return get(path).then(x => { t.n = 0; clearTimeout(t.timer); take(x); }, () => { clearTimeout(t.timer); if (!closed && !room.ready) t.timer = setTimeout(() => { if (!closed && !room.ready) sure(path, room, take); }, Math.min(1500 * 2 ** t.n++, 20000) * (0.5 + Math.random())); }).catch(() => {}); };
const getPast = () => sure('/api/archive', past, x => { held.archive = x.mark; past.take(x); });
const getCast = () => sure('/api/cast', air, x => air.take(x));
const getDraw = () => sure('/api/draw', lots, x => { held.draw = x.mark; lots.take(x); air.plan(x); });
// The server hands out copies up to a second old, so a changed draw is asked for a moment later.
// Every day that arrives says which draw and which records are the present ones. A page that was asleep or without a connection when they changed asks for them again.
const held = {}, waits = {}, later = k => { clearTimeout(waits[k]); waits[k] = setTimeout(k === 'draw' ? getDraw : getPast, 1500 + Math.random() * 3000); };
function level({ marks }) { if (marks) for (const [k, room] of [['draw', lots], ['archive', past]]) if (room.ready && marks[k] !== held[k]) later(k); }
function route() {
  if (closed) return; const f = location.pathname.match(/^\/f\/([0-9a-z]{7})\/?$/); rooms[4].hidden = !f; if (f) { for (const r of rooms.slice(0, 4)) r.hidden = true; air.hide(); return him.show(f[1]); }
  const m = location.pathname.match(/^\/(champions|stats)(?:\/(\d{4}))?\/?$/) || location.pathname.match(/^\/(v)\/([0-9a-z]{9})\/?$/); const lot = location.pathname.match(/^\/(draw|schedule)?\/?$/); const tv = /^\/live\/?$/.test(location.pathname); rooms[0].hidden = !!m || !!lot || tv; rooms[3].hidden = !tv; if (!tv) air.hide(); if (!air.ready) getCast(); rooms[1].hidden = !m; rooms[2].hidden = !lot;
  if (tv) { if (!lots.ready) getDraw(); return air.show(); }
  if (lot) { lots.show(lot[1] === 'schedule' ? 'schedule' : 'draw'); if (!lots.ready) getDraw(); return; }
  if (m) { if (!past.ready) getPast(); past.show(m[1] === 'v' ? 'proof' : m[1], m[2]); } else { want = place(); page.whole(!!want.year); load().catch(() => {}); }
}
let want = place(), ws, wait = 1000, beat, dead, poll, asked = 0;
const query = () => want.date ? `?d=${want.date}` : want.year ? `?d=${want.year}` : '';
async function load() { const n = ++asked, m = await get('/api/day' + query()); if (n === asked) { trial.hidden = m.open; page.take(m); } }
page.load = (date, year) => { want = { date, year }; load().catch(() => {}); };
function connect() {
  clearTimeout(poll); clearInterval(beat); const asks = query(), s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws${asks}`);
  s.onopen = () => { wait = 1000; setTimeout(check, 5000 + Math.random() * 40000, 15000); if (asks || closed) getNews(); if (air.ready) getCast(); for (const x of [page, past, lots, air, him]) x.online(true); beat = setInterval(() => { s.send('ping'); clearTimeout(dead); dead = setTimeout(() => s.close(), 10000); }, 40000); };
  s.onmessage = e => { if (e.data === 'pong') return clearTimeout(dead); const m = JSON.parse(e.data); if (m.type === 'cast') return air.take(m); if (m.type === 'archive') { if (past.ready) later('archive'); return; } if (m.type === 'race') { wire.race(m); him.race(m.race); if (now?.date === m.race.date) { now.races = [...now.races.filter(r => r.id !== m.race.id), m.race]; hall(); } lots.told([m.day]); newest([m.race]); moment.race(m.race); } if (m.type === 'draw') { him.changed(); setTimeout(getNews, 1500 + Math.random() * 3000); if (lots.ready) later('draw'); return; } if (m.type === 'day') { level(m); lots.told(m.days); } if (m.type === 'day' && !asks) { hall(m); wire.take(m); newest(m.races); moment.day(m.races); } if (m.type === 'day' && want.date && m.date !== want.date) return; if (m.type === 'day') trial.hidden = m.open; page.take(m); };
  s.onclose = () => { if (s !== ws) return; clearInterval(beat); clearTimeout(dead); for (const x of [page, past, lots, air, him]) x.online(false); setTimeout(() => { if (ws.readyState !== 1) { load().catch(() => {}); getNews(); } }, Math.random() * 4000); poll = setTimeout(connect, (closed ? 60000 : wait) * (0.5 + Math.random())); wait = Math.min(wait * 2, 30000); };
}
addEventListener('popstate', route);
// A new day in Doha: the line turns over by itself.
let date = qatarDay(); setInterval(() => { if (qatarDay() !== date && !closed) { date = qatarDay(); setTimeout(getNews, 1000 + Math.random() * 5000); } }, 15000);
// A phone that was asleep may hold a dead socket, even one that still looks open: after half a minute away the present state is asked for at once.
let left = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) { left = Date.now(); return; } if (left && Date.now() - left > 30000) { getNews(); if (!rooms[0].hidden) load().catch(() => {}); } if (ws.readyState > 1) { wait = 1000; connect(); } });
// The pull of a finger. The results come by themselves anyway, so within ten seconds of the last one the server is not asked again. When the site itself was published anew, the page opens again with it.
const edition = () => fetch('/version.txt', { cache: 'no-store' }).then(r => r.text()).then(x => /^[0-9a-f]{16}$/.test(x) ? x : '').catch(() => ''); const mark = document.querySelector('meta[name=edition]')?.content; let last = -1e9;
async function refresh() {
  if (performance.now() - last < 10000 && navigator.onLine) return; const [x, now] = await Promise.all([get('/api/day'), edition()]); last = performance.now(); if (mark && now && now !== mark && await reopen()) return new Promise(() => {});
  if (closed) return; wire.take(x); newest(x.races); if (ws.readyState > 1) { wait = 1000; connect(); }
  await (!rooms[4].hidden ? him.again() : !rooms[0].hidden ? load() : !rooms[1].hidden ? getPast() : !rooms[2].hidden ? getDraw() : getCast());
}
// A new version of the site comes by itself to a page left open. It waits for a quiet moment, so nobody loses what he is typing, reading or watching, and comes at once to a page looked at again after being away.
let still = performance.now(), due = 0; for (const x of ['touchstart', 'pointerdown', 'keydown', 'scroll']) addEventListener(x, () => { still = performance.now(); }, { passive: true, capture: true });
const busy = () => /^\/live\b/.test(location.pathname) || document.querySelector('dialog[open]') || [...document.querySelectorAll('input')].some(x => x.value && x.type !== 'hidden' && x.offsetParent) || /^(INPUT|TEXTAREA|IFRAME)$/.test(document.activeElement?.tagName);
const renew = quiet => { clearTimeout(due); if (busy() || !document.hidden && performance.now() - still < quiet) { due = setTimeout(renew, 5000, 15000); return; } try { if (Date.now() - (sessionStorage.getItem('renewed') || 0) < 120000) return; sessionStorage.setItem('renewed', Date.now()); } catch { return; } reopen(); };
const check = async quiet => { if (!mark || !navigator.onLine) return; const now = await edition(); if (now && now !== mark) renew(quiet); };
setInterval(() => check(15000), 240000 + Math.random() * 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(0); });
route(); getNews(); connect(); phone(); opened(path => path === location.pathname ? route() : go(path, true)); swipe(app, go); fresh = pull(app, refresh);
// Once the first page stands, the others are brought in quietly, so that a touch of the menu opens them at once.
const idle = window.requestIdleCallback || (f => setTimeout(f, 600)); setTimeout(() => idle(() => { if (closed) return; if (!lots.ready) getDraw(); if (!past.ready) getPast(); }), 1500);
myTurn(app, () => { if (tab(location.pathname)) { history.pushState(null, '', '/'); route(); } lots.ask(); });
