import { desk } from './desk.js';
desk(document.getElementById('app'), async (path, body) => {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}), x = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(x.error || 'لم تُحفظ النتيجة. أعد المحاولة'), { status: r.status }); return x;
});
