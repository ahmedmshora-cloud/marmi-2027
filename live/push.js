// The notices of the committee's site, sent by this server itself: the keys are made here once and never leave, and each message is sealed for the one device it goes to (RFC 8291, RFC 8292).
const enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...l) => { const out = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of l) { out.set(x, at); at += x.length; } return out; };
// Only the push services of the browsers themselves. This server calls no other address, whatever a device says.
const HOSTS = /^https:\/\/([\w-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com)\//;
export const fits = s => typeof s?.endpoint === 'string' && s.endpoint.length < 900 && HOSTS.test(s.endpoint) && /^[\w-]{86,88}$/.test(s.keys?.p256dh || '') && /^[\w-]{20,24}$/.test(s.keys?.auth || '');
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, DH = { name: 'ECDH', namedCurve: 'P-256' };
export async function newKeys() { const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) }; }
const derive = async (ikm, salt, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
export async function sealed(sub, text) {
  const to = raw(sub.keys.p256dh), own = await crypto.subtle.generateKey(DH, true, ['deriveBits']), from = new Uint8Array(await crypto.subtle.exportKey('raw', own.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', to, DH, false, []) }, own.privateKey, 256)), ikm = await derive(secret, raw(sub.keys.auth), join(enc.encode('WebPush: info\0'), to, from), 32);
  const key = await derive(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16), iv = await derive(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), from, box);
}
// A pass for one push service, good for twelve hours and kept while it lasts.
const passes = new Map();
async function pass(keys, origin) {
  const had = passes.get(origin), now = Math.floor(Date.now() / 1000); if (had?.pub === keys.pub && had.until - now > 3600) return had.text;
  const until = now + 43200, head = `${b64(enc.encode('{"typ":"JWT","alg":"ES256"}'))}.${b64(enc.encode(JSON.stringify({ aud: origin, exp: until, sub: 'https://marmi.live' })))}`, key = await crypto.subtle.importKey('jwk', keys.jwk, EC, false, ['sign']);
  const text = `vapid t=${head}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)))}, k=${keys.pub}`; passes.set(origin, { pub: keys.pub, until, text }); return text;
}
// true when it was taken, null when the device is no longer there, false when it may come back.
export async function push(keys, sub, message, ttl = 1500, out = fetch) {
  try {
    const r = await out(sub.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { ttl: String(ttl), urgency: 'high', 'content-type': 'application/octet-stream', 'content-encoding': 'aes128gcm', authorization: await pass(keys, new URL(sub.endpoint).origin) }, body: await sealed(sub, JSON.stringify(message)) });
    return r.ok ? true : r.status === 404 || r.status === 410 ? null : false;
  } catch { return false; }
}
