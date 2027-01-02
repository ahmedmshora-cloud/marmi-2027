// «المستخدمون»: admin adds the people of the team, gives each his work, and resets or stops an account. Every password is made here, shown once, and kept nowhere.
import { h, toast, ask, button, when, plural } from './ui.js?v=20270102j';
import { MENUS, ONLY, KINDS, FIRST, writes, deep, narrow, sees, call, newPassword, keysOf, shut, unshut } from './crew.js?v=20270102j';

let users = null, door = null, bad = '', fresh = [], asking = false;
const people = n => plural(n, 'مستخدم واحد', 'مستخدمين', 'مستخدمين', 'مستخدم');
export const teamTitles = () => (users || []).map(u => u.title);
const workText = may => { const edits = MENUS.filter(x => x[2] && may.includes(x[2])).map(x => x[1]), n = MENUS.filter(x => may.includes(`p:${x[0]}`)).length, only = ONLY.filter(([k]) => may.includes(k)).map(x => x[1]); return [edits.length ? `يعدل: ${edits.join('، ')}` : 'عرض فقط', `${plural(n, 'قائمة واحدة', 'قائمتين', 'قوائم', 'قائمة')} مفتوحة`, may.includes('print') ? '' : 'بدون طباعة', sees(may) ? 'يشوف أرقام الجوالات' : '', may.includes('wait') ? 'نتائجه يعتمدها admin' : '', may.includes('swap') ? 'يبدل بين الطيور المسجلة' : '', only.length ? `${only.join(' و')} فقط` : ''].filter(Boolean).join(' · '); };
// A day's silence is not news: what matters is who is at work now.
const seenText = u => u.off ? 'موقوف' : !u.seen ? 'ما دخل بعد' : Date.now() - Date.parse(u.seen) < 3 * 60e3 ? 'متصل الآن' : `آخر ظهور ${when(u.seen)}`;
const SITE = 'https://marmi.live/admin';
const message = x => `حسابك في موقع إدارة مرمي 2027\nالاسم: ${x.title}\nالعمل: ${workText(x.may)}\n\nالموقع: ${SITE}\nاسم المستخدم: ${x.user}\nكلمة المرور: ${x.password}\n\nالحساب لك وحدك، لا ترسله لأحد.`;

