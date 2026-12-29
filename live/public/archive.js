// The champions of every year, and the statistics.
import { edition, h, foot, masthead, near, strip } from './ui.js';
import { place } from './core.js';
import { GROUPS, UNITS, crowned, search } from './seasons.js';
const HADAD = 'هدد التحدي', PLACE = ['', 'الأول', 'الثاني', 'الثالث'], num = n => h('span', { class: 'num' }, n.toLocaleString('en-US'));
// Competitions counted in every year since 2024, so that the years can be compared.
const SHARED = c => c === 'هدد التحدي' || c === 'الطلع' || /^سباق السلوقي/.test(c) || /^دعو /.test(c) && !/إنتاج محلي/.test(c);
// The order the festival gives its registration numbers in.
const ORDER = ['دعو فرخ حر', 'دعو قرناس حر', 'دعو قرناس شاهين', 'دعو فرخ جير', 'دعو قرناس جير', 'دعو فرخ جير شاهين', 'دعو قرناس جير شاهين', 'دعو فرخ حر إنتاج محلي', 'دعو فرخ إنتاج محلي - كل الفئات', 'سباق السلوقي ذكور', 'سباق السلوقي إناث', 'سباق السلوقي العربي'], rank = c => (ORDER.indexOf(c) + 1 || 99);
const FAMILIES = [['الطلع', c => c === 'الطلع', '', 'عدد الطيور المسجلة كل سنة'], ['الدعو المحلي', c => /^دعو /.test(c), /^دعو /, 'مجموع الفئات السبع المشتركة كل سنة'], ['سباق السلوقي', c => /^سباق السلوقي/.test(c), /^سباق السلوقي /, 'عدد المشاركات كل سنة']];
const sum = (reg, f = () => true) => Object.entries(reg).filter(([c]) => f(c)).reduce((n, x) => n + x[1], 0);

