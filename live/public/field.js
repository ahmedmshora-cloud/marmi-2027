// «الآن في الميدان»: what is on at this hour, what comes after it, and what of the day has been announced. It follows the hour and the announced results alone: how far a group has got is never told.
import { h, dayName, dayText, people, PERIOD } from './ui.js';
import { groups, title } from './stage.js';
import { again, order, startOf } from './core.js';
const HOURS = { am: 6, pm: 7 }, FINAL = /نهائي|نخبة|مزاين/;
// The periods of one day, each with its competitions. `told`: the races of that day as the public sees them.
function periods(v, date, told) {
  return ['am', 'pm'].map(p => {
    const by = new Map(), mine = v.races.filter(r => !r.off && r.date === date && r.period === p).sort(order), shows = v.events.filter(e => e.date === date && e.period === p);
    for (const r of mine) { const k = title(r); if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    const over = rs => rs.every(r => told.get(r.id)?.done), list = [...[...by].map(([t, rs]) => ({ t, g: groups(rs), of: rs.length === 1 && rs[0].groups > 1 ? rs[0].groups : 0, n: rs.reduce((n, r) => n + r.rows.filter(x => !again(x.n)).length, 0), come: rs[0].come, final: rs[0].stage === 'final', over: over(rs), rs })), ...shows.map(e => ({ t: e.title, g: '', n: 0, final: FINAL.test(e.title), over: false, rs: [] }))];
    return list.length && { date, period: p, list, come: mine[0]?.come || '', from: +startOf(mine[0] || { ...shows[0], come: '' }) };
  }).filter(Boolean);
}
export function field(v, date, day, now = Date.now()) {
  const told = new Map((day?.date === date ? day.races : []).map(r => [r.id, r])), today = periods(v, date, told);
  today.forEach((x, i) => { x.to = Math.min(x.from + HOURS[x.period] * 36e5, today[i + 1]?.from ?? Infinity); x.over = x.list.every(y => y.over); x.state = x.over ? 'told' : now < x.from ? 'soon' : now < x.to ? 'on' : 'wait'; });
  const on = today.find(x => x.state === 'on') || null, later = [...new Set([...v.races.filter(r => !r.off), ...v.events].map(x => x.date))].filter(d => d > date).sort()[0];
  return { today, on, next: today.find(x => x.state === 'soon') || (later ? periods(v, later, new Map())[0] || null : null) };
}
// What tells one state from another, so that the page is drawn anew only when something changed.
export const stateOf = f => f.today.map(x => x.state + x.list.map(y => +y.over).join('')).join() + (f.next?.from || '');
const WORD = { told: 'أُعلنت النتائج', wait: 'بانتظار الإعلان', on: 'الآن' };
export const badge = (x, y) => { const s = y.over ? 'told' : x.state; return s !== 'soon' && h('em', { class: 'at-' + s }, WORD[s]); };
const when = x => `${x.date === x.now ? '' : dayName(x.date) + ' '}${(x.come || PERIOD[x.period]).replace(/^الساعة /, '')}`.trim();
export function stand(f, date, { names, ask }) {
  const x = f.on || f.next; if (!x) return null; const live = !!f.on, after = live ? f.next : null, some = x.list.some(y => y.rs.length);
  return h('section', { class: 'field' + (live ? ' on' : ''), 'aria-label': live ? 'الآن في الميدان' : 'القادم في الميدان' }, h('h2', {}, h('i'), live ? 'الآن في الميدان' : 'القادم في الميدان'),
    h('ul', {}, x.list.map(y => h('li', { class: y.final && 'final' }, h('strong', {}, y.t), y.g && h('b', {}, y.g + (y.of ? ` من ${y.of}` : '')), y.n > 0 && h('small', {}, people(y.n))))),
    h('p', { class: 'of-day' }, `${x.date === date ? '' : `${dayName(x.date)} ${dayText(x.date)}، `}${PERIOD[x.period]}`, x.come && `، التواجد ${x.come}`),
    after && h('p', { class: 'after' }, h('small', {}, `بعدها، ${when({ ...after, now: date })}`), h('b', {}, after.list.map(y => y.t + (y.g ? ` ${y.g.replace(/^المجموعات? |^المجموعتان /, '')}` : '')).join('، و'))),
    h('div', { class: 'do' }, h('button', { class: 'gold', onclick: ask }, 'ابحث عن موعدك'), some && h('button', { onclick: () => names(x) }, 'أسماء المشاركين')));
}
