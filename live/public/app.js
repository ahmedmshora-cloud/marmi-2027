// What makes the site feel like an application on a phone: pages that slide, a swipe from one to the next, and a list that opens from the card that was touched.
import { h, NAV } from './ui.js';
import { sign } from './art.js';
const phone = matchMedia('(max-width: 700px)'), calm = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement;
export const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const tick = () => { try { navigator.vibrate?.(8); } catch { /* not allowed */ } };
// Opens the page again on the newest version. That version is fetched whole first, and until it is here the page in hand stays as it is.
export const reopen = () => fetch(location.href, { cache: 'reload', signal: AbortSignal.timeout?.(20000) }).then(r => r.ok && r.text()).then(x => { if (!x) return false; location.reload(); return true; }).catch(() => false);
export const tab = path => path === '/' || path === '/draw' || path.startsWith('/f/') ? 0 : /^\/(champions|v\/)/.test(path) ? 3 : /^\/stats/.test(path) ? 4 : /^\/schedule/.test(path) ? 2 : /^\/live/.test(path) ? 5 : 1;

// Changes the page inside a transition where the browser has one, and plainly where it does not. `from` and `to`: a title that travels from the card to the list.
export function turn(change, way = 'fade', from, to) {
  if (!document.startViewTransition || !phone.matches || calm.matches || document.hidden) return change();
  let goal; const name = (e, n) => { if (e) e.style.viewTransitionName = n; }; name(from, 'topic'); root.dataset.way = way;
  const t = document.startViewTransition(() => { name(from, ''); change(); goal = to?.(); name(goal, 'topic'); }), end = () => { name(goal, ''); if (root.dataset.way === way) delete root.dataset.way; };
  t.ready.catch(() => {}); t.updateCallbackDone.catch(e => reportError(e)); t.finished.then(end, end);
}
// «متى دورك؟»: the search of the draw, under the thumb on every page of a phone. It leaves when the search itself is on the screen, and shrinks to its sign while somebody reads down.
export function myTurn(app, ask) {
  const b = h('button', { class: 'my-turn', 'aria-label': 'متى دورك؟ ابحث عن موعدك', onclick: () => { tick(); ask(); look(); } }, sign('find'), h('span', {}, 'متى دورك؟')); let was = 0, at = '';
  // It never lies over a field, and after a few seconds it leaves the page to the reader.
  let rest = 0; const speak = () => { b.classList.remove('small'); clearTimeout(rest); rest = setTimeout(() => b.classList.add('small'), 5000); };
  function look() { if (at !== location.pathname) { at = location.pathname; speak(); } const f = app.querySelector(':scope>div:not([hidden]) :is(.mine:not([hidden]),.find:has(#lot))')?.getBoundingClientRect(); const d = app.querySelector(':scope>div:not([hidden]) :is(.field,.one) .do')?.getBoundingClientRect(); const o = app.querySelector(':scope>div:not([hidden]) .find .box')?.getBoundingClientRect(); b.classList.toggle('off', !!d && d.bottom > 60 && d.top < innerHeight + 60 || !!f && f.bottom > 60 && f.top < innerHeight - 80 || !!o && o.bottom > innerHeight - 160 && o.top < innerHeight - 70); }
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) > 12) { if (y > was && y > 120) b.classList.add('small'); else if (y < was) speak(); was = y; } look(); }, { passive: true });
  new MutationObserver(look).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); app.append(b); look();
}
export const slide = (a, b) => a === b ? 'fade' : b > a ? 'next' : 'prev';

