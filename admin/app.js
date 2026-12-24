// Admin area: data, draw, and names / تفريغ sheets. Everything shown here comes from admin/data.json, which only the admin login can open.
import { runDraw, groupSizes } from './draw.js';
import { sheetPages, dataPages, toSvg, toPdf, IMAGES } from './sheets.js';

const YEAR = 'مرمي 2027', STORE = 'marmi-admin-v1', DEVICE = 'marmi-device', SESSION = 'marmi-admin';
const url = p => new URL(p, document.baseURI);
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v || '';
    else if (k in e && k !== 'list') e[k] = v;
    else if (v != null && v !== false) e.setAttribute(k, v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false));
  return e;
};
const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n % 100 > 2 && n % 100 < 11 ? few : many}`;
const clean = s => s.trim().toLowerCase();

// ---------- login
const store = (kind, key, value) => { try { return value === undefined ? kind.getItem(key) : value === null ? kind.removeItem(key) : (kind.setItem(key, value), true); } catch { return null; } };
export const activated = () => !!store(localStorage, DEVICE);
export function activate(code) {
  const m = code.trim().match(/(?:#admin=)?([A-Za-z0-9_-]{22})$/);
  return !!m && !!store(localStorage, DEVICE, m[1]);
}
async function unlock(secret) {
  const box = await (await fetch(url('admin/data.json'), { cache: 'no-cache' })).json(), raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(box.salt), iterations: box.iterations }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, key, raw(box.box)).catch(() => null);
  return plain && JSON.parse(new TextDecoder().decode(plain));
}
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
let DATA, comp, tabName = 'data', stage = 'main', root, view, saved;
const ui = { type: 'names', team: true, date: today(), search: '', qualify: {}, groups: {}, spread: true };
const byKey = new Map();
function today() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const dateText = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]} ${y}`; };
const blank = () => ({ v: 1, draws: {}, finalists: {}, archive: [] });
function load() { try { const s = JSON.parse(localStorage.getItem(STORE)); if (s?.v === 1) return { ...blank(), ...s }; } catch {} return blank(); }
function save(change) {
  // Read again first, so that two open tabs do not overwrite each other's draws.
  saved = load(); change(saved);
  try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { toast('المتصفح رفض الحفظ. نزل ملف القرعة الآن حتى لا تضيع.', true); }
}
const slot = (c = comp, s = stage) => s === 'final' ? c.name + '|final' : c.name;
const drawOf = (c = comp, s = stage) => saved.draws[slot(c, s)] || (s === 'main' ? DATA.draws[c.name] : null) || null;
const finalists = (c = comp) => { const has = new Set(c.rows.map(r => r.k)); return (saved.finalists[c.name] || []).filter(k => has.has(k)); };
const pool = () => stage === 'final' ? finalists().map(k => byKey.get(comp.name).get(k)) : comp.rows;
const nice = c => c.kind === 'dawo' ? 'ال' + c.name : c.kind === 'saluki' ? 'سباق ' + c.name : c.name;
const noun = c => c.kind === 'saluki' ? 'عدد السلق' : 'عدد الطيور';
const stageWord = () => stage === 'final' ? 'نهائي ' : (drawOf()?.groups.length > 1 && comp.kind !== 'hadad' ? 'تصفيات ' : '');

