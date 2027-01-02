// Results: times, attendance, who goes through and who wins. The rounds follow the Katara 2026 results.
import { latin } from './ui.js?v=20270102n';

// timed: the fastest go through by themselves. Otherwise the committee names them.
export const RULES = {
  dawo: { timed: true, clock: 's', through: 10 },
  tala: { clock: 'm', through: 1, each: true },
  saluki: { through: 4, each: true },
  hadad: {}, // no times and no fixed number: only the status counts
};
// Digits alone are enough: 19525 becomes 19.525 in الدعو and 3410 becomes 00:34:10 elsewhere. Returns null when it is not a time.
export function readTime(text, clock) {
  const s = latin(text).trim().replace(/[،,٫]/g, '.'); if (!s) return '';
  if (clock === 's') {
    const m = s.match(/^(\d{1,3})\.(\d{1,3})$/), d = s.match(/^(\d{1,3})(\d{3})$/);
    return m ? `${m[1].padStart(2, '0')}.${m[2].padEnd(3, '0')}` : d ? `${d[1].padStart(2, '0')}.${d[2]}` : null;
  }
  const p = s.split(/[:.]/), n = s.replace(/\D/g, '');
  const list = p.length === 3 ? p.map(x => x.padStart(2, '0')) : p.length === 1 && /^\d{3,6}$/.test(s) ? n.padStart(6, '0').match(/../g) : null;
  return list && list.every(x => /^\d\d$/.test(x)) && +list[1] < 60 ? list.join(':') : null;
}
// Status of a bird: ح present, ت through (also present), ع present and runs again in another group, غ absent, م excluded.
export const STATUS = { ح: 'حضر', ت: 'متأهل', ع: 'يعاد', غ: 'غائب', م: 'مستبعد' };
// A result in words.
export const saidOf = m => !m ? '' : [m.s ? STATUS[m.s] + (m.to ? `${m.s === 'ع' ? '' : '، ويعاد'} في المجموعة ${m.to}` : '') : m.t || m.w ? 'حضر' : '', m.t, m.w ? ['', 'الأول', 'الثاني', 'الثالث'][m.w] : ''].filter(Boolean).join('، ');

