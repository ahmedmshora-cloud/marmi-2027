// The heading of every page: the evening sky, the sun with the edition of the festival, the dunes, and the clock that runs to the opening.
import { h, dayName, dayText, PERIOD, EDITION, oneLine, nameBox } from './ui.js';
import './edition.js';
import { sign } from './art.js';
import { order, startOf } from './core.js';
import { off } from './late.js';
// `shot`: a photograph over the whole heading. The pictures are in shots/, named once in board.css, and a new one takes a new name.
export const hero = (cls, inside, sun, shot) => h('div', { class: 'hero ' + cls }, h('div', { class: 'sun' + (sun ? '' : ' feathers') }, sun || h('marmi-edition', { n: EDITION })), shot ? h('i', { class: 'shot' }) : [h('i', { class: 'heaven' }), h('i', { class: 'dunes' })], h('div', { class: 'wrap' }, inside));
// The sky of the heading follows the hour in Doha, wherever the visitor is: the sun rises over the dunes, stands behind the medal at noon, and leaves the evening to the crescent and the stars.
export const skyAt = (now = new Date()) => { const x = (now.getUTCHours() + 3) % 24; return x >= 5 && x < 11 ? 'morning' : x >= 11 && x < 16 ? 'noon' : 'evening'; };
const sky = () => { const x = skyAt(), r = document.documentElement; if (r.dataset.sky !== x) r.dataset.sky = x; }; sky(); setInterval(sky, 20000); document.addEventListener('visibilitychange', sky);

// The heading of the results stands on a stage: its words come in one after the other, and two lights sweep over them. The page is drawn anew with every result, so the time already played is handed on and nothing starts over.
const since = new Map();
export function lit(words, big, lights = true) {
  const key = words.join() + big; if (!since.has(key)) since.set(key, performance.now()); const style = `--at:${Math.round(since.get(key) - performance.now())}ms`;
  return [lights && h('div', { class: 'lights', style }, h('i'), h('i')), h('h1', { class: 'lit', style }, words.map((w, i) => [h('span', { style: `--i:${i}` }, w), ' ']), h('span', { class: 'big', style: `--i:${words.length}` }, big))];
}

