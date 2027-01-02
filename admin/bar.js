// The icons of the bar in the order each person likes. The order is kept on the device and, for the account, on the server (live/team.js), so it is the same on every phone of theirs.
import { h, button, toast } from './ui.js?v=20270103b';
import { call } from './crew.js?v=20270103b';
const KEY = 'marmi-bar-order', WORD = /^[a-z]{2,12}$/;
// `deal`: the key of this sign-in, the account, the icons as they stand without a choice, their names and pictures, and how to put them in a new order.
let deal = null, mine = null;
const at = user => `${KEY}-${user}`, read = user => { try { const x = JSON.parse(localStorage.getItem(at(user))); return Array.isArray(x?.list) ? x : null; } catch { return null; } }, write = () => { try { localStorage.setItem(at(deal.user), JSON.stringify(mine)); } catch { /* kept until the page closes */ } };
const clean = l => Array.isArray(l) ? [...new Set(l.filter(k => typeof k === 'string' && WORD.test(k)))] : [];
// The chosen order, with what the account was given since standing after the icon it follows at first. Nothing it may not open is added.
export function ordered(keys, list) {
  const out = clean(list).filter(k => keys.includes(k)); if (!out.length) return keys;
  keys.forEach((k, i) => { if (!out.includes(k)) out.splice(i ? out.indexOf(keys[i - 1]) + 1 : 0, 0, k); }); return out;
}
export const firstOrder = (user, keys) => ordered(keys, read(user)?.list);
const send = async () => { const was = mine; await call('/api/team/bar', { key: deal.key(), body: { list: was.list } }); was.wait = false; if (was === mine) write(); };
export function startBar(x) { deal = x; mine = read(x.user) || { list: [], wait: false }; }
// Asked beside the exchange of the work, so only once the server knows this device, and at most every minute unless a choice is waiting to leave.
let asked = 0;
export async function meetBar() {
  if (!deal || !mine.wait && Date.now() - asked < 6e4) return; asked = Date.now();
  try { if (mine.wait) return await send(); const { list } = await call('/api/team/bar', { key: deal.key() }), now = clean(list); if (mine.wait || now.join() === mine.list.join()) return; mine.list = now; write(); deal.put(ordered(deal.keys(), now)); } catch (e) { console.warn(e); }
}
function keepOrder(list) { mine = { list, wait: true }; write(); deal.put(ordered(deal.keys(), list)); deal.soon(); toast(list.length ? 'انحفظ ترتيبك' : 'رجع الترتيب الأساسي'); }

// The sheet where they are put in order: by the handle under the finger, or by the two arrows.
export function arrange() {
  if (!deal || document.querySelector('.bar-box')) return; const keys = deal.keys(), list = h('ol', { class: 'bar-list' });
  const row = k => { const name = deal.name(k), li = h('li', { 'data-k': k }, h('span', { class: 'bar-grip', 'aria-hidden': 'true' }), deal.icon(k), h('b', {}, name), ...[['up', `قدم ${name}`, -1], ['down', `أخر ${name}`, 1]].map(([c, t, way]) => h('button', { type: 'button', class: `bar-${c}`, 'aria-label': t, 'data-free': '', onclick: e => { const other = way < 0 ? li.previousElementSibling : li.nextElementSibling; if (!other) return; way < 0 ? other.before(li) : other.after(li); li.scrollIntoView({ block: 'nearest' }); e.currentTarget.focus({ preventScroll: true }); } }))); return li; };
  list.append(...ordered(keys, mine.list).map(row));
  let held = null; const end = () => { held?.classList.remove('held'); held = null; };
  list.addEventListener('pointerdown', e => { if (!e.target.closest('.bar-grip')) return; held = e.target.closest('li'); held.classList.add('held'); list.setPointerCapture(e.pointerId); e.preventDefault(); });
  list.addEventListener('pointermove', e => { if (!held) return; const box = list.getBoundingClientRect(); if (e.clientY < box.top + 40) list.scrollTop -= 9; else if (e.clientY > box.bottom - 40) list.scrollTop += 9; const over = [...list.children].find(li => { const r = li.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; }); if (!over || over === held) return; const r = over.getBoundingClientRect(), down = held.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING; if (down ? e.clientY > r.top + r.height / 2 : e.clientY < r.top + r.height / 2) down ? over.after(held) : over.before(held); });
  list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end);
  const d = h('dialog', { class: 'ask bar-box', 'data-free': '', 'aria-label': 'ترتيب الأيقونات' }, h('h2', {}, 'ترتيب الأيقونات'), h('p', { class: 'muted' }, 'اسحب الأيقونة من الخطوط، أو استخدم السهمين. الأولى فوق هي أول أيقونة على اليمين.'), list,
    h('div', { class: 'row' }, button('حفظ', () => { const now = [...list.children].map(li => li.dataset.k); keepOrder(now.join() === keys.join() ? [] : now); d.close(); }, 'btn gold'), button('الترتيب الأساسي', () => { list.replaceChildren(...keys.map(row)); }, 'btn ghost'), button('إلغاء', () => d.close(), 'btn ghost')));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
export const barCard = () => deal && h('section', { class: 'card bar-card' }, h('h2', {}, 'أيقونات الشريط'), h('p', {}, 'رتبها مثل ما يناسبك. ترتيبك ينحفظ لحسابك، وتقدر تفتحه كمان بضغطة مطولة على أي أيقونة في الشريط.'), h('div', { class: 'row', 'data-free': '' }, button('ترتيب الأيقونات', arrange, 'btn')));
// A long press on the bar opens the same sheet. The icon under the finger is not opened by it.
export function holdBar(dock) {
  let timer = 0, from = null, done = false; const off = () => { clearTimeout(timer); from = null; };
  dock.addEventListener('pointerdown', e => { done = false; off(); if (!e.target.closest('button:not(.more)')) return; from = [e.clientX, e.clientY]; timer = setTimeout(() => { done = true; from = null; navigator.vibrate?.(12); arrange(); }, 560); });
  dock.addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 9) off(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) dock.addEventListener(t, off);
  dock.addEventListener('click', e => { if (done) { done = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true); dock.addEventListener('contextmenu', e => e.preventDefault());
}
