// What makes the committee's site feel like the public one on a phone: pages that slide, a swipe to the page beside, a pull that brings the newest, and the steps for putting it on the home screen.
// It only presses the buttons the site already drew (the dock and the tabs of a competition), so an account that lacks a page lacks it here too.
import { h, button } from './ui.js?v=20270102t';
const phone = matchMedia('(max-width:860px)'), calm = matchMedia('(prefers-reduced-motion: reduce)'), page = document.documentElement;
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || /Mac/.test(UA) && navigator.maxTouchPoints > 1, DROID = /Android/.test(UA), OFFER = 'marmi-app-offer';
export const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const tick = () => { try { navigator.vibrate?.(8); } catch { /* not allowed */ } }, wait = n => new Promise(ok => setTimeout(ok, n));

// Changes the page inside a transition where the browser has one, and plainly where it does not, or where the same page is only drawn again.
let before = null;
export function turn(change, way = 'fade') {
  const first = before; before = null; const all = () => { first?.(); change(); };
  if (!way || !document.startViewTransition || !phone.matches || calm.matches || document.hidden || document.querySelector('dialog[open]')) return all();
  page.dataset.way = way; const t = document.startViewTransition(all), end = () => { if (page.dataset.way === way) delete page.dataset.way; };
  t.ready.catch(() => {}); t.updateCallbackDone.catch(e => reportError(e)); t.finished.then(end, end);
}
export const between = (list, on, to) => { const a = list.indexOf(on), b = list.indexOf(to); return a === b ? '' : a < 0 || b < 0 ? 'fade' : b > a ? 'next' : 'prev'; };

// A page may draw itself anew under the finger, and then the touch goes on only at the element where it began. So that element is listened to as well, and each event is taken once.
function follow(move, end) {
  let held = null, seen = null; const once = f => e => { if (e === seen) return; seen = e; f(e); }, on = [['touchmove', once(move)], ['touchend', once(end)], ['touchcancel', once(end)]];
  const free = () => { for (const [k, f] of on) held?.removeEventListener(k, f); held = null; };
  return { free, hold: e => { free(); held = e.composedPath()[0]; for (const [k, f] of on) held.addEventListener(k, f, { passive: false }); } };
}
const typing = () => document.activeElement?.closest?.('input, textarea, select'), zoomed = () => visualViewport?.scale > 1.05;
// The pages beside each other: the tabs of an open competition, or else the pages of the dock.
function beside(root) {
  const tabs = [...root.querySelectorAll('main>.tabs [role=tab]')], list = tabs.length ? tabs : [...root.querySelectorAll('.dock [data-p]')];
  return { list, tabs: !!tabs.length, at: list.findIndex(b => b.getAttribute(tabs.length ? 'aria-selected' : 'aria-current') === 'true') };
}

// A finger that moves sideways turns the page: to the right for the next one, as in the public site. The rows where results are entered, the sheets, the fields and whatever scrolls sideways itself are left alone, and so are the edges of the screen (the phone's own "back").
const EDGE = 26, FAR = 76;
const rolls = e => { for (; e && e !== document.body; e = e.parentElement) if (e.matches('.marks,.preview,input,select,textarea,dialog,.dock,.phone,.top') || e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false; };
function swipe(root, view) {
  let s = null; const hint = h('div', { class: 'peek', 'aria-hidden': 'true' }); root.append(hint);
  const free = () => { s = null; hint.className = 'peek'; touch.free(); }, still = () => { view.classList.remove('drag', 'let'); view.style.removeProperty('--pull'); };
  const back = () => { view.classList.add('let'); view.style.setProperty('--pull', '0px'); setTimeout(() => { if (!s) still(); }, 260); };
  const touch = follow(e => {
    if (!s) return; if (e.touches.length > 1) { const on = s.on; free(); if (on) back(); return; } const { clientX: x, clientY: y } = e.touches[0], dx = x - s.x, dy = y - s.y;
    if (!s.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 0.7) return free(); if (Math.abs(dx) < 14) return; s.on = true; s.x += Math.sign(dx) * 14; view.classList.remove('let'); view.classList.add('drag'); return; }
    if (e.cancelable) e.preventDefault(); s.dx = dx; const next = s.next = s.list[s.at + Math.sign(dx)], far = Math.abs(dx) >= FAR; view.style.setProperty('--pull', `${Math.round(dx * (next ? 0.55 : 0.16))}px`);
    if (!next) { hint.className = 'peek'; return; }
    if (s.shown !== next) { s.shown = next; hint.replaceChildren(...[next.querySelector('.ic')?.cloneNode(true), h('b', {}, next.querySelector('span:not(.ic)')?.textContent || next.textContent)].filter(Boolean)); }
    hint.className = `peek ${dx > 0 ? 'left' : 'right'}${far ? ' far' : ''}`; hint.style.setProperty('--on', Math.min(1, Math.abs(dx) / FAR)); if (far && !s.far) tick(); s.far = far;
  }, e => {
    if (!s) return touch.free(); const { on, next, dx, t, tabs } = s, fast = Math.abs(dx) > 34 && Math.abs(dx) / (performance.now() - t) > 0.45; free(); if (!on) return;
    if (e.type === 'touchcancel' || !next || !(Math.abs(dx) >= FAR || fast) || !next.isConnected) return back();
    before = still; next.click(); before = null; if (tabs) setTimeout(() => { const y = root.querySelector('main>.tabs')?.getBoundingClientRect().top - 90; if (y < 0) scrollBy({ top: y, behavior: 'instant' }); }, 60);
  });
  view.addEventListener('touchstart', e => {
    if (s) { const on = s.on; free(); if (on) back(); } const { clientX: x, clientY: y } = e.touches[0];
    if (!phone.matches || e.touches.length > 1 || zoomed() || typing() || x < EDGE || x > innerWidth - EDGE || rolls(e.target)) return;
    const b = beside(root); if (b.at < 0) return; s = { ...b, x, y, dx: 0, t: performance.now() }; touch.hold(e);
  }, { passive: true });
}

