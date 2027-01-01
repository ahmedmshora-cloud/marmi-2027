// The accounts of the working team: a name and a password, from any device, with no link to open first. Admin makes them, gives each its work, resets and stops them (users.js), and the server of marmi.live keeps them (live/team.js).
// The password never leaves the device. Two things are worked out from it: a proof the server knows the account by, and a key that opens the account's own envelope. The envelope holds the key of the data, so the server hands out what it cannot read.
const enc = new TextEncoder(), hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), rawOf = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
const text64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const mac = async (key, text) => hexOf(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(text)));
const aes = hex => crypto.subtle.importKey('raw', rawOf(hex), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function shut(hex, value) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: text64(iv), box: text64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(hex), enc.encode(JSON.stringify(value)))) }; }
export async function unshut(hex, x) { const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(x.iv) }, await aes(hex), raw(x.box)).catch(() => null); return plain && JSON.parse(new TextDecoder().decode(plain)); }

// From the key the working devices share: what the team's data is sealed under, and what lets such a device take part in the shared copy. Neither leads back to it.
export const teamKeys = async shared => ({ team: await mac(rawOf(shared), 'marmi-team-v1'), work: await mac(rawOf(shared), 'marmi-team-post-v1') });
// From the admin login alone: what the server knows admin by, and what seals the keys of the accounts for admin.
export const bossKeys = async secret => ({ boss: await mac(enc.encode(secret), 'marmi-boss-v1'), safe: await mac(enc.encode(secret), 'marmi-boss-safe-v1') });

