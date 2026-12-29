// The drawings of the public pages: the cups, the small signs and the dunes behind every heading.
import { h } from './ui.js';
export const pic = (svg, cls = '') => { const t = document.createElement('template'); t.innerHTML = svg.trim(); const e = t.content.firstElementChild; if (cls) e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); return e; };
const METAL = { 1: ['#8f5d10', '#f3cd68', '#fff7d6', '#dca63a', '#7d4e0c', '#ffe9a6'], 2: ['#666d75', '#dfe5ea', '#ffffff', '#a4adb5', '#59616a', '#f4f7f9'], 3: ['#6d3513', '#d58f56', '#ffe0c2', '#ae6431', '#5c2b0f', '#f3bd90'] };
// One set of gradients for the whole page: they stay even when a view is hidden.
const ramp = (id, c) => `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset=".2" stop-color="${c[1]}"/><stop offset=".34" stop-color="${c[2]}"/><stop offset=".56" stop-color="${c[3]}"/><stop offset=".84" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[4]}"/></linearGradient>`;
export const metals = () => pic(`<svg width="0" height="0" style="position:absolute"><defs>${Object.entries(METAL).map(([k, c]) => ramp('m' + k, c) + `<linearGradient id="r${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${c[4]}"/><stop offset="1" stop-color="${c[0]}"/></linearGradient>`).join('')}<linearGradient id="wood" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2b0410"/><stop offset=".35" stop-color="#8a1538"/><stop offset=".6" stop-color="#5c0e27"/><stop offset="1" stop-color="#220309"/></linearGradient></defs></svg>`);
// A cup whose handles are the two wings of a falcon.
export function cup(w, cls = '') {
  const m = `url(#m${w})`, dark = METAL[w][4], light = METAL[w][5], wing = `<path d="M37 34C22 30 8 20 3 8c1 17 7 30 17 38-6-1-10-3-14-6 4 11 12 18 22 21-4 1-8 1-11 0 6 8 16 11 28 9z" fill="${m}" stroke="${dark}" stroke-width=".8"/><path d="M36 41C25 38 15 31 9 22M39 51c-8-1-15-4-21-8M43 60c-6 1-11 0-15-2" fill="none" stroke="${dark}" stroke-width="1.1" opacity=".55"/>`;
  return pic(`<svg viewBox="0 0 140 168"><ellipse cx="70" cy="162" rx="46" ry="5" fill="#000" opacity=".22"/><g>${wing}</g><g transform="matrix(-1 0 0 1 140 0)">${wing}</g>
<path d="M35 20h70c1 34-6 66-35 76C41 86 34 54 35 20z" fill="${m}"/><path d="M42 24c0 27 5 49 18 62-9-17-11-38-10-62z" fill="#fff" opacity=".45"/><path d="M95 24c1 25-3 45-13 58 14-11 19-33 18-58z" fill="${dark}" opacity=".28"/>
<ellipse cx="70" cy="20" rx="35" ry="7.5" fill="${light}"/><ellipse cx="70" cy="20.6" rx="30.5" ry="5.4" fill="url(#r${w})"/>
<path d="M63 94h14l3 22H60z" fill="${m}"/><ellipse cx="70" cy="101" rx="13" ry="5" fill="${m}"/><ellipse cx="70" cy="99.6" rx="12" ry="2.6" fill="${light}" opacity=".7"/>
<path d="M50 116h40c1 7 5 10 9 13H41c4-3 8-6 9-13z" fill="${m}"/><path d="M50 116h40l.6 2.6H49.4z" fill="${light}"/>
<path d="M39 129h62v29a3 3 0 0 1-3 3H42a3 3 0 0 1-3-3z" fill="url(#wood)"/><rect x="51" y="136" width="38" height="17" rx="2.5" fill="${m}"/><text x="70" y="150" text-anchor="middle" font-family="Tajawal" font-weight="900" font-size="16" fill="#2b0410">${w}</text>
<text x="70" y="68" text-anchor="middle" font-family="Tajawal" font-weight="900" font-size="38" fill="${dark}">${w}</text></svg>`, `cup c${w} ${cls}`);
}
const LINE = { draw: '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.500V10a2 2 0 0 0 0 4v2.500a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 16.500V14a2 2 0 0 0 0-4z"/><path d="M14 6v2m0 3v2m0 3v2"/>', live: '<path d="M4 20V11h4v9m2 0V5h4v15m2 0v-7h4v7"/>', schedule: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.500v4m7-4v4"/>', champions: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.500c0 3.5 1.5 5 4 5M16 6h3.500c0 3.5-1.5 5-4 5M12 14v4m-4 2h8"/>', stats: '<path d="M12 3.500a8.5 8.5 0 1 0 8.5 8.500H12z"/><path d="M15.5 3.800A8.5 8.5 0 0 1 20.2 8.500h-4.700z"/>', cast: '<rect x="3.5" y="6" width="17" height="12.5" rx="2"/><path d="M10.5 9.700v5l4-2.500z"/>',
  am: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.5 12H21M5.6 5.600l1.8 1.800M16.6 16.600l1.8 1.800M18.4 5.600l-1.8 1.800M7.4 16.600l-1.8 1.8"/>', pm: '<path d="M4 17h16M7 17a5 5 0 0 1 10 0M12 5v3M5.5 9.500l1.7 1.700M18.5 9.500l-1.7 1.700M8 20.500h8"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', home: '<path d="M4 11.500 12 5l8 6.500M6.5 10v9h11v-9M10 19v-5h4v5"/>', open: '<path d="m6 9.5 6 6 6-6"/>', go: '<path d="m14.5 6-6 6 6 6"/>' };
export const sign = k => pic(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${LINE[k]}</svg>`, 'sign');
// A name on one line: when its place is narrower than the name, the size follows the name's real width. Below 14 px it takes a second line instead.
const FONT = '900 100px Tajawal', ink = document.createElement('canvas').getContext('2d');
export function whole(n) {
  const e = h('strong', { style: `--w:${n.length * .62}` }, n);
  document.fonts.load(FONT, n).then(() => { ink.font = FONT; e.style.setProperty('--w', (ink.measureText(n).width / 98).toFixed(2)); });
  return h('span', { class: 'fit' }, e);
}
// First, second and third of one competition: the winner on top, and every name with the whole width for itself.
const UNIT = { s: 'ثانية', p: 'درجة' }, PLACE = ['', 'الأول', 'الثاني', 'الثالث'];
export function podium(rows, unit) {
  const first = +rows[0]?.v;
  return h('ol', { class: 'podium of' + rows.length }, rows.map(r => h('li', { class: 'p' + r.w }, cup(r.w), h('div', { class: 'name' }, h('small', {}, `المركز ${PLACE[r.w]}`), whole(r.name), r.ring && h('span', { class: 'ring' }, 'الحجل: ', h('span', { class: 'num' }, r.ring))),
    r.v && h('p', { class: 'mark' }, h('b', { class: 'num' }, r.v), h('small', {}, r.w > 1 && unit === 's' && first ? h('span', { class: 'num' }, `+${(+r.v - first).toFixed(3)}`) : UNIT[unit])))));
}
