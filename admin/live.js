// More touches of an application: the story of the day, the group that is running, the long press on a participant, and the shape of the page while its data opens.
import { h, toast } from './ui.js?v=20270102w';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width:860px)');

// ---------- the story of the day: slides that turn by themselves. A touch on the left goes on, on the right goes back, and a finger that stays holds it.
const STAY = 6000;
// Every slide is laid on the festival's own announcement: its flag and marks above, its dunes and its partners below, as they were drawn.
const art = n => new URL(`img/ad-${n}`, import.meta.url).href, ART = ['top.webp', 'foot.webp', 'sky.webp', 'ribbon.svg'];
const figure = x => [x.lab && h('h4', { class: 'st-lab' }, x.lab), h('b', { class: 'st-num', dir: 'ltr', 'data-n': String(x.num).length }, x.num), x.head && h('h3', { class: 'st-head' }, h('span', {}, x.head))];
const page = x => h('section', {}, h('div', { class: 'st-page' }, h('h1', {}, x.top || 'حصاد اليوم'), x.day && h('p', { class: 'st-day' }, x.day), h('h2', {}, h('span', {}, x.title)), x.part && h('p', { class: 'st-part' }, x.part), ...x.num != null ? figure(x) : [], ...x.body.filter(Boolean)));
// `send(pictures, which)`: for an account that may send the slides on, as pictures with nothing of the controls on them. Without it there is no such button.
export function story(slides, name, send) {
  for (const n of ART) new Image().src = art(n);
  let at = 0, began = 0, left = STAY, timer = 0, held = 0;
  const bars = slides.map(() => h('i', {}, h('b', {}))), stage = h('div', { class: 'st-stage', 'aria-live': 'polite' });
  const d = h('dialog', { class: 'story', 'aria-label': name }, h('div', { class: 'st-scene', 'aria-hidden': 'true' }, h('img', { class: 'st-sky', src: art('sky.webp'), alt: '' }), h('img', { class: 'st-foot', src: art('foot.webp'), alt: '' }), h('img', { class: 'st-sky-top', src: art('top.webp'), alt: '' })), h('div', { class: 'st-bars', 'aria-hidden': 'true' }, bars), h('header', {}, send && h('button', { type: 'button', class: 'st-send', onclick: () => pick() }, 'مشاركة'), h('button', { type: 'button', class: 'st-close', 'aria-label': 'إغلاق', onclick: () => d.close() }, '×')), stage,
    h('button', { type: 'button', class: 'st-side prev', 'aria-label': 'السابق' }), h('button', { type: 'button', class: 'st-side on', 'aria-label': 'التالي' }));
  // Which of them to send: the one on the screen, or the whole day. The slide waits until that is answered.
  const pick = () => {
    clearTimeout(timer); d.classList.add('held'); d.querySelector('.st-pick')?.remove(); const from = at, made = new Map(), get = i => made.get(i) || made.set(i, import('./shot.js?v=20270102w').then(m => m.shot(page(slides[i]), ART.map(art), i + 1))).get(i); get(from).catch(() => {});
    const over = () => { box.remove(); left = STAY; run(); }, one = (text, list, cls) => h('button', { type: 'button', class: cls, onclick: async e => { const all = [...box.querySelectorAll('button')]; all.forEach(b => b.disabled = true); e.target.textContent = 'لحظة…'; try { const files = []; for (const i of list) files.push(await get(i)); await send(files, list.length > 1 ? null : slides[list[0]]); } catch { toast('ما قدرنا نجهز الصور، جرب مرة ثانية', true); } if (d.open) over(); } }, text);
    const box = h('div', { class: 'st-pick', role: 'group', 'aria-label': 'مشاركة حصاد اليوم' }, h('b', {}, 'مشاركة حصاد اليوم'), one('الشاشة المفتوحة', [from], 'btn big'), slides.length > 1 && one(`كل شاشات اليوم (${slides.length})`, slides.map((_, i) => i), 'btn gold big'), h('button', { type: 'button', class: 'btn ghost', onclick: over }, 'رجوع')); d.append(box); box.querySelector('button').focus();
  };
  const run = () => { clearTimeout(timer); began = performance.now(); d.classList.remove('held'); if (!calm.matches) timer = setTimeout(() => go(at + 1), left); };
  // A slide that holds more than the room between the flag and the dunes is drawn smaller, whole.
  const fit = () => { const box = stage.firstChild, one = box?.firstChild; if (!one) return; d.style.setProperty('--k', 1); const room = box.clientHeight - parseFloat(getComputedStyle(box).paddingTop); for (let i = 0, k = 1; i < 4 && one.offsetHeight > room; i++) d.style.setProperty('--k', k = Math.max(.5, k * room / one.offsetHeight * .99)); };
  const go = n => { if (d.querySelector('.st-pick')) return; if (n >= slides.length) return d.close(); at = Math.max(0, n); left = STAY; bars.forEach((b, i) => { b.className = i < at ? 'done' : ''; if (i === at) { void b.offsetWidth; b.className = 'now'; } }); stage.replaceChildren(page(slides[at])); fit(); run(); };
  d.addEventListener('pointerdown', e => { if (d.querySelector('.st-pick') || e.target.closest('.st-close,.st-send')) return; held = performance.now(); clearTimeout(timer); left = Math.max(400, left - (held - began)); d.classList.add('held'); });
  const up = e => { if (!held) return; const long = performance.now() - held > 350, side = e.type === 'pointerup' && !long && e.target.closest?.('.st-side'); held = 0; if (side) go(at + (side.matches('.on') ? 1 : -1)); else run(); };
  d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
  // The keyboard presses a side without a pointer.
  d.addEventListener('click', e => { const side = !e.detail && e.target.closest('.st-side'); if (side) go(at + (side.matches('.on') ? 1 : -1)); });
  d.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', fit); d.addEventListener('close', () => { clearTimeout(timer); removeEventListener('resize', fit); d.remove(); }); document.body.append(d); d.showModal(); go(0); document.fonts?.ready.then(fit);
}

