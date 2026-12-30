// The statistics: every competition has a colour of its own, the same on the stage, in the ring and on its card. Numbers climb and shapes grow the first time they come into sight.
import { h, gloss, count, seen } from './ui.js';
import { hero, lit } from './stage.js';
import { EN, en } from './lang.js';
import './show.js';
if (EN) globalThis.marmiWords = en;
const HADAD = 'هدد التحدي', num = n => h('span', { class: 'num' }, n.toLocaleString('en-US'));
// Competitions counted in every year since 2024, so that the years can be compared.
const SHARED = c => c === HADAD || c === 'الطلع' || /^سباق السلوقي/.test(c) || /^دعو /.test(c) && !/إنتاج محلي/.test(c);
// The order the festival gives its registration numbers in.
const ORDER = ['دعو فرخ حر', 'دعو قرناس حر', 'دعو قرناس شاهين', 'دعو فرخ جير', 'دعو قرناس جير', 'دعو فرخ جير شاهين', 'دعو قرناس جير شاهين', 'دعو فرخ حر إنتاج محلي', 'دعو فرخ إنتاج محلي - كل الفئات', 'سباق السلوقي ذكور', 'سباق السلوقي إناث', 'سباق السلوقي العربي'], rank = c => (ORDER.indexOf(c) + 1 || 99);
// Name, which registrations, its colour, what is cut from the names of its classes, and what its years count.
const ALL = [[HADAD, c => c === HADAD, 'rose', '', 'عدد الطيور المسجلة كل سنة'], ['الطلع', c => c === 'الطلع', 'gold', '', 'عدد الطيور المسجلة كل سنة'], ['الدعو المحلي', c => /^دعو /.test(c), 'blush', /^دعو /, 'مجموع الفئات السبع المشتركة كل سنة'], ['سباق السلوقي', c => /^سباق السلوقي/.test(c), 'bronze', /^سباق السلوقي /, 'عدد المشاركات كل سنة']];
const HUE = { rose: '#8a1538', gold: '#c98d26', blush: '#b84b6b', bronze: '#7a4a20' };
const sum = (reg, f = () => true) => Object.entries(reg).filter(([c]) => f(c)).reduce((n, x) => n + x[1], 0);
const NAT = [['qa', 'قطر', 'a'], ['ae', 'الإمارات', 'b'], ['rest', 'باقي الدول', 'c']];

// One show for the whole visit: the same numbers leave it where it is when the page is drawn anew.
const told = document.createElement('marmi-show');
function tale(s) {
  const nat = s.nat, rest = nat && Object.values(nat).reduce((x, y) => x + y, 0) - nat.qa - nat.ae;
  told.data = ALL.map(([title, is, hue], i) => { const items = Object.entries(s.reg).filter(([c]) => is(c)).sort((x, y) => rank(x[0]) - rank(y[0])).map(([c, n]) => [c.replace(/^(دعو|سباق السلوقي) /, ''), n]); return { title, value: items.reduce((n, x) => n + x[1], 0), items, color: HUE[hue], line: i === 0 ? nat && `قطر ${nat.qa}، الإمارات ${nat.ae}، باقي الدول ${rest}` : i === 1 ? 'طيرًا مسجلًا' : undefined }; }); return told;
}
const svg = (html, cls) => { const e = h('span', { class: cls }); e.innerHTML = html; return e; };

