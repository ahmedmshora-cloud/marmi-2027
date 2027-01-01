// Makes one of the ready accounts (FIRST in admin/crew.js) on marmi.live, as admin's own page does, for whoever publishes the site and was asked to by admin. It changes nothing that is there: a name or a login that is taken stops it.
// Usage: ADMIN_PASS=... ADMIN_KEY=<22> node tools/account.mjs "<title>" marmi01
// The password is made here and printed once. It goes to admin alone: never to the repository, a log that is kept, or a page.
import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { FIRST, USER, call as plain, newPassword, keysOf, shut, envelopeOf, teamKeys, bossKeys } from '../admin/crew.js';
import { veilKeys } from '../admin/veil.js';

const call = (path, o) => plain(path, { ...o, ...(o.key ? { headers: { 'x-marmi-key': o.key } } : {}) });
export async function account({ pass, key, title, user }) {
  const may = FIRST.find(([t]) => t === title)?.[1]; if (!may) throw new Error(`no ready account called ${title}`); if (!USER.test(user)) throw new Error('the login is marmi and a number');
  const admin = `admin\n${pass.trim().toLowerCase()}\n${key}`, shared = createHmac('sha256', admin).update('marmi-work-v1').digest('hex'), { team } = await teamKeys(shared), { boss, safe } = await bossKeys(admin), v = await veilKeys(shared);
  const { users } = await call('/api/team/list', { key: boss }), twin = users.find(u => u.user === user || u.title === title); if (twin) throw new Error(`${twin.user} is there already, for ${twin.title}. Nothing was changed.`);
  const password = newPassword(), k = await keysOf(user, password), box = await shut(k.wrap, await envelopeOf(may, user, team, { view: v.view, mask: Buffer.from(v.mask).toString('base64') }));
  const after = await call('/api/team/put', { key: boss, body: { users: [{ user, title, may, fresh: true, proof: k.proof, box, wrap: await shut(safe, k.wrap) }] } }); if (!after.users.some(u => u.user === user && u.title === title)) throw new Error('the server did not keep it');
  // Opened once with the new password, and signed out again.
  const x = await call('/api/team/login', { body: { user, proof: k.proof, device: 'check' } }); await call('/api/team/out', { key: x.token, body: {} }); return { user, password };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ADMIN_PASS, ADMIN_KEY } = process.env, [, , title, user] = process.argv; if (!ADMIN_PASS || !/^[\w-]{22}$/.test(ADMIN_KEY || '')) throw new Error('ADMIN_PASS and ADMIN_KEY are required');
  const x = await account({ pass: ADMIN_PASS, key: ADMIN_KEY, title, user }); console.log(`${x.user}\n${x.password}`);
}
