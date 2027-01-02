// What changed in the days of the groups when a new programme is saved, in words for admin: a group that was put off, one that has its new date, and one that went straight to another day.
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], PERIOD = { am: 'الفترة الصباحية', pm: 'الفترة المسائية' };
const when = r => { const [y, m, d] = r.date.split('-').map(Number); return [`${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]}`, PERIOD[r.period]].filter(Boolean).join('، '); };
const which = g => !g.length ? '' : g.length === 1 ? `المجموعة ${g[0]}` : `المجموعات ${g.at(-1) - g[0] === g.length - 1 && g.length > 2 ? `${g[0]} إلى ${g.at(-1)}` : g.join('، ')}`;
const at = r => `${r.date}|${r.period || ''}`, MOST = 4;
export function moved(before, after, today) {
  const old = new Map(before.map(r => [r.id, r])), lines = new Map();
  for (const r of after) {
    const was = old.get(r.id); if (!was || r.done || was.date < today && r.date < today) continue;
    const kind = r.off ? !was.off && 'off' : was.off ? 'new' : at(was) !== at(r) && 'move'; if (!kind) continue;
    const k = [kind, r.comp, at(was), kind === 'off' ? '' : at(r)].join('|'); if (!lines.has(k)) lines.set(k, { kind, comp: r.comp, was, now: r, groups: [] }); if (r.groups > 1) lines.get(k).groups.push(r.group);
  }
  const all = [...lines.entries()].map(([k, x]) => {
    const name = [x.comp, which(x.groups.sort((a, b) => a - b))].filter(Boolean).join('، ');
    return { tag: `moved-${k}`.slice(0, 120), go: 'plan', ...x.kind === 'off' ? { title: `تأجيل ${name}`, body: `كان الموعد ${when(x.was)}. الموعد الجديد يُعلن لاحقًا.` } : x.kind === 'new' ? { title: `موعد جديد: ${name}`, body: at(x.now) === at(x.was) ? `رجعت لموعدها ${when(x.now)}.` : `${when(x.now)}. كانت مؤجلة من ${when(x.was)}.` } : { title: `${at(x.now) > at(x.was) ? 'تأجيل' : 'تقديم'} ${name}`, body: `من ${when(x.was)} إلى ${when(x.now)}.` } };
  });
  return all.length <= MOST ? all : [...all.slice(0, MOST - 1), { title: 'تغيرت مواعيد أكثر', body: `${all.length - MOST + 1} تغييرات ثانية في المواعيد. شوفها في جدول المهرجان.`, tag: 'moved-more', go: 'plan' }];
}
