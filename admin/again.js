// The repeats of هدد التحدي: every bird that runs again, the day and group it was given, and the groups that are left. A repeat is a result «يعاد» on the bird's turn; the group given to it stands in the same result (`to`, outcome.js).
import { h, plural, groupsText, fold, button, pick } from './ui.js?v=20270101g';
import { birdOf, runs, did, STATUS, tally } from './outcome.js?v=20270101g';

export const repeatsText = n => plural(n, 'إعادة', 'إعادتان', 'إعادات', 'إعادة');
// One entry for each repeat. `none`: no group yet, `set`: it has one and did not run, `done`: it ran. A bird that was absent from its repeat is still owed one: it stands once, under the turn it missed.
export function repeatsOf(groups, marks) {
  const out = [];
  groups.forEach((g, i) => { for (const k of g) {
    const m = marks[k], missed = m?.s === 'غ' && k.includes('@'); if (m?.s !== 'ع' && !missed) continue;
    const id = m.to ? `${birdOf(k)}@${m.to}` : '', res = id ? marks[id] : null; if (res?.s === 'غ') continue;
    out.push({ k, from: i + 1, to: m.to || 0, missed, res, q: m.q, state: !m.to ? 'none' : did(res) ? 'done' : 'set' });
  } });
  return out;
}
export const countOf = l => { const n = s => l.filter(x => x.state === s).length; return { all: l.length, none: n('none'), set: n('set'), done: n('done'), left: l.length - n('done') }; };

