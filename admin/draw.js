// The draw: unbiased random order from the browser's cryptographic generator, with one owner's birds spread over the groups and spaced within each.
function below(n) {
  const limit = Math.floor(2 ** 32 / n) * n, box = new Uint32Array(1);
  do crypto.getRandomValues(box); while (box[0] >= limit);
  return box[0] % n;
}
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const countBy = (items, id) => items.reduce((m, x) => m.set(id(x), (m.get(id(x)) || 0) + 1), new Map());

export function groupSizes(total, groups) {
  const base = Math.floor(total / groups), extra = total % groups;
  return Array.from({ length: groups }, (_, i) => base + (i < extra ? 1 : 0));
}

function split(items, sizes, id) {
  const groups = sizes.map(() => []), held = sizes.map(() => new Map());
  const owners = new Map();
  for (const x of shuffle(items)) owners.set(id(x), [...(owners.get(id(x)) || []), x]);
  // Larger owners are placed first so that their birds can be shared out evenly; ties keep the shuffled order.
  for (const [owner, birds] of [...owners].sort((a, b) => b[1].length - a[1].length)) {
    for (const bird of birds) {
      const open = shuffle(sizes.map((_, g) => g).filter(g => groups[g].length < sizes[g]));
      open.sort((a, b) => (held[a].get(owner) || 0) - (held[b].get(owner) || 0) || (sizes[b] - groups[b].length) - (sizes[a] - groups[a].length));
      groups[open[0]].push(bird);
      held[open[0]].set(owner, (held[open[0]].get(owner) || 0) + 1);
    }
  }
  return groups;
}

function tryOrder(items, id, gap) {
  const pool = new Map();
  for (const x of shuffle(items)) pool.set(id(x), [...(pool.get(id(x)) || []), x]);
  const step = new Map([...pool].map(([o, b]) => [o, b.length > 1 ? Math.min(gap, Math.floor((items.length - 1) / (b.length - 1))) : 1]));
  const last = new Map(), out = [];
  while (out.length < items.length) {
    const here = out.length, left = items.length - here;
    const free = [...pool].filter(([o, b]) => b.length && (!last.has(o) || here - last.get(o) >= step.get(o)));
    if (!free.length) return null;
    // An owner whose remaining birds only just fit has to go now; otherwise every remaining bird has the same chance.
    const due = free.filter(([o, b]) => (b.length - 1) * step.get(o) + 1 >= left);
    const from = due.length ? due : free;
    let pick = below(from.reduce((n, [, b]) => n + b.length, 0)), chosen;
    for (const entry of from) { if (pick < entry[1].length) { chosen = entry; break; } pick -= entry[1].length; }
    out.push(chosen[1].pop());
    last.set(chosen[0], here);
  }
  return out;
}

export function runDraw(items, { groups = 1, spread = true, id }) {
  const sizes = groupSizes(items.length, groups);
  if (!spread) { const all = shuffle(items); let at = 0; return sizes.map(n => all.slice(at, at += n)); }
  return split(items, sizes, id).map(g => {
    for (let gap = 4; gap > 1; gap--) for (let t = 0; t < 60; t++) { const order = tryOrder(g, id, gap); if (order) return order; }
    return shuffle(g);
  });
}
export { countBy };
