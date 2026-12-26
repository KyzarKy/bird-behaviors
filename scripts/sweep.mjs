// Runs the simulated bird tests under N random seeds (default 20) and lists what failed under which seed.
// Usage: npm run sweep [-- N]. Seeds run a few at a time, each in a process of its own (SWEEP_JOBS, default 8: about 0.6 GB each). Each failing seed is rerun once to tell a repeatable failure from one that isn't.
// Under each failure is the check that failed, with the moment it happened where the test gives one: the second to
// skip to when replaying that SEED in the app's dev mode (devMode() in the browser console). Every run also records each
// failing test's last seconds to recordings/<SEED>/, to open in dev mode whatever the test (see src/birds/core/record.ts).
// A failure that doesn't repeat keeps the recording from its first run.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const n = Number(process.argv[2] ?? 20);
const dir = mkdtempSync(join(tmpdir(), 'sweep-'));

const run = async (seed) => {
  const out = join(dir, `${seed}.json`);
  rmSync(out, { force: true });
  const child = spawn('npx', ['vitest', 'run', 'src/birds/birds.test.ts', '--reporter=json', `--outputFile=${out}`], {
    env: { ...process.env, VITEST_MIN_FORKS: '1', VITEST_MAX_FORKS: '1', SEED: String(seed), RECORD: join('recordings', String(seed)) },
    shell: true,
    stdio: 'ignore',
  });
  await new Promise((done) => child.on('close', done));
  try {
    const r = JSON.parse(readFileSync(out, 'utf8'));
    // Each failure's name, and the first line of what failed without the error type or the SEED, which is printed above.
    const why = (a) => (a.failureMessages?.[0] ?? '').split('\n')[0].replace(/^\w*Error: /, '').replace(/ \(reproduce with SEED=\d+\)/, '');
    return r.testResults.flatMap((f) => f.assertionResults.filter((a) => a.status === 'failed').map((a) => ({ name: a.fullName, why: why(a) })));
  } catch {
    return [{ name: '(the test run itself failed)', why: '' }];
  }
};

/** Runs `work` on every item, a few at a time. */
const each = async (items, work) => {
  const left = [...items];
  await Promise.all(Array.from({ length: Number(process.env.SWEEP_JOBS ?? 8) }, async () => {
    while (left.length) await work(left.shift());
  }));
};

const failed = new Map();
let done = 0;
await each(Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 2147483645)), async (seed) => {
  const names = await run(seed);
  console.log(`${++done}/${n} SEED=${seed}: ${names.length ? `${names.length} failed` : 'ok'}`);
  if (names.length) failed.set(seed, names);
});

if (!failed.size) {
  console.log(`\nAll ${n} seeds passed.`);
  process.exit(0);
}
console.log('');
const second = new Map();
await each(failed.keys(), async (seed) => second.set(seed, new Set((await run(seed)).map((f) => f.name))));
for (const [seed, names] of failed) {
  const again = second.get(seed);
  console.log(`SEED=${seed}  (recordings in recordings/${seed}/)`);
  for (const { name, why } of names) {
    console.log(`  ${again.has(name) ? 'repeats ' : 'once    '} ${name}`);
    if (why) console.log(`           ${why}`);
  }
}
console.log(`\n${failed.size} of ${n} seeds failed.`);
process.exit(1);
