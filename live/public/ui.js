export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (v === undefined || v === null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== '').map(x => x instanceof Node ? x : String(x))); return e;
}
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const dayName = d => DAYS[new Date(d + 'T12:00:00Z').getUTCDay()], dayText = d => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}`;
export const PERIOD = { am: 'الفترة الصباحية', pm: 'الفترة المسائية' };
export const raceTitle = r => r.comp + (r.stage === 'final' ? ' (النهائي)' : r.stage === 'semi' ? ' (نصف النهائي)' : '') + (r.groups > 1 ? `، المجموعة ${r.group}` : '');
export const clock = at => new Intl.DateTimeFormat('ar-QA-u-nu-latn', { timeZone: 'Asia/Qatar', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
