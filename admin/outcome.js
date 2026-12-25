// Results: times, attendance, who goes through and who wins. The rounds follow the Katara 2026 results.
import { latin } from './ui.js?v=20261225zh';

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

// A bird that runs again has a second turn in the group chosen for it. That turn has its own key, `bird@group`, and its own result,
// and stands right after the bird of the group that has the same number: 7 is followed by «7 مكرر».
export const birdOf = k => k.split('@')[0];
export function withRepeats(groups, marks) {
  const turns = new Map(), out = groups.map(g => [...g]), todo = groups.flatMap((g, i) => g.map((k, n) => ({ k, group: i + 1, turn: n + 1 }))).filter(x => marks[x.k]?.s === 'ع');
  for (const x of todo) {
    const to = marks[x.k].to, id = `${birdOf(x.k)}@${to}`; if (!to || !out[to - 1] || turns.has(id)) continue;
    turns.set(id, { from: x.group, turn: x.turn }); if (marks[id]?.s === 'ع') todo.push({ k: id, group: to, turn: x.turn });
  }
  for (const [id, x] of turns) {
    const g = out[id.split('@')[1] - 1], main = groups[id.split('@')[1] - 1][x.turn - 1]; let at = main ? g.indexOf(main) + 1 : g.length;
    while (main && at < g.length && g[at].includes('@')) at++;
    g.splice(at, 0, id);
  }
  return { groups: out, turns };
}
// One entry for each bird, whose last turn decides.
export const once = (keys, marks) => { const has = new Set(keys); return keys.filter(k => !(marks[k]?.s === 'ع' && has.has(`${birdOf(k)}@${marks[k].to}`))); };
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
