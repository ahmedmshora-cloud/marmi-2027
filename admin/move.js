// Moving a bird of هدد التحدي to another group, for admin and staff: the bird, its new place, what to look out for, and the reason, in one window.
import { h, fold, toast, button } from './ui.js?v=20261229l';

// `birds` are { k, name, chip, no, group, n, lock }, `groups` { n, title, when, birds: [{ k, n, name, chip }] }, and `check` tells what to look out for in a new place.
export function moveBird({ birds, groups, first, reasons, linked, link, check, done }) {
  let bird = birds.find(b => b.k === first) || null, to = 0, num = 0;
  const chosen = h('div', { class: 'move-bird' }), next = h('div', { class: 'move-next' }), result = h('div', { class: 'move-result', role: 'status' }), cards = h('div', { class: 'cards' });
  const why = h('input', { maxLength: 60, autocomplete: 'off', placeholder: 'مثال: عن طريق اللجنة', list: 'move-whys' }), ok = h('button', { type: 'submit', class: 'btn big' }, 'نقل الطير');
  const input = h('input', { type: 'search', placeholder: 'اسم المشارك أو الشريحة أو رقم الطلب', 'aria-label': 'بحث عن الطير', oninput: e => look(e.target.value) });
  const groupOf = n => groups.find(g => g.n === n), spot = (title, cls, g, n) => h('div', { class: 'spot ' + cls }, h('small', {}, title), h('i', {}, n), h('div', {}, h('b', {}, g.title), h('span', {}, g.when)));
  const look = q => {
    const w = fold(q).trim(), hits = w ? birds.filter(b => fold(`${b.name} ${b.chip} ${b.no}`).includes(w)) : [];
    cards.replaceChildren(...hits.slice(0, 40).map(b => h('button', { type: 'button', class: 'record bird-pick', disabled: !!b.lock, onclick: () => { bird = b; to = 0; paint(); } }, h('b', {}, b.name), h('span', {}, h('bdi', { dir: 'ltr' }, b.chip)), h('small', {}, `${groupOf(b.group).title}، الترتيب ${b.n} · طلب ${b.no}${b.lock ? ` · ${b.lock}` : ''}`))),
      ...w && !hits.length ? [h('p', { class: 'muted center' }, 'لا توجد نتائج')] : hits.length > 40 ? [h('p', { class: 'muted center' }, `أول 40 من ${hits.length}، اكتب أكثر لتضييق البحث`)] : []);
  };
  const paint = () => {
    chosen.replaceChildren(...bird ? [h('div', { class: 'move-who' }, h('div', {}, h('b', {}, bird.name), h('bdi', { dir: 'ltr' }, bird.chip)), button('تغيير الطير', () => { bird = null; to = 0; paint(); input.focus(); }, 'btn ghost small'))] : [h('p', { class: 'muted' }, 'ابحث عن الطير اللي تبي تنقله.'), input, cards]);
    next.hidden = !bird; if (!bird) return; const last = () => Math.max(1, ...groupOf(to).birds.map(b => b.n)) + 1;
    const number = h('input', { type: 'number', inputMode: 'numeric', min: 1, value: num || '', disabled: !to, oninput: e => { num = Math.round(+e.target.value) || 0; show(last()); } });
    next.replaceChildren(h('div', { class: 'fields' }, h('label', {}, 'المجموعة الجديدة', h('select', { onchange: e => { to = +e.target.value; num = bird.n; number.disabled = false; number.max = last(); number.value = num; show(last()); } }, h('option', { value: '', disabled: true, selected: !to }, 'اختر المجموعة'), groups.filter(g => g.n !== bird.group).map(g => h('option', { value: g.n, selected: g.n === to }, `${g.title}، ${g.when.replace('الفترة ', '')}`)))),
      h('label', {}, 'الترتيب الجديد', number, h('small', {}, `المقترح نفس رقمه ${bird.n}، ويجي مباشرة بعد صاحب الرقم`))), result, h('label', {}, 'سبب النقل', why), h('datalist', { id: 'move-whys' }, reasons.map(t => h('option', { value: t }))));
    show(to ? last() : 0);
  };
  const show = most => {
    ok.disabled = !bird || !to || !(num >= 1 && num <= most); if (!to) return result.replaceChildren();
    if (ok.disabled) return result.replaceChildren(h('p', { class: 'note bad' }, `الترتيب من 1 إلى ${most}.`));
    const g = groupOf(to), before = g.birds.findLast(b => b.n <= num), after = g.birds.find(b => b.n > num), warn = check(bird, to, num);
    result.replaceChildren(h('div', { class: 'path' }, spot('الترتيب الحالي', 'was', groupOf(bird.group), bird.n), h('span', { class: 'to', 'aria-hidden': 'true' }, '←'), spot('الترتيب الجديد', 'now', g, num)),
      h('p', { class: 'muted' }, [before && `يجي بعد ${before.n} ${before.name}`, after && `وقبل ${after.n} ${after.name}`].filter(Boolean).join('، ').replace(/^و/, 'يجي ')), warn.length ? h('ul', { class: 'note bad' }, warn.map(t => h('li', {}, t))) : '');
  };
  const d = h('dialog', { class: 'ask move-box' }, h('form', { method: 'dialog', onsubmit: async e => {
    e.preventDefault(); if (ok.disabled) return; const text = why.value.trim().replace(/\s+/g, ' '); if (!text) { toast('اكتب سبب النقل', true); return why.focus(); }
    ok.disabled = true; d.close(); await done(bird, to, num, text);
  } }, h('h2', {}, 'نقل طير لمجموعة ثانية'), chosen, next, !linked && h('p', { class: 'note' }, 'هذا الجهاز غير مربوط بالمزامنة. النقل يبقى على هذا المتصفح فقط، وما يظهر عند باقي الحسابات حتى تربط الأجهزة. ', h('button', { type: 'button', class: 'link', onclick: () => { d.close(); link(); } }, 'ربط الأجهزة')),
    h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'))));
  d.addEventListener('close', () => d.remove()); d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === input) e.preventDefault(); });
  document.body.append(d); paint(); d.showModal(); if (!bird) input.focus();
}