// ---------- the group that is running, above the bar. It opens under the finger, and never shows on the page where that group is being entered.
export function capsule(root, go) {
  const box = h('aside', { class: 'cap', hidden: true, 'aria-label': 'المجموعة الجارية' }); root.append(box); let open = false, was = '';
  const fold = () => { open = false; box.classList.remove('open'); box.querySelector('.cap-head')?.setAttribute('aria-expanded', 'false'); };
  document.addEventListener('pointerdown', e => { if (open && !box.contains(e.target)) fold(); });
  return x => {
    if (!x) { box.hidden = true; fold(); was = ''; return; }
    const done = x.all - x.left, same = was === x.id; was = x.id; if (!same) open = false;
    box.replaceChildren(h('button', { type: 'button', class: 'cap-head', 'aria-expanded': String(open), onclick: () => { if (open) return fold(); open = true; box.classList.add('open'); box.querySelector('.cap-head').setAttribute('aria-expanded', 'true'); } }, h('i', { class: 'cap-dot', 'aria-hidden': 'true' }), h('b', {}, x.name), h('span', { dir: 'ltr' }, `${done}/${x.all}`)),
      h('div', { class: 'cap-more' }, h('div', {}, h('span', { class: 'cap-bar' }, h('i', { style: `width:${done / x.all * 100}%` })), h('dl', {}, x.figures.map(([t, n]) => h('div', {}, h('dt', {}, t), h('dd', {}, n)))), h('button', { type: 'button', class: 'cap-go', 'data-free': '', onclick: () => { fold(); go(x); } }, 'فتح المجموعة'))));
    box.classList.toggle('open', open); box.hidden = false;
  };
}

