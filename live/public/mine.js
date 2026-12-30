// «موعدي»: the visitor keeps a name on this device only, and every visit begins with how long is left until that name's turn.
import { h, dayName, dayText, raceTitle } from './ui.js';
import { whole } from './art.js';
import { title } from './stage.js';
import { fold } from './seasons.js';
import { alone } from './app.js';
const KEY = 'my-name';
export const saved = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x?.name ? x : null; } catch { return null; } };
export const drop = () => { try { localStorage.removeItem(KEY); } catch { /* a private window */ } };
const chips = es => [...new Set(es.map(e => e.x.chip).filter(Boolean))];
export function keep(rows, name) { try { localStorage.setItem(KEY, JSON.stringify({ name, chips: chips(rows.filter(e => fold(e.x.name) === fold(name))) })); return true; } catch { return false; } }
// By the name. When the name was corrected in the draw, by the chips that were kept with it.
export function turns(rows, me) {
  const k = fold(me.name), by = rows.filter(e => fold(e.x.name) === k); if (by.length) return by; const c = new Set(me.chips), one = rows.find(e => e.x.chip && c.has(e.x.chip)); if (!one) return [];
  keep(rows, one.x.name); return rows.filter(e => fold(e.x.name) === fold(one.x.name));
}
export const left = (date, today) => { const n = Math.round((new Date(date) - new Date(today)) / 864e5); return n <= 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يومًا`; };
const order = ns => (ns.length === 1 ? 'الترتيب ' : 'ترتيب طيورك ') + ns.join('، ');
// Inside the installed application there is no way back from a file, so there the phone's own sheet takes it.
async function toCalendar(e) {
  if (!alone || !navigator.canShare) return; e.preventDefault(); const link = e.currentTarget.href;
  try { const file = new File([await (await fetch(link)).blob()], 'marmi.ics', { type: 'text/calendar' }); if (navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] }); } catch (x) { if (x.name === 'AbortError') return; } open(link, '_blank');
}
let wide = false;
export function card(rows, today, { change, remove }) {
  const me = saved(); if (!me) return null; const all = turns(rows, me), next = all.filter(e => e.r.date >= today), name = all[0]?.x.name || me.name;
  const by = new Map(); for (const e of next) { if (!by.has(e.r)) by.set(e.r, []); by.get(e.r).push(e.x.n); } const [first, ...rest] = [...by];
  const foot = h('p', { class: 'ends' }, h('button', { onclick: change }, 'تغيير الاسم'), h('button', { onclick: remove }, 'إزالة')), head = [h('h2', {}, 'موعدي'), whole(name)];
  if (!first) return h('section', { class: 'mine over' }, head, h('p', { class: 'where' }, all.length ? 'انتهت مواعيدك المعلنة. إذا تأهلت يظهر موعدك الجديد هنا.' : 'لا يوجد موعد معلن بهذا الاسم الآن.'), foot);
  const [r, ns] = first, day = left(r.date, today);
  return h('section', { class: 'mine over' + (r.date === today ? ' now-mine' : '') }, head, h('p', { class: 'where' }, title(r), r.groups > 1 && `، المجموعة ${r.group}`, h('small', {}, order(ns))),
    h('p', { class: 'left' }, h('span', {}, /اليوم|غدًا/.test(day) ? 'دورك' : 'باقي على دورك'), h('b', {}, day)), h('p', { class: 'on' }, `${dayName(r.date)} ${dayText(r.date)}`, r.come && `، التواجد ${r.come}`),
    rest.length > 0 && h('details', { open: wide, ontoggle: e => { wide = e.currentTarget.open; } }, h('summary', {}, rest.length === 1 ? 'لك موعد آخر' : rest.length === 2 ? 'لك موعدان آخران' : `لك ${rest.length} ${rest.length < 11 ? 'مواعيد أخرى' : 'موعدًا آخر'}`), h('ol', {}, rest.map(([r, ns]) => h('li', {}, h('b', {}, `${dayName(r.date)} ${dayText(r.date)}`), h('span', {}, raceTitle(r)), h('small', {}, order(ns)))))),
    h('a', { class: 'cal', href: '/api/calendar?name=' + encodeURIComponent(name), onclick: toCalendar }, 'أضفه إلى تقويم جوالك'), foot);
}
