// The accounts of the committee's working team, and the one copy of their work (admin/crew.js). It lives in a durable object of its own, so a crowd on the public pages never slows the desk.
// Nothing here can be read by the server: the work and each account's key arrive sealed. The server decides who gets in, which parts of the work each one receives, and which it may write.
import { MAY, writes, narrow, sees, mayRead, mayWrite } from '../admin/crew.js';
import { fits, newKeys, push } from './push.js';

const JSON_HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' };
const say = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: JSON_HEAD });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const USER = /^(marmi\d{2,3}|chairman|director)$/, MARK = /^[0-9a-f]{64}$/, PART = /^(race|sure|set|edits|fixes|swaps|acts|open):\w{1,12}$|^(edits|teams|boxes|acts|base)$/, QUARTER = 15 * 60e3, LASTS = 14 * 864e5, KEPT = 300, DAY = 864e5;
const sealed = (x, most) => typeof x?.iv === 'string' && typeof x.box === 'string' && x.iv.length < 40 && x.box.length < most, bare = x => ({ iv: x.iv, box: x.box });
// `x-marmi-key` is for tools/account.mjs: where it runs, the way out to this site writes a key of its own in the usual header.
const keyOf = r => (r.headers.get('x-marmi-key') || r.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
// A passkey: signed on the phone after it has known its owner (admin/pass.js). Two accounts of the committee stay as they were and have none.
const PASSKEY = /^[\w-]{16,400}$/, B64 = /^[\w-]+$/, AS_BEFORE = ['marmi01', 'marmi02'], un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), to64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// The signature comes as two numbers of any length, and is checked as two of 32 bytes.
const flat = der => { const out = new Uint8Array(64); let at = 2; for (const end of [32, 64]) { const n = der[at + 1]; let x = der.subarray(at + 2, at + 2 + n); if (der[at] !== 2 || x.length !== n) throw new Error('signature'); while (x.length > 32 && !x[0]) x = x.subarray(1); out.set(x, end - x.length); at += 2 + n; } return out; };
class Bad extends Error {}

async function body(request, most) {
  const parts = []; let n = 0; for await (const x of request.body || []) { n += x.byteLength; if (n > most) throw new Bad('الطلب أكبر من المسموح'); parts.push(x); }
  const all = new Uint8Array(n); let at = 0; for (const x of parts) { all.set(x, at); at += x.byteLength; }
  try { const x = JSON.parse(new TextDecoder().decode(all)); if (x && typeof x === 'object') return x; } catch { /* said below */ } throw new Bad('الطلب غير صحيح');
}

export class Team {
  // `helper` answers '' when the request carries the site's data key.
  // `wake` asks to be woken at a time; `out` is the way to the push services.
  constructor(sql, helper, home, { wake = () => {}, out, site = 'https://marmi.live' } = {}) {
    this.site = site; this.sql = sql; this.helper = helper; this.home = home; this.wake = wake; this.out = out;
    sql.exec('CREATE TABLE IF NOT EXISTS crew (user TEXT PRIMARY KEY, title TEXT UNIQUE, may TEXT, proof TEXT, box TEXT, wrap TEXT, off INTEGER DEFAULT 0, made TEXT, reset TEXT, seen TEXT); CREATE TABLE IF NOT EXISTS ins (mark TEXT PRIMARY KEY, user TEXT, until INTEGER, at TEXT, device TEXT); CREATE TABLE IF NOT EXISTS misses (who TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS keys (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS work (n INTEGER PRIMARY KEY AUTOINCREMENT, sha TEXT, at TEXT, by TEXT, parts TEXT); CREATE TABLE IF NOT EXISTS bells (endpoint TEXT PRIMARY KEY, mark TEXT, who TEXT, sub TEXT, list TEXT, at TEXT); CREATE TABLE IF NOT EXISTS door (one INTEGER PRIMARY KEY CHECK (one = 1), proof TEXT, box TEXT, boss TEXT, link INTEGER, off INTEGER, at TEXT); CREATE TABLE IF NOT EXISTS entries (at INTEGER, device TEXT, ok INTEGER); CREATE TABLE IF NOT EXISTS passes (id TEXT PRIMARY KEY, user TEXT, pub TEXT, alg INTEGER, box TEXT, boss TEXT, device TEXT, made TEXT, seen TEXT); CREATE TABLE IF NOT EXISTS asks (c TEXT PRIMARY KEY, at INTEGER); CREATE TABLE IF NOT EXISTS bars (user TEXT PRIMARY KEY, list TEXT)');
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
    return say({ token: await this.signIn(user, x.device, new Date().toISOString()), ...this.mine({ ...u, may: JSON.parse(u.may) }) });
  }

