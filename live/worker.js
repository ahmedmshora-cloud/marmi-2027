// marmi.live: serves the pages, keeps the results in one durable object, and sends every published result to all open pages at once.
import { DurableObject } from 'cloudflare:workers';
import { near } from './near.js';
import { putTitle, dropTitle, emptySeason, checkYear, groupOf } from './public/seasons.js';
import { calendar } from './public/calendar.js';
import { Team } from './team.js';
import { moved } from './moved.js';
import { Crowd } from './crowd.js';
import { CODE, personOf } from './public/person.js';
import { writes } from '../admin/crew.js';
import { castOf, enter, close, approve, publicRace, publicDraw, waiting, order, number, summary, qatarDay, startDay, seat, repeats, delays, Wrong } from './public/core.js';

const JSON_HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }, given = x => new Response(x.body, { headers: JSON_HEAD });
const json = (x, status = 200, headers = {}) => new Response(JSON.stringify(x), { status, headers: { ...JSON_HEAD, ...headers } });
const DATA = new Set(['/api/title', '/api/season', '/api/file', '/api/program', '/api/view/key']);
const DAY = /^\d{4}-\d\d-\d\d$/;

// Reads no more than it was told to, whatever the sender claims, so that a stranger cannot fill the memory of the server.
async function short(request, most) {
  const parts = []; let n = 0; for await (const x of request.body || []) { n += x.byteLength; if (n > most) throw new Wrong('الطلب أكبر من المسموح'); parts.push(x); }
  const all = new Uint8Array(n); let at = 0; for (const x of parts) { all.set(x, at); at += x.byteLength; } return JSON.parse(new TextDecoder().decode(all));
}
// One home is one visitor: an IPv6 network counts as a single address.
const home = ip => ip.includes(':') ? ip.replace(/^::/, '0::').split('::')[0].split(':').slice(0, 4).join(':') : ip;

// The working team has an object of its own, away from the crowd of the public pages (team.js).
const TEAM = /^\/api\/(team\/|work$)/;
// So has whoever asked to be told (crowd.js).
const CROWD = '/api/crowd';
const copies = near();
// The page of one participant, with his name in the lines a message shows beside the link. While the site is closed the object gives no name, and the lines stay as they are.
async function sheet(url, request, env) {
  const code = url.pathname.match(/^\/f\/([0-9a-z]{7})\/?$/)?.[1], page = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers })); if (!code || page.status !== 200) return page;
  const x = await env.BOARD.get(env.BOARD.idFromName('marmi')).fetch(`https://marmi.live/api/person?c=${code}`).then(r => r.ok ? r.json() : null).catch(() => null); if (!x?.name) return page;
  const title = `${x.name} في مرمي ${x.races[0].date.slice(0, 4)}`, about = 'المواعيد والترتيب والنتائج لحظة إعلانها', put = (k, v) => ({ element(e) { e.setAttribute(k, v); } });
  const own = new Response(page.body, page); own.headers.delete('etag');
  return new HTMLRewriter().on('title', { element(e) { e.setInnerContent(title); } }).on('meta[property="og:title"]', put('content', title)).on('meta[property="og:description"],meta[name=description]', put('content', about)).on('meta[property="og:url"]', put('content', `https://marmi.live/f/${code}`)).transform(own);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (TEAM.test(url.pathname)) return env.BOARD.get(env.BOARD.idFromName('team')).fetch(request);
    if (url.pathname === CROWD) return env.BOARD.get(env.BOARD.idFromName('crowd')).fetch(request);
    if (url.pathname === '/ws' || url.pathname.startsWith('/api/')) { const board = () => env.BOARD.get(env.BOARD.idFromName('marmi')).fetch(request); return url.pathname === '/ws' ? board() : copies(request, board); }
    if (url.pathname.startsWith('/f/') && request.method === 'GET') return sheet(url, request, env);
    return env.ASSETS.fetch(request);
  },
};