export function archive(root, { go = () => {}, logo, shield = '/shield.png' } = {}) {
  let list = null, view = 'champions', year = '', group = '', q = '', live = false;
  const season = () => list.find(s => s.year === year), won = () => list.filter(s => s.titles.length);
  const pick = y => { year = y; group = ''; go(`/champions/${y}`); draw(); };

  // The three birds on one line, each as far behind the first as it really was. The scale is the same on every card: one full second.
  function lane(t) {
    if (t.unit !== 's' || t.rows.length < 2 || t.rows.some(r => !r.v)) return null;
    const first = +t.rows[0].v, far = Math.max(1, +t.rows.at(-1).v - first);
    return h('div', { class: 'lane', role: 'img', 'aria-label': t.rows.slice(1).map(r => `المركز ${PLACE[r.w]} بعد الأول بفارق ${(+r.v - first).toFixed(3)} ثانية`).join('، ') }, h('i', { class: 'end' }), t.rows.map(r => h('b', { class: 'p' + r.w, style: `right:${(+r.v - first) / far * 88 + 4}%` })));
  }
  function title(t) {
    const top = t.rows[0], first = +top.v;
    return h('article', { class: 'title' }, h('h3', {}, t.comp), h('div', { class: 'gold' }, h('span', { class: 'medal' }, top.w), h('div', {}, h('strong', {}, top.name), top.ring && h('small', {}, 'الحجل: ', h('span', { class: 'num' }, top.ring))), top.v && h('div', { class: 'mark' }, h('span', { class: 'num' }, top.v), h('small', {}, UNITS[t.unit]))),
      lane(t), t.rows.length > 1 && h('ol', {}, t.rows.slice(1).map(r => h('li', {}, h('b', { class: 'p' + r.w }, r.w), h('span', {}, r.name), r.v && h('span', { class: 'gap' }, h('span', { class: 'num' }, r.v), t.unit === 's' && h('small', { class: 'num' }, `+${(+r.v - first).toFixed(3)}`))))));
  }
  const field = () => h('input', { id: 'find', type: 'search', placeholder: 'ابحث باسم المشارك أو الفريق', 'aria-label': 'ابحث باسم المشارك أو الفريق', value: q, oninput: e => { q = e.target.value; const at = e.target.selectionStart; draw(); const f = root.querySelector('#find'); f.focus(); f.setSelectionRange(at, at); } });
  function found() {
    const hits = search(list, q); if (!hits.length) return h('p', { class: 'none' }, 'لا يوجد فائز بهذا الاسم في السنوات المسجلة.');
    return h('div', { class: 'people' }, hits.slice(0, 20).map(p => h('section', {}, h('h3', {}, p.name), h('ul', {}, p.wins.map(x => h('li', {}, h('b', {}, x.year), h('span', {}, x.comp), h('span', { class: 'res' }, x.car ? 'سيارة لكزس' : x.won ? 'فائز في النهائي' : x.n ? x.n > 2 ? `${x.n} طيور متأهلة` : x.n === 2 ? 'طيران متأهلان' : 'طير متأهل' : `المركز ${PLACE[x.w]}`)))))));
  }
  const choose = g => { const stuck = root.querySelector('.comps').getBoundingClientRect().top <= 0; group = g; draw(); if (stuck) root.querySelector('.comps + *').scrollIntoView(); near(root); };
  // هدد التحدي has no first, second and third: two cars, other winners of the final, and every bird that reached it, one line each in the order of the official list. Beside the other competitions only the winners show.
  function hadad(s) {
    if (!s.cars?.length) return null; const birds = s.birds || (s.qualifiers || []).flatMap(x => Array(x.n).fill(x.name));
    return h('section', { class: 'hadad' }, h('div', {}, h('h2', {}, HADAD), h('p', {}, 'الفائزان بسيارتي لكزس')), h('ol', {}, s.cars.map(n => h('li', {}, n))),
      s.won?.length > 0 && [h('p', {}, 'فاز أيضًا في النهائي'), h('ol', { class: 'also' }, s.won.map(n => h('li', {}, n)))],
      birds.length > 0 && !group && h('button', { class: 'all', onclick: () => choose(HADAD) }, `عرض المتأهلين للنهائي (${birds.length})`),
      birds.length > 0 && group && h('div', { class: 'birds' }, h('h3', {}, 'المتأهلون للنهائي: ', h('span', { class: 'num' }, birds.length), ' طيرًا'), h('ol', {}, birds.map((n, i) => h('li', {}, h('b', { class: 'num' }, i + 1), n)))));
  }
  function champions() {
    const s = season() || { year, titles: [] }, groups = [s.cars?.length && HADAD, ...GROUPS.filter(g => s.titles.some(t => t.group === g))].filter(Boolean), top = crowned(s).filter(x => x.all > 1).slice(0, 7), max = top[0]?.all, years = [...new Set([...list.map(x => x.year)])].sort().reverse();
    return [h('div', { class: 'hero champs' }, h('div', { class: 'wrap' }, h('div', {}, h('h1', {}, `أبطال مرمي ${year}`), s.titles.length ? h('p', {}, h('b', {}, s.titles.length), ' بطولة، و', h('b', {}, s.titles.reduce((n, t) => n + t.rows.length, 0)), ' مركز تتويج') : h('p', {}, 'تظهر أسماء الأبطال هنا مع إعلان النهائيات.'),
      h('div', { class: 'years', role: 'group', 'aria-label': 'السنة' }, years.map(y => h('button', { 'aria-pressed': String(y === year), onclick: () => pick(y) }, y)))), h('img', { src: shield, alt: '' }))),
    h('main', { class: 'wrap' }, h('div', { class: 'find' }, field()), q.trim().length > 1 ? found() : !s.titles.length ? h('p', { class: 'none' }, 'لم تُسجَّل نتائج هذه السنة بعد.') : [
      groups.length > 1 && strip(groups, group, choose, 'نوع البطولة', 'كل البطولات'),
      h('div', { class: 'found' }, (!group || group === HADAD) && hadad(s),
      groups.filter(g => g !== HADAD && (!group || g === group)).map(g => [h('h2', { class: 'sec' }, g), h('div', { class: 'titles' }, s.titles.filter(t => t.group === g).sort((a, b) => place(a.comp) - place(b.comp)).map(title))]),
      !group && s.titles.some(lane) && h('p', { class: 'key' }, 'الخط أسفل اسم البطل يوضح فارق الزمن عن خط النهاية بين المراكز الثلاثة.'),
      !group && top.length > 1 && [h('h2', { class: 'sec' }, `الأكثر تتويجًا في ${year}`), h('ol', { class: 'bars' }, top.map(x => h('li', {}, h('span', { class: 'lab' }, x.name), h('span', { class: 'track' }, h('i', { style: `width:${x.all / max * 100}%` })), h('span', { class: 'val' }, h('b', {}, x.all), x.gold ? h('small', {}, `منها الأول: ${x.gold}`) : ''))))])])];
  }
  const NAT = [['qa', 'قطر', 'a'], ['ae', 'الإمارات', 'b'], ['rest', 'باقي الدول', 'c']];
  function stats() {
    const all = [...list].filter(s => s.reg['هدد التحدي']).sort((a, b) => a.year - b.year), now = all.at(-1), old = all.at(-2), totals = all.map(s => [s.year, sum(s.reg, SHARED)]), hadad = all.map(s => [s.year, s.reg['هدد التحدي']]);
    if (!old) return [h('main', { class: 'wrap' }, h('p', { class: 'none' }, 'لا توجد إحصائيات كافية بعد.'))];
    const a = totals.at(-1)[1], b = totals.at(-2)[1], pct = (x, y) => Math.abs((x / y - 1) * 100).toFixed(1).replace(/\.0$/, ''), columns = rows => { const m = Math.max(...rows.map(x => x[1])); return h('ol', { class: 'cols' }, rows.map(([y, n], i) => h('li', { class: i === rows.length - 1 ? 'on' : '' }, h('b', {}, num(n)), h('i', { style: `height:${n / m * 150}px` }), h('span', {}, y)))); };
    const nat = all.filter(s => s.nat), parts = s => { const t = Object.values(s.nat).reduce((x, y) => x + y, 0); return { t, qa: s.nat.qa, ae: s.nat.ae, rest: t - s.nat.qa - s.nat.ae }; };
    // One competition or family: its years, and next to them each of its classes against the year before.
    const family = ([name, is, short, sub]) => {
      const both = Object.keys(now.reg).filter(c => is(c) && old.reg[c]).sort((x, y) => rank(x) - rank(y)), m = Math.max(...both.flatMap(c => [now.reg[c], old.reg[c]])); if (!both.length) return null;
      return h('section', {}, h('h2', { class: 'sec' }, name), h('div', { class: 'two' }, h('div', {}, h('p', { class: 'sub' }, sub), columns(all.map(s => [s.year, sum(s.reg, c => is(c) && SHARED(c))]))),
        both.length > 1 && h('div', {}, h('p', { class: 'legend' }, h('span', {}, h('i', { class: 'a' }), now.year), h('span', {}, h('i', { class: 'b' }), old.year)), h('ol', { class: 'bars pair' }, both.map(c => h('li', {}, h('span', { class: 'lab' }, c.replace(short, '')), h('span', { class: 'track' }, [[now, 'a'], [old, 'b']].map(([s, k]) => h('span', { class: 'line' }, h('i', { class: k, style: `width:${s.reg[c] / m * 86}%` }), h('small', {}, s.reg[c]))))))))));
    };
    return [h('div', { class: 'hero stats' }, edition(), h('div', { class: 'wrap' }, h('h1', {}, a > b ? `المشاركات في ${now.year} أعلى من ${old.year}` : `المشاركات في ${now.year} و${old.year}`), h('div', { class: 'figs' }, h('p', {}, h('b', {}, num(a)), 'مشاركة في البطولات المشتركة'), h('p', {}, h('b', {}, h('span', { class: 'num' }, `${a >= b ? '+' : '-'}${pct(a, b)}%`)), `عن مرمي ${old.year}`), h('p', {}, h('b', {}, num(now.reg['هدد التحدي'])), 'طيرًا في هدد التحدي')))),
    h('main', { class: 'wrap' }, h('section', {}, h('h2', { class: 'sec first' }, 'هدد التحدي'), h('div', { class: 'two' }, h('div', {}, h('p', { class: 'sub' }, 'عدد الطيور المسجلة كل سنة'), columns(hadad)),
      nat.length > 0 && h('div', {}, h('p', { class: 'sub' }, 'جنسيات المشاركين'), h('p', { class: 'legend' }, NAT.map(([, t, k]) => h('span', {}, h('i', { class: k }), t))), h('ol', { class: 'stack' }, [...nat].reverse().map(s => { const p = parts(s); return h('li', {}, h('b', {}, s.year), h('span', { class: 'whole' }, NAT.map(([k, t, c]) => h('i', { class: c, style: `flex-grow:${p[k]}`, title: `${t}: ${p[k]}` }, p[k] / p.t > 0.12 && p[k]))), h('small', {}, `باقي الدول: ${p.rest}`)); })))),
      all.some(s => s.attend) && h('div', {}, h('p', { class: 'sub here-is' }, 'نسبة الحضور'), h('div', { class: 'here' }, all.filter(s => s.attend).map(s => { const [x, y] = s.attend; return h('p', {}, h('b', { class: 'num' }, `${(x / (x + y) * 100).toFixed(1).replace(/\.0$/, '')}%`), h('span', {}, `مرمي ${s.year}`), h('small', {}, `حضر ${x} من ${x + y}`)); })))),
      FAMILIES.map(family),
      h('section', {}, h('h2', { class: 'sec' }, 'مجموع البطولات المشتركة'), h('div', { class: 'two' }, h('div', {}, h('p', { class: 'sub' }, 'هدد التحدي، والطلع، والدعو المحلي بسبع فئات، والسلوقي'), columns(totals)))),
      now.note && h('p', { class: 'key' }, now.note))];
  }
  function draw() {
    const x = root.querySelector('.chips')?.scrollLeft;
    root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: view, go, logo }), !list ? h('main', { class: 'wrap' }, 'جارٍ التحميل') : view === 'stats' ? stats() : champions(), foot()));
    if (x) root.querySelector('.chips') && (root.querySelector('.chips').scrollLeft = x);
  }
  return {
    take(x) { list = x.seasons; if (!season()) year = won().map(s => s.year).sort().at(-1) || list[0]?.year || ''; draw(); },
    show(v, y) { view = v; if (y) year = y; else if (list && v === 'champions') year = won().map(s => s.year).sort().at(-1) || year; q = ''; group = ''; draw(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!list; },
  };
}
