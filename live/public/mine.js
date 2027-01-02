// «موعدي»: the visitor keeps names on this device only, and every visit begins with how long is left until their turn.
import { h, dayName, dayText, raceTitle } from './ui.js';
import { whole } from './art.js';
import { title } from './stage.js';
import { fold } from './seasons.js';
import { order } from './core.js';
import { was, SOON } from './late.js';
import { alone } from './app.js';
import { bell, sync } from './notice.js';
const KEY = 'my-names', OLD = 'my-name', MOST = 8;
// Several names, for a family or a team. They are written on this device and nowhere else.
export const saved = () => { try { const x = JSON.parse(localStorage.getItem(KEY)) || [JSON.parse(localStorage.getItem(OLD))]; return Array.isArray(x) ? x.filter(m => typeof m?.name === 'string' && m.name) : []; } catch { return []; } };
const store = all => { try { localStorage.setItem(KEY, JSON.stringify(all)); localStorage.removeItem(OLD); sync(); return true; } catch { return false; } }; // refused in a private window
export const has = name => saved().some(m => fold(m.name) === fold(name)), full = () => saved().length >= MOST;
let shown = ''; // the name whose turn is open on the card
const entry = (rows, name) => ({ name, chips: [...new Set(rows.filter(e => fold(e.x.name) === fold(name)).map(e => e.x.chip).filter(Boolean))] });
export const drop = name => store(saved().filter(m => fold(m.name) !== fold(name)));
export function keep(rows, name) { if (!has(name) && (full() || !store([...saved(), entry(rows, name)]))) return false; shown = fold(name); return true; }
// By the name. When the name was corrected in the draw, by the chips that were kept with it.
export function turns(rows, me) {
  const k = fold(me.name), by = rows.filter(e => fold(e.x.name) === k); if (by.length) return by; const c = new Set(me.chips), one = rows.find(e => e.x.chip && c.has(e.x.chip)); if (!one) return [];
  const now = entry(rows, one.x.name), others = saved().filter(m => fold(m.name) !== k); store(others.some(m => fold(m.name) === fold(now.name)) ? others : saved().map(m => fold(m.name) === k ? now : m)); return rows.filter(e => fold(e.x.name) === fold(one.x.name));
}
export const left = (date, today) => { const n = Math.round((new Date(date) - new Date(today)) / 864e5); return n <= 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يومًا`; };
const places = ns => (ns.length === 1 ? 'الترتيب ' : 'ترتيب طيورك ') + ns.join('، ');
// Inside the installed application there is no way back from a file, so there the phone's own sheet takes it.
async function toCalendar(e) {
  if (!alone || !navigator.canShare) return; e.preventDefault(); const link = e.currentTarget.href;
  try { const file = new File([await (await fetch(link)).blob()], 'marmi.ics', { type: 'text/calendar' }); if (navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] }); } catch (x) { if (x.name === 'AbortError') return; } open(link, '_blank');
}
const soon = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order(a, b);
let wide = false;
// The first two words are enough on a small button, unless two of the names begin alike.
const brief = (n, all) => { const two = x => x.split(/\s+/).slice(0, /^(?:عبد|بن|ابن)$/.test(x.split(/\s+/)[1]) ? 3 : 2).join(' '), s = two(n); return all.filter(x => two(x) === s).length > 1 ? n.split(/\s+/).slice(0, 4).join(' ') : s; };
export function card(rows, today, { add, remove, choose, link = () => null }) {
  const mine = saved().map(me => { const all = turns(rows, me), next = all.filter(e => e.r.off || e.r.date >= today).sort((a, b) => soon(a.r, b.r)); return { all, next, name: all[0]?.x.name || me.name }; }); if (!mine.length) return null;
  // The nearest turn stands first and is the one that is open, until another name is touched.
  mine.sort((a, b) => (a.next[0] ? 0 : 1) - (b.next[0] ? 0 : 1) || (a.next[0] ? soon(a.next[0].r, b.next[0].r) : 0)); const at = mine.find(m => fold(m.name) === shown) || mine[0], { all, next, name } = at, names = mine.map(m => m.name);
  const tabs = mine.length > 1 && h('div', { class: 'names', role: 'group', 'aria-label': 'الأسماء المحفوظة' }, mine.map(m => h('button', { 'aria-pressed': String(m === at), 'aria-label': m.name, onclick: () => { shown = fold(m.name); choose(); } }, h('b', {}, brief(m.name, names)), h('small', {}, m.next[0] ? m.next[0].r.off ? 'مؤجل' : left(m.next[0].r.date, today) : 'لا موعد'))));
  if (tabs) requestAnimationFrame(() => { const b = tabs.querySelector('[aria-pressed=true]').getBoundingClientRect(), y = tabs.getBoundingClientRect(); tabs.scrollLeft += b.left + b.width / 2 - y.left - y.width / 2; });
  const by = new Map(); for (const e of next) { if (!by.has(e.r)) by.set(e.r, []); by.get(e.r).push(e.x.n); } const [first, ...rest] = [...by];
  const foot = h('p', { class: 'ends' }, mine.length < MOST && h('button', { onclick: add }, 'إضافة اسم آخر'), h('button', { onclick: () => remove(name) }, mine.length > 1 ? 'إزالة هذا الاسم' : 'إزالة')), head = [h('h2', {}, mine.length > 1 ? 'مواعيدي' : 'موعدي'), tabs, whole(name)];
  if (!first) return h('section', { class: 'mine over' }, head, h('p', { class: 'where' }, all.length ? 'انتهت مواعيدك المعلنة. إذا تأهلت يظهر موعدك الجديد هنا.' : 'لا يوجد موعد معلن بهذا الاسم الآن.'), bell(choose), all.length > 0 && link(name), foot);
  const [r, ns] = first, day = left(r.date, today);
  return h('section', { class: 'mine over' + (r.date === today && !r.off ? ' now-mine' : '') }, head, h('p', { class: 'where' }, title(r), r.groups > 1 && `، المجموعة ${r.group}`, h('small', {}, places(ns))),
    r.off ? [h('p', { class: 'left' }, h('span', {}, 'دورك'), h('b', {}, 'مؤجل')), h('p', { class: 'on' }, was(r), '، ', SOON)] : [h('p', { class: 'left' }, h('span', {}, /اليوم|غدًا/.test(day) ? 'دورك' : 'باقي على دورك'), h('b', {}, day)), h('p', { class: 'on' }, `${dayName(r.date)} ${dayText(r.date)}`, r.come && `، التواجد ${r.come}`)],
    rest.length > 0 && h('details', { open: wide, ontoggle: e => { wide = e.currentTarget.open; } }, h('summary', {}, rest.length === 1 ? 'لك موعد آخر' : rest.length === 2 ? 'لك موعدان آخران' : `لك ${rest.length} ${rest.length < 11 ? 'مواعيد أخرى' : 'موعدًا آخر'}`), h('ol', {}, rest.map(([r, ns]) => h('li', {}, h('b', {}, r.off ? 'مؤجلة' : `${dayName(r.date)} ${dayText(r.date)}`), h('span', {}, raceTitle(r)), h('small', {}, places(ns)))))),
    next.some(e => !e.r.off) && h('a', { class: 'cal', href: '/api/calendar?name=' + encodeURIComponent(name), onclick: toCalendar }, 'أضفه إلى تقويم جوالك'), bell(choose), link(name), foot);
}
