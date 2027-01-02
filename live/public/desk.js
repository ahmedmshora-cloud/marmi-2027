// The entry screen, made for a phone: pick the day, pick the group, type the result.
import { h, dayName, dayText, PERIOD, raceTitle } from './ui.js';
import { past } from './past.js';
import { again, KINDS, isFinal, pending, waiting } from './core.js';
const PLACE = ['', 'الأول', 'الثاني', 'الثالث'];

export function desk(root, call) {
  let d = null, at = null, err = '', login = false, said = '', sure = '', cast = null;
  const race = () => d.races.find(r => r.id === at);
  // Every change goes through here: the server answers with the race as it now stands.
  async function send(path, body, field) {
    err = '';
    try { const x = await call(path, body); if (x.race) d.races = d.races.map(r => r.id === x.race.id ? x.race : r); d.direct = x.direct; typed.delete(field); } catch (e) { if (e.status === 401) login = true; err = e.message || 'لم تُحفظ النتيجة. تأكد من الاتصال وأعد المحاولة'; }
    draw();
  }
  // Steps that everybody would notice need a second press.
  async function twice(what, path, body) {
    if (sure !== what) { sure = what; return draw(); } sure = ''; err = said = '';
    try { said = (await call(path, body)).said || ''; await load(d.date); } catch (e) { err = e.message; draw(); }
  }
  async function air(on) { err = ''; try { d.cast = (await call('/api/cast', { on, link: cast ?? d.cast.link })).cast; cast = null; } catch (e) { err = e.message; } draw(); }
  async function upload(file) {
    if (!file) return; said = ''; err = '';
    try { const x = await call('/api/file', JSON.parse(await file.text())); said = x.said + (x.kept.length ? `. بقيت لوجود نتائج عليها: ${x.kept.join('، ')}` : ''); await load(); } catch (e) { err = e instanceof SyntaxError ? 'الملف غير صالح' : e.message; draw(); scrollTo(0, 0); }
  }
  async function load(date) { try { d = await call('/api/desk' + (date ? `?d=${date}` : '')); login = false; err = ''; } catch (e) { if (e.status === 401) login = true; else err = e.message; } draw(); }
  function person(r, e) {
    const m = r.marks[e.k] || {}, kind = KINDS[r.kind], final = isFinal(r), wait = pending(r).includes(e.k), id = 't' + e.k;
    const field = kind.clock && h('input', { id, inputMode: 'decimal', autocomplete: 'off', value: m.t || '', placeholder: kind.clock === 's' ? '00.000' : '00:00:00', 'aria-label': `توقيت ${e.name}` });
    const save = () => { const t = field.value; if (t !== (m.t || '')) send('/api/enter', { id: r.id, k: e.k, t }, id); };
    if (field) { if (typed.has(id)) field.value = typed.get(id); field.addEventListener('input', () => typed.set(id, field.value)); field.addEventListener('keydown', x => { if (x.key === 'Enter') { x.preventDefault(); save(); } }); }
    return h('li', { class: 'person' }, h('b', {}, parseInt(e.n) || e.n, again(e.n) && h('small', { class: 'twice' }, 'مكرر')), h('p', {}, e.name, e.ring && h('small', {}, 'الحجل: ', h('span', { class: 'num' }, e.ring))),
      h('div', { class: 'acts' }, field, field && h('button', { class: 'btn', onclick: save }, 'حفظ'),
        !kind.timed && !final && h('button', { class: 'btn' + (m.q ? ' on' : '') + (field ? '' : ' wide'), 'aria-pressed': String(!!m.q), onclick: () => send('/api/enter', { id: r.id, k: e.k, q: !m.q }) }, 'متأهل'),
        !kind.timed && final && [1, 2, 3].map(w => h('button', { class: 'btn wide' + (m.w === w ? ' on' : ''), onclick: () => send('/api/enter', { id: r.id, k: e.k, w: m.w === w ? 0 : w }) }, PLACE[w]))),
      wait ? h('span', { class: 'note wait' }, 'بانتظار الاعتماد، لم تظهر للجمهور') : r.pub[e.k] && h('span', { class: 'note pub' }, 'ظاهرة للجمهور'));
  }
  const typed = new Map();
  function one(r) {
    const n = waiting(r);
    return [h('div', { class: 'bar' }, h('div', { class: 'wrap' }, h('h1', {}, raceTitle(r)), h('button', { class: 'btn', onclick: () => { at = null; err = ''; draw(); } }, 'رجوع'))),
      h('div', { class: 'wrap' }, h('p', {}, KINDS[r.kind].clock === 's' ? 'اكتب التوقيت أرقامًا فقط: 19525 تصير 19.525' : KINDS[r.kind].clock ? 'اكتب التوقيت أرقامًا فقط: 3410 تصير 00:34:10' : 'اضغط متأهل أمام الاسم لحظة إعلانه.'), h('p', { class: 'err', role: 'alert' }, err), h('ol', {}, r.entries.map(e => person(r, e)))),
      h('div', { class: 'foot' }, h('div', { class: 'wrap' }, h('button', { class: 'btn' + (r.done ? ' on' : '') + (n && d.role === 'head' ? '' : ' wide'), onclick: () => send('/api/close', { id: r.id, done: !r.done }) }, r.done ? 'المجموعة منتهية (إعادة فتح)' : 'إنهاء المجموعة'),
        n > 0 && (d.role === 'head' ? h('button', { class: 'btn main wide', onclick: () => send('/api/approve', { id: r.id }) }, `اعتماد ونشر (${n})`) : h('span', { class: 'note wait' }, `${n} بانتظار اعتماد رئيس اللجنة`))))];
  }
  function home() {
    return [h('div', { class: 'bar' }, h('div', { class: 'wrap' }, h('h1', {}, 'إدخال النتائج'), h('span', {}, d.role === 'head' ? 'رئيس اللجنة' : 'مُدخل النتائج'))),
      h('div', { class: 'wrap' }, h('select', { id: 'desk-day', 'aria-label': 'اليوم', onchange: e => load(e.target.value) }, d.days.map(x => h('option', { value: x.date, selected: x.date === d.date }, `${dayName(x.date)} ${dayText(x.date)}: ${x.comps.join('، ')}`))),
        h('p', { class: 'err', role: 'alert' }, err),
        ['am', 'pm'].map(p => [p, d.races.filter(r => r.period === p)]).filter(x => x[1].length).map(([p, l]) => [h('h2', { style: 'margin-top:14px' }, PERIOD[p]), h('div', { class: 'list' }, l.map(r => { const n = waiting(r), m = Object.keys(r.marks).length; return h('button', { onclick: () => { at = r.id; err = ''; draw(); scrollTo(0, 0); } }, raceTitle(r), h('small', { class: n ? 'wait' : '' }, n ? `${n} بانتظار الاعتماد` : r.done ? 'انتهت' : m ? `${m} نتيجة` : `${r.entries.length} مشاركًا`)); }))]),
        !d.races.length && h('p', {}, 'لا توجد مجموعات مسجلة في هذا اليوم.'),
        d.role === 'head' && h('div', { class: 'list' }, h('button', { onclick: () => { past(root, call, () => { draw(); load(d.date); }); scrollTo(0, 0); } }, 'نتائج السنوات والأبطال', h('small', {}, 'تسجيل وتعديل'))),
        h('div', { class: 'list' }, h('a', { class: 'btn seen', href: '/results', target: '_blank' }, 'فتح صفحة الجمهور')),
        d.role === 'head' && h('div', { class: 'mode' }, h('h2', {}, d.open ? 'الموقع مفتوح للجمهور' : 'الموقع مغلق عن الجمهور'), h('p', {}, d.open ? 'أي شخص يرى الأسماء والنتائج المنشورة.' : 'لا يرى الأسماء والنتائج إلا من يملك رمزًا.'),
          h('div', {}, h('button', { class: 'btn wide' + (sure === 'open' ? ' on' : ''), onclick: () => twice('open', '/api/open', { open: !d.open }) }, sure === 'open' ? d.open ? 'تأكيد الإغلاق' : 'تأكيد الفتح للجميع' : d.open ? 'إغلاق الموقع' : 'فتح الموقع للجمهور'),
            !d.open && h('button', { class: 'btn wide' + (sure === 'reset' ? ' on' : ''), onclick: () => twice('reset', '/api/reset', { year: d.date.slice(0, 4) }) }, sure === 'reset' ? `تأكيد مسح كل نتائج ${d.date.slice(0, 4)}` : 'مسح نتائج التجربة'))),
        d.role === 'head' && h('div', { class: 'mode' }, h('h2', {}, d.cast.on ? 'البث المباشر شغال' : 'البث المباشر متوقف'), h('p', {}, 'الصق رابط البث ثم شغّله. رابط يوتيوب يعمل داخل الموقع، ورابط إنستجرام يظهر زرًا يفتح البث.'),
          h('input', { type: 'url', id: 'desk-cast', dir: 'ltr', placeholder: 'https://', 'aria-label': 'رابط البث', value: cast ?? d.cast.link, oninput: e => { cast = e.target.value; } }),
          h('div', {}, h('button', { class: 'btn wide' + (d.cast.on ? '' : ' main'), onclick: () => air(!d.cast.on) }, d.cast.on ? 'إيقاف البث' : 'تشغيل البث'), d.cast.on && h('button', { class: 'btn wide', onclick: () => air(true) }, 'حفظ الرابط'))),
        d.role === 'head' && h('div', { class: 'mode' }, h('h2', {}, 'رفع ملف البيانات'), h('p', {}, 'ملف القرعة أو ملف نتائج السنوات. النتائج المسجلة لا تُحذف عند رفع قرعة جديدة.'), h('input', { type: 'file', id: 'desk-file', accept: '.json,application/json', 'aria-label': 'ملف البيانات', onchange: e => upload(e.target.files[0]) }), said && h('p', { class: 'note pub', role: 'status' }, said)),
        d.role === 'head' && h('div', { class: 'mode' }, h('h2', {}, 'ظهور النتيجة للجمهور'), h('div', {}, [[true, 'فور كتابتها'], [false, 'بعد اعتماد رئيس اللجنة']].map(([x, t]) => h('button', { class: 'btn wide' + (d.direct === x ? ' on' : ''), 'aria-pressed': String(d.direct === x), onclick: () => send('/api/mode', { direct: x }) }, t)))))];
  }
  function door() {
    const code = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'رمز الدخول' });
    return h('form', { class: 'login', onsubmit: async e => { e.preventDefault(); try { await call('/api/login', { code: code.value }); await load(); } catch (x) { err = x.message; draw(); } } }, h('img', { src: '/marmi.png', alt: 'مرمي' }), h('h1', { style: 'text-align:center' }, 'إدخال النتائج'), code, h('button', { class: 'btn main' }, 'دخول'), h('p', { class: 'err', role: 'alert' }, err));
  }
  function draw() {
    // What is half typed in the other rows survives a redraw, and so does the place being typed in.
    const now = root.contains(document.activeElement) ? document.activeElement.id : '', r = d && at && race();
    root.replaceChildren(h('div', { class: 'desk' }, login ? door() : !d ? h('p', { class: 'wrap', style: 'padding-top:30px' }, err || 'جارٍ التحميل') : r ? one(r) : home()));
    if (now) document.getElementById(now)?.focus({ preventScroll: true });
  }
  draw(); load(); return { load };
}
