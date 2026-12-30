// A small QR code (version 3, level Q, up to 32 letters): 29 by 29 squares, and a quarter of it may be lost before it can no longer be read.
const N = 29, DATA = 34, EC = 18, EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
const GEN = (() => { let g = [1]; for (let i = 0; i < EC; i++) { const n = [...g, 0]; for (let j = 0; j < g.length; j++) n[j + 1] ^= mul(g[j], EXP[i]); g = n; } return g; })();
const rest = data => { const r = [...data, ...Array(EC).fill(0)]; for (let i = 0; i < data.length; i++) { const k = r[i]; if (k) for (let j = 0; j < GEN.length; j++) r[i + j] ^= mul(GEN[j], k); } return r.slice(data.length); };
const MASK = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2];

// Gives the rows of the code, `true` where a square is dark.
export function qr(text) {
  const bytes = new TextEncoder().encode(text); if (bytes.length > 32) throw new RangeError('too long');
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); }; put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8); put(0, Math.min(4, DATA * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const words = []; for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; words.length < DATA; i++) words.push(i % 2 ? 17 : 236);
  const a = words.slice(0, 17), b = words.slice(17), ea = rest(a), eb = rest(b), all = []; for (let i = 0; i < 17; i++) all.push(a[i], b[i]); for (let i = 0; i < EC; i++) all.push(ea[i], eb[i]);
  const m = Array.from({ length: N }, () => Array(N).fill(null)), set = (y, x, v) => { if (y >= 0 && x >= 0 && y < N && x < N) m[y][x] = v; };
  for (const [r, c] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const d = Math.max(Math.abs(y - 3), Math.abs(x - 3)); set(r + y, c + x, d !== 2 && d < 4); }
  for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(22 + y, 22 + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
  for (let i = 8; i < N - 8; i++) { m[6][i] = m[i][6] = i % 2 === 0; }
  const format = (m, mask) => { let d = 3 << 3 | mask, r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9 ? 1335 : 0); const f = (d << 10 | r) ^ 21522; for (let i = 0; i < 15; i++) { const v = (f >> i & 1) === 1; m[i < 6 ? i : i < 8 ? i + 1 : N - 15 + i][8] = v; m[8][i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i] = v; } m[N - 8][8] = true; };
  format(m, 0); const free = m.map(r => r.map(v => v === null)); let i = 0;
  for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let k = 0; k < N; k++) { const y = up ? N - 1 - k : k; for (const c of [x, x - 1]) if (free[y][c]) { m[y][c] = i < all.length * 8 && (all[i >> 3] >> 7 - (i & 7) & 1) === 1; i++; } } }
  // Of the eight patterns, the one with the fewest long runs and blocks of one colour is the easiest to read.
  let best = null, least = Infinity;
  MASK.forEach((f, k) => {
    const t = m.map((r, y) => r.map((v, x) => free[y][x] && f(y, x) === 0 ? !v : v)); format(t, k); let bad = 0, dark = 0;
    for (const at of [(y, x) => t[y][x], (y, x) => t[x][y]]) for (let y = 0; y < N; y++) { let run = 1, line = ''; for (let x = 0; x < N; x++) { line += +at(y, x); if (x) { if (at(y, x) === at(y, x - 1)) { if (++run === 5) bad += 3; else if (run > 5) bad++; } else run = 1; } } bad += 40 * (line.match(/(?=10111010000|00001011101)/g)?.length || 0); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += t[y][x]; if (y && x && t[y][x] === t[y - 1][x] && t[y][x] === t[y][x - 1] && t[y][x] === t[y - 1][x - 1]) bad += 3; }
    bad += Math.floor(Math.abs(dark / N / N - .5) * 20) * 10; if (bad < least) { least = bad; best = t; }
  });
  return best;
}
