// Runs every test, in parts side by side, since vitest runs the tests of one file one after another: npm test.
// A part is a file and the test groups (top-level `describe`) it takes; the last part of each file takes all the groups
// not named above it, so a new group is never left out. Prints what failed, and the number of tests run.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const GROUPS = {
  'src/birds/birds.test.ts': ['flocks', 'auto mode', 'flock auto mode', 'simulation'],
  'src/birds/claims.test.ts': ['claim checks', 'Dabbling ducks', 'Gulls, tern and jaeger', 'Scratching sparrows'],
};
const parts = Object.entries(GROUPS).flatMap(([file, groups]) => [...groups.map((g) => [file, `^${g} `]), [file, `^(?!(${groups.join('|')}) )`]]);
const dir = mkdtempSync(join(tmpdir(), 'test-'));

const results = await Promise.all(parts.map(async ([file, only], i) => {
  const out = join(dir, `${i}.json`);
  const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', file, '-t', only, '--reporter=json', `--outputFile=${out}`], { stdio: 'ignore', env: { ...process.env, VITEST_MIN_FORKS: '1', VITEST_MAX_FORKS: '1' } });
  const code = await new Promise((done) => child.on('close', done));
  try {
    const { testResults } = JSON.parse(readFileSync(out, 'utf8'));
    return { code, broken: testResults.filter((f) => f.status === 'failed' && !f.assertionResults.length).map((f) => f.message), tests: testResults.flatMap((f) => f.assertionResults) };
  } catch {
    return { code: 1, broken: [`${file} ${only}: the run itself failed`], tests: [] };
  }
}));
rmSync(dir, { recursive: true, force: true });

const tests = results.flatMap((r) => r.tests);
const passed = tests.filter((t) => t.status === 'passed').length;
const failed = tests.filter((t) => t.status === 'failed');
for (const { fullName, failureMessages } of failed) console.log(`FAILED ${fullName}\n  ${failureMessages.join('\n  ')}`);
for (const why of results.flatMap((r) => r.broken)) console.log(`BROKEN ${why}`);
console.log(`${passed} passed, ${failed.length} failed`);
process.exit(failed.length || results.some((r) => r.code) ? 1 : 0);
