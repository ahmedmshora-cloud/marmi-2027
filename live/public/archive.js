// The champions of every year. The statistics are in stats.js.
import { again, h, bones, wonAs, birds as reached, count, foot, masthead, near, strip, stuck, dayName, dayText, oneLine, nameBox } from './ui.js';
import { share } from './card.js';
import { cup, podium, sign, whole, lexus } from './art.js';
import { hero, lit } from './stage.js';
import { stats } from './stats.js';
import { place } from './core.js';
import { turn } from './app.js';
import { GROUPS, crowned, fold, search } from './seasons.js';
import { HADAD, proven } from './proof.js';

export function archive(root, { go = () => {}, logo, shield = '/shield.png' } = {}) {
  let code = '', list = null, view = 'champions', year = '', group = '', q = '', live = false, rolled = 0;
  const season = () => list.find(s => s.year === year), won = () => list.filter(s => s.titles.length || s.through);
  const pick = y => turn(() => { year = y; group = ''; go(`/champions/${y}`); draw(); }, y < year ? 'next' : 'prev');

  const title = t => h('article', { class: 'title' + (t.rows.length > 1 ? '' : ' one') }, h('h3', {}, t.comp), podium(t.rows, t.unit, { comp: t.comp, year }));
  const field = () => h('div', { class: 'box' }, sign('find'), h('input', { id: 'find', type: 'search', placeholder: 'ابحث باسم المشارك أو الفريق', 'aria-label': 'ابحث باسم المشارك أو الفريق', value: q, oninput: e => { q = e.target.value; const at = e.target.selectionStart; draw(); const f = root.querySelector('#find'); f.focus(); f.setSelectionRange(at, at); } }));
  function found() {
    const hits = search(list, q); if (!hits.length) return h('p', { class: 'none' }, 'لا يوجد فائز بهذا الاسم في السنوات المسجلة.');
    return h('div', { class: 'people' }, hits.slice(0, 20).map(p => h('section', {}, h('h3', {}, whole(p.name)), h('ul', {}, p.wins.map(x => h('li', {}, h('b', {}, x.year), h('span', {}, x.comp), h('span', { class: 'res' }, wonAs(x))))))));
  }
  const choose = g => turn(() => { const held = stuck(root); group = g; draw(); if (held) root.querySelector('.comps + *').scrollIntoView(); near(root); });
  // هدد التحدي has no first, second and third: two cars, other winners of the final, and everyone who reached it, once each with how many birds. Beside the other competitions only the winners show.
  function hadad(s) {
    if (!s.cars?.length) return null; const who = s.qualifiers || [], all = who.reduce((n, x) => n + x.n, 0), is = (l, n) => (l || []).some(x => fold(x) === fold(n)), few = who.length > 2 && who.length < 11 ? 'مشاركين' : 'مشاركًا';
    return h('section', { class: 'hadad' }, h('header', {}, h('h2', {}, HADAD), h('p', {}, s.cars.length === 2 ? 'الفائزان بسيارتي لكزس' : 'الفائزون بسيارات لكزس')), h('ol', { class: 'cars' }, s.cars.map((n, i) => h('li', {}, lexus(i), h('div', {}, whole(n), h('small', {}, 'سيارة لكزس')), share({ car: true, names: [n], comp: HADAD, year })))),
      s.won?.length > 0 && h('div', { class: 'also' }, h('p', {}, 'فاز أيضًا في النهائي'), h('ol', {}, s.won.map(n => h('li', {}, n)))),
      all > 0 && !group && h('button', { class: 'all', onclick: () => choose(HADAD) }, `عرض المتأهلين للنهائي (${all} طيرًا)`),
      all > 0 && group && h('div', { class: 'birds' }, h('h3', {}, 'المتأهلون للنهائي'), h('p', {}, h('b', { class: 'num' }, all), ' طيرًا مع ', h('b', { class: 'num' }, who.length), ` ${few}`),
        h('ol', {}, who.map(x => h('li', { class: x.n > 1 ? 'many' : '' }, h('b', { class: 'num' }, x.n), h('div', {}, whole(x.name), h('small', {}, reached(x.n).replace(/^\d+ /, ''), is(s.cars, x.name) ? h('em', {}, 'سيارة لكزس') : is(s.won, x.name) && h('em', {}, 'فائز في النهائي'))))))));
  }
  // Before its final هدد التحدي shows who reached it. The number is the one on the card of each (المتأهل رقم), which goes on from group to group.
  // However many they become, the card keeps its height: the list rolls inside it, says how many are still below, and gives the movement back to the page at either end.
  function through(s) {
    const names = [], more = h('button', { class: 'below', hidden: true, onclick: () => reel.scrollBy({ top: reel.clientHeight * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }), reel = h('div', { class: 'reel', tabIndex: 0, role: 'region', 'aria-label': 'المتأهلون إلى نهائي هدد التحدي' }), box = h('section', { class: 'hadad' }, h('header', {}, h('h2', {}, HADAD), h('p', {}, 'المتأهلون إلى النهائي', s.last && h('small', {}, `النهائي ${dayName(s.last)} ${dayText(s.last)}`))),
      reel, more);
    reel.append(...s.through.map(g => h('div', { class: 'birds reach' }, h('h3', {}, `المجموعة ${g.group}`, h('small', {}, `${dayName(g.date)} ${dayText(g.date)}`)), h('ol', {}, g.rows.map((x, i) => { const n = nameBox('div', x.name); names.push(n); return h('li', {}, h('b', { class: 'num' + (x.no > 99 ? ' long' : '') }, h('span', {}, x.no || i + 1)), n); })))));
    const look = () => { if (!reel.clientHeight) return; rolled = reel.scrollTop; const end = reel.getBoundingClientRect().bottom, n = [...reel.querySelectorAll('li')].filter(x => x.getBoundingClientRect().bottom > end + 8).length; more.hidden = !n; if (n) more.textContent = `المزيد في الأسفل (${n})`; };
    const at = rolled; reel.addEventListener('scroll', look, { passive: true }); new ResizeObserver(() => { if (at && !reel.scrollTop && rolled === at) reel.scrollTop = at; look(); }).observe(reel); oneLine(...names); return box;
  }
  // Who stood on the podium most often, each with the cups that were won.
  function most(s) {
    const top = crowned(s).filter(x => x.all > 1).slice(0, 6); if (top.length < 2) return null; const cups = n => s.titles.flatMap(t => t.rows.filter(r => fold(r.name) === fold(n)).map(r => r.w)).sort();
    return [h('h2', { class: 'sec' }, `الأكثر تتويجًا في ${year}`), h('ol', { class: 'most' }, top.map(x => h('li', {}, h('b', { class: 'num' }, x.all), h('div', {}, whole(x.name), h('small', {}, x.gold ? `منها الأول: ${x.gold}` : 'مراكز تتويج')), h('span', { class: 'cups' }, cups(x.name).map(w => cup(w, 'mini'))))))];
  }
  function champions() {
    const s = season() || { year, titles: [] }, groups = [(s.cars?.length || s.through) && HADAD, ...GROUPS.filter(g => s.titles.some(t => t.group === g))].filter(Boolean), years = [...new Set([...list.map(x => x.year)])].sort().reverse(), any = s.titles.length || s.cars?.length;
    return [hero('champs', [lit(['أبطال', 'مرمي'], year, false), any ? h('p', {}, h('b', {}, count(s.titles.length, `t${year}`)), ' بطولة، و', h('b', {}, count(s.titles.reduce((n, t) => n + t.rows.length, 0), `p${year}`)), ' مركز تتويج') : h('p', {}, 'تظهر أسماء الأبطال هنا مع إعلان النهائيات.'),
      h('div', { class: 'years', role: 'group', 'aria-label': 'السنة' }, years.map(y => h('button', { 'aria-pressed': String(y === year), onclick: () => pick(y) }, y)))], cup(1, 'plain')),
    h('main', { class: 'wrap' }, h('div', { class: 'find over' }, field()), q.trim().length > 1 ? found() : !any ? [s.through && h('div', { class: 'found' }, through(s)), h('div', { class: 'soon-cups' }, h('div', {}, [2, 1, 3].map(w => cup(w))), h('h2', {}, +year === Math.max(...years) ? 'قريبًا' : `أبطال ${year}`), h('p', {}, +year === Math.max(...years) ? 'الكؤوس في انتظار أصحابها. يظهر كل بطل هنا فور إعلان نتيجة النهائي.' : 'لم تُسجَّل نتائج هذه السنة بعد.'))] : [
      groups.length > 1 && strip(groups, group, choose, 'نوع البطولة', 'كل البطولات'),
      h('div', { class: 'found' }, (!group || group === HADAD) && (s.through ? through(s) : hadad(s)),
      groups.filter(g => g !== HADAD && (!group || g === group)).map(g => [h('h2', { class: 'sec' }, g), h('div', { class: 'titles' }, s.titles.filter(t => t.group === g).sort((a, b) => place(a.comp) - place(b.comp)).map(title))]),
      !group && most(s))])];
  }
  // What the code on a card opens: the result as the site records it, to be compared with the card.
  function proof() {
    const x = proven(list, code), all = y => h('a', { class: 'more', href: `/champions${y ? '/' + y : ''}`, onclick: e => { e.preventDefault(); go(`/champions${y ? '/' + y : ''}`, true); } }, y ? `كل أبطال مرمي ${y}` : 'كل الأبطال');
    if (!x) return h('main', { class: 'wrap proof no' }, h('h1', {}, 'لا توجد نتيجة بهذا الرمز'), h('p', {}, 'لم نجد هذه النتيجة على الموقع الرسمي، فلا تعتمد على البطاقة التي وصلتك.'), all());
    return h('main', { class: 'wrap proof' }, h('p', { class: 'sure' }, h('i', {}), 'نتيجة رسمية من موقع مرمي'), h('section', {}, x.car ? lexus(0) : cup(x.w), h('small', {}, x.car ? x.names.length > 1 ? 'الفائزان بسيارتي لكزس' : 'الفائز بسيارة لكزس' : `المركز ${['', 'الأول', 'الثاني', 'الثالث'][x.w]}`), h('h1', { class: x.names.length > 1 ? 'two' : '' }, x.names.map(n => h('span', {}, n))), h('h2', {}, x.comp), x.mark && h('p', { class: 'mark' }, h('b', { class: 'num' }, x.mark), ' ', { s: 'ثانية', p: 'درجة' }[x.unit]), h('p', { class: 'of' }, `مرمي ${x.year}`, x.ring && h('span', {}, 'الحجل: ', h('span', { class: 'num' }, x.ring)))), h('p', {}, 'قارن الاسم والمركز والنتيجة بالبطاقة التي وصلتك.'), all(x.year));
  }
  function draw() {
    const x = root.querySelector('.chips')?.scrollLeft;
    root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: view === 'proof' ? 'champions' : view, go, logo }), !list ? bones('جارٍ التحميل') : view === 'stats' ? stats(list) : view === 'proof' ? proof() : champions(), foot()));
    if (x) root.querySelector('.chips') && (root.querySelector('.chips').scrollLeft = x);
  }
  return {
    take(x) { list = x.seasons; if (!season()) year = won().map(s => s.year).sort().at(-1) || list[0]?.year || ''; draw(); },
    show(v, y) { view = v; if (v === 'proof') { code = y; return draw(); } if (v === 'stats') again(); if (y) year = y; else if (list && v === 'champions') year = won().map(s => s.year).sort().at(-1) || year; q = ''; group = ''; draw(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!list; },
  };
}