// ---------- what an account may open and change. A list of marks: `p:…` is a menu it sees, a bare name is a menu it also changes.
// [menu, its name, what changing it is called (none: it is only looked at)]. The home page and the saving page are always there.
export const MENUS = [['stats', 'إحصائيات المهرجان'], ['person', 'كشف شخص أو فريق'], ['enter', 'رصد النتائج', 'results'], ['look', 'معاينة الطيور', 'look'], ['names', 'كشوف أسماء الأيام الباقية'], ['day', 'التقرير اليومي'], ['kass', 'ملفات قناة الكأس'], ['plan', 'جدول المهرجان والمواعيد', 'plan'], ['shifts', 'سجل تحركات القرعة'], ['moves', 'نقل الملكية'], ['teams', 'الفرق المشاركة', 'teams'], ['boxes', 'ملصقات الصناديق', 'boxes'], ['draw', 'القرعة والمجموعات'], ['sheets', 'الكشوف والطباعة'], ['data', 'سجل المشاركين', 'data'], ['money', 'مالية الجوائز'], ['staff', 'سجل عمل الموظفين']];
// Some of the sections only. None named is all of them.
export const ONLY = [['hadad', 'هدد التحدي'], ['tala', 'الطلع'], ['dawo', 'الدعو'], ['saluki', 'السلوقي']];
const EDITS = MENUS.map(x => x[2]).filter(Boolean), SECTIONS = ONLY.map(x => x[0]);
export const MAY = [...MENUS.map(([k]) => `p:${k}`), ...EDITS, 'print', 'wait', 'swap', ...SECTIONS];
// `wait`: what it records is not final until admin approves it. `swap`: it may change the bird a participant of هدد التحدي brings.
export const writes = may => may.some(x => EDITS.includes(x));
export const covers = (may, kind) => !may.some(x => SECTIONS.includes(x)) || may.includes(kind);
// The shared work travels in parts, each sealed by itself under its name, so the server can refuse a part an account was not given without reading it.
export function mayWrite(may, part) {
  const [what, kind] = part.split(':'), any = (...l) => l.some(x => may.includes(x));
  return what === 'race' ? any('results') && covers(may, kind) : what === 'set' ? any('results', 'plan') && covers(may, kind) : what === 'edits' ? any('data', 'look') : what === 'teams' || what === 'boxes' ? any(what) : what === 'acts' && writes(may);
}
const BY_SLOT = ['draws', 'results', 'finalists'], REST = ['added', 'gone', 'moves', 'kin', 'wiped', 'whys', 'seen'];
export function parted(doc, kindOf) {
  const out = { edits: { edits: doc.edits, log: doc.log }, teams: { teams: doc.teams }, boxes: { boxes: doc.boxes }, acts: { acts: doc.acts }, base: Object.fromEntries(REST.map(k => [k, doc[k]])) }, at = (n, k) => (out[n] ||= {})[k] ||= {};
  for (const k of BY_SLOT) for (const [id, v] of Object.entries(doc[k] || {})) at(`race:${kindOf(id)}`, k)[id] = v; for (const [id, v] of Object.entries(doc.set || {})) at(`set:${kindOf(id)}`, 'set')[id] = v;
  for (const [id, v] of Object.entries(doc.swaps || {})) at(`race:${kindOf(id)}`, 'swaps')[id] = v;
  for (const x of doc.shifts || []) { const o = out[`race:${kindOf(x.slot)}`] ||= {}; (o.shifts ||= []).push(x); } return out;
}
export function whole(parts) {
  const out = { draws: {}, results: {}, finalists: {}, set: {}, swaps: {}, shifts: [] }; for (const x of Object.values(parts)) for (const [k, v] of Object.entries(x)) if (k === 'shifts') out.shifts.push(...v); else if (k in out) Object.assign(out[k], v); else out[k] = v;
  out.shifts.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0); return out;
}
// Ready choices. Each is only a start: admin changes any of it, for any account, at any time.
const see = (...l) => l.map(k => `p:${k}`), ALL = see(...MENUS.map(x => x[0])), race = kind => [...see('stats', 'person', 'enter', 'day', 'plan', 'draw', 'sheets'), 'results', 'print', kind];
export const KINDS = [['الإدارة العليا، عرض كل القوائم', [...ALL, 'print']], ['الإعلام، عرض فقط', see('stats', 'enter', 'day', 'kass', 'plan', 'draw')], ['المحاسب', [...see('money', 'enter', 'person'), 'print']], ['التجهيزات والطباعة', [...see('day', 'kass', 'plan', 'boxes', 'draw', 'sheets'), 'print']], ['رصد هدد التحدي، بمراجعة admin', [...see('enter', 'names', 'look'), 'results', 'look', 'hadad', 'wait', 'swap']], ['رصد الطلع', race('tala')], ['رصد الدعو', race('dawo')], ['معاينة الطيور', [...see('look', 'draw', 'sheets'), 'look', 'print', 'hadad']], ['بيانات المشاركين والفرق', [...see('stats', 'person', 'teams', 'draw', 'sheets', 'data'), 'teams', 'data', 'print']]];
// The accounts asked for on 1 January 2027, made with one button while there are none.
export const FIRST = [['مدير المهرجان', 0], ['نائب مدير المهرجان', 0], ['رئيس اللجنة', 0], ['اللجنة الإعلامية', 1], ['المحاسب', 2], ['التجهيزات', 3], ['هدد التحدي', 4], ['الطلع', 5]].map(([t, i]) => [t, KINDS[i][1]]);
export const USER = /^marmi\d{2,3}$/;
const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
export const userOf = s => latin(s).toLowerCase().replace(/\s/g, '');
// Letters and digits that are not taken for one another. Twelve of them cannot be guessed, and the dashes need not be typed.
const SIGNS = 'abcdefghjkmnpqrstuvwxyz23456789';
export function newPassword() { let s = ''; while (s.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && s.length < 12) s += SIGNS[x % 31]; return s.match(/.{4}/g).join('-'); }
export async function keysOf(user, password) {
  const k = await crypto.subtle.importKey('raw', enc.encode(latin(password).toLowerCase().replace(/[^a-z0-9]/g, '')), 'PBKDF2', false, ['deriveBits']);
  const root = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`marmi-team-v1\n${user}`), iterations: 600000 }, k, 256));
  return { proof: await mac(root, 'proof'), wrap: await mac(root, 'wrap') };
}

// ---------- the server
const HOST = 'https://marmi.live';
export class Gone extends Error {}
export async function call(path, { key, body, method = body ? 'POST' : 'GET' } = {}) {
  let r; try { r = await fetch(HOST + path, { method, cache: 'no-store', signal: AbortSignal.timeout(20000), headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { authorization: `Bearer ${key}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); } catch { throw new Error('تعذر الوصول للسيرفر. تأكد من الإنترنت وجرب مرة ثانية'); }
  const x = await r.json().catch(() => ({})); if (r.ok) return x; if (r.status === 401 && x.gone) throw new Gone(x.error); throw Object.assign(new Error(x.error || 'السيرفر ما رد، جرب مرة ثانية'), { status: r.status });
}
// The shared copy of the work, read and written like the private repository (sync.js). An unchanged copy is not sent again.
export const desk = key => ({
  read: have => call(`/api/work?have=${encodeURIComponent(have || '')}`, { key }),
  // Only the parts that changed are sent.
  async write(parts, was) { try { return (await call('/api/work', { key, body: { was: was || '', parts } })).sha; } catch (e) { if (e.status === 409) return false; throw e; } },
});
