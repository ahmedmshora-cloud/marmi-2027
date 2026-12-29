// The moving line at the foot of the public pages: today's winners first, then who takes part today. It writes itself from the draw and the results, and turns over at midnight in Doha.
import { h, dayName, dayText, PERIOD, people } from './ui.js';
import { order, isFinal } from './core.js';
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'], SPEED = 58;
const name = r => r.comp + (r.stage === 'final' ? ' (النهائي)' : r.stage === 'semi' ? ' (نصف النهائي)' : '');
const span = rs => { const g = rs.map(r => r.group).sort((a, b) => a - b); return rs[0].groups > 1 ? g.length === 1 ? `، المجموعة ${g[0]}` : `، المجموعات ${g[0]} إلى ${g.at(-1)}` : ''; };

// What the line says for one day: [tag, text, kind].
export function news(v) {
  const now = v.date === v.today, out = [], days = Math.round((new Date(v.date) - new Date(v.today)) / 864e5); if (days < 0) return out;
  const first = v.days[0]?.date;
  if (days > 0 && v.date === first) out.push(['قريبًا', `${days === 1 ? 'غدًا انطلاق' : days === 2 ? 'باقي يومان على انطلاق' : `باقي ${days} ${days <= 10 ? 'أيام' : 'يومًا'} على انطلاق`} مرمي ${v.year}، ${dayName(first)} ${dayText(first)}`, 'soon']);
  const races = [...v.races].sort(order);
  for (const r of races) for (const x of r.rows) {
    const w = x.w || isFinal(r) && x.place <= 3 && (r.done && x.place);
    if (w) out.push([`المركز ${PLACE[w]}`, `${x.name}، ${name(r)}${x.t ? `، ${x.t}` : ''}`, 'win']); else if (x.q) out.push(['متأهل', `${x.name}، ${name(r)}${span([r])}`, 'win']);
  }
  const by = new Map(); for (const r of races) { const k = r.period + r.comp + r.stage; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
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
    const one = h('div', { class: 'half' }, line(list)); track.style.animation = 'none'; track.replaceChildren(one); const times = Math.max(1, Math.ceil(root.clientWidth / Math.max(1, one.offsetWidth)));
    for (let i = 1; i < times; i++) one.append(...line(list)); const two = one.cloneNode(true); two.setAttribute('aria-hidden', 'true'); track.append(two); track.style.setProperty('--time', `${Math.round(one.offsetWidth / SPEED)}s`); void track.offsetWidth; track.style.animation = '';
  }
  // News waits for the end of the round, so nothing jumps while it is being read.
  function write(now) {
    const list = v ? news(v) : [], t = JSON.stringify(list); root.hidden = !list.length; document.documentElement.classList.toggle('has-ticker', !!list.length); if (!list.length || t === text && !now) return;
    label.textContent = v.date === v.today ? 'أخبار اليوم' : 'أخبار مرمي'; if (text && !now && !still) { next = list; text = t; } else { text = t; next = null; lay(list); }
  }
  track.addEventListener('animationiteration', () => { if (next) { const l = next; next = null; lay(l); } });
  let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; if (v) write(true); } });
  return {
    take(x) { const turned = v && v.date !== x.date; v = x; write(turned); },
    race(m) { if (v && m.race.date === v.date) { v.races = [...v.races.filter(r => r.id !== m.race.id), m.race]; write(); } },
    clear() { v = null; text = ''; write(); },
  };
}
