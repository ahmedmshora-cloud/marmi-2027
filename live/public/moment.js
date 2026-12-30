// The moment of victory: when the result of a final is announced, the cup and the name of the winner fill the screen of a phone. In هدد التحدي it is the Lexus, twice.
import { h, raceTitle } from './ui.js';
import { cup, lexus } from './art.js';
import { isFinal, value } from './core.js';
const KEY = 'moments', WAIT = 4000, LONG = 15 * 6e4, UNIT = { s: 'ثانية', m: '' }, phone = matchMedia('(max-width: 700px)');
const told = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, tell = k => { try { localStorage.setItem(KEY, JSON.stringify([...told(), k].slice(-80))); } catch { /* a private window */ } }, here = new Set();

// Whoever won, once it is certain: by the clock when everybody has run and the final is closed, by the committee's choice as soon as it is made.
export function winners(r) {
  if (!isFinal(r)) return []; if (r.kind === 'hadad') { const w = r.rows.filter(x => x.w === 1 || x.w === 2); return w.length === 2 || r.done ? w : []; }
  const w = r.rows.filter(x => x.w === 1); if (w.length) return w; return r.done && r.kind === 'dawo' ? r.rows.filter(x => x.place === 1 && value(x.t)) : [];
}
const id = (r, w) => `${r.id}|${w.map(x => x.name).join('|')}`;
export function said(r, w) { const many = w.length > 1, names = w.map(x => x.name).join('، و'); return r.kind === 'hadad' ? `🏆 مبروك! ${names}\n${many ? 'الفائزان بسيارتي لكزس' : 'الفائز بسيارة لكزس'} في ${raceTitle(r)}، مرمي ${r.date.slice(0, 4)}` : `🏆 مبروك! ${names}\nالمركز الأول في ${raceTitle(r)}${w[0].t ? `، ${w[0].t}` : ''}، مرمي ${r.date.slice(0, 4)}`; }

let box = null, shown = null; const line = [];
const bits = () => h('div', { class: 'bits', 'aria-hidden': 'true' }, Array.from({ length: 44 }, (_, i) => h('i', { style: `--x:${(i * 37 + 11) % 100}%;--t:${3.2 + i * 7 % 24 / 10}s;--d:${-(i * 13 % 50) / 10}s;--r:${(i * 71) % 360}deg;--w:${7 + i % 4 * 2}px;background:${['#ffdf9c', '#fff', '#e0577f', '#d9ac55'][i % 4]}` })));
export function show(r, w = winners(r)) {
  if (!w.length) return; shown = r.id; const car = r.kind === 'hadad', two = w.length > 1;
  if (!box) { box = h('dialog', { class: 'moment', 'aria-label': 'نتيجة الآن', onclose: () => { box.replaceChildren(); shown = null; setTimeout(next, 600); } }); document.body.append(box); }
  box.replaceChildren(h('div', { class: 'rays' }), bits(), h('div', { class: 'in', tabIndex: -1, autofocus: true }, h('button', { class: 'no', 'aria-label': 'إغلاق', onclick: () => box.close() }, '×'), h('p', { class: 'flash' }, 'نتيجة الآن'),
    car ? h('div', { class: 'lexus-2' + (two ? ' two' : '') }, w.map((_, i) => lexus(i))) : cup(1), h('p', { class: 'rank' }, car ? two ? 'الفائزان بسيارتي لكزس' : 'الفائز بسيارة لكزس' : 'المركز الأول'), h('div', { class: 'who' + (two ? ' two' : '') }, w.map(x => h('strong', {}, x.name))), h('p', { class: 'comp' }, raceTitle(r)), w[0].t && h('p', { class: 'mark' }, h('b', { class: 'num' }, w[0].t), r.kind === 'dawo' && h('small', {}, UNIT.s)),
    h('a', { class: 'send', href: 'https://wa.me/?text=' + encodeURIComponent(`${said(r, w)}\nhttps://marmi.live/results`), target: '_blank', rel: 'noopener' }, 'شارك الفوز على واتساب'), h('button', { class: 'shut-it', onclick: () => box.close() }, 'إغلاق')));
  if (!box.open) box.showModal(); box.scrollTop = 0;
}
// Never over somebody's typing, another window or a sleeping screen: it waits its turn.
let later = 0;
function next() {
  clearTimeout(later); if (!line.length) return; const r = line[0], w = winners(r), k = id(r, w); if (!w.length || here.has(k) || told().includes(k)) { line.shift(); return next(); }
  const busy = document.hidden || !phone.matches || document.querySelector('.shut:not([hidden])') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]:not(.moment)') || document.fullscreenElement || box?.open && shown !== r.id; if (busy) { later = setTimeout(next, 1500); return; }
  line.shift(); here.add(k); tell(k); show(r, w);
}
const last = new Map(), due = new Map();
function put(r) { const i = line.findIndex(x => x.id === r.id); if (i >= 0) line[i] = r; else line.push(r); next(); }
export const moment = {
  // A result that has just arrived. A few seconds pass first, so that a slip of the finger is corrected before anybody sees it.
  race(r) { if (!isFinal(r)) return; last.set(r.id, r); clearTimeout(due.get(r.id)); const w = winners(r), at = w.map(x => x.at).sort().at(-1); if (!w.length || r.kind !== 'dawo' && new Date(r.at) - new Date(at) > LONG) { const i = line.findIndex(x => x.id === r.id); if (i >= 0) line.splice(i, 1); return; } due.set(r.id, setTimeout(() => put(last.get(r.id)), WAIT)); },
  // Whoever opens the site within a quarter of an hour of the announcement sees it too, the newest only.
  day(races) { const x = races.filter(r => winners(r).length).map(r => [r, r.kind === 'dawo' ? r.at : winners(r).map(x => x.at).sort().at(-1)]).filter(([, at]) => Math.abs(Date.now() - new Date(at)) < LONG).sort((a, b) => a[1] < b[1] ? 1 : -1)[0]; if (x) put(x[0]); },
  clear() { line.length = 0; for (const t of due.values()) clearTimeout(t); due.clear(); if (box?.open) box.close(); },
};