// `o`: key and safe of admin, envelope(may, user) → what an account of that work receives, again() draws the page, share(text), sheet(list).
export function usersView(o) {
  const load = async () => { if (asking) return; asking = true; try { ({ users, door } = await call('/api/team/list', { key: o.key })); bad = ''; o.ready(); } catch (e) { bad = e.status === 403 ? 'حسابات الفريق غير مفعلة على السيرفر بعد.' : e.message; } asking = false; o.again(); };
  const put = async list => { users = (await call('/api/team/put', { key: o.key, body: { users: list } })).users; };
  const made = async (user, title, may, isNew) => { const password = newPassword(), k = await keysOf(user, password); return { show: { user, title, may, password }, send: { user, title, may, ...(isNew ? { fresh: true } : {}), proof: k.proof, box: await shut(k.wrap, await o.envelope(may, user)), wrap: await shut(o.safe, k.wrap) } }; };
  const picks = may => {
    const menus = MENUS.map(([k, t, edit]) => { const pick = h('select', { 'aria-label': t, 'data-menu': k }, [['', 'مخفية'], ['see', 'عرض'], ...(edit ? [['edit', 'تعديل']] : [])].map(([v, x]) => h('option', { value: v }, x))); return { k, edit, pick, row: h('label', {}, h('span', {}, t), pick) }; });
    const tick = (k, t) => h('label', { class: 'check' }, h('input', { type: 'checkbox', value: k }), t), print = tick('print', 'يطبع وينزل الكشوف'), wait = tick('wait', 'نتائجه تنتظر مراجعة admin واعتماده'), swap = tick('swap', 'يبدل بين طيور المشارك المسجلة في هدد التحدي'), phones = tick('phones', 'يشوف أرقام جوالات المشاركين'), only = ONLY.map(x => tick(...x)), ticks = [print, phones, wait, swap, ...only].map(l => l.querySelector('input'));
    const get = () => [...menus.flatMap(m => m.pick.value ? [`p:${m.k}`, ...(m.pick.value === 'edit' ? [m.edit] : [])] : []), ...ticks.filter(i => i.checked).map(i => i.value)], key = l => [...l].sort().join();
    const note = h('p', { class: 'note' }), kind = h('select', { 'data-kind': '', onchange: () => { const x = KINDS[+kind.value]; if (kind.value !== '' && x) { set(x[1]); sync(); } } }, h('option', { value: '' }, 'تخصيص يدوي'), KINDS.map(([t], i) => h('option', { value: i }, t)));
    const set = l => { for (const m of menus) m.pick.value = m.edit && l.includes(m.edit) ? 'edit' : l.includes(`p:${m.k}`) ? 'see' : ''; for (const i of ticks) i.checked = l.includes(i.value); };
    const cash = menus.find(m => m.k === 'money').pick, sync = () => { cash.disabled = writes(get()); if (cash.disabled) cash.value = ''; cash.title = cash.disabled ? 'المالية لحسابات العرض فقط' : ''; const i = KINDS.findIndex(x => key(x[1]) === key(get())); kind.value = i < 0 ? '' : i; for (const m of menus) m.row.dataset.on = m.pick.value; { const i = phones.querySelector('input'), l = get().filter(x => x !== 'phones'); i.disabled = deep(l) || narrow(l); if (i.disabled) i.checked = false; } for (const l of [wait, swap]) { const i = l.querySelector('input'); i.disabled = !get().includes('results'); if (i.disabled) i.checked = false; } note.textContent = deep(get()) ? 'انتبه: هذا الحساب يعدل بيانات المشاركين أو الفرق، فتوصل لجهازه بيانات كل المسابقات ومعها الجوالات والأرقام الشخصية.' : `${narrow(get()) ? 'توصل لجهازه المسابقات المفتوحة له فقط، بدون جوالات ولا أرقام شخصية.' : 'هذا الحساب للعرض فقط. الجوالات والأرقام الشخصية ما توصل لجهازه.'}${get().includes('p:money') ? ' ومبالغ الجوائز توصل له.' : ' ومبالغ الجوائز ما توصل له.'}`; };
    const every = v => button(v ? 'إظهار كل القوائم' : 'إخفاء الكل', () => { for (const m of menus) m.pick.value = v; sync(); }, 'btn ghost small');
    set(may); sync(); for (const e of [...menus.map(m => m.pick), ...ticks]) e.addEventListener('change', sync);
    return { get, box: [h('label', { class: 'field' }, 'ابدأ من إعداد جاهز', kind), h('fieldset', { class: 'jobs menus' }, h('legend', {}, 'القوائم'), menus.map(m => m.row), h('div', { class: 'row' }, every('see'), every('')), h('small', {}, 'اللوحة الرئيسية والحفظ والمزامنة ظاهرة للكل.')), h('fieldset', { class: 'jobs' }, h('legend', {}, 'المسابقات'), only, h('small', {}, 'بدون أي اختيار: كل المسابقات.')), h('fieldset', { class: 'jobs' }, h('legend', {}, 'رصد النتائج'), wait, swap), print, phones, note] };
  };
  const nextUser = taken => { for (let n = 1; ; n++) { const u = `marmi${String(n).padStart(2, '0')}`; if (!taken.has(u)) { taken.add(u); return u; } } };

  function add() {
    const names = h('textarea', { rows: 6, required: true, placeholder: 'اسم في كل سطر', 'aria-label': 'أسماء المستخدمين' }), jobs = picks(KINDS[4][1]), say = h('p', { class: 'note bad', role: 'alert', hidden: true }), ok = h('button', { type: 'submit', class: 'btn' }, 'إنشاء الحسابات');
    const d = h('dialog', { class: 'ask wide' }, h('form', { onsubmit: async e => {
      e.preventDefault(); say.hidden = true; const list = [...new Set(names.value.split('\n').map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean))], had = new Set(users.map(u => u.title)), twice = list.filter(x => had.has(x)), may = jobs.get();
      const no = t => { say.textContent = t; say.hidden = false; }; if (!list.length) return no('اكتب اسم واحد على الأقل'); if (list.length > 60) return no('60 اسم بحد أقصى في المرة'); if (!may.some(x => x.startsWith('p:'))) return no('افتح له قائمة واحدة على الأقل'); if (twice.length) return no(`موجود من قبل: ${twice.join('، ')}`);
      ok.disabled = true; try { const taken = new Set(users.map(u => u.user)), out = []; for (const [i, t] of list.entries()) { ok.textContent = `جاري الإنشاء ${i + 1} من ${list.length}`; out.push(await made(nextUser(taken), t, may, true)); } await put(out.map(x => x.send)); fresh = [...out.map(x => x.show), ...fresh]; d.close(); toast(`تم إنشاء ${people(out.length)}`); o.again(); scrollTo(0, 0); } catch (x) { no(x.message); } ok.disabled = false; ok.textContent = 'إنشاء الحسابات';
    } }, h('h2', {}, 'إضافة مستخدمين'), h('label', { class: 'field' }, 'الأسماء', names, h('small', {}, 'تقدر تلصق القائمة كاملة. اسم المستخدم وكلمة المرور تنعمل لوحدها.')), jobs.box, say, h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); names.focus();
  }
  function edit(u) {
    const title = h('input', { value: u.title, required: true, maxLength: 60 }), jobs = picks(u.may), say = h('p', { class: 'note bad', role: 'alert', hidden: true }), ok = h('button', { type: 'submit', class: 'btn' }, 'حفظ');
    const d = h('dialog', { class: 'ask wide' }, h('form', { onsubmit: async e => {
      e.preventDefault(); ok.disabled = true; say.hidden = true;
      // The account's own key, kept for admin alone, makes its new envelope without touching its password.
      try { const may = jobs.get(); if (!may.some(x => x.startsWith('p:'))) throw new Error('افتح له قائمة واحدة على الأقل'); const wrap = await unshut(o.safe, u.wrap); if (!wrap) throw new Error('هذا الحساب انعمل بكلمة مرور admin قديمة. اعمل له كلمة مرور جديدة'); await put([{ user: u.user, title: title.value, may, box: await shut(wrap, await o.envelope(may, u.user)) }]); d.close(); toast('انحفظ، ويوصل لجهازه خلال ثواني'); o.again(); } catch (x) { say.textContent = x.message; say.hidden = false; } ok.disabled = false;
    } }, h('h2', {}, 'تعديل ', h('bdi', {}, u.user)), h('label', { class: 'field' }, 'الاسم', title, h('small', {}, 'الاسم اللي يظهر في سجل عمل الموظفين.')), jobs.box, say, h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  }
  // Who already opens with a viewing account of the published file has his own, and is told of instead of being made again.
  const had = o.viewers || [], start = FIRST.filter(([t]) => !had.includes(t) && !(users || []).some(u => u.title === t));
  const first = async () => { const taken = new Set(users.map(u => u.user)), out = []; for (const [t, may] of start) out.push(await made(nextUser(taken), t, may, true)); await put(out.map(x => x.send)); fresh = [...out.map(x => x.show), ...fresh]; toast(`تم إنشاء ${people(out.length)}`); o.again(); };
  async function reset(u) {
    if (!await ask({ title: `كلمة مرور جديدة لحساب ${u.title}`, body: ['كلمة المرور القديمة تتوقف، ويطلع الحساب من كل الأجهزة.', 'النتائج والتعديلات اللي سجلها تبقى مثل ما هي.'], yes: 'إعادة التعيين' })) return;
    const x = await made(u.user, u.title, u.may); await put([x.send]); fresh = [x.show, ...fresh.filter(y => y.user !== u.user)]; o.again(); scrollTo(0, 0);
  }
  async function stop(u) {
    if (!u.off && !await ask({ title: `إيقاف حساب ${u.title}`, body: 'يطلع من كل الأجهزة وما يقدر يدخل لين تشغله. شغله المسجل يبقى.', yes: 'إيقاف', danger: true })) return;
    users = (await call('/api/team/off', { key: o.key, body: { user: u.user, off: !u.off } })).users; fresh = fresh.filter(y => y.user !== u.user); toast(u.off ? 'رجع الحساب يشتغل' : 'توقف الحساب'); o.again();
  }
  const turn = async on => {
    if (!on && !await ask({ title: 'إيقاف دخول admin من أي جهاز', body: ['الأجهزة المفعلة تبقى شغالة مثل ما هي.', 'أي جهاز جديد يحتاج رابط تفعيل لين تشغله من هنا.'], yes: 'إيقاف', danger: true })) return;
    ({ users, door } = await o.door(on)); toast(on ? 'تشغل الدخول من أي جهاز' : 'توقف الدخول من جهاز جديد'); o.again();
  };
  const doorCard = () => door && h('section', { class: 'card door' }, h('div', { class: 'row between' }, h('h2', {}, 'دخول admin من أي جهاز'), button(door.on ? 'إيقاف' : 'تشغيل', () => turn(!door.on), 'btn ghost small')), h('p', {}, door.on ? 'شغال: اسم المستخدم admin وكلمة المرور، بدون رابط تفعيل.' : 'متوقف: الجهاز الجديد يحتاج رابط تفعيل.'),
    door.last.length > 0 && h('p', { class: 'muted' }, `آخر دخول من جهاز جديد: ${door.last.map(x => `${x.device === 'phone' ? 'جوال' : 'كمبيوتر'} ${when(new Date(x.at).toISOString())}`).join('، ')}`), door.wrong > 0 && h('p', { class: 'note' }, `محاولات بكلمة مرور غلط خلال آخر 24 ساعة: ${door.wrong}`));
  if (!users && !bad) load();
  const on = (users || []).filter(u => !u.off), now = on.filter(u => seenText(u) === 'متصل الآن');
  return [h('div', { class: 'head' }, h('h1', {}, 'المستخدمون'), users && h('div', { class: 'row' }, button('إضافة مستخدمين', add, 'btn gold'))),
    bad && h('section', { class: 'card empty' }, h('p', {}, bad), h('div', { class: 'row' }, button('جرب مرة ثانية', load, 'btn ghost'))), !users && !bad && h('section', { class: 'card empty' }, h('p', {}, 'جاري تحميل الحسابات...')), users && doorCard(),
    fresh.length > 0 && h('section', { class: 'card made' }, h('h2', {}, `بيانات الدخول الجديدة (${fresh.length})`), h('p', { class: 'note' }, 'كلمات المرور تظهر الآن فقط. أرسلها أو نزلها قبل ما تقفل الصفحة، ولو ضاعت اعمل كلمة مرور جديدة.'),
      h('div', { class: 'row' }, button('تنزيل إكسل', () => o.sheet(fresh.map(x => [x.title, workText(x.may), x.user, x.password])), 'btn gold'), button('تم، إخفاء كلمات المرور', () => { fresh = []; o.again(); }, 'btn ghost')),
      h('ul', { class: 'log crew' }, fresh.map(x => h('li', {}, h('div', {}, h('b', {}, x.title), h('p', { class: 'pass' }, h('bdi', { dir: 'ltr' }, x.user), h('bdi', { dir: 'ltr' }, x.password))), button('إرسال', () => o.share(message(x)), 'btn small'))))),
    users && !users.length && h('section', { class: 'card empty' }, h('p', {}, 'ما في مستخدمين بعد. اضغط «إضافة مستخدمين» والصق أسماء الفريق، أو ابدأ بالحسابات اللي طلبتها. كل الصلاحيات تتغير بعدين من «تعديل».'), h('ul', { class: 'log crew' }, start.map(([t, may]) => h('li', {}, h('b', {}, t), h('small', {}, workText(may))))), h('div', { class: 'row' }, button(`إنشاء هذه الحسابات (${start.length})`, first, 'btn gold big'))),
    users?.length > 0 && start.length > 0 && h('details', { class: 'card' }, h('summary', {}, `حسابات جاهزة ما انعملت بعد (${start.length})`), h('ul', { class: 'log crew' }, start.map(([t, may]) => h('li', {}, h('b', {}, t), h('small', {}, workText(may))))), h('div', { class: 'row' }, button(`إنشاء هذه الحسابات (${start.length})`, first, 'btn gold'))),
    users && had.length > 0 && h('section', { class: 'card' }, h('p', { class: 'note' }, `لهم حسابات عرض شغالة من قبل: ${had.join('، ')}. يدخلوا بنفس الاسم وكلمة المرور، فما تحتاج تنشئها.`)),
    users?.length > 0 && h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, `${people(on.length)}، متصل الآن ${now.length}`), button('تحديث', load, 'btn ghost small')),
      h('ul', { class: 'log crew' }, users.map(u => h('li', { class: u.off ? 'off' : '' }, h('div', {}, h('b', {}, u.title), ' ', h('bdi', { dir: 'ltr', class: 'muted' }, u.user), h('p', {}, workText(u.may)), h('small', { class: seenText(u) === 'متصل الآن' ? 'on' : '' }, seenText(u), !u.off && u.devices > 1 ? `، على ${plural(u.devices, 'جهاز', 'جهازين', 'أجهزة', 'جهاز')}` : '', !u.off && u.faces > 0 && `، الدخول بالبصمة على ${plural(u.faces, 'جهاز', 'جهازين', 'أجهزة', 'جهاز')}`)),
        h('div', { class: 'row' }, button('تعديل', () => edit(u), 'btn ghost small'), button('كلمة مرور جديدة', () => reset(u), 'btn ghost small'), button(u.off ? 'تشغيل' : 'إيقاف', () => stop(u), 'btn ghost small'))))))].filter(Boolean);
}