// The bar of icons, which slides under the finger by itself and never turns the page. An icon cut at the edge and an arrow over it tell that there are more; the arrow also brings them at a touch.
export function slider(icons) {
  const row = h('div', { class: 'slide' }, icons), side = way => h('button', { type: 'button', class: `more ${way < 0 ? 'on' : 'back'}`, tabIndex: -1, 'aria-hidden': 'true', onclick: () => row.scrollBy({ left: way * row.clientWidth * 0.72, behavior: calm.matches ? 'auto' : 'smooth' }) }), next = side(-1), prev = side(1);
  // In Arabic the row begins at the right, and its place counts down from zero.
  const look = () => { const at = Math.abs(row.scrollLeft), all = row.scrollWidth - row.clientWidth, on = all > 8 && at < all - 8, was = all > 8 && at > 8; next.hidden = !on; prev.hidden = !was; row.classList.toggle('more-on', on); row.classList.toggle('more-back', was); };
  row.addEventListener('scroll', look, { passive: true }); new ResizeObserver(look).observe(row);
  // The icon of the open page is always in sight.
  let shown = null; row.addEventListener('place', () => requestAnimationFrame(() => { const b = row.querySelector('[aria-current=true]'); if (!b || b === shown || !row.clientWidth) return; const first = !shown; shown = b; const r = row.getBoundingClientRect(), x = b.getBoundingClientRect(); if (x.left < r.left + 34 || x.right > r.right - 34) row.scrollBy({ left: x.left + x.width / 2 - r.left - r.width / 2, behavior: first || calm.matches ? 'auto' : 'smooth' }); look(); }));
  // Once on each phone, the row moves a little and comes back.
  let seen = '1'; try { seen = localStorage.getItem('marmi-bar-seen'); } catch { /* a private window */ }
  if (!seen && !calm.matches) setTimeout(() => { if (!row.clientWidth || row.scrollWidth < row.clientWidth + 40 || row.scrollLeft) return; try { localStorage.setItem('marmi-bar-seen', '1'); } catch { /* shown again next time */ } row.scrollTo({ left: -120, behavior: 'smooth' }); setTimeout(() => row.scrollTo({ left: 0, behavior: 'smooth' }), 750); }, 1800);
  return [row, prev, next];
}

