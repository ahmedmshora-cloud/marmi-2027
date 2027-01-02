// Finding someone who registered before, by a whole number: the chip, the phone, the personal number or the reference of a request. Typed, or read by a barcode reader or the camera.
import { h, fold, latin, button } from './ui.js?v=20270102o';
import { chips } from './records.js?v=20270102o';

const cell = (c, r, test) => { const i = c.cols.findIndex(t => test.test(t)); return i < 0 ? '' : String(r.v[i] || '').trim(); };
const bareId = s => latin(s).replace(/[^0-9a-z]/gi, '').toUpperCase(), bareTel = s => latin(s).replace(/\D/g, '').replace(/^00(?=\d{9})/, '');
const ID = /الشخصي|الهوية/;
// Two phones are the same when one of them only lacks the country code. A number written for use inside its country may start with 0.
const home = p => p.length > 8 ? p.replace(/^0/, '') : p;
const sameTel = (a, b) => { const [s, l] = [home(a), home(b)].sort((x, y) => x.length - y.length); return s.length >= 8 && l.endsWith(s) && l.length - s.length <= 3; };
// What a number that nobody has can only be: a personal number of Qatar, the Emirates or Kuwait, or a chip. A reference of a request starts with 3 or 4 and has as many digits as a number of Kuwait, so that one is taken only when it starts with 2. Anything else stays unnamed.
export function kindOf(n) {
  if (/^784(19|20)\d{10}$/.test(n)) return { kind: 'id', value: n.replace(/^(\d{3})(\d{4})(\d{7})(\d)$/, '$1-$2-$3-$4') };
  if (/^[23]\d{10}$/.test(n) || /^2\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{5}$/.test(n)) return { kind: 'id', value: n };
  return /^\d{15}$/.test(n) ? { kind: 'chip', value: n } : { kind: '', value: n };
}
// A barcode may hold a link or letters around its number.
const numbersIn = text => { const whole = bareId(text), runs = latin(text).match(/\d{6,}/g) || []; return [...new Set([whole, ...runs, ...runs.map(x => x.replace(/^0+/, ''))])].filter(x => x.length >= 6); };
// The person of a row and the team they registered it under. A row that names a team alone has no person.
const whose = r => { const t = r.t || '', o = r.o ?? r.n; return { person: o === t || String(o).startsWith('فريق') ? '' : o, team: t || (String(o).startsWith('فريق') ? o : '') }; };
const keyOf = x => fold(x.person).trim() + '|' + fold(x.team).trim();