// ---------- small pieces
function toast(text, bad) { const t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, text); document.body.append(t); setTimeout(() => t.remove(), bad ? 7000 : 3200); }
function ask({ title, body, yes, danger, check }) {
  return new Promise(done => {
    const ok = h('button', { class: danger ? 'btn danger' : 'btn', value: 'yes', disabled: !!check }, yes);
    const d = h('dialog', { class: 'ask' }, h('form', { method: 'dialog' }, h('h2', {}, title), ...[body].flat().map(b => typeof b === 'string' ? h('p', {}, b) : b),
      check && h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { ok.disabled = !e.target.checked; } }), check),
      h('div', { class: 'row end' }, yes && ok, h('button', { class: 'btn ghost', value: 'no', autofocus: true }, yes ? 'إلغاء' : 'إغلاق'))));
    d.addEventListener('close', () => { done(d.returnValue === 'yes'); d.remove(); });
    document.body.append(d); d.showModal();
  });
}
const libs = {};
const lib = (file, name) => libs[file] ||= new Promise((ok, no) => { const s = h('script', { src: url('admin/lib/' + file).href, onload: () => ok(window[name]), onerror: () => { delete libs[file]; no(new Error('تعذر تحميل ملف التصدير، تأكد من الإنترنت')); } }); document.head.append(s); });
function download(name, data, type) {
  const a = h('a', { href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const button = (text, act, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: async e => {
  const b = e.currentTarget, old = b.textContent; b.disabled = true; b.setAttribute('aria-busy', 'true');
  try { await act(); } catch (x) { console.error(x); toast(x.message?.match(/[\u0600-\u06ff]/) ? x.message : 'تعذر تنفيذ الطلب، جرب مرة ثانية', true); }
  b.disabled = false; b.removeAttribute('aria-busy'); b.textContent = old;
} }, text);
const pick = (name, items, value, change) => h('div', { class: 'seg', role: 'group', 'aria-label': name }, items.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => change(v) }, t)));

// ---------- checks on chips and rings
const chips = r => (r.c || '').split(/\s*[\/،,\n-]\s*/).filter(Boolean);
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
function sheetGroups() {
  const d = drawOf(), rows = byKey.get(comp.name), kind = ui.type === 'names' ? 'كشف أسماء' : 'كشف تفريغ';
  const base = `${kind} ${stageWord()}${nice(comp)} ${YEAR}`;
  if (!d) return [{ title: base, tab: nice(comp), rows: pool() }];
  const many = d.groups.length > 1;
  return d.groups.map((g, i) => ({ n: i + 1, title: many ? `${base} - ${d.label} ${i + 1}` : base, tab: many ? `${d.label} ${i + 1}` : nice(comp), rows: g.map(k => rows.get(k)).filter(Boolean) })).filter(g => g.rows.length);
}
const chosen = () => { const all = sheetGroups(), only = ui.only?.[slot()]; return only ? all.filter(g => g.n === only) : all; };
const qualify = () => stage === 'final' ? 0 : ui.qualify[comp.name] ?? ({ tala: 1, saluki: 4 }[comp.kind] || 0);
const options = () => ({ team: ui.team, date: dateText(ui.date), name: `${stageWord()}${nice(comp)} ${YEAR}`, noun: noun(comp), stage: stage === 'final' ? 'final' : 'main', qualify: qualify(), birdHead: { saluki: 'اسم السلوقي', hadad: 'وقت التسجيل' }[comp.kind] || 'اسم الطير', ringHead: comp.kind === 'hadad' ? 'رقم الطلب' : 'الحجل' });
const fileName = () => `${ui.type === 'names' ? 'كشف أسماء' : 'كشف تفريغ'} ${stageWord()}${nice(comp)} ${YEAR}${ui.only?.[slot()] ? ` ${drawOf().label} ${ui.only[slot()]}` : ''}`;
const drift = () => {
  const d = drawOf(); if (!d) return null;
  const inDraw = new Set(d.groups.flat()), now = new Set(pool().map(r => r.k));
  return { added: pool().filter(r => !inDraw.has(r.k)), gone: [...inDraw].filter(k => !now.has(k)) };
};
const driftNote = () => { const x = drift(); return x && (x.added.length || x.gone.length) ? h('div', { class: 'note bad', role: 'alert' }, x.added.length ? `${x.added.length} مسجل غير موجود في هذه القرعة: ${x.added.map(r => r.n).join('، ')}. ` : '', x.gone.length ? `${x.gone.length} من القرعة لم يعد في القائمة.` : '') : null; };

