// Keeps the finance work: winners' bank details and the uploaded documents. Only the admin login can open it.
// Everything is sealed under a key worked out from the admin secret, so staff devices cannot open it even though they reach the same private repository.
// It lives in this browser, and in the private repository when the device is linked. It is never written to the site itself.
import { SPACE, Refused, zip, unzip } from './sync.js?v=20261229v';

const DB = 'marmi-finance', DOC = 'finance/data.json', KIND = 'marmi-finance';
export const LIMIT = 15 * 1024 * 1024; // the largest document that can be uploaded
const b64 = bytes => { const u = new Uint8Array(bytes), out = []; for (let i = 0; i < u.length; i += 0x8000) out.push(String.fromCharCode(...u.subarray(i, i + 0x8000))); return btoa(out.join('')); };
const raw = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));

async function adminKey(secret) {
  const text = new TextEncoder(), k = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.importKey('raw', await crypto.subtle.sign('HMAC', k, text.encode('marmi-finance-v1')), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
// Every record carries the time of its last change, and the newest one stays. A removed record stays as a mark, so it does not come back from another device.
export function merge(a, b) { const out = { ...a }; for (const [k, v] of Object.entries(b || {})) if (!out[k] || v.at > out[k].at) out[k] = v; return out; }
const sameDoc = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => a[x].at === b[x]?.at); };

// ---------- this browser
const asked = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base;
const db = () => base ||= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore('kept'); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; no(new Error('المتصفح ما يسمح بحفظ بيانات المالية. لا تستخدم التصفح الخفي.')); }; });
const read = async (name, key) => asked((await db()).transaction(name).objectStore(name).get(key));
async function write(name, key, value) {
  const t = (await db()).transaction(name, 'readwrite'), s = t.objectStore(name); if (value === undefined) s.delete(key); else s.put(value, key);
  return new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(new Error('ما انحفظ. مساحة المتصفح ممتلئة أو الحفظ ممنوع.')); });
}
const alone = (name, work) => navigator.locks ? navigator.locks.request(name, work) : work();

