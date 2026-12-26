// Made-up registrations with the shape of the real ones. No name, phone or number here belongs to anyone.
const FALCON = ['رقم التسجيل', 'المرجع', 'تاريخ التسجيل', 'نوع السباق', 'نوع الصقر', 'اسم المالك', 'اسم الفريق', 'الجوال', 'رقم الهوية', 'حجل القناص', 'حجل المزرعة', 'الشريحة 1', 'الشريحة 2', 'إسم الصقر', 'ملاحظات'];
const HADAD = ['الكشف', 'رقم الطلب', 'الاسم', 'اسم الفريق', 'مالك الفريق', 'الجوال', 'رقم الشريحة', 'الرقم الشخصي', 'الجنسية', 'الملاحظات'];
const given = ['سالم', 'راشد', 'حمد', 'ناصر', 'جابر', 'فهد', 'علي', 'خالد', 'مبارك', 'سعيد', 'تميم', 'عيسى'];
const name = i => `${given[i % 12]} ${given[(i * 7 + 3) % 12]} ${given[(i / 12 | 0) % 12]} التجريبي ${i}`;
module.exports = (hadad = 879, tala = 125, races = 10, each = 40) => {
  let n = 0; const chip = () => '999' + String(1e11 + ++n).padStart(12, '0'), comps = [];
  // Every third bird belongs to the participant before it, so that birds can be traded.
  comps.push({ name: 'هدد التحدي', kind: 'hadad', cols: HADAD, rows: Array.from({ length: hadad }, (_, i) => { const who = i % 3 === 2 ? i - 1 : i, c = chip(), p = '0000' + String(who).padStart(4, '0'); return { k: 'H' + i, no: `${i + 1}`, n: name(who), t: '', c, p: i === 6 ? '' : p, b: 'التسجيل المبكر', v: ['التسجيل المبكر', `${i + 1}`, name(who), '', '', i === 6 ? '' : p, c, i === 7 ? '' : '0' + String(who).padStart(10, '0'), ['قطر', 'الكويت', 'الإمارات'][who % 3], ''] }; }) });
  const falcon = (title, kind, count, id) => comps.push({ name: title, kind, cols: FALCON, rows: Array.from({ length: count }, (_, i) => { const c = chip(), r = 'QA' + n, k = id + i, no = `${2000 + n}`; return { k, no, n: name(i), t: '', c, r, p: '0000' + String(i).padStart(4, '0'), v: [no, String(1e11 + n), '20/12/2026', title, 'جير', name(i), '', '0000' + String(i).padStart(4, '0'), '0' + String(i).padStart(10, '0'), r, '', c, '', '', ''] }; }) });
  falcon('الطلع', 'tala', tala, 'T'); for (let i = 1; i <= races; i++) falcon(`دعو فرخ تجريبي ${i}`, 'dawo', each, `D${i}-`);
  const draws = {}, plan = {};
  for (const c of comps) { const size = c.kind === 'dawo' ? 200 : 35, groups = []; for (let i = 0; i < c.rows.length; i += size) groups.push(c.rows.slice(i, i + size).map(r => r.k)); draws[c.name] = { groups, label: 'المجموعة', at: '2026-12-25T00:00:00Z', approved: true }; plan[c.name] = Object.fromEntries(groups.slice(0, c.kind === 'tala' ? 3 : undefined).map((_, i) => [i + 1, [`2027-01-${String(i % 25 + 1).padStart(2, '0')}`, 'am']])); }
  // Two teams: one that is in the published list and one that is not.
  const last = comps.at(-1).rows; for (const [i, t, o] of [[0, 'فريق الأول', 'مالك تجريبي'], [1, 'فريق الأول', 'مالك تجريبي'], [2, 'فريق الثاني', 'مالك ثاني']]) { const r = last[i]; r.t = r.v[6] = t; r.n = r.v[5] = o; }
  // A bird with a farm ring beside the hunter's.
  last[0].v[FALCON.indexOf('حجل المزرعة')] = 'FARM-77';
  return { comps, draws, teams: [{ t: 'فريق الأول', o: 'مالك تجريبي', p: '00001111', more: ['00002222'], last: 'same', was: '' }], accepted: [], updated: 'اختبار', schedule: { plan, events: [['2027-01-20', 'am', 'شوط النخبة (محلي)']], note: 'ملاحظة تجريبية عن المواعيد', first: '2027-01-01', last: '2027-01-27' } };
};
