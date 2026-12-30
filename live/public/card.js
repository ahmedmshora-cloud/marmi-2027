// The card of a winner, to send on WhatsApp: a drawn background for every prize (card/*.jpg), and the words written over it on the visitor's own phone. Nothing is sent to the server.
import { h } from './ui.js';
import { sign } from './art.js';
import { linkOf } from './proof.js';
import { qr } from './qr.js';
const W = 390, H = 487.5, X = 1080 / W, C = W / 2, RED = '#8a1538', INK = '#3a0616', METAL = { 1: ['#fff6d8', '#ffdf9c', '#d9ac55'], 2: ['#ffffff', '#e3e9ee', '#a4adb5'], 3: ['#fff0e2', '#f3bd90', '#c07a45'] }, RANK = ['', 'المركز الأول', 'المركز الثاني', 'المركز الثالث'];
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// `x`: { w, car, names, comp, mark, unit, year }.
export async function card(x) {
  const c = h('canvas', { width: 1080, height: 1350, role: 'img', 'aria-label': `${x.names.join('، ')}، ${rank(x)}، ${x.comp}، مرمي ${x.year}` }), g = c.getContext('2d'), all = [rank(x), ...x.names, x.comp, x.mark, x.unit, 'امسح الرمز وتأكد من النتيجة على الموقع مرمي 0123456789'].join(' ');
  const [back] = await Promise.all([picture(`/card/${x.car ? 'car' : x.w}.jpg`), ...[400, 700, 900].map(w => document.fonts.load(`${w} 40px Tajawal`, all))]);
  g.drawImage(back, 0, 0, 1080, 1350); g.scale(X, X);
  const text = (s, at, y, size, weight, fill, wide = W - 40, align = 'center') => { g.direction = 'rtl'; g.textAlign = align; g.font = `${weight} ${size}px Tajawal`; let m = g.measureText(s).width; if (m > wide) { g.font = `${weight} ${size * wide / m}px Tajawal`; m = wide; } g.fillStyle = Array.isArray(fill) ? shade([0, y - size * .8, 0, y + size * .15], fill) : fill; g.fillText(s, at, y); return m; };
  const shade = (box, colours) => { const l = g.createLinearGradient(...box); colours.forEach((k, i) => l.addColorStop(i / 2, k)); return l; }, metal = METAL[x.car ? 1 : x.w], two = x.names.length > 1;
  // The rank on a plate of its metal, and under it the name.
  g.font = '900 17px Tajawal'; const half = g.measureText(rank(x)).width / 2 + 23; g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20; g.shadowOffsetY = 5; g.fillStyle = shade([0, 268, 0, 296], metal); g.beginPath(); for (const [k, y] of [[-half, 268], [half, 268], [half + 13, 282], [half, 296], [-half, 296], [-half - 13, 282]]) g.lineTo(C + k, y); g.closePath(); g.fill(); g.restore(); text(rank(x), C, 288, 17, 900, INK);
  g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 14; g.shadowOffsetY = 4; x.names.forEach((n, i) => text(n, C, (two ? 322 : 333) + i * 27, two ? 24 : 36, 900, ['#fff', metal[0], metal[2]])); g.restore(); text(x.comp, C, two ? 372 : 361, 18, 700, '#fbe6cf');
  // The code opens this very result on the site. Every square is a whole number of dots, so a small or squeezed picture can still be read.
  const size = 90, top = 383, z = Math.floor(size * X / 35), edge = (size * X - z * 29) / 2, a = Math.round(19 * X + edge), b = Math.round(top * X + edge), R = W - 32;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK; qr(linkOf(x)).forEach((r, y) => r.forEach((v, k) => v && g.fillRect(a + k * z, b + y * z, z, z))); g.restore();
  if (x.mark) {
    g.font = '900 33px Tajawal'; const m = g.measureText(x.mark).width; g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = RED; g.fillText(x.mark, R - m, 419); if (x.unit) text(x.unit, R - m - 8, 418, 18, 700, '#6b3d33', 90, 'right'); text('امسح الرمز وتأكد من النتيجة', R, 441, 14.5, 700, INK, 235, 'right');
  } else { text('امسح الرمز', R, 414, 23, 900, RED, 235, 'right'); text('وتأكد من النتيجة على الموقع', R, 438, 15, 700, INK, 235, 'right'); }
  text(`مرمي ${x.year}`, R, 462, 15, 900, RED, 120, 'right');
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
