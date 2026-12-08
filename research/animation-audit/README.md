# Animation audit (roadmap item 2), December 2026

Does each behavior's animation show what its label and description say? Each distinct (class, method, description) was
split into claims a viewer could see, then graded against contact sheets and their traces (`npm run sheets -- <dir>
"<Common name> <scene> <key>" --all`, seed 1).

- `pilot.md`, `A.md` … `J.md`: one section per unit, with claims, grades, evidence, a fix sketch, rules questions
  and recurring mechanisms. About 300 units; 41 match fully.
- `ENGINE.md`: the plan built from them. It covers shared fixes with every known caller, the owner's decisions and
  the order of work.

Grades: ✅ shown · 🟡 partly · ❌ missing · ⛔ contradicted (the animation shows the opposite) · — nothing to see.
The sheets themselves are not kept. Rerun the command (same seed) to see one. Line numbers in fix sketches were
read in December 2026, so recheck them before use.
