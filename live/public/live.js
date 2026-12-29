// Keeps the public page connected: a socket, and plain requests while the socket is not available.
import { board } from './board.js';
import { archive } from './archive.js';
const place = () => { const m = location.pathname.match(/^\/(\d{4})(?:\/(\d\d-\d\d))?\/?$/); return { date: m?.[2] ? `${m[1]}-${m[2]}` : null, year: m && !m[2] ? m[1] : null }; };
const app = document.getElementById('app'), rooms = ['live', 'past'].map(() => app.appendChild(document.createElement('div')));
// `turn`: a link of the main menu, which also changes the page being shown.
const go = (path, turn) => { history.pushState(null, '', path); if (turn) { route(); scrollTo(0, 0); } };
const page = board(rooms[0], { go }), past = archive(rooms[1], { go });
const getPast = () => fetch('/api/archive').then(r => r.json()).then(x => past.take(x)).catch(() => {});
function route() {
  const m = location.pathname.match(/^\/(champions|stats)(?:\/(\d{4}))?\/?$/); rooms[0].hidden = !!m; rooms[1].hidden = !m;
  if (m) { if (!past.ready) getPast(); past.show(m[1], m[2]); } else { want = place(); page.whole(!!want.year); load().catch(() => {}); }
}
let want = place(), ws, wait = 1000, beat, dead, poll, asked = 0;
const query = () => want.date ? `?d=${want.date}` : want.year ? `?d=${want.year}` : '';
async function load() { const n = ++asked, r = await fetch('/api/day' + query()); if (!r.ok) throw new Error(r.status); const m = await r.json(); if (n === asked) page.take(m); }
page.load = (date, year) => { want = { date, year }; load().catch(() => {}); };
function connect() {
  clearTimeout(poll); clearInterval(beat); const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws${query()}`);
  s.onopen = () => { wait = 1000; page.online(true); past.online(true); beat = setInterval(() => { s.send('ping'); clearTimeout(dead); dead = setTimeout(() => s.close(), 10000); }, 40000); };
  s.onmessage = e => { if (e.data === 'pong') return clearTimeout(dead); const m = JSON.parse(e.data); if (m.type === 'archive') { if (past.ready) setTimeout(getPast, Math.random() * 3000); return; } if (m.type === 'day' && want.date && m.date !== want.date) return; page.take(m); };
  s.onclose = () => { if (s !== ws) return; clearInterval(beat); clearTimeout(dead); page.online(false); past.online(false); load().catch(() => {}); poll = setTimeout(connect, wait * (0.5 + Math.random())); wait = Math.min(wait * 2, 30000); };
}
addEventListener('popstate', route);
// A phone that was asleep may hold a dead socket.
document.addEventListener('visibilitychange', () => { if (!document.hidden && ws.readyState > 1) { wait = 1000; connect(); } });
route(); connect();