function print(pages) {
  document.querySelector('.print')?.remove();
  const css = h('style', {}, `@page{size:${pages[0].w > pages[0].h ? 'A4 landscape' : 'A4 portrait'};margin:0}`), box = h('div', { class: 'print' }, css);
  for (const p of pages) { const d = h('div', { class: 'sheet' }); d.innerHTML = toSvg(p); box.append(d); }
  document.body.append(box);
  return new Promise(ok => setTimeout(() => { window.print(); ok(); }, 150));
}
const pdf = async (pages, name) => { const [PDFLib, fontkit] = await Promise.all([lib('pdf-lib.min.js', 'PDFLib'), lib('fontkit.umd.min.js', 'fontkit')]); download(name + '.pdf', await toPdf(pages, { PDFLib, fontkit, title: name }), 'application/pdf'); };
const office = () => import('./office.js');

// ---------- data tab
const usedCols = c => c.cols.map((t, i) => [t, i]).filter(([, i]) => c.rows.some(r => String(r.v[i] ?? '').trim()));
const table = (c, rows) => { const cols = usedCols(c); return { heads: cols.map(x => x[0]), rows: rows.map(r => cols.map(([, i]) => String(r.v[i] ?? ''))) }; };
function dataTab() {
  const { heads } = table(comp, []), body = h('tbody'), count = h('span', { class: 'muted' }), more = h('button', { type: 'button', class: 'btn ghost wide' });
  let limit = 100;
  const fold = s => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const shown = () => { const q = fold(ui.search).split(/\s+/).filter(Boolean); return comp.rows.filter(r => { const t = fold(r.v.join(' ')); return q.every(w => t.includes(w)); }); };
  const fillRows = () => {
    const list = shown();
    body.replaceChildren(...table(comp, list.slice(0, limit)).rows.map(r => h('tr', {}, r.map((v, i) => h('td', { class: /اسم/.test(heads[i]) && 'name' }, h('bdi', {}, v))))));
    if (!list.length) body.append(h('tr', {}, h('td', { colSpan: heads.length, class: 'empty' }, 'لا توجد نتائج')));
    count.textContent = ui.search ? `${list.length} من ${comp.rows.length}` : `${comp.rows.length} سجل`;
    more.hidden = list.length <= limit; more.textContent = `عرض المزيد (${list.length - limit})`;
  };
  more.onclick = () => { limit += 300; fillRows(); };
  const name = `بيانات ${nice(comp)} ${YEAR}`, o = { name: `${nice(comp)} ${YEAR}`, date: '' }, t = table(comp, comp.rows), warn = checks(comp);
  const part = c => { const x = table(c, c.rows); return { name: nice(c), title: `بيانات ${nice(c)} ${YEAR}`, ...x }; };
  fillRows();
  return [
    h('section', { class: 'card bar' }, h('label', { class: 'grow' }, h('span', { class: 'sr' }, 'بحث'), h('input', { type: 'search', placeholder: 'ابحث بالاسم أو الجوال أو الشريحة أو الحجل', value: ui.search, oninput: e => { ui.search = e.target.value; limit = 100; fillRows(); } })), count),
    h('section', { class: 'card bar' }, h('b', {}, 'تصدير كل البيانات'), h('div', { class: 'row' },
      button('إكسل', async () => download(name + '.xlsx', await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), [part(comp)], o), XLSX)),
      button('PDF', () => pdf(dataPages(name, t.heads, t.rows, o), name)),
      button('Word', async () => download(name + '.docx', await (await office()).dataDocx(await lib('docx.min.js', 'docx'), name, t.heads, t.rows, o))),
      button('كل المسابقات في ملف إكسل واحد', async () => download(`بيانات كل المسابقات ${YEAR}.xlsx`, await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), DATA.comps.map(part), { name: `بيانات المسابقات ${YEAR}`, date: '' }), XLSX), 'btn ghost'))),
    warn.length ? h('details', { class: 'card warn' }, h('summary', {}, `${warn.length} تنبيه على الشرائح والحجول يحتاج مراجعة`), h('ul', {}, warn.map(([t, v, w, x]) => h('li', {}, h('b', {}, t), v && h('bdi', { class: 'num' }, v), h('span', {}, w), x && h('em', {}, x))))) : null,
    h('section', { class: 'card flush' }, h('div', { class: 'scroll', tabIndex: 0 }, h('table', {}, h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))), body)), more),
  ];
}

