---
name: true-up
description: Run a long, mostly unattended stretch of bird work in this repo - research, plan, build one batch at a time, independent review - until the usage limit or the work runs out.
disable-model-invocation: true
---

# True-up run

You are the orchestrator, and the owner wants sub-agents used as below. They are away: don't ask, decide by `CLAUDE.md` and the research, and list what only they can settle. Quality comes first, then using the quota. Never invent filler work to use it.

Read first: `CLAUDE.md`, `docs/behaviors.md`, and in the **main checkout's** `notes/` (gitignored, shared by all worktrees):
- `notes/plans/2-remaining-birds.md`: **the queue**, 26 batches in dependency order, with the owner's decisions.
- `notes/plans/1-shared-fixes.md`, `3-flocks-and-plumages.md`, `4-places-by-meaning.md`: shared work the batches build on. The turning (1 B) and places (4 A, B) come before more birds. Check in the code what is already done.
- `notes/true-up/STATE.md`, if it exists: resume from it instead of starting over.
- `research/animation-audit/ENGINE.md` and the audit files, by grep. Don't read the old logs in `notes/anim-audit/`.

## Start
1. `get_usage` (ccd_session_mgmt) for the weekly reset time and both limits. Keep the computer awake with ccd_host `request_keep_awake`, `until: session_idle`.
2. Create `notes/true-up/RUNNING` in the main checkout: it turns on the hook that blocks merges, pushes to main and force-pushes. If it is there already and `STATE.md` changed in the last 45 minutes, another run is alive: stop.
3. Work in `.claude/worktrees/true-up`, on a branch from `origin/main` (or from the top of this run's own stack). Link `node_modules` as a junction to `.claude/worktrees/deps/node_modules`; remove it with `cmd /c rmdir`, never `rm -rf`. The main checkout stays on main: the owner looks at it.
4. Keep `notes/true-up/STATE.md` current after every step: branch, PR, what is done, what is next, usage. A fresh session must be able to go on from it alone.

## Stage 1: research, all of it, before any app work
- Every bird left in the queue, and what plan 3 adds. One sub-agent per family with [research-brief.md](research-brief.md), several at once (they don't load the computer).
- Pages the agents can't fetch (All About Birds, Macaulay videos) you read in the built-in browser.
- **Done** means every behavior has a source for what the real bird does, or the line "no source found" after BirdWeb, Audubon, All About Birds and one search. Then move on: an obscure bird must not eat the night.
- Check a sample of each file against its sources yourself.
- One research PR, first in the stack, no app changes.

## Stage 2: the plan, its own PR
Write `research/true-up-plan.md`. It needs no approval; go on when the PR is up. In this order:
1. **What the scenes already have.** Every object, perch and food place in each scene, and who uses it.
2. **What the birds need,** from the research, mapped onto that list. Put alike needs together: one object or food place serves them all. (The yard has three leaf-litter patches that could have been one. Leave those; don't make a fourth.) Anything new says why nothing there works.
3. **Shared movements, poses and drawing:** each with the birds that use it, the class it belongs on, and the existing helper it extends. A movement only one bird has stays on that bird's class.
4. **The batches,** in order, with what each changes and what it leaves alone. A bird that already matches its research gets checks and no edits.

## Stage 3: build, one batch at a time
One writer at a time, in one chain of stacked PRs, a batch per PR (two if the shared part is big: helper first, birds second). For each:
1. A fresh sub-agent builds it from [build-brief.md](build-brief.md) and its part of the plan. Look at its sheets yourself before asking for reviews.
2. Two reviews at once: `bird-watcher` (sheets and descriptions only) and `stack-reviewer` (the PR). Run the 20-seed sweep meanwhile, on the commit under review.
3. Judge each finding on its evidence. Fix the ones that are real and matter, with the smallest fix; for the rest, a line in the PR on why not. A review with no findings is a normal result, and then this step is done. After a fix that changes how birds move or are drawn: a new sweep, and one more look from the reviewer who raised it. What is still open after that goes in the PR and in `STATE.md` under "For the owner".
4. Push and open the PR against the one below. At the top of its text: **New objects** (each with a picture and why nothing existing worked, or "none") and **Changes to birds already approved** (each with why, and before and after sheets, or "none").
5. After each family, `stack-reviewer` in stack mode on what is new since its last look, against everything below. Fixes go in a PR on top. This way the stack has always been reviewed, wherever the run ends.
6. Write the batch's cost in `STATE.md`.

When the queue is empty: plan 3's flocks and plumages for birds already done, then the engine fixes in `ROADMAP.md`.

## Usage and time
- Measured 12-22: a 5-hour window is 13-14% of the week, a bird took 10-12% of a window. The windows run out long before the week does.
- **Keep a reserve for the final review** in both limits and in time: 1.5 times what a whole-stack review plus its fixes last cost (until one is measured: 15% of a window and 60 minutes), and about 20 minutes for a sweep. Start the final review when either limit or the clock reaches it. Stopping near 99% of the week is fine.
- Otherwise stop only when the work has run out, or can't go on without the owner. Not because it is late, a batch is done, or this is a good place to report: a message without a tool call ends the turn, and nobody is there to restart it. Put status in `STATE.md` and go on in the same turn.
- At about 95% of a 5-hour window: commit, push, update `STATE.md`, then start a background command that waits until five minutes after the reset and end the turn. Its finishing wakes you.
- Context over 60%: hand the next batch to a fresh sub-agent with less in the brief, and rely on `STATE.md`.
- This computer has 16 GB. Put `VITEST_MIN_FORKS=1 VITEST_MAX_FORKS=2` in front of vitest, at most about 14 test processes and one sweep at a time.

## End
1. Final review of the whole stack: `stack-reviewer` in stack mode, `bird-watcher` on the newest sheets of birds changed since it last saw them, all tests, a 20-seed sweep of the top. Judge the findings as in stage 3, and say what is left.
2. Push unfinished work as a draft PR marked unfinished.
3. Delete `notes/true-up/RUNNING`, tick the batches off in the queue, update `STATE.md`.
4. Tell the owner, in plain words: what to look at first, new objects, changed approved birds, questions, what wasn't checked, and the usage. Say nothing is merged.
