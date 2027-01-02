// The touches of an application: figures that count to their value, a ring for every group, the welcome, the countdown to a period, and the joy of a bird that goes through.
import { h, toast } from './ui.js?v=20270102u';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- figures. The page holds the true figure all along; what runs is only painted over it.
const seen = new Map();
export function countUp(view, page) {
  const list = [];
  for (const e of view.querySelectorAll('.pg-nums dd,.hm-figures dd')) {
    const text = e.textContent, m = /^([\d,]+)(.*)$/s.exec(text); if (!m) continue;
    const to = +m[1].replaceAll(',', ''), key = `${page}|${e.parentElement.querySelector('dt')?.textContent}`, from = seen.get(key) ?? 0; seen.set(key, to);
    if (from !== to) list.push({ e, from, to, comma: m[1].includes(','), end: m[2] });
  }
  if (!list.length || calm.matches || document.hidden) return;
  const write = k => { for (const x of list) { const n = Math.round(x.from + (x.to - x.from) * k); x.e.dataset.run = (x.comma ? n.toLocaleString('en') : n) + x.end; } }, start = performance.now();
  for (const x of list) x.e.classList.add('runs'); write(0);
  const tick = at => { const k = Math.min(1, (at - start) / 900); if (k === 1 || !view.isConnected) return list.forEach(x => { x.e.classList.remove('runs'); delete x.e.dataset.run; }); write(1 - (1 - k) ** 4); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

// ---------- a ring for each group of the day, filled by what is recorded
const SVG = 'http://www.w3.org/2000/svg', part = new Map();
export function rings(list, go) {
  if (list.length < 2) return null;
  const made = list.map(x => {
    const now = x.all ? (x.all - x.left) / x.all * 100 : 0, was = part.get(x.id) ?? 0, s = document.createElementNS(SVG, 'svg'); part.set(x.id, now); s.setAttribute('viewBox', '0 0 60 60'); s.setAttribute('aria-hidden', 'true');
    const arc = c => { const o = document.createElementNS(SVG, 'circle'); for (const [k, v] of Object.entries({ cx: 30, cy: 30, r: 25, pathLength: 100, class: c })) o.setAttribute(k, v); s.append(o); return o; };
    arc('base'); const a = arc('arc'), set = v => { a.style.strokeDashoffset = 100 - v; a.style.opacity = v ? 1 : 0; }; set(calm.matches ? now : was); if (now !== was && !calm.matches) requestAnimationFrame(() => requestAnimationFrame(() => set(now)));
    return h('button', { type: 'button', class: x.left ? now ? 'some' : '' : 'full', 'aria-label': `${x.name}، ${x.left ? `مسجل ${x.all - x.left} من ${x.all}` : 'مكتملة'}`, onclick: () => go(x) }, h('span', { class: 'ring' }, s, h('b', {}, x.left ? `${Math.floor(now)}%` : '✓')), h('small', {}, x.name));
  });
  return h('div', { class: 'rings', role: 'group', 'aria-label': 'تقدم المجموعات' }, made);
}

// ---------- the clock of Qatar, whatever the device is set to
export const hourThere = (at = Date.now()) => new Date(at + 3 * 36e5).getUTCHours();
export const welcome = name => { const t = hourThere(); return [t >= 3 && t < 12 ? 'صباح الخير' : 'مساء الخير', name].filter(Boolean).join('، '); };

// The card of the last half hour before a period. `next` gives the period that is near, or nothing. It comes, runs and goes by itself: the page is not drawn again for it.
export const HALF = 30 * 6e4;
export function soonCard(next, go) {
  const box = h('div', { class: 'soon', hidden: true }); let shown = 0, clock = null;
  const look = () => {
    const x = next(Date.now()), gap = x ? x.at - Date.now() : 0; if (!x || gap <= 0 || gap > HALF) { if (!box.hidden) { box.hidden = true; box.replaceChildren(); shown = 0; } return; }
    if (shown !== x.at) { shown = x.at; clock = h('b', { class: 'soon-clock', dir: 'ltr' }); box.replaceChildren(h('button', { type: 'button', onclick: () => go(x) }, h('span', { class: 'soon-say' }, h('strong', {}, x.title), h('small', {}, x.say)), clock, h('i', { class: 'soon-bar', 'aria-hidden': 'true' }, h('i', {})))); box.hidden = false; }
    const s = Math.ceil(gap / 1000); clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; box.style.setProperty('--part', gap / HALF); box.classList.toggle('near', gap <= 5 * 6e4);
  };
  const run = () => setTimeout(() => { if (!box.isConnected) return; if (!document.hidden) look(); run(); }, 1000 - Date.now() % 1000 + 10);
  look(); run(); return box;
}

// ---------- a bird goes through
const FEATHER = '<svg viewBox="0 0 24 64"><path d="M12 2C20 12 22 28 15 46L12.600 62h-1.200L9 46C2 28 4 12 12 2z" fill="url(#ft)"/><path d="M12 8v52M12 22l6-5M12 30l7-6M12 38l5-5M12 22l-6-5M12 30l-7-6M12 38l-5-5" stroke="#8a5f17" stroke-width=".9" fill="none" opacity=".65"/></svg>';
let party = null;
export function endParty() { party?.(); party = null; }
// x: title, name, where, ring, note, share (or nothing)
export function cheer(x) {
  endParty(); let late = 0;
  const rain = h('div', { class: 'cheer-rain', 'aria-hidden': 'true' });
  if (!calm.matches) { rain.innerHTML = `<svg width="0" height="0" style="position:absolute"><linearGradient id="ft" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0c4"/><stop offset=".5" stop-color="#e0b455"/><stop offset="1" stop-color="#a87822"/></linearGradient></svg>` + Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100}%;--d:${(i * 53 % 90) / 100}s;--t:${2.4 + (i * 29 % 14) / 10}s;--r:${(i * 71 % 120) - 60}deg;--s:${0.55 + (i * 17 % 60) / 100};--w:${(i % 2 ? 1 : -1) * (18 + i * 13 % 40)}px">${FEATHER}</i>`).join(''); }
  const share = x.share && h('button', { type: 'button', class: 'btn gold', 'data-free': '', onclick: async e => { const b = e.currentTarget; clearTimeout(late); b.disabled = true; try { await x.share(); } catch (err) { console.error(err); toast('تعذر تجهيز البطاقة، جرب مرة ثانية', true); } b.disabled = false; late = setTimeout(endParty, 2500); } }, 'مشاركة البطاقة');
  const card = h('div', { class: 'cheer', role: 'status' }, h('em', {}, x.title), h('strong', {}, x.name), h('span', {}, x.where), x.ring && h('bdi', { dir: 'ltr' }, x.ring), x.note && h('small', {}, x.note), share);
  // The next touch anywhere else sends it away, and still does what it was meant for.
  const away = e => { if (!card.contains(e.target)) endParty(); }; setTimeout(() => party && document.addEventListener('pointerdown', away, { capture: true }), 250);
  document.body.append(rain, card); late = setTimeout(endParty, x.share ? 5200 : 3600);
  party = () => { clearTimeout(late); document.removeEventListener('pointerdown', away, { capture: true }); rain.remove(); card.classList.add('gone'); setTimeout(() => card.remove(), 260); };
}
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// The card as a picture, for sending. The name, the competition and the ring; never the chip or the phone.
export async function cheerPicture(x) {
  const W = 1080, H = 1350, c = h('canvas', { width: W, height: H }), g = c.getContext('2d'), at = f => new URL(`admin/img/${f}`, document.baseURI).href, [logo, bird] = await Promise.all([picture(at('marmi.png')), picture(at('falcon.webp'))]); await Promise.all([400, 700, 900].map(w => document.fonts.load(`${w} 60px Tajawal`, 'مرمي')));
  const fill = g.createLinearGradient(0, 0, W, H); fill.addColorStop(0, '#9b1a42'); fill.addColorStop(0.55, '#6c0f2c'); fill.addColorStop(1, '#380414'); g.fillStyle = fill; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 470, 40, W / 2, 470, 520); glow.addColorStop(0, '#f3d99566'); glow.addColorStop(1, '#f3d99500'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#d9b25f'; g.lineWidth = 4; g.strokeRect(38, 38, W - 76, H - 76); g.lineWidth = 1.5; g.strokeRect(52, 52, W - 104, H - 104);
  const lw = 380, lh = lw * logo.height / logo.width; g.fillStyle = '#fff'; g.beginPath(); g.roundRect((W - lw) / 2 - 34, 92, lw + 68, lh + 44, 26); g.fill(); g.drawImage(logo, (W - lw) / 2, 114, lw, lh);
  const bw = 440, bh = bw * bird.height / bird.width; g.save(); g.shadowColor = '#0008'; g.shadowBlur = 40; g.shadowOffsetY = 22; g.drawImage(bird, (W - bw) / 2, 500 - bh / 2, bw, bh); g.restore();
  g.textAlign = 'center'; g.direction = 'rtl'; const room = W - 190;
  const line = (t, y, size, weight, colour) => { let s = size; do g.font = `${weight} ${s}px Tajawal`; while (g.measureText(t).width > room && (s -= 2) > 20); g.fillStyle = colour; g.fillText(t, W / 2, y); };
  // A long name takes two lines before it becomes small.
  g.font = '900 78px Tajawal'; const words = x.name.split(' '), rows = [x.name]; if (g.measureText(x.name).width > room && words.length > 2) { let best = 1, gap = 1e9; for (let i = 1; i < words.length; i++) { const d = Math.abs(g.measureText(words.slice(0, i).join(' ')).width - g.measureText(words.slice(i).join(' ')).width); if (d < gap) { gap = d; best = i; } } rows.splice(0, 1, words.slice(0, best).join(' '), words.slice(best).join(' ')); }
  line(x.title, 792, 74, 900, '#f5d78f'); const y = rows.length > 1 ? 905 : 940; rows.forEach((t, i) => line(t, y + i * 88, 78, 900, '#fff')); line(x.where, 1082, 44, 700, '#f7e6c4');
  if (x.ring) { g.direction = 'ltr'; line(x.ring, 1150, 42, 700, '#fff'); g.direction = 'rtl'; }
  line([x.day, 'مهرجان مرمي 2027'].filter(Boolean).join(' · '), 1242, 36, 400, '#f2cfd8');
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('picture')), 'image/png'));
}