  // Admin from a device that was never activated. The password opens an envelope its own device left here (admin/app.js): what it holds is sealed, and the published data stays under two keys, not one.
  // This account opens everything, so wrong tries are also counted from all addresses together. Devices that are activated do not pass here, so nobody can shut admin out of them.
  async enter(request) {
    const x = await body(request, 2000), ip = this.home(request.headers.get('cf-connecting-ip') || '-'), now = Date.now(), pair = `${ip} admin`.slice(0, 120), bad = () => say({ error: 'كلمة المرور غير صحيحة' }, 401); if (!MARK.test(x.proof)) return bad();
    const d = this.one('SELECT * FROM door'); if (!d?.proof || d.off) return say({ error: d?.off ? 'دخول admin من جهاز جديد متوقف. شغله من صفحة «المستخدمون» على جهازك المفعل.' : 'افتح الموقع من جهازك المفعل مرة واحدة، وبعدها يشتغل الدخول من أي جهاز.' }, 403);
    this.sql.exec('DELETE FROM misses WHERE at < ?', now - QUARTER); this.sql.exec('DELETE FROM entries WHERE at < ?', now - 60 * 864e5); const count = who => this.one('SELECT count(*) AS n FROM misses WHERE who = ?', who).n;
    if (count(pair) >= 8 || count(ip) >= 80) return say({ error: 'محاولات كثيرة. جرّب بعد ربع ساعة' }, 429); if (this.one('SELECT count(*) AS n FROM entries WHERE ok = 0 AND at > ?', now - DAY / 4).n >= 40) return say({ error: 'محاولات كثيرة على حساب admin. ادخل من جهازك المفعل، أو جرّب بعد 6 ساعات' }, 429);
    const device = x.device === 'phone' ? 'phone' : 'computer'; this.sql.exec('INSERT INTO misses VALUES (?, ?), (?, ?)', pair, now, ip, now); this.sql.exec('INSERT INTO entries VALUES (?, ?, 0)', now, device); const { id } = this.one('SELECT max(rowid) AS id FROM entries');
    if (await sha(x.proof) !== d.proof) return bad();
    this.sql.exec('UPDATE entries SET ok = 1 WHERE rowid = ?', id); this.sql.exec('DELETE FROM misses WHERE who = ?', pair); this.sql.exec('DELETE FROM misses WHERE rowid = (SELECT max(rowid) FROM misses WHERE who = ?)', ip);
    await this.tell({ title: 'دخول جديد لحساب admin', body: `من ${device === 'phone' ? 'جوال' : 'كمبيوتر'} جديد. لو مش أنت، أوقفه من صفحة «المستخدمون».`, tag: 'door', go: 'users' }).catch(e => console.warn(e)); return say({ box: JSON.parse(d.box) });
  }
  async news(list) { for (const m of list) await this.tell(m, 43200); }
  async tell(m, ttl = 1500) { const all = this.sql.exec("SELECT * FROM bells WHERE who = 'admin'").toArray(); if (!all.length) return; const keys = await this.bellKeys(); await Promise.all(all.map(async b => { if (await push(keys, JSON.parse(b.sub), m, ttl, this.out) === null) this.sql.exec('DELETE FROM bells WHERE endpoint = ?', b.endpoint); })); }
  // ---------- entering with the phone's own face or finger.
  // A question is good for five minutes and for one answer.
  async passAsk(request) {
    const now = Date.now(), who = `${this.home(request.headers.get('cf-connecting-ip') || '-')} ask`; this.sql.exec('DELETE FROM asks WHERE at < ?', now - 300e3); this.sql.exec('DELETE FROM misses WHERE at < ?', now - QUARTER); if (this.one('SELECT count(*) AS n FROM misses WHERE who = ?', who).n >= 200) return say({ error: 'محاولات كثيرة. جرّب بعد ربع ساعة' }, 429);
    const c = to64(crypto.getRandomValues(new Uint8Array(32))); this.sql.exec('INSERT INTO misses VALUES (?, ?)', who, now); this.sql.exec('INSERT INTO asks VALUES (?, ?)', c, now); return say({ challenge: c });
  }
  // What the phone signed, when it answers a question of this server, on this site, for this purpose.
  answered(client, type) { let x; try { x = JSON.parse(new TextDecoder().decode(un64(client))); } catch { return false; } const had = typeof x?.challenge === 'string' && this.one('SELECT at FROM asks WHERE c = ?', x.challenge); if (had) this.sql.exec('DELETE FROM asks WHERE c = ?', x.challenge); return !!had && had.at > Date.now() - 300e3 && x.type === type && x.origin === this.site && !x.crossOrigin; }
  async passes(request, at) {
    const u = await this.who(request), boss = !u && await this.holds('boss', request), user = u ? u.user : boss ? 'admin' : ''; if (!user) return say({ error: 'انتهى الدخول', gone: true }, 401); if (AS_BEFORE.includes(user)) return say({ error: 'غير متاح لهذا الحساب' }, 403);
    const mark = boss ? await sha(keyOf(request)) : ''; const list = () => say({ list: this.sql.exec('SELECT id, device, made, seen FROM passes WHERE user = ? AND boss = ? ORDER BY made DESC', user, mark).toArray() }); if (request.method === 'GET') return list(); const x = await body(request, 12000);
    if (at.endsWith('/off')) { this.sql.exec('DELETE FROM passes WHERE id = ? AND user = ?', String(x.id), user); return list(); }
    if (!PASSKEY.test(x.id) || !B64.test(x.pub || '') || ![-7, -257].includes(x.alg) || !B64.test(x.client || '') || !sealed(x.box, 4000)) throw new Bad('بيانات البصمة غير صحيحة'); if (!this.answered(x.client, 'webauthn.create')) throw new Bad('انتهت المهلة. جرب مرة ثانية'); await this.passKey(x).catch(() => { throw new Bad('بيانات البصمة غير صحيحة'); }); if (this.one('SELECT 1 AS x FROM passes WHERE id = ?', x.id)) throw new Bad('البصمة مفعلة من قبل');
    this.sql.exec('INSERT INTO passes VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)', x.id, user, x.pub, x.alg, JSON.stringify(bare(x.box)), mark, x.device === 'phone' ? 'phone' : 'computer', new Date().toISOString()); this.sql.exec('DELETE FROM passes WHERE user = ? AND id NOT IN (SELECT id FROM passes WHERE user = ? ORDER BY made DESC LIMIT 10)', user, user); return list();
  }
  // The order an account gave the icons of its bar. An empty one is the order of the site.
  async bar(request) {
    const u = await this.who(request), user = u ? u.user : await this.holds('boss', request) ? 'admin' : ''; if (!user) return say({ error: 'انتهى الدخول', gone: true }, 401); if (AS_BEFORE.includes(user)) return say({ error: 'غير متاح لهذا الحساب' }, 403);
    if (request.method === 'POST') { const { list } = await body(request, 2000); if (!Array.isArray(list) || list.length > 40 || !list.every(k => typeof k === 'string' && /^[a-z]{2,12}$/.test(k))) throw new Bad('الترتيب غير صحيح'); this.sql.exec('INSERT OR REPLACE INTO bars VALUES (?, ?)', user, JSON.stringify(list)); }
    return say({ list: JSON.parse(this.one('SELECT list FROM bars WHERE user = ?', user)?.list || '[]') });
  }
  passKey({ pub, alg }) { return crypto.subtle.importKey('spki', un64(pub), alg === -7 ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']); }
  async passIn(request) {
    const x = await body(request, 12000), now = Date.now(), ip = this.home(request.headers.get('cf-connecting-ip') || '-'), who = `${ip} pass`, no = (t = 'البصمة غير معروفة. ادخل بكلمة المرور', s = 401) => say({ error: t }, s); this.sql.exec('DELETE FROM misses WHERE at < ?', now - QUARTER); if (this.one('SELECT count(*) AS n FROM misses WHERE who = ?', who).n >= 40) return no('محاولات كثيرة. جرّب بعد ربع ساعة', 429);
    this.sql.exec('INSERT INTO misses VALUES (?, ?)', who, now); if (![x.id, x.auth, x.client, x.sig].every(y => typeof y === 'string' && B64.test(y))) return no(); if (!this.answered(x.client, 'webauthn.get')) return no('انتهت المهلة. جرب مرة ثانية');
    // Stopped by its owner, or the password changed since: the phone is told to forget it.
    const p = this.one('SELECT * FROM passes WHERE id = ?', x.id); if (!p || p.user === 'admin' && p.boss !== this.one("SELECT v FROM keys WHERE k = 'boss'")?.v) return no('البصمة هذه متوقفة. ادخل بكلمة المرور وفعلها من جديد', 410);
    const auth = un64(x.auth), part = new Uint8Array(await crypto.subtle.digest('SHA-256', un64(x.client))), all = new Uint8Array(auth.length + 32); all.set(auth); all.set(part, auth.length);
    // For this site, with somebody present (1) whom the phone has known (4).
    let good = auth.length >= 37 && hex(auth.subarray(0, 32)) === await sha(new URL(this.site).hostname) && (auth[32] & 5) === 5; try { const sig = un64(x.sig); good = good && await crypto.subtle.verify(p.alg === -7 ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5', await this.passKey(p), p.alg === -7 ? flat(sig) : sig, all); } catch { good = false; } if (!good) return no();
    const u = p.user !== 'admin' && this.one('SELECT * FROM crew WHERE user = ?', p.user); if (p.user !== 'admin' && (!u || u.off)) return no('هذا الحساب موقوف. راجع admin', 403); const at = new Date().toISOString(); this.sql.exec('UPDATE passes SET seen = ? WHERE id = ?', at, p.id); this.sql.exec('DELETE FROM misses WHERE who = ?', who); const sealedBox = JSON.parse(p.box);
    return say(u ? { sealed: sealedBox, token: await this.signIn(u.user, x.device, at), ...this.mine({ ...u, may: JSON.parse(u.may) }) } : { sealed: sealedBox, user: 'admin' });
  }
  async signIn(user, device, at) { const token = hex(crypto.getRandomValues(new Uint8Array(32))), now = Date.now(); this.sql.exec('DELETE FROM ins WHERE until < ?', now); this.sql.exec('INSERT INTO ins VALUES (?, ?, ?, ?, ?)', await sha(token), user, now + LASTS, at, String(device || '').slice(0, 40)); this.sql.exec('UPDATE crew SET seen = ? WHERE user = ?', at, user); return token; }
  // What an activated device of admin asks and leaves: whether the envelope fits the login as it is now.
  async door(request) {
    const mine = await sha(keyOf(request)), d = this.one('SELECT * FROM door'); if (request.method === 'GET') return say({ fits: !!d?.proof && d.boss === mine, link: !!d?.link, off: !!d?.off });
    const x = await body(request, 6000), at = new Date().toISOString();
    if (x.off === true) this.sql.exec("INSERT OR REPLACE INTO door VALUES (1, '', '', '', 0, 1, ?)", at);
    else { if (!MARK.test(x.proof) || !sealed(x.box, 4000)) throw new Bad('بيانات الدخول غير صحيحة'); if (d?.off && x.on !== true) return this.list(); this.sql.exec('INSERT OR REPLACE INTO door VALUES (1, ?, ?, ?, ?, 0, ?)', await sha(x.proof), JSON.stringify(bare(x.box)), mine, x.link ? 1 : 0, at); }
    return this.list();
  }
  doorNow() { const d = this.one('SELECT * FROM door'), day = Date.now() - DAY; return { on: !!d?.proof && !d.off, off: !!d?.off, last: this.sql.exec('SELECT at, device FROM entries WHERE ok = 1 ORDER BY at DESC LIMIT 5').toArray(), wrong: this.one('SELECT count(*) AS n FROM entries WHERE ok = 0 AND at > ?', day).n }; }

  // Everything below is for the admin device alone, known by a key worked out from the admin login.
  list() { return say({ door: this.doorNow(), users: this.sql.exec('SELECT user, title, may, off, made, reset, seen, wrap, (SELECT count(*) FROM ins WHERE ins.user = crew.user AND until > ?) AS devices, (SELECT count(*) FROM passes WHERE passes.user = crew.user) AS faces FROM crew ORDER BY user', Date.now()).toArray().map(u => ({ ...u, may: JSON.parse(u.may), wrap: JSON.parse(u.wrap), off: !!u.off })) }); }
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
        else if (x.proof) { this.sql.exec('UPDATE crew SET title = ?, may = ?, proof = ?, box = ?, wrap = ?, reset = ? WHERE user = ?', x.title, may, proofs[i], box, JSON.stringify(bare(x.wrap)), at, x.user); this.sql.exec('DELETE FROM ins WHERE user = ?', x.user); this.sql.exec('DELETE FROM passes WHERE user = ?', x.user); this.sql.exec("DELETE FROM misses WHERE who LIKE '% ' || ?", x.user); }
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
    const x = await body(request, 2e6); let names = Object.keys(x.parts || {}); if (!names.length || names.some(k => !PART.test(k) || !sealed(x.parts[k], 1.9e6))) throw new Bad('النسخة غير صحيحة');
    // The lock that counts: a part that is not this account's work is refused here, whatever its page was made to send.
    if (u && names.some(k => !mayWrite(u.may, k))) return say({ error: 'هذا الشغل مش من صلاحيات حسابك' }, 403);
    const now = this.one('SELECT sha, parts FROM work ORDER BY n DESC LIMIT 1'); if ((now?.sha || '') !== (x.was || '')) return say({ error: 'changed' }, 409);
    // What admin approved (`sure`) is taken from admin alone. A page of admin from before it knew that part, or the button that opens a closed group, leaves it as it is.
    const has = now ? JSON.parse(now.parts) : {}; if (!boss || x.v !== 3) { names = names.filter(k => !k.startsWith('sure:')); if (!names.length) return say({ sha: now?.sha || '' }); }
    const text = JSON.stringify({ ...has, ...Object.fromEntries(names.map(k => [k, bare(x.parts[k])])) }); if (text.length > 1.9e6) throw new Bad('النسخة أكبر من المسموح');
    const id = crypto.randomUUID(); this.sql.exec('INSERT INTO work (sha, at, by, parts) VALUES (?, ?, ?, ?)', id, new Date().toISOString(), u ? u.title : boss ? 'admin' : 'device', text); this.sql.exec('DELETE FROM work WHERE n <= (SELECT max(n) FROM work) - ?', KEPT);
    if (names.some(k => k.startsWith('race:'))) try { await this.noteWork(u, boss); } catch (e) { console.warn(e); }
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

  // ---------- notices. A device leaves its address here with the times it wants to be told of, and it is told only while its sign-in stands.
  async bellKeys() { const x = this.one("SELECT v FROM keys WHERE k = 'bell'")?.v; if (x) return JSON.parse(x); const made = await newKeys(); this.sql.exec("INSERT OR IGNORE INTO keys VALUES ('bell', ?)", JSON.stringify(made)); return JSON.parse(this.one("SELECT v FROM keys WHERE k = 'bell'").v); }
  async bells(request) {
    const u = await this.who(request), boss = !u && await this.holds('boss', request); if (!u && !boss && !await this.holds('work', request)) return say({ error: 'انتهى الدخول', gone: true }, 401);
    const keys = await this.bellKeys(); if (request.method === 'GET') return say({ key: keys.pub });
    const x = await body(request, 3e4), who = u ? u.user : boss ? 'admin' : 'device';
    if (typeof x.off === 'string') { this.sql.exec('DELETE FROM bells WHERE endpoint = ?', x.off); return say({ ok: true }); }
    if (!fits(x.sub)) throw new Bad('عنوان الإشعارات غير صحيح'); const sub = { endpoint: x.sub.endpoint, keys: { p256dh: x.sub.keys.p256dh, auth: x.sub.keys.auth } };
    if (x.test) { const sent = await push(keys, sub, { title: 'إدارة مرمي 2027', body: 'الإشعارات شغالة على هذا الجهاز.', tag: 'test' }, 120, this.out); if (!sent) throw new Bad('الإشعار ما وصل لخدمة الجوال، جرب مرة ثانية'); return say({ ok: true }); }
    const now = Date.now(), list = (Array.isArray(x.list) ? x.list : []).slice(0, 80).filter(y => Number.isFinite(y?.at) && y.at > now && y.at < now + 90 * 864e5).map(y => ({ at: y.at, title: String(y.title || '').slice(0, 80), body: String(y.body || '').slice(0, 200) })).sort((a, b) => a.at - b.at);
    this.sql.exec('INSERT OR REPLACE INTO bells VALUES (?, ?, ?, ?, ?, ?)', sub.endpoint, u ? await sha(keyOf(request)) : '', who, JSON.stringify(sub), JSON.stringify(list), new Date().toISOString());
    this.sql.exec('DELETE FROM bells WHERE who = ? AND endpoint NOT IN (SELECT endpoint FROM bells WHERE who = ? ORDER BY at DESC LIMIT 12)', who, who); await this.plan(); return say({ ok: true, next: list[0]?.at || 0 });
  }
  note() { return JSON.parse(this.one("SELECT v FROM keys WHERE k = 'note'")?.v || 'null'); }
  // Results that wait for admin are told once the committee pauses for three minutes, or after ten of steady work. What admin records answers them.
  async noteWork(u, boss) {
    if (boss) return void this.sql.exec("DELETE FROM keys WHERE k = 'note'"); if (!u?.may.includes('wait')) return;
    const now = Date.now(), was = this.note(), first = was?.first || now; this.sql.exec("INSERT OR REPLACE INTO keys VALUES ('note', ?)", JSON.stringify({ first, at: Math.min(now + 180e3, first + 600e3), who: [...new Set([...was?.who || [], u.title])].slice(0, 6) })); await this.plan();
  }
  async plan() { const at = [this.note()?.at, ...this.sql.exec('SELECT list FROM bells').toArray().map(b => JSON.parse(b.list)[0]?.at)].filter(Boolean); if (at.length) await this.wake(Math.max(Date.now() + 1000, Math.min(...at))); }
  async ring() {
    const now = Date.now(), jobs = [], note = this.note(), all = this.sql.exec('SELECT * FROM bells').toArray(), live = b => !b.mark || !!this.one('SELECT 1 AS x FROM ins i JOIN crew c ON c.user = i.user WHERE i.mark = ? AND i.until > ? AND c.off = 0', b.mark, now);
    for (const b of all) {
      if (!live(b)) { this.sql.exec('DELETE FROM bells WHERE endpoint = ?', b.endpoint); continue; }
      // Taken off the list first, so that nothing is told twice. What is late by ten minutes is no longer news.
      const list = JSON.parse(b.list), due = list.filter(x => x.at <= now + 2000); if (due.length) this.sql.exec('UPDATE bells SET list = ? WHERE endpoint = ?', JSON.stringify(list.filter(x => !due.includes(x))), b.endpoint);
      for (const x of due) if (now - x.at < 600e3) jobs.push([b, { title: x.title, body: x.body, tag: `soon-${x.at}`, go: 'enter' }]);
      if (b.who === 'admin' && note && note.at <= now + 2000) jobs.push([b, { title: `نتائج بانتظار اعتمادك`, body: `سجل ${note.who.join(' و')} نتائج جديدة. راجعها من «الاعتماد».`, tag: 'wait', go: 'approve', badge: 1 }]);
    }
    if (note && note.at <= now + 2000) this.sql.exec("DELETE FROM keys WHERE k = 'note'");
    if (jobs.length) { const keys = await this.bellKeys(); await Promise.all(jobs.map(async ([b, m]) => { let ok = await push(keys, JSON.parse(b.sub), m, 1500, this.out); if (ok === false) ok = await push(keys, JSON.parse(b.sub), m, 1500, this.out); if (ok === null) this.sql.exec('DELETE FROM bells WHERE endpoint = ?', b.endpoint); })); }
    await this.plan();
  }

  async fetch(request) {
    const url = new URL(request.url), at = url.pathname, get = request.method === 'GET';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: JSON_HEAD });
    if (!get && request.method !== 'POST') return say({ error: 'post only' }, 405);
    try {
      if (!get && !(request.headers.get('content-type') || '').startsWith('application/json')) return say({ error: 'json only' }, 415);
      if (at === '/api/work') return await this.work(request, url);
      if (at === '/api/team/bell') return await this.bells(request);
      if (at === '/api/team/phones') return await this.phones(request, url);
      if (at === '/api/team/login' && !get) return await this.login(request);
      if (at === '/api/team/admin' && !get) return await this.enter(request);
      if (at === '/api/team/pass/ask' && !get) return await this.passAsk(request);
      if (at === '/api/team/pass/in' && !get) return await this.passIn(request);
      if (at === '/api/team/pass' && get || ['/api/team/pass/add', '/api/team/pass/off'].includes(at) && !get) return await this.passes(request, at);
      if (at === '/api/team/bar') return await this.bar(request);
      if (at === '/api/team/me' && get) { const u = await this.who(request); return u ? say(this.mine(u)) : say({ error: 'انتهى الدخول', gone: true }, 401); }
      if (at === '/api/team/out' && !get) { this.sql.exec('DELETE FROM ins WHERE mark = ?', await sha(keyOf(request))); return say({ ok: true }); }
      // Once, when the accounts are first put to use: the marks of the admin device's key and of the working devices' key.
      if (at === '/api/team/key' && !get) { const wrong = await this.helper(request); if (wrong) return say({ error: wrong }, 401); const x = await body(request, 1000); if (!MARK.test(x.boss) || !MARK.test(x.work)) throw new Bad('العلامة غير صحيحة'); this.sql.exec("INSERT OR REPLACE INTO keys VALUES ('boss', ?), ('work', ?)", x.boss, x.work); return say({ said: 'ok' }); }
      if (!await this.holds('boss', request)) return say({ error: 'هذه الخطوة لحساب admin' }, 403);
      if (at === '/api/team/door') return await this.door(request);
      // An approved result that was opened: every phone of admin is told which, when and from what device.
      if (at === '/api/team/opened' && !get) { const x = await body(request, 2000), t = typeof x.name === 'string' ? x.name.replace(/[^\p{L}\p{N} ،-]/gu, '').slice(0, 80) : '', when = Number.isFinite(x.at) && Math.abs(Date.now() - x.at) < 7 * DAY ? x.at : Date.now(); if (!t) throw new Bad('بدون اسم'); await this.tell({ title: 'انفتحت نتيجة معتمدة', body: `${t}، ${new Date(when).toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Asia/Qatar', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}، من ${x.device === 'phone' ? 'جوال' : 'كمبيوتر'}. لو مش أنت، راجع صفحة «المستخدمون».`, tag: `open-${when}`, go: 'approve' }); return say({ ok: true }); }
      if (at === '/api/team/list' && get) return this.list();
      if (at === '/api/team/put' && !get) return await this.put((await body(request, 5e5)).users);
      if (at === '/api/team/off' && !get) { const x = await body(request, 1000); this.sql.exec('UPDATE crew SET off = ? WHERE user = ?', x.off === true ? 1 : 0, String(x.user)); if (x.off === true) this.sql.exec('DELETE FROM ins WHERE user = ?', String(x.user)); return this.list(); }
      return say({ error: 'not found' }, 404);
    } catch (e) { if (e instanceof Bad) return say({ error: e.message }, 400); throw e; }
  }
}