const bytes = s => new TextEncoder().encode(s), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
// A short mark of a text, to tell whether a page holds the present one.
const markOf = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const marked = x => { const mark = markOf(JSON.stringify(x)); return { mark, body: bytes(JSON.stringify({ ...x, mark })) }; };
const sign = async (key, text) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', bytes(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), bytes(text)));
const equal = async (key, a, b) => await sign(key, a) === await sign(key, b);

export class Board extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const sql = ctx.storage.sql;
    // What every visitor asks for is made once and kept in memory. Any write empties it before the write is over, so nobody is ever handed an old result.
    this.kept = new Map(); this.sql = { exec: (q, ...a) => { if (!/^\s*SELECT/i.test(q) && !/ (tries|copies)\b/.test(q)) this.kept.clear(); return sql.exec(q, ...a); } };
    this.sql.exec('CREATE TABLE IF NOT EXISTS races (id TEXT PRIMARY KEY, date TEXT, doc TEXT); CREATE INDEX IF NOT EXISTS by_date ON races (date); CREATE TABLE IF NOT EXISTS events (date TEXT, period TEXT, title TEXT); CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS tries (ip TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS copies (k TEXT PRIMARY KEY, sha TEXT, at TEXT, box TEXT); CREATE TABLE IF NOT EXISTS seasons (year TEXT PRIMARY KEY, doc TEXT)');
    // The key that signs the logins is made here once and never leaves.
    this.sql.exec("INSERT OR IGNORE INTO meta VALUES ('key', ?)", crypto.randomUUID() + crypto.randomUUID()); this.key = this.sql.exec("SELECT v FROM meta WHERE k = 'key'").one().v;
    // Groups that were over before the birds had numbers.
    for (const r of this.hadad(qatarDay().slice(0, 4)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order(a, b))) if (this.number(r)) this.save(r);
    // Answered without waking the object, so quiet hours cost nothing.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  crew() { return this.team ||= new Team(this.ctx.storage.sql, x => this.helper(x), home, { wake: at => this.ctx.storage.setAlarm(at) }); }
  get board() { return this.env.BOARD.get(this.env.BOARD.idFromName('marmi')); }
  mob() { return this.many ||= new Crowd(this.ctx.storage.sql, { home, ask: p => this.board.fetch('https://marmi.live' + p).then(r => r.ok ? r.json() : null).catch(() => null), wake: at => this.ctx.storage.setAlarm(at) }); }
  // Called from the results object alone, and never from outside.
  async told(x) { await this.mob().told(x); }
  // Called from the results object too.
  async news(list) { await this.crew().news(list); }
  // A group was closed, approved or corrected, or the draw changed. Nobody waits for it, and a failure here stops nothing.
  spread(x = {}) { this.ctx.waitUntil(this.env.BOARD.get(this.env.BOARD.idFromName('crowd')).told(x).catch(e => console.warn(e))); }
  // Only the objects of the team and of the crowd ask to be woken, for their notices (push.js).
  async alarm() { if (this.sql.exec("SELECT 1 AS x FROM sqlite_master WHERE name = 'phones'").toArray().length) await this.mob().ring(); else await this.crew().ring(); }
  memo(k, make) { if (!this.kept.has(k)) { if (this.kept.size > 200) this.kept.clear(); this.kept.set(k, make()); } return this.kept.get(k); }
  // The same answer as text for a socket and as bytes for a request.
  ready(k, make) { return this.memo(k, () => { const text = JSON.stringify(make()); return { text, body: bytes(text) }; }); }
  day(date) { return this.ready(`day ${qatarDay()} ${date || ''}`, () => this.view(date)); }
  races(date) { return this.sql.exec('SELECT doc FROM races WHERE date = ?', date).toArray().map(x => JSON.parse(x.doc)).sort(order); }
  race(id) { const x = this.sql.exec('SELECT doc FROM races WHERE id = ?', id).toArray()[0]; if (!x) throw new Wrong('المجموعة غير موجودة'); return JSON.parse(x.doc); }
  hadad(year) { return this.sql.exec("SELECT doc FROM races WHERE date LIKE ? AND json_extract(doc, '$.kind') = 'hadad'", `${year}-%`).toArray().map(x => JSON.parse(x.doc)); }
  number(r) { return r.kind === 'hadad' && r.pubDone && number(r, Math.max(0, ...this.hadad(r.date.slice(0, 4)).filter(x => x.id !== r.id).flatMap(x => Object.values(x.no || {})))); }
  save(r) { this.number(r); this.sql.exec('INSERT OR REPLACE INTO races (id, date, doc) VALUES (?, ?, ?)', r.id, r.date, JSON.stringify(r)); }
  events(date) { return this.sql.exec('SELECT period, title FROM events WHERE date = ?', date).toArray(); }
  // Direct unless the committee head's approval was asked for.
  get direct() { return this.sql.exec("SELECT v FROM meta WHERE k = 'mode'").toArray()[0]?.v !== 'approve'; }
  // Closed until the head opens it: without a code nothing but the empty page is served.
  get open() { return this.memo('open', () => this.sql.exec("SELECT v FROM meta WHERE k = 'open'").toArray()[0]?.v === 'yes'); }
  // The broadcast of the festival: a link, and whether it is on.
  get cast() { const x = this.sql.exec("SELECT v FROM meta WHERE k = 'cast'").toArray()[0]; return x ? JSON.parse(x.v) : { on: false, link: '' }; }
  days(year) { return this.sql.exec('SELECT date FROM races WHERE date LIKE ?1 UNION SELECT date FROM events WHERE date LIKE ?1 ORDER BY date', `${year}-%`).toArray().map(({ date }) => summary(date, this.races(date), this.events(date).map(e => e.title))); }
  years() { return this.sql.exec('SELECT DISTINCT substr(date, 1, 4) AS y FROM races ORDER BY y DESC').toArray().map(x => x.y); }
  view(date) {
    const today = qatarDay(), years = this.years(), year = date?.slice(0, 4) || (years.includes(today.slice(0, 4)) ? today.slice(0, 4) : years[0] || today.slice(0, 4)), days = this.days(year);
    const day = DAY.test(date || '') ? date : startDay(days, today);
    return { type: 'day', marks: { draw: this.lots.mark, archive: this.past.mark }, open: this.open, today, years, year, days, date: day, races: this.races(day).map(publicRace), events: this.events(day), twice: repeats(this.memo('turns', () => this.draw().races)), late: delays(this.memo('turns', () => this.draw().races)) };
  }
  // The draw of the newest year. Kept in memory until a new one arrives, since every visitor asks for the same.
  draw() { const year = this.years()[0] || ''; return { year, events: this.sql.exec('SELECT date, period, title FROM events WHERE date LIKE ? ORDER BY date', `${year}-%`).toArray(), races: publicDraw(this.sql.exec('SELECT doc FROM races WHERE date LIKE ?', `${year}-%`).toArray().map(x => JSON.parse(x.doc))) }; }
  // One participant, out of what the public sees of the year.
  person(code) { const d = this.memo('turns all', () => { const x = this.draw(); return { races: x.races, told: new Map(this.sql.exec('SELECT doc FROM races WHERE date LIKE ?', `${x.year}-%`).toArray().map(y => publicRace(JSON.parse(y.doc))).map(r => [r.id, r])) }; }); return personOf(d.races, d.told, code); }
  // Both carry their mark. It also goes out with every day, so a page that slept through a change learns of it when it wakes.
  get lots() { return this.drawn ||= marked(this.draw()); }
  get past() { return this.memo('archive', () => marked(this.archive())); }
  checkSeason(s) { checkYear(s.year); if (!Array.isArray(s.titles) || !s.reg) throw new Wrong('ملف السنة غير صحيح'); }
  season(year) { const x = this.sql.exec('SELECT doc FROM seasons WHERE year = ?', year).toArray()[0]; return x ? JSON.parse(x.doc) : emptySeason(year); }
  keep(s) { this.sql.exec('INSERT OR REPLACE INTO seasons VALUES (?, ?)', s.year, JSON.stringify(s)); this.stale(); }
  // The recorded years, with every final that closed on the live board. What was recorded by hand wins.
  archive() {
    const years = new Set([...this.sql.exec('SELECT year FROM seasons').toArray().map(x => x.year), ...this.years()]);
    return { seasons: [...years].sort().reverse().map(y => {
      const s = this.season(y), has = new Set(s.titles.map(t => t.comp)), ends = this.sql.exec("SELECT doc FROM races WHERE date LIKE ? AND json_extract(doc, '$.stage') = 'final'", `${y}-%`).toArray().map(x => publicRace(JSON.parse(x.doc))).filter(r => r.done && !has.has(r.comp));
      for (const r of ends) { const rows = r.rows.filter(x => x.w || x.place <= 3).map(x => ({ w: x.w || x.place, name: x.name, v: r.kind === 'dawo' ? x.t : '', ring: x.ring })).slice(0, 3); if (rows.length) s.titles.push({ comp: r.comp, group: groupOf(r.comp), unit: rows[0].v ? 's' : '', rows }); }
      // Until the final has its winners, everyone who reached it, group by group as each one closes.
      if (!s.cars?.length && !s.qualifiers?.length) {
        const all = this.hadad(y).map(publicRace).filter(r => r.stage !== 'final' && r.done && r.rows.some(x => x.q)).sort((a, b) => a.group - b.group);
        if (all.length) { s.through = all.map(r => ({ group: r.group, date: r.date, rows: r.rows.filter(x => x.q).sort((a, b) => seat(a.n) - seat(b.n)).map(x => ({ n: x.n, no: x.no, name: x.name })) })); s.last = this.draw().events.find(e => e.date.startsWith(y) && /نهائي هدد/.test(e.title))?.date || ''; }
      }
      return s;
    }) };
  }
  stale() { for (const ws of this.ctx.getWebSockets()) try { ws.send('{"type":"archive"}'); } catch { /* already gone */ } }
  tell(race) {
    if (race.pubDone) this.spread({ id: race.id, date: race.date });
    const text = JSON.stringify({ type: 'race', race: publicRace(race), day: summary(race.date, this.races(race.date), this.events(race.date).map(e => e.title)) });
    for (const ws of this.ctx.getWebSockets()) try { ws.send(text); } catch { /* already gone */ }
  }

  async token(role, until) { return `${role}.${until}.${await sign(this.key + (role === 'head' ? this.env.HEAD_CODE : this.env.ENTRY_CODE), `${role}.${until}`)}`; }
  async role(request) {
    const t = (request.headers.get('cookie') || '').match(/(?:^|;\s*)marmi=([\w.]+)/)?.[1], [role, until] = (t || '').split('.');
    return ['entry', 'head'].includes(role) && +until > Date.now() && await equal(this.key, t, await this.token(role, until)) ? role : null;
  }
  // The committee's assistant sends corrections with its own key: names, draws and results only, never opening, wiping, approving or the publishing mode.
  async helper(request) {
    // A phone adds spaces and forgets the word Bearer: neither is part of the key. Returns '' when the key is right, or what to fix.
    const bare = x => (x || '').trim().replace(/^(Bearer\s+)+/i, '').trim(), key = bare(this.env.DATA_KEY), t = bare(request.headers.get('authorization'));
    return !t ? 'سجّل الدخول أولًا' : !key ? 'DATA_KEY غير مضبوط على الخادم' : key.length < 24 ? 'DATA_KEY أقصر من 24 حرفًا' : await equal(this.key, t, key) ? '' : 'مفتاح البيانات غير مطابق';
  }
  async login(request, code) {
    const { HEAD_CODE, ENTRY_CODE } = this.env, SESSION_KEY = this.key; if (!HEAD_CODE || !ENTRY_CODE || HEAD_CODE === ENTRY_CODE) return json({ error: 'الرموز لم تُضبط على الخادم بعد' }, 503);
    const ip = home(request.headers.get('cf-connecting-ip') || '-'), since = Date.now() - 15 * 60e3; this.sql.exec('DELETE FROM tries WHERE at < ?', since);
    if (this.sql.exec('SELECT count(*) AS n FROM tries WHERE ip = ?', ip).one().n >= 8) return json({ error: 'محاولات كثيرة. جرّب بعد ربع ساعة' }, 429);
    // Counted before the code is compared, so that many guesses sent at the same moment are not let through together.
    this.sql.exec('INSERT INTO tries VALUES (?, ?)', ip, Date.now());
    const given = String(code || ''), role = await equal(SESSION_KEY, given, HEAD_CODE) ? 'head' : await equal(SESSION_KEY, given, ENTRY_CODE) ? 'entry' : null;
    if (!role) return json({ error: 'الرمز غير صحيح' }, 401);
    this.sql.exec('DELETE FROM tries WHERE rowid = (SELECT max(rowid) FROM tries WHERE ip = ?)', ip);
    return json({ role }, 200, { 'set-cookie': `marmi=${await this.token(role, Date.now() + 40 * 864e5)}; Path=/; Max-Age=${40 * 86400}; HttpOnly; Secure; SameSite=Strict` });
  }

  // The sealed copy the two viewing accounts of the admin site read (admin/veil.js). Anyone may fetch it and nobody here can open it. Only a device that holds the committee's own key may replace it, and the server keeps no more than the mark of that key.
  async copy(request, url) {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' }, say = (x, status) => json(x, status, cors), now = this.sql.exec("SELECT sha, at, box FROM copies WHERE k = 'view'").toArray()[0];
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method === 'GET') return say(!now ? { sha: '' } : now.sha === url.searchParams.get('have') ? { sha: now.sha, at: now.at } : { sha: now.sha, at: now.at, box: JSON.parse(now.box) });
    if (request.method !== 'POST') return say({ error: 'post only' }, 405);
    const mark = this.sql.exec("SELECT v FROM meta WHERE k = 'viewkey'").toArray()[0]?.v, given = (request.headers.get('x-marmi-key') || request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    // A member of the team who may write leaves the copy too. The object of the team says who that is.
    const member = async () => { const r = await this.env.BOARD.get(this.env.BOARD.idFromName('team')).fetch('https://marmi.live/api/team/me', { headers: { authorization: `Bearer ${given}` } }); return r.ok && writes((await r.json()).may); };
    if (!given || !(mark && await equal(this.key, hex(await crypto.subtle.digest('SHA-256', bytes(given))), mark)) && !await member()) return say({ error: 'not allowed' }, 401);
    const x = await short(request, 1.9e6).catch(() => null), box = x?.box; if (!x || typeof x.sha !== 'string' || !/^[\w-]{1,80}$/.test(x.sha) || typeof box?.iv !== 'string' || typeof box.box !== 'string') return say({ error: 'bad copy' }, 400);
    // Two devices at once: the later one looks again.
    if ((this.sql.exec("SELECT sha FROM copies WHERE k = 'view'").toArray()[0]?.sha || '') !== (x.was || '')) return say({ error: 'changed' }, 409);
    this.sql.exec("INSERT OR REPLACE INTO copies VALUES ('view', ?, ?, ?)", x.sha, new Date().toISOString(), JSON.stringify({ iv: box.iv, box: box.box })); return say({ sha: x.sha });
  }

  async fetch(request) {
    const url = new URL(request.url), at = url.pathname, date = url.searchParams.get('d');
    if (TEAM.test(at)) return this.crew().fetch(request);
    if (at === CROWD) return this.mob().fetch(request);
    if (at === '/api/view') return this.copy(request, url);
    const free = at === '/ws' || request.method === 'GET' && ['/api/day', '/api/archive', '/api/draw', '/api/cast', '/api/calendar', '/api/person'].includes(at);
    if (free && !this.open && !await this.role(request)) return json({ error: 'الموقع مغلق حاليًا', closed: true }, 403);
    if (at === '/ws') {
      if (request.headers.get('upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.send(this.day(date).text);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (at === '/api/day' && request.method === 'GET') return given(this.day(date));
    if (at === '/api/archive' && request.method === 'GET') return given(this.past);
    if (at === '/api/draw' && request.method === 'GET') return given(this.lots);
    if (at === '/api/cast' && request.method === 'GET') return given(this.ready('cast', () => this.cast));
    if (at === '/api/person' && request.method === 'GET') { const c = url.searchParams.get('c') || ''; return CODE.test(c) ? given(this.ready('person ' + c, () => this.person(c) || {})) : json({}); }
    if (at === '/api/calendar' && request.method === 'GET') { const text = calendar(this.memo('turns', () => this.draw().races), (url.searchParams.get('name') || '').slice(0, 120)); return text ? new Response(text, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="marmi.ics"', 'cache-control': 'no-store' } }) : json({ error: 'لا يوجد موعد قادم بهذا الاسم' }, 404); }
    try {
      if (request.method !== 'GET' && !(request.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'json only' }, 415);
      if (at === '/api/login') return request.method === 'POST' ? await this.login(request, (await short(request, 2000))?.code) : json({ error: 'post only' }, 405);
      // Nothing changes by opening an address: every step but reading the desk must be sent.
      if (request.method !== 'POST' && at !== '/api/desk') return json({ error: 'post only' }, 405);
      let role = await this.role(request); if (!role) { const wrong = await this.helper(request); if (wrong) return json({ error: wrong }, 401); role = 'data'; }
      const body = request.method === 'GET' ? {} : await short(request, 20e6);
      const head = role === 'head', now = new Date().toISOString(), how = { direct: this.direct, at: now }, full = r => ({ role, direct: this.direct, race: r });
      if (at === '/api/desk') { const v = this.view(date); return json({ role, open: this.open, direct: this.direct, cast: this.cast, today: v.today, date: v.date, days: v.days, races: this.races(v.date) }); }
      if (at === '/api/enter') { const r = enter(this.race(body.id), body, how); this.save(r); if (how.direct) this.tell(r); return json(full(r)); }
      if (at === '/api/close') { const r = close(this.race(body.id), body.done, how); this.save(r); if (how.direct) { this.tell(r); this.stale(); } return json(full(r)); }
      if (!head && !(role === 'data' && DATA.has(at))) return json({ error: 'هذه الخطوة لرئيس اللجنة' }, 403);
      if (at === '/api/approve') { const r = this.race(body.id); if (waiting(r)) { approve(r, now); this.save(r); this.tell(r); this.stale(); } return json(full(r)); }
      if (at === '/api/mode') { this.sql.exec("INSERT OR REPLACE INTO meta VALUES ('mode', ?)", body.direct ? 'direct' : 'approve'); return json({ role, direct: this.direct }); }
      if (at === '/api/title') { const s = this.season(checkYear(body.year)); this.keep(body.drop ? dropTitle(s, body.drop) : putTitle(s, body.title || {}, body.was)); return json(this.archive()); }
      // A prepared file: the draw of a year, or the recorded years.
      if (at === '/api/file') {
        const { races, seasons } = body, said = []; let kept = []; if (!Array.isArray(races) && !Array.isArray(seasons)) throw new Wrong('الملف غير معروف');
        for (const x of seasons || []) this.checkSeason(x);
        if (races) { const x = this.program(body); kept = x.kept; said.push(`القرعة: ${x.races} مجموعة`); }
        for (const x of seasons || []) this.keep({ ...x, year: String(x.year) }); if (seasons) said.push(`نتائج السنوات: ${seasons.length}`);
        return json({ said: `رُفع الملف. ${said.join('، ')}`, kept });
      }
      if (at === '/api/season') { this.checkSeason(body); this.keep({ ...body, year: String(body.year) }); return json(this.archive()); }
      if (at === '/api/open') {
        this.sql.exec("INSERT OR REPLACE INTO meta VALUES ('open', ?)", body.open === true ? 'yes' : 'no');
        // Everyone connects again, and only those who may see the pages get back in.
        for (const ws of this.ctx.getWebSockets()) try { ws.close(1012, 'again'); } catch { /* already gone */ }
        return json({ open: this.open });
      }
      if (at === '/api/reset') {
        if (this.open) return json({ error: 'المسح متاح فقط والموقع مغلق' }, 400); checkYear(body.year);
        for (const x of this.sql.exec('SELECT doc FROM races WHERE date LIKE ?', `${body.year}-%`).toArray()) this.save({ ...JSON.parse(x.doc), marks: {}, pub: {}, no: {}, done: false, pubDone: false, at: '' });
        for (const ws of this.ctx.getWebSockets()) try { ws.close(1012, 'again'); } catch { /* already gone */ }
        return json({ said: 'مُسحت نتائج التجربة' });
      }
      if (at === '/api/cast') {
        const link = String(body.link || '').trim().slice(0, 500), on = body.on === true; if ((on || link) && !castOf(link)) throw new Wrong('الرابط غير صحيح. انسخ رابط البث كاملًا، ويبدأ بـ https');
        this.sql.exec("INSERT OR REPLACE INTO meta VALUES ('cast', ?)", JSON.stringify({ on, link })); for (const ws of this.ctx.getWebSockets()) try { ws.send(JSON.stringify({ type: 'cast', on, link })); } catch { /* already gone */ }
        return json({ cast: this.cast });
      }
      if (at === '/api/view/key') { if (!/^[0-9a-f]{64}$/.test(body.hash)) throw new Wrong('العلامة غير صحيحة'); this.sql.exec("INSERT OR REPLACE INTO meta VALUES ('viewkey', ?)", body.hash); return json({ said: 'ok' }); }
      if (at === '/api/program') return json(this.program(body));
      return json({ error: 'not found' }, 404);
    } catch (e) { if (e instanceof Wrong) return json({ error: e.message }, 400); if (e instanceof SyntaxError) return json({ error: 'bad json' }, 400); throw e; }
  }
  // A new draw for one year. Results follow the bird, not its number, and a group or a bird with results is never dropped.
  // Admin is told of every group that was put off, or that has a new day (moved.js). Nobody waits for it, and a failure here stops nothing.
  program(x) { const all = () => this.sql.exec('SELECT doc FROM races WHERE date LIKE ?', `${/^\d{4}$/.test(x.year) ? x.year : ''}-%`).toArray().map(y => JSON.parse(y.doc)), before = all(), done = this.place(x), news = moved(before, all(), qatarDay()); if (news.length) this.ctx.waitUntil(this.env.BOARD.get(this.env.BOARD.idFromName('team')).news(news).catch(e => console.warn(e))); this.drawn = null; this.spread(); for (const ws of this.ctx.getWebSockets()) try { ws.send('{"type":"draw"}'); } catch { /* already gone */ } return done; }
  place({ year, races, events = [] }) {
    if (!/^\d{4}$/.test(year) || !Array.isArray(races) || races.some(r => !r.id || !DAY.test(r.date) || !r.date.startsWith(year) || !Array.isArray(r.entries))) throw new Wrong('ملف البرنامج غير صحيح');
    return this.ctx.storage.transactionSync(() => {
      const old = new Map(this.sql.exec('SELECT doc FROM races WHERE date LIKE ?', `${year}-%`).toArray().map(x => { const r = JSON.parse(x.doc); return [r.id, r]; })), kept = [];
      for (const r of races) {
        const was = old.get(r.id); old.delete(r.id); const has = new Set(r.entries.map(e => e.k)), lost = (was?.entries || []).filter(e => !has.has(e.k) && (was.marks[e.k] || was.pub[e.k]));
        if (lost.length) kept.push(...lost.map(e => `${r.comp} ${r.group}: ${e.name}`));
        this.save({ ...r, entries: [...r.entries, ...lost], marks: was?.marks || {}, pub: was?.pub || {}, no: was?.no || {}, done: was?.done || false, pubDone: was?.pubDone || false, at: was?.at || '' });
      }
      for (const r of old.values()) if (Object.keys(r.marks).length || Object.keys(r.pub).length) kept.push(`${r.comp} ${r.group}`); else this.sql.exec('DELETE FROM races WHERE id = ?', r.id);
      this.sql.exec('DELETE FROM events WHERE date LIKE ?', `${year}-%`); for (const e of events) this.sql.exec('INSERT INTO events VALUES (?, ?, ?)', e.date, e.period, e.title);
      return { races: races.length, kept };
    });
  }
  webSocketMessage() {}
  webSocketClose(ws) { try { ws.close(); } catch { /* closed */ } }
}
