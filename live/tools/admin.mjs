// Puts the committee's site (index.html, sw.js, manifest.webmanifest and admin/ at the root of this repository) at marmi.live/admin. It runs before every deploy, so both addresses always serve the same files.
import { cpSync, rmSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../../', import.meta.url), out = new URL('../public/admin/', import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'admin']) cpSync(new URL(f, root), new URL(f, out), { recursive: true });
// A mark of the published public pages: an open page that finds another one here opens itself again.
const pages = new URL('../public/', import.meta.url), all = createHash('sha256'); for (const f of readdirSync(pages, { withFileTypes: true }).filter(f => f.isFile() && f.name !== 'version.txt').map(f => f.name).sort()) all.update(f).update(readFileSync(new URL(f, pages)));
writeFileSync(new URL('version.txt', pages), all.digest('hex').slice(0, 16));
