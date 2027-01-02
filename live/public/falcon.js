// The falcon of the admin site, the same picture and the same wings (admin/shell.js).
import { h } from './ui.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// A small falcon that beats its wings: one picture, whose wings bend from the shoulder to the tip, column by column, the tip a little late.
export function falcon() {
  const img = h('img', { src: '/falcon.webp', alt: '' }), W = 480, H = 330, c = h('canvas', { width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'); let on = 0, amp = 1;
  const draw = f => {
    if (!img.naturalWidth) return; const iw = img.naturalWidth, ih = img.naturalHeight, k = W * 0.86 / iw, left = iw * 0.437, right = iw * 0.563, x0 = W * 0.07, y0 = H * 0.36 + Math.sin(f + 2.6) * 8 * amp; g.clearRect(0, 0, W, H);
    for (const [from, way, size] of [[left, -1, left], [right, 1, iw - right]]) { let x = x0 + from * k, y = y0; const n = Math.round(size * k); for (let i = 0; i < n; i += 2) { const u = i / n, a = amp * 0.5 * Math.sin(f - u * 1.5) * (0.35 + u * 0.9) - 0.05, sx = Math.max(0, Math.min(iw - 3, from + way * i / k - (way < 0 ? 2 / k : 0))); x += way * 2 * Math.cos(a * 1.35); y -= 2 * Math.sin(a); g.drawImage(img, sx, 0, 2.8 / k, ih, way < 0 ? x - 1 : x - 0.4, y, 3.4, ih * k); } }
    g.drawImage(img, left - 5, 0, right - left + 10, ih, x0 + (left - 5) * k, y0, (right - left + 10) * k, ih * k);
  };
  const step = t => { draw(t * 0.0082); on = requestAnimationFrame(step); };
  return { c, fly: () => { amp = 1; if (!on) calm.matches ? draw(0) : on = requestAnimationFrame(step); }, glide: () => { amp = 0.25; }, rest: () => { cancelAnimationFrame(on); on = 0; } };
}
