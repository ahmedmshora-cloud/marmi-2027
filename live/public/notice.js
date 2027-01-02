// «نبّهني»: the notices of the visitor's own names on this phone: his turn, his result and the birds that run again (crowd.js on the server sends them). Off until he asks.
import { h } from './ui.js';
import { alone } from './app.js';
import { fold } from './seasons.js';
import { saved } from './mine.js';
const KEY = 'my-bell', WEEK = 7 * 864e5, IOS = /iPhone|iPod|iPad/.test(navigator.userAgent), able = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const KINDS = [['eve', 'الموعد قبل يوم', 'الساعة 8 مساء'], ['day', 'يوم المسابقة', 'قبل التواجد بساعة'], ['result', 'النتيجة', 'بعد إعلانها'], ['again', 'موعد الإعادة', 'عند تحديده']];
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = x => { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* a private window */ } };
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const on = () => able && !!read().on && Notification.permission === 'granted';
async function post(x) { const r = await fetch('/api/crowd', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x), signal: AbortSignal.timeout?.(20000) }), y = await r.json().catch(() => ({})); if (!r.ok) throw new Error(y.error || ''); return y; }
async function address() {
  const reg = await navigator.serviceWorker.ready, had = await reg.pushManager.getSubscription(); if (had) return had;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw((await (await fetch('/api/crowd')).json()).key) });
}
// The server holds the names as they are on this phone now. Sent again only when something changed, and once a week.
async function put(test) {
  const x = read(), sub = (await address()).toJSON(), names = saved().map(m => m.name), mark = JSON.stringify([sub.endpoint, names.map(fold).sort(), x.tells || {}]); if (!test && x.mark === mark && Date.now() - x.at < WEEK) return;
  await post({ sub: { endpoint: sub.endpoint, keys: sub.keys }, names, tells: x.tells, ...(test && { test: true }) }); write({ ...read(), on: true, mark, at: Date.now() });
}
let wait = 0; export const sync = () => { if (!on()) return; clearTimeout(wait); wait = setTimeout(() => put().catch(() => {}), 1200); };
async function stop() { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); write({ tells: read().tells }); if (sub) { await post({ off: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); } }
let wide = false, busy = false, told = '';
export function bell(redraw) {
  const say = t => { told = t; redraw(); }, text = told && h('p', { class: 'note', role: 'status' }, told);
  if (on()) { const tells = read().tells || {};
    return h('details', { class: 'bell', open: wide, ontoggle: e => { wide = e.currentTarget.open; } }, h('summary', {}, 'الإشعارات تعمل على هذا الجوال'), h('div', { class: 'kinds' }, KINDS.map(([k, t, s]) => h('label', {}, h('span', {}, h('b', {}, t), h('small', {}, s)), h('input', { type: 'checkbox', role: 'switch', checked: tells[k] !== false, onchange: e => { const x = read(); write({ ...x, tells: { ...x.tells, [k]: e.target.checked } }); sync(); } })))),
      h('button', { class: 'stop', onclick: () => stop().then(() => say('')) }, 'إيقاف الإشعارات'), text); }
  // An iPhone gives notices only to the site opened from its icon, and the names saved there are its own.
  if (IOS && !alone) return h('div', { class: 'bell' }, h('button', { class: 'ring', onclick: () => { say('على الآيفون تصلك الإشعارات من أيقونة مرمي: أضفها إلى شاشتك، افتح الموقع منها، احفظ اسمك، ثم اضغط «نبّهني».'); dispatchEvent(new Event('to-phone')); } }, 'نبّهني بموعدي ونتيجتي'), text);
  if (!able) return null;
  if (Notification.permission === 'denied') return h('p', { class: 'bell note' }, 'إشعارات مرمي موقوفة من إعدادات الجوال. فعّلها من هناك ثم افتح الصفحة من جديد.');
  return h('div', { class: 'bell' }, h('button', { class: 'ring', disabled: busy, onclick: async () => {
    // The phone asks only at a touch, so its question comes before anything else.
    busy = true; told = ''; try { const x = await Notification.requestPermission(); if (x !== 'granted') { busy = false; return say(x === 'denied' ? '' : 'لم تسمح للإشعارات بعد.'); } await put(true); wide = true; busy = false; say('وصلك الآن إشعار تجريبي.'); } catch (e) { busy = false; say(e.message && !/^[\x00-\x7f]*$/.test(e.message) ? e.message : 'تعذر التفعيل. تأكد من الاتصال وحاول مرة ثانية.'); }
  } }, 'نبّهني بموعدي ونتيجتي'), h('small', {}, 'لا نحفظ اسمك، بل رمزًا له مع عنوان الإشعارات، ويُحذفان عند الإيقاف.'), text);
}
// A notice that was touched opens its page in the window that is already open.
export const opened = go => { if (able) navigator.serviceWorker.addEventListener('message', e => { const p = e.data?.go; if (/^\/(f\/[0-9a-z]{7})?$/.test(p || '')) go(p); }); sync(); };
