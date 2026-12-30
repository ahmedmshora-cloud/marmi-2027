// The card of a winner, to send on WhatsApp: a drawn background for every prize (card/*.jpg), and the words written over it on the visitor's own phone. Nothing is sent to the server.
import { h } from './ui.js';
import { sign } from './art.js';
const W = 390, H = 487.5, X = 1080 / W, C = W / 2, METAL = { 1: ['#fff6d8', '#ffdf9c', '#d9ac55'], 2: ['#ffffff', '#e3e9ee', '#a4adb5'], 3: ['#fff0e2', '#f3bd90', '#c07a45'] }, RANK = ['', 'المركز الأول', 'المركز الثاني', 'المركز الثالث'];
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// `x`: { w, car, names, comp, mark, unit, year }.
export async function card(x) {
  const c = h('canvas', { width: 1080, height: 1350, role: 'img', 'aria-label': `${x.names.join('، ')}، ${rank(x)}، ${x.comp}، مرمي ${x.year}` }), g = c.getContext('2d'), metal = METAL[x.car ? 1 : x.w], all = [rank(x), ...x.names, x.comp, x.mark, x.unit, 'marmi.live مرمي 0123456789'].join(' ');
  const [back] = await Promise.all([picture(`/card/${x.car ? 'car' : x.w}.jpg`), ...[400, 700, 900].map(w => document.fonts.load(`${w} 40px Tajawal`, all))]);
  g.drawImage(back, 0, 0, 1080, 1350); g.scale(X, X); g.textAlign = 'center'; g.direction = 'rtl';
  const text = (s, y, size, weight, fill) => { const wide = W - 44; g.font = `${weight} ${size}px Tajawal`; let m = g.measureText(s).width; if (m > wide) { g.font = `${weight} ${size * wide / m}px Tajawal`; m = wide; } if (Array.isArray(fill)) { const l = g.createLinearGradient(0, y - size * .8, 0, y + size * .15); fill.forEach((k, i) => l.addColorStop(i / 2, k)); fill = l; } g.fillStyle = fill; g.fillText(s, C, y); return m; };
  const two = x.names.length > 1, half = text(rank(x), 304, 19, 700, metal[1]) / 2;
  for (const s of [-1, 1]) { const from = C + s * (half + 12), to = C + s * (half + 70), l = g.createLinearGradient(from, 0, to, 0); l.addColorStop(0, metal[1]); l.addColorStop(1, metal[1] + '00'); g.fillStyle = l; g.fillRect(Math.min(from, to), 297, 58, 1.4); }
  g.save(); g.shadowColor = 'rgba(10,0,4,.8)'; g.shadowBlur = 16; g.shadowOffsetY = 5; x.names.forEach((n, i) => text(n, (two ? 336 : 346) + i * 32, two ? 26 : 36, 900, ['#fff', metal[0], metal[2]])); g.restore();
  text(x.comp, two ? 396 : 375, 19, 700, '#fff');
  if (x.mark) {
    const big = '900 25px Tajawal', small = '400 15px Tajawal', gap = x.unit ? 9 : 0; g.font = big; const a = g.measureText(x.mark).width; g.font = small; const b = x.unit ? g.measureText(x.unit).width : 0, at = C - (a + b + gap) / 2;
    g.beginPath(); g.roundRect(at - 18, 387, a + b + gap + 36, 35, 17.5); g.fillStyle = 'rgba(255,223,156,.13)'; g.fill(); g.strokeStyle = 'rgba(255,223,156,.55)'; g.lineWidth = 1; g.stroke();
    g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = '#ffe9c4'; if (x.unit) g.fillText(x.unit, at, 411); g.font = big; g.fillStyle = '#ffd06b'; g.fillText(x.mark, at + b + gap, 413);
  }
  g.font = '900 20px Tajawal'; g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = '#ffdf9c'; g.fillText(`مرمي ${x.year}`, W - 34, 463); g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText('marmi.live', 34, 463);
  return c;
}
const rank = x => x.car ? x.names.length > 1 ? 'الفائزان بسيارتي لكزس' : 'الفائز بسيارة لكزس' : RANK[x.w];
const words = x => `🏆 ${x.names.join('، و')}\n${rank(x)} في ${x.comp}${x.mark ? `، ${x.mark}${x.unit ? ' ' + x.unit : ''}` : ''}، مرمي ${x.year}\nhttps://marmi.live/${x.live ? 'results' : `champions/${x.year}`}`;

let box = null, turn = 0;
// The card is ready before the button is pressed, because a phone opens its list of apps only at the moment of a touch.
export async function send(x) {
  if (!box) { box = h('dialog', { class: 'send-card', 'aria-label': 'بطاقة الفائز', onclose: () => { turn++; box.replaceChildren(); }, onclick: e => { if (e.target === box) box.close(); } }); document.body.append(box); }
  const mine = ++turn, go = h('button', { class: 'go', disabled: true }, 'جارٍ تجهيز البطاقة'), place = h('div', { class: 'sheet' }), note = h('p', {}), link = 'https://wa.me/?text=' + encodeURIComponent(words(x));
  box.replaceChildren(place, go, note, h('button', { class: 'shut-it', onclick: () => box.close() }, 'إغلاق')); if (!box.open) box.showModal();
  let file; try { const c = await card(x); if (mine !== turn) return; place.append(c); const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .93)); if (mine !== turn) return; file = new File([blob], `marmi-${x.year}.jpg`, { type: 'image/jpeg' }); } catch { if (mine !== turn) return; }
  go.disabled = false;
  if (file && navigator.canShare?.({ files: [file] })) { go.textContent = 'أرسل البطاقة'; note.textContent = 'اختر واتساب من القائمة التي تظهر.'; go.onclick = () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') save(file); }); return; }
  if (file) { go.textContent = 'احفظ الصورة'; go.onclick = () => save(file); note.replaceChildren(h('a', { href: link, target: '_blank', rel: 'noopener' }, 'أو أرسل النتيجة نصًا على واتساب')); return; }
  place.remove(); go.replaceWith(h('a', { class: 'go', href: link, target: '_blank', rel: 'noopener' }, 'أرسل النتيجة على واتساب'));
}
function save(file) { const u = URL.createObjectURL(file), a = h('a', { href: u, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
export const share = x => h('button', { class: 'share', 'aria-label': `شارك بطاقة ${x.names.join('، و')}`, onclick: () => send(x) }, sign('send'), 'شارك');
