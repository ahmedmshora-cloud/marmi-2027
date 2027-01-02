// The news of the public pages: a moving line at the foot of a wide screen, and on a phone a card under the heading that turns from one item to the next. Today's winners first, then who takes part today. It writes itself from the draw and the results, and turns over at midnight in Doha.
import { h, dayName, dayText, PERIOD, people } from './ui.js';
import { order, isFinal } from './core.js';
import { lateText } from './late.js';
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'], SPEED = 58, TURN = 5500, phone = matchMedia('(max-width: 700px)');
const name = r => r.comp + (r.stage === 'final' ? ' (النهائي)' : r.stage === 'semi' ? ' (نصف النهائي)' : '');
const span = rs => { const g = rs.map(r => r.group).sort((a, b) => a - b); return rs[0].groups > 1 ? g.length === 1 ? `، المجموعة ${g[0]}` : `، المجموعات ${g[0]} إلى ${g.at(-1)}` : ''; };

// A headline written for one day, over the count of those who went through by then. It is shown once the results of that day are public, and leaves with the day.
const HEAD = { '2027-01-01': n => `مفاجآت من العيار الثقيل: ${n} متأهلين في هدد التحدي في اليوم الأول` };

// What the line says for one day: [tag, text, kind].
export function news(v) {
  const now = v.date === v.today, out = [], days = Math.round((new Date(v.date) - new Date(v.today)) / 864e5); if (days < 0) return out;
  const first = v.days[0]?.date; for (const x of v.late || []) out.push(['تنويه', lateText(x), 'win']);
  if (days > 0 && v.date === first) out.push(['قريبًا', `${days === 1 ? 'غدًا انطلاق' : days === 2 ? 'باقي يومان على انطلاق' : `باقي ${days} ${days <= 10 ? 'أيام' : 'يومًا'} على انطلاق`} مرمي ${v.year}، ${dayName(first)} ${dayText(first)}`, 'soon']);
  const races = [...v.races].sort(order);
  const through = races.filter(r => r.kind === 'hadad').flatMap(r => r.rows).filter(x => x.q).length; if (HEAD[v.date] && through > 2 && through < 11) out.push(['حصاد اليوم', HEAD[v.date](through), 'win']);
  for (const r of races) for (const x of r.rows) {
    const w = x.w || isFinal(r) && x.place <= 3 && (r.done && x.place);
    if (w) out.push([`المركز ${PLACE[w]}`, `${x.name}، ${name(r)}${x.t ? `، ${x.t}` : ''}`, 'win']); else if (x.q) out.push(['متأهل', `${x.name}، ${name(r)}${span([r])}`, 'win']);
  }
  for (const x of v.twice || []) if (x.at > Date.now()) out.push(['إعادة', `${x.name}، ${x.comp}، الشريحة ${x.chip}، ${dayName(x.date)} ${dayText(x.date)}، ${PERIOD[x.period]}، المجموعة ${x.group}`, 'win']);
  const by = new Map(); for (const r of races) if (!r.off) { const k = r.period + r.comp + r.stage; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const tag = now ? 'اليوم' : days === 1 ? 'غدًا' : `${dayName(v.date)} ${dayText(v.date)}`;
  for (const rs of by.values()) out.push([tag, `${name(rs[0])}${span(rs)}، ${PERIOD[rs[0].period]}${rs[0].come ? `، التواجد ${rs[0].come}` : ''}، ${people(rs.reduce((n, r) => n + r.count, 0))}`, 'part']);
  for (const e of v.events) out.push([tag, `${e.title}، ${PERIOD[e.period]}`, 'part']);
  return out;
}

export function ticker(root) {
  let v = null, text = '', next = null, still = false;
  const track = h('div', { class: 'track' }), label = h('strong', {}), stop = h('button', { 'aria-label': 'إيقاف الشريط', onclick: () => { still = !still; root.classList.toggle('still', still); stop.setAttribute('aria-label', still ? 'تشغيل الشريط' : 'إيقاف الشريط'); } }, h('i'));
  root.className = 'ticker'; root.hidden = true; root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'أخبار اليوم'); root.append(label, h('div', { class: 'window' }, track), stop);
  const line = list => list.map(([t, s, k]) => h('span', { class: 'item ' + k }, h('b', {}, t), h('span', {}, s)));
  // Two equal halves, so that the end of one runs into the start of the other.
  function lay(list) {
    const one = h('div', { class: 'half' }, line(list)); if (phone.matches) { track.removeAttribute('style'); track.replaceChildren(one); one.firstChild.classList.add('on'); return; } track.style.animation = 'none'; track.replaceChildren(one); const times = Math.max(1, Math.ceil(root.clientWidth / Math.max(1, one.offsetWidth)));
    for (let i = 1; i < times; i++) one.append(...line(list)); const two = one.cloneNode(true); two.setAttribute('aria-hidden', 'true'); track.append(two); track.style.setProperty('--time', `${Math.round(one.offsetWidth / SPEED)}s`); void track.offsetWidth; track.style.animation = '';
  }
  // News waits for the end of the round, so nothing jumps while it is being read.
  function write(now) {
    const list = v ? news(v) : [], t = JSON.stringify(list); root.hidden = !list.length; document.documentElement.classList.toggle('has-ticker', !!list.length); if (!list.length || t === text && !now) return;
    label.textContent = v.date === v.today ? 'أخبار اليوم' : 'أخبار مرمي'; if (text && !now && !still) { next = list; text = t; } else { text = t; next = null; lay(list); }
  }
  track.addEventListener('animationiteration', () => { if (next) { const l = next; next = null; lay(l); } });
  // A bird that runs again leaves the news when its turn begins.
  setInterval(() => { if (v?.twice?.length) write(); }, 20000);
  // The items lie on one another, so the card keeps the height of the longest and nothing below it moves.
  setInterval(() => {
    const all = track.firstChild?.children; if (!phone.matches || still || document.hidden || !all || root.matches(':focus-within')) return;
    const at = [...all].findIndex(x => x.classList.contains('on')), then = (at + 1) % all.length; if (!then && next) { const l = next; next = null; return lay(l); }
    all[at]?.classList.remove('on'); all[then].classList.add('on');
  }, TURN);
  // Pages are drawn anew with every update, and the card goes back to its place under the heading before the screen is painted.
  // On the page of the draw the heading is a photograph as tall as the screen, so the news stands above it, where everybody sees it at once.
  const app = root.parentNode, put = () => { const top = phone.matches && app.querySelector(':scope>div:not([hidden]) .hero'), first = top && top.classList.contains('front'); if (top) { if ((first ? top.previousElementSibling : top.nextElementSibling) !== root) top[first ? 'before' : 'after'](root); } else if (root.parentNode !== app) app.append(root); };
  new MutationObserver(put).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); phone.addEventListener('change', () => { put(); if (v) write(true); }); put();
  let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; if (v) write(true); } });
  return {
    take(x) { const turned = v && v.date !== x.date; v = x; write(turned); },
    race(m) { if (v && m.race.date === v.date) { v.races = [...v.races.filter(r => r.id !== m.race.id), m.race]; write(); } },
    clear() { v = null; text = ''; write(); },
  };
}