// `people`: everyone the number belongs to, each with the most frequent of their values and all their birds. `chip`: the birds that carry the number as a chip.
export function findKnown(comps, text) {
  const all = comps.flatMap(c => c.rows.map(r => [c, r])), of = (n, test) => all.filter(([c, r]) => test(c, r, n));
  let hits = [], chip = [], n = '';
  for (n of numbersIn(text)) {
    chip = of(n, (c, r) => chips(r).includes(n)); hits = chip.length ? chip : of(n, (c, r) => bareId(cell(c, r, ID)) === n || bareId(cell(c, r, /^المرجع$/)) === n || /^\d+$/.test(n) && sameTel(bareTel(r.p), bareTel(n)));
    if (hits.length) break;
  }
  if (!hits.length) { const found = numbersIn(text).map(kindOf); return { people: [], chip: [], ...(found.find(x => x.kind) || { kind: '', value: latin(text).trim() }) }; }
  const keys = [...new Set(hits.map(([, r]) => keyOf(whose(r))))], top = l => { const m = new Map(); for (const v of l) if (v) m.set(v, (m.get(v) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };
  const people = keys.map(key => {
    const birds = all.filter(([, r]) => keyOf(whose(r)) === key), own = hits.filter(([, r]) => keyOf(whose(r)) === key), get = f => top(own.map(f)) || top(birds.map(f));
    return { ...whose(own[0][1]), id: get(([c, r]) => cell(c, r, ID)), p: get(([, r]) => String(r.p || '').replace(/^\+?974(?=\d{8}$)/, '')), nat: get(([c, r]) => cell(c, r, /^الجنسية$/)), birds };
  });
  return { people, chip, kind: chip.length ? 'chip' : '', value: n };
}

// The box above the form. `form` reads and writes its fields: { get(), put(values) }; `where` says where a bird stands.
export function knownBox({ comps, form, where, scan, focus }) {
  let filled = {}; const out = h('div', { class: 'known-out', role: 'status' }), num = x => h('bdi', { dir: 'ltr' }, x), KEYS = ['person', 'team', 'id', 'p', 'nat'];
  // What an earlier search wrote goes away with it, unless it was changed by hand.
  const wipe = () => { const now = form.get(), gone = {}; for (const [k, v] of Object.entries(filled)) if (v && now[k] === v) gone[k] = ''; form.put(gone); filled = {}; };
  const line = ([c, r]) => h('li', {}, h('b', {}, num(chips(r).join(' / ') || r.r || 'بدون شريحة')), h('span', {}, where(c, r)));
  const birds = x => h('details', { open: x.birds.length < 6 }, h('summary', {}, `الطيور المسجلة (${x.birds.length})`), h('ul', {}, x.birds.map(line)));
  const facts = x => h('small', {}, [x.id, x.p, x.nat].filter(Boolean).map((t, i) => [i ? ' · ' : '', num(t)]));
  const title = x => [x.person || x.team, x.person && x.team ? h('span', { class: 'muted' }, ` ${x.team}`) : ''];
  function take(x, above = []) {
    wipe(); form.put(Object.fromEntries(KEYS.map(k => [k, x[k] || '']))); const now = form.get(); filled = Object.fromEntries(KEYS.map(k => [k, x[k] ? now[k] : '']));
    out.replaceChildren(...above, h('div', { class: 'known-who' }, h('b', {}, title(x)), facts(x), h('p', {}, 'انكتبت بياناته تحت. باقي شريحة الطير الجديد.'), birds(x)));
  }
  function run(text) {
    text = latin(text).trim(); if (!text) return out.replaceChildren();
    const x = findKnown(comps, text), note = (t, bad) => h('p', { class: `note${bad ? ' bad' : ''}` }, t);
    if (!x.people.length) {
      if (x.kind === 'chip') { form.put({ chip: x.value }); return out.replaceChildren(note(['الشريحة ', num(x.value), ' غير مسجلة من قبل. انكتبت في خانة الشريحة.'])); }
      if (x.kind === 'id') { wipe(); form.put({ id: x.value }); return out.replaceChildren(note(['الرقم الشخصي ', num(x.value), ' غير مسجل من قبل. انكتب في خانته، كمل باقي البيانات.'])); }
      return out.replaceChildren(note(/\d{6}/.test(text) ? 'ما لقينا أحد مسجل بهذا الرقم. تقدر تعبي البيانات تحت.' : 'اكتب الرقم كامل: الشريحة أو الجوال أو الرقم الشخصي.'));
    }
    const above = x.chip.length ? [h('div', { class: 'note bad', role: 'alert' }, h('b', {}, 'الشريحة ', num(x.value), ' مسجلة من قبل:'), h('ul', {}, x.chip.map(([c, r]) => h('li', {}, `${r.n}، ${where(c, r)}`))))] : [];
    // A registered chip read after the participant was chosen never replaces that participant by itself.
    const now = form.get(), free = !now.person && !now.team;
    if (x.people.length === 1 && (!x.chip.length || free)) return take(x.people[0], above);
    out.replaceChildren(...above, h('p', {}, x.people.length > 1 ? `الرقم لأكثر من واحد (${x.people.length}). اختر المشارك:` : 'بيانات المشارك اللي تحت ما تغيرت. تبي صاحب هذه الشريحة؟'),
      ...x.people.map(p => h('button', { type: 'button', class: 'record', onclick: () => take(p, above) }, h('b', {}, title(p)), facts(p), h('small', {}, `الطيور المسجلة: ${p.birds.length}`), h('i', {}, 'اختيار'))));
  }
  const input = h('input', { type: 'search', autocomplete: 'off', placeholder: 'الشريحة أو الجوال أو الرقم الشخصي', 'aria-label': 'بحث عن مشارك مسجل من قبل', autofocus: focus });
  const go = text => { input.value = latin(text).trim(); run(input.value); input.select(); };
  input.scanned = go; input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(input.value); } });
  return h('section', { class: 'known' }, h('b', {}, 'مسجل من قبل؟'), h('div', { class: 'row' }, input, h('button', { type: 'button', class: 'btn', onclick: () => go(input.value) }, 'بحث'), h('button', { type: 'button', class: 'btn gold', onclick: async () => { const t = await scan(); if (t) go(t); } }, 'باركود')), out);
}
// A reader ends what it types with Enter. In a form that Enter would save it, so it is dropped when the letters before it came faster than anyone types.
export function calmEnter(form) {
  let n = 0, first = 0, last = 0;
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter') { if (n > 5 && (last - first) / (n - 1) < 45 && e.timeStamp - last < 150 && e.target.matches('input')) e.preventDefault(); n = 0; return; }
    if (e.key.length !== 1) return; if (!n || e.timeStamp - last > 150) { n = 0; first = e.timeStamp; } n++; last = e.timeStamp;
  });
}