// A short pull downwards at the top of a page asks for the newest: the work of the other devices, and the site itself. A falcon comes nearer while the finger moves, beats its wings while the answer is on its way, and flies off with it.
// A small falcon that beats its wings: one picture, whose wings bend from the shoulder to the tip, column by column, the tip a little late.
function falcon() {
  const img = h('img', { src: new URL('img/falcon.webp', import.meta.url).href, alt: '' }), W = 480, H = 330, c = h('canvas', { width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'); let on = 0, amp = 1;
  const draw = f => {
    if (!img.naturalWidth) return; const iw = img.naturalWidth, ih = img.naturalHeight, k = W * 0.86 / iw, left = iw * 0.437, right = iw * 0.563, x0 = W * 0.07, y0 = H * 0.36 + Math.sin(f + 2.6) * 8 * amp; g.clearRect(0, 0, W, H);
    for (const [from, way, size] of [[left, -1, left], [right, 1, iw - right]]) { let x = x0 + from * k, y = y0; const n = Math.round(size * k); for (let i = 0; i < n; i += 2) { const u = i / n, a = amp * 0.5 * Math.sin(f - u * 1.5) * (0.35 + u * 0.9) - 0.05, sx = Math.max(0, Math.min(iw - 3, from + way * i / k - (way < 0 ? 2 / k : 0))); x += way * 2 * Math.cos(a * 1.35); y -= 2 * Math.sin(a); g.drawImage(img, sx, 0, 2.8 / k, ih, way < 0 ? x - 1 : x - 0.4, y, 3.4, ih * k); } }
    g.drawImage(img, left - 5, 0, right - left + 10, ih, x0 + (left - 5) * k, y0, (right - left + 10) * k, ih * k);
  };
  const step = t => { draw(t * 0.0082); on = requestAnimationFrame(step); };
  return { c, fly: () => { amp = 1; if (!on) calm.matches ? draw(0) : on = requestAnimationFrame(step); }, glide: () => { amp = 0.25; }, rest: () => { cancelAnimationFrame(on); on = 0; } };
}
const PULL = 104;
function pull(root, view, refresh) {
  const bird = falcon();
  let s = null, busy = false; const words = h('span', { role: 'status' }), badge = h('div', { class: 'pull' }, h('div', {}, bird.c), words); root.append(badge);
  const put = (y, k) => { root.style.setProperty('--down', `${y.toFixed(1)}px`); badge.style.setProperty('--k', k.toFixed(3)); };
  const close = () => { root.classList.add('settle'); put(0, 0); badge.className = 'pull'; setTimeout(() => { if (!s?.on && !busy) { bird.rest(); root.classList.remove('pulled', 'settle'); root.style.removeProperty('--down'); words.textContent = ''; } }, 320); };
  const touch = follow(e => {
    if (!s) return; const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.on) { if (e.touches.length > 1 || dy < 0 || Math.abs(dx) > Math.abs(dy) || scrollY > 0 || !e.cancelable) { s = null; return; } e.preventDefault(); if (dy < 12) return; s.on = true; s.y += 12; badge.style.top = `${view.getBoundingClientRect().top}px`; root.classList.remove('settle'); root.classList.add('pulled'); bird.fly(); }
    if (e.cancelable) e.preventDefault(); if (e.touches.length > 1) { s = null; return close(); }
    const y = Math.max(0, e.touches[0].clientY - s.y), down = (PULL + 56) * (1 - Math.exp(-y / 150)); s.ready = down >= PULL; put(down, Math.min(1, down / PULL)); badge.classList.toggle('ready', s.ready); if (s.ready && !s.told) tick(); s.told = s.ready; words.textContent = s.ready ? 'اترك للتحديث' : 'اسحب للتحديث';
  }, e => { touch.free(); if (!s) return; const { on, ready } = s; s = null; if (!on) return; if (!ready || e.type === 'touchcancel') return close(); ask(); });
  const inside = e => { for (; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0 || e.matches('dialog,input,textarea,select,.dock')) return true; return false; };
  root.addEventListener('touchstart', e => {
    if (s?.on) close(); s = null; if (busy || !phone.matches || e.touches.length > 1 || scrollY > 0 || zoomed() || typing() || inside(e.target)) return;
    s = { x: e.touches[0].clientX, y: e.touches[0].clientY }; touch.hold(e);
  }, { passive: true });
  async function ask() {
    busy = true; root.classList.add('settle'); put(PULL, 1); badge.className = 'pull ready turn'; words.textContent = 'جاري التحديث';
    const [ok] = await Promise.all([Promise.race([refresh().then(() => true, () => false), wait(12000).then(() => false)]), wait(750)]);
    badge.className = `pull ready ${ok ? 'done' : 'fail'}`; bird.glide(); words.textContent = ok ? 'عندك آخر تحديث' : navigator.onLine ? 'ما اكتمل التحديث، جرب مرة ثانية' : 'ما في إنترنت'; tick(); await wait(ok ? 750 : 1800); busy = false; close();
  }
}

// ---------- the icon on the home screen
let window1 = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); window1 = e; });
const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.500M8 7l4-4 4 4M7.500 10.500H6A1.500 1.500 0 0 0 4.500 12v7A1.500 1.500 0 0 0 6 20.500h12a1.500 1.500 0 0 0 1.500-1.500v-7a1.500 1.500 0 0 0-1.500-1.500h-1.500"/></svg>';
// An iPhone gives the icon a memory of its own, so it needs the activation once. The link is made before the window opens, because the phone lets a page copy only at the touch itself.
async function steps(makeLink) {
  if (!IOS && window1) { const w = window1; window1 = null; await w.prompt(); return; }
  const text = IOS ? await makeLink() : '', key = /#/.test(text), sign = h('i', { class: 'app-sign', 'aria-hidden': 'true' }); sign.innerHTML = SHARE;
  const copy = h('button', { type: 'button', class: 'btn gold big', onclick: async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'انتسخ الرابط ✓'; } catch { field.hidden = false; field.select(); } } }, 'نسخ رابط التفعيل'), field = h('input', { type: 'text', readOnly: true, hidden: true, value: text, dir: 'ltr', 'aria-label': 'رابط التفعيل' });
  const d = h('dialog', { class: 'ask app-steps', onclose: () => d.remove() }, h('form', { method: 'dialog' }, h('h2', {}, 'إدارة مرمي على شاشة جوالك'),
    h('ol', {}, ...(IOS ? [key && h('li', {}, h('p', {}, 'انسخ رابط التفعيل. التطبيق يحتاجه مرة واحدة.'), copy, field), h('li', {}, h('p', {}, 'في سفاري اضغط ', sign, ' مشاركة. لو ما ظهرت، اضغط ', h('b', {}, '•••'), ' وبعدها «مشاركة».')), h('li', {}, h('p', {}, 'اختر «إضافة إلى الشاشة الرئيسية»، وبعدها «إضافة».')), h('li', {}, h('p', {}, key ? 'افتح التطبيق، اكتب اسمك وكلمة مرورك، والصق الرابط في خانة التفعيل.' : 'افتح التطبيق وادخل بنفس اسمك وكلمة مرورك. ما يحتاج تفعيل.'))]
      : [h('li', {}, h('p', {}, 'افتح قائمة كروم ', h('b', {}, '⋮'), ' أعلى الشاشة.')), h('li', {}, h('p', {}, 'اختر «إضافة إلى الشاشة الرئيسية»، وبعدها «تثبيت».'))])),
    h('div', { class: 'row end' }, h('button', { class: 'btn ghost', value: 'no' }, 'إغلاق'))));
  document.body.append(d); d.showModal();
}
// On the page of saving and syncing. A laptop gives the link for the phone; a phone gives the steps.
export const appCard = (makeLink, share, key = true) => !alone && h('section', { class: 'card' }, h('h2', {}, 'التطبيق على الجوال'), h('p', {}, IOS || DROID ? 'الموقع يفتح من أيقونة على شاشة جوالك، بشاشة كاملة.' : key ? 'افتح التطبيق على جوالك والصق هذا الرابط في خانة التفعيل. الرابط لك وحدك، لا ترسله لأحد.' : 'افتح عنوان الموقع على جوالك وادخل بنفس اسمك وكلمة مرورك، ومن هنا أضفه للشاشة الرئيسية.'),
  h('div', { class: 'row', 'data-free': '' }, IOS || DROID ? button('إضافة للشاشة الرئيسية', () => steps(makeLink), 'btn gold big') : button(key ? 'رابط تفعيل التطبيق' : 'إرسال عنوان الموقع', async () => share(await makeLink()), 'btn ghost')));
