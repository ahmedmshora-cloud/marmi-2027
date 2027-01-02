// Entering with the face or the finger of the phone, in place of the password. The phone keeps a passkey for this site alone and uses it only after it has known its owner.
// The passkey does two things: it signs, so the server knows the account (live/team.js), and it gives a secret that never leaves the phone, which opens the account's envelope. The server holds that envelope sealed and cannot read it.
import { h, button, toast, when } from './ui.js?v=20270102x';
import { call, shut, unshut } from './crew.js?v=20270102x';
const MINE = 'marmi-pass', LATER = 'marmi-pass-later', keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const enc = new TextEncoder(), raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), text = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
// A passkey belongs to one address. The old address of the site has none.
const HOME = () => ['marmi.live', 'localhost'].includes(location.hostname), HERE = () => HOME() && !!globalThis.PublicKeyCredential && !!navigator.credentials, IOS = /iPhone/.test(navigator.userAgent), NAME = IOS ? 'بصمة الوجه' : 'البصمة';
const salt = () => crypto.subtle.digest('SHA-256', enc.encode('marmi-pass-v1')), phone = () => innerWidth < 760 ? 'phone' : 'computer';
async function keyOf(secret) { return hex(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode('marmi-pass-box-v1') }, await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']), 256)); }
const NOT = 'هذا الجهاز ما يدعم الدخول بالبصمة لهذا الموقع. كلمة المرور تبقى مثل ما هي';
const why = e => e?.name === 'NotAllowedError' || e?.name === 'AbortError' ? 'ما اكتمل الدخول بالبصمة. جرب مرة ثانية أو ادخل بكلمة المرور' : e?.name === 'InvalidStateError' ? 'البصمة مفعلة على هذا الجهاز من قبل' : e?.message && /[\u0600-\u06ff]/.test(e.message) ? e.message : NOT;
const sign = async (challenge, more) => navigator.credentials.get({ publicKey: { challenge, rpId: location.hostname, userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: await salt() } } }, ...more } });

// An iPhone gives the secret from version 18 on.
const old = () => IOS && +(navigator.userAgent.match(/OS (\d+)_/)?.[1] || 99) < 18;

// ---------- the door. The question of the server is asked for before the touch, so the phone's own window opens at the touch itself.
export const waiting = () => HERE() && !!keep(MINE);
let asked = null; const ask = () => asked = call('/api/team/pass/ask', { body: {} }).then(x => ({ ...x, at: Date.now() })); export const ready = () => { ask().catch(() => { asked = null; }); };
// Returns what the server gave, with the account's envelope opened.
export async function enter() {
  try {
    let q = await asked; if (!q || Date.now() - q.at > 200e3) q = await ask(); asked = null; const c = await sign(raw(q.challenge)), first = c.getClientExtensionResults().prf?.results?.first, r = c.response; if (!first) throw new Error(NOT);
    const x = await call('/api/team/pass/in', { body: { id: c.id, auth: text(r.authenticatorData), client: text(r.clientDataJSON), sig: text(r.signature), device: phone() } }), own = await unshut(await keyOf(first), x.sealed); if (!own) throw new Error('البصمة ما فتحت الحساب. ادخل بكلمة المرور وفعلها من جديد');
    return { ...x, own };
  } catch (e) { ready(); if (e.status === 410) keep(MINE, null); throw new Error(why(e), { cause: e }); }
}

