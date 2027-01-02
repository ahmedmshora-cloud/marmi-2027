// المالية, for the admin login only: the approved prizes, the winners from the recorded results, their bank details and documents, and a payment letter for each competition.
// The prizes and the wording come with the encrypted data. What is entered here is kept by purse.js.
import { h, plural, fold, latin, toast, ask, button, pick } from './ui.js?v=20270102l';
import { blankLetter, letterPages, letterDocx, withGuide, imagePages, useImage, inWords, money } from './letter.js?v=20270102l';
import { LIMIT } from './purse.js?v=20270102l';

const PLACE = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'], COUNT = { 1: 'المركز الأول', 2: 'المركزين الأول والثاني', 3: 'المراكز الثلاثة الأولى', 5: 'المراكز الخمسة الأولى' };
const DOCS = [['card', 'صورة البطاقة الشخصية'], ['iban', 'شهادة الآيبان'], ['bank', 'صورة البيانات البنكية']], CHEQUE = 'يرجى إصدار شيك لعدم توافر بيانات بنكية حسب طلب المشارك';
const STATE = { wait: ['بانتظار النتائج', ''], less: ['ناقص بيانات', ''], ready: ['جاهز للإصدار', 'ok'], sent: ['صدر الكتاب', 'ok'], paid: ['تم الصرف', 'ok'] };
const ui = { blank: 3, open: '', filter: '', which: '', groups: [] };
export const leaveFinance = () => { ui.open = ui.which = ''; ui.groups = []; };

// ---------- the bank account
const LONG = { QA: 29, SA: 24, AE: 23, KW: 30, BH: 22, OM: 23 };
export const tidyIban = s => latin(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
// Every IBAN carries two check digits, so a mistyped one is caught before the letter goes out.
export function ibanFault(s) {
  if (!s) return ''; if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) return 'الآيبان يبدأ بحرفين ثم أرقام، مثل QA00'; const n = LONG[s.slice(0, 2)];
  if (n && s.length !== n) return `آيبان ${s.slice(0, 2)} لازم يكون ${n} خانة، والمكتوب ${s.length}`; if (s.length < 15 || s.length > 34) return 'طول الآيبان غير صحيح';
  let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) r = +`${r}${parseInt(c, 36)}` % 97; return r === 1 ? '' : 'الآيبان فيه رقم غلط، راجعه من الشهادة';
}
const swiftOf = (banks, iban) => banks.find(([b]) => /^\D+$/.test(b) ? iban.slice(4, 8) === b : iban.startsWith(b.slice(0, 2)) && iban.slice(4, 6) === b.slice(2))?.[1] || '';
const spaced = s => s.replace(/(.{4})(?=.)/g, '$1 ');

