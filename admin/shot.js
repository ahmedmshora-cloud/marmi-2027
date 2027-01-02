// One slide of «حصاد اليوم» as a picture, 1080 by 1920, drawn on a canvas from the slide as the page lays it out. A canvas and not a copy of the markup,
// because a phone refuses to give back a picture that was made from markup.
import { h } from './ui.js?v=20270102s';
const SIZE = [360, 640], K = 3, pictures = new Map();
const load = src => pictures.get(src) || pictures.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pictures.delete(src); no(new Error('no picture')); }; i.src = src; })).get(src);
const num = v => parseFloat(v) || 0, clear = c => /^(transparent|rgba\(.*, 0\))$/.test(c);
function path(c, x, y, w, hh, r) { r = Math.min(r, w / 2, hh / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// A box: its ground, one colour or from top to bottom, then its line. A thicker line on the side where the name begins is filled apart.
function box(c, s, x, y, w, hh, ribbon) {
  const r = num(s.borderTopLeftRadius), line = num(s.borderTopWidth), image = s.backgroundImage, side = num(s.borderRightWidth);
  if (/ad-ribbon/.test(image)) return c.drawImage(ribbon, x, y, w, hh);
  const stops = /^linear-gradient/.test(image) ? image.match(/rgba?\([^)]*\)/g) : null;
  if (stops || !clear(s.backgroundColor)) { path(c, x, y, w, hh, r); c.fillStyle = s.backgroundColor; if (stops) { const g = c.createLinearGradient(0, y, 0, y + hh); stops.forEach((t, i) => g.addColorStop(i / (stops.length - 1), t)); c.fillStyle = g; } c.fill(); }
  if (side > line + 1) { c.save(); path(c, x, y, w, hh, r); c.clip(); c.fillStyle = s.borderRightColor; c.fillRect(x + w - side, y, side, hh); c.restore(); }
  if (line) { path(c, x + line / 2, y + line / 2, w - line, hh - line, Math.max(0, r - line / 2)); c.strokeStyle = s.borderTopColor; c.lineWidth = line; c.stroke(); }
}
// The words of one piece of text, line by line as the page broke them, each line set to the width it has there.
function words(c, node, s, at) {
  const range = document.createRange(), lines = [], re = /\S+/g, t = node.data; let m;
  while ((m = re.exec(t))) { range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); const r = range.getBoundingClientRect(), l = lines.at(-1); if (!r.width) continue; if (l && Math.abs(l.top - r.top) < r.height / 2) { l.end = m.index + m[0].length; } else lines.push({ top: r.top, from: m.index, end: m.index + m[0].length }); }
  const rtl = s.direction === 'rtl'; c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; c.fillStyle = s.color; c.direction = s.direction; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  for (const l of lines) {
    range.setStart(node, l.from); range.setEnd(node, l.end); const r = range.getBoundingClientRect(), text = t.slice(l.from, l.end).replace(/\s+/g, ' '), g = c.measureText(text), up = g.fontBoundingBoxAscent, down = g.fontBoundingBoxDescent;
    c.save(); c.translate(r.left - at.left, r.top - at.top + r.height * up / (up + down)); c.scale(r.width / g.width, 1); c.textAlign = rtl ? 'right' : 'left'; c.fillText(text, rtl ? g.width : 0, 0); c.restore();
  }
}
export async function shot(section, [top, foot, sky, ribbon], n) {
  const pics = await Promise.all([top, foot, sky, ribbon].map(load)), stage = h('div', { class: 'st-stage' }, section), d = h('div', { class: 'story shot', dir: 'rtl', 'aria-hidden': 'true' }, stage); document.body.append(d);
  try {
    await Promise.all([400, 500, 700, 900].map(w => document.fonts.load(`${w} 40px Tajawal`, 'حصاد 1'))).catch(() => {}); const one = section.firstChild, room = section.clientHeight - num(getComputedStyle(section).paddingTop);
    for (let i = 0, k = 1; i < 4 && one.offsetHeight > room; i++) d.style.setProperty('--k', k = Math.max(.5, k * room / one.offsetHeight * .99));
    const cv = h('canvas', { width: SIZE[0] * K, height: SIZE[1] * K }), c = cv.getContext('2d'), [W, H] = SIZE, at = d.getBoundingClientRect(), [a, b, g] = pics, tall = i => W * i.naturalHeight / i.naturalWidth; c.scale(K, K); c.imageSmoothingQuality = 'high';
    const z = Math.max(W / g.naturalWidth, H / g.naturalHeight), w = g.naturalWidth * z, hh = g.naturalHeight * z; c.drawImage(g, (W - w) / 2, (H - hh) / 2, w, hh); c.drawImage(b, 0, H - tall(b), W, tall(b)); c.drawImage(a, 0, 0, W, tall(a));
    const walk = e => {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (e !== section) box(c, s, r.left - at.left, r.top - at.top, r.width, r.height, pics[3]);
      // The slanted frame behind the line of how many came.
      if (e.matches('.st-head')) { const q = getComputedStyle(e, '::before'), m = num(q.left), x = r.left - at.left + m, y = r.top - at.top; c.save(); c.translate(x + (r.width - 2 * m) / 2, y + r.height / 2); c.transform(1, 0, Math.tan(-16 * Math.PI / 180), 1, 0, 0); box(c, q, -(r.width - 2 * m) / 2, -r.height / 2, r.width - 2 * m, r.height); c.restore(); }
      for (const k of e.childNodes) if (k.nodeType === 3) words(c, k, s, at); else if (k.nodeType === 1) walk(k);
    };
    walk(section); const blob = await new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('no picture')), 'image/jpeg', .94)); return { blob, n };
  } finally { d.remove(); }
}
