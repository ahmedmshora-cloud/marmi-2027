// Encrypts the admin data twice from one source: admin/data.json for the admin login, and admin/staff.json for the staff accounts.
// The staff file holds the data under a shared key, and that key once for each account, sealed under its name, its password and the staff device key.
// Usage: ADMIN_PASS=... ADMIN_KEY=<22> STAFF_KEY=<22> STAFF='{"Name":"password"}' node tools/encrypt.js <admin.json> <site folder>
// `finance` (the approved prizes and the wording of the payment letters) goes to the admin file only.
// The bank details and documents of the winners are sealed on the devices under a key worked out from ADMIN_PASS and ADMIN_KEY. Changing either makes them unreadable, so they must be taken out first.
// Keep both keys the same from one publication to the next, or every device needs a new link. Passwords and keys are never written to the repository.
// VIEWERS='{"name":{"pass":"...","title":"what the page calls them"}}' makes admin/view.json for the accounts that only look: the data without phones, personal numbers, finance and how the draw was made (admin/veil.js). They open without a device key, so their passwords must be long: at least 16 letters and digits, made by a machine.
// For the accounts made on the site it prints a second line, which marmi.live needs once: POST /api/team/key with that body and the site's data key. Changing ADMIN_PASS or ADMIN_KEY changes both marks, and every such account then needs a new password.
// It prints one line, the mark marmi.live needs once to take the devices' copies for them: POST /api/view/key {"hash":"..."} with the site's data key. The mark is not a secret.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [, , src, site] = process.argv, { ADMIN_PASS, ADMIN_KEY, STAFF_KEY, STAFF } = process.env, KEY = /^[\w-]{22}$/;
if (!src || !site || !ADMIN_PASS || !STAFF || !KEY.test(ADMIN_KEY || '') || !KEY.test(STAFF_KEY || '')) throw new Error('source, site, ADMIN_PASS, ADMIN_KEY, STAFF_KEY and STAFF are required');
const iterations = 1000000, clean = s => s.trim().toLowerCase(), b64 = b => b.toString('base64'), derive = (secret, salt) => crypto.pbkdf2Sync(secret, salt, iterations, 32, 'sha256');
const seal = (key, value) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); return { iv: b64(iv), box: b64(Buffer.concat([c.update(JSON.stringify(value), 'utf8'), c.final(), c.getAuthTag()])) }; };
(async () => {
const data = JSON.parse(fs.readFileSync(src, 'utf8')), staff = Object.entries(JSON.parse(STAFF)); delete data.staff; const before = path.join(site, 'admin/view.json'); if (!process.env.VIEWERS && fs.existsSync(before) && JSON.parse(fs.readFileSync(before, 'utf8')).users.length) throw new Error('admin/view.json is there: give VIEWERS too, or the viewing accounts stay on old data');
const viewers = Object.entries(JSON.parse(process.env.VIEWERS || '{}')); for (const [n, x] of viewers) if (!x.title || clean(x.pass || '').replace(/[^a-z0-9]/g, '').length < 16) throw new Error(`${n}: a title and a password of 16 letters and digits or more are required`);
if (viewers.length) data.viewers = viewers.map(([, x]) => x.title);
const { finance, ...open } = data;
const admin = `admin\n${clean(ADMIN_PASS)}\n${ADMIN_KEY}`, shared = crypto.createHmac('sha256', admin).update('marmi-work-v1').digest(), salt = crypto.randomBytes(16), salt2 = crypto.randomBytes(16);
fs.writeFileSync(path.join(site, 'admin/data.json'), JSON.stringify({ iterations, salt: b64(salt), ...seal(derive(admin, salt), { ...data, staff: { key: STAFF_KEY, names: staff.map(([n]) => n) } }) }));
fs.writeFileSync(path.join(site, 'admin/staff.json'), JSON.stringify({ w: 1, iterations, salt: b64(salt2), users: staff.map(([name, pass]) => seal(derive(`${clean(name)}\n${clean(pass)}\n${STAFF_KEY}`, salt2), { name, w: shared.toString('hex') })), ...seal(shared, open) }));
// The accounts admin makes on the site (admin/crew.js): admin/team.json for those that correct the data, admin/team-<section>.json without phones and personal numbers for those that work in a section, each under a key of its own, and admin/view.json when they only look. None is named here. The prizes, without the banks, are in admin/prizes.json alone, under a key that only the accounts with the menu of money receive.
const crewJs = await import(require('url').pathToFileURL(path.join(__dirname, '../admin/crew.js')).href), crew = { ...await crewJs.teamKeys(shared.toString('hex')), ...await crewJs.bossKeys(admin) }, mark = k => crypto.createHash('sha256').update(k).digest('hex');
const { veilKeys, veilData, sectionData } = await import(require('url').pathToFileURL(path.join(__dirname, '../admin/veil.js')).href), keys = await veilKeys(shared.toString('hex')), { prizes, ...seen } = await veilData({ ...data, staff: { names: staff.map(([n]) => n) } }, keys.mask), viewKey = Buffer.from(keys.view, 'hex'), salt3 = crypto.randomBytes(16), cash = await crewJs.cashKey(crew.team);
// Nothing goes out while a phone or a personal number of the registrations is still anywhere in it.
const runs = new Set(JSON.stringify(seen).match(/\d{7,}/g)), left = data.comps.reduce((n, c) => n + c.cols.reduce((m, t, i) => m + (/الجوال|الشخصي|الهوية/.test(t) ? c.rows.filter(r => runs.has(String(r.v[i] || '').replace(/\D/g, ''))).length : 0), 0), 0);
fs.writeFileSync(path.join(site, 'admin/team.json'), JSON.stringify({ w: 1, ...seal(Buffer.from(crew.team, 'hex'), { ...open, staff: { names: staff.map(([n]) => n) } }) }));
if (left) throw new Error(`${left} phones or personal numbers would still be readable in admin/view.json`);
fs.writeFileSync(path.join(site, 'admin/view.json'), JSON.stringify({ w: 1, iterations, salt: b64(salt3), users: viewers.map(([name, x]) => seal(derive(`${clean(name)}\n${clean(x.pass)}`, salt3), { title: x.title, w: keys.view, m: cash })), ...seal(viewKey, seen) }));
fs.writeFileSync(path.join(site, 'admin/prizes.json'), JSON.stringify({ w: 1, ...seal(Buffer.from(cash, 'hex'), prizes || []) }));
for (const [kind] of crewJs.ONLY) fs.writeFileSync(path.join(site, `admin/team-${kind}.json`), JSON.stringify({ w: 1, ...seal(Buffer.from(await crewJs.partKey(crew.team, `race:${kind}`), 'hex'), sectionData(seen, kind)) }));
console.log('team keys:', JSON.stringify({ boss: mark(crew.boss), work: mark(crew.work) }));
console.log('view key hash:', crypto.createHash('sha256').update(keys.post).digest('hex'));
})().catch(e => { console.error(e.message); process.exit(1); });
