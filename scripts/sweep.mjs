// Runs the simulated bird tests under N random seeds (default 20) and lists what failed under which seed.
// Usage: npm run sweep [-- N]. Each failing seed is rerun once to tell a repeatable failure from one that isn't.
// Under each failure is the check that failed, with the moment it happened where the test gives one: the second to
// skip to when replaying that SEED in the app's dev mode (devMode() in the browser console). Every run also records each
// failing test's last seconds to recordings/<SEED>/, to open in dev mode whatever the test (see src/birds/core/record.ts).
// A failure that doesn't repeat keeps the recording from its first run.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const n = Number(process.argv[2] ?? 20);
const dir = mkdtempSync(join(tmpdir(), 'sweep-'));

const run = (seed) => {
  const out = join(dir, `${seed}.json`);
  spawnSync('npx', ['vitest', 'run', 'src/birds/birds.test.ts', '--reporter=json', `--outputFile=${out}`], {
    env: { ...process.env, SEED: String(seed), RECORD: join('recordings', String(seed)) },
    shell: true,
    stdio: 'ignore',
  });
  try {
    const r = JSON.parse(readFileSync(out, 'utf8'));
    // Each failure's name, and the first line of what failed without the error type or the SEED, which is printed above.
    const why = (a) => (a.failureMessages?.[0] ?? '').split('\n')[0].replace(/^\w*Error: /, '').replace(/ \(reproduce with SEED=\d+\)/, '');
    return r.testResults.flatMap((f) => f.assertionResults.filter((a) => a.status === 'failed').map((a) => ({ name: a.fullName, why: why(a) })));
  } catch {
    return [{ name: '(the test run itself failed)', why: '' }];
  }
};

const failed = new Map();
for (let i = 0; i < n; i++) {
  const seed = 1 + Math.floor(Math.random() * 2147483645);
  const names = run(seed);
  console.log(`${i + 1}/${n} SEED=${seed}: ${names.length ? `${names.length} failed` : 'ok'}`);
  if (names.length) failed.set(seed, names);
}

if (!failed.size) {
  console.log(`\nAll ${n} seeds passed.`);
  process.exit(0);
}
console.log('');
for (const [seed, names] of failed) {
  const again = new Set(run(seed).map((f) => f.name));
  console.log(`SEED=${seed}  (recordings in recordings/${seed}/)`);
  for (const { name, why } of names) {
    console.log(`  ${again.has(name) ? 'repeats ' : 'once    '} ${name}`);
    if (why) console.log(`           ${why}`);
  }
}
console.log(`\n${failed.size} of ${n} seeds failed.`);
process.exit(1);
