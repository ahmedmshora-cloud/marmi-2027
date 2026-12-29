// The page of the broadcast.
import { edition, h, foot, masthead } from './ui.js';
import { castOf } from './core.js';
export function casting(root, { go = () => {}, logo } = {}) {
  let v = null, live = false, shown = '';
  function body() {
    const c = v.on && castOf(v.link); if (!c) return h('div', { class: 'cast off' }, h('img', { src: '/shield.png', alt: '' }), h('h2', {}, 'البث لم يبدأ'), h('p', {}, 'يظهر البث هنا أول ما يبدأ.'));
    const out = h('a', { class: 'btn-cast', href: c.link, target: '_blank', rel: 'noopener' }, c.app ? `شاهد البث على ${c.app}` : 'شاهد البث');
    return h('div', { class: 'cast' }, h('h2', {}, h('i'), 'مباشر الآن'), c.id ? h('iframe', { src: `https://www.youtube-nocookie.com/embed/${c.id}?playsinline=1`, title: 'البث المباشر لمهرجان مرمي', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' }) : h('p', {}, 'يفتح البث في صفحة المهرجان.'), out);
  }
  // Drawn again only when the broadcast itself changes, so that a player that is running is not restarted.
  function draw() { shown = JSON.stringify(v); root.replaceChildren(h('div', { class: 'board' }, masthead({ live, on: 'cast', go, logo }), h('div', { class: 'hero' }, edition(), h('div', { class: 'wrap' }, h('h1', {}, 'البث المباشر'))), h('main', { class: 'wrap' }, v ? body() : 'جارٍ التحميل'), foot())); }
  return {
    take(x) { v = { on: !!x.on, link: x.link || '' }; document.documentElement.classList.toggle('on-air', v.on && !!castOf(v.link)); if (!root.hidden && shown !== JSON.stringify(v)) draw(); },
    show() { draw(); }, hide() { root.replaceChildren(); },
    online(x) { live = x; const s = root.querySelector('.state'); if (s) { s.className = 'state' + (x ? ' on' : ''); s.lastChild.textContent = x ? 'مباشر' : 'جارٍ الاتصال'; } },
    get ready() { return !!v; },
  };
}
