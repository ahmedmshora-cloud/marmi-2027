import { sign } from './art.js';
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (v === undefined || v === null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && k !== 'list' && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== '').map(x => x instanceof Node ? x : String(x))); return e;
}
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const dayName = d => DAYS[new Date(d + 'T12:00:00Z').getUTCDay()], dayText = d => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}`;
export const people = n => n === 1 ? 'مشارك واحد' : n === 2 ? 'مشاركان' : n <= 10 ? `${n} مشاركين` : `${n} مشاركًا`;
export const PERIOD = { am: 'الفترة الصباحية', pm: 'الفترة المسائية' };
export const raceTitle = r => r.comp + (r.stage === 'final' ? ' (النهائي)' : r.stage === 'semi' ? ' (نصف النهائي)' : '') + (r.groups > 1 ? `، المجموعة ${r.group}` : '');
export const clock = at => new Intl.DateTimeFormat('ar-QA-u-nu-latn', { timeZone: 'Asia/Qatar', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
// The day and the time in Doha now, at the top of every page, whatever the clock of the visitor's device is set to.
const DOHA = { timeZone: 'Asia/Qatar' }, nowText = () => { const d = new Date(), day = new Intl.DateTimeFormat('en-CA', DOHA).format(d); return [`${dayName(day)} ${dayText(day)} ${day.slice(0, 4)}`, clock(d)]; };
const now = () => { const [day, time] = nowText(); return h('span', { class: 'now' }, h('b', {}, time), h('span', {}, day), h('small', {}, 'بتوقيت الدوحة')); };
setInterval(() => { const [day, time] = nowText(); for (const e of document.querySelectorAll('.now')) if (e.children[0].textContent !== time) { e.children[0].textContent = time; e.children[1].textContent = day; } }, 1000);
export const NAV = [['draw', 'القرعة', '/'], ['live', 'النتائج', '/results'], ['schedule', 'الجدول', '/schedule'], ['champions', 'الأبطال', '/champions'], ['stats', 'الإحصائيات', '/stats'], ['cast', 'بث مباشر', '/live']];
// The chosen sign moves once. A page drawn anew by a result goes on from the same moment.
let chosen = '', since = 0; const fresh = k => { if (k !== chosen) { chosen = k; since = performance.now(); } return `--go:-${Math.round(performance.now() - since)}ms`; };
export const masthead = ({ live, on, go, logo = '/marmi.png' }) => [h('div', { class: 'top wrap' }, h('a', { class: 'home', href: '/', 'aria-label': 'مرمي، الصفحة الرئيسية', onclick: e => { e.preventDefault(); go('/', 'home'); } }, h('img', { src: logo, alt: '' }), h('span', { class: 'go-home', style: `--at:-${Math.round(performance.now())}ms` }, sign('home'))), h('div', { class: 'side' }, now(), h('span', { class: 'state' + (live ? ' on' : '') }, h('i'), live ? 'مباشر' : 'جارٍ الاتصال'))),
  h('nav', { class: 'site', 'aria-label': 'أقسام الموقع', style: fresh(on) }, h('div', { class: 'wrap' }, NAV.map(([k, t, path]) => h('a', { href: path, class: k === 'cast' && 'to-cast', 'aria-current': k === on && 'page', onclick: e => { e.preventDefault(); go(path, true); } }, h('span', { class: 'orb' }, sign(k)), h('span', {}, t)))))];
// The edition of the festival, on the sun of every heading and at the foot.
export const EDITION = 18;
// A number that climbs to its value once, the first time it is on the screen. `dec`: digits after the point; `end`: what stands after it.
const climbed = new Set(), calm = matchMedia('(prefers-reduced-motion: reduce)');
export const again = () => climbed.clear();
// Tells an element once that it has come into sight; when the page is drawn anew it is told at once and stays as it was.
export function seen(e, key, then) {
  if (climbed.has(key) || calm.matches) { e.classList.add('go', 'still'); return e; }
  const eye = new IntersectionObserver(es => { if (!es.some(x => x.isIntersecting)) return; eye.disconnect(); if (climbed.has(key)) { e.classList.add('still'); then?.(true); } climbed.add(key); e.classList.add('go'); then?.(); }, { rootMargin: '0px 0px -60px' });
  eye.observe(e); return e;
}
export function count(n, key, dec = 0, end = '') {
  const text = x => x.toLocaleString('en-US', { maximumFractionDigits: dec }) + end, e = h('span', { class: 'num' }, text(n)); if (climbed.has(key) || calm.matches) return e; e.textContent = '0' + end; let over = false;
  return seen(e, key, done => { if (over) return; if (done) { over = true; e.textContent = text(n); return; } const t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / 1300)), x = n * (1 - (1 - k) ** 4); e.textContent = text(k < 1 ? +x.toFixed(dec) : n); if (k < 1) requestAnimationFrame(step); })(t0); });
}
// Whoever took the two photographs of the draw is named, as their licence asks. The line goes when the festival's own photographs take their place (shots/).
const by = (who, page, kind) => h('a', { href: `https://commons.wikimedia.org/wiki/File:${page}`, rel: 'noopener', target: '_blank', lang: 'en', dir: 'ltr' }, `${who}, ${kind}`);
export const foot = () => h('footer', {}, h('div', { class: 'wrap' }, h('button', { class: 'to-phone', onclick: () => dispatchEvent(new Event('to-phone')) }, 'أضف مرمي إلى شاشة جوالك'), 'مهرجان قطر الدولي للصقور والصيد - مرمي النسخة ' + EDITION, h('small', { class: 'by' }, 'صورتا هدد التحدي والطلع (مقصوصتان): ', by('Qatari', 'Falco_cherrug_Qatar.jpg', 'CC BY 2.0'), '، ', by('P. Hughes', 'Doha_-_Gyrfalcon_at_Falcon_hospital.jpg', 'CC BY 4.0'))));

