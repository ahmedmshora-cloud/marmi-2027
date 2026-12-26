// Who counts as one participant, and who counts as family, judged from the registered names. The admin can correct both before a draw.
const same = s => (s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[؟?.،\u0640]/g, ' ').replace(/\s+/g, ' ').trim();
// Tribes and very large families: the same last name here does not mean that two people are relatives.
const TRIBES = new Set('المري النعيمي المنصوري الهاجري الكواري الكبيسي ثاني الكعبي النابت النابتي العذبه العذبي الكتبي الدوسري الشهواني القحطاني المهندي المعاضيد المعضادي المريخي العامري الشامسي الحبابي الاحبابي العازمي الخيارين الخالدي الشمري السليطي القبيسي الانصاري الحمادي السويدي المزروعي السبيعي العجمي العتيبي العنزي المناعي الخييلي الغفلي الدرعي التميمي البوعينين المطيري الحربي الفهيده'.split(' '));
const isTeam = s => /^فريق |[A-Za-z]{3}/.test(s || '');
// Every pair of participants is compared, so each name is taken apart once and remembered.
const known = new Map(), parts = name => { let x = known.get(name); if (!x) known.set(name, x = split(name)); return x; };
const split = name => {
  const t = same(name).replace(/^الشيخ /, '').replace(/عبد (?=ال)/g, 'عبد').replace(/(?<= )(ابو|بو|ام) (?=\S)/g, '$1').replace(/(^| )(ال|بن|بنت)(?= )/g, ' ').split(/\s+/).filter(Boolean);
  const own = t.slice(2).filter(w => !TRIBES.has(w));
  return { given: t[0], up: t.slice(1), last: t.at(-1), house: own.at(-1) || '', size: t.length, branch: new Set(own.filter((w, i) => w !== 'العلي' && (t.at(-1) === w || (i === own.length - 1 && /^(ال.{3}|ابو|بو)/.test(w))))) };
};
// Returns the relation in Arabic, or an empty string.
export function relation(a, b) {
  const x = parts(a), y = parts(b);
  if (x.size < 3 || y.size < 3) return '';
  const branch = [...x.branch].some(w => y.branch.has(w)), knows = (p, w) => !w || p.up.includes(w);
  // The same tribe is not enough when each name ends in a different house.
  if (!branch && (x.last !== y.last || !(knows(x, y.house) || knows(y, x.house)))) return '';
  const eq = (i, j) => x.up[i] && x.up[i] === y.up[j];
  if (eq(0, 0) && eq(1, 1)) return 'إخوة';
  if ((x.up[0] === y.given && eq(1, 0)) || (y.up[0] === x.given && eq(0, 1))) return 'أب وابن';
  if (eq(1, 1) && (branch || eq(2, 2))) return 'أولاد عم';
  if ((eq(1, 0) && (branch || eq(2, 1))) || (eq(0, 1) && (branch || eq(1, 2)))) return 'عم وابن أخ';
  return branch ? 'نفس العائلة' : '';
}

// rows: [{k, n, t, owner, pid}]. links: [[label, label]] added by the admin. off: Set of pair keys the admin said are not relatives.
export const pairKey = (a, b) => [a, b].sort().join(' + ');
export function people(rows, { links = [], off = new Set() } = {}) {
  const parent = new Map(), find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  const add = x => { if (!parent.has(x)) parent.set(x, x); return x; }, join = (a, b) => parent.set(find(add(a)), find(add(b)));
  const nameOf = r => r.owner && !isTeam(r.owner) ? r.owner : isTeam(r.n) ? '' : r.n;
  for (const r of rows) {
    const me = add('k' + r.k), team = r.t || (isTeam(r.n) ? r.n : '');
    if (team) join(me, 'T' + same(team).toLowerCase());
    if (nameOf(r)) join(me, 'N' + same(nameOf(r)));
    if (r.pid) join(me, 'I' + r.pid);
  }
  const all = new Map(), of = new Map();
  for (const r of rows) {
    const root = find('k' + r.k), p = all.get(root) || { names: new Set(), teams: new Set(), rows: [] };
    p.rows.push(r.k); if (r.t || isTeam(r.n)) p.teams.add(r.t || r.n); if (nameOf(r)) p.names.add(nameOf(r));
    all.set(root, p); of.set(r.k, root);
  }
  const list = [...all.values()];
  for (const p of list) p.label = [...p.teams][0] || [...p.names][0];
  const index = new Map([...all].map(([root], i) => [root, i])), kin = list.map(() => new Set()), pairs = [];
  const connect = (i, j, why, given) => { if (i === j || kin[i].has(j)) return; const key = pairKey(list[i].label, list[j].label), on = !off.has(key); pairs.push({ i, j, why, key, on, given }); if (on) { kin[i].add(j); kin[j].add(i); } };
  const byLabel = new Map(list.map((p, i) => [p.label, i]));
  for (const [a, b] of links) if (byLabel.has(a) && byLabel.has(b)) connect(byLabel.get(a), byLabel.get(b), 'أضفتها أنت', true);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    let why = '';
    for (const a of list[i].names) for (const b of list[j].names) why ||= relation(a, b);
    if (why) connect(i, j, why);
  }
  return { list, kin, pairs, of: new Map([...of].map(([k, root]) => [k, index.get(root)])) };
}