export function stats(list) {
  const all = [...list].filter(s => s.reg[HADAD]).sort((a, b) => a.year - b.year), now = all.at(-1), old = all.at(-2);
  if (!old) return [h('main', { class: 'wrap' }, h('p', { class: 'none' }, 'لا توجد إحصائيات كافية بعد.'))];
  // Up or down against the year before, on the same count that stands beside it.
  const change = (a, b, key) => b > 0 && h('span', { class: 'change ' + (a >= b ? 'up' : 'down') }, h('i', { 'aria-hidden': 'true' }, a >= b ? '▲' : '▼'), count(Math.abs((a / b - 1) * 100), `p${key}`, 1, '%'), h('small', {}, `عن ${old.year}`));
  const columns = (rows, key) => { const m = Math.max(...rows.map(x => x[1])); return seen(h('ol', { class: 'cols' }, rows.map(([y, n], i) => h('li', { class: i === rows.length - 1 ? 'on' : '' }, h('b', {}, count(n, `c${key}${y}`)), h('i', { style: `height:${Math.round(n / m * 170)}px;--k:${i}` }), h('span', {}, y)))), `cols${key}`); };
  const years = is => all.map(s => [s.year, sum(s.reg, c => is(c) && SHARED(c))]);
  const parts = ALL.map(([name, is, hue]) => ({ name, hue, n: sum(now.reg, is) })).filter(x => x.n), total = parts.reduce((n, x) => n + x.n, 0);

  // The whole festival in one ring. A touch on a name goes to its card.
  function ring() {
    const R = 41, L = 2 * Math.PI * R; let at = 0;
    const arcs = parts.map((x, i) => { const len = x.n / total * L, s = `<circle class="${x.hue}" cx="50" cy="50" r="${R}" style="--len:${Math.max(1, len - 1.6).toFixed(2)};--k:${i}" stroke-dashoffset="${(-at).toFixed(2)}"/>`; at += len; return s; }).join('');
    return h('section', { class: 'panel whole-year' }, h('h2', { class: 'sec' }, `مرمي ${now.year} في لمحة`), h('div', { class: 'round' }, seen(h('div', { class: 'donut' }, svg(`<svg viewBox="0 0 100 100" aria-hidden="true">${arcs}</svg>`, 'arcs'), h('p', {}, h('b', {}, count(total, 'all')), h('span', {}, 'مشاركة'))), 'donut'),
      h('ul', { class: 'keys' }, parts.map(x => h('li', { class: x.hue }, h('button', { onclick: e => e.currentTarget.closest('.board').querySelector(`.panel.${x.hue}`)?.scrollIntoView({ behavior: 'smooth' }) }, h('i'), h('span', {}, x.name), h('b', {}, count(x.n, `k${x.hue}`)), h('small', {}, count(x.n / total * 100, `s${x.hue}`, 1, '%'))))))));
  }
  const nations = () => {
    const nat = all.filter(s => s.nat).reverse(); if (!nat.length) return null; const of = s => { const t = Object.values(s.nat).reduce((x, y) => x + y, 0); return { t, qa: s.nat.qa, ae: s.nat.ae, rest: t - s.nat.qa - s.nat.ae }; };
    return h('div', {}, h('p', { class: 'sub' }, 'جنسيات المشاركين'), h('ul', { class: 'flags' }, NAT.map(([k, t, c]) => h('li', { class: c }, h('b', {}, count(of(nat[0])[k], `n${k}`)), h('span', {}, t)))),
      seen(h('ol', { class: 'stack' }, nat.map((s, i) => { const p = of(s); return h('li', { style: `--k:${i}` }, h('b', {}, s.year), h('span', { class: 'whole' }, NAT.map(([k, t, c]) => h('i', { class: c, style: `flex-grow:${p[k]}`, title: `${t}: ${p[k]}` }, p[k] / p.t > 0.12 && count(p[k], `n${s.year}${k}`)))), h('small', {}, 'باقي الدول: ', count(p.rest, `n${s.year}rest`))); })), 'nations'));
  };
  const attended = () => all.some(s => s.attend) && h('div', {}, h('p', { class: 'sub' }, 'نسبة الحضور'), h('div', { class: 'here' }, all.filter(s => s.attend).map(s => { const [x, y] = s.attend, c = x / (x + y) * 100; return h('p', {}, seen(h('b', { class: 'gauge' }, svg(`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="arc" cx="50" cy="50" r="43" style="--len:${(c * 2.7018).toFixed(1)}"/></svg>`, 'arcs'), count(c, `h${s.year}`, 1, '%')), `gauge${s.year}`), h('span', {}, `مرمي ${s.year}`), h('small', {}, 'حضر ', count(x, `x${s.year}`), ' من ', count(x + y, `y${s.year}`))); })));
  // The classes of a competition, this year in its colour and the year before behind it in a pale one.
  function classes(is, short, hue) {
    const both = Object.keys(now.reg).filter(c => is(c) && old.reg[c]).sort((x, y) => rank(x) - rank(y)), m = Math.max(...both.flatMap(c => [now.reg[c], old.reg[c]])); if (both.length < 2) return null;
    return h('div', {}, h('p', { class: 'legend' }, h('span', {}, h('i', { class: 'new' }), now.year), h('span', {}, h('i', { class: 'was' }), old.year)), seen(h('ol', { class: 'classes' }, both.map((c, i) => h('li', { style: `--k:${i}` }, h('span', { class: 'lab' }, c.replace(short, '')), [[now, 'new'], [old, 'was']].map(([s, k]) => h('span', { class: 'line' }, h('i', { class: k, style: `width:${s.reg[c] / m * 84}%` }), h('small', {}, count(s.reg[c], `l${s.year}${c}`))))))), `classes${hue}`));
  }
  const card = ([name, is, hue, short, sub]) => {
    const rows = years(is), n = sum(now.reg, is), kinds = Object.keys(now.reg).filter(is).length; if (!n) return null;
    return h('section', { class: `panel comp ${hue}` }, h('header', {}, h('h2', {}, name, gloss(name)), h('p', {}, h('b', {}, count(n, `h${hue}`)), h('span', {}, kinds > 1 ? `مشاركة في ${kinds} فئات` : n > 10 ? 'طيرًا مسجلًا' : 'طيور مسجلة'))),
      h('div', { class: 'two' }, h('div', {}, h('div', { class: 'over-years' }, h('p', { class: 'sub' }, sub), change(rows.at(-1)[1], rows.at(-2)[1], hue)), columns(rows, hue)), name === HADAD ? [nations(), attended()] : classes(is, short, hue)));
  };
  const totals = years(() => true), a = totals.at(-1)[1], b = totals.at(-2)[1];
  return [hero('stats', [lit(['المشاركات', 'في', 'مرمي'], now.year), tale(now)]),
    h('main', { class: 'wrap panels' }, ring(), ALL.map(card),
      h('section', { class: 'panel sum-up' }, h('h2', { class: 'sec' }, 'مجموع البطولات المشتركة'), h('div', { class: 'two' }, h('div', { class: 'gain' }, h('b', { class: 'num' }, a >= b ? '+' : '-', count(Math.abs((a / b - 1) * 100), 'gain', 1, '%')), h('p', {}, num(a), ` مشاركة في ${now.year}، مقابل `, num(b), ` في ${old.year}`), h('small', {}, 'هدد التحدي، والطلع، والدعو المحلي بسبع فئات، والسلوقي. النسبة على البطولات الموجودة في كل السنوات.')), h('div', {}, columns(totals, 'sum')))),
      now.note && h('p', { class: 'key' }, now.note))];
}
