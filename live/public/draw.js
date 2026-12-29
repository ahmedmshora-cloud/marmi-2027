// The draw of the year: every group with its day, and a search in everything the draw sheet holds.
import { h, foot, masthead, dayName, dayText, PERIOD, raceTitle, people } from './ui.js';
import { order, place, qatarDay } from './core.js';
import { fold } from './seasons.js';
const MOST = 60;
const flat = s => fold(s).toLowerCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), tight = s => flat(s).replace(/[\s.\-_/]/g, '');

// What each participant can be found by. `tags`: whole words only, so that 4 finds group 4 and not every chip with a 4 in it.
export function index(races) {
  return races.flatMap(r => {
    const [y, m, d] = r.date.split('-').map(Number), place = flat([r.comp, raceTitle(r), dayName(r.date), dayText(r.date), PERIOD[r.period], r.come].join(' ')), tags = flat(place + ` ${r.groups > 1 ? r.group : ''} ${d}/${m}/${y} ${d}/${m} ${d}-${m}-${y} ${d}-${m} ${r.date} ${y}`).split(/[\s،()]+/);
    return r.rows.map(x => ({ r, x, group: r.groups > 1 ? String(r.group) : '', text: flat(`${x.name} ${x.ring} ${x.chip} ${x.bird || ''}`) + ' ' + place, tags: new Set([...tags, String(x.n), ...flat(x.ring + ' ' + x.chip).split(' ')]), code: [tight(x.ring), tight(x.chip)] }));
  });
}
export function find(rows, q) {
  let s = flat(q), group = null, n = null; if (!s) return rows;
  s = s.replace(/(?:ال)?مجموعه\s*(\d+)/, (_, g) => { group = String(+g); return ' '; }).replace(/(?:ال)?(?:ترتيب|رقم)\s*(\d{1,2})(?!\d)/, (_, x) => { n = +x; return ' '; });
  const words = s.split(/[\s،]+/).filter(Boolean), code = tight(s), whole = w => /^\d{1,2}$/.test(w) || /^\d+[/-]\d+([/-]\d+)?$/.test(w);
  return rows.filter(e => (group === null || e.group === group) && (n === null || e.x.n === n) && (words.every(w => whole(w) ? e.tags.has(w.replace(/^0(?=\d)/, '')) || e.tags.has(w) : e.text.includes(w)) || code.length > 3 && e.code.some(c => c.includes(code))));
}

