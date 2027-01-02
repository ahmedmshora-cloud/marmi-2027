// The public page: one day at a time, and every published result as it arrives.
import { off, SOON } from './late.js';
import { h, bones, dayName, dayText, PERIOD, raceTitle, clock, people, foot, masthead, oneLine, nameBox } from './ui.js';
import { order } from './core.js';
import { podium, sign } from './art.js';
import { share, shown } from './card.js';
import { hero, lines, lit } from './stage.js';
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'], SHORT = 10;

export function board(root, { go = () => {}, logo } = {}) {
  let v = null, live = false, year = false, fresh = new Set(), open = new Set(), strip = 0;
  const newest = () => v.races.flatMap(r => r.rows.map(x => ({ r, x }))).sort((a, b) => a.x.at < b.x.at ? 1 : -1)[0];
  // The heading goes through everyone who qualified or won that day, one name at a time. A result that has just arrived comes first, under its time.
  const won = (r, x) => x.w || r.stage === 'final' && r.done && x.place <= 3 && x.place, keyOf = ({ r, x }) => r.id + '|' + x.n; let at = '', news = '';
  function turns() {
    const n = newest(); if (!n) return null; const all = [...v.races].sort(order).flatMap(r => r.rows.filter(x => x.q || won(r, x)).map(x => ({ r, x }))), k = keyOf(n), list = all.length && n.r.done || all.some(y => keyOf(y) === k) ? all : [n, ...all];
    if (news && news !== k + n.x.at && v.date === v.today) at = k; news = k + n.x.at; if (!list.some(y => keyOf(y) === at)) at = keyOf(list[0]);
    return h('div', { class: 'latest turns', 'aria-live': list.length > 1 ? 'off' : 'polite' }, list.map((y, i) => { const { r, x } = y, w = won(r, x), last = list.length === 1 || keyOf(y) === k && Date.now() - Date.parse(x.at) < 180000 || !x.q && !w;
      return h('div', { class: 'turn' + (keyOf(y) === at ? ' on' : ''), 'data-k': keyOf(y) }, h('small', {}, last ? `آخر نتيجة أُعلنت، ${clock(x.at)}` : `${w ? `المركز ${PLACE[w]}` : 'متأهل'}، ${i + 1} من ${list.length}`), oneLine(nameBox('strong', x.name))[0], h('div', {}, h('span', {}, raceTitle(r)), x.t && h('span', { class: 'num' }, x.t))); }));
  }
  setInterval(() => { if (document.hidden || root.hidden) return; const all = [...root.querySelectorAll('.turns .turn')]; if (all.length < 2) return; const i = all.findIndex(x => x.classList.contains('on')), to = all[(i + 1) % all.length]; all[i]?.classList.remove('on'); to.classList.add('on'); at = to.dataset.k; }, 4000);
  // Whoever went through keeps the whole name on one line, all of a list in one size. On a phone the time of الطلع stands under it.
  function row(r, x, names) {
    const win = x.w || r.stage === 'final' && x.place <= 3 && x.place;
    const pass = x.q && !win && (!x.t || r.kind === 'tala'), name = pass ? nameBox('div', x.name) : x.name; if (pass) names.push(name);
    return h('li', { class: [win && 'win', pass && 'pass', fresh.has(r.id + x.n) && 'fresh'].filter(Boolean).join(' ') }, h('b', {}, win || x.place || (x.q ? '✓' : '')),
      h('span', { class: 'who' }, name, x.ring && h('small', {}, 'الحجل: ', h('span', { class: 'num' }, x.ring))),
      h('span', { class: 'end-side' }, x.t && h('span', { class: 'num' }, x.t), x.w ? [h('span', { class: 'q' }, `المركز ${PLACE[x.w]}`), r.stage === 'final' && r.done && share({ car: r.kind === 'hadad' && x.w < 3, w: x.w, names: [x.name], comp: r.comp, mark: x.t, unit: r.kind === 'dawo' && 'ثانية', year: r.date.slice(0, 4), live: true })] : x.q && h('span', { class: 'q' }, 'متأهل')));
  }
  // Everyone who qualified has a card of his own, once the group is over. They stand in a row that a finger moves.
  function cards(r) {
    const all = r.kind === 'hadad' && r.stage !== 'final' && r.done ? r.rows.filter(x => x.q).sort((a, b) => a.no - b.no) : []; if (!all.length) return null;
    const last = v.days.find(d => d.comps.some(c => /نهائي هدد/.test(c)))?.date, year = r.date.slice(0, 4);
    return h('ul', { class: 'passed' + (all.length > 1 ? ' many' : ''), 'aria-label': 'بطاقات المتأهلين', 'data-id': r.id }, all.map(x => shown({ no: x.no || 0, names: [x.name], comp: r.comp, group: r.group, n: x.n, day: dayText(r.date), last: last && [...dayText(last).split(' '), dayName(last)], year, link: `https://marmi.live/${year}/${r.date.slice(5)}#${r.group}` })));
  }
  function card(r) {
    // A final that is over opens with its cups.
    const top = r.done && r.stage === 'final' ? r.rows.filter(x => (x.w || x.place) <= 3 && (x.w || x.place)).slice(0, 3) : [], list = r.rows.filter(x => !top.includes(x));
    const all = open.has(r.id) || list.length <= SHORT + 2, rows = all ? list : list.slice(0, SHORT), names = [], lines = rows.map(x => row(r, x, names)); oneLine(...names);
    return h('section', { class: 'race', 'data-group': r.kind === 'hadad' && r.stage !== 'final' && r.group }, h('header', {}, h('h3', {}, raceTitle(r)), h('span', { class: 'tag ' + (r.off ? 'put-off' : r.done ? 'end' : r.rows.length ? 'go' : '') }, r.off ? 'مؤجلة' : r.done ? 'انتهت' : r.rows.length ? 'جارية الآن' : people(r.count))),
      top.length > 0 && podium(top.map(x => ({ w: x.w || x.place, name: x.name, ring: x.ring, v: x.t })), r.kind === 'dawo' && 's', { cars: r.kind === 'hadad', comp: r.comp, year: r.date.slice(0, 4), live: true }),
      r.rows.length ? rows.length > 0 && h('ol', {}, lines) : h('p', { class: 'none' }, r.off ? 'تأجلت، ' + SOON : r.done ? 'لا يوجد متأهلون في هذه المجموعة' : 'لم تُعلن نتائج بعد'), cards(r),
      !all && h('button', { class: 'more', onclick: () => { open.add(r.id); draw(); } }, `عرض كل النتائج (${r.rows.length})`));
  }
  function day() {
    const n = newest(), list = [...v.races].sort(order), parts = ['am', 'pm'].map(p => [p, list.filter(r => r.period === p), v.events.filter(e => e.period === p)]).filter(x => x[1].length || x[2].length);
    return [hero('slim show', [lit(['نتائج', dayName(v.date)], dayText(v.date)),
      turns() || h('div', { class: 'latest', 'aria-live': 'polite' }, h('p', { class: 'wait' }, h('i'), v.date > v.today ? 'تظهر النتائج هنا لحظة إعلانها' : v.date === v.today ? 'بانتظار أول نتيجة' : 'لم تُعلن نتائج لهذا اليوم')),
      !n && parts.length > 0 && h('ul', { class: 'bill' }, parts.flatMap(([p]) => lines(v, v.date, p).map(x => h('li', {}, sign(p), h('b', {}, x.t), ' ', x.g, off(x)))))]),
    h('nav', { class: 'days', 'aria-label': 'أيام المهرجان' }, h('ol', { class: 'wrap' }, v.days.map(d => h('li', {}, h('button', { 'aria-current': d.date === v.date && 'date', onclick: () => pick(d.date) }, dayName(d.date), h('b', {}, dayText(d.date))))))),
    h('main', { class: 'wrap' }, h('div', { class: 'bar' }, h('h2', {}, 'نتائج اليوم حسب المسابقة'), h('button', { class: 'link', onclick: () => { year = true; go(`/${v.year}`); draw(); } }, 'كل النتائج')),
      parts.length ? parts.map(([p, races, events]) => [h('div', { class: 'period' }, sign(p), PERIOD[p]), events.length > 0 && h('p', { class: 'soon' }, events.map(e => h('b', {}, e.title))), h('div', { class: 'races' }, races.map(card))]) : h('p', { class: 'none' }, 'لا توجد مسابقات في هذا اليوم.'))];
  }
  function whole() {
    return [hero('slim show', [lit(['نتائج', 'مرمي'], v.year), h('div', { class: 'latest' }, h('span', {}, 'اختر اليوم لعرض نتائجه.'))]),
      h('main', { class: 'wrap year' }, v.years.length > 1 && h('div', { class: 'bar' }, v.years.map(y => h('button', { class: 'link', onclick: () => { go(`/${y}`); api.load(null, y); } }, `مرمي ${y}`))),
        h('ol', {}, v.days.map(d => h('li', {}, h('button', { onclick: () => pick(d.date) }, h('b', {}, `${dayName(d.date)} ${dayText(d.date)}`), h('span', {}, d.comps.join('، ')), h('small', {}, d.shown ? `${d.shown} نتيجة` : ''))))))];
  }
  function draw() {
    const at = root.querySelector('.days ol')?.scrollLeft, was = new Map([...root.querySelectorAll('.passed')].map(e => [e.dataset.id, e.scrollLeft]));
    root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: 'live', go, logo }),
      v ? year ? whole() : day() : bones('جارٍ تحميل النتائج'), foot()));
    const ol = root.querySelector('.days ol'), on = ol?.querySelector('[aria-current]');
    if (ol) if (strip === v.date) ol.scrollLeft = at; else { strip = v.date; ol.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - ol.getBoundingClientRect().left - ol.offsetWidth / 2; }
    for (const e of root.querySelectorAll('.passed')) e.scrollLeft = was.get(e.dataset.id) || 0;
    fresh = new Set();
  }
  // The code on a card names its group: the page opens at it, once.
  let sought = location.hash.match(/^#(\d{1,2})$/)?.[1];
  function seek() { const at = root.querySelector(`[data-group="${sought}"]`); if (!at || root.hidden) return; sought = ''; at.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  const pick = d => { year = false; go(`/${d.slice(0, 4)}/${d.slice(5)}`); api.load(d); };
  const api = {
    load: () => {},
    get date() { return v?.date; },
    online(x) { if (live !== x) { live = x; draw(); } },
    whole(x) { year = x; if (v) draw(); },
    // A message from the server: a whole day, or one race that changed.
    take(m) {
      if (m.type === 'day') {
        const had = v?.date === m.date && new Map(v.races.flatMap(r => r.rows.map(x => [r.id + x.n, x.at]))); v = m;
        if (had) for (const r of m.races) for (const x of r.rows) if (had.get(r.id + x.n) !== x.at) fresh.add(r.id + x.n);
      } else if (m.type === 'race' && v) {
        v.days = v.days.map(d => d.date === m.day.date ? m.day : d); if (m.race.date !== v.date) { if (year) draw(); return; }
        const old = new Map((v.races.find(r => r.id === m.race.id)?.rows || []).map(x => [x.n, x.at])); for (const x of m.race.rows) if (old.get(x.n) !== x.at) fresh.add(m.race.id + x.n);
        v.races = [...v.races.filter(r => r.id !== m.race.id), m.race];
      } else return;
      draw(); if (v && sought) seek();
    },
  };
  draw(); return api;
}
