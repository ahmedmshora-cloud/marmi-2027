// The scene behind the moment of victory: the sun rises over the dunes, golden sand is blown off them, whirls, and settles as the falcon of Marmi, whose eye then lights up.
import { clamp, dice, falcon, shade, sheet } from './edition.js';
const TAU = Math.PI * 2, GRAINS = 5200, DONE = 6, mix = (a, b, t) => a + (b - a) * t, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, GOLD = ['#dd8f35', '#ffcb6b', '#fff4cf'], calm = matchMedia('(prefers-reduced-motion: reduce)');
let head = null, spots = null;
// Where the engraved falcon has gold: the places the grains go to.
function read() { head = falcon(); const [c, g] = sheet(205, 300), all = []; g.drawImage(head, 0, 0, 205, 300); const d = g.getImageData(0, 0, 205, 300).data; for (let i = 0; i < 205 * 300; i++) if (d[i * 4 + 3] > 110) all.push([i % 205 / 205, Math.floor(i / 205) / 300]); const r = dice(77); spots = Array.from({ length: GRAINS }, (_, i) => { const [x, y] = all[Math.floor(r() * all.length)]; return { x: x + r() / 205, y: y + r() / 300, from: r() * 1.5 - .25, low: r(), d: (1 - y) * .9 + r() * .7, s: .7 + r() * 1.2, a: r() * TAU, w: 40 + r() * 150, v: r(), away: r() > .86, c: i < GRAINS * .4 ? 0 : i < GRAINS * .8 ? 1 : 2 }; }); }