// `site` gives the winners recorded on the site, `names` the participants to choose from, and `tools` the printing and saving of the admin area.
export function financeView({ prizes, purse, site, races, names, today, dateText, again, link }, tools) {
  const { pdfFile, preview, download, lib, office, results, XLSX, year } = tools, set = act => { const y = scrollY; act(); again(); scrollTo(0, y); };
  const L = { ...prizes.letter, top: 45, bottom: 28, owner: true, ...purse.get('set') }, lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean), fill = (t, o) => t.replace(/\{(.+?)\}/g, (_, k) => o[k] ?? '');
  // The paper of the letters: the letterhead that came with the data, or one put in its place. `ready` paper has it already, so only the writing is printed, in the same places.
  const drawnHead = purse.all('file').find(f => f.to === 'head'), given = !drawnHead && prizes.paper, ready = L.paper === 'ready', head = drawnHead ? heads.get(drawnHead.id) : given ? givenHead(given) : null;
  const place = { top: Math.max(+L.top, given?.top || 0), bottom: Math.max(+L.bottom, given?.bottom || 0), head: !ready && head?.id || '' };
  const print = async (pages, name) => { if (place.head) { const i = new Image(); i.src = URL.createObjectURL(head.blob); await i.decode().finally(() => URL.revokeObjectURL(i.src)); } return tools.print(pages, name); };
  const word = async (m, name) => download(`${name}.docx`, await letterDocx(await lib('docx.min.js', 'docx'), m, m.head && { type: head.blob.type === 'image/png' ? 'png' : 'jpg', data: await head.blob.arrayBuffer() }));
  const paperPick = () => [pick('الورق في الطابعة', [['', 'ورق أبيض'], ['ready', 'ورق الليتر هيد الجاهز']], ready ? 'ready' : '', v => purse.put('set', { ...purse.get('set'), paper: v }).then(() => set(() => {}))),
    h('p', { class: 'muted' }, ready ? 'تنطبع الكتابة بس، في أماكنها على الليتر هيد الجاهز. وكذلك ملفات PDF وWord.' : head ? 'الليتر هيد ينطبع مع الكتاب.' : 'ما في ليتر هيد مرفوع. ارفعه من «إعدادات الكتب».', ' اختر في نافذة الطباعة A4 وحجم 100%.')];
  const people = purse.all('person'), files = purse.all('file'), docs = (to, kind) => files.filter(f => f.to === to && (!kind || f.kind === kind)).sort((a, b) => a.at < b.at ? -1 : 1);

  // ---------- winners and what each one still needs
  const raceOf = it => { const c = purse.get(`comp:${it.id}`); return c?.source !== undefined ? c.source : it.comp || ''; };
  // One person has one bank account in the system, however many prizes they win.
  const personFor = x => { const o = x.person && people.find(p => p.id === x.person); if (o) return o; return x.nid && people.find(p => p.nid === x.nid) || people.find(p => fold(p.name) === fold(x.name) && (!x.nid || !p.nid)); };
  const facts = new Map(), of = it => { if (!facts.has(it.id)) facts.set(it.id, work(it)); return facts.get(it.id); };
  function work(it) {
    const race = raceOf(it), found = race ? site(race) : null, comp = purse.get(`comp:${it.id}`) || {}, own = purse.all('line').filter(x => x.item === it.id), prize = (rank, kind) => kind === 'through' ? it.each : rank ? it.prizes[rank - 1] ?? it.rest ?? 0 : it.rest ?? 0;
    const all = [...(found?.lines || []).map(x => ({ ...x, id: `${it.id}|${x.key}`, race: true })), ...own.filter(x => x.typed).map(x => ({ ...x, key: x.id }))].map(x => {
      const o = x.race ? purse.get(`line:${x.id}`) || {} : x, p = personFor({ ...x, person: o.person }), value = o.amount ?? prize(x.rank, x.kind), cash = typeof value === 'number' ? value : 0;
      const need = [!p?.en && 'الاسم بالإنجليزي', !(p?.nid || x.nid) && 'رقم البطاقة', ...(p?.cheque ? [] : [!p?.iban ? 'الآيبان' : ibanFault(p.iban) && 'آيبان غير صحيح', !p?.swift && 'Swift Code']), ...DOCS.filter(([k]) => !(p && docs(p.id, k).length) && (k === 'card' || !p?.cheque)).map(([, t]) => t)].filter(Boolean);
      return { ...x, p, value, cash, usual: prize(x.rank, x.kind), need, out: !!o.out, name: p?.name || x.name, prize: typeof value === 'number' ? money(value) : value, place: x.kind === 'through' ? `متأهل${x.group ? `، المجموعة ${x.group}` : ''}` : x.rank ? `المركز ${PLACE[x.rank - 1]}` : 'فائز' };
    }).sort((a, b) => (a.kind === 'through') - (b.kind === 'through') || (a.rank || 99) - (b.rank || 99) || (a.group || 0) - (b.group || 0));
    const letters = purse.all('letter').filter(x => x.item === it.id).sort((a, b) => a.date < b.date ? -1 : 1), done = new Set(letters.flatMap(x => x.rows.map(r => r.k))), count = all.filter(x => !x.out), held = comp.held || [], ranks = new Set(all.filter(x => x.kind !== 'through').map(x => x.rank)), missing = all.some(x => x.kind !== 'through') ? it.prizes.map((_, i) => i + 1).filter(n => !ranks.has(n)) : [];
    const left = count.filter(x => !done.has(x.id)), state = left.length ? left.some(x => x.need.length) ? 'less' : 'ready' : !letters.length ? 'wait' : letters.every(x => x.paid) ? 'paid' : 'sent';
    return { race, found, comp, all, count, letters, done, left, held, missing, state, sum: count.reduce((n, x) => n + x.cash, 0) };
  }
  const shown = x => x.team && L.owner && x.name !== x.team ? `${x.name} (${x.team})` : x.team || x.name;

  // ---------- the letter
  function letterOf(it, list, old) {
    const w = of(it), cash = list.reduce((n, x) => n + x.cash, 0), went = list.filter(x => x.kind === 'through').length, won = list.length - went, who = went ? won ? 'المتأهلين والفائزين' : 'المتأهلين' : 'الفائزين', all = !went && won === it.prizes.length && list.every(x => x.rank), held = w.held.filter(n => w.missing.includes(n)).map(n => PLACE[n - 1]);
    const o = { المهرجان: L.fest, المسابقة: it.of, من: who, المراكز: all && COUNT[won] ? ` ب${COUNT[won]}` : '', العدد: [went && `لعدد ${went} متأهل`, won && `${went ? 'و' : 'ل'}عدد ${won} ${went ? 'فائزين بالنهائي' : 'فائزين'}`].filter(Boolean).join(' '), المبلغ: money(cash), كتابة: inWords(cash) }, day = old?.date || ui.date || today(), seen = new Set();
    return { date: day.split('-').reverse().join('/'), day, ref: old ? old.ref : ui.ref || '', to: lines(L.to), respect: L.respect, greeting: L.greeting, of: it.of, subject: w.comp.subject || fill(L.subject, o), body: w.comp.body || fill(L.few, o), long: w.comp.body || fill(L.many, o),
      placeHead: it.label ? 'المسابقة' : 'المركز', rows: list.map(x => ({ name: shown(x), place: it.label ? `${x.place} (${it.label})` : x.kind === 'through' ? x.place : x.place.replace('المركز ', ''), amount: x.prize })), total: cash, words: inWords(cash),
      note: [held.length && fill(L.withheld, { الجائزة: `${['جائزة المركز', 'جائزتي المركزين'][held.length - 1] || 'جوائز المراكز'} ${held.join(' و')}` }), w.comp.note].filter(Boolean).join('\n'),
      banks: list.filter(x => { const k = x.p?.id || x.name; return !seen.has(k) && seen.add(k); }).map(x => ({ en: x.p?.en || x.name, id: x.p?.nid || x.nid || '', iban: x.p?.iban || '', swift: x.p?.swift || '', cheque: x.p?.cheque ? CHEQUE : '' })),
      closing: L.closing, attach: lines(w.comp.attach || L.attach), sign: lines(L.sign), ...place };
  }
  // The empty form carries the wording and the settings of the other letters.
  function blankForm() {
    const race = `مسابقة ${'.'.repeat(44)}`, o = { المهرجان: L.fest, المسابقة: race, من: 'الفائزين' };
    return blankLetter({ to: lines(L.to), respect: L.respect, greeting: L.greeting, of: race, subject: fill(L.subject, o), body: fill(L.few, o), long: fill(L.few, o), closing: L.closing, attach: lines(L.attach), sign: lines(L.sign), ...place }, ui.blank, PLACE);
  }
  const nameOf = it => `كتاب صرف جوائز ${it.name.replace(/[()]/g, '')} ${year}`;
  if (drawnHead && !heads.has(drawnHead.id)) { heads.set(drawnHead.id, null); loadPicture(purse, drawnHead).then(x => { heads.set(drawnHead.id, x); again(); }, e => { heads.delete(drawnHead.id); toast(e.message, true); }); }

  // ---------- the letter with everything that goes with it
  async function bundle(it, list, old) {
    const parts = [{ pages: letterPages(letterOf(it, list, old)) }], w = of(it), res = w.race ? results(w.race) : []; if (res.length) parts.push({ pages: res });
    const add = async (title, l, card) => { const pics = []; for (const f of l) if (f.type === 'application/pdf') parts.push({ pdf: await purse.file(f.id), title: f.name }); else pics.push({ ...await loadPicture(purse, f), card }); if (pics.length) parts.push({ pages: imagePages(pics, title) }); };
    await add(`${it.name}: تقرير الحكام`, docs(`item:${it.id}`)); const seen = new Set();
    for (const x of list) if (x.p && !seen.has(x.p.id)) { seen.add(x.p.id); for (const [k, t] of DOCS) await add(`${x.name}: ${t}`, docs(x.p.id, k), k === 'card'); }
    return parts;
  }
  async function bundleFile(parts, name) {
    const PDFLib = await lib('pdf-lib.min.js', 'PDFLib'), drawn = parts.flatMap(x => x.pages || []), src = await PDFLib.PDFDocument.load(await (await pdfFile(drawn, name)).arrayBuffer()), out = await PDFLib.PDFDocument.create(); let at = 0; out.setTitle(name);
    for (const x of parts) {
      let from = src, list = x.pages?.map(() => at++);
      if (x.pdf) { try { from = await PDFLib.PDFDocument.load(x.pdf); } catch { throw new Error(`ما قدرت أضيف الملف «${x.title}». ممكن يكون محمي بكلمة مرور، ارفعه صورة.`); } list = from.getPageIndices(); }
      for (const p of await out.copyPages(from, list)) out.addPage(p);
    }
    return new File([await out.save()], `${name}.pdf`, { type: 'application/pdf' });
  }
  const askGaps = async list => { const bad = list.filter(x => x.need.length); return !bad.length || ask({ title: 'فيه بيانات ناقصة', body: h('ul', { class: 'fin-gaps' }, bad.slice(0, 12).map(x => h('li', {}, h('b', {}, x.name), `: ${x.need.join('، ')}`)), bad.length > 12 && h('li', {}, `و${bad.length - 12} غيرهم`)), yes: 'متابعة بدونها' }); };

  // ---------- one winner: the account and the documents
  function winnerForm(it, x) {
    const p = x?.p, q = { name: p?.name || x?.name || '', en: p?.en || '', nid: p?.nid || x?.nid || '', iban: p?.iban || '', swift: p?.swift || '', cheque: !!p?.cheque }, fresh = !x, typed = fresh || !x.race; let id = p?.id || '';
    const input = (k, more = {}) => h('input', { value: q[k], autocomplete: 'off', oninput: e => { q[k] = e.target.value; look(); }, ...more }), say = h('p', { class: 'found', role: 'alert' }), rank = h('select', {}, [...it.prizes.map((v, i) => [i + 1, `المركز ${PLACE[i]}`]), ...(it.each ? [['through', 'متأهل']] : []), ...(it.rest ? [['', 'فائز بالنهائي']] : [])].map(([v, t]) => h('option', { value: v, selected: x ? String(x.kind === 'through' ? 'through' : x.rank || '') === String(v) : v === (of(it).missing[0] || it.prizes.findIndex((_, i) => !of(it).all.some(z => z.rank === i + 1)) + 1) }, t))), team = h('input', { value: x?.team || '', autocomplete: 'off' });
    const swift = input('swift', { dir: 'ltr', maxLength: 11 }), iban = input('iban', { dir: 'ltr', placeholder: 'QA..', maxLength: 42 }), name = input('name', { list: 'fin-names', required: true }), nid = input('nid', { dir: 'ltr', inputMode: 'numeric' }), amount = h('input', { value: x?.prize || '', dir: 'ltr', placeholder: 'حسب جدول الجوائز' }), cheque = h('input', { type: 'checkbox', checked: q.cheque, onchange: e => { q.cheque = e.target.checked; look(); } }), bank = h('div', { class: 'fields' }, h('label', {}, 'Beneficiary IBAN', iban, h('small', { class: 'fin-say' })), h('label', {}, 'Swift Code', swift));
    iban.value = spaced(q.iban);
    const clean = () => ({ name: q.name.trim().replace(/\s+/g, ' '), en: q.en.trim().replace(/\s+/g, ' ').toUpperCase(), nid: latin(q.nid).replace(/\s/g, ''), iban: q.cheque ? '' : tidyIban(q.iban), swift: q.cheque ? '' : q.swift.trim().toUpperCase(), cheque: q.cheque });
    function look() {
      const v = clean(), wrong = ibanFault(v.iban), twin = v.iban && people.find(o => o.iban === v.iban && o.id !== id), auto = swiftOf(prizes.banks, v.iban), note = bank.querySelector('.fin-say'); bank.hidden = q.cheque;
      if (auto && !wrong && !q.swift) { q.swift = auto; swift.value = auto; } note.textContent = wrong || (v.iban ? 'رقم الآيبان صحيح' : ''); note.classList.toggle('bad', !!wrong); say.textContent = twin ? `نفس الآيبان مسجل باسم ${twin.name}` : '';
    }
    name.addEventListener('change', () => { const n = names().get(name.value.trim()); if (n?.id && !q.nid) { q.nid = n.id; nid.value = n.id; } });
    const keep = async () => {
      const v = clean(); if (!v.name) throw new Error('اكتب اسم الفائز');
      const text = latin(amount.value).trim(), n = +text.replace(/[,،\s]/g, ''), value = !text || text === x?.prize ? undefined : Number.isFinite(n) ? n : text, key = x?.id || `${it.id}|t${Date.now().toString(36)}`;
      const other = !id && people.find(o => v.nid ? o.nid === v.nid : fold(o.name) === fold(v.name) && !o.nid); if (other) id = other.id; id ||= `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      // A person already known keeps what is not filled in here.
      await purse.put(`person:${id}`, other ? Object.fromEntries(Object.entries({ name: v.name, en: v.en || other.en, nid: v.nid || other.nid, iban: v.iban || other.iban, swift: v.swift || other.swift, cheque: v.cheque || !v.iban && other.cheque }).map(([k, y]) => [k, y ?? ''])) : v);
      const was = purse.get(`line:${key}`) || {}, own = typed ? { typed: true, item: it.id, rank: rank.value === 'through' ? 0 : +rank.value || 0, kind: rank.value === 'through' ? 'through' : '', name: v.name, team: team.value.trim(), nid: v.nid } : {};
      await purse.put(`line:${key}`, { ...was, ...own, item: it.id, person: id, ...(value !== undefined ? { amount: value } : {}) }); x ||= { id: key, race: false, name: v.name, prize: '' }; return id;
    };
    const slots = h('div', { class: 'fin-docs' }), paint = () => slots.replaceChildren(...DOCS.map(([k, t]) => slot(t, purse.all('file').filter(f => f.to === id && f.kind === k && id), async l => { await keep(); await take(l, id, k); paint(); }, paint)));
    const same = p ? prizes.items.flatMap(o => of(o).all.filter(y => y.p?.id === p.id && y.id !== x.id).map(y => `${o.name} (${y.place})`)) : [];
    const d = h('dialog', { class: 'ask wide' }, h('form', { method: 'dialog', onsubmit: async e => { e.preventDefault(); try { await keep(); d.close(); toast('انحفظت بيانات الفائز'); } catch (err) { toast(err.message, true); } } },
      h('h2', {}, fresh ? `إضافة فائز: ${it.name}` : `${x.place}: ${x.name}`), x?.team && x.race && h('p', { class: 'note' }, `مشارك باسم ${x.team}`), same.length > 0 && h('p', { class: 'note' }, `نفس البيانات مستخدمة في: ${same.join('، ')}`),
      h('div', { class: 'fields' }, typed && h('label', {}, 'المركز', rank), h('label', {}, 'اسم الفائز بالعربي', name), typed && h('label', {}, 'الفريق (إن وجد)', team), h('label', {}, 'Beneficiary Name', input('en', { dir: 'ltr' }), h('small', {}, 'مثل ما هو في شهادة الآيبان')), h('label', {}, 'رقم البطاقة الشخصية ID.NO', nid), h('label', {}, 'الجائزة', amount)),
      h('label', { class: 'check' }, cheque, 'بدون حساب بنكي، يصدر له شيك'), bank, say, h('datalist', { id: 'fin-names' }, [...names().keys()].map(n => h('option', { value: n }))), slots,
      h('div', { class: 'row end' }, h('button', { class: 'btn' }, 'حفظ'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق'), !fresh && !x.race && button('حذف الفائز', async () => { if (!confirmDrop.on) { confirmDrop.on = true; return toast('اضغط «حذف الفائز» مرة ثانية للتأكيد'); } await purse.drop(`line:${x.id}`); d.close(); toast('انحذف الفائز'); }, 'btn ghost remove'))));
    const confirmDrop = {}; d.addEventListener('close', () => { d.remove(); again(); }); document.body.append(d); look(); paint(); d.showModal();
  }
  // A place for documents: pictures and PDF files, taken with the camera or chosen.
  function slot(title, list, add, paint) {
    const input = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, class: 'sr', 'aria-label': title, onchange: async e => { const l = [...e.target.files]; e.target.value = ''; box.setAttribute('aria-busy', 'true'); try { await add(l); toast('انحفظ الملف'); } catch (err) { console.error(err); toast(err.message?.match(/[\u0600-\u06ff]/) ? err.message : 'ما قدرت أقرأ الملف', true); } box.removeAttribute('aria-busy'); } });
    const box = h('div', { class: 'fin-doc' + (list.length ? ' has' : '') }, h('b', {}, title), list.map(f => h('div', { class: 'row between' }, button(f.name, () => show(f), 'btn ghost small'), button('حذف', async () => { if (!await ask({ title: 'حذف الملف', body: f.name, yes: 'حذف', danger: true })) return; await purse.dropFile(f.id); paint(); }, 'btn ghost small remove'))), h('label', { class: 'btn ghost small' }, list.length ? 'إضافة ملف' : 'رفع', input)); return box;
  }
  async function show(f) { const tab = open('', '_blank'), bytes = await purse.file(f.id).catch(e => { tab?.close(); throw e; }), u = URL.createObjectURL(new Blob([bytes], { type: f.type })); if (tab) tab.location = u; else download(f.name, new Blob([bytes], { type: f.type })); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
  async function take(list, to, kind) {
    for (const f of list) {
      const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name); if (pdf && f.size > LIMIT) throw new Error(`الملف «${f.name}» أكبر من 15 ميجا`);
      const x = pdf ? { bytes: await f.arrayBuffer(), type: 'application/pdf' } : await shrink(f, kind === 'head');
      if (pdf && !new TextDecoder('latin1').decode(x.bytes.slice(0, 1024)).includes('%PDF')) throw new Error(`الملف «${f.name}» ليس PDF سليم`);
      await purse.addFile({ to, kind, name: f.name, type: x.type }, x.bytes);
    }
  }

  // ---------- settings of the letters
  function settings() {
    const v = { ...L, top: place.top, bottom: place.bottom }, area = (k, t, rows = 2) => h('label', {}, t, h('textarea', { rows, value: v[k], oninput: e => { v[k] = e.target.value; } })), line = (k, t, more = {}) => h('label', {}, t, h('input', { value: v[k], oninput: e => { v[k] = e.target.value; }, ...more })), num = k => ({ type: 'number', min: given?.[k] || 0, max: 110, step: 1 });
    const paper = h('div', { class: 'fin-docs' }), paint = () => paper.replaceChildren(slot(prizes.paper ? 'ليتر هيد ثاني بدل الموجود (صورة A4 كاملة)' : 'ليتر هيد الجمعية (صورة A4 كاملة)', purse.all('file').filter(f => f.to === 'head'), async l => { if (l.length > 1 || l[0].type === 'application/pdf') throw new Error('ارفع صورة واحدة للّيتر هيد (PNG أو JPG)'); const old = purse.all('file').filter(f => f.to === 'head'); await take(l, 'head', 'head'); for (const f of old) await purse.dropFile(f.id); paint(); }, paint)); paint();
    const d = h('dialog', { class: 'ask wide' }, h('form', { method: 'dialog', onsubmit: async e => { e.preventDefault(); const out = {}; for (const k of ['to', 'respect', 'greeting', 'fest', 'closing', 'attach', 'sign', 'top', 'bottom', 'owner', 'paper']) out[k] = v[k]; await purse.put('set', out); d.close(); toast('انحفظت الإعدادات لكل الكتب'); } },
      h('h2', {}, 'إعدادات الكتب'), area('to', 'الموجه إليه'), h('div', { class: 'fields' }, line('respect', 'اللقب'), line('greeting', 'التحية')), area('fest', 'اسم المهرجان في الكتاب'), area('closing', 'الخاتمة', 1), area('attach', 'المرفقات، كل مرفق في سطر', 3), area('sign', 'التوقيع: الاسم ثم الصفة'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: v.owner, onchange: e => { v.owner = e.target.checked; } }), 'اكتب اسم المالك وبعده اسم الفريق بين قوسين، مثل كتب مرمي 2026'),
      h('h3', {}, 'الطباعة على الليتر هيد'), h('p', { class: 'muted' }, 'الكتابة تبدأ وتنتهي عند هذه المسافات، عشان ما تطلع فوق شعارات الليتر هيد.'), h('div', { class: 'fields' }, line('top', 'المسافة من فوق (مم)', num('top')), line('bottom', 'المسافة من تحت (مم)', num('bottom'))), paper,
      h('div', { class: 'row end' }, h('button', { class: 'btn' }, 'حفظ'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق'))));
    d.addEventListener('close', () => { d.remove(); again(); }); document.body.append(d); d.showModal();
  }
  const s = purse.state(), keepNote = h('p', { class: `note fin-sync${s.linked && !s.bad ? '' : ' bad'}`, role: 'status' }, s.bad || (!s.linked ? 'هذا الجهاز غير مربوط بالمزامنة. البيانات والمرفقات محفوظة على هذا المتصفح فقط، ولو انمسحت بيانات المتصفح تضيع. ' : s.waiting ? `جاري رفع ${plural(s.waiting, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')}. لا تقفل الصفحة.` : s.at ? 'كل البيانات والمرفقات محفوظة ومشفرة في مساحتك الخاصة، وتوصل لأجهزة admin المربوطة فقط.' : navigator.onLine ? 'جاري المزامنة...' : 'بدون إنترنت. شغلك محفوظ هنا وينتقل أول ما يرجع النت.'), !s.linked && button('ربط الجهاز', link, 'btn ghost small'));
  const tag = k => h('span', { class: `tag ${STATE[k][1]}` }, STATE[k][0]);

  // ---------- one competition
  const it = prizes.items.find(x => x.id === ui.open);
  if (it) {
    const w = of(it), old = w.letters.find(x => x.id === ui.which) || !w.left.length && w.letters.at(-1) || null, groups = [...new Set(w.left.filter(x => x.group && x.kind === 'through').map(x => x.group))], on = ui.groups.filter(g => groups.includes(g)), comp = v => purse.put(`comp:${it.id}`, { ...purse.get(`comp:${it.id}`), ...v }).then(() => set(() => {}));
    const list = old ? old.rows.map(r => w.all.find(x => x.id === r.k)).filter(Boolean) : w.left.filter(x => !on.length || on.includes(x.group)), moved = old ? old.rows.filter(r => { const x = w.all.find(y => y.id === r.k); return !x || shown(x) !== r.name || x.prize !== r.amount; }) : [], name = nameOf(it) + (on.length && !old ? ` مجموعات ${on.join(' و')}` : '');
    const m = list.length ? letterOf(it, list, old) : null, pages = m ? letterPages(m) : [], act = (t, fn, cls) => button(t, async () => { if (await askGaps(list)) await fn(); }, cls);
    const issue = async () => {
      const total = list.reduce((n, x) => n + x.cash, 0), quiet = w.found && !w.found.done; if (quiet && !await ask({ title: 'النتيجة غير معتمدة', body: 'نتيجة هذه المسابقة ما اعتمدت في صفحة النتائج، وممكن تتغير. تصدر الكتاب؟', yes: 'إصدار' })) return;
      const id = `L${Date.now().toString(36)}`; await purse.put(`letter:${id}`, { item: it.id, date: m.day, ref: m.ref, total, rows: list.map(x => ({ k: x.id, name: shown(x), amount: x.prize })), paid: '' }); set(() => { ui.which = id; ui.groups = []; }); toast('اتسجل إصدار الكتاب');
    };
    return [h('div', { class: 'head' }, h('div', { class: 'row' }, button('كل المسابقات', () => { leaveFinance(); again(); scrollTo(0, 0); }, 'btn ghost'), h('h1', {}, it.name)), tag(w.state)), keepNote,
      h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, 'الفائزون'), button('إضافة فائز', () => winnerForm(it), 'btn ghost small')),
        h('p', { class: 'muted' }, `الجوائز: ${it.prizes.map((v, i) => `${PLACE[i]} ${typeof v === 'number' ? money(v) : v}`).join('، ')}${it.each ? `، وكل متأهل ${money(it.each)}، وكل فائز بالنهائي من المركز الثالث ${money(it.rest)}` : ''}`),
        h('label', { class: 'field' }, 'مصدر النتائج', h('select', { onchange: e => comp({ source: e.target.value }) }, h('option', { value: '', selected: !w.race }, 'تسجيل يدوي'), races.map(([v, t]) => h('option', { value: v, selected: v === w.race }, `نتائج الموقع: ${t}`)))),
        w.found && w.count.length > 0 && !w.found.done && h('p', { class: 'note bad' }, 'النتيجة ما اعتمدت في صفحة النتائج.'), w.found?.tie && h('p', { class: 'note bad' }, 'فيه تعادل في التوقيت. راجع المراكز قبل الصرف.'),
        !w.all.length && h('p', { class: 'empty' }, w.race ? 'النتائج ما اتسجلت على الموقع بعد. الفائزون يظهرون هنا وحدهم أول ما تتسجل.' : 'ما في نتائج على الموقع لهذه المسابقة. اضغط «إضافة فائز».'),
        h('ul', { class: 'fin-list' }, w.all.map(x => h('li', { class: x.out ? 'off' : '' }, h('div', { class: 'fin-who' }, h('small', {}, x.place), h('b', {}, shown(x)), h('span', {}, x.prize, x.value !== x.usual && h('small', {}, ' (معدلة)'))),
          h('div', { class: 'fin-need' }, x.need.length ? h('span', {}, `ناقص: ${x.need.join('، ')}`) : h('span', { class: 'ok' }, x.p.cheque ? 'مكتمل، شيك' : 'مكتمل'), w.done.has(x.id) && h('span', { class: 'ok' }, 'في كتاب صادر')),
          h('div', { class: 'row' }, button('البيانات البنكية والمرفقات', () => winnerForm(it, x), x.need.length ? 'btn small' : 'btn ghost small'), !w.done.has(x.id) && button(x.out ? 'إرجاع للكتاب' : 'استبعاد من الكتاب', async () => { await purse.put(`line:${x.id}`, { ...purse.get(`line:${x.id}`), item: it.id, out: !x.out }); set(() => {}); }, 'btn ghost small'))))),
        w.missing.length > 0 && h('div', { class: 'note' }, w.missing.map(n => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: w.held.includes(n), onchange: e => comp({ held: e.target.checked ? [...w.held, n] : w.held.filter(y => y !== n) }) }), `المركز ${PLACE[n - 1]} بدون فائز. اكتب في الكتاب إن الجائزة محجوبة`)))),
      h('section', { class: 'card' }, h('h2', {}, 'تقرير الحكام'), h('p', { class: 'muted' }, w.race ? 'نتائج الموقع تنضاف للمرفقات وحدها. ارفع التقرير الموقع لو موجود.' : 'ارفع تقرير الحكام أو النتيجة الموقعة.'), h('div', { class: 'fin-docs' }, slot('تقرير الحكام الموقع', docs(`item:${it.id}`), l => take(l, `item:${it.id}`, 'judge'), () => again()))),
      (w.count.length > 0 || w.letters.length > 0) && h('section', { class: 'card' }, h('h2', {}, 'كتاب الصرف'),
        w.letters.length > 0 && pick('الكتاب', [...w.left.length ? [['', `كتاب جديد (${w.left.length})`]] : [], ...w.letters.map((x, i) => [x.id, `كتاب ${i + 1}، ${x.date.split('-').reverse().join('/')}`])], old ? old.id : '', v => set(() => { ui.which = v; })),
        !old && groups.length > 1 && h('fieldset', { class: 'choose' }, h('legend', {}, 'المجموعات في هذا الكتاب'), h('div', { class: 'chips' }, h('button', { type: 'button', 'aria-pressed': String(!on.length), onclick: () => set(() => { ui.groups = []; }) }, 'الكل'), groups.map(g => h('button', { type: 'button', 'aria-pressed': String(on.includes(g)), onclick: () => set(() => { ui.groups = on.includes(g) ? on.filter(y => y !== g) : [...on, g]; }) }, g)))),
        moved.length > 0 && h('p', { class: 'note bad' }, `بعد إصدار الكتاب تغير: ${moved.map(r => r.name).join('، ')}. راجع النتائج قبل الصرف.`),
        !list.length ? h('p', { class: 'muted' }, 'ما في فائزين لهذا الكتاب.') : [
          !old && h('div', { class: 'fields' }, h('label', {}, 'تاريخ الكتاب', h('input', { type: 'date', value: m.day, onchange: e => set(() => { ui.date = e.target.value; }) }), h('small', {}, dateText(m.day))), h('label', {}, 'رقم الكتاب (اختياري)', h('input', { value: ui.ref || '', onchange: e => set(() => { ui.ref = e.target.value.trim(); }) }))),
          h('p', { class: 'note' }, h('b', {}, `${money(m.total)} ريال`), ` (${m.words})، ${plural(list.length, 'فائز واحد', 'فائزين', 'فائزين', 'فائز')}`),
          paperPick(), h('div', { class: 'row exports' }, act('طباعة الكتاب', () => print(pages, name), 'btn big'), act('PDF', async () => { const f = await pdfFile(pages, name); download(f.name, f); }),
            act('Word', () => word(m, name)),
            act('الكتاب مع كل المرفقات PDF', async () => { const f = await bundleFile(await bundle(it, list, old), `${name} مع المرفقات`); download(f.name, f); }, 'btn gold')),
          h('div', { class: 'row' }, !old && act('تسجيل إصدار الكتاب', issue, 'btn ghost'), old && !old.paid && button('تم الصرف', async () => { const { id, ...x } = old; await purse.put(`letter:${id}`, { ...x, paid: today() }); set(() => {}); }, 'btn'), old?.paid && h('span', { class: 'tag ok' }, `تم الصرف ${old.paid.split('-').reverse().join('/')}`),
            old && button(old.paid ? 'تراجع عن الصرف' : 'إلغاء الإصدار', async () => { const { id, ...x } = old; if (!await ask({ title: old.paid ? 'تراجع عن الصرف' : 'إلغاء إصدار الكتاب', body: 'بيانات الفائزين والمرفقات تبقى كما هي.', yes: 'تأكيد' })) return; if (old.paid) await purse.put(`letter:${id}`, { ...x, paid: '' }); else await purse.drop(`letter:${id}`); set(() => { if (!old.paid) ui.which = ''; }); }, 'btn ghost')),
          h('details', {}, h('summary', {}, 'تعديل نص هذا الكتاب'), textForm(m, w.comp, comp))]),
      ...pages.length ? preview(m.head ? pages : head ? letterPages({ ...m, head: head.id }) : withGuide(pages, m.top, m.bottom)) : []];
  }

  // ---------- every competition
  const all = prizes.items.map(x => [x, of(x)]), sum = f => all.reduce((n, [, w]) => n + f(w), 0), paid = sum(w => w.letters.filter(x => x.paid).reduce((n, x) => n + x.total, 0)), kinds = [['', 'الكل'], ...Object.entries(STATE).filter(([k]) => all.some(([, w]) => w.state === k)).map(([k, [t]]) => [k, `${t} (${all.filter(([, w]) => w.state === k).length})`])], filter = kinds.some(([k]) => k === ui.filter) ? ui.filter : '';
  const due = all.map(([x, w]) => [x, w, w.left]).filter(([, , l]) => l.length), names1 = `كتب صرف جوائز كل المسابقات ${year}`, letters = async () => { if (!due.length) throw new Error('ما في كتب جاهزة. الكتاب يظهر بعد تسجيل نتائج المسابقة.'); return await askGaps(due.flatMap(([, , l]) => l)) ? due.flatMap(([x, , l]) => letterPages(letterOf(x, l))) : null; };
  const blankName = `نموذج كتاب صرف جوائز ${ui.blank} فائزين ${year}`;
  const sections = [...new Set(prizes.items.map(x => x.sec))].map(t => [t, all.filter(([x, w]) => x.sec === t && (!filter || w.state === filter))]).filter(([, l]) => l.length);
  return [h('div', { class: 'head' }, h('h1', {}, 'مالية الجوائز'), button('إعدادات الكتب', settings, 'btn ghost')), keepNote,
    h('div', { class: 'tiles' }, [['الجوائز المعتمدة بدون هدد التحدي', money(prizes.approved)], ['مستحق حتى الآن', money(sum(w => w.sum))], ['تم صرفه', money(paid)], ['فائزين ناقصة بياناتهم', sum(w => w.count.filter(x => x.need.length).length)]].map(([t, v]) => h('div', {}, h('b', {}, v), h('span', {}, t)))),
    h('section', { class: 'card' }, h('div', { class: 'row exports' },
      button(`طباعة كل الكتب (${due.length})`, async () => { const p = await letters(); if (p) await print(p, names1); }, 'btn big'), button('PDF لكل الكتب', async () => { const p = await letters(); if (p) { const f = await pdfFile(p, names1); download(f.name, f); } }),
      button('كل الكتب مع المرفقات PDF', async () => { if (!await letters()) return; const parts = []; for (const [x, , l] of due) parts.push(...await bundle(x, l)); const f = await bundleFile(parts, `${names1} مع المرفقات`); download(f.name, f); }, 'btn gold'),
      button('كشف المالية إكسل', async () => { const rows = all.flatMap(([x, w]) => w.count.map(y => [x.name, y.place, shown(y), y.prize, y.p?.en || '', y.p?.nid || y.nid || '', y.p?.cheque ? 'شيك' : y.p?.iban || '', y.p?.swift || '', y.need.join('، ') || 'مكتمل', w.letters.some(z => z.paid && z.rows.some(r => r.k === y.id)) ? 'تم الصرف' : w.done.has(y.id) ? 'صدر الكتاب' : ''])); if (!rows.length) throw new Error('ما في فائزين مسجلين بعد'); download(`كشف المالية ${year}.xlsx`, await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), [{ name: 'المالية', title: `كشف المالية ${year}`, heads: ['المسابقة', 'المركز', 'اسم الفائز', 'الجائزة', 'Beneficiary Name', 'ID.NO', 'IBAN', 'Swift Code', 'البيانات', 'الصرف'], rows }], { name: `كشف المالية ${year}`, date: '' }), XLSX); }, 'btn ghost')),
      paperPick(), h('p', { class: 'muted' }, 'كل كتاب يبدأ في صفحة جديدة. الكتب اللي صدرت ما تنطبع هنا، وتعيد طباعتها من صفحة المسابقة.'), pick('الحالة', kinds, filter, v => set(() => { ui.filter = v; }))),
    h('section', { class: 'card' }, h('h2', {}, 'نموذج كتاب فاضي'), h('p', { class: 'muted' }, 'نفس كتاب الصرف بأماكن فاضية للمسابقة والفائزين والمبالغ والبيانات البنكية. اطبعه واكتب عليه، أو عبيه في Word.'), pick('عدد الفائزين', [[3, '3 فائزين'], [5, '5 فائزين']], ui.blank, v => set(() => { ui.blank = v; })),
      h('div', { class: 'row exports' }, button('طباعة النموذج', () => print(letterPages(blankForm()), blankName), 'btn big'), button('نموذج PDF', async () => { const f = await pdfFile(letterPages(blankForm()), blankName); download(f.name, f); }), button('نموذج Word', () => word(blankForm(), blankName)))),
    ...sections.map(([t, l]) => h('section', { class: 'block' }, h('h2', {}, t), h('div', { class: 'comps' }, l.map(([x, w]) => { const full = w.count.filter(y => !y.need.length).length; return h('button', { type: 'button', class: 'comp', 'data-f': x.id, onclick: () => { leaveFinance(); ui.open = x.id; again(); scrollTo(0, 0); } }, h('div', { class: 'row between' }, h('b', {}, x.name), tag(w.state)), h('strong', {}, x.each ? w.count.length ? money(w.sum) : `${money(x.each)} لكل متأهل` : money(x.prizes.reduce((a, b) => a + b, 0))), h('small', {}, w.count.length ? `بيانات مكتملة: ${full} من ${w.count.length}` : w.race ? 'الفائزون من نتائج الموقع' : 'تسجيل يدوي')); })))),
    h('details', { class: 'card' }, h('summary', {}, 'نسخة احتياطية'), h('p', { class: 'muted' }, 'ملف واحد مشفر فيه كل البيانات والمرفقات، وما يفتح إلا بحساب admin.'), h('div', { class: 'row' }, button('تنزيل نسخة', async () => { const x = await purse.backup(); download(`نسخة المالية ${year} ${today()}.json`, x.text, 'application/json'); if (x.lost) toast(`${x.lost} من الملفات ما وصلت لهذا الجهاز، فما دخلت النسخة`, true); }, 'btn ghost'),
      h('label', { class: 'btn ghost' }, 'استرجاع نسخة', h('input', { type: 'file', accept: '.json,application/json', class: 'sr', onchange: async e => { const f = e.target.files[0]; if (!f) return; try { await purse.restore(await f.text()); toast('رجعت النسخة'); } catch (err) { toast(err.message, true); } } }))))];
}
function textForm(m, now, save) {
  const v = { subject: m.subject, body: m.rows.length > 8 ? m.long : m.body, note: now.note || '', attach: m.attach.join('\n') }, area = (k, t, rows) => h('label', { class: 'field' }, t, h('textarea', { rows, value: v[k], oninput: e => { v[k] = e.target.value; } })), was = { ...v };
  return h('div', { class: 'choose' }, area('subject', 'الموضوع', 2), area('body', 'نص الكتاب', 5), area('note', 'ملاحظة تحت الجدول', 2), area('attach', 'المرفقات', 3), h('div', { class: 'row' }, button('حفظ النص', async () => { await save(Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== was[k]))); toast('انحفظ نص الكتاب'); }), (now.subject || now.body || now.note || now.attach) && button('رجوع للنص الأصلي', () => save({ subject: '', body: '', note: '', attach: '' }), 'btn ghost')),
    now.body && h('p', { class: 'note' }, 'النص معدل باليد، فالأعداد والمبلغ داخله ما تتغير وحدها.'));
}

// ---------- pictures
const heads = new Map(), seen = new Map();
async function shrink(file, whole) {
  let i; try { i = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error(`ما قدرت أفتح الصورة «${file.name}». ارفعها JPG أو PNG أو PDF.`); }
  const k = Math.min(1, (whole ? 2480 : 2200) / Math.max(i.width, i.height) * (whole ? 1.42 : 1)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); i.close();
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', whole ? .93 : .85)); return { bytes: await b.arrayBuffer(), type: 'image/jpeg' };
}
// A picture ready to be drawn on a page.
async function loadPicture(purse, f) {
  if (!seen.has(f.id)) { const blob = new Blob([await purse.file(f.id)], { type: f.type }), i = await createImageBitmap(blob); seen.set(f.id, { id: useImage(blob, i.width / i.height), blob }); i.close(); }
  return seen.get(f.id);
}
let given; const bytesOf = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const givenHead = x => { if (given?.x !== x) { const blob = new Blob([bytesOf(x.png)], { type: 'image/png' }); given = { x, blob, id: useImage(blob, 210 / 297, bytesOf(x.pdf)) }; } return given; };
