// The card of a winner, to send on WhatsApp: a drawn background for every prize (card/*.jpg), and the words written over it on the visitor's own phone. Nothing is sent to the server.
import { h } from './ui.js';
import { sign } from './art.js';
import { linkOf } from './proof.js';
import { qr } from './qr.js';
const W = 390, H = 487.5, X = 1080 / W, C = W / 2, RED = '#8a1538', INK = '#3a0616', METAL = { 1: '#9a6716', 2: '#5f6b75', 3: '#9a5322' }, RANK = ['', 'المركز الأول', 'المركز الثاني', 'المركز الثالث'];
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// `x`: { w, car, names, comp, mark, unit, year }.
export async function card(x) {
  const c = h('canvas', { width: 1080, height: 1350, role: 'img', 'aria-label': `${x.names.join('، ')}، ${rank(x)}، ${x.comp}، مرمي ${x.year}` }), g = c.getContext('2d'), all = [rank(x), ...x.names, x.comp, x.mark, x.unit, 'امسح الرمز وتأكد من النتيجة على الموقع marmi.live مرمي 0123456789'].join(' ');
  const [back] = await Promise.all([picture(`/card/${x.car ? 'car' : x.w}.jpg`), ...[400, 700, 900].map(w => document.fonts.load(`${w} 40px Tajawal`, all))]);
  g.drawImage(back, 0, 0, 1080, 1350); g.scale(X, X);
  const text = (s, at, y, size, weight, fill, wide = W - 40, align = 'center') => { g.direction = 'rtl'; g.textAlign = align; g.font = `${weight} ${size}px Tajawal`; let m = g.measureText(s).width; if (m > wide) { g.font = `${weight} ${size * wide / m}px Tajawal`; m = wide; } if (Array.isArray(fill)) { const l = g.createLinearGradient(0, y - size * .8, 0, y + size * .15); fill.forEach((k, i) => l.addColorStop(i, k)); fill = l; } g.fillStyle = fill; g.fillText(s, at, y); return m; };
  const two = x.names.length > 1, half = text(rank(x), C, 298, 19, 900, METAL[x.car ? 1 : x.w]) / 2;
  for (const s of [-1, 1]) { const from = C + s * (half + 10), to = C + s * (half + 66), l = g.createLinearGradient(from, 0, to, 0); l.addColorStop(0, '#b98a3b'); l.addColorStop(1, '#b98a3b00'); g.fillStyle = l; g.fillRect(Math.min(from, to), 291, 56, 1.5); }
  x.names.forEach((n, i) => text(n, C, (two ? 325 : 334) + i * 26, two ? 24 : 36, 900, ['#a51c46', '#5d0c26'])); text(x.comp, C, two ? 374 : 360, 18, 700, INK);
  // The code opens this very result on the site. Every square is a whole number of dots, so a small or squeezed picture can still be read.
  const size = 98, left = 22, top = H - 18 - size, z = Math.floor(size * X / 35), edge = (size * X - z * 29) / 2, a = Math.round(left * X + edge), b = Math.round(top * X + edge); g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(left, top, size, size, 9); g.fill();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4d0a1f'; qr(linkOf(x)).forEach((r, y) => r.forEach((v, k) => v && g.fillRect(a + k * z, b + y * z, z, z))); g.restore();
  const R = W - 24; if (x.mark) {
    g.font = '900 36px Tajawal'; const m = g.measureText(x.mark).width; g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = RED; g.fillText(x.mark, R - m, top + 34); if (x.unit) text(x.unit, R - m - 8, top + 33, 19.8, 700, '#6b3d33', 90, 'right'); text('امسح الرمز وتأكد من النتيجة', R, top + 59, 15, 700, INK, 235, 'right');
  } else { text('امسح الرمز', R, top + 31, 24, 900, RED, 235, 'right'); text('وتأكد من النتيجة على الموقع', R, top + 57, 15, 700, INK, 235, 'right'); }
  text(`مرمي ${x.year}`, R, top + 87, 15, 900, RED, 120, 'right'); g.direction = 'ltr'; g.textAlign = 'left'; g.fillText('marmi.live', 132, top + 87);
  return c;
}
const rank = x => x.car ? x.names.length > 1 ? 'الفائزان بسيارتي لكزس' : 'الفائز بسيارة لكزس' : RANK[x.w];
const words = x => `🏆 ${x.names.join('، و')}\n${rank(x)} في ${x.comp}${x.mark ? `، ${x.mark}${x.unit ? ' ' + x.unit : ''}` : ''}، مرمي ${x.year}\n${linkOf(x)}`;

let box = null, turn = 0;
// The card is ready before the button is pressed, because a phone opens its list of apps only at the moment of a touch.
export async function send(x) {
  if (!box) { box = h('dialog', { class: 'send-card', 'aria-label': 'بطاقة الفائز', onclose: () => { turn++; box.replaceChildren(); }, onclick: e => { if (e.target === box) box.close(); } }); document.body.append(box); }
  const mine = ++turn, go = h('button', { class: 'go', disabled: true }, 'جارٍ تجهيز البطاقة'), place = h('div', { class: 'sheet', tabindex: '-1', autofocus: true }), note = h('p', {}), link = 'https://wa.me/?text=' + encodeURIComponent(words(x));
  box.replaceChildren(place, go, note, h('button', { class: 'shut-it', onclick: () => box.close() }, 'إغلاق')); if (!box.open) box.showModal();
  let file; try { const c = await card(x); if (mine !== turn) return; place.append(c); const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .93)); if (mine !== turn) return; file = new File([blob], `marmi-${x.year}.jpg`, { type: 'image/jpeg' }); } catch { if (mine !== turn) return; }
  go.disabled = false;
  if (file && navigator.canShare?.({ files: [file] })) { go.textContent = 'أرسل البطاقة'; note.textContent = 'اختر واتساب من القائمة التي تظهر.'; go.onclick = () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') save(file); }); return; }
  if (file) { go.textContent = 'احفظ الصورة'; go.onclick = () => save(file); note.replaceChildren(h('a', { href: link, target: '_blank', rel: 'noopener' }, 'أو أرسل النتيجة نصًا على واتساب')); return; }
  place.remove(); go.replaceWith(h('a', { class: 'go', href: link, target: '_blank', rel: 'noopener' }, 'أرسل النتيجة على واتساب'));
}
function save(file) { const u = URL.createObjectURL(file), a = h('a', { href: u, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
export const share = x => h('button', { class: 'share', 'aria-label': `شارك بطاقة ${x.names.join('، و')}`, onclick: () => send(x) }, sign('send'), 'شارك');
