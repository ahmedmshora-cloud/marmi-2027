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
  // Every name is whole and on one line. For a long one the ribbon grows wider, and the letters taller, so it stays easy to read.
  const wide = n => { g.font = '900 100px Tajawal'; return g.measureText(n).width; }, two = x.names.length > 1, long = Math.max(...x.names.map(wide)), full = long > 1000, size = Math.min(two ? 60 : 106, (full ? 79000 : 70000) / long), tall = two ? 1 : Math.min(1.3, Math.max(1, 58 / size));
  g.drawImage(ribbon, full ? 8 : 62, 816, full ? 1064 : 956, 201);
  x.names.forEach((n, i) => { g.save(); g.translate(540, (two ? 869 + i * 64 : 899) + size * tall * .3); g.scale(1, tall); text(n, 0, 0, size, 900, '#3d0818', 800); g.restore(); });
  text(x.comp, 540, 1059, 50, 500, '#f7d894'); thin(540, 60, 1090, '#d9ac55', '#d9ac5533'); thin(540, 1020, 1090, '#d9ac55', '#d9ac5533');
  // The code opens this very result on the site. Every square is a whole number of dots, so a small or squeezed picture can still be read.
  const z = 6, side = z * 37, left = 60, top = 1112; g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(left, top, side, side, 14); g.fill(); g.fillStyle = '#3a0616'; qr(linkOf(x)).forEach((r, y) => r.forEach((v, k) => v && g.fillRect(left + (k + 4) * z, top + (y + 4) * z, z, z)));
  if (x.mark) { const m = text(x.mark, 1020, 1226, 118, 900, CREAM, 520, 'right'); if (x.unit) text(x.unit, 1020 - m - 26, 1222, 48, 700, '#f7d894', 160, 'right'); text('امسح الرمز لعرض النتيجة', 1020, 1284, 38, 400, CREAM, 640, 'right'); }
  else { text('امسح الرمز', 1020, 1206, 74, 900, CREAM, 640, 'right'); text('لعرض النتيجة على الموقع', 1020, 1284, 38, 400, '#f7d894', 640, 'right'); }
  text('marmi.live', 312, 1284, 38, 900, '#f7d894', 260, 'left');
  return c;
}
// The card of a bird that qualified for the final. What never changes is in the picture, kept by the phone after the first time; the rest is written here.
// `x`: { no, names, comp, group, n, day, last, year, link }. `no`: its number among all who qualified. `last`: the day of the final, [number, month, weekday], when it is known.
export async function qualified(x) {
  const name = x.names[0], c = h('canvas', { width: 1080, height: 1350, role: 'img', 'aria-label': `${name}، ${x.no ? `المتأهل رقم ${x.no}` : 'متأهل'} إلى نهائي ${x.comp}، المجموعة ${x.group}` }), g = c.getContext('2d'), WINE = '#5a0820', GOLD = ['#fffbe6', '#ffdf92', '#d9a040'];
  const [back] = await Promise.all([picture('/card/qualified-1.webp'), ...[400, 700, 900].map(w => document.fonts.load(`${w} 40px Tajawal`, `متأهل marmi.live 0123456789 ${name}`))]);
  g.drawImage(back, 0, 0, 1080, 1350); g.direction = 'rtl';
  const text = (s, at, y, size, weight, fill, wide = 640, align = 'center') => { s = String(s); g.textAlign = align; g.font = `${weight} ${size}px Tajawal`; const m = g.measureText(s).width; if (m > wide) g.font = `${weight} ${size *= wide / m}px Tajawal`; if (Array.isArray(fill)) { const l = g.createLinearGradient(0, y - size * .75, 0, y + size * .1); fill.forEach((k, i) => l.addColorStop(i / (fill.length - 1), k)); fill = l; } g.fillStyle = fill; g.fillText(s, at, y); };
  text(`إلى نهائي ${x.comp}`, 618, 852, 50, 700, GOLD, 620);
  // A short name is on one line. A long one is broken where its two lines are closest in length, so it stays large.
  const fits = s => { g.font = '900 100px Tajawal'; return 64000 / g.measureText(s).width; }, parts = name.split(' '); let lines = [name];
  if (fits(name) < 60 && parts.length > 2) { let best = 0; for (let i = 1; i < parts.length; i++) { if (['بن', 'ال', 'آل'].includes(parts[i - 1])) continue; const two = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')], s = Math.min(...two.map(fits)); if (s > best) { best = s; lines = two; } } }
  const size = Math.min(lines.length > 1 ? 68 : 112, ...lines.map(fits)); lines.forEach((s, i) => text(s, 676, 1000 + (lines.length > 1 ? (i - .5) * size * 1.12 : 0) + size * .3, size, 900, WINE));
  g.fillStyle = '#5a082033'; g.fillRect(376, 1096, 600, 2);
  [['المجموعة', x.group, 890], ['رقم المشارك', x.n, 676], ['يوم التأهل', x.day, 462]].forEach(([k, v, at], i) => { text(k, at, 1142, 28, 700, '#94601c', 200); text(v, at, 1206, 60, 900, WINE, 176); if (i) { g.fillStyle = '#5a082033'; g.fillRect(at + 106, 1118, 2, 92); } });
  text('موعد النهائي', 184, 958, 34, 700, '#ffe2a0', 220);
  if (x.last) { text(x.last[0], 184, 1094, 142, 900, GOLD, 220); text(x.last[1], 184, 1150, 46, 900, CREAM, 220); text(x.last[2], 184, 1200, 32, 400, '#ffe2a0', 220); } else text('قريبًا', 184, 1096, 72, 900, GOLD, 220);
  text(x.no ? 'المتأهل رقم' : 'مرمي', 936, 500, 27, 700, '#ffe2a0', 122); text(x.no || x.year, 936, 578, 98, 900, GOLD, 142);
  text('marmi.live', 60, 1300, 38, 900, '#f7d894', 300, 'left'); text(`مهرجان مرمي ${x.year}`, 1020, 1300, 36, 700, CREAM, 400, 'right');
  return c;
}
// Drawn once for each bird, and only when it comes near the screen. A page drawn anew by a result gets the same picture back.
const drawn = new Map();
export function shown(x) {
  const key = JSON.stringify(x); if (drawn.has(key)) return drawn.get(key);
  const b = h('button', { class: 'pic', 'aria-label': `بطاقة ${x.names[0]}`, onclick: () => send(x) }), eye = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; eye.disconnect(); qualified(x).then(c => b.replaceChildren(c), () => { drawn.delete(key); b.textContent = x.names[0]; }); }, { rootMargin: '400px' });
  eye.observe(b); const box = h('li', {}, b, share(x)); if (drawn.size > 80) drawn.clear(); drawn.set(key, box); return box;
}
const rank = x => x.car ? x.names.length > 1 ? 'الفائزان بسيارتي لكزس' : 'الفائز بسيارة لكزس' : RANK[x.w];
const words = x => x.no !== undefined ? `🦅 ${x.names[0]}\n${x.no ? `المتأهل رقم ${x.no}` : 'متأهل'} إلى نهائي ${x.comp}، المجموعة ${x.group}، مرمي ${x.year}\n${x.link}` : `🏆 ${x.names.join('، و')}\n${rank(x)} في ${x.comp}${x.mark ? `، ${x.mark}${x.unit ? ' ' + x.unit : ''}` : ''}، مرمي ${x.year}\n${linkOf(x)}`;

