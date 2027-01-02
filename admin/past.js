// The earlier years of Marmi and Katara (أرشيف البطولات): a rail of years on the first page, the winners of each, a category through the years, search, and entering a year by hand.
// For the admin login only. What is published is in admin/past.json, sealed under a key worked out from the admin secret (tools/past.js). What admin enters is kept in the purse (admin/purse.js) as "past:<edition>", apart from the work of this year.
import { h, ask, toast, fold as plainText } from './ui.js?v=20270103b';
const LIVE = { id: 'marmi-2027', t: 'مرمي', year: 2027, comps: [] }, PL = ['', 'الأول', 'الثاني', 'الثالث'], at = f => new URL(f, import.meta.url).href;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fold = s => plainText(s).replace(/\s+/g, ' ').trim(), ringOf = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), copyOf = x => JSON.parse(JSON.stringify(x));
const medal = w => `<img src="${at(`img/medal-${w}.webp`)}" alt="المركز ${PL[w]}" width="34" height="34">`, n$ = n => `<b class="ps-n">${n}</b>`;
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n$(n)} ${n % 100 > 2 && n % 100 < 11 ? few : many}`, comps$ = n => count(n, 'مسابقة واحدة', 'مسابقتان', 'مسابقات', 'مسابقة');
const kat = e => e.t === 'كتارا' ? ' kat' : '', numeral = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[،,٫]/g, '.');
export const sealKey = async secret => { const text = new TextEncoder(), k = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return crypto.subtle.importKey('raw', await crypto.subtle.sign('HMAC', k, text.encode('marmi-past-v1')), 'AES-GCM', false, ['decrypt']); };
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function published(secret) {
  const r = await fetch(at('past.json'), { cache: 'no-cache' }); if (r.status === 404) return []; if (!r.ok) throw new Error(`${r.status}`); const x = await r.json();
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(x.iv) }, await sealKey(secret), raw(x.box)))).editions;
}
const KINDS = ['حر', 'شاهين', 'جير', 'جير شاهين', 'جير تبع', 'جير قرموشة'], OTHER = ['الطلع', 'فرخ حر إنتاج محلي', 'إنتاج محلي كل الفئات', 'الصقار الواعد تبع', 'الصقار الواعد قرموشة', 'السلوقي ذكور', 'السلوقي إناث', 'السلوقي العربي'];
const VIEWS = [['', 'الأبطال'], ['line', 'الفئة عبر السنوات'], ['top', 'الأكثر تتويجًا'], ['find', 'بحث'], ['entry', 'إضافة سنة']];

// `open` shows the archive's page, `home` the first page of the site, and `again` draws the open page once more.
export function startPast({ secret, purse, open, home, again }) {
  let base = [], state = 'wait', id = '', see = '', group = '', cat = 'قرناس جير تبع', q = '', box = null, spot = null;
  let f = { step: 1, t: 'كتارا', other: '', year: 2025, from: '', comps: [], sel: [], at: 0, said: '', err: '', form: null };
  const mine = () => purse()?.all('past') || [];
  // What admin entered stands in the place of the published edition of the same name.
  const all = () => { const m = new Map([LIVE, ...base].map(e => [e.id, e])); for (const x of mine()) { const was = m.get(x.id)?.comps || []; m.set(x.id, { ...m.get(x.id), id: x.id, t: x.t, year: x.year, comps: x.comps.filter(c => c.rows.length).map(c => { const b = was.find(y => y.comp === c.comp); return { ...b, ...c, n: c.n || b?.n || 0 }; }), own: true }); } return [...m.values()].sort((a, b) => b.year - a.year || (b.t === 'كتارا') - (a.t === 'كتارا')); };
  const wins = () => all().flatMap(e => e.comps.flatMap(c => c.rows.map(r => ({ ...r, e, c }))));
  const gather = (l, key) => { const m = new Map(); for (const x of l) { const k = key(x); if (!k) continue; if (!m.has(k)) m.set(k, { name: x.name, ring: x.ring, l: [] }); m.get(k).l.push(x); } return [...m.values()]; };
  // `b` is the same bird under two spellings of its ring.
  const people = () => gather(wins(), x => fold(x.name)), birds = () => { const l = wins(), known = new Map(l.filter(x => x.b !== undefined).map(x => [ringOf(x.ring), x.b])); return gather(l, x => { const r = ringOf(x.ring); return r.length < 4 ? '' : x.b !== undefined ? `b${x.b}` : known.has(r) ? `b${known.get(r)}` : r; }); };
  const golds = l => l.filter(x => x.w === 1).length, tag = x => `<span class="ps-tag${kat(x.e)}">${medal(x.w)}${esc(x.c.comp)}، ${esc(x.e.t)} ${x.e.year}</span>`;
  const size = e => e.comps.length + (e.cars?.length ? 1 : 0), now = () => all().find(e => e.id === id);
  // ---------- the rail of years
  const railHtml = on => `<div class="ps-railhead"><h2>السنوات والبطولات</h2><button type="button" data-see="find">ابحث في الأرشيف</button></div><div class="ps-track" role="group" aria-label="السنوات والبطولات">${all().map(e => `<button type="button" class="${e.id === on ? 'on' : e.comps.length || e.id === LIVE.id ? '' : 'wait'}" data-ed="${esc(e.id)}"${e.id === on ? ' aria-current="true"' : ''}><span>${esc(e.t)}</span><b>${e.year}</b><small>${e.id === LIVE.id ? '<i></i>الآن' : e.comps.length ? 'الأبطال' : 'بانتظار البيانات'}</small></button>`).join('')}<button type="button" class="plus" data-see="entry"><b aria-hidden="true">+</b><small>أضف سنة</small></button></div>`;
  const waiting = () => state === 'wait' ? '<p class="ps-wait">جاري فتح الأرشيف…</p>' : state === 'bad' ? '<p class="note bad">الأرشيف المنشور لم يُفتح. تأكد من الإنترنت، ثم <button type="button" class="ps-link" data-do="retry">حاول مرة أخرى</button>.</p>' : '';
  const middle = el => requestAnimationFrame(() => { const t = el.querySelector('.ps-track'), x = t?.querySelector('.on'); if (x) t.scrollLeft += x.getBoundingClientRect().left + x.offsetWidth / 2 - t.getBoundingClientRect().left - t.offsetWidth / 2; });
  const paintSpot = () => { if (!spot) return; spot.innerHTML = waiting() + (state === 'wait' ? '' : railHtml(LIVE.id)); middle(spot); };
  // ---------- an edition
  // Who came and who did not, the places after the third, and the names of everyone in it, where the sheets of that year say so.
  const came = (x, n) => x.here === undefined ? '' : `<div class="ps-came"><p><span>حضر ${n$(x.here)}${x.out ? ` (منهم ${n$(x.out)} مستبعد)` : ''}</span>${x.away === undefined ? '' : `<span>غاب ${n$(x.away)}</span>`}${n && x.here + x.away === n ? `<span>نسبة الحضور ${n$(Math.round(x.here / n * 100) + '%')}</span>` : ''}</p>${n && x.here + x.away === n ? `<i aria-hidden="true"><i style="width:${(x.here / n * 100).toFixed(1)}%"></i></i>` : ''}</div>`;
  const more = (t, l) => l?.length ? `<details class="ps-more"><summary>${t}</summary><ol>${l.join('')}</ol></details>` : '';
  const rest = c => more('المراكز التالية', c.more?.map(r => `<li><span>${r.w}</span><div><b>${esc(r.name)}</b>${r.ring ? `<small>الحجل: <bdi>${esc(r.ring)}</bdi></small>` : ''}</div><span class="ps-t">${esc(r.v)}</span></li>`));
  const everyone = (t, l) => more(`${t} (${l?.length})`, l && [...l.reduce((m, n) => m.set(n, (m.get(n) || 0) + 1), new Map())].map(([n, k]) => `<li><b>${esc(n)}</b>${k > 1 ? `<small>${count(k, '', 'طيران', 'طيور', 'طيرًا')}</small>` : ''}</li>`));
  // The winners on their places: the first in the middle and highest. A place that no sheet names says so and is never guessed; `one` is a competition that had a first place alone.
  const UNIT = { s: 'ثانية', p: 'درجة' }, stand = (x, step, cls) => `<li class="${cls}">${x}<div class="ps-step">${step}</div></li>`;
  const podium = c => `<ol class="ps-pod">${(c.one ? [1] : [1, 2, 3]).flatMap(w => { const l = c.rows.filter(r => r.w === w); return l.length ? l.map(r => stand(`${medal(w)}<b class="ps-name">${esc(r.name)}</b>${r.ring ? `<small>الحجل<bdi>${esc(r.ring)}</bdi></small>` : ''}`, `<span>${PL[w]}</span>${r.v ? `<b class="ps-t">${esc(r.v)}</b>${UNIT[c.u] ? `<small>${UNIT[c.u]}</small>` : ''}` : ''}`, `p${w}`)) : [stand('<small>غير مسجل</small>', `<span>${PL[w]}</span>`, `p${w} none`)]; }).join('')}</ol>`;
  const card = (c, e, link = true) => `<article class="ps-card${kat(e)}"><header><h3>${esc(c.comp)}</h3>${c.n ? `<small>${count(c.n, 'مشارك واحد', 'مشاركان', 'مشاركين', 'مشاركًا')}</small>` : ''}</header>${c.covers.length > 1 ? `<p class="ps-mix">مسابقة مدمجة: ${c.covers.map(esc).join(' + ')}</p>` : ''}${podium(c)}${came(c, c.n)}${c.final ? `<div class="ps-came"><p><span>في النهائي ${count(c.final.n, 'طير واحد', 'طيران', 'طيور', 'طيرًا')}</span><span>حضر النهائي ${n$(c.final.here)}</span></p></div>` : ''}${rest(c)}${everyone('كل الطيور المسجلة', c.all)}${link ? `<button type="button" class="ps-to" data-line="${esc(c.covers[0])}">الفئة في كل السنوات</button>` : ''}</article>`;
  // The final of هدد التحدي has winners and no order among them, so they stand level.
  const level = (t, l, step, cls) => `<article class="ps-card"><header><h3>${t}</h3></header><ul class="ps-pod ${cls}">${l.map(n => stand(`<b class="ps-name">${esc(n)}</b>`, `<span>${step}</span>`, '')).join('')}</ul></article>`;
  const part = (t, n, all = '') => `<div class="ps-part"><h2>${esc(t)}</h2>${n ? `<small>${comps$(n)}</small>` : ''}<i></i>${all ? `<button type="button" data-g="${esc(all)}">عرض الكل</button>` : ''}</div>`;
  const metals = l => `<span class="ps-metals">${[1, 2, 3].map(w => [w, l.filter(x => x.w === w).length]).filter(x => x[1]).map(([w, n]) => `<span>${medal(w)}${n$(n)}</span>`).join('')}</span>`;
  // The ones who stood on most places in one edition. Whoever has as many as the third of them is there too.
  function stars(e) {
    const l = gather(e.comps.flatMap(c => c.rows), x => fold(x.name)).filter(p => p.l.length > 1).sort((a, b) => b.l.length - a.l.length || golds(b.l) - golds(a.l)), least = l[Math.min(2, l.length - 1)]?.l.length; if (!l.length) return '';
    return `${part(`الأكثر تتويجًا في ${e.t} ${e.year}`)}<div class="ps-row ps-stars">${l.filter(p => p.l.length >= least).map(p => `<button type="button" data-q="${esc(p.name)}"><strong>${p.l.length}</strong><span><b>${esc(p.name)}</b>${metals(p.l)}</span></button>`).join('')}</div>`;
  }
  function edition(e) {
    const gs = [...new Set(e.comps.map(c => c.g))], reg = Object.entries(e.reg || {}), miss = e.comps.filter(c => !c.n).length, cars = e.cars?.length && (!group || group === 'هدد التحدي');
    const sheet = e.comps.length ? `<div class="ps-chips" role="group" aria-label="نوع المسابقة">${['', ...(e.cars?.length ? ['هدد التحدي'] : []), ...gs].map(g => `<button type="button" aria-pressed="${g === group}" data-g="${esc(g)}">${esc(g || 'كل المسابقات')}</button>`).join('')}</div>${group ? '' : stars(e)}${cars ? `${part('هدد التحدي')}<div class="ps-cards${group ? '' : ' ps-row'}">${level('الفائزان بسيارتي لكزس', e.cars, 'سيارة لكزس', 'gold')}${e.won?.length ? level('فاز أيضًا في النهائي', e.won, 'فائز', '') : ''}${e.hadad ? `<article class="ps-card"><header><h3>الحضور والنهائي</h3></header><div class="ps-came"><p><span>سُجل ${n$(e.reg['هدد التحدي'])}</span></p></div>${came(e.hadad, e.reg['هدد التحدي'])}<div class="ps-came"><p><span>تأهل للنهائي ${n$(e.hadad.all.length)}</span><span>حضر النهائي ${n$(e.hadad.final)}</span></p></div>${everyone('كل الطيور في النهائي', e.hadad.all)}</article>` : ''}</div>` : ''}${gs.filter(g => !group || g === group).map(g => `${part(g, e.comps.filter(c => c.g === g).length, !group && e.comps.filter(c => c.g === g).length > 1 ? g : '')}<div class="ps-cards${group ? '' : ' ps-row'}">${e.comps.filter(c => c.g === g).map(c => card(c, e)).join('')}</div>`).join('')}`
      : `<div class="ps-none"><h2>أبطال ${esc(e.t)} ${e.year} لم يُدخلوا بعد</h2><p>تظهر النتائج هنا فور إدخالها.</p><button type="button" class="btn big" data-fill="${esc(e.id)}">أدخل بيانات ${esc(e.t)} ${e.year}</button></div>`;
    return `${sheet}${reg.length && !group ? `${part(e.comps.length ? 'أعداد مسابقات أخرى' : 'عدد المسجلين في كل مسابقة')}<ul class="ps-reg">${reg.map(([k, n]) => `<li><span>${esc(k)}</span>${n$(n)}</li>`).join('')}</ul>` : ''}${e.comps.length && sumOf(e) && miss ? `<p class="ps-fine">عدد المشاركات لا يشمل ${count(miss, 'مسابقة واحدة', 'مسابقتين', 'مسابقات', 'مسابقة')} لم يُسجل عددها.</p>` : ''}${e.comps.length ? `<p class="ps-fix"><button type="button" class="btn ghost" data-fill="${esc(e.id)}">تعديل أو إكمال بيانات ${esc(e.t)} ${e.year}</button></p>` : ''}`;
  }
  const sumOf = e => e.comps.reduce((n, c) => n + (c.n || 0), 0) + Object.values(e.reg || {}).reduce((n, v) => n + v, 0);
  // ---------- a category through the years, and the ones who won most
  function line() {
    const is = OTHER.includes(cat), age = /^فرخ/.test(cat) && !is ? 'فرخ' : 'قرناس', b = (c, t, on = c === cat) => `<button type="button" aria-pressed="${on}" data-cat="${esc(c)}">${esc(t)}</button>`, old = all().filter(e => e.id !== LIVE.id);
    return `<p class="ps-fine">اختر فئة لترى أبطالها في كل نسخة. إذا دُمجت الفئة مع غيرها في إحدى السنوات، يظهر أبطال المسابقة المدمجة مع توضيح الدمج.</p><div class="ps-chips">${['قرناس', 'فرخ'].map(a => b(`${a} ${is ? 'حر' : cat.replace(/^\S+ /, '')}`, a, !is && a === age)).join('')}</div><div class="ps-chips">${KINDS.map(k => b(`${age} ${k}`, k)).join('')}</div><div class="ps-chips">${OTHER.map(o => b(o, o)).join('')}</div>
    <ol class="ps-trail">${old.filter(e => e.comps.length).concat(old.filter(e => !e.comps.length)).map(e => { const cs = e.comps.filter(c => c.covers.includes(cat)); return `<li class="${cs.length ? '' : 'off'}"><div class="ps-yr">${esc(e.t)}<b>${e.year}</b></div>${cs.length ? cs.map(c => card(c, e, false)).join('') : `<p>${e.comps.length ? 'لا توجد نتيجة لهذه الفئة في هذه النسخة.' : 'بانتظار إدخال الأبطال.'}</p>`}</li>`; }).join('')}</ol>`;
  }
  function top() {
    const both = birds().filter(b => new Set(b.l.map(x => x.e.id)).size > 1).sort((a, b) => golds(b.l) - golds(a.l) || b.l.length - a.l.length), best = people().filter(p => p.l.length > 1).sort((a, b) => b.l.length - a.l.length || golds(b.l) - golds(a.l)).slice(0, 10);
    return `${part('الأكثر صعودًا إلى المنصة')}<div class="ps-tops">${best.map(p => `<button type="button" data-q="${esc(p.name)}"><strong>${p.l.length}</strong><span><b>${esc(p.name)}</b><small>${new Set(p.l.map(x => x.e.t)).size > 1 ? 'في مرمي وكتارا' : `في ${esc(p.l[0].e.t)}`}</small>${metals(p.l)}</span></button>`).join('') || '<p>لا يوجد بعد.</p>'}</div>
    ${part('طيور صعدت المنصة في أكثر من نسخة')}<p class="ps-fine">نفس الحجل بين المراكز الثلاثة الأولى في أكثر من بطولة.</p>${both.map(b => who(`<bdi>${esc(b.ring)}</bdi>`, esc(b.name), b.l)).join('') || '<p>لا يوجد بعد.</p>'}`;
  }
  const who = (t, sub, l) => `<section class="ps-who"><h3>${t}</h3><p>${sub}</p><div>${l.map(tag).join('')}</div></section>`;
  function hits() {
    const ws = fold(q).split(' ').filter(Boolean), p = ringOf(q), out = []; if (!q.trim()) return ''; if (fold(q).length < 2) return '<p>اكتب حرفين على الأقل.</p>';
    for (const b of birds()) if (p.length > 2 && b.l.some(x => ringOf(x.ring).includes(p))) out.push(who(`<bdi>${esc(b.ring)}</bdi>`, esc(b.name), b.l));
    for (const x of people().filter(x => ws.every(w => fold(x.name).includes(w))).sort((a, b) => b.l.length - a.l.length)) out.push(who(esc(x.name), `${count(x.l.length, 'مركز تتويج واحد', 'مركزا تتويج', 'مراكز تتويج', 'مركز تتويج')}، منها الأول: ${n$(golds(x.l))}`, x.l));
    return out.slice(0, 20).join('') || '<p>لا توجد نتيجة بهذا الاسم أو الحجل في النسخ المسجلة.</p>';
  }
  const find = () => `<label class="ps-find">اسم المشارك أو الفريق، أو رقم الحجل<input id="ps-q" type="search" autocomplete="off" value="${esc(q)}"></label><div id="ps-hits" aria-live="polite">${hits()}</div>`;
  // ---------- entering a year: the edition, its competitions with what was merged, then the winners
  const named = () => f.t === 'أخرى' ? f.other.trim() : f.t, idOf = () => `${{ 'كتارا': 'katara', 'مرمي': 'marmi' }[named()] || 'x' + [...named()].map(c => c.charCodeAt(0).toString(36)).join('')}-${f.year}`;
  const filled = () => all().filter(e => e.comps.length), fromOf = t => (filled().find(e => e.t === t) || filled()[0])?.id || '';
  const blankRows = c => [1, 2, 3].map(w => { const r = c.rows.find(r => r.w === w) || { name: '', v: '', ring: '' }; return f.form ? { w, name: f.form['n' + w], v: f.form['v' + w], ring: f.form['r' + w] } : { ...r, w }; });
  function entry() {
    if (!purse()) return '<p class="note bad">الحفظ غير متاح على هذا المتصفح الآن. افتح الموقع من متصفح عادي وليس التصفح الخفي.</p>';
    const s = f.step, c = f.comps[f.at], own = mine().find(m => m.id === idOf()), opts = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('');
    return `<ol class="ps-steps">${['النسخة', 'المسابقات والدمج', 'الفائزون'].map((t, i) => `<li class="${i < s ? 'on' : ''}">${t}</li>`).join('')}</ol>${f.said ? `<p class="note" role="status">${esc(f.said)}</p>` : ''}<div class="ps-box">${s === 1 ? `<h2>أي بطولة وأي سنة؟</h2><p>ننسخ لك قائمة المسابقات من نسخة موجودة حتى لا تكتبها من جديد.</p><div class="ps-two"><label>البطولة<select id="ps-t">${opts(['كتارا', 'مرمي', 'أخرى'].map(t => [t, t]), f.t)}</select></label><label>السنة<select id="ps-y">${opts(Array.from({ length: 19 }, (_, i) => [2026 - i, 2026 - i]), f.year)}</select></label>${f.t === 'أخرى' ? `<label>اسم البطولة<input id="ps-o" value="${esc(f.other)}"></label>` : ''}<label>انسخ المسابقات من<select id="ps-f">${opts([...filled().map(e => [e.id, `${e.t} ${e.year}`]), ['', 'قائمة فارغة']], f.from)}</select></label></div><p class="ps-err" role="alert">${esc(f.err)}</p><div class="row"><button type="button" class="btn big" data-do="to2">التالي</button>${own ? '<button type="button" class="btn ghost" data-do="forget">حذف ما أدخلته لهذه السنة</button>' : ''}</div>`
      : s === 2 ? `<h2>مسابقات ${esc(named())} ${f.year}</h2><p>اختر مسابقتين أو أكثر ثم اضغط «ادمج»، أو احذف ما لم يُقم تلك السنة.</p><div class="row"><button type="button" class="btn ghost" data-do="merge"${f.sel.length > 1 ? '' : ' disabled'}>ادمج المختار</button><button type="button" class="btn ghost" data-do="split"${f.sel.length === 1 && f.comps[f.sel[0]].parts ? '' : ' disabled'}>فك الدمج</button><button type="button" class="btn ghost" data-do="drop"${f.sel.length ? '' : ' disabled'}>احذف المختار</button></div><div class="ps-list">${f.comps.map((x, i) => `<button type="button" aria-pressed="${f.sel.includes(i)}" data-sel="${i}">${esc(x.comp)}${x.covers.length > 1 ? `<small>تضم: ${x.covers.map(esc).join(' + ')}</small>` : ''}</button>`).join('') || '<p>القائمة فارغة، أضف أول مسابقة.</p>'}</div><div class="row"><input id="ps-n" class="ps-grow" aria-label="اسم مسابقة جديدة" placeholder="اسم مسابقة جديدة"><button type="button" class="btn ghost" data-do="add">أضف</button></div><p class="ps-err" role="alert">${esc(f.err)}</p><div class="row"><button type="button" class="btn big" data-do="to3"${f.comps.length ? '' : ' disabled'}>التالي: الفائزون</button><button type="button" class="btn ghost" data-do="to1">رجوع</button></div>`
      : `<label>المسابقة (${f.at + 1} من ${f.comps.length})<select id="ps-c">${opts(f.comps.map((x, i) => [i, `${x.comp}${x.rows.length ? ' (محفوظة)' : ''}`]), f.at)}</select></label>${c.covers.length > 1 ? `<p>مسابقة مدمجة تضم: ${c.covers.map(esc).join(' + ')}</p>` : ''}${blankRows(c).map(r => `<div class="ps-r3">${medal(r.w)}<input id="ps-n${r.w}" list="ps-known" autocomplete="off" aria-label="اسم المركز ${PL[r.w]}" placeholder="المركز ${PL[r.w]}" value="${esc(r.name)}"><input id="ps-v${r.w}" dir="ltr" inputmode="decimal" aria-label="توقيت المركز ${PL[r.w]}" placeholder="التوقيت" value="${esc(r.v)}"><input id="ps-r${r.w}" dir="ltr" aria-label="حجل المركز ${PL[r.w]}" placeholder="الحجل" value="${esc(r.ring)}"></div>`).join('')}<datalist id="ps-known">${people().map(p => `<option value="${esc(p.name)}">`).join('')}</datalist><details><summary>عندك الأسماء في إكسل؟ الصقها هنا</summary><label>ثلاثة صفوف: الاسم، التوقيت، الحجل<textarea id="ps-p" rows="4"></textarea></label><button type="button" class="btn ghost" data-do="paste">وزّعها على المراكز</button></details><p class="ps-err" role="alert">${esc(f.err)}</p><div class="row"><button type="button" class="btn big" data-do="save">حفظ والانتقال للتالية</button><button type="button" class="btn ghost" data-do="to2">رجوع للمسابقات</button><button type="button" class="btn ghost" data-ed="${esc(idOf())}">شاهد ${esc(named())} ${f.year}</button></div>`}</div>`;
  }
  const val = k => box.querySelector(`#ps-${k}`)?.value.trim() || '', keep = () => purse().put(`past:${idOf()}`, { t: named(), year: f.year, comps: copyOf(f.comps) });
  const start = e => { f = { step: 1, t: ['مرمي', 'كتارا'].includes(e.t) ? e.t : 'أخرى', other: e.t, year: e.year, from: fromOf(e.t), comps: [], sel: [], at: 0, said: '', err: '', form: null }; };
  const acts = {
    retry: () => load(),
    async forget() { const e = named(); if (!await ask({ title: `حذف ما أدخلته لـ${e} ${f.year}`, body: 'تُحذف المسابقات والفائزون الذين أدخلتهم لهذه السنة. النسخة المنشورة، إن وجدت، تبقى كما هي.', yes: 'حذف', danger: true })) return; await purse().drop(`past:${idOf()}`); toast('حُذفت'); },
    to1() { f.step = 1; },
    to2() {
      f.sel = []; f.form = null; if (f.step === 3) { f.step = 2; return; } if (!named()) { f.err = 'اكتب اسم البطولة.'; return; }
      // A year that is there already is opened as it stands, with its winners.
      const was = mine().find(m => m.id === idOf()) || all().find(e => e.id === idOf() && e.comps.length), from = all().find(e => e.id === f.from);
      f.comps = was ? copyOf(was.comps) : (from?.comps || []).map(c => ({ comp: c.comp, g: c.g, covers: [...c.covers], n: 0, rows: [] })); f.step = 2;
    },
    merge() { const p = [...f.sel].sort((a, b) => a - b).map(i => f.comps[i]), first = Math.min(...f.sel), age = c => /^دعو (فرخ|قرناس) /.exec(c.comp)?.[1], same = age(p[0]) && p.every(c => age(c) === age(p[0])); f.comps = f.comps.filter((_, i) => !f.sel.includes(i)); f.comps.splice(first, 0, { comp: p.map((c, i) => i && same ? c.comp.replace(/^دعو \S+ /, '') : c.comp).join(' و'), g: p[0].g, n: 0, covers: [...new Set(p.flatMap(c => c.covers))], rows: [], parts: p }); f.sel = []; },
    split() { const i = f.sel[0]; f.comps.splice(i, 1, ...f.comps[i].parts); f.sel = []; },
    drop() { f.comps = f.comps.filter((_, i) => !f.sel.includes(i)); f.sel = []; },
    add() { const n = val('n'); if (!n) { f.err = 'اكتب اسم المسابقة.'; return; } if (f.comps.some(c => fold(c.comp) === fold(n))) { f.err = 'هذه المسابقة موجودة في القائمة.'; return; } f.comps.push({ comp: n, g: /سلوقي/.test(n) ? 'سباق السلوقي' : /طلع/.test(n) ? 'الطلع' : /صقار/.test(n) ? 'الصقار الواعد' : /دعو/.test(n) ? 'الدعو' : 'مسابقات أخرى', covers: [n.replace(/^(ال)?دعو |^سباق /, '')], n: 0, rows: [] }); },
    async to3() { await keep(); f.step = 3; f.at = 0; f.form = null; f.sel = []; },
    paste() {
      const l = val('p').split('\n').filter(x => x.trim()).slice(0, 3).map(x => x.split(/\t|\s*[|؛;]\s*| {2,}/).map(y => y.trim())); if (!l.length) { f.err = 'الصق الصفوف أولًا.'; return; } f.form = {};
      [1, 2, 3].forEach(w => { const x = l[w - 1] || [], i = x.findIndex(y => /[\u0621-\u064a]/.test(y) && !/^(الأول|الثاني|الثالث)$/.test(y)), rest = x.slice(i + 1), t = rest.find(y => /^\d{1,2}[.,٫]\d+$/.test(numeral(y))) || ''; Object.assign(f.form, { ['n' + w]: i < 0 ? '' : x[i], ['v' + w]: numeral(t), ['r' + w]: rest.find(y => y && y !== t) || '' }); });
    },
    async save() {
      const c = f.comps[f.at], rows = [1, 2, 3].map(w => ({ w, name: val('n' + w), v: numeral(val('v' + w)), ring: val('r' + w) })); typed();
      if (!rows[0].name || !rows[1].name && rows[2].name) { f.err = rows[0].name ? 'اكتب اسم المركز الثاني قبل الثالث.' : 'اكتب اسم الفائز الأول على الأقل.'; return; } if (rows.some(r => r.v && !/^\d+(\.\d+)?$/.test(r.v))) { f.err = 'التوقيت غير صحيح، مثال: 18.303'; return; }
      if (rows.some(r => !r.name && (r.v || r.ring))) { f.err = 'يوجد توقيت أو حجل بدون اسم.'; return; }
      // A bird already in the archive keeps its mark while its ring is the same.
      const was = c.rows; c.rows = rows.filter(r => r.name).map(r => { const b = was.find(x => x.b !== undefined && ringOf(x.ring) === ringOf(r.ring))?.b; return b === undefined ? r : { ...r, b }; });
      try { await keep(); } catch (e) { c.rows = was; throw e; } f.form = null; f.said = `حُفظت «${c.comp}»، وظهرت في ${named()} ${f.year}.`; if (f.at < f.comps.length - 1) f.at++;
    },
  };
  const typed = () => { if (see === 'entry' && f.step === 3) f.form = Object.fromEntries(['n', 'v', 'r'].flatMap(k => [1, 2, 3].map(w => [k + w, box.querySelector(`#ps-${k}${w}`).value]))); };
  // ---------- the page
  const body = () => see === 'line' ? line() : see === 'top' ? top() : see === 'find' ? find() : see === 'entry' ? entry() : now() ? edition(now()) : '<div class="ps-none"><h2>اختر بطولة من الشريط</h2><p>كل بطولة وسنة تفتح بأبطالها هنا.</p></div>';
  const paint = () => { if (!box) return; const x = box.querySelector('.ps-track')?.scrollLeft; box.innerHTML = `${waiting()}${state === 'wait' ? '' : `${railHtml(see ? '' : id)}<div class="ps-back"><b>${see ? 'أنت في أرشيف السنوات' : now() ? `أنت في أرشيف ${esc(now().t)} ${now().year}` : 'أنت في الأرشيف'}</b><button type="button" data-do="home">رجوع إلى مرمي 2027</button></div><div class="ps-views" role="group" aria-label="أقسام الأرشيف">${VIEWS.map(([k, t]) => `<button type="button" aria-pressed="${k === see}" data-see="${k}">${t}</button>`).join('')}</div><div class="ps-body">${body()}</div>`}`; if (x !== undefined) box.querySelector('.ps-track').scrollLeft = x; };
  const settle = () => { if (!id || !now()) id = filled()[0]?.id || ''; };
  const show = () => { settle(); open(); };
  acts.home = () => home();
  async function click(ev) {
    const t = ev.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset, here = ev.currentTarget === box;
    if (d.ed === LIVE.id) return here ? home() : scrollTo({ top: 0, behavior: 'smooth' });
    if ('ed' in d) { id = d.ed; see = group = ''; return show(); } if (d.fill) { start(all().find(e => e.id === d.fill)); see = 'entry'; return show(); } if (d.q) { q = d.q; see = 'find'; return show(); } if (d.line) { cat = d.line; see = 'line'; return show(); }
    if ('see' in d) { see = d.see; if (see === 'entry' && !f.comps.length) f.from ||= fromOf(f.t); return show(); }
    if ('g' in d) group = d.g; else if (d.cat) cat = d.cat; else if (d.sel) { const i = +d.sel; f.sel = f.sel.includes(i) ? f.sel.filter(x => x !== i) : [...f.sel, i]; }
    else if (d.do) { f.err = ''; if (d.do !== 'save') f.said = ''; t.disabled = true; try { await acts[d.do](); } catch (e) { console.warn(e); f.err = e.message?.match(/[\u0600-\u06ff]/) ? e.message : 'لم يُحفظ. حاول مرة أخرى.'; } if (['home', 'retry'].includes(d.do)) return; }
    const put = box?.contains(t) && t.outerHTML.match(/data-(g|cat|sel)="[^"]*"/)?.[0]; paint(); if ('g' in d && t.closest('.ps-part')) box.querySelector('.ps-chips').scrollIntoView({ block: 'center' }); if (put) box.querySelector(`[${put}]`)?.focus({ preventScroll: true }); if (['to1', 'to2', 'to3', 'save'].includes(d.do)) box.querySelector('.ps-steps')?.scrollIntoView({ block: 'center' });
  }
  const input = ev => { const t = ev.target; if (t.id === 'ps-q') { q = t.value; box.querySelector('#ps-hits').innerHTML = hits(); } else if (t.id === 'ps-o') f.other = t.value; else if (/^ps-[nvr][123]$/.test(t.id)) typed(); };
  const change = ev => { const t = ev.target; if (t.id === 'ps-t') { f.t = t.value; f.from = fromOf(t.value); paint(); } else if (t.id === 'ps-y') { f.year = +t.value; paint(); } else if (t.id === 'ps-f') f.from = t.value; else if (t.id === 'ps-c') { f.at = +t.value; f.err = f.said = ''; f.form = null; paint(); } };
  async function load() { state = 'wait'; paintSpot(); paint(); try { base = await published(secret); state = 'ok'; } catch (e) { console.warn(e); state = 'bad'; } settle(); if (box?.isConnected) again(); else paintSpot(); }
  load();
  return {
    // The rail on the first page. It is filled when the archive is open, and holds its place till then.
    rail() { spot = h('section', { class: 'ps ps-home', 'aria-label': 'السنوات السابقة', onclick: click }); paintSpot(); return spot; },
    page() { settle(); box = h('div', { class: 'ps', onclick: click, oninput: input, onchange: change }); paint(); middle(box); const e = now(); return [h('div', { class: `head${!see && e && kat(e) ? ' ps-kat' : ''}` }, h('h1', {}, see || !e ? 'أرشيف البطولات' : `${e.t} ${e.year}`)), box]; },
    about: () => { const e = now(); return see ? 'أبطال مرمي وكتارا في كل السنوات المسجلة.' : !e ? 'البطولات السابقة في مكان واحد.' : `${e.no ? `النسخة ${e.no}، ` : ''}${e.comps.length ? 'المسابقات وأبطالها.' : 'بانتظار إدخال الأبطال.'}`; },
    figures: () => { const e = now(); return see || !e || state !== 'ok' ? [] : [[size(e), 'مسابقة'], [sumOf(e), 'مشاركة مسجلة'], [e.comps.reduce((n, c) => n + c.rows.length, 0), 'مركز تتويج']].filter(x => x[0]); },
    busy: () => see === 'entry',
  };
}
// Nobody else downloads these files with the site, so the device of admin keeps them itself for when there is no signal.
globalThis.caches?.open('marmi-' + new URL(import.meta.url).searchParams.get('v')).then(c => c.addAll([import.meta.url, at(`past.css${new URL(import.meta.url).search}`), ...['medal-1.webp', 'medal-2.webp', 'medal-3.webp', 'past-sky.webp', 'past-flag.webp', 'past-katara.webp', 'past-trim.png'].map(f => at(`img/${f}`))])).catch(() => {});
