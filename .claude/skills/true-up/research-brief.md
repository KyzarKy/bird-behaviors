# Research brief, for one family

Find out how these birds really look and move, so the app can match them. Write only `research/birds/<family>.md`; change nothing else. Read `CLAUDE.md`'s rules on research and descriptions, and the family's file if there is one: don't look things up twice.

**For each bird**
1. **Flight a watcher sees:** flap and glide pattern, wingbeats, how the wings are held (flat, V, bowed), height, path, takeoff and landing.
2. **Every behavior the app gives it,** its own and those inherited (`behaviorsOf`, the class tables in `src/birds/taxonomy/`): posture, rhythm, order of steps, how long, how high, where, which other birds take part. Is our label and description right, wrong or incomplete, claim by claim? A description that only tells of other species is incomplete.
3. **What it feeds on and in what setting,** in terms the scenes can use: leaf litter, open ground, bark, twig tips, shallows, a school at the surface. These are matched against what the scenes already have.
4. **Flock:** whether it has one, typical size, spacing. **Plumage:** a male and female difference a watcher could see.

**Sources.** BirdWeb, the Audubon guide, state agencies, open papers, Birds of the World summaries. All About Birds can't be fetched: list the page and the open question under "For the browser". Wikipedia only leads to a source.
- Every fact has its source and page. Never fill a gap from memory: write "no source found".
- Mark what you only saw in a search excerpt as `[key-snippet]`. It is a lead, not a source.
- **Seasons are settled** (`CLAUDE.md`, "Only the odds change with the season"). Note when a bird flocks or displays, for its field note. Never list it as an open question; a flock in winter only is a flock.
- Numbers as the source gives them, with units.

**Stop** when each behavior has a source or "no source found" after BirdWeb, Audubon and one search. Don't chase.

**Format**, condensed, facts not prose:
```
# <Family> (<Scientific>)
Last researched: <date>
## <Bird> (<Scientific>)
### Flight
### <Behavior label> (`<key>`)
Description now: "<text>"
- <fact> [key]
- Verdict: right | wrong | incomplete, and why
- Proposed wording, if needed: "<plain, present tense, about this bird>"
### Setting, flock, plumage
### For the browser
## Sources
```
Reply in under 200 words: birds covered, how many descriptions hold up and which don't, any movements these birds have in common, and what stays open. If our descriptions are right, say so: that is as useful as a correction.
