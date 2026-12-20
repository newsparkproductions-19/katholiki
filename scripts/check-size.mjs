// Fails the build if the finished app (dist/) is larger than the 20 MB storage limit.
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LIMIT = 20 * 1024 * 1024;
const dir = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function walk(d) {
  let total = 0;
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    const s = statSync(p);
    total += s.isDirectory() ? walk(p) : s.size;
  }
  return total;
}

const total = walk(decodeURIComponent(dir));
const mb = (n) => (n / 1024 / 1024).toFixed(2) + ' MB';
console.log(`KATHOLIKI size: ${mb(total)} of ${mb(LIMIT)} (${((total / LIMIT) * 100).toFixed(1)}%)`);
writeFileSync(join(decodeURIComponent(dir), 'size.json'), JSON.stringify({ bytes: total, limit: LIMIT }));
if (total > LIMIT) {
  console.error('Too big: the app must stay under 20 MB.');
  process.exit(1);
}
