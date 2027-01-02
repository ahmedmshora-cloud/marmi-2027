// The notices of the public site: whoever asks for them is told of his turn the evening before and an hour before, of his result once it is announced, and of the date of a bird that runs again.
// It lives in a durable object of its own. It knows only what the public sees: it asks the results object the same questions a visitor asks, so what waits for approval never reaches it, and while the site is closed nothing is sent.
// Of a device it keeps the address the phone gave, and marks of the names it follows. No name is written here.
import { fits, newKeys, push } from './push.js';
import { again, startOf } from './public/core.js';
import { codeFor } from './public/person.js';

const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, say = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: HEAD });
const HOUR = 36e5, MANY = 40, MOST = 30000, NAMES = 8, CALM = 120e3, TELLS = ['eve', 'day', 'result', 'again'];
const dayOf = t => new Date(t + 3 * HOUR).toISOString().slice(0, 10), evening = date => Date.parse(`${date}T20:00:00+03:00`) - 24 * HOUR;
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], dayName = d => DAYS[new Date(d + 'T12:00:00Z').getUTCDay()], dayText = d => `${+d.slice(8)}/${+d.slice(5, 7)}`;
const where = r => r.comp + (r.groups > 1 ? `، المجموعة ${r.group}` : ''), num = n => again(n) ? `${parseInt(n)} مكرر` : n, places = ns => (ns.length === 1 ? 'الترتيب ' : 'الترتيب: ') + ns.map(num).join('، ');
const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

// What one device is told. `mine`: the turns of the names it follows, [{ r, name, code, ns }].
export const words = {
  eve: mine => ({ title: mine.length === 1 ? `دورك غدًا: ${where(mine[0].r)}` : `لك ${mine.length === 2 ? 'دوران' : `${mine.length} أدوار`} غدًا`, body: mine.length === 1 ? `${mine[0].name}، ${places(mine[0].ns)}${mine[0].r.come ? `. التواجد ${mine[0].r.come}` : ''}` : mine.map(m => `${m.name}: ${where(m.r)}، ${places(m.ns)}${m.r.come ? `، ${m.r.come.replace(/^الساعة /, '')}` : ''}`).join('\n') }),
  day: mine => ({ title: `التواجد بعد ساعة: ${mine[0].r.comp}`, body: mine.map(m => `${m.name}: ${m.r.groups > 1 ? `المجموعة ${m.r.group}، ` : ''}${places(m.ns)}`).join('\n') }),
  again: mine => ({ title: 'موعد الإعادة', body: mine.map(m => `${m.name}: ${where(m.r)}، ${places(m.ns)}، ${dayName(m.r.date)} ${dayText(m.r.date)}${m.r.come ? `، التواجد ${m.r.come}` : ''}`).join('\n') }),
  // `rows`: the announced rows of each name. One that did not go through is told that the result is out, and no more.
  result: (r, mine) => {
    const good = mine.map(m => ({ ...m, won: m.rows.filter(x => x.w || x.place <= 3 && r.stage === 'final').sort((a, b) => (a.w || a.place) - (b.w || b.place))[0], q: m.rows.filter(x => x.q).length })), first = good.find(m => m.won) || good.find(m => m.q);
    if (!first) return { title: 'أُعلنت النتائج', body: `${where(r)}. شاهد نتيجة ${mine.map(m => m.name).join('، و')}` };
    return { title: first.won ? `مبروك المركز ${['', 'الأول', 'الثاني', 'الثالث'][first.won.w || first.won.place]}` : 'مبروك التأهل', body: `${where(r)}\n${good.filter(m => m.won || m.q).map(m => m.name + (m.won || m.q < 2 ? '' : `: ${m.q === 2 ? 'طيران متأهلان' : `${m.q} طيور متأهلة`}`)).join('\n')}` };
  },
};