function offer(root, makeLink) {
  let seen = '1'; try { seen = localStorage.getItem(OFFER); } catch { /* a private window */ } if (alone || seen || !IOS && !DROID) return;
  const leave = () => { x.remove(); try { localStorage.setItem(OFFER, '1'); } catch { /* asks again next time */ } };
  const x = h('aside', { class: 'app-offer', 'aria-label': 'إضافة التطبيق' }, h('img', { src: new URL('img/app-192.png', import.meta.url).href, alt: '' }), h('p', {}, h('b', {}, 'إدارة مرمي كتطبيق'), h('span', {}, 'تفتح من أيقونة على شاشة جوالك')), h('button', { type: 'button', class: 'btn small', onclick: () => { leave(); steps(makeLink); } }, 'إضافة'), h('button', { type: 'button', class: 'no', 'aria-label': 'إغلاق', onclick: leave }, '×'));
  // Only over the first page, where nobody is entering anything.
  setTimeout(() => { if (root.querySelector('.hm-hero') && !document.querySelector('dialog[open]')) { root.append(x); root.querySelector('.dock').addEventListener('click', () => x.remove()); } }, 8000);
}
export function shell(root, view, { refresh, makeLink }) { swipe(root, view); pull(root, view, refresh); offer(root, makeLink); }
