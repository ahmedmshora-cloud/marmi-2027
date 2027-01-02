// The notices on a phone: a reminder half an hour before a period, and, for admin, results that wait. The server sends them (live/push.js); this asks the phone's permission, and leaves there the times to be told of.
import { h, button, toast } from './ui.js?v=20270102z';
import { call } from './crew.js?v=20270102z';
const LATER = 'marmi-bell-later', SENT = 'marmi-bell', IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), now = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() || null;
let key = '', on = false, deal = null;
// `deal`: the key of this sign-in, the reminders, whether this is admin, and how to draw the page again.
export async function startBell(x) {
  deal = x; if (!can()) return; const sub = await now().catch(() => null); on = !!sub && Notification.permission === 'granted' && !!keep(SENT);
  if (on) await tell(sub).catch(e => console.warn(e)); else if (Notification.permission !== 'denied') key = (await call('/api/team/bell', { key: x.key() }).catch(() => ({}))).key || '';
  x.again(); setInterval(() => { if (on && !document.hidden) now().then(s => s && tell(s)).catch(e => console.warn(e)); }, 300000);
}
// The times change with the schedule, so they are sent again when they are not what the server was told.
async function tell(sub, force) { const list = deal.list(), mark = `${deal.key().slice(-8)}|${sub.endpoint.slice(-16)}|${JSON.stringify(list)}`; if (!force && keep(SENT) === mark) return; await call('/api/team/bell', { key: deal.key(), body: { sub: sub.toJSON(), list } }); keep(SENT, mark); }
async function turnOn() {
  // An iPhone lets the question be asked only at the touch itself, so nothing is waited for before it.
  const ask = Notification.requestPermission(); if (await ask !== 'granted') { deal.again(); throw new Error('الجوال ما سمح بالإشعارات. فعلها من إعدادات الجوال لهذا التطبيق وجرب مرة ثانية'); }
  key ||= (await call('/api/team/bell', { key: deal.key() })).key; const r = await navigator.serviceWorker.ready; let sub = await r.pushManager.getSubscription();
  if (sub && !keep(SENT)) { await sub.unsubscribe(); sub = null; } sub ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  await tell(sub, true); on = true; deal.again(); toast('اشتغلت الإشعارات على هذا الجهاز');
}
export async function stopBell() { on = false; keep(SENT, null); const sub = can() && await now().catch(() => null); if (!sub) return; const end = sub.endpoint; await sub.unsubscribe().catch(() => {}); if (deal) await call('/api/team/bell', { key: deal.key(), body: { off: end } }).catch(() => {}); }
const what = () => deal?.admin ? 'تذكير قبل كل فترة بنصف ساعة، وتنبيه لما توصل نتائج بانتظار اعتمادك أو يتأجل موعد أو يتحدد موعد جديد.' : 'تذكير قبل كل فترة منافسات بنصف ساعة.';
export function bellCard() {
  if (!deal) return null; const no = can() && Notification.permission === 'denied';
  return h('section', { class: 'card bell' }, h('h2', {}, 'الإشعارات'), h('p', {}, !can() ? IOS ? 'الإشعارات على الآيفون تشتغل من التطبيق فقط: أضف الموقع لشاشتك الرئيسية، افتحه من الأيقونة، وارجع لهذه الصفحة.' : 'المتصفح هذا ما يدعم الإشعارات.' : no ? 'الإشعارات مقفلة من إعدادات الجوال لهذا التطبيق. افتحها من هناك وارجع هنا.' : what()),
    can() && !no && h('div', { class: 'row', 'data-free': '' }, on ? [button('جرب إشعار', async () => { const s = await now(); if (!s) { on = false; deal.again(); throw new Error('الإشعارات وقفت على هذا الجهاز، شغلها من جديد'); } await call('/api/team/bell', { key: deal.key(), body: { sub: s.toJSON(), test: true } }); }, 'btn'), button('إيقاف الإشعارات', async () => { await stopBell(); deal.again(); toast('وقفت الإشعارات على هذا الجهاز'); }, 'btn ghost')] : button('تشغيل الإشعارات', turnOn, 'btn gold big')));
}
// Offered once on the first page of the application itself; the page of saving always has it.
export function bellOffer() {
  const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; if (!deal || on || !alone || !can() || Notification.permission !== 'default' || keep(LATER)) return null;
  return h('section', { class: 'card bell' }, h('h2', {}, 'شغل الإشعارات'), h('p', {}, what()), h('div', { class: 'row', 'data-free': '' }, button('تشغيل الإشعارات', turnOn, 'btn gold'), button('بعدين', () => { keep(LATER, '1'); deal.again(); }, 'btn ghost')));
}
export const badge = n => { try { (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch?.(() => {}); } catch { /* not on this phone */ } };