let box = null, turn = 0;
// The card is ready before the button is pressed, because a phone opens its list of apps only at the moment of a touch.
export async function send(x) {
  if (!box) { box = h('dialog', { class: 'send-card', 'aria-label': 'البطاقة', onclose: () => { turn++; box.replaceChildren(); }, onclick: e => { if (e.target === box) box.close(); } }); document.body.append(box); }
  const mine = ++turn, go = h('button', { class: 'go', disabled: true }, 'جارٍ تجهيز البطاقة'), place = h('div', { class: 'sheet', tabindex: '-1', autofocus: true }), note = h('p', {}), link = 'https://wa.me/?text=' + encodeURIComponent(words(x));
  box.replaceChildren(place, go, note, h('button', { class: 'shut-it', onclick: () => box.close() }, 'إغلاق')); if (!box.open) box.showModal();
  let file; try { const c = await (x.no !== undefined ? qualified(x) : card(x)); if (mine !== turn) return; place.append(c); const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .93)); if (mine !== turn) return; file = new File([blob], `marmi-${x.year}.jpg`, { type: 'image/jpeg' }); } catch { if (mine !== turn) return; }
  go.disabled = false;
  if (file && navigator.canShare?.({ files: [file] })) { go.textContent = 'أرسل البطاقة'; note.textContent = 'اختر واتساب من القائمة التي تظهر.'; go.onclick = () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') save(file); }); return; }
  if (file) { go.textContent = 'احفظ الصورة'; go.onclick = () => save(file); note.replaceChildren(h('a', { href: link, target: '_blank', rel: 'noopener' }, 'أو أرسل النتيجة نصًا على واتساب')); return; }
  place.remove(); go.replaceWith(h('a', { class: 'go', href: link, target: '_blank', rel: 'noopener' }, 'أرسل النتيجة على واتساب'));
}
function save(file) { const u = URL.createObjectURL(file), a = h('a', { href: u, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
export const share = x => h('button', { class: 'share', 'aria-label': `شارك بطاقة ${x.names.join('، و')}`, onclick: () => send(x) }, sign('send'), 'شارك');
