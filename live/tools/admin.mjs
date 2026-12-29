// Puts the committee's site (index.html, sw.js and admin/ at the root of this repository) at marmi.live/admin. It runs before every deploy, so both addresses always serve the same files.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const root = new URL('../../', import.meta.url), out = new URL('../public/admin/', import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'sw.js', 'admin']) cpSync(new URL(f, root), new URL(f, out), { recursive: true });