// ---------- draw tab
function stageBar() {
  return h('section', { class: 'card bar' }, pick('المرحلة', [['main', 'التصفيات / القائمة الكاملة'], ['final', 'النهائي']], stage, v => { stage = v; render(); }), stage === 'final' && h('span', { class: 'muted' }, `${finalists().length} متأهل`));
}
function finalistPicker() {
  const d = drawOf(comp, 'main'), map = byKey.get(comp.name), on = new Set(finalists()), locked = drawOf()?.approved;
  const groups = d ? d.groups.map((g, i) => [d.groups.length > 1 ? `${d.label} ${i + 1}` : 'المشاركون', g.map(k => map.get(k)).filter(Boolean)]) : [['المشاركون', comp.rows]];
  const count = h('b', {}, `${on.size} متأهل`), keep = () => { save(s => { s.finalists[comp.name] = comp.rows.map(r => r.k).filter(k => on.has(k)); }); count.textContent = `${on.size} متأهل`; };
  return h('details', { class: 'card', open: !drawOf() }, h('summary', {}, 'اختيار المتأهلين للنهائي ', count),
    locked && h('p', { class: 'note' }, 'قرعة النهائي معتمدة، لذلك قائمة المتأهلين مقفلة.'),
    h('div', { class: 'picks' }, groups.map(([t, rows]) => h('fieldset', { disabled: !!locked }, h('legend', {}, t), rows.map(r => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on.has(r.k), onchange: e => { e.target.checked ? on.add(r.k) : on.delete(r.k); keep(); } }), h('span', {}, r.n, h('small', {}, h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || r.c)))))))),
    h('div', { class: 'row' }, button('حفظ والانتقال للقرعة', () => render())));
}
function drawTab() {
  const d = drawOf(), list = pool(), n = list.length, map = byKey.get(comp.name), out = [stageBar()];
  if (stage === 'final') out.push(finalistPicker());
  if (!n) { out.push(h('section', { class: 'card empty' }, 'اختر المتأهلين أولًا، وبعدها اعمل القرعة.')); return out; }
  const base = stage === 'main' && comp.kind === 'tala' ? Math.ceil(n / 5) : 1;
  const groups = Math.min(n, ui.groups[slot()] ?? d?.groups.length ?? base), sizes = groupSizes(n, groups), lo = sizes.at(-1), hi = sizes[0];
  const label = ui.label ?? d?.label ?? 'المجموعة';
  const setGroups = v => { ui.groups[slot()] = Math.max(1, Math.min(n, Math.round(v) || 1)); render(); };
  const go = async () => {
    if (d?.approved && !await ask({ title: 'هذه القرعة معتمدة', body: [`لو عملت قرعة جديدة، ترتيب ${nice(comp)} يتغير وأي كشوف مطبوعة من القرعة القديمة ما عادت صحيحة.`, 'القرعة القديمة تنحفظ في سجل القرعات وتقدر ترجعها.'], yes: 'اعمل قرعة جديدة', danger: true, check: 'فاهم، وأبغى أستبدل القرعة المعتمدة' })) return;
    const result = runDraw(list, { groups, spread: ui.spread, id: r => r.t || r.n });
    save(s => { if (d) archive(s, d); s.draws[slot()] = { groups: result.map(g => g.map(r => r.k)), label, at: new Date().toISOString() }; });
    if (ui.only) delete ui.only[slot()];
    ui.fresh = true; render(); navigator.storage?.persist?.().catch(() => {});
  };
  out.push(h('section', { class: 'card' }, h('h2', {}, `قرعة ${stage === 'final' ? 'نهائي ' : ''}${nice(comp)}`),
    h('div', { class: 'fields' },
      h('label', {}, 'عدد المجموعات', h('input', { type: 'number', min: 1, max: n, value: groups, inputMode: 'numeric', onchange: e => setGroups(+e.target.value) })),
      h('label', {}, comp.kind === 'saluki' ? 'السلق في المجموعة' : 'الطيور في المجموعة', h('input', { type: 'number', min: 1, max: n, value: hi, inputMode: 'numeric', onchange: e => setGroups(Math.ceil(n / Math.max(1, +e.target.value || 1))) })),
      h('label', {}, 'التسمية', h('select', { onchange: e => { ui.label = e.target.value; } }, ['المجموعة', 'الشوط'].map(x => h('option', { selected: x === label }, x))))),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.spread, onchange: e => { ui.spread = e.target.checked; } }), 'توزيع طيور نفس المالك أو الفريق على المجموعات والمباعدة بينها'),
    h('p', { class: 'muted' }, `${n} مشارك، ${plural(groups, 'قائمة واحدة', 'مجموعتين', 'مجموعات', 'مجموعة')}${groups === 1 ? '' : `، في كل واحدة ${lo === hi ? hi : `${lo} أو ${hi}`}`}`),
    h('div', { class: 'row' }, button(d ? 'إعادة القرعة' : 'ابدأ القرعة', go, d?.approved ? 'btn ghost' : 'btn big'),
      d && !d.approved && button('اعتماد القرعة', async () => { if (await ask({ title: 'اعتماد القرعة', body: 'بعد الاعتماد تنقفل القرعة، ولا تتغير إلا بتأكيد منك.', yes: 'اعتماد' })) { save(s => { s.draws[slot()].approved = true; }); render(); toast('اعتمدت القرعة'); } }, 'btn gold'),
      d && button('كشوف هذه القرعة', () => { tabName = 'sheets'; render(); }, 'btn ghost')),
  ));
  if (d) {
    const fresh = ui.fresh; ui.fresh = false;
    out.push(driftNote(), h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, 'نتيجة القرعة'), h('span', { class: 'tag' + (d.approved ? ' ok' : '') }, d.official && d.approved ? `القرعة الرسمية ${dateText(d.at.slice(0, 10))}` : d.approved ? 'معتمدة' : 'غير معتمدة')),
      h('div', { class: 'groups' + (fresh ? ' fresh' : '') }, d.groups.map((g, i) => h('article', { style: `--i:${Math.min(i, 24)}` }, h('h3', {}, d.groups.length > 1 ? `${d.label} ${i + 1}` : nice(comp), h('span', {}, g.length)), h('ol', {}, g.map(k => { const r = map.get(k); return h('li', {}, r ? [h('span', {}, r.t || r.n, r.t && h('small', {}, r.n)), h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || r.no)] : h('em', {}, 'لم يعد مسجلًا')); })))))));
  }
  out.push(backup());
  return out;
}
const archive = (s, d) => { s.archive.unshift({ ...d, slot: slot(), closed: new Date().toISOString() }); s.archive.length = Math.min(s.archive.length, 60); };
function backup() {
  const old = saved.archive.map((a, i) => [a, i]).filter(([a]) => a.slot === slot());
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const file = e.target.files[0]; if (!file) return;
    let x; try { x = JSON.parse(await file.text()); } catch {}
    const names = new Set(DATA.comps.map(c => c.name)), good = x?.kind === 'marmi-draws' && x.draws && Object.entries(x.draws).every(([k, d]) => names.has(k.split('|')[0]) && Array.isArray(d?.groups) && d.groups.every(g => Array.isArray(g) && g.every(v => typeof v === 'string')));
    e.target.value = '';
    if (!good) return toast('هذا ليس ملف قرعات صحيح', true);
    if (!await ask({ title: 'استرجاع القرعات', body: `الملف فيه ${Object.keys(x.draws).length} قرعة، وراح تحل محل نفس القرعات على هذا الجهاز. القديم ينحفظ في سجل القرعات.`, yes: 'استرجاع', danger: true })) return;
    save(s => { for (const [k, d] of Object.entries(x.draws)) { if (s.draws[k]) s.archive.unshift({ ...s.draws[k], slot: k, closed: new Date().toISOString() }); s.draws[k] = { groups: d.groups, label: d.label === 'الشوط' ? 'الشوط' : 'المجموعة', at: String(d.at || ''), approved: !!d.approved }; } for (const [k, v] of Object.entries(x.finalists || {})) if (names.has(k) && Array.isArray(v)) s.finalists[k] = v.filter(i => typeof i === 'string'); });
    render(); toast('رجعت القرعات');
  } });
  return h('details', { class: 'card' }, h('summary', {}, 'حفظ القرعات ونقلها لجهاز ثاني'),
    h('p', {}, 'القرعة تنحفظ على هذا الجهاز وهذا المتصفح فقط. نزل ملف القرعات بعد كل قرعة، وافتحه على أي جهاز مفعل ثاني، أو أرسله حتى يننشر على الموقع. الملف فيه أرقام الطلبات فقط بدون أسماء أو جوالات.'),
    h('div', { class: 'row' }, button('تنزيل ملف القرعات', () => { if (!Object.keys(saved.draws).length) return toast('لا توجد قرعة على هذا الجهاز بعد', true); download(`قرعات ${YEAR} ${today()}.json`, JSON.stringify({ kind: 'marmi-draws', at: new Date().toISOString(), draws: saved.draws, finalists: saved.finalists }), 'application/json'); }), button('استرجاع من ملف', () => input.click(), 'btn ghost'), input),
    old.length ? [h('h3', {}, 'سجل القرعات السابقة'), h('ul', { class: 'log' }, old.map(([a, i]) => h('li', {}, h('span', {}, `${new Date(a.at).toLocaleString('ar-QA-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })}، ${plural(a.groups.length, 'قائمة واحدة', 'مجموعتين', 'مجموعات', 'مجموعة')}${a.approved ? '، معتمدة' : ''}`), button('رجوع لها', async () => {
      if (!await ask({ title: 'الرجوع لقرعة سابقة', body: 'القرعة الحالية تنحفظ في السجل، وتحل هذه محلها.', yes: 'رجوع', danger: true })) return;
      const now = drawOf(); save(s => { const [back] = s.archive.splice(i, 1), { slot: _, closed: __, ...d } = back; if (now) archive(s, now); s.draws[slot()] = d; }); render();
    }, 'btn ghost small'))))] : null);
}

