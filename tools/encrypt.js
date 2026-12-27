// Encrypts the admin data twice from one source: admin/data.json for the admin login, and admin/staff.json for the staff accounts.
// The staff file holds the data under a shared key, and that key once for each account, sealed under its name, its password and the staff device key.
// Usage: ADMIN_PASS=... ADMIN_KEY=<22> STAFF_KEY=<22> STAFF='{"Name":"password"}' node tools/encrypt.js <admin.json> <site folder>
// `finance` (the approved prizes and the wording of the payment letters) goes to the admin file only.
// The bank details and documents of the winners are sealed on the devices under a key worked out from ADMIN_PASS and ADMIN_KEY. Changing either makes them unreadable, so they must be taken out first.
// Keep both keys the same from one publication to the next, or every device needs a new link. Passwords and keys are never written to the repository.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [, , src, site] = process.argv, { ADMIN_PASS, ADMIN_KEY, STAFF_KEY, STAFF } = process.env, KEY = /^[\w-]{22}$/;
if (!src || !site || !ADMIN_PASS || !STAFF || !KEY.test(ADMIN_KEY || '') || !KEY.test(STAFF_KEY || '')) throw new Error('source, site, ADMIN_PASS, ADMIN_KEY, STAFF_KEY and STAFF are required');
const iterations = 1000000, clean = s => s.trim().toLowerCase(), b64 = b => b.toString('base64'), derive = (secret, salt) => crypto.pbkdf2Sync(secret, salt, iterations, 32, 'sha256');
const seal = (key, value) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); return { iv: b64(iv), box: b64(Buffer.concat([c.update(JSON.stringify(value), 'utf8'), c.final(), c.getAuthTag()])) }; };
const data = JSON.parse(fs.readFileSync(src, 'utf8')), staff = Object.entries(JSON.parse(STAFF)); delete data.staff; const { finance, ...open } = data;
const admin = `admin\n${clean(ADMIN_PASS)}\n${ADMIN_KEY}`, shared = crypto.createHmac('sha256', admin).update('marmi-work-v1').digest(), salt = crypto.randomBytes(16), salt2 = crypto.randomBytes(16);
fs.writeFileSync(path.join(site, 'admin/data.json'), JSON.stringify({ iterations, salt: b64(salt), ...seal(derive(admin, salt), { ...data, staff: { key: STAFF_KEY, names: staff.map(([n]) => n) } }) }));
fs.writeFileSync(path.join(site, 'admin/staff.json'), JSON.stringify({ w: 1, iterations, salt: b64(salt2), users: staff.map(([name, pass]) => seal(derive(`${clean(name)}\n${clean(pass)}\n${STAFF_KEY}`, salt2), { name, w: shared.toString('hex') })), ...seal(shared, open) }));
