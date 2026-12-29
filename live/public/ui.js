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
const NAV = [['draw', 'القرعة', '/'], ['live', 'النتائج', '/results'], ['schedule', 'الجدول', '/schedule'], ['champions', 'الأبطال', '/champions'], ['stats', 'الإحصائيات', '/stats'], ['cast', 'بث مباشر', '/live']];
export const masthead = ({ live, on, go, logo = '/marmi.png' }) => [h('div', { class: 'top wrap' }, h('img', { src: logo, alt: 'مرمي، مهرجان قطر الدولي للصقور والصيد' }), h('div', { class: 'side' }, now(), h('span', { class: 'state' + (live ? ' on' : '') }, h('i'), live ? 'مباشر' : 'جارٍ الاتصال'))),
  h('nav', { class: 'site', 'aria-label': 'أقسام الموقع' }, h('div', { class: 'wrap' }, NAV.map(([k, t, path]) => h('a', { href: path, class: k === 'cast' && 'to-cast', 'aria-current': k === on && 'page', onclick: e => { e.preventDefault(); go(path, true); } }, t))))];
export const foot = () => h('footer', {}, h('div', { class: 'wrap' }, 'مهرجان قطر الدولي للصقور والصيد - مرمي النسخة 18'));