// A finger that moves sideways turns the page. Rows that scroll sideways themselves, fields and the edges of the screen (the phone's own "back") are left alone.
// The pages follow the order of the menu, from right to left in Arabic, so a finger that moves right brings the next one. In a page written from left to right it is the other way.
const onward = () => root.dir === 'ltr' ? -1 : 1;
const EDGE = 26, FAR = 76;
const rolls = e => { for (; e && e !== document.body; e = e.parentElement) if (e === document.activeElement || e.matches('iframe,dialog,.to-phone-offer') || e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
export function swipe(app, go) {
  let s = null; const hint = h('div', { class: 'peek', 'aria-hidden': 'true' }); document.body.append(hint);
  const page = () => app.querySelector(':scope>div:not([hidden])>.board'), free = () => { s = null; hint.className = 'peek'; drop(); };
  // A result may draw the page anew under the finger, and then the touch goes on only at the element where it began. So that element is listened to as well, and each event is taken once.
  let held = null, seen = null; const once = f => e => { if (e === seen) return; seen = e; f(e); }, each = f => { for (const x of [['touchmove', move], ['touchend', end], ['touchcancel', stop]]) f(...x); }, drop = () => { each((k, f) => held?.removeEventListener(k, f)); held = null; };
  const back = b => { if (!b) return; b.classList.add('let'); b.style.setProperty('--pull', '0px'); setTimeout(() => { b.classList.remove('drag', 'let'); b.style.removeProperty('--pull'); }, 260); };
  // The cards of the days turn by themselves under the finger. Before the first day and after the last one, the same movement goes on to the page beside.
  const ends = plan => { const x = Math.abs(plan.scrollLeft), all = plan.scrollWidth - plan.clientWidth; return { first: x < 6, last: x > all - 6 }; };
  app.addEventListener('touchstart', e => {
    if (s) { back(s.on && s.board); free(); } if (!phone.matches || e.touches.length > 1 || visualViewport?.scale > 1.05) return;
    const { clientX: x, clientY: y } = e.touches[0]; const plan = e.target.closest('.plan'), row = plan && plan.scrollWidth > plan.clientWidth + 4 ? ends(plan) : null; if (x < EDGE || x > innerWidth - EDGE || (row ? !row.first && !row.last : rolls(e.target)) || e.target.closest('nav.site,.top')) return; s = { row, x, y, t: performance.now(), dx: 0, at: tab(location.pathname) }; held = e.composedPath()[0]; each((k, f) => held.addEventListener(k, f, { passive: false }));
  }, { passive: true });
  const move = once(e => {
    if (!s) return; if (e.touches.length > 1) { back(s.on && s.board); return free(); } const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (s.row && !s.on) { if (Math.abs(dy) >= Math.abs(dx) || !(dx * onward() > 0 ? s.row.last : s.row.first)) return free(); if (e.cancelable) e.preventDefault(); }
    if (!s.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 0.7) return free(); if (Math.abs(dx) < 14) return; s.on = true; s.x += Math.sign(dx) * 14; s.board = page(); s.board?.classList.add('drag'); return; }
    if (s.row && e.cancelable) e.preventDefault();
    const now = page(); if (now !== s.board) { s.board = now; now?.classList.add('drag'); }
    s.dx = dx; const next = NAV[s.at + Math.sign(dx) * onward()]; s.next = next; s.board?.style.setProperty('--pull', `${Math.round(next ? dx * 0.55 : dx * 0.16)}px`);
    if (next) { const far = Math.abs(dx) >= FAR; if (hint.dataset.k !== next[0]) { hint.dataset.k = next[0]; hint.replaceChildren(sign(next[0]), h('b', {}, next[1])); } hint.className = `peek ${dx > 0 ? 'left' : 'right'}${far ? ' far' : ''}`; hint.style.setProperty('--on', Math.min(1, Math.abs(dx) / FAR)); if (far && !s.far) tick(); s.far = far; } else hint.className = 'peek';
  });
  const end = once(() => { if (!s) return drop(); const { on, next, dx, board, t, at } = s, fast = Math.abs(dx) > 34 && Math.abs(dx) / (performance.now() - t) > 0.45; free(); if (!on) return; if (next && (Math.abs(dx) >= FAR || fast)) go(next[2], true, () => { board?.classList.remove('drag'); board?.style.removeProperty('--pull'); }, at); else back(board); });
  const stop = once(() => { if (s) back(s.on && s.board); free(); });
  each((k, f) => app.addEventListener(k, f, { passive: false }));
}

// A short pull downwards at the top of a page asks for the newest. The golden feathers of the edition gather round the falcon while the finger moves, and turn while the answer is on its way.
const PULL = 74, FEATHERS = 14;
const inside = e => { for (; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0 || e.matches('iframe,dialog,input,textarea,nav.site,.to-phone-offer')) return true; return false; };
export function pull(app, refresh) {
  let s = null, busy = false; const words = h('span', { role: 'status' }), ring = h('i', {}, Array.from({ length: FEATHERS }, (_, i) => h('b', { style: `--a:${i * 360 / FEATHERS}deg;--i:${i / FEATHERS}` })));
  const badge = h('div', { class: 'fresh' }, h('div', {}, ring, h('img', { src: '/shield.png', alt: '' })), words); app.append(badge);
  const put = (y, k) => { app.style.setProperty('--down', `${y.toFixed(1)}px`); badge.style.setProperty('--k', k.toFixed(3)); };
  const close = () => { app.classList.add('back'); put(0, 0); badge.className = 'fresh'; setTimeout(() => { if (!s && !busy) { app.classList.remove('pulled', 'back'); app.style.removeProperty('--down'); words.textContent = ''; } }, 320); };
  const top = () => scrollY <= 0;
  // A page may draw itself anew under the finger, and then the touch goes on only at the element where it began. So that element is listened to as well, and each event is taken once.
  let held = null, seen = null; const once = f => e => { if (e === seen) return; seen = e; f(e); };
  const hold = e => { free(); held = e; for (const [k, f] of [['touchmove', move], ['touchend', end], ['touchcancel', end]]) e.addEventListener(k, f, { passive: false }); }, free = () => { for (const [k, f] of [['touchmove', move], ['touchend', end], ['touchcancel', end]]) held?.removeEventListener(k, f); held = null; };
  app.addEventListener('touchstart', e => {
    if (s?.on) close(); s = null; if (busy || !phone.matches || e.touches.length > 1 || !top() || visualViewport?.scale > 1.05 || app.querySelector('.shut:not([hidden])') || inside(e.target)) return;
    s = { x: e.touches[0].clientX, y: e.touches[0].clientY }; hold(e.composedPath()[0]);
  }, { passive: true });
  // It answers only a finger that goes down from the very top. Any other movement is left to the page and to the swipe between the pages.
  const move = once(e => {
    if (!s) return; const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.on) { if (e.touches.length > 1 || dy < 0 || Math.abs(dx) > Math.abs(dy) || !top()) { s = null; return; } if (!e.cancelable) { s = null; return; } e.preventDefault(); if (dy < 12) return; s.on = true; s.y += 12; app.classList.remove('back'); app.classList.add('pulled'); }
    if (e.cancelable) e.preventDefault(); if (e.touches.length > 1) { s = null; return close(); }
    const y = Math.max(0, e.touches[0].clientY - s.y), down = 130 * (1 - Math.exp(-y / 150)); s.ready = down >= PULL; put(down, Math.min(1, down / PULL)); badge.classList.toggle('ready', s.ready); if (s.ready && !s.told) tick(); s.told = s.ready; words.textContent = s.ready ? 'اترك للتحديث' : 'اسحب للتحديث';
  });
  const end = once(e => { free(); if (!s) return; const { on, ready } = s; s = null; if (!on) return; if (!ready || e.type === 'touchcancel') return close(); ask(); });
  async function ask() {
    if (busy) return; busy = true; app.classList.add('pulled'); void badge.offsetWidth; app.classList.add('back'); put(PULL, 1); badge.className = 'fresh ready turn'; words.textContent = 'جارٍ التحديث'; const wait = n => new Promise(ok => setTimeout(ok, n));
    const [ok] = await Promise.all([Promise.race([refresh().then(() => true, () => false), wait(9000).then(() => false)]), wait(750)]);
    badge.className = 'fresh ready ' + (ok ? 'done' : 'fail'); words.textContent = ok ? 'أحدث البيانات أمامك' : 'لا يوجد اتصال، حاول مرة أخرى'; tick(); await wait(ok ? 750 : 1600); busy = false; close();
  }
  app.addEventListener('touchmove', move, { passive: false }); app.addEventListener('touchend', end); app.addEventListener('touchcancel', end); return ask;
}
