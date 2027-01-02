// The draw of the year: every group with its day, and a search in everything the draw sheet holds.
import { bones, wonAs, count, h, foot, masthead, dayName, dayText, near, nameBox, oneLine, PERIOD, raceTitle, people, strip, up } from './ui.js';
import { sign, whole } from './art.js';
import { turn as shift } from './app.js';
import { atZero, countdown, hero, lines, lit, opening, title, today as now } from './stage.js';
import { notes, off, was } from './late.js';
import { again, repeats, order, place, qatarDay } from './core.js';
import { fold, search } from './seasons.js';
import { badge, field, stand, stateOf } from './field.js';
import { card, drop, full, has, keep, saved } from './mine.js';
import { pathOf, record as won } from './one.js';
const MOST = 60;
const flat = s => fold(s).toLowerCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), tight = s => flat(s).replace(/[\s.\-_/]/g, '');

// What each participant can be found by. `tags`: whole words only, so that 4 finds group 4 and not every chip with a 4 in it.
export function index(races) {
  return races.flatMap(r => {
    const [y, m, d] = r.date.split('-').map(Number), place = flat([r.comp, raceTitle(r), dayName(r.date), dayText(r.date), PERIOD[r.period], r.come].join(' ')), tags = flat(place + ` ${r.groups > 1 ? r.group : ''} ${d}/${m}/${y} ${d}/${m} ${d}-${m}-${y} ${d}-${m} ${r.date} ${y}`).split(/[\s،()]+/);
    return r.rows.map(x => ({ r, x, group: r.groups > 1 ? String(r.group) : '', text: flat(`${x.name} ${x.ring} ${x.chip} ${x.bird || ''} ${again(x.n) ? 'مكرر إعادة' : ''}`) + ' ' + place, tags: new Set([...tags, ...String(x.n).split(' '), ...flat(x.ring + ' ' + x.chip).split(' ')]), code: [tight(x.ring), tight(x.chip)] }));
  });
}
export function find(rows, q) {
  let s = flat(q), group = null, n = null; if (!s) return rows;
  s = s.replace(/(?:ال)?مجموعه\s*(\d+)/, (_, g) => { group = String(+g); return ' '; }).replace(/(?:ال)?(?:ترتيب|رقم)\s*(\d{1,2})(?!\d)/, (_, x) => { n = +x; return ' '; });
  const words = s.split(/[\s،]+/).filter(Boolean), code = tight(s), whole = w => /^\d{1,2}$/.test(w) || /^\d+[/-]\d+([/-]\d+)?$/.test(w);
  return rows.filter(e => (group === null || e.group === group) && (n === null || parseInt(e.x.n) === n) && (words.every(w => whole(w) ? e.tags.has(w.replace(/^0(?=\d)/, '')) || e.tags.has(w) : e.text.includes(w)) || code.length > 3 && e.code.some(c => c.includes(code))));
}

