// The night look. It is worked out from the site's own styles when it is asked for, rule by rule, so a page that is added or changed needs nothing here: light surfaces turn dark, dark words turn light, and the maroon and the gold stay. The sheets themselves stay white, as they are printed.
import { h } from './ui.js?v=20270102u';
const KEY = 'marmi-night', root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), known = new Map();
function rgba(text) {
  if (known.has(text)) return known.get(text); const a = /^#([\da-f]{3,8})$/i.exec(text)?.[1]; let out;
  if (a) { const x = a.length < 5 ? [...a].map(c => c + c).join('') : a; out = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)).concat(x.length > 6 ? parseInt(x.slice(6, 8), 16) / 255 : 1); }
  else if (/^rgb/i.test(text)) { const n = text.match(/[\d.]+%?/g).map(v => v.endsWith('%') ? parseFloat(v) / 100 : +v); out = [n[0], n[1], n[2], n[3] ?? 1]; }
  else { probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#010203'; probe.fillStyle = text; probe.fillRect(0, 0, 1, 1); const d = probe.getImageData(0, 0, 1, 1).data; out = [d[0], d[1], d[2], d[3] / 255]; }
  known.set(text, out); return out;
}
function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const top = Math.max(r, g, b), low = Math.min(r, g, b), l = (top + low) / 2, d = top - low; if (!d) return [0, 0, l];
  return [(top === r ? (g - b) / d + (g < b ? 6 : 0) : top === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
const say = (H, S, L, a) => `hsl(${Math.round(H)} ${Math.round(S * 100)}% ${(L * 100).toFixed(1)}%${a < 1 ? ` / ${a.toFixed(3)}` : ''})`;
const warm = H => H > 18 && H < 62, wine = H => H > 318 || H < 12;
// A surface. Gold stays gold, whatever is dark already stays, and a tint keeps a little of its colour.
const ground = text => {
  const c = rgba(text), a = c[3], [H, S, L] = hsl(c); if (!a || L <= 0.62 || a < 0.5 && L > 0.9) return text; if (warm(H) && S > 0.42 && L < 0.84) return text;
  return warm(H) || S < 0.12 ? say(345, 0.3, Math.max(0.07, 0.135 - (1 - L) * 0.9), a) : say(H, Math.min(S, 0.45), 0.17, a);
};
const ink = text => {
  const c = rgba(text), a = c[3], [H, S, L] = hsl(c); if (!a || L > 0.6) return text;
  if (S > 0.35 && wine(H)) return L < 0.16 ? '#f4e9e2' : H > 318 && H < 352 ? '#f5bccb' : '#ffaaa0'; if (S > 0.3 && H > 80 && H < 180) return '#93dfac'; if (S > 0.3 && warm(H)) return L < 0.15 ? '#f4e9e2' : '#ecc983'; if (S > 0.3 && H >= 180) return '#a9c9ff';
  return L < 0.3 ? '#f4e9e2' : '#c9b6b4';
};
const edge = text => { const c = rgba(text), a = c[3], [H, S, L] = hsl(c); return !a || L <= 0.62 || warm(H) && S > 0.42 && L < 0.8 ? text : say(345, 0.25, 0.27, a); };
const COLOUR = /#[\da-f]{3,8}\b|rgba?\([^()]*\)|hsla?\([^()]*\)|\b(?:white|black)\b/gi, VARS = /var\((--(?:bg|card|ink|mute|line|sand|mar|deep|gold))\)/g;
const which = name => name === 'color' || name === '-webkit-text-fill-color' ? ink : /^background/.test(name) ? ground : /^(border|outline)/.test(name) ? edge : null;
// The sheets, the top of the site and its bar keep their own colours.
const LEFT = /\.hit-ring|\.story|\.st-|\.cap\b|\.cap-|\.cheer|\.soon|\.hi\b|dd\.runs|\.night-b|\.tala|\.pg-nums div:first-child|\.preview|\.sheet|\.pg-paper|\.dock|\.pull|\.pg-top|\.top\b|\.slide|\.peek|\.ps-track|\.toast|marmi-edition|::view-transition/;
// Every colour is said again, also one that stays, so that the order of the rules among themselves does not change.
function translate(rules, values) {
  let out = '';
  for (const r of rules) {
    if (r instanceof CSSMediaRule || r instanceof CSSSupportsRule) { const inner = translate(r.cssRules, values); if (inner) out += `@${r instanceof CSSMediaRule ? 'media' : 'supports'} ${r.conditionText}{${inner}}`; continue; }
    if (!r.selectorText) continue; const own = [], left = LEFT.test(r.selectorText);
    const parts = r.style.cssText.split(/;(?![^(]*\))/).map(x => x.trim()).filter(Boolean).map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()]), full = v => v.replace(VARS, (_, k) => values[k] || _).replace(/url\("(?!data:|https?:)([^"]+)"\)/g, (_, u) => `url("${new URL(u, import.meta.url)}")`);
    // Gold stays gold as a whole, with the words of its own rule.
    const under = parts.find(([k]) => /^background(-color|-image)?$/.test(k)), seen = under && full(under[1]).match(COLOUR), gold = seen && !left && seen.some(c => rgba(c)[3] > 0.6 && hsl(rgba(c))[2] > 0.6 && ground(c) === c), still = left || gold;
    for (const [k, v] of parts) { const f = which(k); if (f) own.push(`${k}:${still ? full(v) : full(v).replace(COLOUR, f)}`); }
    if (gold && !parts.some(([k]) => k === 'color')) own.push('color:#2a1a1f');
    if (own.length) out += `${r.selectorText.split(/,(?![^(]*\))/).map(s => /^\s*(:root|html)/.test(s) ? s.replace(/^\s*(:root|html)/, 'html.night') : `html.night ${s.trim()}`).join(',')}{${own.join(';')}}`;
  }
  return out;
}
let sheet = null;
function make() {
  if (sheet) return; const own = [...document.styleSheets].filter(s => /\/(app|shell|past)\.css/.test(s.href || '')), values = {};
  for (const s of own) for (const r of s.cssRules) if (r.selectorText === ':root') for (const k of r.style) if (k.startsWith('--')) values[k] = r.style.getPropertyValue(k).trim();
  sheet = h('style', { id: 'night' }, `html.night{color-scheme:dark}${own.map(s => translate(s.cssRules, values)).join('')}
html.night{--bg:#120a0d;--card:#24161b;--ink:#f4e9e2;--mute:#c9b6b4;--line:#4b333b;--sand:#33222a}html.night body{background:#120a0d;color:#f4e9e2}
html.night .version,html.night .version *{color:#c9b6b4!important}html.night .pg .gmap .some{color:#3a2408}html.night .hm-kind.tala,html.night .pg .work .some .pg-no{color:#2a1a1f}
html.night .pg-logo{filter:brightness(.9)}html.night :is(.hm-hero,.pg-band){filter:brightness(.82)}html.night :is(.preview,.pg-paper) svg{filter:brightness(.92)}`);
  document.head.append(sheet);
}
function put(on) { if (on) make(); root.classList.toggle('night', on); document.querySelector('meta[name=theme-color]')?.setAttribute('content', on ? '#3a0516' : '#8a1538'); }
// The new look opens as a circle from the button.
function change(on, from) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* until the page is closed */ }
  if (!document.startViewTransition || calm.matches || document.querySelector('dialog[open]')) return put(on);
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--x', `${x}px`); root.style.setProperty('--y', `${y}px`); root.style.setProperty('--far', `${far}px`); root.dataset.way = 'night';
  const t = document.startViewTransition(() => put(on)), end = () => { delete root.dataset.way; }; t.ready.catch(() => {}); t.finished.then(end, end);
}
const MOON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="moon" d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/><path class="sun" d="M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1.100 1.100M17.300 17.300l1.100 1.100M5.600 18.400l1.100-1.100M17.300 6.700l1.100-1.100M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>';
export function nightButton() {
  put(read()); const b = h('button', { type: 'button', class: 'night-b', 'data-free': '' }), name = () => { const on = root.classList.contains('night'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'الوضع النهاري' : 'الوضع الليلي'); b.title = on ? 'الوضع النهاري' : 'الوضع الليلي'; };
  b.innerHTML = MOON; b.addEventListener('click', () => { const on = !root.classList.contains('night'); change(on, b); requestAnimationFrame(() => setTimeout(name, 60)); }); name(); return b;
}