export async function openPurse({ secret, token, changed }) {
  const key = await adminKey(secret);
  const seal = async bytes => { const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)), out = new Uint8Array(12 + box.length); out.set(iv); out.set(box, 12); return out.buffer; };
  const unseal = async bytes => { const u = new Uint8Array(bytes); try { return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12)); } catch { throw new Refused('بيانات المالية محفوظة بكلمة مرور admin ثانية، وما قدرت أفتحها'); } };
  const sealDoc = async doc => seal(await zip(doc)), openDoc = async bytes => unzip(await unseal(bytes));
  const kept = async () => { const x = await read('kept', 'doc'); return x ? openDoc(x) : {}; };
  let doc = await kept(), timer = 0, busy = false, state = { at: '', bad: '', waiting: 0 };
  const files = () => Object.entries(doc).filter(([k, x]) => k.startsWith('file:') && !x.gone).map(([k]) => k.slice(5));
  const count = async () => { const keys = new Set(await asked((await db()).transaction('kept').objectStore('kept').getAllKeys())); state.waiting = files().filter(id => keys.has(`wait:${id}`)).length; };
  // Two open tabs share the browser's copy, so it is read again before it is written.
  const keep = (add = {}) => alone('marmi-finance', async () => { doc = merge(merge(await kept(), doc), add); await write('kept', 'doc', await sealDoc(doc)); });

  // ---------- the private repository
  const call = (path, o = {}, accept = 'application/vnd.github+json') => fetch(`https://api.github.com/repos/${SPACE.owner}/${SPACE.repo}/contents/${path}`, { cache: 'no-store', ...o, headers: { Accept: accept, Authorization: `Bearer ${token()}` } });
  const check = r => { if (r.status === 401) throw new Refused('مفتاح المزامنة انتهت مدته. اربط الجهاز من جديد من «حفظ وإرسال»'); if (r.status === 403 && r.headers.get('x-ratelimit-remaining') !== '0') throw new Refused('مفتاح المزامنة ما عنده صلاحية الكتابة'); if (!r.ok) throw new Error(`GitHub ${r.status}`); return r; };
  // False when something else was written at the same moment: the caller tries again.
  async function send(path, bytes, sha) {
    const r = await call(path, { method: 'PUT', body: JSON.stringify({ message: 'finance', content: b64(bytes), ...(sha ? { sha } : {}) }) });
    if (r.status === 409 || r.status === 422) return false; check(r); return true;
  }
  const at = id => `finance/files/${id}`, there = async path => { const r = await call(path); return r.status === 404 ? null : check(r).json(); };
  async function upload(id) {
    const box = await read('files', id); if (!box) return write('kept', `wait:${id}`, undefined);
    for (let i = 0; i < 6; i++) { if (await send(at(id), box) || await there(at(id))) return write('kept', `wait:${id}`, undefined); await new Promise(ok => setTimeout(ok, 400 * (i + 1))); }
    throw new Error('busy');
  }
  async function exchange() {
    // The documents go first, so another device never hears of one that is not there yet.
    for (const id of files()) if (await read('kept', `wait:${id}`)) { await alone('marmi-sync', () => upload(id)); await count(); changed(false); }
    await alone('marmi-sync', async () => {
      for (let i = 0; i < 6; i++) {
        const far = await there(DOC), theirs = far ? await openDoc(raw(far.content)) : {}, before = doc; await keep(theirs);
        if (!sameDoc(before, doc)) changed(true);
        if (far && sameDoc(doc, theirs)) return; if (!far && !Object.keys(doc).length) return;
        if (await send(DOC, await sealDoc(doc), far?.sha)) return;
      }
      throw new Error('busy');
    });
  }
  function soon(ms = 1800) { if (!token()) return; clearTimeout(timer); timer = setTimeout(sync, ms); }
  async function sync() {
    if (!token() || !navigator.onLine || busy) return busy && soon();
    busy = true;
    try { await exchange(); state.at = new Date().toISOString(); state.bad = ''; } catch (e) { if (e instanceof Refused) state.bad = e.message; else { console.warn(e); soon(20000); } } finally { busy = false; }
    await count(); changed(false);
  }
  await count(); soon(500);
  addEventListener('online', () => soon(500));

  const stamp = id => { const now = new Date().toISOString(), old = doc[id]?.at || ''; return now > old ? now : new Date(+new Date(old) + 1).toISOString(); };
  return {
    get: id => { const x = doc[id]; return x && !x.gone ? x : null; },
    all: kind => Object.entries(doc).filter(([k, x]) => k.startsWith(kind + ':') && !x.gone).map(([k, x]) => ({ ...x, id: k.slice(kind.length + 1) })),
    put: async (id, value) => { await keep({ [id]: { ...value, at: stamp(id) } }); soon(); },
    drop: async id => { await keep({ [id]: { gone: true, at: stamp(id) } }); soon(); },
    async addFile(info, bytes) {
      const id = [...crypto.getRandomValues(new Uint8Array(9))].map(x => x.toString(16).padStart(2, '0')).join('');
      await write('files', id, await seal(bytes)); await write('kept', `wait:${id}`, 1); await keep({ [`file:${id}`]: { ...info, size: bytes.byteLength, at: new Date().toISOString() } }); await count(); soon(300); return id;
    },
    async file(id) {
      let box = await read('files', id);
      if (!box) {
        if (!token()) throw new Error('الملف مرفوع من جهاز ثاني. اربط هذا الجهاز بالمزامنة عشان يوصلك.');
        const r = await call(at(id), {}, 'application/vnd.github.raw+json'); if (r.status === 404) throw new Error('الملف ما وصل من الجهاز الثاني بعد. جرب بعد شوي.'); box = await check(r).arrayBuffer(); await write('files', id, box);
      }
      return unseal(box);
    },
    async dropFile(id) {
      await keep({ [`file:${id}`]: { gone: true, at: stamp(`file:${id}`) } }); await write('files', id, undefined); await write('kept', `wait:${id}`, undefined); await count(); soon();
      if (token() && navigator.onLine) alone('marmi-sync', async () => { const x = await there(at(id)); if (x) await call(at(id), { method: 'DELETE', body: JSON.stringify({ message: 'finance', sha: x.sha }) }); }).catch(e => console.warn(e));
    },
    sync, state: () => ({ ...state, linked: !!token(), busy }),
    // One sealed file with everything in it. It opens with the same admin login only.
    async backup() {
      const all = {}, lost = []; for (const id of files()) { try { await this.file(id); all[id] = b64(await read('files', id)); } catch { lost.push(id); } }
      return { text: JSON.stringify({ kind: KIND, at: new Date().toISOString(), doc: b64(await sealDoc(doc)), files: all }), lost: lost.length };
    },
    async restore(text) {
      let x; try { x = JSON.parse(text); } catch {} if (x?.kind !== KIND) throw new Error('هذا الملف ليس نسخة من المالية');
      const theirs = await openDoc(raw(x.doc)); for (const [id, box] of Object.entries(x.files)) if (!await read('files', id)) { const bytes = raw(box); await unseal(bytes); await write('files', id, bytes.buffer); await write('kept', `wait:${id}`, 1); }
      await keep(theirs); await count(); soon(300); changed(true);
    },
  };
}
