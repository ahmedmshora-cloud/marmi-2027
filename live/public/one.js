// The page of one participant or team (/f/…): what it enters with, its next turn, every bird and its result, and a link to send. It follows the results as they come.
import { h, bones, foot, masthead, dayName, dayText, PERIOD, raceTitle, wonAs } from './ui.js';
import { sign, whole } from './art.js';
import { off, was } from './late.js';
import { again, qatarDay, startOf } from './core.js';
import { fold, search } from './seasons.js';
import { codeFor, running, wordOf } from './person.js';
import { full, has, keep, left } from './mine.js';
import { bell } from './notice.js';
const LONG = 8;
export const pathOf = name => '/f/' + codeFor(name);
// What the name won in the other years.
export const record = (p, skip) => { const wins = p.wins.filter(x => x.year !== skip).sort((a, b) => b.year - a.year || (b.n || 0) - (a.n || 0)); return wins.length > 0 && h('section', { class: 'record' }, h('h3', {}, whole(p.name)), h('ul', {}, wins.map(x => h('li', { class: x.n ? 'reach' : '' }, x.n ? h('b', { class: 'num' }, x.n) : sign('champions'), h('span', {}, h('strong', {}, wonAs(x).replace(/^\d+ /, '')), h('small', {}, `${x.comp}، مرمي ${x.year}`)))))); };
async function send(x, say) {
  const url = 'https://marmi.live' + pathOf(x.name), title = `${x.name} في مرمي ${x.races[0].date.slice(0, 4)}`;
  if (navigator.share) try { return await navigator.share({ title, text: `${title}: المواعيد والنتائج`, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); say('نُسخ الرابط'); } catch { open(`https://wa.me/?text=${encodeURIComponent(`${title}: المواعيد والنتائج\n${url}`)}`, '_blank', 'noopener'); }
}
export function one(root, { go, get, past }) {
  let code = '', x = null, none = false, years = null, live = false, asked = 0, timer = 0; const wide = new Set();
  const room = { get ready() { return !!x && x.code === code; } };
  async function load() { const n = ++asked, c = code; clearTimeout(timer); try { const y = await get('/api/person?c=' + c); if (n !== asked) return; x = y.name ? y : null; none = !y.name; draw(); } catch { if (n === asked && c === code && !root.hidden) timer = setTimeout(load, 4000 + Math.random() * 3000); } }
  const bird = (r, b) => { const s = wordOf(r, b); return h('li', { class: 'is-' + s.k }, h('b', { class: 'num' }, parseInt(b.n), again(b.n) && h('small', { class: 'twice' }, 'مكرر')), h('span', { class: 'of' }, b.bird && h('strong', {}, b.bird), b.ring && h('small', {}, 'الحجل: ', h('span', { class: 'num' }, b.ring)), b.chip && h('small', {}, 'الشريحة: ', h('span', { class: 'num' }, b.chip))), h('span', { class: 'say' }, b.t && h('b', { class: 'num' }, b.t), s.t && h('em', {}, s.t))); };
  function group(r, today) {
    const many = r.birds.length > LONG && !wide.has(r.id), day = left(r.date, today), ahead = +startOf(r) > Date.now();
    return h('article', { class: 'turn-of' + (r.date === today && !r.done && !r.off ? ' now-day' : '') }, h('header', {}, h('h3', {}, raceTitle(r)), h('p', {}, sign(r.period), r.off ? was(r) : `${dayName(r.date)} ${dayText(r.date)}، ${PERIOD[r.period]}`, r.come && !r.done && `، التواجد ${r.come}`), r.off ? off(r) : ahead && !r.done && h('em', {}, /اليوم|غدًا/.test(day) ? day : `بعد ${day.replace('يومان', 'يومين')}`), r.done && h('em', { class: 'told' }, 'أُعلنت النتائج')),
      h('ol', {}, (many ? r.birds.slice(0, LONG) : r.birds).map(b => bird(r, b))), many && h('button', { class: 'all', onclick: () => { wide.add(r.id); draw(); } }, `عرض الكل (${r.birds.length})`), r.done && h('a', { class: 'all', href: `/${r.date.slice(0, 4)}/${r.date.slice(5)}`, onclick: e => { e.preventDefault(); go(e.currentTarget.getAttribute('href'), true); } }, 'نتائج المجموعة كاملة'));
  }
  function body() {
    const today = qatarDay(), now = Date.now(), year = x.races[0].date.slice(0, 4), ahead = x.races.filter(r => !r.done && +startOf(r) > now), on = x.races.filter(r => !r.done && +startOf(r) <= now), done = x.races.filter(r => r.done).reverse(), next = ahead.find(r => !r.off), day = next && left(next.date, today), old = years && search(years, x.name).find(p => fold(p.name) === fold(x.name));
    const held = h('button', { class: 'keep', onclick: () => { if (keep(x.races.flatMap(r => r.birds.map(b => ({ r, x: { ...b, name: x.name } }))), x.name)) { dispatchEvent(new Event('kept')); draw(); } } }, 'احفظه في مواعيدي'), ok = h('p', { class: 'copied', role: 'status' }), part = (t, xs) => xs.length > 0 && [h('h2', { class: 'sec' }, t), h('div', { class: 'turns-of' }, xs.map(r => group(r, today)))];
    return [h('section', { class: 'one' }, h('i', { class: 'shot' }), h('div', { class: 'wrap' }, h('small', {}, `مرمي ${year}`), h('h1', {}, whole(x.name)),
      h('ul', { class: 'sums' }, h('li', {}, h('b', {}, x.all), x.all === 1 ? 'مشاركة' : x.all === 2 ? 'مشاركتان' : x.all < 11 ? 'مشاركات' : 'مشاركة'), x.through > 0 && h('li', { class: 'won' }, h('b', {}, x.through), x.through === 1 ? 'متأهل' : 'متأهلة')),
      next && h('p', { class: 'next' }, h('span', {}, /اليوم|غدًا/.test(day) ? 'الدور القادم' : 'باقي على الدور القادم'), h('b', {}, day), h('small', {}, `${dayName(next.date)} ${dayText(next.date)}`, next.come && `، التواجد ${next.come}`), h('small', {}, raceTitle(next))),
      h('div', { class: 'do' }, h('button', { class: 'gold', onclick: () => send(x, t => { ok.textContent = t; setTimeout(() => { ok.textContent = ''; }, 2500); }) }, sign('send'), 'شارك الصفحة'), has(x.name) ? h('span', { class: 'kept' }, 'محفوظ في مواعيدي') : !full() && held), ok, has(x.name) && bell(draw))),
      h('main', { class: 'wrap person' }, part('الآن في الميدان', on.filter(r => running(r))), part('بانتظار الإعلان', on.filter(r => !running(r))), part('المواعيد القادمة', ahead), part('النتائج المعلنة', done), old && old.wins.some(w => w.year !== year) && [h('h2', { class: 'sec' }, 'السنوات السابقة'), h('div', { class: 'records' }, record(old, year))])];
  }
  function draw() {
    if (!code) return; root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: 'draw', go }), none ? h('main', { class: 'wrap person no' }, h('h1', {}, 'لا توجد صفحة بهذا الرابط'), h('p', {}, 'قد يكون الاسم صُحح في القرعة بعد إرسال الرابط. ابحث عنه بالاسم أو الشريحة.'), h('button', { class: 'more alone', onclick: () => go('/', true) }, 'ابحث في القرعة')) : room.ready ? body() : bones('جارٍ التحميل'), foot()));
  }
  return Object.assign(Object.create(Object.getPrototypeOf(room), Object.getOwnPropertyDescriptors(room)), {
    show(c) { const other = c !== code; if (other) { code = c; x = null; none = false; wide.clear(); } draw(); load(); if (!years) past().then(a => { years = a.seasons; if (x) draw(); }, () => {}); },
    again: load,
    race(r) { if (!root.hidden && x?.races.some(y => y.id === r.id)) { clearTimeout(timer); timer = setTimeout(load, 300 + Math.random() * 2000); } },
    changed() { if (!root.hidden && code) { clearTimeout(timer); timer = setTimeout(load, 1500 + Math.random() * 3000); } },
    online(on) { if (on && !live && x && !root.hidden) this.changed(); live = on; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (on ? ' on' : ''); s.lastChild.textContent = on ? 'مباشر' : 'جارٍ الاتصال'; } },
  });
}