// The competitions, in one row that stays in sight while the list scrolls. The arrows show only where there is more to reach.
export function strip(items, on, pick, label, every) {
  const row = h('div', { class: 'chips', role: 'group', 'aria-label': label }, ['', ...items].map(c => h('button', { value: c, 'aria-pressed': String(c === on), onclick: () => pick(c) }, c || every)));
  const move = way => h('button', { class: 'go ' + (way < 0 ? 'next' : 'prev'), 'aria-label': way < 0 ? 'التالي' : 'السابق', onclick: () => row.scrollBy({ left: way * row.clientWidth * 0.7, behavior: 'smooth' }) }, sign('go'));
  const box = h('div', { class: 'comps' }, move(1), row, move(-1)), ends = () => { const at = Math.abs(row.scrollLeft); box.classList.toggle('back', at > 4); box.classList.toggle('more-on', at < row.scrollWidth - row.clientWidth - 4); };
  row.addEventListener('scroll', ends); new ResizeObserver(ends).observe(row); return box;
}
// The shape of what is coming, while it is on its way.
export const bones = text => h('main', { class: 'wrap' }, h('div', { class: 'bones', role: 'status', 'aria-label': text }, h('i'), h('i'), h('i'), h('i')));
export const birds = n => n === 1 ? 'طير متأهل' : n === 2 ? 'طيران متأهلان' : n <= 10 ? `${n} طيور متأهلة` : `${n} طيرًا متأهلًا`;
export const wonAs = x => x.car ? 'سيارة لكزس' : x.won ? 'فائز في النهائي' : x.n ? birds(x.n) + ' للنهائي' : `المركز ${['', 'الأول', 'الثاني', 'الثالث'][x.w]}`;
// After a choice: the list from its beginning when the row is already at the top, and the chosen button in sight.
// On a phone the row stops under the bar of the page, which stays at the top.
export const stuck = root => { const b = root.querySelector('.comps'); return b.getBoundingClientRect().top <= parseFloat(getComputedStyle(b).top) + 1; };
export const up = root => { if (stuck(root)) root.querySelector('.comps').nextElementSibling.scrollIntoView(); };
export const near = root => { const r = root.querySelector('.comps .chips'), b = r?.querySelector('[aria-pressed=true]'); if (b) { const x = b.getBoundingClientRect(), y = r.getBoundingClientRect(); r.scrollBy({ left: x.left + x.width / 2 - y.left - y.width / 2, behavior: 'smooth' }); } };

// A name stays whole on one line: when it is wider than its place the letters grow smaller, never the name. Names of one list keep one size.
export function oneLine(...boxes) {
  const fit = () => { const all = boxes.map(b => [b, b.firstChild]).filter(([b]) => b.clientWidth); for (const [, s] of all) s.style.fontSize = ''; const most = Math.min(1, ...all.map(([b, s]) => { const c = getComputedStyle(b); return (b.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)) / s.offsetWidth; })); if (most < 1) for (const [, s] of all) s.style.fontSize = `${Math.floor(most * 985) / 10}%`; };
  const eye = new ResizeObserver(fit); for (const b of boxes) eye.observe(b); document.fonts?.ready.then(fit); return boxes;
}
export const nameBox = (tag, name) => h(tag, { class: 'one-line' }, h('span', {}, name));