// ---------- sheets tab
function sheetsTab() {
  const d = drawOf(), out = [stageBar()];
  if (!pool().length) return [...out, h('section', { class: 'card empty' }, 'اختر المتأهلين من تبويب القرعة أولًا.')];
  const all = sheetGroups(), groups = chosen(), o = options(), pages = sheetPages(comp.kind, ui.type, groups, o), name = fileName();
  const heights = groups.map((_, i) => pages.find(p => p.group === i).rowHeight), only = ui.only?.[slot()];
  const set = (k, v) => { ui[k] = v; render(); };
  out.push(h('section', { class: 'card' },
    h('div', { class: 'row between' }, pick('نوع الكشف', [['names', 'كشف الأسماء'], ['taf', 'كشف التفريغ']], ui.type, v => set('type', v)), h('span', { class: 'tag' + (d?.approved ? ' ok' : '') }, !d ? 'بترتيب التسجيل، بدون قرعة' : d.approved ? 'من القرعة المعتمدة' : 'من قرعة غير معتمدة')),
    h('div', { class: 'fields' },
      h('label', {}, 'التاريخ', h('input', { type: 'date', value: ui.date, onchange: e => set('date', e.target.value) }), h('small', {}, o.date)),
      all.length > 1 && h('label', {}, 'المجموعات', h('select', { onchange: e => { (ui.only ||= {})[slot()] = +e.target.value; render(); } }, h('option', { value: 0 }, `الكل (${all.length})`), all.map(g => h('option', { value: g.n, selected: g.n === only }, `${d.label} ${g.n}`)))),
      ui.type === 'taf' && stage === 'main' && comp.kind !== 'hadad' && h('label', {}, 'عدد المتأهلين', h('input', { type: 'number', min: 0, max: 8, value: qualify(), inputMode: 'numeric', onchange: e => { ui.qualify[comp.name] = Math.max(0, Math.min(8, Math.round(+e.target.value) || 0)); render(); } }), h('small', {}, 'صفر يخفي الخانة'))),
    comp.rows.some(r => r.t) && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.team, onchange: e => set('team', e.target.checked) }), 'إظهار اسم الفريق بدل اسم المالك لمن له فريق'),
    h('div', { class: 'row exports' },
      button('طباعة', () => print(pages), 'btn big'),
      button('PDF', () => pdf(pages, name)),
      button('إكسل', async () => download(name + '.xlsx', await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), comp.kind, ui.type, groups, o, heights, groups.map((_, i) => pages.filter(p => p.group === i).length)), XLSX)),
      button('Word', async () => download(name + '.docx', await (await office()).sheetsDocx(await lib('docx.min.js', 'docx'), comp.kind, ui.type, groups, o, heights))),
      ui.type === 'names' && button('إكسل بدون تنسيق لجهاز الحساس', async () => download(`${name} بدون تنسيق.xlsx`, await (await office()).sensorXlsx(await lib('exceljs.min.js', 'ExcelJS'), groups, o), XLSX), 'btn ghost'))), driftNote());
  const shown = h('div', { class: 'preview' }), rest = h('button', { type: 'button', class: 'btn ghost wide' });
  const add = n => { const at = shown.children.length; for (const p of pages.slice(at, at + n)) { const x = h('div', { class: 'sheet' }); x.innerHTML = toSvg(p); shown.append(x); } const left = pages.length - shown.children.length; rest.hidden = !left; rest.textContent = `عرض باقي الصفحات (${left})`; };
  rest.onclick = () => add(40); add(6);
  out.push(h('p', { class: 'muted center' }, 'معاينة ' + plural(pages.length, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة')), shown, rest);
  return out;
}

// ---------- frame
const TABS = [['data', 'البيانات'], ['draw', 'القرعة'], ['sheets', 'الكشوف والتصدير']];
function go(c) { comp = c; stage = 'main'; ui.search = ''; ui.label = undefined; render(); scrollTo(0, 0); }
function render() {
  const d = drawOf(comp, 'main'), owners = new Set(comp.rows.map(r => r.t || r.n)).size;
  document.title = `${nice(comp)} | إدارة ${YEAR}`;
  for (const b of root.querySelectorAll('nav button')) b.setAttribute('aria-current', String(b.dataset.c === comp.name));
  root.querySelector('.phone select').value = comp.name;
  view.replaceChildren(...[
    h('div', { class: 'head' }, h('h1', {}, nice(comp)), h('div', { class: 'stats' }, [[comp.kind === 'saluki' ? 'سلوقي' : 'طير', comp.rows.length], ['مالك وفريق', owners], ['القرعة', d ? d.approved ? 'معتمدة' : 'غير معتمدة' : 'لم تُعمل']].map(([t, v]) => h('div', {}, h('b', {}, v), h('span', {}, t))))),
    h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === tabName), onclick: () => { tabName = k; render(); } }, t))),
    ...{ data: dataTab, draw: drawTab, sheets: sheetsTab }[tabName](),
  ].filter(Boolean));
}
async function open(data) {
  DATA = data; saved = load(); comp = DATA.comps[0];
  for (const c of DATA.comps) { if (c.kind === 'hadad') for (const r of c.rows) r.b = r.v[0]; byKey.set(c.name, new Map(c.rows.map(r => [r.k, r]))); }
  await new Promise((ok, no) => document.head.append(h('link', { rel: 'stylesheet', href: url('admin/app.css').href, onload: ok, onerror: no })));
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
  addEventListener('storage', e => { if (e.key === STORE) { saved = load(); render(); } });
  render();
}