// `site`: groups, marks, rows, numbers(g), dayOf(n), period(n), now, dateText, dayStrip, chip(r), name(r), can (may give a group), give(x, n), again(), head.
export function againView(ui, site) {
  const { groups, marks } = site, list = repeatsOf(groups, marks), c = countOf(list), set = x => { Object.assign(ui, x); site.again(); };
  const info = groups.map((g, i) => { const n = i + 1, day = site.dayOf(n), t = tally(g, marks); return { n, g, day, own: g.filter(k => !k.includes('@')).length, again: list.filter(x => x.to === n && x.state === 'set').length, over: !!day && (day < site.now || !t.blank) }; }), left = info.filter(x => x.day && !x.over), days = [...new Set(info.map(x => x.day).filter(Boolean))].sort(), openDays = new Set(left.map(x => x.day));
  const numOf = (k, n) => String(site.numbers(groups[n - 1])[groups[n - 1].indexOf(k)]).split(' ')[0], place = (k, n) => `المجموعة ${n}، الترتيب ${numOf(k, n)}${site.dayOf(n) ? ` · ${site.dateText(site.dayOf(n)).replace(/ \d{4}$/, '')}` : ''}`;
  const strip = (day, turn) => site.dayStrip(days, day, turn, d => openDays.has(d) ? '' : 'off', d => openDays.has(d) ? (n => n ? repeatsText(n) : 'فاضي')(left.filter(x => x.day === d).reduce((a, x) => a + x.again, 0)) : 'انتهى');
  const line = (x, more) => h(more.onclick ? 'button' : 'div', { ...(more.onclick ? { type: 'button', 'aria-pressed': String(!!more.on) } : {}), class: `rp-group${x.over ? ' over' : ''}`, 'data-n': x.n, ...(more.onclick ? { onclick: more.onclick } : {}) }, h('i', {}, x.n), h('span', {}, h('b', {}, `المجموعة ${x.n}`), h('small', {}, [site.period(x.n), plural(x.own, 'طير واحد', 'طيران', 'طيور', 'طير')].filter(Boolean).join(' · '))), h('em', {}, x.over ? 'انتهت' : x.again ? repeatsText(x.again) : 'بدون إعادات'));
  const head = (t, p) => h('div', { class: 'ez-head' }, h('small', {}, site.head), h('h1', {}, t), h('p', {}, p)), back = button('رجوع للإعادات', () => set({ pick: '', view: '', n: 0 }), 'btn ghost');
  const who = (x, tag) => { const r = site.rows.get(birdOf(x.k)); return [h('div', { class: 'row between' }, h('h3', {}, site.name(r)), tag), h('bdi', { dir: 'ltr', class: 'chip' }, site.chip(r))]; };

  // The day and the group of one repeat.
  const x = ui.pick && list.find(y => y.k === ui.pick && y.state !== 'done');
  if (x && site.can) {
    const mine = new Set(groups.flatMap((g, i) => g.some(k => birdOf(k) === birdOf(x.k)) ? [i + 1] : [])); const free = left.filter(y => !mine.has(y.n) || y.n === x.to), now = free.find(y => y.n === x.to), fit = d => free.some(y => y.day === d);
    const day = ui.day && fit(ui.day) ? ui.day : now?.day || free[0]?.day || '', here = free.filter(y => y.day === day), on = here.find(y => y.n === ui.n) || here.find(y => y.n === x.to) || (here.length === 1 ? here[0] : null);
    return [h('section', { class: 'rp-card' }, who(x, h('span', { class: 'rp-tag' }, x.to ? `المجموعة ${x.to}` : 'بدون موعد')), h('p', {}, `${x.missed ? 'غاب في إعادته: ' : 'كان في '}${place(x.k, x.from)}`)),
      ...!free.length ? [h('p', { class: 'note' }, 'ما بقت مجموعات ينفع يعاد فيها.')] : [h('h2', {}, 'يعاد في أي يوم؟'), strip(day, d => fit(d) ? set({ day: d, n: 0 }) : site.say(openDays.has(d) ? 'الطير له دور في مجموعة هذا اليوم' : 'هذا اليوم انتهى')), h('h2', {}, `مجموعات ${site.dateText(day).replace(/ \d{4}$/, '')}`), h('div', { class: 'rp-list' }, here.map(y => line(y, { on: y === on, onclick: () => set({ day, n: y.n }) }))),
        h('section', { class: 'rp-card' }, h('p', {}, on ? `يشارك في المجموعة ${on.n} بترتيب ${numOf(x.k, x.from)} مكرر، وترتيب الباقي ما يتغير.` : 'اختر المجموعة.'), on && (on.n === x.to ? h('p', { class: 'muted' }, 'هذا موعده الحالي.') : button(`تأكيد: ${site.dateText(day).split(/[ ،]/)[0]}، المجموعة ${on.n}`, () => { site.give(x, on.n); set({ pick: '', day: '', n: 0, tab: 'set' }); }, 'btn big wide')))], back];
  }
  // The groups that are left.
  if (ui.view === 'groups') {
    const day = days.includes(ui.day) ? ui.day : left[0]?.day || days.at(-1) || '', over = info.filter(y => y.over && y.day !== day);
    return [head('المجموعات المتبقية', left.length ? `باقي ${groupsText(left.length)} في ${plural(openDays.size, 'يوم واحد', 'يومين', 'أيام', 'يوم')}` : 'كل المجموعات انتهت'), day && strip(day, d => set({ day: d })), day && h('h2', {}, site.dateText(day).replace(/ \d{4}$/, '')), h('div', { class: 'rp-list' }, info.filter(y => y.day === day).map(y => line(y, {}))),
      over.length > 0 && h('details', { class: 'card' }, h('summary', {}, `مجموعات انتهت (${over.length})`), h('div', { class: 'rp-list' }, over.map(y => line(y, {})))), back];
  }
  // All of them.
  const tab = ui.tab || 'none', cards = h('div', { class: 'rp-list' }), shown = list.filter(y => y.state === tab);
  const card = y => h('section', { class: `rp-card ${y.state}`, 'data-k': y.k }, who(y, y.state === 'done' ? h('span', { class: 'rp-tag ok' }, 'انتهت') : y.to && site.dayOf(y.to) && site.dayOf(y.to) < site.now ? h('span', { class: 'rp-tag' }, 'فات موعدها') : y.missed && h('span', { class: 'rp-tag' }, 'غاب في الإعادة')),
    h('p', {}, `كان في ${place(y.k, y.from)}`), y.to > 0 && h('p', { class: 'to' }, `${y.state === 'done' ? 'أعاد' : 'يعاد'} في المجموعة ${y.to}${site.dayOf(y.to) ? ` · ${site.dateText(site.dayOf(y.to)).replace(/ \d{4}$/, '')}` : ''}${y.state === 'done' && y.res.s && y.res.s !== 'ح' ? ` · ${STATUS[y.res.s]}` : ''}`),
    site.can && y.state !== 'done' && button(y.to ? 'تغيير الموعد' : 'اختيار اليوم والمجموعة', () => set({ pick: y.k, day: '', n: 0 }), y.to ? 'btn ghost' : 'btn wide'));
  const look = q => { const t = fold(q || '').trim(), hits = shown.filter(y => { const r = site.rows.get(birdOf(y.k)); return !t || fold(`${site.name(r)} ${site.chip(r)}`).includes(t); }); cards.replaceChildren(...hits.map(card)); if (!hits.length) cards.append(h('p', { class: 'card muted center' }, t ? 'لا توجد نتائج' : !c.all ? 'ما في إعادات. الطير اللي تسجله «يعاد» في النتائج يظهر هنا.' : tab === 'none' ? 'كل الإعادات لها موعد.' : tab === 'set' ? 'ما في إعادات لها موعد.' : 'ما شاركت إعادة بعد.')); }; look(ui.find);
  return [head('الإعادات', 'كل طير يعاد، ومتى يشارك'), h('div', { class: 'rp-four' }, [['كل الإعادات', c.all, ''], ['لها موعد', c.set, ''], ['شاركت', c.done, 'ok'], ['المتبقي', c.left, 'left']].map(([t, n, k]) => h('div', { class: k }, h('b', {}, n), h('span', {}, t)))),
    h('section', { class: 'rp-card' }, h('div', { class: 'row between' }, h('h3', {}, `المجموعات المتبقية: ${left.length}`), button('عرض المجموعات', () => set({ view: 'groups', day: '' }), 'btn ghost small'))),
    pick('الإعادات', [['none', `بدون موعد (${c.none})`], ['set', `لها موعد (${c.set})`], ['done', `انتهت (${c.done})`]], tab, v => set({ tab: v, find: '' })), shown.length > 6 && h('input', { type: 'search', value: ui.find || '', placeholder: 'اسم المشارك أو الشريحة', 'aria-label': 'بحث في الإعادات', oninput: e => { ui.find = e.target.value; look(ui.find); } }), cards];
}
