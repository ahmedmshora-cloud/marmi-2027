// A bird moved to another group: its old number stays empty and it carries the same number again, also when it later runs again. Usage: node tests/seats.js
const fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, '../admin/outcome.js'), 'utf8').replace(/^import .*$/m, 'const latin = String;');
import('data:text/javascript;base64,' + Buffer.from(src).toString('base64')).then(({ numberOf, withRepeats }) => {
  let failed = 0; const ok = (t, x) => { if (!x) failed++; console.log(x ? 'ok' : 'FAILED', t); }, seats = { 1: [1, 3, 4], 2: [1, 2, 2, 3] }, groups = [['a', 'c', 'd'], ['e', 'f', 'b', 'g'], ['h', 'i', 'j']];
  const numbers = groups.map((g, i) => g.map((_, j) => numberOf(seats, i + 1, j)).join()); ok(`numbers ${numbers.join(' / ')}`, numbers.join('/') === '1,3,4/1,2,2,3/1,2,3'); ok('a late bird goes on counting', numberOf(seats, 1, 3) === 5 && numberOf(undefined, 1, 3) === 4);
  const x = withRepeats(groups, { b: { s: 'ع', to: 3 }, c: { s: 'ع', to: 3 }, i: { s: 'ع', to: 2 } }, seats); ok(`turns ${x.groups.map(g => g.join()).join(' / ')}`, x.groups[2].join() === 'h,i,b@3,j,c@3' && x.groups[1].join() === 'e,f,b,i@2,g' && x.turns.get('c@3').turn === 3);
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
});
