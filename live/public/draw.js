// The draw of the year: every group with its day, and a search in everything the draw sheet holds.
import { h, masthead, dayName, dayText, PERIOD, raceTitle, people } from './ui.js';
import { fold } from './seasons.js';
const MOST = 60;
const flat = s => fold(s).toLowerCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), tight = s => flat(s).replace(/[\s.\-_/]/g, '');

// What each participant can be found by. `tags`: whole words only, so that 4 finds group 4 and not every chip with a 4 in it.
export function index(races) {
  return races.flatMap(r => {
    const [y, m, d] = r.date.split('-').map(Number), place = flat([r.comp, raceTitle(r), dayName(r.date), dayText(r.date), PERIOD[r.period], r.come].join(' ')), tags = flat(place + ` ${r.groups > 1 ? r.group : ''} ${d}/${m}/${y} ${d}/${m} ${d}-${m}-${y} ${d}-${m} ${r.date} ${y}`).split(/[\s،()]+/);
    return r.rows.map(x => ({ r, x, group: r.groups > 1 ? String(r.group) : '', text: flat(`${x.name} ${x.ring} ${x.chip}`) + ' ' + place, tags: new Set([...tags, String(x.n), ...flat(x.ring + ' ' + x.chip).split(' ')]), code: [tight(x.ring), tight(x.chip)] }));
  });
}
export function find(rows, q) {
  let s = flat(q), group = null, n = null; if (!s) return rows;
  s = s.replace(/(?:ال)?مجموعه\s*(\d+)/, (_, g) => { group = String(+g); return ' '; }).replace(/(?:ال)?(?:ترتيب|رقم)\s*(\d{1,2})(?!\d)/, (_, x) => { n = +x; return ' '; });
  const words = s.split(/[\s،]+/).filter(Boolean), code = tight(s), whole = w => /^\d{1,2}$/.test(w) || /^\d+[/-]\d+([/-]\d+)?$/.test(w);
  return rows.filter(e => (group === null || e.group === group) && (n === null || e.x.n === n) && (words.every(w => whole(w) ? e.tags.has(w.replace(/^0(?=\d)/, '')) || e.tags.has(w) : e.text.includes(w)) || code.length > 3 && e.code.some(c => c.includes(code))));
}

export function drawing(root, { go = () => {}, logo } = {}) {
  let v = null, rows = [], q = '', comp = '', live = false, all = false; const open = new Set();
  const line = x => h('li', {}, h('b', {}, x.n), h('span', { class: 'who' }, x.name, x.ring && h('small', {}, 'الحجل: ', h('span', { class: 'num' }, x.ring)), x.chip && x.chip !== x.ring && h('small', {}, 'الشريحة: ', h('span', { class: 'num' }, x.chip))));
  const when = r => h('span', { class: 'when' }, h('b', {}, `${dayName(r.date)} ${dayText(r.date)}`), h('small', {}, PERIOD[r.period] + (r.come ? `، التواجد ${r.come}` : '')));
  const group = r => { const d = h('details', { class: 'race lot', open: open.has(r.id) }, h('summary', {}, h('h3', {}, raceTitle(r)), when(r), h('small', { class: 'tag' }, people(r.rows.length)))); const fill = () => { if (d.open && !d.querySelector('ol')) d.append(h('ol', {}, r.rows.map(line))); }; fill(); d.addEventListener('toggle', () => { d.open ? open.add(r.id) : open.delete(r.id); fill(); }); return d; };
  function results() {
    const some = rows.filter(e => !comp || e.r.comp === comp);
    if (!q.trim()) return h('div', { class: 'races' }, v.races.filter(r => !comp || r.comp === comp).map(group));
    const hits = find(some, q), shown = all ? hits : hits.slice(0, MOST), by = new Map(); for (const e of shown) { if (!by.has(e.r)) by.set(e.r, []); by.get(e.r).push(e.x); }
    if (!hits.length) return h('p', { class: 'none' }, comp ? `لا توجد نتيجة في ${comp}. جرّب «كل المسابقات».` : 'لا توجد نتيجة. جرّب جزءًا من الاسم أو آخر أرقام الشريحة.');
    return [h('p', { class: 'hits', role: 'status' }, 'عدد النتائج: ', h('b', {}, hits.length)), h('div', { class: 'races' }, [...by].map(([r, xs]) => h('section', { class: 'race lot' }, h('header', {}, h('h3', {}, raceTitle(r)), when(r)), h('ol', {}, xs.map(line))))),
      shown.length < hits.length && h('button', { class: 'more alone', onclick: () => { all = true; fill(); } }, `عرض كل النتائج (${hits.length})`)];
  }
  // Only the list is redrawn while typing, so the keyboard stays open.
  function fill() { root.querySelector('.found')?.replaceChildren(...[results()].flat().filter(Boolean)); for (const b of root.querySelectorAll('.chips button')) b.setAttribute('aria-pressed', String(b.value === comp)); }
  function draw() {
    const comps = v ? [...new Set(v.races.map(r => r.comp))] : [], x = root.querySelector('.chips')?.scrollLeft;
    root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: 'draw', go, logo }), !v ? h('main', { class: 'wrap' }, 'جارٍ تحميل القرعة') : [
      h('div', { class: 'hero' }, h('div', { class: 'wrap' }, h('h1', {}, `قرعة مرمي ${v.year}`), h('p', {}, h('b', {}, rows.length.toLocaleString('en-US')), ' مشاركة في ', h('b', {}, v.races.length), ' مجموعة'))),
      h('main', { class: 'wrap' }, !v.races.length ? h('p', { class: 'none' }, 'تظهر القرعة هنا بعد إعلانها.') : [
        h('div', { class: 'find' }, h('label', { for: 'lot' }, 'ابحث عن موعدك'), h('input', { id: 'lot', type: 'search', autocomplete: 'off', placeholder: 'الاسم أو الحجل أو الشريحة أو اليوم', value: q, oninput: e => { q = e.target.value; all = false; fill(); } }), h('p', { class: 'key' }, 'يمكنك البحث أيضًا بالمسابقة أو المجموعة أو التاريخ، مثل: المجموعة 4، أو 2 يناير.')),
        h('div', { class: 'chips', role: 'group', 'aria-label': 'المسابقة' }, ['', ...comps].map(c => h('button', { value: c, 'aria-pressed': String(c === comp), onclick: () => { comp = c; all = false; fill(); } }, c || 'كل المسابقات'))),
        h('div', { class: 'found' }, results())])], h('footer', {}, h('div', { class: 'wrap' }, 'مرمي، مهرجان قطر الدولي للصقور والصيد. التوقيت بتوقيت الدوحة.'))));
    if (x) root.querySelector('.chips').scrollLeft = x;
  }
  return {
    take(x) { const f = root.querySelector('#lot'), typing = f && document.activeElement === f; v = x; rows = index(v.races); draw(); if (typing) { const n = root.querySelector('#lot'); n.focus(); n.setSelectionRange(q.length, q.length); } },
    show() { draw(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!v; },
  };
}
