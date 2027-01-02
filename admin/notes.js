// The words of the notes column: whether a bird of هدد التحدي still needs its inspection, and what of a note may be seen by whom.
// The notes are for admin and the staff alone. Every other account gets only where the bird stands with its inspection, because its list of birds depends on it.
const NEEDS = /[يت]حتاج\s+(?:[إا]لى\s+|ل)?معاينة/, DONE = /تمت المعاينة(?:\s+\d{1,2}-\d{1,2}-\d{4})?/, NEED = 'يحتاج معاينة';
export const needsLook = note => NEEDS.test(note || ''), wasLooked = note => !needsLook(note) && DONE.test(note || '');
// A bird that was turned down: why, and the chip that was read. It stays among those that need an inspection, and the words go when it passes.
const TURNED = /[؛\s]*المعاينة مرفوضة: ([^؛]*?)(?: \(المقروءة (\S+)\))?\s*(?=؛|$)/;
export const turned = note => { const m = String(note || '').match(TURNED); return m ? { why: m[1], read: m[2] || '' } : null; };
export const setTurned = (note, why, read = '') => { const s = String(note || '').replace(TURNED, '').trim(); return why ? [s, `المعاينة مرفوضة: ${why.replace(/؛/g, '،').replace(/\s+/g, ' ').trim()}${read ? ` (المقروءة ${read})` : ''}`].filter(Boolean).join('؛ ') : s; };
// `day` as 28-12-2026. Without it the words are only taken away.
export function setLook(note, need, day = '') {
  const s = need ? String(note || '') : setTurned(note, '');
  if (need) return needsLook(s) ? s : DONE.test(s) ? s.replace(DONE, NEED) : [NEED, s].filter(Boolean).join('؛ ');
  return day ? s.replace(NEEDS, `تمت المعاينة ${day}`) : s.replace(NEEDS, '').replace(/^[\s؛.،]+/, '').trim();
}

export const NOTES = /^(ال)?ملاحظات$/;
// What is left of a note for the other accounts.
export function brief(note) {
  const s = String(note ?? ''), no = turned(s); if (needsLook(s)) return no ? setTurned(NEED, no.why, no.read) : NEED;
  return s.match(DONE)?.[0] || '';
}
// One of them answers on what it was given. Here, where the whole note is, the answer goes into it and nothing of it is lost.
export function unbrief(text, whole) {
  const s = String(text ?? ''), had = String(whole ?? ''); if (!had || s === had || brief(had) === had) return s; if (s === brief(had)) return had;
  const rest = s.replace(TURNED, '').replace(NEEDS, '').replace(DONE, '').replace(/^[\s؛.،]+/, '').trim(), day = s.match(DONE)?.[0], no = turned(s);
  let out = needsLook(s) ? setLook(had, true) : day ? needsLook(had) ? setTurned(had, '').replace(NEEDS, day) : DONE.test(had) ? had.replace(DONE, day) : `${day}؛ ${had}` : setLook(had, false).replace(DONE, '').replace(/^[\s؛.،]+/, '').trim();
  if (needsLook(s)) out = setTurned(out, no?.why || '', no?.read); return rest && !out.includes(rest) ? [out, rest].filter(Boolean).join('؛ ') : out;
}