export function drawing(root, { go = () => {}, logo } = {}) {
  let v = null, rows = [], q = '', comp = '', live = false, all = false, view = 'draw', today = qatarDay(); const open = new Set();
  const line = x => h('li', {}, h('b', {}, x.n), h('span', { class: 'who' }, x.name, x.ring && h('small', {}, 'الحجل: ', h('span', { class: 'num' }, x.ring)), x.chip && h('small', {}, 'الشريحة: ', h('span', { class: 'num' }, x.chip)), x.bird && h('small', {}, 'اسم الطير: ', x.bird)));
  const when = r => h('span', { class: 'when' }, h('b', {}, `${dayName(r.date)} ${dayText(r.date)}`), h('small', {}, PERIOD[r.period] + (r.come ? `، التواجد ${r.come}` : '')));
  const group = r => { const d = h('details', { class: 'race lot', open: open.has(r.id) }, h('summary', {}, h('h3', {}, raceTitle(r)), when(r), h('small', { class: 'tag' }, people(r.rows.length)))); const fill = () => { if (d.open && !d.querySelector('ol')) d.append(h('ol', {}, r.rows.map(line))); }; fill(); d.addEventListener('toggle', () => { d.open ? open.add(r.id) : open.delete(r.id); fill(); }); return d; };
  function results() {
    const some = rows.filter(e => !comp || e.r.comp === comp);
    if (!q.trim()) return comps().filter(c => !comp || c === comp).map(c => [!comp && h('h2', { class: 'sec' }, c), h('div', { class: 'races' }, v.races.filter(r => r.comp === c).map(group))]);
    const hits = find(some, q), shown = all ? hits : hits.slice(0, MOST), by = new Map(); for (const e of shown) { if (!by.has(e.r)) by.set(e.r, []); by.get(e.r).push(e.x); }
    if (!hits.length) return h('p', { class: 'none' }, comp ? `لا توجد نتيجة في ${comp}. جرّب «كل المسابقات».` : 'لا توجد نتيجة. جرّب جزءًا من الاسم أو آخر أرقام الشريحة.');
    return [h('p', { class: 'hits', role: 'status' }, 'عدد النتائج: ', h('b', {}, hits.length)), h('div', { class: 'races' }, [...by].map(([r, xs]) => h('section', { class: 'race lot' }, h('header', {}, h('h3', {}, raceTitle(r)), when(r)), h('ol', {}, xs.map(line))))),
      shown.length < hits.length && h('button', { class: 'more alone', onclick: () => { all = true; fill(); } }, `عرض كل النتائج (${hits.length})`)];
  }
  const comps = () => [...new Set(v.races.map(r => r.comp))].sort((a, b) => place(a) - place(b));
  // Before the festival: how long to go. During it: who takes part today, and when to be there.
  const start = () => [...v.races, ...v.events].map(x => x.date).sort()[0];
  function lead() {
    const first = start(), n = first ? Math.round((new Date(first) - new Date(today)) / 864e5) : 0; if (n <= 0) return null;
    return h('p', { class: 'count' }, n === 1 ? h('b', {}, 'الانطلاق غدًا') : ['باقي ', h('b', {}, n === 2 ? 'يومان' : n), n > 2 && (n <= 10 ? ' أيام' : ' يومًا'), ' على الانطلاق'], h('span', {}, `${dayName(first)} ${dayText(first)} ${first.slice(0, 4)}`));
  }
  function now() {
    const races = v.races.filter(r => r.date === today).sort(order), events = v.events.filter(e => e.date === today); if (!races.length && !events.length) return null;
    return h('section', { class: 'today' }, h('h2', { class: 'sec' }, `اليوم، ${dayName(today)} ${dayText(today)}`), events.length > 0 && h('p', { class: 'soon' }, events.map(e => h('b', {}, `${e.title}، ${PERIOD[e.period]}`))), races.length > 0 && h('div', { class: 'races' }, races.map(group)));
  }
  // The competitions stay in sight while the list scrolls. The arrows show only where there is more to reach.
  function bar() {
    const row = h('div', { class: 'chips', role: 'group', 'aria-label': 'المسابقة' }, ['', ...comps()].map(c => h('button', { value: c, 'aria-pressed': String(c === comp), onclick: () => { comp = c; all = false; fill(); const b = root.querySelector('.comps'); if (b.getBoundingClientRect().top <= 0) b.nextElementSibling.scrollIntoView(); near(); } }, c || 'كل المسابقات')));
    const move = way => h('button', { class: 'go ' + (way < 0 ? 'next' : 'prev'), 'aria-label': way < 0 ? 'المسابقات التالية' : 'المسابقات السابقة', onclick: () => row.scrollBy({ left: way * row.clientWidth * 0.7, behavior: 'smooth' }) }, way < 0 ? '‹' : '›');
    const box = h('div', { class: 'comps' }, move(1), row, move(-1)), ends = () => { const at = Math.abs(row.scrollLeft); box.classList.toggle('back', at > 4); box.classList.toggle('more-on', at < row.scrollWidth - row.clientWidth - 4); };
    row.addEventListener('scroll', ends); new ResizeObserver(ends).observe(row); return box;
  }
  const near = () => { const r = root.querySelector('.comps .chips'), b = r?.querySelector('[aria-pressed=true]'); if (b) { const x = b.getBoundingClientRect(), y = r.getBoundingClientRect(); r.scrollBy({ left: x.left + x.width / 2 - y.left - y.width / 2, behavior: 'smooth' }); } };
  // Every day of the festival: the two periods, with what is in each.
  function schedule() {
    const run = list => { const m = new Map(); for (const r of [...list].sort(order)) { if (!m.has(r.comp)) m.set(r.comp, []); m.get(r.comp).push(r); } return [...m].map(([c, rs]) => { const g = rs.map(r => r.group); return h('li', {}, c, ' ', rs[0].groups > 1 && h('small', {}, g.length === 1 ? `المجموعة ${g[0]}` : `المجموعات ${g[0]} إلى ${g.at(-1)}`)); }); };
    const days = [...new Set([...v.races, ...v.events].map(x => x.date))].sort(), come = p => v.races.find(r => r.period === p && r.come)?.come;
    return h('main', { class: 'wrap' }, !days.length ? h('p', { class: 'none' }, 'يظهر الجدول هنا بعد إعلانه.') : [h('p', { class: 'key come' }, ['am', 'pm'].filter(come).map(p => h('span', {}, `تواجد ${PERIOD[p]}: `, h('b', {}, come(p))))),
      h('ol', { class: 'plan' }, days.map(d => h('li', { class: d === today ? 'on' : d < today ? 'past' : '' }, h('div', { class: 'date' }, h('b', {}, +d.slice(8)), h('span', {}, dayName(d)), h('small', {}, dayText(d).replace(/^\d+ /, '')), d === today && h('em', {}, 'اليوم')),
        ['am', 'pm'].map(p => { const items = [...run(v.races.filter(r => r.date === d && r.period === p)), ...v.events.filter(e => e.date === d && e.period === p).map(e => h('li', { class: /نهائي|نخبة|مزاين/.test(e.title) ? 'final' : '' }, e.title))]; return items.length > 0 && h('div', { class: 'part ' + p }, h('h3', {}, PERIOD[p]), h('ul', {}, items)); })))),
      h('p', { class: 'key' }, 'يُعلن عن موعدي نصف نهائي الطلع ونهائي الطلع بعد انتهاء التصفيات.')]);
  }
  // Only the list is redrawn while typing, so the keyboard stays open.
  function fill() { root.querySelector('.found')?.replaceChildren(...[results()].flat(3).filter(Boolean)); const t = root.querySelector('.today'); if (t) t.hidden = !!q.trim(); for (const b of root.querySelectorAll('.chips button')) b.setAttribute('aria-pressed', String(b.value === comp)); }
  function draw() {
    const x = root.querySelector('.chips')?.scrollLeft, plan = view === 'schedule';
    root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: view, go, logo }), !v ? h('main', { class: 'wrap' }, 'جارٍ التحميل') : [
      h('div', { class: 'hero' }, h('div', { class: 'wrap' }, h('h1', {}, `${plan ? 'جدول مهرجان مرمي' : 'قرعة مرمي'} ${v.year}`), lead())),
      plan ? schedule() : h('main', { class: 'wrap' }, !v.races.length ? h('p', { class: 'none' }, 'تظهر القرعة هنا بعد إعلانها.') : [
        h('div', { class: 'find' }, h('label', { for: 'lot' }, 'ابحث عن موعدك'), h('input', { id: 'lot', type: 'search', autocomplete: 'off', placeholder: 'الاسم أو الحجل أو الشريحة أو اسم الطير', value: q, oninput: e => { q = e.target.value; all = false; fill(); } }), h('p', { class: 'key' }, 'يمكنك البحث أيضًا بالمسابقة أو المجموعة أو التاريخ، مثل: المجموعة 4، أو 2 يناير.')),
        now(), bar(), h('div', { class: 'found' })])], foot()));
    if (v) fill(); if (x) root.querySelector('.chips') && (root.querySelector('.chips').scrollLeft = x);
  }
  // At midnight in Doha the page turns to the new day by itself, but never under somebody's typing.
  setInterval(() => { const d = qatarDay(); if (d !== today && document.activeElement !== root.querySelector('#lot')) { today = d; if (v) draw(); } }, 20000);
  return {
    take(x) { const f = root.querySelector('#lot'), typing = f && document.activeElement === f; v = { events: [], ...x }; rows = index(v.races); draw(); if (typing) { const n = root.querySelector('#lot'); n.focus(); n.setSelectionRange(q.length, q.length); } },
    show(x) { view = x; today = qatarDay(); draw(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!v; },
  };
}
