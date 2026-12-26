# Build brief, for one batch

Make these birds match their research, with the smallest change that does it. Read `CLAUDE.md` (binding), your batch in `research/true-up-plan.md`, the birds' research, and the code by grep and line range. Work in the given worktree and branch.

1. **Look first.** Sheets of every behavior of every bird in the batch, on the current code (`npm run sheets -- notes/true-up/<batch>/before "<regex>" --all`, `--close` for a pose, `--flock` for an either-way behavior). Strike what already matches: it gets a check, not an edit.
2. **Shared code, then data.** Find the helper that nearly does it and extend that, on the nearest class all its users share. Then each bird is a few lines: numbers, fields, a small override. No copies, no checks on a species' name.
3. **Use what the scene has.** The plan says which object or food place serves each need. If it turns out not to work, try another existing one before adding anything. Anything new is plain, in the scene's style, there for as long as the scene is shown for that bird, and reported. Never make scenery come and go to get a behavior to work.
4. **Descriptions** say what this bird does, from the research. Never weaken one to fit the animation.
5. **A check for each claim** in `src/birds/claims.test.ts`. Make sure it fails on the old code: a check that passes when nothing happens is worth nothing. Measure new checks over 100 seeds.
6. **Look again.** After-sheets, opened full size. Ask what someone who knows birds but not your intention would think. Check that the behavior visibly happens, and that the first and last frame have the same scenery.
7. `npm run verify`, capped as `VITEST_MIN_FORKS=1 VITEST_MAX_FORKS=4`; while working, only the tests of your birds. Commit in small steps. Don't open the PR, don't sweep.

Good enough is right most of the time: leave rare, brief oddities, with their rate.

Reply in under 300 words: commits, each claim and whether you saw it on the sheet, helpers changed and who else uses them, anything new in a scene, approved birds changed, what you are unsure of. Write the final descriptions, one per line, to `notes/true-up/<batch>/CUES.md` for the reviewer.
