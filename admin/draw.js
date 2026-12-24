// The draw. Random order from the browser's cryptographic generator, then random swaps until the rules hold: no participant or family twice in a group, and wide gaps between one participant's birds.
const box = new Uint32Array(4096); let used = box.length;
function word() { if (used === box.length) { crypto.getRandomValues(box); used = 0; } return box[used++]; }
export function below(n) { const limit = Math.floor(2 ** 32 / n) * n; let x; do x = word(); while (x >= limit); return x % n; }
const chance = () => word() / 2 ** 32;
export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function groupSizes(total, groups) {
  const base = Math.floor(total / groups), extra = total % groups;
  return Array.from({ length: groups }, (_, i) => base + (i < extra ? 1 : 0));
}

export const BETWEEN = 5; // birds between two birds of one participant, or of two relatives, in a running order
const widest = (n, k) => Math.floor((n - 1) / (k - 1)); // the largest distance that k birds can all keep from each other
export const floorFor = (n, k) => Math.min(BETWEEN + 1, widest(n, k));
// The more room a participant has, the wider the smallest gap. What is left over stays random, so the gaps are not even steps.
const targetFor = (n, k) => Math.max(floorFor(n, k), Math.min(widest(n, k), Math.round((k === 2 ? 0.8 : 0.7) * n / k)));

// Which birds share a group. Fee birds, when they go last, only trade places with each other.
function assign(items, sizes, P, feesLast) {
  const last = x => feesLast && x.fee, order = [...shuffle(items.filter(x => !last(x))), ...shuffle(items.filter(last))];
  const n = order.length, who = order.map(x => P.of.get(x.k)), at = [], count = sizes.map(() => new Int16Array(P.list.length));
  sizes.forEach((s, g) => { for (let i = 0; i < s; i++) at.push(g); });
  const split = order.findIndex(last), first = split < 0 ? n : split;
  who.forEach((p, i) => count[at[i]][p]++);
  const load = (g, p) => { let c = count[g][p] * 1000; for (const q of P.kin[p]) if (count[g][q]) c += 10 * count[g][q]; return c; };
  let stale = 0;
  for (const until = 40 * n * sizes.length + 20000; stale < until && sizes.length > 1; stale++) {
    const i = below(n), g = at[i], p = who[i];
    count[g][p]--; const here = load(g, p); count[g][p]++;
    if (!here) continue;
    const j = i < first ? below(first) : first + below(n - first), k = at[j], q = who[j];
    if (g === k || p === q) continue;
    count[g][p]--; count[k][q]--;
    const old = here + load(k, q), now = load(k, p) + load(g, q);
    if (now <= old) { count[k][p]++; count[g][q]++; who[i] = q; who[j] = p; [order[i], order[j]] = [order[j], order[i]]; if (now < old) stale = 0; }
    else { count[g][p]++; count[k][q]++; }
  }
  let from = 0; return sizes.map(s => order.slice(from, from += s));
}

// The running order inside one group or one competition.
function arrange(items, P) {
  const n = items.length, who = items.map(x => P.of.get(x.k)), times = new Map();
  for (const p of who) times.set(p, (times.get(p) || 0) + 1);
  const need = who.map((p, i) => who.map((q, j) => i === j ? 0 : p === q ? targetFor(n, times.get(p)) : P.kin[p].has(q) ? Math.min(BETWEEN + 1, Math.floor(n / 2)) : 0));
  const hard = who.map((p, i) => who.map((q, j) => i !== j && p === q ? floorFor(n, times.get(p)) : 0));
  if (n < 3 || !need.some(r => r.some(Boolean))) return shuffle(items);
  const pay = (a, b, d) => { const x = need[a][b] - d; if (x <= 0) return 0; const y = hard[a][b] - d; return x * x + (y > 0 ? 200 * y * y : 0) + (y > 0 && d === 1 ? 1e5 : 0); };
  let best, bestCost = Infinity;
  for (let round = 0; round < 6 && bestCost; round++) {
    const seat = shuffle(items.map((_, i) => i));
    let cost = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) cost += pay(seat[i], seat[j], i - j);
    if (cost < bestCost) { bestCost = cost; best = [...seat]; }
    for (let t = 0, steps = 60000; t < steps && cost; t++) {
      const i = below(n), j = below(n); if (i === j) continue;
      const a = seat[i], b = seat[j]; let d = 0;
      for (let m = 0; m < n; m++) { if (m === i || m === j) continue; const c = seat[m], x = Math.abs(m - i), y = Math.abs(m - j); d += pay(a, c, y) - pay(a, c, x) + pay(b, c, x) - pay(b, c, y); }
      if (d <= 0 || chance() < Math.exp(-d / (30 * (1 - t / steps) ** 2 + 0.01))) { seat[i] = b; seat[j] = a; cost += d; if (cost < bestCost) { bestCost = cost; best = [...seat]; } }
    }
  }
  return best.map(i => items[i]);
}

