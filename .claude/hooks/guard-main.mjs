// While an unattended run is on (notes/true-up/RUNNING exists in the main checkout), blocks what only the owner does:
// merging a PR, pushing to main, force-pushing. Without that file it does nothing. A guard against slips, not a lock.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const { tool_name = '', tool_input = {}, cwd = process.cwd() } = JSON.parse(readFileSync(0, 'utf8'));
const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

let root;
try {
  // The main checkout, also from inside a worktree.
  root = dirname(resolve(cwd, git('rev-parse', '--git-common-dir')));
} catch {
  process.exit(0);
}
if (!existsSync(join(root, 'notes', 'true-up', 'RUNNING'))) process.exit(0);

const block = (why) => {
  console.error(`Blocked during an unattended run: ${why}. Leave it for the owner, and carry on with the next step.`);
  process.exit(2);
};

if (tool_name === 'mcp__ccd_pr__set_auto_merge') block('auto-merge');
const command = String(tool_input.command ?? '');
if (/\bgh(\.exe)?\s+pr\s+merge\b/.test(command) || /\bgh(\.exe)?\s+api\b[^|;&\n]*\/merges?\b/.test(command)) block('merging a pull request');
for (const [push] of command.matchAll(/\bgit(\.exe)?\b[^|;&\n]*\spush\b[^|;&\n]*/g)) {
  const args = push.slice(push.search(/\spush\b/) + 5).split(/\s+/).map((a) => a.replace(/["']/g, '')).filter(Boolean);
  if (args.some((a) => /^(--force(-with-lease)?(=.*)?|-[a-z]*f[a-z]*)$/.test(a) || a.startsWith('+'))) block('a force-push');
  const refs = args.filter((a) => !a.startsWith('-')).slice(1);
  if (refs.some((r) => /^(.*:)?(refs\/heads\/)?main$/.test(r)) || args.includes('--all') || args.includes('--mirror')) block('a push to main');
  // With no branch named, git pushes the one checked out.
  let on = '';
  try {
    on = git('branch', '--show-current');
  } catch {}
  if ((!refs.length || refs.includes('HEAD')) && on === 'main') block('a push to main');
}
