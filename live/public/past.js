// Recording the champions of any year: one competition at a time.
import { h } from './ui.js';
import { UNITS } from './seasons.js';
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'];
export function past(root, call, back) {
  let list = null, year = '', form = null, err = '', said = '', sure = '';
  const known = () => [...new Set(list.flatMap(s => [...s.titles.map(t => t.comp), ...Object.keys(s.reg)]))].filter(c => c !== 'هدد التحدي'), of = () => list.find(s => s.year === year);
  const blank = () => ({ was: '', comp: '', unit: 's', count: '', rows: [1, 2, 3].map(w => ({ w, name: '', v: '', ring: '' })) });
  const edit = t => ({ was: t.comp, comp: t.comp, unit: t.unit, count: of()?.reg[t.comp] || '', rows: [1, 2, 3].map(w => ({ w, name: '', v: '', ring: '', ...t.rows.find(r => r.w === w) })) });
  async function send(body, done) { err = said = ''; try { list = (await call('/api/title', { year, ...body })).seasons; form = null; said = done; scrollTo(0, 0); } catch (e) { err = e.message; } draw(); }
  const box = (id, label, o, key, more = {}) => h('label', { htmlFor: id }, label, h('input', { id, value: o[key], autocomplete: 'off', oninput: e => { o[key] = e.target.value; }, ...more }));
  function page() {
    const years = [...new Set([...list.map(s => s.year), ...Array.from({ length: 18 }, (_, i) => String(2027 - i))])].sort().reverse(), titles = of()?.titles || [];
    return [h('div', { class: 'bar' }, h('div', { class: 'wrap' }, h('h1', {}, form ? form.was ? 'تعديل نتيجة' : 'نتيجة جديدة' : 'نتائج السنوات'), h('button', { class: 'btn', onclick: () => { if (form) { form = null; err = ''; draw(); } else back(); } }, 'رجوع'))),
      h('div', { class: 'wrap past' }, form ? h('form', { onsubmit: e => { e.preventDefault(); send({ title: form, was: form.was }, `حُفظت نتيجة ${form.comp} ${year}`); } },
        h('p', { class: 'yr' }, `مرمي ${year}`), box('p-comp', 'المسابقة', form, 'comp', { list: 'p-known', required: true }), h('datalist', { id: 'p-known' }, known().map(c => h('option', { value: c }))),
        h('div', { class: 'units' }, [['s', 'بالتوقيت'], ['p', 'بالدرجات'], ['', 'المراكز فقط']].map(([u, t]) => h('button', { type: 'button', class: 'btn' + (form.unit === u ? ' on' : ''), 'aria-pressed': String(form.unit === u), onclick: () => { form.unit = u; draw(); } }, t))),
        form.rows.map(r => h('fieldset', {}, h('legend', {}, `المركز ${PLACE[r.w]}`), box(`p-n${r.w}`, 'الاسم أو الفريق', r, 'name', { required: r.w === 1 }), h('div', { class: 'pair' }, form.unit && box(`p-v${r.w}`, form.unit === 'p' ? 'الدرجة' : `التوقيت (${UNITS.s})`, r, 'v', { inputMode: 'decimal', dir: 'ltr' }), box(`p-r${r.w}`, 'الحجل (اختياري)', r, 'ring', { dir: 'ltr' })))),
        box('p-count', 'عدد المشاركين (اختياري)', form, 'count', { inputMode: 'numeric', dir: 'ltr' }), h('p', { class: 'err', role: 'alert' }, err), h('div', { class: 'units' }, h('button', { class: 'btn main wide' }, 'حفظ ونشر'),
          form.was && h('button', { type: 'button', class: 'btn', onclick: () => { if (sure === form.was) { sure = ''; send({ drop: form.was }, `حُذفت نتيجة ${form.was} ${year}`); } else { sure = form.was; draw(); } } }, sure === form.was ? 'تأكيد الحذف' : 'حذف')))
        : [h('label', { htmlFor: 'p-year' }, 'السنة', h('select', { id: 'p-year', onchange: e => { year = e.target.value; said = ''; draw(); } }, years.map(y => h('option', { value: y, selected: y === year }, `مرمي ${y}`)))), said && h('p', { class: 'note pub', role: 'status' }, said),
          h('button', { class: 'btn main add', onclick: () => { form = blank(); err = said = sure = ''; draw(); scrollTo(0, 0); } }, `إضافة نتيجة في ${year}`),
          h('div', { class: 'list' }, titles.map(t => h('button', { onclick: () => { form = edit(t); err = said = sure = ''; draw(); scrollTo(0, 0); } }, h('span', {}, t.comp, h('small', { style: 'display:block;white-space:normal' }, t.rows[0]?.name)), h('small', {}, 'تعديل')))), !titles.length && h('p', { style: 'margin-top:14px' }, 'لم تُسجَّل نتائج هذه السنة بعد.')])];
  }
  function draw() { root.replaceChildren(h('div', { class: 'desk' }, list ? page() : h('p', { class: 'wrap' }, err || 'جارٍ التحميل'))); }
  call('/api/archive').then(x => { list = x.seasons; year = String(Math.max(...list.map(s => +s.year), 2026) - (list.length ? 1 : 0)); draw(); }).catch(e => { err = e.message; draw(); }); draw();
}
