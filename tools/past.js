// Seals the earlier years of Marmi and Katara (admin/past.json) for the admin login alone, under a key worked out from its secret. The editions themselves are never written to the repository.
// Usage: ADMIN_PASS=... ADMIN_KEY=<22> node tools/past.js <editions.json> <site folder>
// Changing ADMIN_PASS or ADMIN_KEY makes the file unreadable: run this again with the new ones.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), [, , src, site] = process.argv, { ADMIN_PASS, ADMIN_KEY } = process.env;
if (!src || !site || !ADMIN_PASS || !/^[\w-]{22}$/.test(ADMIN_KEY || '')) throw new Error('editions, site, ADMIN_PASS and ADMIN_KEY are required');
const editions = JSON.parse(fs.readFileSync(src, 'utf8')); if (!Array.isArray(editions) || editions.some(e => !e.id || !e.t || !e.year || !Array.isArray(e.comps) || e.comps.some(c => !c.comp || !Array.isArray(c.covers) || !Array.isArray(c.rows)))) throw new Error('not a list of editions');
if (/"[^"]*\d{11,}[^"]*"|"[3567]\d{7}"/.test(JSON.stringify(editions))) throw new Error('something looks like a phone, a chip or a personal number');
const key = crypto.createHmac('sha256', `admin\n${ADMIN_PASS.trim().toLowerCase()}\n${ADMIN_KEY}`).update('marmi-past-v1').digest(), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
fs.writeFileSync(path.join(site, 'admin/past.json'), JSON.stringify({ iv: iv.toString('base64'), box: Buffer.concat([c.update(JSON.stringify({ editions }), 'utf8'), c.final(), c.getAuthTag()]).toString('base64') }));
console.log(`${editions.length} editions, ${editions.reduce((n, e) => n + e.comps.length, 0)} competitions`);