const calm = matchMedia('(prefers-reduced-motion: reduce)'), PARTS = [['d', 864e5, 1e4, 'يوم'], ['h', 36e5, 24, 'ساعة'], ['m', 6e4, 60, 'دقيقة'], ['s', 1e3, 60, 'ثانية']];
const left = to => { const n = Math.max(0, to - Date.now()); return PARTS.map(([, size, most]) => Math.floor(n / size) % most); };
const many = (n, one, two, few, lots) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${lots}`;
const said = to => { const [d, x, m] = left(to); return 'باقي على الانطلاق: ' + [d && many(d, 'يوم', 'يومان', 'أيام', 'يومًا'), x && many(x, 'ساعة', 'ساعتان', 'ساعات', 'ساعة'), m && many(m, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة')].filter(Boolean).join(' و'); };
const two = n => String(n).padStart(2, '0');
export function countdown(to, small) {
  const now = left(to);
  return h('div', { class: 'clock' + (small ? ' small' : ''), 'data-to': String(+to) }, h('p', { class: 'say' }, said(to)), h('div', { class: 'tiles', 'aria-hidden': 'true' }, PARTS.map(([k, , , t], i) => h('div', { class: 'tile ' + k }, h('span', { class: 'digits' }, [...two(now[i])].map(c => h('span', { class: 'slot' }, h('b', {}, c)))), h('small', {}, t)))));
}
// Each digit that changes rolls up and out while the new one comes from below. Only what is on the screen moves.
function roll(slot, c) {
  const old = slot.lastElementChild; if (old.textContent === c) return; for (const x of [...slot.children].slice(0, -1)) x.remove();
  const next = h('b', {}, c); slot.append(next); if (calm.matches || document.hidden) return old.remove();
  const how = { duration: 420, easing: 'cubic-bezier(.3,.9,.3,1)' }; next.animate([{ transform: 'translateY(90%)', opacity: 0 }, { transform: 'none', opacity: 1 }], how); old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-90%)', opacity: 0 }], how).finished.then(() => old.remove(), () => old.remove());
}
let over = () => {}; export const atZero = f => { over = f; };
function tick() {
  for (const e of document.querySelectorAll('.clock')) {
    if (!e.offsetParent) continue; const to = +e.dataset.to, now = left(to); e.querySelectorAll('.digits').forEach((d, i) => { const s = two(now[i]); if (d.children.length !== s.length) d.replaceChildren(...[...s].map(c => h('span', { class: 'slot' }, h('b', {}, c)))); [...d.children].forEach((x, j) => roll(x, s[j])); });
    const t = said(to), p = e.querySelector('.say'); if (p.textContent !== t) p.textContent = t; if (Date.now() >= to) over();
  }
}
const beat = () => { tick(); setTimeout(beat, 1005 - Date.now() % 1000); }; beat();

export const opening = v => { const first = [...v.races, ...v.events].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order({ comp: '', group: 0, ...a }, { comp: '', group: 0, ...b }))[0]; return first ? startOf(first) : null; };
export const title = r => (r.title || r.comp) + (r.stage === 'final' ? ' (النهائي)' : r.stage === 'semi' ? ' (نصف النهائي)' : '');
export const groups = rs => { const g = rs.map(r => r.group).sort((a, b) => a - b); return !(rs[0].groups > 1) ? '' : g.length === 1 ? `المجموعة ${g[0]}` : g.length === 2 ? `المجموعتان ${g[0]} و${g[1]}` : `المجموعات ${g[0]} إلى ${g.at(-1)}`; };
// What is on in one period of a day, one line for each competition.
export function lines(v, date, period) {
  const m = new Map(); for (const r of v.races.filter(r => r.date === date && r.period === period).sort(order)) { const k = title(r) + (r.off ? '|' : ''); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return [...[...m.values()].map(rs => ({ t: title(rs[0]), g: groups(rs), off: rs[0].off, come: rs[0].come, final: rs[0].stage === 'final' })), ...v.events.filter(e => e.date === date && e.period === period).map(e => ({ t: e.title, g: '', final: /نهائي|نخبة|مزاين/.test(e.title) }))];
}
const ONES = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'], nth = n => n <= 10 ? ONES[n] : n < 20 ? `${n === 11 ? 'الحادي' : ONES[n - 10]} عشر` : n === 20 ? 'العشرين' : n < 30 ? `${n === 21 ? 'الحادي' : ONES[n - 20]} والعشرين` : n;
// Those who qualified or won on a day, each under his competition. A long day shows the first names and how many more there are.
const MOST = 8, firsts = r => r.rows.filter(x => x.q || x.w || r.stage === 'final' && r.done && x.place <= 3);
export const through = day => day ? [...day.races].sort(order).map(r => ({ r, xs: firsts(r) })).filter(x => x.xs.length) : [];
function hall(day, no, go) {
  const all = through(day), path = `/${day.date.slice(0, 4)}/${day.date.slice(5)}`, total = all.reduce((n, x) => n + x.xs.length, 0); const names = []; let room = total > MOST + 1 ? MOST : total;
  const box = h('section', { class: 'hall' }, h('h2', {}, `${all.some(x => x.r.stage === 'final') ? 'نتائج' : 'متأهلو'} اليوم ${nth(no)}`), h('a', { href: path, onclick: e => { e.preventDefault(); go(path, true); } },
    all.map(({ r, xs }) => { const some = xs.slice(0, room); room -= some.length; return some.length > 0 && [h('span', {}, title(r) + (r.groups > 1 ? `، المجموعة ${r.group}` : '')), h('ul', {}, some.map(x => { const li = nameBox('li', x.name); names.push(li); return li; }))]; }), total > MOST + 1 && h('em', {}, `و${total - MOST} غيرهم، شاهد الكل`)));
  oneLine(...names); return box;
}
// Once the festival has begun: which day it is, what is on, the last result, and what comes next.
export function today(v, date, last, go, day, now) {
  const days = [...new Set([...v.races, ...v.events].map(x => x.date))].sort(), first = days[0], end = days.at(-1), at = d => Math.round((new Date(d) - new Date(first)) / 864e5) + 1, all = at(end), on = ['am', 'pm'].map(p => [p, lines(v, date, p)]).filter(x => x[1].length), next = days.find(d => d > date);
  if (date > end) return h('div', { class: 'now-on' }, h('p', { class: 'lead' }, `اختُتم مهرجان مرمي ${v.year}. مبروك لكل الأبطال.`), h('a', { class: 'pill', href: '/champions', onclick: e => { e.preventDefault(); go('/champions', true); } }, 'شاهد الأبطال', sign('go')));
  const part = ([p, xs]) => h('div', { class: 'part' }, h('h3', {}, sign(p), PERIOD[p], xs.some(x => x.come) && h('small', {}, `التواجد ${xs.find(x => x.come).come}`)), h('ul', {}, xs.map(x => h('li', {}, h('b', {}, x.t), ' ', x.g && h('span', {}, x.g), x.off ? off(x) : said(p, x.t)))));
  const said = (p, t) => { const x = now?.f.today.find(x => x.period === p), y = x?.list.find(y => y.t === t); return y && now.badge(x, y); };
  return h('div', { class: 'now-on' }, h('div', { class: 'day-no' }, h('p', {}, 'اليوم ', h('b', {}, at(date)), ` من ${all}`), h('span', {}, `${dayName(date)} ${dayText(date)}`), h('i', { class: 'road' }, h('i', { style: `width:${at(date) / all * 100}%` }))),
    now?.stand, h('div', { class: 'cards' }, through(day).length > 0 && hall(day, at(day.date), go), h('section', { class: 'on-now' }, h('h2', {}, 'مسابقات اليوم'), on.length ? on.map(part) : h('p', {}, 'لا توجد مسابقات اليوم.')),
      !through(day).length && h('section', {}, h('h2', {}, 'آخر نتيجة'), last ? h('a', { href: '/results', onclick: e => { e.preventDefault(); go('/results', true); } }, h('strong', {}, last.name), h('span', {}, last.where), last.t && h('b', { class: 'num' }, last.t)) : h('p', {}, 'تظهر هنا لحظة إعلانها.')),
      next && h('section', {}, h('h2', {}, `القادم، ${dayName(next)} ${dayText(next)}`), h('ul', {}, ['am', 'pm'].flatMap(p => lines(v, next, p)).map(x => h('li', {}, h('b', {}, x.t), ' ', x.g && h('span', {}, x.g), off(x)))))));
}
