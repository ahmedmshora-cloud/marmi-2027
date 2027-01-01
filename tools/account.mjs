// Makes one of the ready accounts (FIRST in admin/crew.js) on marmi.live, as admin's own page does, for whoever publishes the site and was asked to by admin. It changes nothing that is there: a name or a login that is taken stops it.
// Usage: ADMIN_PASS=... ADMIN_KEY=<22> node tools/account.mjs "<title>" marmi01
//        NEW_PASS=... ADMIN_PASS=... ADMIN_KEY=<22> node tools/account.mjs --reset marmi01
// The second one gives an account that is there the password admin chose. Its name, its work and what it recorded stay, and it is signed out of every device. Capitals and signs do not count in a password (crew.js).
// The password is made here and printed once. It goes to admin alone: never to the repository, a log that is kept, or a page.
import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { FIRST, USER, call as plain, newPassword, keysOf, shut, envelopeOf, teamKeys, bossKeys } from '../admin/crew.js';
import { veilKeys } from '../admin/veil.js';

const call = (path, o) => plain(path, { ...o, ...(o.key ? { headers: { 'x-marmi-key': o.key } } : {}) });
const keys = async (pass, key) => {
  const admin = `admin\n${pass.trim().toLowerCase()}\n${key}`, shared = createHmac('sha256', admin).update('marmi-work-v1').digest('hex'), { team } = await teamKeys(shared), { boss, safe } = await bossKeys(admin), v = await veilKeys(shared); return { team, boss, safe, v };
};
const packed = async ({ team, safe, v }, may, user, password) => { const k = await keysOf(user, password), box = await shut(k.wrap, await envelopeOf(may, user, team, { view: v.view, mask: Buffer.from(v.mask).toString('base64') })); return { proof: k.proof, box, wrap: await shut(safe, k.wrap) }; };
// Opened once with the new password, and signed out again.
const tried = async (user, proof) => { const x = await call('/api/team/login', { body: { user, proof, device: 'check' } }); await call('/api/team/out', { key: x.token, body: {} }); return x; };
export async function account({ pass, key, title, user }) {
  const may = FIRST.find(([t]) => t === title)?.[1]; if (!may) throw new Error(`no ready account called ${title}`); if (!USER.test(user)) throw new Error('the login is marmi and a number');
  const K = await keys(pass, key), { boss } = K;
  const { users } = await call('/api/team/list', { key: boss }), twin = users.find(u => u.user === user || u.title === title); if (twin) throw new Error(`${twin.user} is there already, for ${twin.title}. Nothing was changed.`);
  const password = newPassword(), sent = await packed(K, may, user, password);
  const after = await call('/api/team/put', { key: boss, body: { users: [{ user, title, may, fresh: true, ...sent }] } }); if (!after.users.some(u => u.user === user && u.title === title)) throw new Error('the server did not keep it');
  await tried(user, sent.proof); return { user, password };
}
export async function repass({ pass, key, user, password }) {
  if (String(password || '').toLowerCase().replace(/[^a-z0-9]/g, '').length < 8) throw new Error('eight letters and digits at least');
  const K = await keys(pass, key), { users } = await call('/api/team/list', { key: K.boss }), u = users.find(x => x.user === user); if (!u) throw new Error(`there is no ${user}. Nothing was changed.`);
  const sent = await packed(K, u.may, user, password); await call('/api/team/put', { key: K.boss, body: { users: [{ user, title: u.title, may: u.may, ...sent }] } }); const x = await tried(user, sent.proof); return { user, title: x.title };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ADMIN_PASS, ADMIN_KEY } = process.env, [, , title, user] = process.argv; if (!ADMIN_PASS || !/^[\w-]{22}$/.test(ADMIN_KEY || '')) throw new Error('ADMIN_PASS and ADMIN_KEY are required');
  if (title === '--reset') { const x = await repass({ pass: ADMIN_PASS, key: ADMIN_KEY, user, password: process.env.NEW_PASS }); console.log(`${x.user} (${x.title}): the new password opens it`); }
  else { const x = await account({ pass: ADMIN_PASS, key: ADMIN_KEY, title, user }); console.log(`${x.user}\n${x.password}`); }
}
