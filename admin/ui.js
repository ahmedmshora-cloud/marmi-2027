// Small building blocks shared by the admin screens.
export const h = (tag, props = {}, ...kids) => {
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
export const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n % 100 > 2 && n % 100 < 11 ? few : many}`;
export const groupsText = n => plural(n, 'مجموعة واحدة', 'مجموعتين', 'مجموعات', 'مجموعة');
export const birdsText = n => plural(n, 'طير واحد', 'طيرين', 'طيور', 'طير');
export const latin = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
export const fold = s => latin(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
export const when = s => new Date(s).toLocaleString('ar-QA-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
export function toast(text, bad) { const t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, text); document.querySelector('.toast')?.remove(); (document.querySelector('dialog[open]') || document.body).append(t); setTimeout(() => t.remove(), bad ? 7000 : 3200); }
export function ask({ title, body, yes, no, danger, check }) {
  return new Promise(done => {
    const ok = h('button', { class: danger ? 'btn danger' : 'btn', value: 'yes', disabled: !!check }, yes);
    const d = h('dialog', { class: 'ask' }, h('form', { method: 'dialog' }, h('h2', {}, title), ...[body].flat().map(b => typeof b === 'string' ? h('p', {}, b) : b),
      check && h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { ok.disabled = !e.target.checked; } }), check),
      h('div', { class: 'row end' }, yes && ok, h('button', { class: 'btn ghost', value: 'no', autofocus: true }, no || (yes ? 'إلغاء' : 'إغلاق')))));
    d.addEventListener('close', () => { done(d.returnValue === 'yes'); d.remove(); });
    document.body.append(d); d.showModal();
  });
}
export const button = (text, act, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: async e => {
  const b = e.currentTarget, old = b.textContent; b.disabled = true; b.setAttribute('aria-busy', 'true');
  try { await act(); } catch (x) { console.error(x); toast(x.message?.match(/[\u0600-\u06ff]/) ? x.message : 'تعذر تنفيذ الطلب، جرب مرة ثانية', true); }
  b.disabled = false; b.removeAttribute('aria-busy'); b.textContent = old;
} }, text);
export const pick = (name, items, value, change) => h('div', { class: 'seg', role: 'group', 'aria-label': name }, items.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => change(v) }, t)));
export const step = (n, title, done, ...kids) => h('section', { class: 'card step' + (done ? ' done' : '') }, h('h2', {}, h('i', { 'aria-hidden': 'true' }, done ? '✓' : n), title), ...kids);
