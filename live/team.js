// The accounts of the committee's working team, and the one copy of their work (admin/crew.js). It lives in a durable object of its own, so a crowd on the public pages never slows the desk.
// Nothing here can be read by the server: the work and each account's key arrive sealed. The server decides who gets in, which parts of the work each one receives, and which it may write.
import { MAY, writes, narrow, sees, mayRead, mayWrite } from '../admin/crew.js';

const JSON_HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' };
const say = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: JSON_HEAD });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const USER = /^(marmi\d{2,3}|chairman|director)$/, MARK = /^[0-9a-f]{64}$/, PART = /^(race|set|edits|fixes|swaps|acts|open):\w{1,12}$|^(edits|teams|boxes|acts|base)$/, QUARTER = 15 * 60e3, LASTS = 14 * 864e5, KEPT = 300;
const sealed = (x, most) => typeof x?.iv === 'string' && typeof x.box === 'string' && x.iv.length < 40 && x.box.length < most, bare = x => ({ iv: x.iv, box: x.box });
// `x-marmi-key` is for tools/account.mjs: where it runs, the way out to this site writes a key of its own in the usual header.
const keyOf = r => (r.headers.get('x-marmi-key') || r.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
class Bad extends Error {}

async function body(request, most) {
  const parts = []; let n = 0; for await (const x of request.body || []) { n += x.byteLength; if (n > most) throw new Bad('الطلب أكبر من المسموح'); parts.push(x); }
  const all = new Uint8Array(n); let at = 0; for (const x of parts) { all.set(x, at); at += x.byteLength; }
  try { const x = JSON.parse(new TextDecoder().decode(all)); if (x && typeof x === 'object') return x; } catch { /* said below */ } throw new Bad('الطلب غير صحيح');
}

export class Team {
  // `helper` answers '' when the request carries the site's data key.
  constructor(sql, helper, home) {
    this.sql = sql; this.helper = helper; this.home = home;
    sql.exec('CREATE TABLE IF NOT EXISTS crew (user TEXT PRIMARY KEY, title TEXT UNIQUE, may TEXT, proof TEXT, box TEXT, wrap TEXT, off INTEGER DEFAULT 0, made TEXT, reset TEXT, seen TEXT); CREATE TABLE IF NOT EXISTS ins (mark TEXT PRIMARY KEY, user TEXT, until INTEGER, at TEXT, device TEXT); CREATE TABLE IF NOT EXISTS misses (who TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS keys (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS work (n INTEGER PRIMARY KEY AUTOINCREMENT, sha TEXT, at TEXT, by TEXT, parts TEXT)');
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  // Marks are of long random keys, so comparing them gives nothing away.
  async holds(k, request) { const key = keyOf(request), mark = key && this.one('SELECT v FROM keys WHERE k = ?', k)?.v; return !!mark && await sha(key) === mark; }
  async who(request) {
    const key = keyOf(request); if (!key) return null; const now = new Date().toISOString();
    const u = this.one('SELECT c.*, i.until FROM ins i JOIN crew c ON c.user = i.user WHERE i.mark = ? AND i.until > ? AND c.off = 0', await sha(key), Date.now()); if (!u) return null;
    if (!u.seen || Date.parse(now) - Date.parse(u.seen) > 60e3) this.sql.exec('UPDATE crew SET seen = ? WHERE user = ?', now, u.user);
    return { ...u, may: JSON.parse(u.may) };
  }
  mine(u) { return { user: u.user, title: u.title, may: u.may, box: JSON.parse(u.box) }; }

  async login(request) {
    const x = await body(request, 2000), user = String(x.user || ''), ip = this.home(request.headers.get('cf-connecting-ip') || '-'), now = Date.now(), pair = `${ip} ${user}`.slice(0, 120);
    if (!USER.test(user) || !MARK.test(x.proof)) return say({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, 401);
    this.sql.exec('DELETE FROM misses WHERE at < ?', now - QUARTER); const count = who => this.one('SELECT count(*) AS n FROM misses WHERE who = ?', who).n;
    // The whole team may sit behind one address, so the tight limit is for one account from one address.
    if (count(pair) >= 8 || count(ip) >= 80) return say({ error: 'محاولات كثيرة. جرّب بعد ربع ساعة' }, 429);
    // Counted first, so that many guesses at the same moment are not let through together.
    this.sql.exec('INSERT INTO misses VALUES (?, ?), (?, ?)', pair, now, ip, now); const proof = await sha(x.proof), u = this.one('SELECT * FROM crew WHERE user = ?', user);
    if (!u || u.proof !== proof) return say({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' }, 401);
    this.sql.exec('DELETE FROM misses WHERE who = ?', pair); this.sql.exec('DELETE FROM misses WHERE rowid = (SELECT max(rowid) FROM misses WHERE who = ?)', ip);
    if (u.off) return say({ error: 'هذا الحساب موقوف. راجع admin' }, 403);
    const token = hex(crypto.getRandomValues(new Uint8Array(32))), at = new Date().toISOString(); this.sql.exec('DELETE FROM ins WHERE until < ?', now); this.sql.exec('INSERT INTO ins VALUES (?, ?, ?, ?, ?)', await sha(token), user, now + LASTS, at, String(x.device || '').slice(0, 40)); this.sql.exec('UPDATE crew SET seen = ? WHERE user = ?', at, user);
    return say({ token, ...this.mine({ ...u, may: JSON.parse(u.may) }) });
  }

  // Everything below is for the admin device alone, known by a key worked out from the admin login.
  list() { return say({ users: this.sql.exec('SELECT user, title, may, off, made, reset, seen, wrap, (SELECT count(*) FROM ins WHERE ins.user = crew.user AND until > ?) AS devices FROM crew ORDER BY user', Date.now()).toArray().map(u => ({ ...u, may: JSON.parse(u.may), wrap: JSON.parse(u.wrap), off: !!u.off })) }); }
  put(list) {
    if (!Array.isArray(list) || !list.length || list.length > 100) throw new Bad('القائمة غير صحيحة'); const at = new Date().toISOString(), titles = new Map(this.sql.exec('SELECT user, title FROM crew').toArray().map(x => [x.user, x.title]));
    for (const x of list) {
      x.title = String(x.title || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (!USER.test(x.user) || !x.title || !Array.isArray(x.may) || x.may.some(m => !MAY.includes(m)) || !sealed(x.box, 4000)) throw new Bad('بيانات الحساب غير صحيحة');
      if (!!x.fresh === titles.has(x.user)) throw new Bad(x.fresh ? `الحساب ${x.user} موجود. حدّث الصفحة وجرّب مرة ثانية` : `الحساب ${x.user} غير موجود`);
      if ((x.fresh || x.proof) && (!MARK.test(x.proof) || !sealed(x.wrap, 1000))) throw new Bad('كلمة المرور لم تُجهز');
      if (x.title.toLowerCase() === 'admin' || [...titles].some(([u, t]) => t === x.title && u !== x.user)) throw new Bad(`الاسم «${x.title}» مستخدم في حساب ثاني`); titles.set(x.user, x.title);
    }
    return Promise.all(list.map(x => x.proof ? sha(x.proof) : '')).then(proofs => {
      list.forEach((x, i) => {
        const may = JSON.stringify(x.may), box = JSON.stringify(bare(x.box));
        if (x.fresh) this.sql.exec('INSERT INTO crew (user, title, may, proof, box, wrap, made) VALUES (?, ?, ?, ?, ?, ?, ?)', x.user, x.title, may, proofs[i], box, JSON.stringify(bare(x.wrap)), at);
        // A new password signs the account out of every device. Its work stays: it is in the shared copy, and what was not sent is still on the device.
        else if (x.proof) { this.sql.exec('UPDATE crew SET title = ?, may = ?, proof = ?, box = ?, wrap = ?, reset = ? WHERE user = ?', x.title, may, proofs[i], box, JSON.stringify(bare(x.wrap)), at, x.user); this.sql.exec('DELETE FROM ins WHERE user = ?', x.user); this.sql.exec("DELETE FROM misses WHERE who LIKE '% ' || ?", x.user); }
        else this.sql.exec('UPDATE crew SET title = ?, may = ?, box = ? WHERE user = ?', x.title, may, box, x.user);
      }); return this.list();
    });
  }

  // The shared work: the newest copy, and the ones before it in case something has to be looked for. A device that did not see the newest one is told so, and joins before it writes.
  async work(request, url) {
    const u = await this.who(request), boss = !u && await this.holds('boss', request), dev = boss || !u && await this.holds('work', request); if (!u && !dev) return say({ error: 'انتهى الدخول', gone: true }, 401);
    if (u && !writes(u.may) && (request.method !== 'GET' || !narrow(u.may))) return say({ error: 'هذا الحساب للعرض فقط' }, 403);
    if (request.method === 'GET') {
      if (url.searchParams.has('list')) return boss ? say({ copies: this.sql.exec('SELECT n, at, by FROM work ORDER BY n DESC').toArray() }) : say({ error: 'هذه الخطوة لحساب admin' }, 403);
      const old = !u && url.searchParams.get('n'), x = old ? this.one('SELECT * FROM work WHERE n = ?', +old) : this.one('SELECT * FROM work ORDER BY n DESC LIMIT 1');
      return say({ ...(u ? { may: u.may, title: u.title } : {}), sha: x?.sha || '', ...(x && x.sha !== url.searchParams.get('have') ? { parts: Object.fromEntries(Object.entries(JSON.parse(x.parts)).filter(([k]) => !u || mayRead(u.may, k))) } : {}) });
    }
    const x = await body(request, 2e6), names = Object.keys(x.parts || {}); if (!names.length || names.some(k => !PART.test(k) || !sealed(x.parts[k], 1.9e6))) throw new Bad('النسخة غير صحيحة');
    // The lock that counts: a part that is not this account's work is refused here, whatever its page was made to send.
    if (u && names.some(k => !mayWrite(u.may, k))) return say({ error: 'هذا الشغل مش من صلاحيات حسابك' }, 403);
    const now = this.one('SELECT sha, parts FROM work ORDER BY n DESC LIMIT 1'); if ((now?.sha || '') !== (x.was || '')) return say({ error: 'changed' }, 409);
    const text = JSON.stringify({ ...(now ? JSON.parse(now.parts) : {}), ...Object.fromEntries(names.map(k => [k, bare(x.parts[k])])) }); if (text.length > 1.9e6) throw new Bad('النسخة أكبر من المسموح');
    const id = crypto.randomUUID(); this.sql.exec('INSERT INTO work (sha, at, by, parts) VALUES (?, ?, ?, ?)', id, new Date().toISOString(), u ? u.title : boss ? 'admin' : 'device', text); this.sql.exec('DELETE FROM work WHERE n <= (SELECT max(n) FROM work) - ?', KEPT);
    return say({ sha: id });
  }

  // The phones, sealed: left here by a device of admin or the staff, and handed to an account that was given them and to no other.
  async phones(request, url) {
    const now = () => JSON.parse(this.one("SELECT v FROM keys WHERE k = 'phones'")?.v || '{"sha":""}');
    if (request.method === 'GET') { const u = await this.who(request); if (!u) return say({ error: 'انتهى الدخول', gone: true }, 401); if (!sees(u.may)) return say({ error: 'الأرقام مش من صلاحيات حسابك' }, 403); const x = now(); return say(x.sha === url.searchParams.get('have') ? { sha: x.sha } : x); }
    if (!await this.holds('boss', request) && !await this.holds('work', request)) return say({ error: 'هذه الخطوة لحساب admin' }, 403);
    const x = await body(request, 6e5); if (!MARK.test(x.sha) || !sealed(x, 5e5)) throw new Bad('النسخة غير صحيحة');
    if (now().sha !== x.sha) this.sql.exec("INSERT OR REPLACE INTO keys VALUES ('phones', ?)", JSON.stringify({ sha: x.sha, ...bare(x) })); return say({ sha: x.sha });
  }

  async fetch(request) {
    const url = new URL(request.url), at = url.pathname, get = request.method === 'GET';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEAD });
    if (!get && request.method !== 'POST') return say({ error: 'post only' }, 405);
    try {
      if (!get && !(request.headers.get('content-type') || '').startsWith('application/json')) return say({ error: 'json only' }, 415);
      if (at === '/api/work') return await this.work(request, url);
      if (at === '/api/team/phones') return await this.phones(request, url);
      if (at === '/api/team/login' && !get) return await this.login(request);
      if (at === '/api/team/me' && get) { const u = await this.who(request); return u ? say(this.mine(u)) : say({ error: 'انتهى الدخول', gone: true }, 401); }
      if (at === '/api/team/out' && !get) { this.sql.exec('DELETE FROM ins WHERE mark = ?', await sha(keyOf(request))); return say({ ok: true }); }
      // Once, when the accounts are first put to use: the marks of the admin device's key and of the working devices' key.
      if (at === '/api/team/key' && !get) { const wrong = await this.helper(request); if (wrong) return say({ error: wrong }, 401); const x = await body(request, 1000); if (!MARK.test(x.boss) || !MARK.test(x.work)) throw new Bad('العلامة غير صحيحة'); this.sql.exec("INSERT OR REPLACE INTO keys VALUES ('boss', ?), ('work', ?)", x.boss, x.work); return say({ said: 'ok' }); }
      if (!await this.holds('boss', request)) return say({ error: 'هذه الخطوة لحساب admin' }, 403);
      if (at === '/api/team/list' && get) return this.list();
      if (at === '/api/team/put' && !get) return await this.put((await body(request, 5e5)).users);
      if (at === '/api/team/off' && !get) { const x = await body(request, 1000); this.sql.exec('UPDATE crew SET off = ? WHERE user = ?', x.off === true ? 1 : 0, String(x.user)); if (x.off === true) this.sql.exec('DELETE FROM ins WHERE user = ?', String(x.user)); return this.list(); }
      return say({ error: 'not found' }, 404);
    } catch (e) { if (e instanceof Bad) return say({ error: e.message }, 400); throw e; }
  }
}
