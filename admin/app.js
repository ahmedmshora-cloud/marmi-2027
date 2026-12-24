// Admin area: data and corrections, draw, sheets and results. Everything shown here comes from admin/data.json, which only the admin login can open.
import { h, plural, groupsText, birdsText, fold, when, toast, ask, button, pick, step } from './ui.js?v=20261225h';
import { runDraw, groupSizes, review, insert, BETWEEN } from './draw.js?v=20261225h';
import { people, pairKey } from './kin.js?v=20261225h';
import { FIELDS, applyEdits, warnings, tidy, isNumber, chips } from './records.js?v=20261225h';
import { RULES, readTime, byTime, through, winners, tally } from './outcome.js?v=20261225h';
import { sheetPages, dataPages, toSvg, toPdf, IMAGES } from './sheets.js?v=20261225h';

const YEAR = 'مرمي 2027', STORE = 'marmi-admin-v1', SEALED = 'marmi-admin-sealed', DEVICE = 'marmi-device', SESSION = 'marmi-admin';
const url = p => new URL(p, document.baseURI);
const clean = s => s.trim().toLowerCase();

// ---------- login
const store = (kind, key, value) => { try { return value === undefined ? kind.getItem(key) : value === null ? kind.removeItem(key) : (kind.setItem(key, value), true); } catch { return null; } };
export const activated = () => !!store(localStorage, DEVICE);
export function activate(code) {
  const m = code.trim().match(/(?:#admin=)?([A-Za-z0-9_-]{22})$/);
  return !!m && !!store(localStorage, DEVICE, m[1]);
}
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), text64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
let vault; // the key that opened the data; it also seals corrections on this device and in the backup file
async function keyFor(secret, { salt, iterations }) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const opened = async (key, box) => { const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, key, raw(box.box)).catch(() => null); return plain && JSON.parse(new TextDecoder().decode(plain)); };
async function unlock(secret) {
  const box = await (await fetch(url('admin/data.json'), { cache: 'no-cache' })).json(), key = await keyFor(secret, box), data = await opened(key, box);
  if (data) vault = { secret, key, salt: box.salt, iterations: box.iterations };
  return data;
}
async function seal(value) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vault.key, new TextEncoder().encode(JSON.stringify(value)));
  return { salt: vault.salt, iterations: vault.iterations, iv: text64(iv), box: text64(box) };
}
// The salt changes with every publication, so an older box needs its key worked out again from the same password and device key.
const unseal = async box => opened(box.salt === vault.salt && box.iterations === vault.iterations ? vault.key : await keyFor(vault.secret, box), box);
export async function login(password) {
  const secret = `admin\n${clean(password)}\n${store(localStorage, DEVICE)}`, data = await unlock(secret);
  if (!data) return false;
  store(sessionStorage, SESSION, secret);
  await open(data);
  return true;
}
export async function resume() {
  const secret = store(sessionStorage, SESSION), data = secret && await unlock(secret);
  if (!data) { store(sessionStorage, SESSION, null); return false; }
  await open(data);
  return true;
}

