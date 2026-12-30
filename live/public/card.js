// The card of a winner, to send on WhatsApp: a picture for every kind (card/*.jpg), and the words written over it on the visitor's own phone. Nothing is sent to the server.
import { h } from './ui.js';
import { sign } from './art.js';
import { linkOf } from './proof.js';
import { qr } from './qr.js';
const CREAM = '#fff6e4', METAL = { 1: ['#fff0c4', '#f3cd7c', '#c48a35'], 2: ['#ffffff', '#dfe5ea', '#98a3ad'], 3: ['#ffe9d6', '#eeb285', '#b56c3a'] }, RANK = ['', 'المركز الأول', 'المركز الثاني', 'المركز الثالث'];
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// `x`: { w, car, names, comp, mark, unit, year }.
export async function card(x) {
  const c = h('canvas', { width: 1080, height: 1350, role: 'img', 'aria-label': `${x.names.join('، ')}، ${rank(x)}، ${x.comp}، مرمي ${x.year}` }), g = c.getContext('2d'), all = [rank(x), ...x.names, x.comp, x.mark, x.unit, 'امسح الرمز لعرض النتيجة marmi.live 0123456789'].join(' ');
  const [back, ribbon, medal] = await Promise.all([picture(`/card/${x.car ? 'lexus' : /سلوقي/.test(x.comp) ? `cup-${x.w}` : 'falcon'}.jpg`), picture('/card/ribbon.webp'), x.car ? null : picture(`/card/medal-${x.w}.webp`), ...[400, 700, 900].map(w => document.fonts.load(`${w} 40px Tajawal`, all))]);
  g.drawImage(back, 0, 0, 1080, 1350);
  const shade = (box, colours) => { const l = g.createLinearGradient(...box); colours.forEach((k, i) => l.addColorStop(i / (colours.length - 1), k)); return l; }, thin = (from, to, y, ...k) => { g.fillStyle = shade([from, 0, to, 0], k); g.fillRect(Math.min(from, to), y - 1, Math.abs(to - from), 2); };
  // A long name grows smaller until it fits its line; nothing of it is cut.
  const text = (s, at, y, size, weight, fill, wide = 960, align = 'center') => { g.direction = 'rtl'; g.textAlign = align; g.font = `${weight} ${size}px Tajawal`; let m = g.measureText(s).width; if (m > wide) { size *= wide / m; g.font = `${weight} ${size}px Tajawal`; m = wide; } g.fillStyle = Array.isArray(fill) ? shade([0, y - size * .75, 0, y + size * .1], fill) : fill; g.fillText(s, at, y); return m; };
  g.direction = 'ltr'; const year = text(String(x.year), 202, 212, 38, 900, '#ffdf9c') / 2; thin(202 - year - 22, 60, 198, '#d9ac55', '#d9ac5500'); thin(202 + year + 22, 344, 198, '#d9ac55', '#d9ac5500');
  // The place, with the medal of its number beside it. Two cars have no order between them, so theirs has none.
  if (medal) { g.drawImage(medal, 628, 632); text(rank(x), 604, 751, 78, 900, METAL[x.w], 380, 'right'); thin(421, 620, 794, '#d9ac55', '#d9ac5500'); thin(421, 222, 794, '#d9ac55', '#d9ac5500'); }
  else text(rank(x), 540, 789, 66, 900, METAL[1]);
  // The name on the ribbon. One that would be too small on one line is written on two, and «آل» and «بن» stay with the word after them.
  const wide = n => { g.font = '900 100px Tajawal'; return g.measureText(n).width; }, halves = n => { const p = n.split(' '); return p.slice(1).map((_, i) => [p.slice(0, i + 1).join(' '), p.slice(i + 1).join(' ')]).filter(([a]) => !/(^| )(ال|آل|بن|بنت|ابو|أبو|عبد)$/.test(a)).sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0] || [n]; };
  g.drawImage(ribbon, 62, 816); const lines = x.names.length === 1 && wide(x.names[0]) > 1200 ? halves(x.names[0]) : x.names, two = lines.length > 1, size = Math.min(two ? 62 : 106, ...lines.map(n => 70000 / wide(n)));
  lines.forEach((n, i) => text(n, 540, (two ? 869 + i * 64 : 899) + size * .3, size, 900, '#3d0818', 700));
  text(x.comp, 540, 1059, 50, 500, '#f7d894'); thin(540, 60, 1090, '#d9ac55', '#d9ac5533'); thin(540, 1020, 1090, '#d9ac55', '#d9ac5533');
  // The code opens this very result on the site. Every square is a whole number of dots, so a small or squeezed picture can still be read.
  const z = 6, side = z * 37, left = 60, top = 1112; g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(left, top, side, side, 14); g.fill(); g.fillStyle = '#3a0616'; qr(linkOf(x)).forEach((r, y) => r.forEach((v, k) => v && g.fillRect(left + (k + 4) * z, top + (y + 4) * z, z, z)));
  if (x.mark) { const m = text(x.mark, 1020, 1226, 118, 900, CREAM, 520, 'right'); if (x.unit) text(x.unit, 1020 - m - 26, 1222, 48, 700, '#f7d894', 160, 'right'); text('امسح الرمز لعرض النتيجة', 1020, 1284, 38, 400, CREAM, 640, 'right'); }
  else { text('امسح الرمز', 1020, 1206, 74, 900, CREAM, 640, 'right'); text('لعرض النتيجة على الموقع', 1020, 1284, 38, 400, '#f7d894', 640, 'right'); }
  text('marmi.live', 312, 1284, 38, 900, '#f7d894', 260, 'left');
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
