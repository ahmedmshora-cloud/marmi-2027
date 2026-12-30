// The turns of one participant as a calendar file, for the phone's own calendar and its reminder. Used by the server and the tests.
import { startOf } from './core.js';
import { en } from './lang.js';
import { fold } from './seasons.js';
const stamp = d => d.toISOString().replace(/[-:]|\.\d+/g, ''), clean = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\s+/g, ' ');
// No line longer than 75 bytes, and never cut inside a letter.
const cut = s => { const out = ['']; let n = 0; for (const c of s) { const k = new TextEncoder().encode(c).length; if (n + k > 73) { out.push(' '); n = 1; } out[out.length - 1] += c; n += k; } return out.join('\r\n'); };
export function calendar(races, name, now = new Date(), lang = 'ar') {
  const say = lang === 'en' ? en : x => x, k = fold(name), mine = races.map(r => [r, r.rows.filter(x => fold(x.name) === k).map(x => x.n)]).filter(([r, n]) => n.length && startOf(r) > now); if (!k || !mine.length) return '';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//marmi.live//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...mine.flatMap(([r, n]) => {
    const at = startOf(r), t = `${r.comp}${r.groups > 1 ? `، المجموعة ${r.group}` : ''}`;
    return ['BEGIN:VEVENT', `UID:${encodeURIComponent(r.id).replace(/%/g, '')}@marmi.live`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(new Date(+at + 72e5))}`, `SUMMARY:${clean(lang === 'en' ? `Marmi: ${en(t)}` : `مرمي: ${t}`)}`, `DESCRIPTION:${clean(lang === 'en' ? `Order ${n.join(', ')}${r.come ? `, ${en(`التواجد ${r.come}`)}` : ''}. Check the time on marmi.live` : `الترتيب ${n.join('، ')}${r.come ? `، التواجد ${r.come}` : ''}. تأكد من الموعد على marmi.live`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT12H', `DESCRIPTION:${say('مرمي')}`, 'END:VALARM', 'END:VEVENT'];
  }), 'END:VCALENDAR'].map(cut).join('\r\n') + '\r\n';
}
