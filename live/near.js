// What every visitor asks for, kept for one second next to the visitors, so that a crowd does not reach the one object that holds the results.
const FRESH = 1000, SPARE = 30000, MOST = 60;
const PATHS = new Set(['/api/day', '/api/draw', '/api/archive', '/api/cast']), DATE = /^\d{4}(-\d\d-\d\d)?$/;

// The name a request is kept under, or '' when it must go to the object: anything but reading, anyone with a login or a key, and addresses the pages never ask for.
export function nameOf(request) {
  const url = new URL(request.url); if (request.method !== 'GET' || !PATHS.has(url.pathname)) return '';
  if (/(?:^|;\s*)marmi=/.test(request.headers.get('cookie') || '') || request.headers.has('authorization')) return '';
  const d = url.searchParams.get('d'), n = [...url.searchParams.keys()].length; return !n ? url.pathname : n === 1 && url.pathname === '/api/day' && DATE.test(d || '') ? `${url.pathname}?${d}` : '';
}

export function near(now = Date.now) {
  const kept = new Map(); let age = 0;
  const say = x => new Response(x.body, { headers: x.headers });
  return async (request, ask) => {
    const name = nameOf(request);
    // Whoever writes sees his own change at once. The others see it within the second.
    if (!name) { const r = await ask(); if (request.method !== 'GET') { age++; kept.clear(); } return r; }
    const t = now(), x = kept.get(name);
    // One visitor asks for the new copy, and until it is there the rest are handed the last one. No request waits for another one's answer.
    if (x && t - x.at < SPARE && (t - x.at < FRESH || t - x.asked < FRESH)) return say(x);
    if (x) x.asked = t;
    const mine = age; let r; try { r = await ask(); } catch (e) { if (x && mine === age && now() - x.at < SPARE) return say(x); throw e; }
    // An object too busy to answer: the last copy, for half a minute at most. Any other refusal, such as a closed site, is passed on and ends the copy.
    if (r.status >= 500 && x && mine === age && now() - x.at < SPARE) return say(x);
    if (r.status !== 200) { if (r.status < 500) kept.delete(name); return r; }
    const fresh = { at: t, asked: 0, body: await r.arrayBuffer(), headers: [...r.headers] };
    if (mine === age) { if (!kept.has(name) && kept.size >= MOST) kept.delete(kept.keys().next().value); if (!(kept.get(name)?.at > t)) kept.set(name, fresh); }
    return say(fresh);
  };
}