// ---------- state
let DATA, comp, tabName = 'draw', stage = 'main', root, view, saved;
const ui = { type: 'names', team: true, fees: true, date: today(), search: '', group: {}, report: 'main' };
const byKey = new Map();
function today() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const dateText = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]} ${y}`; };
const blank = () => ({ v: 1, draws: {}, finalists: {}, archive: [], results: {}, set: {} });
const none = () => ({ edits: {}, log: [], kin: {} });
let sealed = none(), clash = [];
function load() { try { const s = JSON.parse(localStorage.getItem(STORE)); if (s?.v === 1) return { ...blank(), ...s }; } catch {} return blank(); }
function save(change) {
  // Read again first, so that two open tabs do not overwrite each other's draws.
  saved = load(); change(saved);
  try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { toast('المتصفح رفض الحفظ. نزل ملف القرعة الآن حتى لا تضيع.', true); }
}
// Corrections and family links carry names and phones, so they are kept encrypted on the device.
async function saveSealed(change) {
  change(sealed); setUp();
  if (!store(localStorage, SEALED, JSON.stringify(await seal(sealed)))) toast('المتصفح رفض حفظ التعديل. نزل النسخة الاحتياطية الآن حتى لا يضيع.', true);
}
async function loadSealed() {
  const box = store(localStorage, SEALED); if (!box) { sealed = none(); return; }
  const x = await unseal(JSON.parse(box)).catch(() => null);
  if (x) sealed = { ...none(), ...x };
  else { store(localStorage, SEALED + '-' + Date.now(), box); toast('ما قدرت أفتح التعديلات المحفوظة على هذا الجهاز. احتفظت بنسخة منها.', true); }
}
const crowd = new Map();
function setUp() {
  clash = applyEdits(DATA.comps, sealed.edits); crowd.clear();
  for (const c of DATA.comps) if (c.kind === 'hadad') for (const r of c.rows) { r.b = r.v[0]; r.nat = r.v[c.cols.indexOf('الجنسية')]; }
}
// Participants of a competition and who is related to whom.
function crowdOf(c = comp) {
  if (!crowd.has(c.name)) {
    const id = c.cols.indexOf({ tala: 'رقم الهوية', dawo: 'رقم الهوية', hadad: 'الرقم الشخصي' }[c.kind]), owner = c.cols.indexOf('مالك الفريق'), k = sealed.kin[c.name] || {};
    crowd.set(c.name, people(c.rows.map(r => ({ k: r.k, n: r.n, t: r.t, owner: owner < 0 ? '' : r.v[owner], pid: id < 0 ? '' : r.v[id] })), { links: k.links, off: new Set(k.off) }));
  }
  return crowd.get(c.name);
}

// Rounds. A small دعو competition is decided in one round, as in Katara 2026.
const setting = (s = slot()) => saved.set[s] || {};
const setSetting = (k, v, s = slot()) => { save(x => { x.set[s] = { ...x.set[s], [k]: v }; }); render(); };
const direct = (c = comp) => c.kind === 'dawo' && (setting(c.name).direct ?? c.rows.length <= 20);
const stagesOf = (c = comp) => direct(c) ? ['main'] : c.kind === 'tala' ? ['main', 'semi', 'final'] : ['main', 'final'];
const STAGE = { main: 'التصفيات', semi: 'نصف النهائي', final: 'النهائي' };
const slot = (c = comp, s = stage) => s === 'main' ? c.name : `${c.name}|${s}`;
const isFinal = (c = comp, s = stage) => s === 'final' || direct(c);
const drawOf = (c = comp, s = stage) => saved.draws[slot(c, s)] || (s === 'main' ? DATA.draws[c.name] : null) || null;
const marksOf = (c = comp, s = stage) => saved.results[slot(c, s)]?.marks || {};
const known = (c, keys) => { const m = byKey.get(c.name); return keys.map(k => m.get(k)).filter(Boolean); };
// The order the birds run in: the draw, or the registration order while there is no draw.
const orderOf = (c = comp, s = stage) => drawOf(c, s)?.groups || [pool(c, s).map(r => r.k)];
const passCount = (c = comp, s = stage) => setting(slot(c, s)).through ?? (s === 'semi' ? 1 : RULES[c.kind].through);
const passed = (c, s) => through(c.kind, orderOf(c, s), marksOf(c, s), passCount(c, s));
function pool(c = comp, s = stage) {
  if (s === 'main') return setting(c.name).fees === false ? c.rows.filter(r => !r.fee) : c.rows;
  const before = stagesOf(c)[stagesOf(c).indexOf(s) - 1]; if (!before) return [];
  const keys = passed(c, before).keys;
  return known(c, keys.length || s !== 'final' ? keys : saved.finalists[c.name] || []);
}
const nice = c => c.kind === 'dawo' ? 'ال' + c.name : c.kind === 'saluki' ? 'سباق ' + c.name : c.name;
const noun = c => c.kind === 'saluki' ? 'عدد السلق' : 'عدد الطيور';
const stageWord = (s = stage) => s === 'final' ? 'نهائي ' : s === 'semi' ? 'نصف نهائي ' : '';
const shownName = r => ui.team && r.t || r.n;

// ---------- small pieces
const libs = {};
const lib = (file, name) => libs[file] ||= new Promise((ok, no) => { const s = h('script', { src: url('admin/lib/' + file).href, onload: () => ok(window[name]), onerror: () => { delete libs[file]; no(new Error('تعذر تحميل ملف التصدير، تأكد من الإنترنت')); } }); document.head.append(s); });
function download(name, data, type) {
  const a = h('a', { href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
// ---------- checks on chips and rings
function checks(c) {
  const out = [], who = r => `${r.n} (${c.kind === 'hadad' ? r.b + ' ' : ''}${r.no})`, same = new Map();
  for (const other of DATA.comps.filter(x => x.kind === c.kind)) for (const r of other.rows) for (const chip of new Set(chips(r))) if (!DATA.accepted.includes(chip)) same.set(chip, [...(same.get(chip) || []), { r, other }]);
  for (const [chip, list] of same) if (list.length > 1 && list.some(x => x.other === c)) out.push(['شريحة مكررة', chip, list.map(x => who(x.r) + (x.other === c ? '' : ` في ${nice(x.other)}`)).join('، '), new Set(list.map(x => x.r.n)).size > 1 ? 'مالك مختلف' : 'نفس المالك']);
  const none = c.rows.filter(r => !chips(r).length);
  if (none.length > 5) out.push(['بدون شريحة', '', plural(none.length, '', '', 'مسجلين', 'مسجل')]);
  else for (const r of none) out.push(['بدون شريحة', '', who(r)]);
  for (const r of c.rows) {
    const all = chips(r);
    if (new Set(all).size < all.length) out.push(['شريحة مكررة في نفس الخانة', r.c, who(r)]);
    else if (all.length > 1) out.push(['أكثر من شريحة', r.c, who(r)]);
    for (const x of new Set(all)) if (!/^\d{15}$/.test(x)) out.push(['شريحة ليست 15 رقم', x, who(r)]);
    if (r.hr) out.push(['حجل القناص جوال أو اسم', r.hr, who(r), `المستخدم حجل المزرعة ${r.r}`]);
    if (/^(\+?974)?[3-7]\d{7}$/.test((r.r || '').replace(/\s/g, ''))) out.push(['الحجل يشبه رقم جوال', r.r, who(r)]);
    else if (r.r && /[\u0600-\u06ff]/.test(r.r) && !/\d/.test(r.r)) out.push(['الحجل اسم شخص', r.r, who(r)]);
  }
  return out;
}

// ---------- groups for the sheets
function sheetGroups(type = ui.type) {
  const d = drawOf(), rows = byKey.get(comp.name), kind = type === 'names' ? 'كشف أسماء' : 'كشف تفريغ';
  const base = `${kind} ${stageWord()}${nice(comp)}`;
  if (!d) return [{ title: base, tab: nice(comp), rows: pool() }];
  const many = d.groups.length > 1;
  return d.groups.map((g, i) => ({ n: i + 1, title: many ? `${base} “${d.label} ${i + 1}”` : base, tab: many ? `${d.label} ${i + 1}` : nice(comp), rows: g.map(k => rows.get(k)).filter(Boolean), ...(comp.kind === 'hadad' ? { date: hadadDate(i + 1) } : {}) })).filter(g => g.rows.length);
}
// The groups to print or export. هدد التحدي starts with its first group, the others with every group.
const wanted = () => { const n = drawOf()?.groups.length || 1; return n < 2 ? [1] : ui.only?.[slot()] || (comp.kind === 'hadad' ? [1] : Array.from({ length: n }, (_, i) => i + 1)); };
const chosen = type => { const all = sheetGroups(type), on = wanted(); return all.length > 1 ? all.filter(g => on.includes(g.n)) : all; };
const wantedText = () => {
  const d = drawOf(), on = wanted(), all = d?.groups.length || 1; if (all < 2 || on.length === all) return '';
  const many = d.label === 'الشوط' ? 'الأشواط' : 'المجموعات', runs = [];
  for (const n of on) runs.at(-1)?.[1] === n - 1 ? runs.at(-1)[1] = n : runs.push([n, n]);
  return on.length === 1 ? `${d.label} ${on[0]}` : runs.length > 6 ? `${groupsText(on.length)}` : `${many} ${runs.map(([a, b]) => a === b ? a : `${a}-${b}`).join('، ')}`;
};
// The day a هدد التحدي group runs, kept for each group. Until it is set the sheet leaves room to write it.
const hadadDay = n => setting().days?.[n] || '';
const hadadDate = n => dateText(hadadDay(n)) || '.......... / .......... / 2027';
const qualify = () => comp.kind === 'hadad' && setting().through == null ? 0 : comp.kind === 'dawo' && setting().box == null ? 0 : comp.kind === 'dawo' ? setting().box : passCount();
const options = () => ({ team: ui.team, date: dateText(ui.date), fees: ui.fees, name: `${stageWord()}${nice(comp)} ${YEAR}`, noun: noun(comp), stage: isFinal() ? 'final' : 'main', qualify: isFinal() ? 0 : qualify(), birdHead: { saluki: 'اسم السلوقي', hadad: 'ملاحظات' }[comp.kind] || 'اسم الطير', ringHead: comp.kind === 'hadad' ? 'رقم الطلب' : 'الحجل' });
const fileName = (what = ui.type === 'names' ? 'كشف أسماء' : 'كشف تفريغ') => `${what} ${stageWord()}${nice(comp)} ${YEAR}${wantedText() && ' ' + wantedText()}`;
const drift = () => {
  const d = drawOf(); if (!d) return null;
  const inDraw = new Set(d.groups.flat()), now = new Set(pool().map(r => r.k));
  return { added: pool().filter(r => !inDraw.has(r.k)), gone: [...inDraw].filter(k => !now.has(k)) };
};
// Corrections made after a draw keep its order; the sheets show the new values.
const since = () => { const d = drawOf(); if (!d) return []; const inDraw = new Set(d.groups.flat()); return [...new Set(sealed.log.filter(x => inDraw.has(x.k) && x.at > d.at && sealed.edits[x.k]).map(x => x.k))]; };
const editNote = () => { const n = since().length; return n ? h('div', { class: 'note' }, `${plural(n, 'سجل واحد تعدلت بياناته', 'سجلين تعدلت بياناتهم', 'سجلات تعدلت بياناتها', 'سجل تعدلت بياناته')} بعد هذه القرعة: ${known(comp, since()).map(r => r.n).join('، ')}. ترتيب القرعة ما تغير، والكشوف المطبوعة قبل التعديل تحتاج إعادة طباعة.`) : null; };
const driftNote = () => { const x = drift(); return x && (x.added.length || x.gone.length) ? h('div', { class: 'note bad', role: 'alert' }, x.added.length ? `${x.added.length} مسجل غير موجود في هذه القرعة: ${x.added.map(r => r.n).join('، ')}. ` : '', x.gone.length ? `${x.gone.length} من القرعة لم يعد في القائمة.` : '') : null; };

function print(pages) {
  document.querySelector('.print')?.remove();
  const css = h('style', {}, `@page{size:${pages[0].w > pages[0].h ? 'A4 landscape' : 'A4 portrait'};margin:0}`), box = h('div', { class: 'print' }, css);
  for (const p of pages) { const d = h('div', { class: 'sheet' }); d.innerHTML = toSvg(p); box.append(d); }
  document.body.append(box);
  return new Promise(ok => setTimeout(() => { window.print(); ok(); }, 150));
}
const pdf = async (pages, name) => { const [PDFLib, fontkit] = await Promise.all([lib('pdf-lib.min.js', 'PDFLib'), lib('fontkit.umd.min.js', 'fontkit')]); download(name + '.pdf', await toPdf(pages, { PDFLib, fontkit, title: name }), 'application/pdf'); };
const office = () => import('./office.js?v=20261225h');

// ---------- data tab
const usedCols = c => c.cols.map((t, i) => [t, i]).filter(([, i]) => c.rows.some(r => String(r.v[i] ?? '').trim()));
const table = (c, rows) => { const cols = usedCols(c); return { heads: cols.map(x => x[0]), rows: rows.map(r => cols.map(([, i]) => String(r.v[i] ?? ''))) }; };
const phone = matchMedia('(max-width:860px)');
const fee = r => r.fee && h('span', { class: 'fee' }, 'رسوم');
const compsOf = k => DATA.comps.filter(c => byKey.get(c.name).has(k));
const recordOf = k => { const c = compsOf(k)[0]; return c && [c, byKey.get(c.name).get(k)]; };

function editRecord(row, c = comp) {
  const fields = FIELDS[c.kind].map(col => [col, c.cols.indexOf(col)]).filter(([, i]) => i >= 0), inputs = {};
  const form = h('form', { method: 'dialog' }), warn = h('ul', { class: 'found', role: 'alert' }), ok = h('button', { type: 'submit', class: 'btn' }, 'حفظ');
  const rest = usedCols(c).filter(([t, i]) => !FIELDS[c.kind].includes(t) && row.v[i]);
  let agreed = false;
  const values = () => { const v = [...row.v]; for (const [col, i] of fields) v[i] = tidy(col, inputs[col].value); return v; };
  form.append(h('h2', {}, 'تعديل السجل ', h('bdi', {}, row.no)), h('p', { class: 'muted' }, compsOf(row.k).map(nice).join('، ')), h('div', { class: 'fields' }, fields.map(([col, i]) => h('label', {}, col, inputs[col] = h('input', { value: row.v[i], inputMode: isNumber(col) ? 'numeric' : 'text', dir: isNumber(col) ? 'ltr' : 'auto', autocomplete: 'off', oninput: () => { agreed = false; warn.replaceChildren(); ok.textContent = 'حفظ'; } }), row.v[i] !== row.base[i] && h('small', {}, `قبل: ${row.base[i] || 'فاضي'}`)))), rest.length ? h('details', {}, h('summary', {}, 'باقي بيانات السجل'), h('dl', {}, rest.map(([t, i]) => [h('dt', {}, t), h('dd', {}, h('bdi', {}, row.v[i]))]))) : '',
    warn, h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء')));
  const d = h('dialog', { class: 'ask wide' }, form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = values(), diff = fields.filter(([, i]) => v[i] !== row.v[i]); if (!diff.length) return d.close();
    const found = warnings(DATA.comps, c, row, v, DATA.accepted);
    if (found.length && !agreed) { warn.replaceChildren(...found.map(x => h('li', {}, x))); ok.textContent = 'حفظ رغم التنبيه'; agreed = true; return; }
    ok.disabled = true;
    const at = new Date().toISOString();
    await saveSealed(s => { for (const [col, i] of diff) change(s, row, col, i, v[i], at); });
    d.close(); render(); toast('انحفظ التعديل');
  });
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
function change(s, row, col, i, to, at) {
  s.log.unshift({ at, k: row.k, col, from: row.v[i], to });
  const e = s.edits[row.k] ||= {};
  if (to === row.base[i]) { delete e[col]; if (!Object.keys(e).length) delete s.edits[row.k]; } else e[col] = { from: row.base[i], to, at };
}
function changes() {
  const mine = sealed.log.filter(x => byKey.get(comp.name).has(x.k)), now = Object.entries(sealed.edits).filter(([k]) => byKey.get(comp.name).has(k));
  const bad = clash.filter(x => byKey.get(comp.name).has(x.k));
  return [bad.length ? h('section', { class: 'card' }, h('h2', {}, 'تعديلات تحتاج قرارك'), h('p', {}, 'هذه القيم تغيرت في كشف التسجيل الجديد بعد ما عدلتها أنت، فما طبقت تعديلك عليها.'), h('ul', { class: 'log' }, bad.map(x => h('li', {}, h('span', {}, `${recordOf(x.k)[1].n}، ${x.col}: في الكشف الجديد «${x.now}»، وتعديلك «${x.to}»`), h('div', { class: 'row' },
      button('اعتمد تعديلي', async () => { await saveSealed(s => { s.edits[x.k][x.col] = { ...s.edits[x.k][x.col], from: x.now }; }); render(); }, 'btn small'), button('خل الكشف الجديد', async () => { await saveSealed(s => { delete s.edits[x.k][x.col]; }); render(); }, 'btn ghost small')))))) : null,
    mine.length ? h('details', { class: 'card' }, h('summary', {}, `سجل التعديلات (${mine.length})`), h('ul', { class: 'log' }, mine.map((x, n) => { const [c, r] = recordOf(x.k), i = c.cols.indexOf(x.col), live = mine.findIndex(y => y.k === x.k && y.col === x.col) === n && r.v[i] === x.to;
      return h('li', {}, h('span', {}, h('b', {}, r.n), ` (${r.no}) ${x.col}: `, h('bdi', {}, x.from || 'فاضي'), ' صار ', h('bdi', {}, x.to || 'فاضي'), h('small', {}, ` ${when(x.at)}`)), live && button('رجوع للقديم', async () => { await saveSealed(s => change(s, r, x.col, i, x.from, new Date().toISOString())); render(); toast('رجعت القيمة القديمة'); }, 'btn ghost small')); }))) : null,
    now.length ? h('p', { class: 'note' }, `${plural(now.length, 'سجل واحد معدل', 'سجلين معدلين', 'سجلات معدلة', 'سجل معدل')} على هذا الجهاز. حتى تظهر التعديلات على باقي الأجهزة وفي عرض marmi2027، نزل النسخة الكاملة من تبويب «الحفظ» وأرسلها لي لأنشرها.`) : null];
}
function dataTab() {
  const { heads } = table(comp, []), list = h(phone.matches ? 'div' : 'tbody', { class: phone.matches && 'cards' }), count = h('span', { class: 'muted' }), more = h('button', { type: 'button', class: 'btn ghost wide' });
  let limit = phone.matches ? 40 : 100;
  const shown = () => { const q = fold(ui.search).split(/\s+/).filter(Boolean); return comp.rows.filter(r => { const t = fold(r.v.join(' ')) + (r.fee ? ' رسوم' : ''); return q.every(w => t.includes(w)); }); };
  const card = r => h('button', { type: 'button', class: 'record', onclick: () => editRecord(r) }, h('b', {}, r.t || r.n, fee(r), r.edited && h('span', { class: 'fee ok' }, 'معدل')), r.t && r.t !== r.n ? h('span', {}, r.n) : null, h('small', {}, [r.r, r.c, r.p, r.b].filter(Boolean).map((x, i) => [i ? ' · ' : '', h('bdi', {}, x)])), h('i', {}, 'تعديل'));
  const line = (r, v) => h('tr', { class: r.edited && 'edited' }, h('td', { class: 'act' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => editRecord(r) }, 'تعديل')), v.map((x, i) => h('td', { class: /اسم/.test(heads[i]) && 'name' }, h('bdi', {}, x), i === 0 && fee(r))));
  const fillRows = () => {
    const rows = shown(), part = rows.slice(0, limit);
    list.replaceChildren(...phone.matches ? part.map(card) : table(comp, part).rows.map((v, i) => line(part[i], v)));
    if (!rows.length) list.append(phone.matches ? h('p', { class: 'empty' }, 'لا توجد نتائج') : h('tr', {}, h('td', { colSpan: heads.length + 1, class: 'empty' }, 'لا توجد نتائج')));
    count.textContent = ui.search ? `${rows.length} من ${comp.rows.length}` : `${comp.rows.length} سجل`;
    more.hidden = rows.length <= limit; more.textContent = `عرض المزيد (${rows.length - limit})`;
  };
  more.onclick = () => { limit += 300; fillRows(); };
  const name = `بيانات ${nice(comp)} ${YEAR}`, o = { name: `${nice(comp)} ${YEAR}`, date: '' }, warn = checks(comp);
  const full = c => { const t = table(c, c.rows); return c.rows.some(r => r.fee) ? { heads: [...t.heads, 'الحالة'], rows: t.rows.map((v, i) => [...v, c.rows[i].fee ? 'رسوم' : 'معتمد']) } : t; };
  const part = c => ({ name: nice(c), title: `بيانات ${nice(c)}`, ...full(c) }), t = full(comp);
  fillRows();
  return [
    h('section', { class: 'card bar' }, h('label', { class: 'grow' }, h('span', { class: 'sr' }, 'بحث'), h('input', { type: 'search', placeholder: 'ابحث بالاسم أو الجوال أو الشريحة أو الحجل', value: ui.search, oninput: e => { ui.search = e.target.value; limit = 100; fillRows(); } })), count),
    ...changes(),
    warn.length ? h('details', { class: 'card warn' }, h('summary', {}, `${warn.length} تنبيه على الشرائح والحجول يحتاج مراجعة`), h('ul', {}, warn.map(([t, v, w, x]) => h('li', {}, h('b', {}, t), v && h('bdi', { class: 'num' }, v), h('span', {}, w), x && h('em', {}, x))))) : null,
    h('section', { class: 'card flush' }, phone.matches ? list : h('div', { class: 'scroll', tabIndex: 0 }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, h('span', { class: 'sr' }, 'تعديل')), heads.map(x => h('th', { scope: 'col' }, x)))), list)), more),
    h('details', { class: 'card' }, h('summary', {}, 'تصدير كل البيانات'), h('div', { class: 'row exports' },
      button('إكسل', async () => download(name + '.xlsx', await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), [part(comp)], o), XLSX)),
      button('PDF', () => pdf(dataPages(`بيانات ${nice(comp)}`, t.heads, t.rows, o), name)),
      button('Word', async () => download(name + '.docx', await (await office()).dataDocx(await lib('docx.min.js', 'docx'), `بيانات ${nice(comp)}`, t.heads, t.rows, o))),
      button('كل المسابقات في ملف إكسل واحد', async () => download(`بيانات كل المسابقات ${YEAR}.xlsx`, await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), DATA.comps.map(part), { name: `بيانات المسابقات ${YEAR}`, date: '' }), XLSX), 'btn ghost'))),
  ];
}

// ---------- draw tab
const stageBar = () => stagesOf().length > 1 && pick('المرحلة', stagesOf().map(s => [s, STAGE[s]]), stage, v => { stage = v; render(); });
const noPool = () => h('section', { class: 'card empty' }, h('p', {}, `ما في متأهلين إلى ${STAGE[stage]} بعد. سجل نتائج ${STAGE[stagesOf()[stagesOf().indexOf(stage) - 1]]} أولًا، والمتأهلون يوصلون هنا تلقائيًا.`), h('div', { class: 'row center' }, button('فتح النتائج', () => { stage = stagesOf()[stagesOf().indexOf(stage) - 1]; tabName = 'results'; render(); })));
function usual(n) {
  if (stage === 'semi') return Math.min(5, n);
  if (stage === 'final') return 1;
  return { hadad: Math.max(1, Math.floor(n / 35)), tala: Math.min(n, Math.max(26, Math.ceil(n / 5))) }[comp.kind] || 1;
}
const feesLast = () => comp.kind === 'tala' && stage === 'main';
function sizesText(z) {
  const runs = []; for (const n of z) runs.at(-1)?.n === n ? runs.at(-1).c++ : runs.push({ n, c: 1 });
  let at = 1; return runs.map(({ n, c }) => { const t = `${c > 1 ? `من ${at} إلى ${at + c - 1}` : `رقم ${at}`} فيها ${birdsText(n)}`; at += c; return t; }).join('، و');
}
// What the finished draw does against each rule, in plain words.
function verdict(d) {
  const P = crowdOf(), rows = d.groups.map(g => known(comp, g)), v = review(rows, P, { feesLast: feesLast() }), G = rows.length, L = p => P.list[p].label, on = (g, n = 1) => `${d.label} ${g + 1}`;
  const good = [], bad = [], uniq = (list, key) => [...Map.groupBy ? Map.groupBy(list, key) : list.reduce((m, x) => m.set(key(x), [...(m.get(key(x)) || []), x]), new Map())];
  if (G > 1) good.push(`${groupsText(G)}: ${sizesText(v.sizes)}`);
  if (feesLast() && v.feeGroups.length) (v.feesOk ? good : bad).push(v.feesOk ? `طيور الرسوم كلها في آخر المجموعات (${v.feeGroups.map(g => g + 1).join('، ')})` : 'فيه طيور رسوم خارج آخر المجموعات');
  if (G > 1) {
    if (!v.family.length) good.push('ما في إخوة أو أولاد عم في مجموعة واحدة');
    for (const [, list] of uniq(v.family, x => x.p + '-' + x.q)) { const { p, q } = list[0], big = [p, q].find(x => rows.every(g => g.some(r => P.of.get(r.k) === x))); bad.push(`${L(p)} و${L(q)} في مجموعة واحدة (${list.map(x => x.g + 1).join('، ')})${big != null ? `، لأن ${L(big)} عنده طير في كل المجموعات` : ''}`); }
    for (const { p, n } of v.twice) { const c = rows.map(g => g.filter(r => P.of.get(r.k) === p).length), most = Math.max(...c); (most > 2 ? bad : good).push(`${L(p)} عنده ${birdsText(n)}: ${[...new Set(c)].sort((a, b) => b - a).map(x => `${birdsText(x)} في ${groupsText(c.filter(y => y === x).length)}`).join('، و')}`); }
    for (const [p, list] of uniq(v.crowded, x => x.p)) bad.push(`${L(p)} له طيرين في مجموعة واحدة (${list.map(x => x.g + 1).join('، ')})${feesLast() && rows.flat().filter(r => r.fee && P.of.get(r.k) === p).length > v.feeGroups.length ? '، لأن طيور الرسوم عنده أكثر من مجموعات الرسوم' : ''}`);
    if (!v.crowded.length && !v.twice.length) good.push('ما في مشارك له طيرين في مجموعة واحدة');
    if (v.gaps.length) good.push(`أقل مسافة بين طيرين لنفس المشارك في المجموعة: ${birdsText(Math.min(...v.gaps.map(x => x.min)))}`);
  } else {
    const tight = v.gaps.filter(x => x.min < BETWEEN);
    if (v.gaps.length > tight.length) good.push(`بين كل طيرين لنفس المشارك ${birdsText(Math.min(...v.gaps.filter(x => x.min >= BETWEEN).map(x => x.min)))} على الأقل، وتوصل ${birdsText(Math.max(...v.gaps.map(x => x.max)))}`);
    for (const x of tight) bad.push(`${L(x.p)}: ${birdsText(x.n)} من ${rows[0].length}، أقل مسافة بينها ${x.min ? birdsText(x.min) : 'صفر'}${x.can <= x.min ? '، وهذه أوسع مسافة ممكنة' : `، والممكن له وحده ${birdsText(x.can)}`}`);
    if (!v.near.length) good.push('الإخوة وأولاد العم متباعدين 5 طيور أو أكثر'); else for (const x of v.near) bad.push(`${L(x.p)} و${L(x.q)}: المسافة بينهم ${x.min ? birdsText(x.min) : 'صفر'}`);
  }
  return h('ul', { class: 'verdict' }, good.map(x => h('li', {}, x)), bad.map(x => h('li', { class: 'no' }, x)));
}
function familyList() {
  const P = crowdOf(), on = P.pairs.filter(x => x.on), k = sealed.kin[comp.name] || {}, list = h('ul', { class: 'log' });
  const keep = fn => saveSealed(s => { const z = s.kin[comp.name] = { links: [], off: [], ...s.kin[comp.name] }; fn(z); }).then(render);
  const fillIn = q => list.replaceChildren(...P.pairs.filter(x => !q || fold(x.key).includes(fold(q))).map(x => h('li', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.on, onchange: () => keep(z => { if (x.given) z.links = z.links.filter(l => pairKey(...l) !== x.key); else z.off = x.on ? [...z.off, x.key] : z.off.filter(y => y !== x.key); }) }), h('span', {}, `${P.list[x.i].label} و${P.list[x.j].label}`, h('small', {}, ` ${x.why}`))))));
  fillIn('');
  const names = 'names-' + comp.name.replace(/\s/g, '-'), a = h('input', { list: names, 'aria-label': 'المشارك الأول', placeholder: 'المشارك الأول' }), b = h('input', { list: names, 'aria-label': 'المشارك الثاني', placeholder: 'المشارك الثاني' });
  return h('details', { open: ui.kin, ontoggle: e => { ui.kin = e.target.open; } }, h('summary', {}, on.length ? `الإخوة وأولاد العم والعائلات: ${on.length}` : 'ما لقيت إخوة أو أولاد عم'),
    h('p', { class: 'muted' }, 'عرفتهم من الأسماء. شيل العلامة عن أي اثنين ليسوا أقارب، أو أضف قرابة ناقصة.'), P.pairs.length > 8 && h('input', { type: 'search', placeholder: 'ابحث باسم', 'aria-label': 'بحث في الأقارب', oninput: e => fillIn(e.target.value) }), h('div', { class: 'short' }, list),
    h('div', { class: 'fields' }, a, b, button('إضافة قرابة', async () => { const has = new Set(P.list.map(p => p.label)); if (!has.has(a.value) || !has.has(b.value) || a.value === b.value) return toast('اختر اسمين من القائمة', true); await keep(z => { z.links.push([a.value, b.value]); }); }, 'btn ghost')), h('datalist', { id: names }, P.list.map(p => h('option', { value: p.label }))));
}
function drawTab() {
  const d = drawOf(), list = pool(), n = list.length, map = byKey.get(comp.name), out = [stageBar()];
  if (!n) return [...out, noPool(), backup()];
  const cfg = setting(), groups = Math.min(n, cfg.groups || d?.groups.length || usual(n)), auto = usual(n), sizes = groupSizes(n, cfg.groups ? groups : auto), label = cfg.label ?? d?.label ?? 'المجموعة', fees = list.filter(r => r.fee).length, spread = cfg.spread !== false;
  const locked = d?.approved;
  const go = async () => {
    if (!locked && d?.run && !await ask({ title: 'إعادة القرعة', body: 'القرعة المنشورة تنحفظ في سجل القرعات وتقدر ترجعها، وتحل محلها قرعة جديدة على هذا الجهاز.', yes: 'إعادة القرعة' })) return;
    if (locked && !await ask({ title: 'هذه القرعة معتمدة', body: [`لو عملت قرعة جديدة، ترتيب ${nice(comp)} يتغير وأي كشوف مطبوعة من القرعة القديمة ما عادت صحيحة.`, 'القرعة القديمة تنحفظ في سجل القرعات وتقدر ترجعها.'], yes: 'اعمل قرعة جديدة', danger: true, check: 'فاهم، وأبغى أستبدل القرعة المعتمدة' })) return;
    await new Promise(ok => setTimeout(ok, 30));
    const result = runDraw(list, { sizes, people: crowdOf(), feesLast: feesLast(), spread });
    save(s => { if (d) archive(s, d); s.draws[slot()] = { groups: result.map(g => g.map(r => r.k)), label, at: new Date().toISOString() }; });
    if (ui.only) delete ui.only[slot()];
    ui.fix = null; ui.fresh = true; render(); navigator.storage?.persist?.().catch(() => {});
  };
  // Changes by hand: the draw as it was goes to the log first, and a changed draw needs approval again.
  const rewrite = fn => save(s => { const x = structuredClone(drawOf()); fn(x); delete x.official; delete x.run; x.approved = false; x.edited = new Date().toISOString(); s.draws[slot()] = x; });
  const startFix = async () => {
    if (locked && !await ask({ title: 'هذه القرعة معتمدة', body: ['أي تبديل يغير الترتيب، والكشوف المطبوعة منها ما عادت صحيحة.', 'القرعة الحالية تنحفظ في سجل القرعات وتقدر ترجعها.'], yes: 'تعديل القرعة', danger: true, check: 'فاهم، وأبغى أعدل القرعة المعتمدة' })) return;
    save(s => archive(s, d)); ui.fix = slot(); ui.held = null; ui.seek = ''; render(); view.querySelector('.result').scrollIntoView({ block: 'start' });
  };
  const tapBird = k => {
    if (!ui.held || ui.held === k) { ui.held = ui.held === k ? null : k; return paintFix(); }
    const a = ui.held, y = scrollY; ui.held = null;
    rewrite(x => { x.groups = x.groups.map(g => g.map(z => z === a ? k : z === k ? a : z)); });
    render(); scrollTo(0, y); toast(`تبدل ${map.get(a)?.n} مع ${map.get(k)?.n}`);
  };
  const paintFix = () => {
    const q = fold(ui.seek || ''), say = view.querySelector('.fixbar b'); if (!say) return;
    say.textContent = ui.held ? `اضغط الطير اللي يتبدل مع ${map.get(ui.held)?.n}` : 'اضغط الطير اللي تبي تنقله';
    for (const g of view.querySelectorAll('.result article')) { let any = false; for (const b of g.querySelectorAll('.bird')) { const r = map.get(b.dataset.k), hit = !q || fold(`${r?.n} ${r?.t} ${r?.r} ${r?.c} ${r?.no}`).includes(q) || b.dataset.k === ui.held; b.closest('li').hidden = !hit; any ||= hit; b.setAttribute('aria-pressed', String(b.dataset.k === ui.held)); } g.hidden = !any; }
  };
  const late = d && drift(), catchUp = async () => {
    if (!await ask({ title: 'تحديث القرعة بدون إعادتها', body: [late.added.length ? `ينضاف ${birdsText(late.added.length)} في مجموعات مناسبة حسب الشروط، وباقي الترتيب ما يتغير.` : '', late.gone.length ? `ينشال من القرعة ${birdsText(late.gone.length)} ما عاد في القائمة.` : ''].filter(Boolean), yes: 'تحديث القرعة', ...(locked ? { danger: true, check: 'فاهم إن هذه القرعة معتمدة' } : {}) })) return;
    save(s => archive(s, d)); const gone = new Set(late.gone);
    rewrite(x => { const rows = x.groups.map(g => known(comp, g.filter(k => !gone.has(k)))); x.groups = insert(rows, late.added, crowdOf(), { feesLast: feesLast() }).map(g => g.map(z => z.k)); });
    render(); toast('تحدثت القرعة');
  };
  const G = sizes.length;
  out.push(step(1, 'المشاركون', !!d, h('p', {}, fees ? `${birdsText(n)}: ${n - fees} معتمد و${fees} رسوم` : birdsText(n)),
    comp.rows.some(r => r.fee) && stage === 'main' && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: cfg.fees !== false, onchange: e => setSetting('fees', e.target.checked) }), 'إدخال طيور الرسوم في القرعة'), comp.kind !== 'saluki' && familyList()));
  out.push(step(2, 'القرعة', !!d,
    h('ul', { class: 'rules' }, [G > 1 ? `${groupsText(G)}: ${sizesText(sizes)}` : 'قائمة واحدة لكل المسابقة',
      spread && (G > 1 ? 'الإخوة وأولاد العم في مجموعات مختلفة، وطيور المشارك موزعة على المجموعات' : 'مسافة 5 طيور أو أكثر بين طيور نفس المشارك، وتزيد لمن طيوره أقل'),
      feesLast() && fees > 0 && 'طيور الرسوم في آخر المجموعات'].filter(Boolean).map(x => h('li', {}, x))),
    h('div', { class: 'row' }, button(d ? 'إعادة القرعة' : 'ابدأ القرعة', go, d ? 'btn ghost' : 'btn big')),
    h('details', {}, h('summary', {}, 'تغيير الإعدادات'), h('div', { class: 'fields' },
      h('label', {}, 'عدد المجموعات', h('input', { type: 'number', min: 1, max: n, value: G, inputMode: 'numeric', onchange: e => { const v = Math.max(1, Math.min(n, Math.round(+e.target.value) || auto)); setSetting('groups', v === auto ? undefined : v); } }), h('small', {}, `المعتاد ${auto}`)),
      h('label', {}, 'التسمية', h('select', { onchange: e => setSetting('label', e.target.value) }, ['المجموعة', 'الشوط'].map(x => h('option', { selected: x === label }, x))))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: spread, onchange: e => setSetting('spread', e.target.checked) }), 'تطبيق شروط الأقارب والمسافات'),
      comp.kind === 'dawo' && stage === 'main' && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: direct(), onchange: e => setSetting('direct', e.target.checked, comp.name) }), 'نهائي مباشر بدون تصفيات'))));
  if (d) {
    const fresh = ui.fresh, fixing = ui.fix === slot(); ui.fresh = false;
    out.push(driftNote(), late.added.length || late.gone.length ? h('div', { class: 'row' }, button('تحديث القرعة بدون إعادتها', catchUp)) : null, editNote(), step(3, 'المراجعة والاعتماد', locked, h('span', { class: 'tag' + (locked ? ' ok' : '') }, d.official && locked ? `القرعة الرسمية ${dateText(d.at.slice(0, 10))}` : locked ? 'معتمدة' : d.edited ? 'معدلة يدويًا، غير معتمدة' : d.run ? `نفذت ${dateText(d.at.slice(0, 10))}` : 'غير معتمدة'), !d.official && verdict(d),
      h('div', { class: 'row' }, !locked && button('اعتماد القرعة', async () => { if (await ask({ title: 'اعتماد القرعة', body: 'بعد الاعتماد تنقفل القرعة، ولا تتغير إلا بتأكيد منك.', yes: 'اعتماد' })) { save(s => { s.draws[slot()] = { ...structuredClone(drawOf()), approved: true }; }); ui.fix = null; render(); toast('اعتمدت القرعة'); } }, 'btn gold'), button('طباعة الكشوف', () => { tabName = 'sheets'; render(); scrollTo(0, 0); }, locked ? 'btn' : 'btn ghost'))),
      h('section', { class: 'card result' }, h('div', { class: 'row between' }, h('h2', {}, 'نتيجة القرعة'), !fixing && button('تعديل القرعة يدويًا', startFix, 'btn ghost')),
      fixing && h('div', { class: 'fixbar' }, h('b', {}), h('div', { class: 'row' }, h('input', { type: 'search', placeholder: 'ابحث بالاسم أو الشريحة أو الحجل', 'aria-label': 'بحث في القرعة', value: ui.seek || '', oninput: e => { ui.seek = e.target.value; paintFix(); } }), button('خلصت', () => { ui.fix = null; ui.held = null; render(); }))),
      h('div', { class: 'groups' + (fresh ? ' fresh' : '') }, d.groups.map((g, i) => h('article', { style: `--i:${Math.min(i, 24)}` }, h('h3', {}, d.groups.length > 1 ? `${d.label} ${i + 1}` : nice(comp), h('span', {}, g.length)), h('ol', {}, g.map((k, n) => { const r = map.get(k), bird = fixing && r; return h('li', { 'data-n': n + 1 }, r ? [bird ? h('button', { type: 'button', class: 'bird', 'data-k': k, onclick: () => tapBird(k) }, 'تبديل') : '', h('span', {}, r.t || r.n, fee(r), r.t && r.t !== r.n && h('small', {}, r.n)), h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || r.no)] : h('em', {}, 'لم يعد مسجلًا')); })))))));
  }
  out.push(oldDraws());
  if (ui.fix === slot()) queueMicrotask(paintFix);
  return out;
}
const archive = (s, d) => { s.archive.unshift({ ...d, slot: slot(), closed: new Date().toISOString() }); s.archive.length = Math.min(s.archive.length, 60); };
function oldDraws() {
  const old = saved.archive.map((a, i) => [a, i]).filter(([a]) => a.slot === slot());
  return old.length ? h('details', { class: 'card' }, h('summary', {}, `سجل القرعات السابقة (${old.length})`), h('ul', { class: 'log' }, old.map(([a, i]) => h('li', {}, h('span', {}, `${when(a.at)}، ${groupsText(a.groups.length)}${a.approved ? '، معتمدة' : ''}`), button('رجوع لها', async () => {
    if (!await ask({ title: 'الرجوع لقرعة سابقة', body: 'القرعة الحالية تنحفظ في السجل، وتحل هذه محلها.', yes: 'رجوع', danger: true })) return;
    const now = drawOf(); save(s => { const [back] = s.archive.splice(i, 1), { slot: _, closed: __, ...d } = back; if (now) archive(s, now); s.draws[slot()] = d; }); render();
  }, 'btn ghost small'))))) : null;
}

// ---------- sheets tab
const planOf = (groups, pages) => groups.map((_, i) => pages.filter(p => p.group === i));
function exportsRow(kind, type, groups, o, pages, name, extra) {
  return h('div', { class: 'row exports' }, button('طباعة', () => print(pages), 'btn big'), button('PDF', () => pdf(pages, name)),
    button('إكسل', async () => download(name + '.xlsx', await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), kind, type, groups, o, planOf(groups, pages)), XLSX)),
    button('Word', async () => download(name + '.docx', await (await office()).sheetsDocx(await lib('docx.min.js', 'docx'), kind, type, groups, o, planOf(groups, pages)))), extra);
}
function preview(pages) {
  const shown = h('div', { class: 'preview' }), rest = h('button', { type: 'button', class: 'btn ghost wide' });
  const add = n => { const at = shown.children.length; for (const p of pages.slice(at, at + n)) { const x = h('div', { class: 'sheet' }); x.innerHTML = toSvg(p); shown.append(x); } const left = pages.length - shown.children.length; rest.hidden = !left; rest.textContent = `عرض باقي الصفحات (${left})`; };
  rest.onclick = () => add(40); add(phone.matches ? 2 : 6);
  return [h('p', { class: 'muted center' }, 'معاينة ' + plural(pages.length, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة')), shown, rest];
}
const dateField = o => h('label', {}, 'التاريخ', h('input', { type: 'date', value: ui.date, onchange: e => { ui.date = e.target.value; render(); } }), h('small', {}, o.date));
// One date for all the chosen groups.
function hadadField(on) {
  const days = [...new Set(on.map(hadadDay))], day = days.length === 1 ? days[0] : '';
  return h('label', {}, 'تاريخ الهدد', h('input', { type: 'date', value: day, onchange: e => setSetting('days', { ...setting().days, ...Object.fromEntries(on.map(n => [n, e.target.value])) }) }), h('small', {}, days.length > 1 ? 'للمجموعات المختارة تواريخ مختلفة. اختيار تاريخ هنا يوحدها.' : day ? `${dateText(day)}، ${on.length > 1 ? 'لكل المجموعات المختارة' : 'لهذه المجموعة'}` : 'بدون تاريخ تبقى الخانة فاضية للكتابة باليد.'));
}
function sheetsTab() {
  const d = drawOf(), out = [stageBar()];
  if (!pool().length && !d) return [...out, noPool()];
  if (!d && comp.kind === 'hadad') return [...out, h('section', { class: 'card empty' }, h('p', {}, 'كشوف هدد التحدي تنطبع لكل مجموعة على حدة، فاعمل القرعة أولًا.'), h('div', { class: 'row center' }, button('فتح القرعة', () => { tabName = 'draw'; render(); })))];
  const all = sheetGroups(), groups = chosen(), o = options(), pages = sheetPages(comp.kind, ui.type, groups, o), name = fileName(), on = wanted();
  const set = (k, v) => { ui[k] = v; render(); }, show = list => { const y = scrollY; (ui.only ||= {})[slot()] = list.sort((a, b) => a - b); render(); scrollTo(0, y); };
  // With every group chosen, a tap starts a new choice with that group alone; after that each tap adds or removes one.
  const tap = n => show(on.length === all.length ? [n] : on.includes(n) ? on.length > 1 ? on.filter(x => x !== n) : on : [...on, n]);
  // Names then تفريغ of the same group, ready for one print run.
  const both = () => { const two = ['names', 'taf'].map(t => { const g = chosen(t), p = sheetPages(comp.kind, t, g, o); return g.map((_, i) => p.filter(x => x.group === i)); }); return two[0].flatMap((p, i) => [...p, ...two[1][i]]); };
  out.push(h('section', { class: 'card' },
    h('div', { class: 'row between' }, pick('نوع الكشف', [['names', 'كشف الأسماء'], ['taf', 'كشف التفريغ']], ui.type, v => set('type', v)), h('span', { class: 'tag' + (d?.approved ? ' ok' : '') }, !d ? 'بترتيب التسجيل، بدون قرعة' : d.approved ? 'من القرعة المعتمدة' : 'من قرعة غير معتمدة')),
    all.length > 1 && h('fieldset', { class: 'choose' }, h('legend', {}, 'اختر مجموعة أو أكثر'), h('div', { class: 'chips' }, h('button', { type: 'button', 'aria-pressed': String(on.length === all.length), onclick: () => show(on.length === all.length ? [1] : all.map(g => g.n)) }, 'الكل'), all.map(g => h('button', { type: 'button', 'aria-label': `${d.label} ${g.n}`, 'aria-pressed': String(on.length < all.length && on.includes(g.n)), onclick: () => tap(g.n) }, g.n))),
      h('p', { class: 'muted' }, `المختار: ${wantedText() || `كل المجموعات (${all.length})`}`)),
    h('div', { class: 'fields' }, comp.kind === 'hadad' ? hadadField(on) : dateField(o),
      ui.type === 'taf' && !isFinal() && ['tala', 'saluki'].includes(comp.kind) && h('label', {}, 'عدد المتأهلين', h('input', { type: 'number', min: 0, max: 8, value: qualify(), inputMode: 'numeric', onchange: e => setSetting('through', Math.max(0, Math.min(8, Math.round(+e.target.value) || 0))) }), h('small', {}, 'صفر يخفي الخانة'))),
    comp.rows.some(r => r.t) && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.team, onchange: e => set('team', e.target.checked) }), 'إظهار اسم الفريق بدل اسم المالك لمن له فريق'),
    groups.some(g => g.rows.some(r => r.fee)) && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.fees, onchange: e => set('fees', e.target.checked) }), 'كتابة «رسوم» بجانب الأسماء اللي عليها رسوم'),
    h('div', { class: 'row exports' }, button('طباعة الأسماء والتفريغ', () => print(both()), 'btn gold'), button('PDF للأسماء والتفريغ', () => pdf(both(), fileName('كشف أسماء وتفريغ')), 'btn ghost')),
    exportsRow(comp.kind, ui.type, groups, o, pages, name, ui.type === 'names' && button('إكسل بدون تنسيق لجهاز الحساس', async () => download(`${name} بدون تنسيق.xlsx`, await (await office()).sensorXlsx(await lib('exceljs.min.js', 'ExcelJS'), groups, o), XLSX), 'btn ghost'))), driftNote(), editNote(), ...preview(pages));
  return out;
}

// ---------- results tab
const REPORTS = { main: 'المتأهلون', win: 'الفائزون', groups: 'ملخص المجموعات', full: 'النتائج كاملة' };
const nextStage = () => stagesOf()[stagesOf().indexOf(stage) + 1];
function resultTable(type) {
  const rule = RULES[comp.kind], groups = orderOf(), marks = marksOf(), map = byKey.get(comp.name), place = new Map(), many = groups.length > 1, label = drawOf()?.label || 'المجموعة';
  groups.forEach((g, i) => g.forEach((k, j) => place.set(k, [i + 1, j + 1])));
  const rows = keys => keys.map((k, i) => k && map.get(k) && { ...map.get(k), key: k, at: i }).filter(Boolean), t = tally(groups.flat(), marks);
  const num = { head: 'م', w: 6, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, name = w => ({ head: 'الاسم', w, size: 12, align: 'r', pad: 5, get: shownName });
  const who = comp.kind === 'saluki' ? [name(36), { head: 'اسم السلق', w: 15, size: 12, get: r => r.b }, { head: 'اللون', w: 10, size: 11, get: r => r.l }, { head: 'رقم الشريحة', w: 21, size: 10.5, ltr: true, get: r => r.c }]
    : comp.kind === 'hadad' ? [name(40), { head: 'رقم الطلب', w: 12, size: 11.5, ltr: true, get: r => r.no }, { head: 'الشريحة', w: 22, size: 10.5, ltr: true, get: r => chips(r).join('\n') }]
      : [name(38), { head: 'الحجل', w: 24, size: 11.5, ltr: true, get: r => r.r }];
  const time = rule.clock ? [{ head: 'التوقيت', w: 14, size: 12, ltr: true, get: r => marks[r.key]?.t || '' }] : [], turn = { head: 'ترتيب القرعة', headSize: 10, w: 10, size: 12, get: r => place.get(r.key)[1] }, from = { head: 'متأهل من المجموعة', headSize: 10, w: 13, size: 12, get: r => place.get(r.key)[0] };
  const foot = `إجمالي المشاركين: ${t.all}     الحضور: ${t.here}     الغياب: ${t.away}     المستبعد: ${t.out}${t.blank ? `     لم يُسجل: ${t.blank}` : ''}`;
  if (type === 'win') return { title: `الفائزون في مسابقة ${nice(comp)}`, rows: rows(winners(comp.kind, groups, marks).keys), foot: '', cols: [{ head: 'المركز', w: 12, size: 12, get: r => ['الأول', 'الثاني', 'الثالث'][r.at] }, ...who, ...time, turn] };
  if (type === 'main') { const next = nextStage(); return { title: `المتأهلون إلى ${next === 'semi' ? 'تصفيات' : next === 'final' ? 'نهائي' : ''} ${nice(comp)}`, rows: rows(passed(comp, stage).keys), foot, cols: [num, ...who, ...time, many ? from : turn] }; }
  if (type === 'groups') return { title: `ملخص نتائج ${stageWord()}${nice(comp)}`, foot, rows: groups.map((g, i) => ({ i, t: tally(g, marks), win: g.filter(k => marks[k]?.s === 'ت') })), cols: [{ head: label, w: 12, size: 12, get: r => r.i + 1 }, ...[['المشاركون', 'all'], ['الحضور', 'here'], ['الغياب', 'away'], ['المستبعد', 'out']].map(([head, k]) => ({ head, w: 11, size: 12, get: r => r.t[k] })), ...comp.kind === 'hadad' ? [{ head: 'المتأهلون', w: 14, size: 12, get: r => r.win.length }] : [{ head: 'النتيجة / اسم المتأهل', w: 44, size: 12, get: r => r.win.map(k => map.get(k)).filter(Boolean).map(shownName).join('\n') || 'لم يتأهل' }]] };
  const say = k => { const m = marks[k] || {}; return m.s === 'غ' ? 'غائب' : m.s === 'م' ? 'مستبعد' : passes.has(k) ? 'متأهل' : m.s || m.t || m.w ? 'حضر' : ''; }, passes = new Set(isFinal() ? [] : passed(comp, stage).keys);
  const sorted = rule.timed ? byTime(groups.flat(), marks) : [], rest = groups.flat().filter(k => !sorted.includes(k));
  return { title: `نتائج ${stageWord()}${nice(comp)}`, rows: rows([...sorted, ...rest]), foot, cols: [num, ...many ? [{ head: label, w: 11, size: 11, get: r => place.get(r.key)[0] }] : [], ...who, ...time, { head: 'الحالة', w: 11, size: 11.5, get: r => say(r.key) }] };
}
function resultsTab() {
  const rule = RULES[comp.kind], groups = orderOf(), final = isFinal(), d = drawOf(), out = [stageBar()], map = byKey.get(comp.name);
  if (!groups.flat().length) return [...out, noPool()];
  if (comp.kind === 'dawo' && stage === 'main' && !direct()) out[0] ||= null;
  const shut = !!saved.results[slot()]?.done, G = groups.length, at = Math.min(ui.group[slot()] ?? 0, G - 1), g = groups[at].filter(k => map.has(k));
  const put = (k, x) => save(s => { const r = s.results[slot()] ||= { marks: {} }, m = { ...r.marks[k], ...x }; for (const z of Object.keys(m)) if (m[z] === '' || m[z] == null) delete m[z]; if (Object.keys(m).length) r.marks[k] = m; else delete r.marks[k]; r.at = new Date().toISOString(); });
  const total = h('div', { class: 'tally' }), here = h('div', { class: 'tally small' }), outcome = h('div'), lines = h('ol', { class: 'marks' });
  const counts = t => [['المشاركون', t.all], ['الحضور', t.here], ...rule.timed || final ? [] : [['المتأهلون', t.through]], ['الغياب', t.away], ['المستبعد', t.out], ['لم يُسجل', t.blank]].map(([x, n]) => h('div', {}, h('b', {}, n), h('span', {}, x)));
  const paint = () => {
    const marks = marksOf(), all = groups.flat().filter(k => map.has(k));
    total.replaceChildren(...counts(tally(all, marks))); here.replaceChildren(...G > 1 ? counts(tally(g, marks)) : []);
    const w = final ? winners(comp.kind, groups, marks) : passed(comp, stage), names = w.keys.map((k, i) => k && map.has(k) && h('li', { value: i + 1 }, h('span', {}, map.get(k).t || map.get(k).n), h('bdi', {}, marks[k]?.t || (comp.kind === 'saluki' ? map.get(k).b : map.get(k).r || map.get(k).no)))).filter(Boolean);
    outcome.replaceChildren(h('h3', {}, final ? 'الفائزون' : `المتأهلون إلى ${STAGE[nextStage()]}${names.length ? ` (${names.length})` : ''}`), names.length ? h('ol', { class: 'top3' }, names) : h('p', { class: 'muted' }, 'ما تسجل أحد بعد'), w.tie ? h('p', { class: 'note bad' }, final ? 'فيه تعادل في التوقيت بين أصحاب المراكز، راجع اللجنة.' : 'فيه تعادل على آخر مركز متأهل، دخلوا كلهم في القائمة. راجع اللجنة.') : '');
  };
  // The three places are given by hand where the clock does not decide.
  const row = (k, i) => {
    const r = map.get(k), li = h('li'), draw = () => {
      const m = marksOf()[k] || {}, now = m.s || (m.t || m.w ? 'ح' : '');
      const tap = (v, t) => h('button', { type: 'button', 'data-s': v, 'aria-pressed': String(now === v), disabled: shut, onclick: () => {
        const on = now !== v; if (on && v === 'ت' && rule.each) { const has = g.filter(x => x !== k && marksOf()[x]?.s === 'ت'), max = passCount(); if (max === 1 && has.length) { for (const x of has) put(x, { s: 'ح' }); put(k, { s: v }); lines.replaceChildren(...g.map(row)); paint(); return; } if (max > 1 && has.length >= max) return toast(`عدد المتأهلين في المجموعة ${max}، شيل واحد أولًا`, true); }
        put(k, { s: on ? v : '', ...(on && (v === 'غ' || v === 'م') ? { w: '' } : {}) }); draw(); paint(); } }, t);
      const input = rule.clock && h('input', { type: 'text', inputMode: 'decimal', dir: 'ltr', value: m.t || '', disabled: shut || now === 'غ', placeholder: rule.clock === 's' ? '19.525' : '00:34:10', 'aria-label': `توقيت ${r.t || r.n}`, enterKeyHint: 'next',
        onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const f = [...lines.querySelectorAll('input:not(:disabled)')]; (f[f.indexOf(e.target) + 1] || e.target).focus(); if (document.activeElement === e.target) e.target.blur(); } }, onfocus: e => e.target.select(),
        onchange: e => { const t = readTime(e.target.value, rule.clock); e.target.classList.toggle('wrong', t === null); if (t === null) return toast(rule.clock === 's' ? 'اكتب التوقيت مثل 19.525' : 'اكتب التوقيت مثل 00:34:10', true); put(k, { t }); e.target.value = t; const b = li.querySelector('[data-s="ح"]'), x = marksOf()[k] || {}; if (!x.s) b.setAttribute('aria-pressed', String(!!t)); paint(); } });
      const place = final && !rule.timed && h('select', { 'aria-label': `مركز ${r.t || r.n}`, disabled: shut || now === 'غ' || now === 'م', onchange: e => { const w = +e.target.value; if (w) for (const x of g) if (x !== k && marksOf()[x]?.w === w) put(x, { w: '' }); put(k, { w: w || '' }); lines.replaceChildren(...g.map(row)); paint(); } }, [['', 'المركز'], [1, 'الأول'], [2, 'الثاني'], [3, 'الثالث']].map(([v, t]) => h('option', { value: v, selected: (m.w || '') === v }, t)));
      li.replaceChildren(h('i', {}, i + 1), h('div', { class: 'who' }, h('b', {}, r.t || r.n), h('small', {}, r.t && r.t !== r.n ? `${r.n} · ` : '', h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || (comp.kind === 'hadad' ? `طلب ${r.no}` : r.no)), comp.kind !== 'saluki' && r.c ? [' · ', h('bdi', {}, chips(r).at(-1).slice(-5))] : '')), h('div', { class: 'set' }, input || '', place || '', h('div', { class: 'state', role: 'group', 'aria-label': `حالة ${r.t || r.n}` }, tap('ح', 'حضر'), !final && !rule.timed && tap('ت', 'متأهل'), tap('غ', 'غائب'), tap('م', 'مستبعد'))));
    };
    draw(); return li;
  };
  lines.append(...g.map(row)); paint();
  const move = n => { ui.group[slot()] = n; render(); view.querySelector('.entry')?.scrollIntoView({ block: 'start' }); }, label = d?.label || 'المجموعة';
  if (!d) out.push(h('p', { class: 'note' }, 'هذه المرحلة ما لها قرعة بعد، والأسماء بترتيب التسجيل. الأفضل تعمل القرعة قبل النتائج.'));
  else if (!d.approved) out.push(h('p', { class: 'note' }, 'القرعة غير معتمدة. لو عدتها بعد إدخال النتائج، النتائج تبقى مع الطيور لكن المجموعات تتغير.'));
  out.push(h('section', { class: 'card' }, total, outcome),
    h('section', { class: 'card entry' }, G > 1 && h('div', { class: 'row between pager' }, h('button', { type: 'button', class: 'btn ghost', disabled: !at, onclick: () => move(at - 1) }, 'السابقة'), h('select', { 'aria-label': 'المجموعة', onchange: e => move(+e.target.value) }, groups.map((_, i) => h('option', { value: i, selected: i === at }, `${label} ${i + 1}`))), h('button', { type: 'button', class: 'btn ghost', disabled: at === G - 1, onclick: () => move(at + 1) }, 'التالية')), G > 1 && here,
      shut && h('p', { class: 'note' }, 'النتيجة معتمدة ومقفلة. اضغط «فتح للتعديل» لو تحتاج تصحيح.'), lines,
      h('div', { class: 'row' }, !shut && button('الباقي حضر', () => { for (const k of g) { const m = marksOf()[k] || {}; if (!m.s && !m.t && !m.w) put(k, { s: 'ح' }); } render(); }, 'btn ghost'),
        shut ? button('فتح للتعديل', () => { save(s => { s.results[slot()].done = false; }); render(); }, 'btn ghost') : button('اعتماد النتيجة', async () => { const t = tally(groups.flat(), marksOf()); if (await ask({ title: 'اعتماد النتيجة', body: t.blank ? `باقي ${birdsText(t.blank)} بدون تسجيل. تعتمد النتيجة بدونهم؟` : 'تنقفل النتيجة ولا تتغير إلا لو فتحتها للتعديل.', yes: 'اعتماد' })) { save(s => { (s.results[slot()] ||= { marks: {} }).done = true; }); render(); toast('اعتمدت النتيجة'); } }, 'btn gold')),
      rule.timed && !final && h('details', {}, h('summary', {}, 'تغيير الإعدادات'), h('div', { class: 'fields' }, h('label', {}, 'عدد المتأهلين إلى النهائي', h('input', { type: 'number', min: 1, max: 30, value: passCount(), inputMode: 'numeric', onchange: e => setSetting('through', Math.max(1, Math.min(30, Math.round(+e.target.value) || 10))) }), h('small', {}, 'الأسرع توقيتًا'))))));
  const kinds = final ? ['win', 'full'] : G > 1 ? ['main', 'groups', 'full'] : ['main', 'full'], type = kinds.includes(ui.report) ? ui.report : kinds[0], x = resultTable(type), box = h('section', { class: 'card' }, h('h2', {}, 'طباعة النتائج'), pick('نوع التقرير', kinds.map(k => [k, REPORTS[k]]), type, v => { ui.report = v; render(); view.querySelector('.reports').scrollIntoView({ block: 'start' }); }));
  box.classList.add('reports');
  // The report is worked out when it is opened or printed, so that it always holds the last entries.
  const o = { ...options(), noun: '' }, make = () => { const y = resultTable(type), groups = [{ title: y.title, tab: 'النتائج', rows: y.rows, foot: y.foot }], opts = { ...o, cols: y.cols }; return { groups, opts, pages: sheetPages(comp.kind, 'names', groups, opts), name: `${y.title} ${YEAR}` }; };
  const see = h('div', { class: 'previews' }), act = (t, fn, cls) => button(t, () => { const m = make(); if (!m.groups[0].rows.length) throw new Error('ما في نتائج مسجلة لهذا التقرير بعد'); return fn(m); }, cls);
  box.append(h('div', { class: 'fields' }, dateField(o)), h('div', { class: 'row exports' }, act('طباعة', m => print(m.pages), 'btn big'), act('PDF', m => pdf(m.pages, m.name)),
    act('إكسل', async m => download(m.name + '.xlsx', await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), comp.kind, 'names', m.groups, m.opts, planOf(m.groups, m.pages)), XLSX)), act('Word', async m => download(m.name + '.docx', await (await office()).sheetsDocx(await lib('docx.min.js', 'docx'), comp.kind, 'names', m.groups, m.opts, planOf(m.groups, m.pages)))),
    act('معاينة', m => { see.replaceChildren(...preview(m.pages)); }, 'btn ghost'), button('كل الفائزين في ملف واحد', allWinners, 'btn ghost')), see);
  out.push(box);
  return out;
}
// Winners of every competition whose final has a result, one after the other on the same pages.
async function allWinners() {
  const was = [comp, stage], rows = [];
  for (const c of DATA.comps) { comp = c; stage = stagesOf(c).at(-1); const w = winners(c.kind, orderOf(), marksOf()).keys; w.forEach((k, i) => { const r = k && byKey.get(c.name).get(k); if (r) rows.push([nice(c), ['الأول', 'الثاني', 'الثالث'][i], shownName(r), c.kind === 'saluki' ? r.b : r.r || r.no, marksOf()[k]?.t || '']); }); }
  [comp, stage] = was;
  if (!rows.length) throw new Error('ما في فائزين مسجلين بعد');
  const o = { ...options(), cols: [['المسابقة', 30], ['المركز', 10], ['الاسم', 34, 'r'], ['الحجل / السلق', 20], ['التوقيت', 12]].map(([head, w, align], i) => ({ head, w, size: 11.5, align, ltr: i === 4, get: r => r[i] })) }, title = 'الفائزون في كل المسابقات';
  await pdf(sheetPages('dawo', 'names', [{ title, tab: 'الفائزون', rows, foot: '' }], o), `${title} ${YEAR}`);
}

// ---------- keep and move tab
const VERSION = 'marmi-admin';
function backup() {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const file = e.target.files[0]; if (!file) return;
    let x; try { x = JSON.parse(await file.text()); } catch {}
    e.target.value = '';
    if (x?.kind === VERSION) { x = await unseal(x.box).catch(() => null); if (!x) return toast('الملف ما انفتح. لازم يكون من جهاز مفعل بنفس كلمة المرور.', true); }
    else if (x?.kind !== 'marmi-draws') x = null;
    const names = new Set(DATA.comps.map(c => c.name)), good = x && x.draws && Object.entries(x.draws).every(([k, d]) => names.has(k.split('|')[0]) && Array.isArray(d?.groups) && d.groups.every(g => Array.isArray(g) && g.every(v => typeof v === 'string')));
    if (!good) return toast('هذا ليس ملف نسخة صحيح', true);
    const own = o => Object.entries(o || {}).filter(([k]) => names.has(k.split('|')[0])), count = [`${own(x.draws).length} قرعة`, `${own(x.results).length} نتيجة`, `${Object.keys(x.edits || {}).length} سجل معدل`].join('، ');
    if (!await ask({ title: 'استرجاع من ملف', body: `الملف فيه ${count}. يحل محل نفس القرعات والنتائج والتعديلات على هذا الجهاز، والباقي ما يتغير. القرعات القديمة تنحفظ في السجل.`, yes: 'استرجاع', danger: true })) return;
    save(s => { for (const [k, d] of own(x.draws)) { if (s.draws[k]) s.archive.unshift({ ...s.draws[k], slot: k, closed: new Date().toISOString() }); s.draws[k] = { groups: d.groups, label: d.label === 'الشوط' ? 'الشوط' : 'المجموعة', at: String(d.at || ''), approved: !!d.approved, ...(d.edited ? { edited: String(d.edited) } : {}) }; } for (const [k, v] of own(x.finalists)) if (Array.isArray(v)) s.finalists[k] = v.filter(i => typeof i === 'string'); for (const [k, v] of own(x.results)) if (v?.marks) s.results[k] = v; for (const [k, v] of own(x.set)) s.set[k] = v; });
    if (x.edits) await saveSealed(s => { for (const [k, v] of Object.entries(x.edits)) s.edits[k] = { ...s.edits[k], ...v }; const has = new Set(s.log.map(l => l.at + l.k + l.col)); s.log = [...s.log, ...(x.log || []).filter(l => !has.has(l.at + l.k + l.col))].sort((a, b) => a.at < b.at ? 1 : -1); Object.assign(s.kin, x.kin); });
    render(); toast('رجعت البيانات من الملف');
  } });
  return h('section', { class: 'card' }, h('h2', {}, 'حفظ العمل ونقله لجهاز ثاني'),
    h('p', {}, 'القرعات والنتائج والتعديلات تنحفظ على هذا الجهاز وهذا المتصفح فقط. نزل نسخة كاملة بعد كل يوم عمل، وافتحها على أي جهاز مفعل، أو أرسلها لي لأنشرها على كل الأجهزة.'),
    h('p', { class: 'muted' }, 'الملف مشفر وما ينفتح إلا من دخول admin.'),
    h('div', { class: 'row' }, button('تنزيل نسخة كاملة', async () => { if (!Object.keys(saved.draws).length && !Object.keys(saved.results).length && !sealed.log.length && !Object.keys(sealed.kin).length) throw new Error('ما في قرعات أو نتائج أو تعديلات على هذا الجهاز بعد'); download(`نسخة إدارة ${YEAR} ${today()}.json`, JSON.stringify({ kind: VERSION, v: 2, at: new Date().toISOString(), box: await seal({ draws: saved.draws, finalists: saved.finalists, results: saved.results, set: saved.set, ...sealed }) }), 'application/json'); }), button('استرجاع من ملف', () => input.click(), 'btn ghost'), input));
}

// ---------- frame
const TABS = [['draw', 'القرعة', drawTab], ['sheets', 'الكشوف', sheetsTab], ['results', 'النتائج', resultsTab], ['data', 'البيانات', dataTab], ['keep', 'الحفظ', () => [backup()]]];
function go(c) { comp = c; stage = 'main'; ui.search = ''; render(); scrollTo(0, 0); }
function render() {
  if (!stagesOf().includes(stage)) stage = 'main';
  const d = drawOf(comp, 'main'), owners = new Set(comp.rows.map(r => r.t || r.n)).size, fees = comp.rows.filter(r => r.fee).length;
  document.title = `${nice(comp)} | إدارة ${YEAR}`;
  for (const b of root.querySelectorAll('nav button')) b.setAttribute('aria-current', String(b.dataset.c === comp.name));
  root.querySelector('.phone select').value = comp.name;
  view.replaceChildren(...[
    h('div', { class: 'head' }, h('h1', {}, nice(comp)), h('div', { class: 'stats' }, [[comp.kind === 'saluki' ? 'سلوقي' : 'طير', comp.rows.length], fees && ['منها رسوم', fees], ['مالك وفريق', owners], ['القرعة', d ? d.approved ? 'معتمدة' : 'منفذة' : 'لم تُعمل']].filter(Boolean).map(([t, v]) => h('div', {}, h('b', {}, v), h('span', {}, t))))),
    h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === tabName), onclick: () => { tabName = k; render(); } }, t))),
    ...TABS.find(([k]) => k === tabName)[2](),
  ].filter(Boolean));
}
async function open(data) {
  DATA = data; saved = load(); comp = DATA.comps[0]; await loadSealed();
  for (const c of DATA.comps) byKey.set(c.name, new Map(c.rows.map(r => [r.k, r])));
  setUp();
  // A draw published after the one on this device takes its place; the older one stays in the log.
  const newer = Object.entries(DATA.draws).filter(([k, d]) => { const mine = saved.draws[k]; return mine && d.run && d.at >= (mine.edited || mine.at); });
  if (newer.length) save(s => { for (const [k, d] of newer) { if (JSON.stringify(d.groups) !== JSON.stringify(s.draws[k].groups)) s.archive.unshift({ ...s.draws[k], slot: k, closed: new Date().toISOString() }); delete s.draws[k]; } });
  await new Promise((ok, no) => document.head.append(h('link', { rel: 'stylesheet', href: url('admin/app.css?v=20261225h').href, onload: ok, onerror: no })));
  await Promise.all([document.fonts.load('400 20px Tajawal', 'مرمي'), document.fonts.load('700 20px Tajawal', 'مرمي'), ...Object.values(IMAGES).map(([src]) => { const i = new Image(); i.src = url(src).href; return i.decode(); })]);
  for (const s of document.querySelectorAll('style')) s.remove();
  const total = DATA.comps.reduce((n, c) => n + c.rows.length, 0), sections = [['هدد التحدي', 'hadad'], ['الطلع', 'tala'], ['الدعو', 'dawo'], ['السلوقي', 'saluki']];
  const out = () => { store(sessionStorage, SESSION, null); store(sessionStorage, 'marmi', null); location.reload(); };
  view = h('main');
  root = h('div', { class: 'app' },
    h('header', { class: 'top' }, h('img', { src: url(IMAGES.gannas[0]).href, alt: 'جمعية القناص القطرية' }), h('div', {}, h('b', {}, `إدارة ${YEAR}`), h('span', {}, `${total} تسجيل، آخر تحديث ${DATA.updated}`)), h('button', { type: 'button', class: 'btn light', onclick: out }, 'تسجيل الخروج')),
    h('div', { class: 'phone' }, h('label', {}, h('span', { class: 'sr' }, 'المسابقة'), h('select', { onchange: e => go(DATA.comps.find(c => c.name === e.target.value)) }, DATA.comps.map(c => h('option', { value: c.name }, `${nice(c)} (${c.rows.length})`))))),
    h('nav', { 'aria-label': 'المسابقات' }, sections.map(([t, k]) => [h('h2', {}, t), DATA.comps.filter(c => c.kind === k).map(c => h('button', { type: 'button', 'data-c': c.name, onclick: () => go(c) }, h('span', {}, k === 'dawo' ? c.name.replace('دعو ', '') : k === 'saluki' ? c.name.replace('السلوقي ', '') : c.name), h('i', {}, c.rows.length)))])), view);
  document.body.replaceChildren(root);
  addEventListener('storage', async e => { if (e.key !== STORE && e.key !== SEALED) return; saved = load(); if (e.key === SEALED) { await loadSealed(); setUp(); } if (!document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input'))) render(); });
  render();
}