// ---------- inside. `deal`: the key of this sign-in, the account and its title, what its envelope holds, and how to draw the page again.
let deal = null, list = null, able = false;
// `bad`: the list of the account's phones did not come. It is asked for again when the page comes back to the eye.
let bad = false;
export async function startPass(x) {
  deal = x; if (!HERE()) return x.again(); await look(); x.again();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (bad || !able)) look().then(changed => changed && deal.again()); });
}
async function look() { const was = `${bad}${able}${!!list}`; able = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false); try { if (able || keep(MINE)) await load(); else list = []; bad = false; } catch (e) { bad = true; console.warn(e); } return was !== `${bad}${able}${!!list}`; }
const load = async () => { list = (await call('/api/team/pass', { key: deal.key() })).list; if (keep(MINE) && !list.some(p => p.id === keep(MINE))) keep(MINE, null); };
const on = () => !!keep(MINE) && !!list?.some(p => p.id === keep(MINE));
async function turnOn() {
  try {
    const { challenge } = await call('/api/team/pass/ask', { body: {} }), c = await navigator.credentials.create({ publicKey: { rp: { id: location.hostname, name: 'إدارة مرمي 2027' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: deal.user, displayName: deal.title }, challenge: raw(challenge), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], timeout: 60000, attestation: 'none', authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, excludeCredentials: (list || []).map(p => ({ type: 'public-key', id: raw(p.id) })), extensions: { prf: { eval: { first: await salt() } } } } });
    const prf = c.getClientExtensionResults().prf; let first = prf?.results?.first; if (!first && prf?.enabled === false || !prf) throw new Error(NOT);
    // Some phones give the secret only at a signing, so it is asked for once more.
    if (!first) first = (await sign(crypto.getRandomValues(new Uint8Array(32)), { allowCredentials: [{ type: 'public-key', id: c.rawId }] })).getClientExtensionResults().prf?.results?.first; if (!first) throw new Error(NOT);
    const r = c.response, x = await call('/api/team/pass/add', { key: deal.key(), body: { id: c.id, client: text(r.clientDataJSON), pub: text(r.getPublicKey()), alg: r.getPublicKeyAlgorithm(), box: await shut(await keyOf(first), deal.own()), device: phone() } });
    list = x.list; keep(MINE, c.id); deal.again(); toast(`اشتغل الدخول بـ${NAME} على هذا الجهاز`);
  } catch (e) { throw new Error(why(e), { cause: e }); }
}
const turnOff = id => async () => { list = (await call('/api/team/pass/off', { key: deal.key(), body: { id } })).list; if (id === keep(MINE)) keep(MINE, null); deal.again(); toast('وقف الدخول بالبصمة من هذا الجهاز'); };
const WHAT = 'تفتح الموقع بنظرة أو لمسة بدل كلمة المرور. بصمتك تبقى في جهازك وما توصل لنا، وكلمة المرور تبقى شغالة.';
// Why it cannot be turned on here, and what to do about it. Said on the card, so that it is never simply missing.
const stop = () => !HOME() ? ['البصمة تشتغل على عنوان marmi.live/admin، وأنت فاتح العنوان القديم.', IOS ? 'افتح marmi.live/admin في Safari، أضفه للشاشة الرئيسية، وادخل منه بنفس اسمك وكلمة مرورك. بعدها فعلها من هذه الصفحة.' : 'افتحه وادخل بنفس اسمك وكلمة مرورك، وفعلها من هذه الصفحة.']
  : old() ? ['الدخول بالبصمة يحتاج iOS 18 أو أحدث.', 'حدث الجوال من الإعدادات، عام، تحديث البرنامج، وارجع لهذه الصفحة.'] : !HERE() ? ['المتصفح هذا ما يدعم الدخول بالبصمة.', IOS ? 'افتح الموقع من Safari أو من أيقونته على شاشتك.' : 'كلمة المرور تبقى مثل ما هي.'] : null;
export function passCard() {
  if (!deal) return null; const no = stop(), card = (...x) => h('section', { class: 'card bell pass-card' }, h('h2', {}, `الدخول بـ${NAME}`), ...x), line = (t, more) => [h('p', {}, h('b', {}, t)), h('p', {}, more)];
  if (no) return card(...line(...no), !HOME() && h('div', { class: 'row', 'data-free': '' }, h('a', { class: 'btn gold big', href: 'https://marmi.live/admin/', target: '_blank', rel: 'noopener' }, 'فتح marmi.live/admin')));
  if (!list && !bad) return card(h('p', { class: 'muted' }, 'لحظة...'));
  if (bad) return card(...line('ما وصلنا للسيرفر الحين.', 'تأكد من الإنترنت وجرب مرة ثانية.'), h('div', { class: 'row', 'data-free': '' }, button('جرب مرة ثانية', async () => { await look(); deal.again(); if (bad) throw new Error('ما وصلنا للسيرفر. جرب بعد شوي'); }, 'btn gold big')));
  return card(on() ? h('p', {}, `شغال على هذا الجهاز. المرة الجاية اضغط «دخول بـ${NAME}» في صفحة الدخول.`) : able ? h('p', {}, WHAT) : line(IOS ? 'بصمة الوجه أو رمز القفل غير مفعلين على هذا الجوال.' : 'هذا الجهاز ما فيه بصمة مفعلة.', IOS ? 'فعلهم من الإعدادات، Face ID ورمز الدخول، وارجع لهذه الصفحة.' : 'فعل البصمة من إعدادات الجهاز وارجع لهذه الصفحة.'), !on() && (able || IOS) && h('div', { class: 'row', 'data-free': '' }, button(`تفعيل ${NAME}`, turnOn, 'btn gold big')),
    list.length > 0 && h('ul', { class: 'log crew', 'data-free': '' }, list.map(p => h('li', {}, h('div', {}, h('b', {}, `${p.device === 'phone' ? 'جوال' : 'كمبيوتر'}${p.id === keep(MINE) ? ' (هذا الجهاز)' : ''}`), h('br'), h('small', {}, p.seen ? `آخر دخول ${when(p.seen)}` : `تفعل ${when(p.made)}`)), button('إيقاف', turnOff(p.id), 'btn ghost small')))));
}
// Offered once on the first page; the page of saving always has it.
export function passOffer() {
  if (!deal || stop() || !able || !list || on() || keep(LATER) || phone() !== 'phone') return null;
  return h('section', { class: 'card bell pass-card' }, h('h2', {}, `ادخل بـ${NAME}`), h('p', {}, WHAT), h('div', { class: 'row', 'data-free': '' }, button(`تفعيل ${NAME}`, turnOn, 'btn gold'), button('بعدين', () => { keep(LATER, '1'); deal.again(); }, 'btn ghost')));
}
export const doorName = `دخول بـ${NAME}`;
