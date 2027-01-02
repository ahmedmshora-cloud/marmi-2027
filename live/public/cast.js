// The page of the broadcast.
import { off } from './late.js';
import { h, foot, masthead, dayName, dayText, PERIOD } from './ui.js';
import { sign } from './art.js';
import { countdown, hero, lines, lit, opening } from './stage.js';
import { castOf, qatarDay } from './core.js';
export function casting(root, { go = () => {}, logo } = {}) {
  let v = null, plan = null, live = false, shown = '';
  // What the broadcast will show: the programme of today, or of the next day that has one.
  function next() {
    if (!plan) return null; const day = qatarDay(), days = [...new Set([...plan.races, ...plan.events].map(x => x.date))].sort(), d = days.find(x => x >= day); if (!d) return null;
    return h('section', { class: 'next' }, h('h2', {}, d === day ? 'برنامج اليوم' : 'البرنامج القادم'), h('p', {}, `${dayName(d)} ${dayText(d)}`), ['am', 'pm'].map(p => [p, lines(plan, d, p)]).filter(x => x[1].length).map(([p, xs]) => h('div', { class: 'part' }, h('h3', {}, sign(p), PERIOD[p], xs.some(x => x.come) && h('small', {}, `التواجد ${xs.find(x => x.come).come}`)), h('ul', {}, xs.map(x => h('li', {}, h('b', {}, x.t), ' ', x.g && h('span', {}, x.g), off(x)))))));
  }
  function body() {
    const c = v.on && castOf(v.link); if (!c) { const to = plan && opening(plan), wait = to && to > Date.now(); return h('div', { class: 'cast off' }, h('div', { class: 'screen' }, h('img', { src: '/shield.png', alt: '' }), h('h2', {}, 'البث لم يبدأ'), h('p', {}, 'يظهر البث هنا أول ما يبدأ.'), wait && countdown(to, true)), next()); }
    const out = h('a', { class: 'btn-cast', href: c.link, target: '_blank', rel: 'noopener' }, c.app ? `شاهد البث على ${c.app}` : 'شاهد البث');
    return h('div', { class: 'cast' }, h('div', { class: 'screen' }, h('h2', {}, h('i'), 'مباشر الآن'), c.id ? h('iframe', { src: `https://www.youtube-nocookie.com/embed/${c.id}?playsinline=1`, title: 'البث المباشر لمهرجان مرمي', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' }) : h('p', {}, 'يفتح البث في صفحة المهرجان.'), out), next());
  }
  // Drawn again only when the broadcast itself changes, so that a player that is running is not restarted.
  function draw() { shown = JSON.stringify(v); root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: 'cast', go, logo }), hero('slim', lit(['البث'], 'المباشر', false)), h('main', { class: 'wrap theatre' }, v ? body() : 'جارٍ التحميل'), foot())); }
  return {
    take(x) { v = { on: !!x.on, link: x.link || '' }; document.documentElement.classList.toggle('on-air', v.on && !!castOf(v.link)); if (!root.hidden && shown !== JSON.stringify(v)) draw(); },
    // The draw may arrive after the page: added without touching a player that is running.
    plan(x) { plan = { events: [], ...x }; if (!root.hidden && v) { const n = next(), old = root.querySelector('.next'); if (!(v.on && castOf(v.link))) draw(); else if (old) old.replaceWith(n || ''); else if (n) root.querySelector('.cast').append(n); } },
    show() { draw(); }, hide() { root.replaceChildren(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!v; },
  };
}