export function drawing(root, { go = () => {}, logo, past = null } = {}) {
  let years = null, v = null, rows = [], q = '', comp = '', live = false, early = null, all = false, view = 'draw', today = qatarDay(), last = null, best = null, day = '', still = false, told = null, at = ''; const open = new Set();
  const facts = x => [x.ring && ['الحجل', h('span', { class: 'num' }, x.ring)], x.chip && ['الشريحة', h('span', { class: 'num' }, x.chip)], x.bird && ['اسم الطير', x.bird]].filter(Boolean).map(([t, y]) => h('small', {}, t + ': ', y));
  const spot = n => again(n) ? [parseInt(n), h('small', { class: 'twice' }, 'مكرر')] : n, line = x => h('li', {}, h('b', {}, spot(x.n)), h('span', { class: 'who' }, x.name, h('span', { class: 'facts' }, facts(x))));
  const when = r => r.off ? h('span', { class: 'when' }, off(r), h('small', {}, was(r))) : h('span', { class: 'when' }, h('b', {}, `${dayName(r.date)} ${dayText(r.date)}`), h('small', {}, sign(r.period), PERIOD[r.period] + (r.come ? `، التواجد ${r.come}` : '')));
  // A group is closed until it is pressed, except when it is the whole competition.
  const group = (r, alone) => { const d = h('details', { 'data-id': r.id, class: 'race lot' + (r.groups > 1 ? '' : ' whole'), open: open.has(r.id) || alone === true }, h('summary', {}, r.groups > 1 && h('span', { class: 'g' }, h('small', {}, 'المجموعة'), h('b', {}, r.group)), h('h3', {}, comp ? title(r) : raceTitle(r)), when(r), h('small', { class: 'tag' }, people(r.rows.length)), sign('open'))); const fill = () => { if (d.open && !d.querySelector('ol')) d.append(h('ol', {}, r.rows.map(line))); }; fill(); d.addEventListener('toggle', () => { d.open ? open.add(r.id) : open.delete(r.id); fill(); }); return d; };
  // All competitions: one card each, with its days and how many take part.
  function deck() {
    return h('div', { class: 'deck' }, comps().map(c => {
      const rs = v.races.filter(r => r.comp === c), n = rs.reduce((x, r) => x + r.rows.filter(y => !again(y.n)).length, 0), a = rs[0].date, b = rs.at(-1).date;
      return h('button', { class: rs.length > 1 ? 'big' + (/^هدد/.test(c) ? ' of-hadad' : /طلع/.test(c) ? ' of-tala' : '') : '', onclick: e => choose(c, e.currentTarget.querySelector('strong')) }, h('strong', {}, c), h('span', { class: 'sum' }, h('span', {}, h('b', {}, count(n, `n${c}`)), n > 10 ? ' مشاركًا' : ' مشاركين'), rs.length > 1 && h('span', {}, h('b', {}, count(rs.length, `g${c}`)), rs.length > 10 ? ' مجموعة' : ' مجموعات')), h('span', { class: 'dates' }, sign('schedule'), a === b ? `${dayName(a)} ${dayText(a)}` : `من ${dayText(a)} إلى ${dayText(b)}`), sign('go'));
    }));
  }
  // Few hits are shown as tickets: the whole answer to "when is my turn" on one card.
  const hold = name => { const any = saved().length > 0; return has(name) ? h('p', { class: 'hold is' }, 'محفوظ في موعدي') : full() ? h('p', { class: 'hold is' }, 'حفظت 8 أسماء، أزل اسمًا لتضيف غيره') : h('button', { class: 'hold', onclick: () => shift(() => { if (!keep(rows, name)) return; q = ''; all = false; document.activeElement?.blur(); draw(); show('.mine'); }) }, any ? 'أضفه إلى مواعيدي' : 'احفظ موعدي'); };
  const theirs = (name, t = 'كل المواعيد والنتائج في صفحة واحدة') => h('a', { class: 'theirs', href: pathOf(name), onclick: e => { e.preventDefault(); go(pathOf(name), true); } }, t, sign('go'));
  // The card of the news comes back to its place first, so nothing moves after the jump.
  const show = to => requestAnimationFrame(() => root.querySelector(to)?.scrollIntoView());
  const own = () => v && view === 'draw' && card(rows, today, { add: () => ask(true), remove: n => shift(() => { drop(n); draw(); }), link: n => theirs(n, 'صفحتك لترسلها: كل مواعيدك ونتائجك'), choose: () => shift(draw) });
  const ticket = ({ r, x }, i, hits) => h('li', {}, h('div', { class: 'stub' }, h('small', {}, 'الترتيب'), h('b', {}, spot(x.n))), h('div', { class: 'main' }, h('strong', {}, x.name), h('span', { class: 'in' }, title(r), r.groups > 1 && h('b', {}, `المجموعة ${r.group}`)), h('span', { class: 'facts' }, facts(x))), when(r), hits.findIndex(e => fold(e.x.name) === fold(x.name)) === i && [hold(x.name), theirs(x.name)]);
  // One name with a long list: the button stands above it.
  const holds = hits => { const names = [...new Map(hits.map(e => [fold(e.x.name), e.x.name])).values()]; return names.length < 3 && h('div', { class: 'holds' }, names.map(n => h('section', {}, h('strong', {}, n), hold(n), theirs(n)))); };
  // Whoever is found, with what that name won before: the birds that reached the final of هدد التحدي and how many, the cars and the places.
  function record(hits) {
    const names = new Map(); for (const e of hits) names.set(fold(e.x.name), (names.get(fold(e.x.name)) || 0) + 1); if (!years || names.size > 3) return null;
    const cards = [...names].map(([k, n]) => [search(years, k).find(p => fold(p.name) === k), n]).filter(x => x[0]); if (!cards.length) return null;
    return h('div', { class: 'records' }, cards.map(([p]) => won(p)));
  }
  function results() {
    const some = rows.filter(e => !comp || e.r.comp === comp);
    if (!q.trim()) { if (!comp) return deck(); const rs = v.races.filter(r => r.comp === comp); return [h('h2', { class: 'sec' }, comp), h('div', { class: 'races' + (rs.length > 1 ? ' many' : '') }, rs.map(r => group(r, rs.length === 1)))]; }
    const hits = find(some, q), shown = all ? hits : hits.slice(0, MOST), by = new Map(); for (const e of shown) { if (!by.has(e.r)) by.set(e.r, []); by.get(e.r).push(e.x); }
    if (!hits.length) return h('p', { class: 'none' }, comp ? `لا توجد نتيجة في ${comp}. جرّب «كل المسابقات».` : 'لا توجد نتيجة. جرّب جزءًا من الاسم أو آخر أرقام الشريحة.');
    return [h('p', { class: 'hits', role: 'status' }, 'عدد النتائج: ', h('b', {}, hits.length)), record(hits), hits.length > 12 && holds(hits), hits.length <= 12 ? h('ol', { class: 'tickets' }, hits.map(ticket)) : h('div', { class: 'races' }, [...by].map(([r, xs]) => h('section', { class: 'race lot' }, h('header', {}, h('h3', {}, raceTitle(r)), when(r)), h('ol', {}, xs.map(line))))),
      shown.length < hits.length && h('button', { class: 'more alone', onclick: () => { all = true; fill(); } }, `عرض كل النتائج (${hits.length})`)];
  }
  const comps = () => [...new Set(v.races.map(r => r.comp))].sort((a, b) => place(a) - place(b));
  // Until the first group is called: the clock. After that: what the festival is doing now.
  const begun = () => { const t = opening(v); return !t || Date.now() >= t; };
  const first = () => opening(v) && [...v.races, ...v.events].map(x => x.date).sort()[0];
  // What the field is doing. The names of a period are opened in its groups below.
  const names = x => shift(() => { q = ''; comp = x.date === today ? '' : x.list[0].rs[0].comp; for (const y of x.list) for (const r of y.rs) if (x.list.length + y.rs.length < 4) open.add(r.id); draw(); const first = x.list[0].rs[0].id; show(x.date === today ? `.today .race[data-id="${first}"]` : '.found'); });
  const ground = () => { const f = field(v, today, told); at = stateOf(f); return { f, badge, stand: stand(f, today, { names, ask: () => ask(true) }) }; };
  const during = () => { const days = [...v.races, ...v.events].map(x => x.date).sort(); return view === 'draw' && days.length > 0 && begun() && today <= days.at(-1); };
  const lead = small => { const d = first(); if (!d) return null; return begun() ? small ? null : now(v, today, last, go, best, ground()) : [h('p', { class: 'opens' }, 'الانطلاق ', h('b', {}, `${dayName(d)} ${dayText(d)} ${d.slice(0, 4)}`)), countdown(opening(v), small)]; };
  function turn() {
    const races = v.races.filter(r => r.date === today).sort(order); if (!races.length || !begun()) return null;
    return h('section', { class: 'today' }, h('h2', { class: 'sec' }, 'مجموعات اليوم'), h('div', { class: 'races many' }, races.map(group)));
  }
  // The birds that run again, with their new turn, until that turn begins.
  let shown = 0;
  function twice() {
    const all = repeats(v.races); shown = all.length; if (!all.length) return null; const names = [], days = [...new Map(all.map(x => [x.comp + x.date + x.period + x.group, x])).values()];
    const box = h('section', { class: 'rerun' }, h('h2', { class: 'sec' }, `إعادات ${[...new Set(all.map(x => x.comp))].join('، ')}`), h('div', {}, days.map(d => h('article', {}, h('header', {}, h('b', {}, `${dayName(d.date)} ${dayText(d.date)}`), h('span', {}, sign(d.period), PERIOD[d.period]), h('span', { class: 'of' }, `المجموعة ${d.group}`), d.come && h('small', {}, `التواجد ${d.come}`)),
      h('ol', {}, all.filter(x => x.date === d.date && x.group === d.group && x.comp === d.comp).map(x => { const n = nameBox('strong', x.name); names.push(n); return h('li', {}, h('b', { class: 'num' }, spot(x.n)), h('div', {}, n, h('small', {}, 'الشريحة: ', h('span', { class: 'num' }, x.chip)))); }))))));
    oneLine(...names); return box;
  }
  const choose = (c, from) => shift(() => { comp = c; all = false; fill(); up(root); near(root); }, 'fade', from, from && (() => root.querySelector('.found h2.sec')));
  const bar = () => strip(comps(), comp, choose, 'المسابقة', 'كل المسابقات');
  // The chosen day is marked in the month, in the row of days and in the list, and stays marked when the page is redrawn.
  // The row of days stands still: it moves only when the chosen day is out of sight or at the very edge, and then by one day.
  const stay = (row, b, smooth) => { const x = b.getBoundingClientRect(), y = row.getBoundingClientRect(), room = x.width * 0.9, by = x.left < y.left + room ? x.left - y.left - room : x.right > y.right - room ? x.right - y.right + room : 0; if (by && y.width) row.scrollBy({ left: by, behavior: smooth ? 'smooth' : 'instant' }); };
  // On a phone the days lie side by side, one on the screen, and a finger brings the next one as in an application.
  const paged = matchMedia('(max-width:700px)'), gap = (plan, li) => li.getBoundingClientRect().right - plan.getBoundingClientRect().right + parseFloat(getComputedStyle(plan).paddingRight);
  const turnTo = (d, smooth) => { const plan = root.querySelector('.plan'), to = plan?.querySelector(`[data-day="${d}"]`); if (!to || !paged.matches || !plan.clientWidth) return; const all = [...plan.children], i = all.indexOf(to), at = near(plan); if (smooth && Math.abs(i - at) > 1) plan.scrollTo({ left: plan.scrollLeft + gap(plan, all[i - Math.sign(i - at)]), behavior: 'instant' }); plan.scrollTo({ left: plan.scrollLeft + gap(plan, to), behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' }); };
  const near = plan => { const xs = [...plan.children].map(li => Math.abs(gap(plan, li))); return xs.indexOf(Math.min(...xs)); };
  const mark = (d, moved) => { day = d; const box = root.querySelector('.when-all'); if (!box) return; box.classList.toggle('picked', !!d); for (const e of box.querySelectorAll('[data-day]')) { const on = e.dataset.day === d; e.classList.toggle('sel', on); if (e.tagName === 'BUTTON') e.setAttribute('aria-pressed', String(on)); } const row = box.querySelector('.jump'), b = row.querySelector('.sel'); if (b) stay(row, b, moved); };
  const pick = (d, from) => { still = true; mark(d, true); if (!paged.matches) return root.querySelector(`.plan [data-day="${d}"]`).scrollIntoView({ behavior: 'smooth' }); turnTo(d, true); if (from) root.querySelector('.days-of').scrollIntoView({ behavior: 'smooth' }); };
  // Scrolling by hand moves the mark to the day being read. After a choice it waits for the next touch, so the last days keep theirs.
  for (const e of ['touchmove', 'wheel']) addEventListener(e, x => { if (!x.target.closest?.('.jump')) still = false; }, { passive: true });
  addEventListener('scroll', () => { const row = !still && !paged.matches && view === 'schedule' && !root.hidden && root.querySelector('.jump'); if (!row?.offsetWidth) return; const line = row.getBoundingClientRect().bottom + 40, at = [...root.querySelectorAll('.plan>li')].filter(x => x.getBoundingClientRect().top < line).at(-1)?.dataset.day; if (at && at !== day) mark(at, true); }, { passive: true });
  // Every day of the festival: the month at a glance, and under it each day with its two periods.
  // Days whose results have been announced lead to them from the schedule.
  const shownOn = new Map();
  function schedule() {
    const days = [...new Set([...v.races, ...v.events].map(x => x.date))].sort(), come = p => v.races.find(r => r.period === p && r.come)?.come; if (!days.length) return h('main', { class: 'wrap' }, h('p', { class: 'none' }, 'يظهر الجدول هنا بعد إعلانه.'));
    const both = d => ['am', 'pm'].map(p => [p, lines(v, d, p)]).filter(x => x[1].length), big = d => both(d).some(x => x[1].some(y => y.final)), months = [...new Set(days.map(d => d.slice(0, 7)))];
    const cell = d => { const on = days.includes(d); return h(on ? 'button' : 'span', { class: [d === today && 'on', big(d) && 'final'].filter(Boolean).join(' '), 'data-day': on && d, 'aria-label': on && `${dayName(d)} ${dayText(d)}`, onclick: on && (() => pick(d, true)) }, h('b', {}, +d.slice(8)), on && h('i', {}, both(d).map(([p]) => h('i', { class: p })))); };
    const month = m => { const n = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), skip = new Date(m + '-01T12:00:00Z').getUTCDay(); return h('section', { class: 'month' }, h('h2', {}, `${dayText(m + '-01').slice(2)} ${m.slice(0, 4)}`), h('div', { class: 'grid' }, ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(x => h('small', {}, x)), Array.from({ length: skip }, () => h('span')), Array.from({ length: n }, (_, i) => cell(`${m}-${String(i + 1).padStart(2, '0')}`))), h('p', { class: 'tell' }, h('span', {}, h('i', { class: 'am' }), 'صباحية'), h('span', {}, h('i', { class: 'pm' }), 'مسائية'), h('span', {}, h('i', { class: 'star' }), 'نهائي'))); };
    return h('main', { class: 'wrap when-all' }, h('aside', {}, months.map(month), h('p', { class: 'come' }, ['am', 'pm'].filter(come).map(p => h('span', {}, sign(p), `تواجد ${PERIOD[p]}: `, h('b', {}, come(p)))))),
      h('div', { class: 'days-of' }, h('div', { class: 'jump', role: 'group', 'aria-label': 'أيام المهرجان' }, days.map(d => h('button', { 'data-day': d, class: d === today && 'now-day', onclick: () => pick(d) }, dayName(d), h('b', {}, dayText(d))))), h('ol', { class: 'plan', onscroll: e => { const plan = e.currentTarget; if (still || !paged.matches || !plan.clientWidth) return; const d = plan.children[near(plan)].dataset.day; if (d !== day) mark(d, true); } }, days.map(d => h('li', { 'data-day': d, class: [d === today ? 'on' : d < today && 'past', big(d) && 'final'].filter(Boolean).join(' ') }, h('div', { class: 'date' }, h('b', {}, +d.slice(8)), h('span', {}, dayName(d)), d === today && h('em', {}, 'اليوم')),
        h('div', { class: 'parts' }, both(d).map(([p, xs]) => h('div', { class: 'part ' + p }, h('h3', {}, sign(p), PERIOD[p]), h('ul', {}, xs.map(x => h('li', { class: x.final && 'final' }, x.final && sign('champions'), h('b', {}, x.t), ' ', x.g && h('small', {}, x.g), off(x)))))), h('button', { class: 'told', 'data-told': d, hidden: !shownOn.get(d), onclick: () => go(`/${d.slice(0, 4)}/${d.slice(5)}`, true) }, sign('live'), 'شاهد النتائج المعلنة'))))),
      h('p', { class: 'key' }, 'يُعلن عن موعدي نصف نهائي الطلع ونهائي الطلع بعد انتهاء التصفيات.')));
  }
  // Only the list is redrawn while typing, so the keyboard stays open.
  function fill() { root.querySelector('.found')?.replaceChildren(...[results()].flat(3).filter(Boolean)); const m = root.querySelector('.mine'); if (m) m.hidden = !!q.trim(); for (const t of root.querySelectorAll('.today,.rerun')) t.hidden = !!q.trim(); for (const b of root.querySelectorAll('.chips button')) b.setAttribute('aria-pressed', String(b.value === comp)); }
  function draw() {
    const x = root.querySelector('.chips')?.scrollLeft, plan = view === 'schedule';
    root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: view, go, logo }), !v ? bones('جارٍ التحميل') : [
      notes(v.races, v.events),
      hero(plan ? 'slim' : during() ? 'front shown' : 'front', [lit(plan ? ['جدول', 'مهرجان', 'مرمي'] : ['قرعة', 'مرمي'], v.year, false), lead(plan)], null, during()),
      plan ? schedule() : h('main', { class: 'wrap' }, !v.races.length ? h('p', { class: 'none' }, 'تظهر القرعة هنا بعد إعلانها.') : [
        own(), h('div', { class: 'find over' }, h('label', { for: 'lot' }, 'ابحث عن موعدك'), h('div', { class: 'box' }, sign('find'), h('input', { id: 'lot', type: 'search', autocomplete: 'off', placeholder: 'الاسم أو الحجل أو الشريحة', value: q, oninput: e => { q = e.target.value; all = false; fill(); if (past && !years) { const ask = past; past = null; ask().then(x => { years = x.seasons; if (q.trim()) fill(); }, () => { past = ask; }); } } })), h('p', { class: 'key' }, 'يمكنك البحث أيضًا باسم الطير أو المسابقة أو المجموعة أو التاريخ، مثل: المجموعة 4، أو 2 يناير.')),
        twice(), turn(), bar(), h('div', { class: 'found' })])], foot()));
    if (v) fill(); if (v && plan) { mark(day || root.querySelector('.plan .on')?.dataset.day || (paged.matches && root.querySelector('.plan>li')?.dataset.day) || ''); turnTo(day); } if (x) root.querySelector('.chips') && (root.querySelector('.chips').scrollLeft = x);
  }
  // Straight to the search. A phone opens its keyboard only inside the touch itself, so until the draw arrives a field outside the screen holds it, with whatever is typed.
  function ask(add) {
    if (!add && saved().length) { early?.remove(); early = null; q = ''; if (v) { draw(); show('.mine'); } return; }
    const f = root.querySelector('#lot'); if (f) { if (early) { q = f.value = early.value || q; early.remove(); early = null; fill(); } show('.find'); f.focus({ preventScroll: true }); f.setSelectionRange(q.length, q.length); return; }
    if (!early) { early = h('input', { class: 'early', 'aria-label': 'ابحث عن موعدك' }); document.body.append(early); } early.focus({ preventScroll: true });
  }
  // At midnight in Doha the page turns to the new day by itself, but never under somebody's typing.
  setInterval(() => { const d = qatarDay(); const idle = document.activeElement !== root.querySelector('#lot'); if (d !== today && idle) { today = d; if (v) draw(); } else if (v && idle && during() && stateOf(field(v, today, told)) !== at) draw(); }, 20000);
  // Only that part is made anew, so a search being typed beside it is left alone.
  setInterval(() => { const old = root.querySelector('.rerun'); if (!old || repeats(v.races).length === shown) return; const now = twice(); if (!now) return old.remove(); now.hidden = old.hidden; old.replaceWith(now); }, 20000);
  atZero(() => { if (v) draw(); });
  return {
    // The newest published result, for the heading once the festival has begun.
    last(x) { if (JSON.stringify(x) !== JSON.stringify(last)) { last = x; if (v && begun() && document.activeElement !== root.querySelector('#lot')) draw(); } },
    take(x) { const f = root.querySelector('#lot'), typing = f && document.activeElement === f; v = { events: [], ...x }; rows = index(v.races); draw(); if (typing) { const n = root.querySelector('#lot'); n.focus(); n.setSelectionRange(q.length, q.length); } if (early) { if (view === 'draw' && !root.hidden && document.activeElement === early) ask(); else { early.remove(); early = null; } } },
    // The day whose names stand in the heading.
    hall(x) { const t = JSON.stringify(x?.races); if (t === JSON.stringify(best?.races)) return; best = x; if (v && begun() && document.activeElement !== root.querySelector('#lot')) draw(); },
    // The races of today as they are announced, for what the field is doing.
    now(x) { told = x; if (v && during() && document.activeElement !== root.querySelector('#lot') && stateOf(field(v, today, told)) !== at) draw(); },
    ask,
    kept() { if (v) draw(); },
    told(days) { for (const d of days) { shownOn.set(d.date, d.shown); const b = root.querySelector(`[data-told="${d.date}"]`); if (b) b.hidden = !d.shown; } },
    show(x) { view = x; today = qatarDay(); day = ''; still = false; draw(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!v; },
  };
}
