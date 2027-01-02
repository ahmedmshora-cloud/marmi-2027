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
export function notes(races) {
  const all = delays(races); return all.length > 0 && h('section', { class: 'notes', 'aria-label': 'تنويه' }, all.map(x => h('article', {}, h('b', { class: 'tag' }, 'تنويه'), h('h2', {}, `تأجيل ${cup(x)}`), h('p', {}, `تعلن اللجنة المنظمة لمهرجان مرمي ${x.date.slice(0, 4)} عن تأجيل ${when(x)}`), where(x) && h('strong', {}, `${cup(x)}، ${where(x)}`), h('small', {}, THEN + '.'))));
}
