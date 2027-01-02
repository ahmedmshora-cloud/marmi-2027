// A group that was put off. Its race carries `off` in the data of the draw until it has a new date: nothing says an hour for it any more, and each competition has a notice of its own, at the top of the front page and first in the news.
import { h, dayName, dayText, PERIOD } from './ui.js';
import { delays } from './core.js';
const which = g => g.length === 1 ? `المجموعة ${g[0]}` : g.length === 2 ? `المجموعتان ${g[0]} و${g[1]}` : g.at(-1) - g[0] === g.length - 1 ? `المجموعات من ${g[0]} إلى ${g.at(-1)}` : `المجموعات ${g.join('، ')}`;
// In the words of the committee's own announcement.
const THEN = 'على أن يتم الإعلان عن المواعيد الجديدة لاحقًا', cup = x => /^(سباق|بطولة)/.test(x.comp) ? x.comp : `بطولة ${x.comp}`, where = x => x.groups.length ? which(x.groups) : '', when = x => `منافسات ${PERIOD[x.period]} ليوم ${dayName(x.date)} الموافق ${dayText(x.date)} ${x.date.slice(0, 4)}`;
export const lateText = x => [`تأجيل ${cup(x)}`, where(x), when(x), THEN].filter(Boolean).join('، ');
export const SOON = 'على أن يتم الإعلان عن الموعد الجديد لاحقًا';
export const off = r => r.off && h('em', { class: 'put-off' }, 'مؤجلة');
export const was = r => `كان موعدها ${dayName(r.date)} ${dayText(r.date)}، ${PERIOD[r.period]}`;
const note = (head, text, groups) => h('article', {}, h('b', { class: 'tag' }, 'تنويه'), h('h2', {}, head), h('p', {}, text), groups.map(g => h('strong', {}, g)), h('small', {}, THEN + '.'));
// A day whose two periods were put off with nothing left on it has one notice for the whole day, before the others. The news keeps one item for each competition.
export function notes(races, events = []) {
  const all = delays(races), full = [...new Set(all.map(x => x.date))].filter(d => new Set(all.filter(x => x.date === d).map(x => x.period)).size === 2 && !races.some(r => r.date === d && !r.off) && !events.some(e => e.date === d)), by = y => `تعلن اللجنة المنظمة لمهرجان مرمي ${y.slice(0, 4)} عن تأجيل `;
  return all.length > 0 && h('section', { class: 'notes', 'aria-label': 'تنويه' },
    full.map(d => note(`تأجيل منافسات يوم ${dayName(d)} كاملة`, `${by(d)}جميع منافسات يوم ${dayName(d)} الموافق ${dayText(d)} ${d.slice(0, 4)}، الفترتين الصباحية والمسائية`, ['am', 'pm'].map(p => `${PERIOD[p]}: ${all.filter(x => x.date === d && x.period === p).map(x => [x.comp, where(x)].filter(Boolean).join(' ')).join('، و')}`))),
    all.filter(x => !full.includes(x.date)).map(x => note(`تأجيل ${cup(x)}`, by(x.date) + when(x), where(x) ? [`${cup(x)}، ${where(x)}`] : [])));
}