// A bird that runs again has a second turn in the group chosen for it. That turn has its own key, `bird@group`, and its own result,
// and stands right after the bird of the group that has the same number: 7 is followed by «7 مكرر».
// The number of a place in a group. A draw may carry `seats`, its own list of numbers for a group: a bird that was moved leaves its number empty
// behind it and carries the same number again in the other group, and nobody else's number changes. Places past the list go on counting.
export const numberOf = (seats, group, i) => { const list = seats?.[group]; return !list ? i + 1 : i < list.length ? list[i] : list.at(-1) + i - list.length + 1; };
// One bird taken to another place: its row goes without leaving an empty one, everybody else keeps their number, and it stands right after the last bird whose number is not higher.
export function moveTurn(groups, seats, k, to, n) {
  const nums = groups.map((g, i) => g.map((_, j) => numberOf(seats, i + 1, j))), out = groups.map(g => [...g]), from = out.findIndex(g => g.includes(k)), at = out[from].indexOf(k); out[from].splice(at, 1); nums[from].splice(at, 1);
  const spot = nums[to - 1].findLastIndex(x => x <= n) + 1; out[to - 1].splice(spot, 0, k); nums[to - 1].splice(spot, 0, n);
  const own = Object.fromEntries(nums.map((l, i) => [i + 1, l]).filter(([, l]) => l.some((x, i) => x !== i + 1))); return { groups: out, seats: Object.keys(own).length ? own : undefined };
}
export const birdOf = k => k.split('@')[0];
// A turn that is followed by another one: «يعاد», or a repeat the bird was absent from and that was given a new group.
export const runs = (k, m) => m?.s === 'ع' || m?.s === 'غ' && !!m.to && k.includes('@');
// It has a result of any kind but absent.
export const did = m => !!m && m.s !== 'غ' && !!(m.s || m.t || m.w);
// The same result with another group to run again in, and nothing else changed.
const bare = ({ to, at, q, ...m }) => JSON.stringify(Object.entries(m).sort());
export const regrouped = (a, b) => !!a && !!b && a.s === b.s && 'عغ'.includes(a.s || '-') && (a.to || 0) !== (b.to || 0) && bare(a) === bare(b);
export function withRepeats(groups, marks, seats) {
  const turns = new Map(), out = groups.map(g => [...g]), todo = groups.flatMap((g, i) => g.map((k, n) => ({ k, group: i + 1, turn: numberOf(seats, i + 1, n) }))).filter(x => marks[x.k]?.s === 'ع');
  for (const x of todo) {
    const to = marks[x.k].to, id = `${birdOf(x.k)}@${to}`; if (!to || !out[to - 1] || turns.has(id)) continue;
    turns.set(id, { from: x.group, turn: x.turn }); if (runs(id, marks[id])) todo.push({ k: id, group: to, turn: x.turn });
  }
  for (const [id, x] of turns) {
    const g = out[id.split('@')[1] - 1], to = +id.split('@')[1], main = groups[to - 1].findLast((_, i) => numberOf(seats, to, i) === x.turn); let at = main ? g.indexOf(main) + 1 : g.length;
    while (main && at < g.length && g[at].includes('@')) at++;
    g.splice(at, 0, id);
  }
  return { groups: out, turns };
}
// One entry for each bird, whose last turn decides.
export const once = (keys, marks) => { const has = new Set(keys); return keys.filter(k => !(runs(k, marks[k]) && has.has(`${birdOf(k)}@${marks[k].to}`))); };
const gone = m => m.s === 'غ' || m.s === 'م', value = t => t.includes(':') ? t.split(':').reduce((n, x, i) => n + x * [6000, 100, 1][i], 0) : +t * 1000;
export const byTime = (keys, marks) => keys.filter(k => marks[k]?.t && !gone(marks[k])).sort((a, b) => value(marks[a].t) - value(marks[b].t));

// Everyone level with the last qualifying time is included and reported, so that nobody is dropped by a tie.
export function through(kind, groups, marks, count) {
  if (!RULES[kind].timed) return { keys: groups.flat().filter(k => marks[k]?.s === 'ت') };
  const all = byTime(groups.flat(), marks); let n = Math.min(count, all.length);
  while (n && n < all.length && value(marks[all[n]].t) === value(marks[all[n - 1]].t)) n++;
  return { keys: all.slice(0, n), tie: n > count };
}
export function winners(kind, groups, marks) {
  const all = groups.flat();
  if (RULES[kind].timed) { const s = byTime(all, marks); return { keys: s.slice(0, 3), tie: s.slice(0, 3).some((k, i) => s[i + 1] && value(marks[k].t) === value(marks[s[i + 1]].t)) }; }
  return { keys: [1, 2, 3].map(n => all.find(k => marks[k]?.w === n && !gone(marks[k]))) };
}
export const tally = (keys, marks) => {
  const n = { all: keys.length, here: 0, away: 0, out: 0, through: 0, again: 0, blank: 0 };
  for (const k of keys) { const m = marks[k] || {}; n[m.s === 'غ' ? 'away' : m.s === 'م' ? 'out' : m.s || m.t || m.w ? 'here' : 'blank']++; if (m.s === 'ت') n.through++; if (m.s === 'ع') n.again++; }
  return n;
};
// The same for a whole competition, where each bird counts once. Its last turn decides, unless that one has no result yet or the bird was absent from it: a bird that took part and runs again on another day has been present.
export function overall(keys, marks) {
  const birds = new Map(); for (const k of keys) { const b = birdOf(k); if (birds.has(b)) birds.get(b).push(k); else birds.set(b, [k]); }
  const one = l => l.find(k => did(marks[k]) && !runs(k, marks[k])) || l.find(k => did(marks[k])) || l.find(k => marks[k]?.s === 'غ') || l[0];
  return { ...tally([...birds.values()].map(one), marks), again: keys.filter(k => marks[k]?.s === 'ع').length };
}