export function runDraw(items, { sizes, people, feesLast = false, spread = true }) {
  if (!spread) { const all = shuffle(items); let at = 0; return sizes.map(n => all.slice(at, at += n)); }
  return assign(items, sizes, people, feesLast).map(g => arrange(g, people));
}

// Checks a finished draw against the rules, from the draw itself and not from how it was made.
export function review(groups, P, { feesLast = false } = {}) {
  const G = groups.length, total = new Map(), gaps = [], family = [], near = [], crowded = [];
  for (const g of groups) for (const r of g) { const p = P.of.get(r.k); total.set(p, (total.get(p) || 0) + 1); }
  groups.forEach((g, at) => {
    const seats = new Map(); g.forEach((r, i) => { const p = P.of.get(r.k); seats.set(p, [...(seats.get(p) || []), i]); });
    for (const [p, s] of seats) {
      const fair = Math.ceil(total.get(p) / G);
      if (s.length > 1) { const steps = s.slice(1).map((x, i) => x - s[i] - 1); gaps.push({ g: at, p, n: s.length, min: Math.min(...steps), max: Math.max(...steps), can: widest(g.length, s.length) - 1 }); }
      if (G > 1 && s.length > Math.max(1, fair)) crowded.push({ g: at, p, n: s.length });
      for (const q of P.kin[p]) if (q > p && seats.has(q)) {
        if (G > 1) family.push({ g: at, p, q });
        const min = Math.min(...s.flatMap(a => seats.get(q).map(b => Math.abs(a - b) - 1)));
        if (min < BETWEEN) near.push({ g: at, p, q, min });
      }
    }
  });
  const feeGroups = feesLast ? [...new Set(groups.flatMap((g, i) => g.some(r => r.fee) ? [i] : []))] : [];
  let feesOk = true, seen = false;
  if (feesLast) for (const g of groups) { const any = g.some(r => r.fee); if (seen && g.some(r => !r.fee)) feesOk = false; if (any) seen = true; }
  const many = [...total].filter(([, n]) => n > G * 2).map(([p, n]) => ({ p, n, most: Math.max(...groups.map(g => g.filter(r => P.of.get(r.k) === p).length)) }));
  return { sizes: groups.map(g => g.length), gaps, family, near, crowded, many, feeGroups, feesOk, twice: [...total].filter(([, n]) => n > G && G > 1).map(([p, n]) => ({ p, n })) };
}

// Late birds join a finished draw without moving the others: a group free of the same participant and relatives, then the smallest, then the first.
export function insert(groups, added, P, { feesLast = false } = {}) {
  const out = groups.map(g => [...g]);
  for (const r of shuffle(added)) {
    const p = P.of.get(r.k), near = x => { const q = P.of.get(x.k); return q === p || P.kin[p].has(q); };
    const clash = g => g.reduce((n, x) => n + (P.of.get(x.k) === p ? 1000 : near(x) ? 1 : 0), 0);
    const at = out.map((_, i) => i).sort((a, b) => (feesLast && r.fee ? out[b].some(x => x.fee) - out[a].some(x => x.fee) : 0) || clash(out[a]) - clash(out[b]) || out[a].length - out[b].length || a - b)[0], g = out[at];
    const room = Array.from({ length: g.length + 1 }, (_, i) => { let d = Infinity; g.forEach((x, j) => { if (near(x)) d = Math.min(d, j < i ? i - j : j - i + 1); }); return d; }), best = Math.max(...room), spots = room.flatMap((d, i) => d === best ? [i] : []);
    g.splice(spots[below(spots.length)], 0, r);
  }
  return out;
}