export function sand(canvas, air) {
  if (!head) read(); let W, H, z, sky, land, gold, light, F, sun, frame = 0, began = performance.now(), odd = false, slow = false, frames = 0; const g = canvas.getContext('2d');
  function dune(g, x, y, left, right, base, lit, dark, bend) {
    for (const [e, stops] of [[right, dark], [left, lit]]) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(mix(x, e, .32), y + (base - y) * .12, mix(x, e, .6), base - (base - y) * .3, e, base); g.lineTo(e, H + 5); g.lineTo(x + bend * .4, H + 5); g.bezierCurveTo(x - bend, mix(y, H, .66), x + bend * 1.1, mix(y, H, .34), x, y); g.fillStyle = shade(g, [0, y, 0, base + (H - base) * .8], stops); g.fill(); }
    g.beginPath(); g.moveTo(left, base); g.bezierCurveTo(mix(x, left, .6), base - (base - y) * .3, mix(x, left, .32), y + (base - y) * .12, x, y); g.lineWidth = 1.3; g.strokeStyle = 'rgba(255,226,160,.55)'; g.stroke();
  }
  // What does not move is painted once for every size of the screen.
  function lay() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return false; z = slow ? 1 : Math.min(2, devicePixelRatio || 1); canvas.width = W * z; canvas.height = H * z; const box = air.getBoundingClientRect(), car = air.firstElementChild?.offsetHeight || 0, top = box.top + 4, room = Math.max(150, box.height - car * .8 - 14), h = Math.min(room, W * 1.12, 440), foot = Math.max(H * .56, top + room);
    F = { w: h * 615 / 900, h, x: W / 2 - h * 615 / 1800, y: top + (room - h) / 2 }; sun = { r: h * .42, x: W / 2, y: F.y + h * .57, low: foot + h * .3 };
    const layer = f => { const [c, l] = sheet(W * z, H * z); l.scale(z, z); f(l); return c; }, U = x => x * W / 390, V = y => foot + (y - 520) * (H - foot) / 324;
    sky = layer(l => { l.fillStyle = shade(l, [0, 0, 0, foot + 100], [[0, '#12020c'], [.38, '#3a0720'], [.7, '#86203b'], [.88, '#cf6a3b'], [1, '#f5b45c']]); l.fillRect(0, 0, W, H); const r = dice(31); l.fillStyle = '#ffeccb'; for (let i = 0; i < 130; i++) { const y = r() ** 1.5 * foot; l.globalAlpha = (.3 + r() * .6) * clamp(1.1 - y / foot); l.beginPath(); l.arc(r() * W, y, .4 + r() * 1.1, 0, TAU); l.fill(); } });
    land = layer(l => { dune(l, U(292), V(520), U(60), U(480), V(650), [[0, '#d98347'], [1, '#6b1a33']], [[0, '#5b1230'], [1, '#33061b']], 40); dune(l, U(84), V(560), U(-190), U(330), V(690), [[0, '#e79a54'], [.5, '#8a2a3c'], [1, '#3a0820']], [[0, '#560f2d'], [1, '#2a0415']], -50); dune(l, U(270), V(622), U(-60), U(560), V(750), [[0, '#c56a40'], [.45, '#571129'], [1, '#22030f']], [[0, '#3f0a22'], [1, '#18020a']], 70);
      l.fillStyle = shade(l, [0, foot - 30, 0, H], [[0, 'rgba(20,1,9,0)'], [.3, 'rgba(20,1,9,.6)'], [1, 'rgba(20,1,9,.9)']]); l.fillRect(0, foot - 30, W, H); });
    gold = layer(l => { l.shadowColor = 'rgba(255,170,70,.9)'; l.shadowBlur = 16 * z; l.globalAlpha = .85; l.drawImage(head, F.x, F.y, F.w, F.h); });
    [light] = [sheet(256, 256)].map(([c, l]) => { l.fillStyle = shade(l, [128, 128, 0, 128, 128, 128], [[0, 'rgba(255,200,120,1)'], [.4, 'rgba(255,170,90,.32)'], [1, 'rgba(255,150,70,0)']]); l.fillRect(0, 0, 256, 256); return c; }); return true;
  }
  const glow = (x, y, r, a) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a); g.drawImage(light, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  function paint(t) {
    g.setTransform(z, 0, 0, z, 0, 0); g.drawImage(sky, 0, 0, W, H); const y = mix(sun.low, sun.y, smooth(t / 3.2)), made = clamp((t - 3) / .8), hold = t - 3;
    g.fillStyle = shade(g, [sun.x, y, 0, sun.x, y, sun.r], [[0, 'rgba(255,203,120,.55)'], [.72, 'rgba(236,137,72,.42)'], [.985, 'rgba(255,190,110,.5)'], [1, 'rgba(255,190,110,0)']]); g.beginPath(); g.arc(sun.x, y, sun.r, 0, TAU); g.fill(); glow(sun.x, y, sun.r * 2, .5);
    if (t > 1.6) { g.globalAlpha = clamp((t - 1.6) / 1.6) * .62; const cy = F.y + F.h / 2; g.fillStyle = shade(g, [W / 2, cy, F.h * .14, W / 2, cy, F.h * .56], [[0, 'rgba(44,4,22,.95)'], [.7, 'rgba(44,4,22,.6)'], [1, 'rgba(44,4,22,0)']]); g.fillRect(0, F.y - F.h * .1, W, F.h * 1.2); g.globalAlpha = 1; }
    g.drawImage(land, 0, 0, W, H); g.globalCompositeOperation = 'lighter'; let was = -1;
    let nth = 0; for (const p of spots) {
      if (slow && nth++ % 2 && !p.away) continue;
      const q = clamp((t - .35 - p.d) / 1.75); if (!q) continue; if (q === 1 && made === 1 && !p.away) continue; // the engraving has taken its place
      const e = smooth(q) ** .9, up = Math.sin(q * Math.PI), turn = p.a + q * 5.2; let x = mix(p.from * W, F.x + p.x * F.w, e) + Math.cos(turn) * p.w * up, y = mix(mix(sun.low, H, .2 + p.low * .5), F.y + p.y * F.h, e) + Math.sin(turn) * p.w * .5 * up, a = .35 + .6 * e;
      if (hold > 0 && p.away) { const l = (hold * .35 + p.v) % 1, o = l ** 1.6; x -= o * (110 + p.w * .8); y -= o * (30 + p.w * .35) + Math.sin(o * 8 + p.a) * 9; a *= 1 - l; }
      if (was !== p.c) g.fillStyle = GOLD[was = p.c]; g.globalAlpha = a * (.72 + .28 * Math.sin(t * 5 + p.a * 3)) * (p.away ? 1 : 1 - made * .6); const s = p.s * (1 + up * .8); g.fillRect(x - s / 2, y - s / 2, s, s);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (made) { g.globalAlpha = made; g.drawImage(gold, 0, 0, W, H); const k = F.w / 615, x = F.x + 380 * k, y = F.y + 188 * k, wink = Math.max(0, 1 - Math.abs(t - 3.35) * 2.4); g.fillStyle = '#1b020b'; g.beginPath(); g.arc(x, y, 24 * k, 0, TAU); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x + 13 * k, y - 11 * k, 8 * k, 0, TAU); g.fill(); glow(x + 8 * k, y - 6 * k, 34 + 90 * wink, .4 * made + wink + .12 * Math.sin(t * 2)); }
    const pass = (t - 3.5) / 1.1; if (pass > 0 && pass < 1) { const [c, s] = sheet(F.w * z, F.h * z), at = mix(-.4, 1.4, smooth(pass)) * c.width; s.drawImage(head, 0, 0, c.width, c.height); s.globalCompositeOperation = 'source-in'; s.fillStyle = shade(s, [at - 60 * z, 0, at + 60 * z, 50 * z], [[0, 'rgba(255,250,225,0)'], [.5, 'rgba(255,250,225,1)'], [1, 'rgba(255,250,225,0)']]); s.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; g.drawImage(c, F.x, F.y, F.w, F.h); g.globalCompositeOperation = 'source-over'; }
  }
  const step = now => { frame = requestAnimationFrame(step); const t = (now - began) / 1000; if (t > DONE && (odd = !odd)) return; paint(Math.max(0, t));
    if (++frames === 14 && !slow && t > .7) { slow = true; lay(); } }; // an old phone gets a lighter picture rather than a slow one
  const again = () => { if (lay() && calm.matches) paint(DONE); }, size = new ResizeObserver(again); size.observe(canvas); again(); if (!calm.matches) frame = requestAnimationFrame(step);
  return { stop() { cancelAnimationFrame(frame); size.disconnect(); } };
}
