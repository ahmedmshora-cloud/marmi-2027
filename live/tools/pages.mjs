// Puts each public page in one file, with its programs and its styles inside. A publish then changes a page in one step: whoever opens it gets the whole old version or the whole new one, never a mix of files from both.
// The pages are written in pages/, and public/index.html and public/entry.html are made from them before every deploy.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
const at = x => fileURLToPath(new URL('../' + x, import.meta.url)), made = { bundle: true, minify: true, write: false, charset: 'utf8', legalComments: 'none', target: ['es2022', 'safari16'], logLevel: 'error' };
const build = (file, format) => buildSync({ ...made, entryPoints: [at('public' + file)], ...(format ? { format } : { external: ['*.svg', '*.png', '*.webp', '*.woff2'] }) }).outputFiles[0].text.trim(), once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`${a} is not in the page once`); return s.replace(a, () => b); };
mkdirSync(at('public'), { recursive: true });
for (const name of ['index.html', 'entry.html']) {
  let page = readFileSync(at('pages/' + name), 'utf8'); const marks = [];
  for (const [tag, file] of [...page.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)]) page = once(page, tag, `<style>${build(file)}</style>`);
  for (const [tag, kind = '', file] of [...page.matchAll(/<script( type="module")? src="([^"]+)"><\/script>/g)]) { const text = build(file, kind ? 'esm' : 'iife'); marks.push(`'sha256-${createHash('sha256').update(text).digest('base64')}'`); page = once(page, tag, `<script${kind}>${text}</script>`); }
  // Only the programs put here may run. The rule travels inside the page, so it always fits them.
  page = once(page, '<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src ${marks.join(' ')}; worker-src 'self'">`);
  if (/\bfrom ?"\.{0,2}\//.test(page) || /<(script|link)[^>]+(src|href)="[^"]+\.(js|css)"/.test(page)) throw new Error(`${name} still asks for another file`);
  // The page carries the mark of its version. An open page that finds another mark published opens itself again.
  if (name === 'index.html') { const mark = createHash('sha256').update(page).digest('hex').slice(0, 16); page = once(page, '</title>', `</title><meta name="edition" content="${mark}">`); writeFileSync(at('public/version.txt'), mark); }
  writeFileSync(at('public/' + name), page);
}