export class Crowd {
  // `ask` puts a visitor's question to the results object and gives the answer, or null while the site is closed.
  constructor(sql, { ask, home = x => x, wake = () => {}, out } = {}) {
    this.sql = sql; this.ask = ask; this.home = home; this.wake = wake; this.out = out;
    sql.exec('CREATE TABLE IF NOT EXISTS phones (endpoint TEXT PRIMARY KEY, sub TEXT, tells TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS follows (code TEXT, endpoint TEXT, PRIMARY KEY (code, endpoint)) WITHOUT ROWID; CREATE INDEX IF NOT EXISTS by_phone ON follows (endpoint); CREATE TABLE IF NOT EXISTS mail (n INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT, text TEXT, due INTEGER, until INTEGER, tries INTEGER DEFAULT 0); CREATE INDEX IF NOT EXISTS by_due ON mail (due); CREATE TABLE IF NOT EXISTS said (k TEXT PRIMARY KEY, v TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS looks (k TEXT PRIMARY KEY, due INTEGER); CREATE TABLE IF NOT EXISTS knocks (who TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS notes (k TEXT PRIMARY KEY, v TEXT)');
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  note(k) { return JSON.parse(this.one('SELECT v FROM notes WHERE k = ?', k)?.v || 'null'); }
  write(k, v) { this.sql.exec('INSERT OR REPLACE INTO notes VALUES (?, ?)', k, JSON.stringify(v)); }
  async keys() { const x = this.note('keys'); if (x) return x; const made = await newKeys(); this.sql.exec("INSERT OR IGNORE INTO notes VALUES ('keys', ?)", JSON.stringify(made)); return this.note('keys'); }
  get size() { return this.one('SELECT count(*) AS n FROM phones').n; }

  async fetch(request) {
    const url = new URL(request.url), at = url.pathname;
    if (at === '/api/crowd' && request.method === 'GET') return say({ key: (await this.keys()).pub });
    if (at !== '/api/crowd' || request.method !== 'POST') return say({ error: 'not found' }, 404);
    if (!(request.headers.get('content-type') || '').startsWith('application/json')) return say({ error: 'json only' }, 415);
    let text = ''; const read = new TextDecoder(); for await (const b of request.body || []) { text += read.decode(b, { stream: true }); if (text.length > 6000) return say({ error: 'الطلب أكبر من المسموح' }, 400); }
    let x; try { x = JSON.parse(text); } catch { return say({ error: 'bad json' }, 400); }
    // A whole mobile network can stand behind one address, so the limit is wide.
    const now = Date.now(), who = this.home(request.headers.get('cf-connecting-ip') || '-'); this.sql.exec('DELETE FROM knocks WHERE at < ?', now - 600e3); if (this.one('SELECT count(*) AS n FROM knocks WHERE who = ?', who).n >= 300) return say({ error: 'طلبات كثيرة. جرّب بعد قليل' }, 429); this.sql.exec('INSERT INTO knocks VALUES (?, ?)', who, now);
    if (typeof x?.off === 'string') { this.forget(x.off); return say({ ok: true }); }
    if (!fits(x?.sub)) return say({ error: 'عنوان الإشعارات غير صحيح' }, 400);
    const names = (Array.isArray(x.names) ? x.names : []).filter(n => typeof n === 'string' && n.trim()).slice(0, NAMES), tells = TELLS.filter(k => x.tells?.[k] !== false), { endpoint, keys } = x.sub; if (!names.length || !tells.length) { this.forget(endpoint); return say({ ok: true, off: true }); }
    const had = this.one('SELECT 1 AS x FROM phones WHERE endpoint = ?', endpoint); if (!had && this.size >= MOST) return say({ error: 'اكتمل عدد الأجهزة. جرّب لاحقًا' }, 503);
    // The repeats already announced are news to nobody: the first device only marks them as told.
    if (!this.note('begun')) { const d = await this.ask('/api/draw'); if (!d) return say({ error: 'الموقع مغلق حاليًا' }, 403); this.repeats(d, now, true); this.write('begun', true); this.times(d, now); }
    this.sql.exec('INSERT OR REPLACE INTO phones VALUES (?, ?, ?, ?)', endpoint, JSON.stringify({ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }), JSON.stringify(tells), now); this.sql.exec('DELETE FROM follows WHERE endpoint = ?', endpoint); for (const c of new Set(names.map(codeFor))) this.sql.exec('INSERT OR IGNORE INTO follows VALUES (?, ?)', c, endpoint);
    await this.plan();
    if (x.test) { const sent = await push(await this.keys(), { endpoint, keys }, { title: 'إشعارات مرمي شغالة', body: 'يصلك موعدك ونتيجتك هنا.', tag: 'test', go: '/' }, 120, this.out); if (sent === null) this.forget(endpoint); if (!sent) return say({ error: 'لم يصل الإشعار لجوالك. حاول مرة ثانية' }, 502); }
    return say({ ok: true });
  }
  forget(endpoint) { for (const t of ['phones', 'follows', 'mail']) this.sql.exec(`DELETE FROM ${t} WHERE endpoint = ?`, endpoint); }

  // The results object says that something may have changed: a group (`id`, `date`) or the draw. It is looked at once the committee has paused, as the public sees it then.
  async told({ id, date }) { if (!this.size) return; this.sql.exec('INSERT OR REPLACE INTO looks VALUES (?, ?)', id ? `race ${date} ${id}` : 'draw', Date.now() + CALM); await this.plan(); }
  // The hours of the year at which somebody has to be told, out of the draw: the evening before each day, and an hour before each period's groups.
  times(draw, now) { const t = new Map(); for (const r of draw.races) if (!r.off) { t.set(`eve ${r.date}`, evening(r.date)); const s = +startOf(r); t.set(`day ${r.date} ${s}`, s - HOUR); } this.write('times', [...t].filter(([k, at]) => at > now - HOUR && !this.one('SELECT 1 AS x FROM said WHERE k = ?', k)).sort((a, b) => a[1] - b[1])); }
  async plan() {
    if (!this.size) return; const at = [this.one('SELECT min(due) AS t FROM mail').t, this.one('SELECT min(due) AS t FROM looks').t, this.note('times')?.[0]?.[1]].filter(Boolean); if (at.length) await this.wake(Math.max(Date.now() + 1000, Math.min(...at)));
  }
  // Who follows the names of these rows: for each device its own turns, of the kind it asked to be told.
  followers(kind, races) {
    const by = new Map(), all = new Map(); for (const r of races) for (const x of r.rows) { const code = codeFor(x.name); if (!by.has(code)) by.set(code, new Map()); const m = by.get(code); if (!m.has(r)) m.set(r, { r, name: x.name, code, ns: [], rows: [] }); m.get(r).ns.push(x.n); }
    for (const [code, m] of by) for (const { endpoint, tells } of this.sql.exec('SELECT f.endpoint, p.tells FROM follows f JOIN phones p ON p.endpoint = f.endpoint WHERE f.code = ?', code).toArray()) if (JSON.parse(tells).includes(kind)) { if (!all.has(endpoint)) all.set(endpoint, []); all.get(endpoint).push(...m.values()); }
    for (const l of all.values()) l.sort((a, b) => startOf(a.r) - startOf(b.r) || a.r.group - b.r.group); return all;
  }
  mail(endpoint, m, mine, tag, until) { const codes = new Set(mine.map(x => x.code)); this.sql.exec('INSERT INTO mail (endpoint, text, due, until) VALUES (?, ?, ?, ?)', endpoint, JSON.stringify({ title: cut(m.title, 90), body: cut(m.body, 420), tag, go: codes.size === 1 ? `/f/${[...codes][0]}` : '/' }), Date.now(), until); }
  first(k, v = '') { const had = this.one('SELECT v FROM said WHERE k = ?', k); if (had?.v === v) return false; this.sql.exec('INSERT OR REPLACE INTO said VALUES (?, ?, ?)', k, v, Date.now()); return true; }
  repeats(draw, now, quiet) { const fresh = draw.races.map(r => ({ ...r, rows: r.rows.filter(x => again(x.n)) })).filter(r => r.rows.length && !r.off && startOf(r) > now).map(r => ({ ...r, rows: r.rows.filter(x => this.first(`again ${r.id} ${parseInt(x.n)} ${codeFor(x.name)}`, `${r.date} ${r.period}`)) })).filter(r => r.rows.length); if (!quiet) for (const [e, mine] of this.followers('again', fresh)) this.mail(e, words.again(mine), mine, 'again', Math.max(...mine.map(m => +startOf(m.r)))); }
  async result(id, date, now) {
    const day = await this.ask(`/api/day?d=${date}`); if (!day) return false; const r = day.races.find(x => x.id === id); if (!r?.done) return true; const draw = await this.ask('/api/draw'), lot = draw?.races.find(x => x.id === id); if (!lot) return !!draw;
    for (const [e, mine] of this.followers('result', [lot])) {
      // Told once for each result. When the committee corrects one later, only those whose own result changed are told again.
      for (const m of mine) m.rows = r.rows.filter(x => codeFor(x.name) === m.code); const mark = JSON.stringify(mine.map(m => [m.code, m.rows.map(x => [String(x.n), x.q, x.w, r.stage === 'final' ? x.place : 0]).sort()]).sort()), had = this.one('SELECT v FROM said WHERE k = ?', `res ${id} ${e}`); if (!this.first(`res ${id} ${e}`, mark)) continue;
      const m = words.result(r, mine); this.mail(e, had ? { ...m, title: 'تحديث النتيجة' } : m, mine, `res-${id}`, now + 12 * HOUR);
    }
    return true;
  }
  async ring() {
    const now = Date.now(); if (!this.size) return;
    const looks = this.sql.exec('SELECT k FROM looks WHERE due <= ? LIMIT 6', now + 1500).toArray().map(x => x.k), due = (this.note('times') || []).filter(x => x[1] <= now + 1500);
    if (looks.length || due.length) {
      const draw = await this.ask('/api/draw');
      // Closed, or out of reach: looked at again in ten minutes. A time that has passed by more than an hour is no longer told.
      if (!draw) { for (const k of looks) this.sql.exec('UPDATE looks SET due = ? WHERE k = ?', now + 600e3, k); this.write('times', (this.note('times') || []).filter(x => x[1] > now - HOUR).map(([k, t]) => [k, Math.max(t, t <= now + 1500 ? now + 600e3 : 0)]).sort((a, b) => a[1] - b[1])); return this.plan(); }
      for (const k of looks) { this.sql.exec('DELETE FROM looks WHERE k = ?', k); const [kind, date, ...id] = k.split(' '); if (kind === 'draw') this.repeats(draw, now); else if (!await this.result(id.join(' '), date, now)) this.sql.exec('INSERT OR IGNORE INTO looks VALUES (?, ?)', k, now + 600e3); }
      for (const [k] of due) {
        const [kind, date, start] = k.split(' '), races = draw.races.filter(r => !r.off && r.date === date && (kind === 'eve' ? startOf(r) > now : +startOf(r) === +start)); if (!races.length || !this.first(k)) continue;
        for (const [e, mine] of this.followers(kind, races)) this.mail(e, words[kind](mine), mine, `${kind}-${date}`, Math.min(...mine.map(m => +startOf(m.r))));
      }
      this.times(draw, now);
    }
    // A few at a time, since one waking may open only so many connections. Taken off the list first, so that nothing is told twice.
    const out = this.sql.exec('SELECT * FROM mail WHERE due <= ? ORDER BY n LIMIT ?', now + 1500, MANY).toArray();
    if (out.length) {
      const keys = await this.keys(); for (const m of out) this.sql.exec('DELETE FROM mail WHERE n = ?', m.n);
      await Promise.all(out.map(async m => {
        const p = m.until > now && this.one('SELECT sub FROM phones WHERE endpoint = ?', m.endpoint); if (!p) return; const sent = await push(keys, JSON.parse(p.sub), JSON.parse(m.text), Math.ceil((m.until - now) / 1000), this.out);
        if (sent === null) this.forget(m.endpoint); else if (!sent && m.tries < 2) this.sql.exec('INSERT INTO mail (endpoint, text, due, until, tries) VALUES (?, ?, ?, ?, ?)', m.endpoint, m.text, now + 60e3 * (m.tries + 1), m.until, m.tries + 1);
      }));
    }
    this.sql.exec('DELETE FROM said WHERE at < ?', now - 120 * 24 * HOUR); await this.plan();
  }
}