// ---------- the long press. `find` tells whose row it is; what the account may not see is not offered.
const PIC = {
  call: 'M6.500 3.500 9 4l1 4-2 1.500a12 12 0 0 0 6.500 6.500L16 14l4 1 .500 2.500c0 1.700-1.300 3-3 3C10 20.500 3.500 14 3.500 6.500c0-1.700 1.300-3 3-3z', chat: 'M4 20l1.200-4A8.500 8.500 0 1 1 8.300 19L4 20zM9 9.500c0 3 2.500 5.500 5.500 5.500', card: 'M3.500 6.500a1.500 1.500 0 0 1 1.500-1.500h14a1.500 1.500 0 0 1 1.500 1.500v11a1.500 1.500 0 0 1-1.500 1.500H5a1.500 1.500 0 0 1-1.500-1.500zM8.500 11.500a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600zM5.500 15.500c.500-1.500 1.500-2.200 3-2.200s2.500.700 3 2.200M14.500 9.500h3.500M14.500 13h3.500',
};
const pic = k => { const s = h('span', { class: `hold-pic p-${k}`, 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${PIC[k]}"/></svg>`; return s; };
// The number as it is dialled, or nothing where there is none or it is hidden.
export const dial = p => { const n = String(p ?? '').split(/[/،,]/)[0].replace(/[^\d+]/g, '').replace(/^00(?=\d{9})/, '+'); return /^\d{8}$/.test(n) ? `+974${n}` : /^\+?\d{9,15}$/.test(n) ? `+${n.replace('+', '')}` : ''; };
export function holdMenu(x) {
  const n = dial(x.phone), item = (k, t, p) => h(p.href ? 'a' : 'button', { class: 'hold-item', 'data-free': '', ...p }, h('b', {}, t), pic(k));
  const d = h('dialog', { class: 'hold', onclick: e => { if (e.target === d) d.close(); } }, h('div', { class: 'hold-who' }, h('b', {}, x.name), h('span', {}, x.say)),
    h('div', { class: 'hold-list' }, n && item('call', 'اتصال', { href: `tel:${n}`, onclick: () => d.close() }), n && item('chat', 'واتساب', { href: `https://wa.me/${n.slice(1)}`, target: '_blank', rel: 'noopener', onclick: () => d.close() }), item('card', 'بطاقة المشارك', { type: 'button', onclick: () => { d.close(); x.card(); } })));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
export function longPress(root, find, show) {
  let t = 0, from = null, fired = false; const stop = () => { clearTimeout(t); t = 0; from?.classList.remove('pressing'); from = null; };
  const row = e => e.target.closest?.('.marks li, .hit, .record[data-k]'), busy = e => e.target.closest('a,input,select,textarea,.state,.again') || e.target.closest('button') && !e.target.closest('.record');
  let x0 = 0, y0 = 0;
  root.addEventListener('touchstart', e => {
    stop(); fired = false; const r = row(e); if (!r || e.touches.length > 1 || busy(e)) return; from = r; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; r.classList.add('pressing');
    t = setTimeout(() => { const x = r.isConnected && find(r); stop(); if (!x) return; fired = true; try { navigator.vibrate?.(12); } catch { /* not allowed */ } getSelection()?.removeAllRanges(); show(x); }, 480);
  }, { passive: true });
  root.addEventListener('touchmove', e => { if (t && Math.hypot(e.touches[0].clientX - x0, e.touches[0].clientY - y0) > 9) stop(); }, { passive: true });
  // The finger that opened the menu does not also press what lies under it.
  root.addEventListener('touchend', e => { stop(); if (fired) { fired = false; if (e.cancelable) e.preventDefault(); } }, { passive: false }); root.addEventListener('touchcancel', stop);
  root.addEventListener('contextmenu', e => { if (phone.matches && row(e) && !busy(e)) e.preventDefault(); });
}

// ---------- the bar becomes smaller while the page moves down, and is whole again on the way up
export function shrink(dock) {
  let last = scrollY, run = 0; addEventListener('scroll', () => {
    const y = Math.max(0, scrollY), d = y - last; last = y; if (Math.sign(d) !== Math.sign(run)) run = 0; run += d;
    if (y < 60 || run < -24 || y + innerHeight > document.documentElement.scrollHeight - 40) dock.classList.remove('small'); else if (run > 40) dock.classList.add('small');
  }, { passive: true });
  dock.addEventListener('pointerdown', () => dock.classList.remove('small'));
}

// ---------- the shape of the page, until its data is open. It stands beside the page, with a style of its own.
export function skeleton() {
  let dark = false; try { dark = localStorage.getItem('marmi-night') === '1'; } catch { /* the day look */ }
  const o = document.createElement('div'), r = o.attachShadow({ mode: 'open' }); o.className = 'skeleton'; o.setAttribute('aria-hidden', 'true');
  r.innerHTML = `<style>:host{position:fixed;inset:0;z-index:60;overflow:hidden;background:${dark ? '#120a0d' : '#f6f1ea'};transition:opacity .3s}:host(.gone){opacity:0;pointer-events:none}b{display:block;position:relative;overflow:hidden;border-radius:16px;background:${dark ? '#2a1a20' : '#e6dccf'}}b::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,#0000 20%,#ffffff${dark ? '14' : '80'} 50%,#0000 80%);animation:go 1.2s infinite}.dark b{background:#ffffff1f}.dark b::after{background:linear-gradient(100deg,#0000 20%,#ffffff2b 50%,#0000 80%)}@keyframes go{from{transform:translateX(100%)}to{transform:translateX(-100%)}}.top{height:64px;background:linear-gradient(100deg,#8a1538,#3a0516);border-bottom:3px solid #b08a45}.dark{padding:26px 16px 28px;background:linear-gradient(160deg,#8a1538,#4a0a20);display:grid;gap:14px}.r{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.in{padding:18px 16px;display:grid;gap:14px;max-width:1100px;margin:auto}@media(prefers-reduced-motion:reduce){b::after{animation:none}}</style><div class="top"></div><div class="dark"><b style="height:20px;width:38%"></b><b style="height:42px;width:64%"></b><b style="height:118px"></b><div class="r"><b style="height:58px"></b><b style="height:58px"></b><b style="height:58px"></b><b style="height:58px"></b></div></div><div class="in"><b style="height:64px"></b><b style="height:150px"></b><b style="height:150px"></b></div>`;
  document.documentElement.append(o); let gone = false; const end = () => { if (gone) return; gone = true; o.classList.add('gone'); setTimeout(() => o.remove(), 320); }; setTimeout(end, 20000); return end;
}
