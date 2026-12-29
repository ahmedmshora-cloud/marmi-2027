// The page of the box labels, for admin and staff alike: the size, the order, the copies and the boxes, every way to print or send them, and the names of the boxes themselves.
import { h, plural, fold, toast, ask, button, pick } from './ui.js?v=20261229x';
import { LARGE } from './sheets.js?v=20261229x';
import { boxList, SIZES, ORDERS, FULL, labelList, labelPages, labelName, labelPicture } from './labels.js?v=20261229x';

const ui = { size: 'label', order: 'same', copies: {}, only: null, fix: false }, MOST = 100;
let ready;
// `again` draws the page again, and does nothing once the page is left. `tools` are the printing and saving of the admin area.
// `store` holds the published names, what was changed since, and the way to keep a change.
export function boxesView(store, again, { picture, print, pdf, preview, waButton, download, lib, office, XLSX }) {
  const head = h('div', { class: 'head' }, h('h1', {}, 'ملصقات الصناديق'));
  ready ||= Promise.all([document.fonts.load('900 20px Tajawal', 'مرمي 0'), ...LARGE.map(([id]) => picture(id))]).then(() => { ready.done = true; again(); }, () => { ready = null; toast('ما قدرت أحمل تصميم الليبل. تأكد من النت وافتح الصفحة من جديد', true); });
  if (!ready.done) return [head, h('section', { class: 'card' }, h('p', { class: 'muted' }, 'جاري تجهيز الليبل...'))];
  const every = boxList(store.names, store.edits), all = every.filter(b => !b.gone), gone = every.filter(b => b.gone), { size, order, fix } = ui, small = size === 'label', kind = size + order, copies = ui.copies[kind] || (kind === 'labelsame' ? FULL : 1);
  let on = (ui.only || []).filter(id => all.some(b => b.id === id)); if (!on.length) { ui.only = null; on = all.map(b => b.id); } const whole = on.length === all.length;
  const set = act => { const y = scrollY; act(); again(); scrollTo(0, y); }, show = list => set(() => { ui.only = list; });
  // The same way as choosing groups: with every box chosen, a tap starts a new choice with that box alone.
  const tap = id => show(whole ? [id] : on.includes(id) ? on.length > 1 ? on.filter(x => x !== id) : on : [...on, id]);
  const picked = all.filter(b => on.includes(b.id)), list = labelList(picked, order, copies), pages = labelPages(size, list), name = labelName(size, order, copies, picked);
  // One picture for each box, however many copies it has.
  const pictures = async () => { const made = new Map(); for (const b of picked) made.set(b, await labelPicture(size, b)); return made; };
  // Renames a box, gives it another number, deletes it, or adds a new one.
  const edit = box => {
    const next = Math.max(0, ...every.map(b => b.n)) + 1, name = h('input', { value: box?.name || '', maxLength: 24, required: true, autocomplete: 'off', oninput: () => look() }), n = h('input', { type: 'number', inputMode: 'numeric', min: 1, max: 999, step: 1, required: true, value: box?.n || next, oninput: () => look() }), say = h('p', { class: 'found', role: 'alert' }), ok = h('button', { class: 'btn' }, box ? 'حفظ' : 'إضافة');
    const others = all.filter(b => b.id !== box?.id), text = () => name.value.trim().replace(/\s+/g, ' ');
    const look = () => { const twin = others.find(b => b.n === +n.value), same = others.find(b => fold(b.name) === fold(text())); say.textContent = twin ? `الرقم ${twin.n} مأخوذ لصندوق ${twin.name}` : same ? `الاسم موجود في الصندوق ${same.n}` : ''; ok.disabled = !!(twin || same); return !twin && !same && !!text() && Number.isInteger(+n.value) && +n.value > 0 && +n.value < 1000; };
    const d = h('dialog', { class: 'ask' }, h('form', { method: 'dialog', onsubmit: async e => {
      e.preventDefault(); if (!look()) return; d.close();
      await store.keep(box?.id || `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, { n: +n.value, name: text() }); toast(box?.back ? 'رجع الصندوق' : box ? 'انحفظ التعديل' : 'انضاف الصندوق');
    } }, h('h2', {}, box?.back ? 'إرجاع صندوق' : box ? 'تعديل الصندوق' : 'إضافة صندوق'), h('label', {}, 'اسم الصندوق', name), h('label', {}, 'رقم الصندوق', n), say,
      h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'), box && !box.back && all.length > 1 && h('button', { type: 'button', class: 'btn ghost remove', onclick: async () => {
        d.close(); if (!await ask({ title: `حذف الصندوق ${box.n} ${box.name}`, body: 'ينشال من كل المقاسات والملفات، وباقي الصناديق تبقى بأرقامها. تقدر ترجعه من «تعديل الصناديق».', yes: 'حذف', danger: true })) return;
        await store.keep(box.id, { n: box.n, name: box.name, gone: true }); toast('انحذف الصندوق');
      } }, 'حذف'))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); look(); name.focus();
  };
  const field = (title, ...x) => h('div', { class: 'opt' }, h('b', {}, title), ...x);
  return [head,
    h('section', { class: 'card' },
      h('div', { class: 'opts' }, field('المقاس', pick('المقاس', SIZES, size, v => set(() => { ui.size = v; }))), field('الترتيب', pick('الترتيب', ORDERS, order, v => set(() => { ui.order = v; }))),
        h('label', { class: 'opt' }, h('b', {}, 'عدد النسخ لكل صندوق'), h('input', { type: 'number', inputMode: 'numeric', min: 1, max: MOST, value: copies, onchange: e => set(() => { ui.copies[kind] = Math.max(1, Math.min(MOST, Math.round(+e.target.value) || 1)); }) }))),
      h('fieldset', { class: 'choose' }, h('legend', {}, fix ? 'اضغط على الصندوق لتعديله أو حذفه' : 'اختر صندوق أو أكثر'),
        h('div', { class: 'chips boxes' + (fix ? ' fix' : '') }, !fix && h('button', { type: 'button', 'aria-pressed': String(whole), onclick: () => show(whole ? [all[0].id] : null) }, 'الكل'),
          all.map(b => h('button', { type: 'button', ...(fix ? {} : { 'aria-pressed': String(!whole && on.includes(b.id)) }), onclick: () => fix ? edit(b) : tap(b.id) }, h('b', {}, b.n), ' ', b.name))),
        h('div', { class: 'row' }, button(fix ? 'تم' : 'تعديل الصناديق', () => set(() => { ui.fix = !fix; }), fix ? 'btn' : 'btn ghost'), button('إضافة صندوق', () => edit(), 'btn ghost')),
        fix && gone.length > 0 && h('div', { class: 'gone' }, h('b', {}, 'صناديق محذوفة'), gone.map(b => h('span', {}, `${b.n} ${b.name}`, button('إرجاع', async () => { if (all.some(x => x.n === b.n)) return edit({ ...b, back: true }); await store.keep(b.id, { n: b.n, name: b.name }); toast('رجع الصندوق'); }, 'btn ghost small')))),
        store.linked ? fix && h('p', { class: 'muted' }, 'التعديل ينحفظ لوحده ويوصل لباقي الأجهزة المربوطة خلال ثواني.')
          : (fix || Object.keys(store.edits).length > 0) && h('div', { class: 'note bad row between' }, h('span', {}, 'هذا الجهاز غير مربوط بالمزامنة. تعديل الصناديق يبقى على هذا المتصفح فقط وما يظهر عند باقي الحسابات.'), button('فتح المزامنة', store.link, 'btn ghost small'))),
      h('p', { class: 'note', role: 'status' }, `${whole ? `كل الصناديق (${all.length})` : picked.length === 1 ? `صندوق ${picked[0].n} ${picked[0].name}` : plural(picked.length, '', 'صندوقين', 'صناديق', 'صندوق')}، ${copies > 1 ? order === 'same' ? 'نسخ كل صندوق ورا بعض، ' : 'الصناديق بالتسلسل وتتكرر، ' : ''}المجموع ${small ? `${list.length} ليبل في ` : ''}${plural(pages.length, 'ورقة واحدة', 'ورقتين', 'ورقات', 'ورقة')} ${small ? 'A4' : size.toUpperCase()}`),
      h('div', { class: 'row exports' }, button('طباعة', () => print(pages, name), 'btn big'), button('PDF', () => pdf(pages, name)),
        button('Word', async () => download(`${name}.docx`, await (await office()).labelsDocx(await lib('docx.min.js', 'docx'), size, list, await pictures()))),
        button('إكسل', async () => download(`${name}.xlsx`, await (await office()).labelsXlsx(await lib('exceljs.min.js', 'ExcelJS'), size, list, await pictures()), XLSX)),
        waButton(() => [pages, name])),
      h('p', { class: 'muted' }, 'اطبع بمقاس 100% (الحجم الفعلي) حتى يطلع القص مضبوط.')),
    ...preview(pages)];
}
