import { describe, expect, it } from 'vitest';
import { Flock } from './core/Flock';
import { behaviorsOf } from './core/reflect';
import { seededRandom, withRandom } from './core/seed';
import { runTraced, type BirdTrace } from './core/trace';
import type { HabitatId } from './core/traits';
import { HABITATS, World } from './core/World';
import { SPECIES } from './taxonomy';

/**
 * Claim checks: what a behavior's description says a viewer sees, checked against the same trace the contact sheets
 * write (`npm run sheets`). Each claim fixed to match its description (roadmap item 2) gets a row here, so a later
 * engine change can't quietly undo a field mark. The research behind each claim is in `research/birds/`.
 */
interface Trace extends BirdTrace {
  size: number;
  /** Every bird of a flock behavior; one for a solo behavior. */
  birds: BirdTrace[];
}

interface Claim {
  species: string;
  scene: HabitatId;
  behavior: string;
  /** In the description's words. */
  claim: string;
  check(trace: Trace): void;
}

/**
 * Runs a behavior the way `npm run sheets` does with `--seed=<seed>`, so a failing check can be looked at on its sheet.
 * A solo run is the same step for step. A flock run drifts apart after a few seconds: Node and the browser's engine
 * round `Math.atan2` differently in the last bit, and 15 interacting birds grow that until a check flips (a berry free
 * or not). So check a flock claim on its own trace, not by matching the sheet.
 */
export function traceBehavior(species: string, scene: HabitatId, key: string, seed = 1): Trace {
  return withRandom(seededRandom(seed), () => {
    const cls = SPECIES.find((c) => c.taxon.common === species);
    if (!cls) throw new Error(`no species ${species}`);
    const spec = behaviorsOf(cls).find((b) => b.key === key)?.spec;
    if (!spec) throw new Error(`${species} has no behavior ${key}`);
    const bird = new cls(new World(HABITATS[scene]));
    // The same steps, in the same order, as the sheets tool, so the same seed draws the same run.
    if (bird.missing(key)) throw new Error(`${species} can't ${key} in the ${scene}`);
    const flock = spec.flock ? new Flock(bird) : null;
    flock?.grow();
    bird.update(1 / 60);
    const { traces } = runTraced(bird, key, { flock });
    return { size: bird.size, ...traces[0], birds: traces };
  });
}

/** Seeds every claim is checked on: a description holds every time the behavior runs, not on one lucky run. */
const SEEDS = [1, 2, 3];

const CLAIMS: Claim[] = [
  {
    species: 'Hermit Thrush', scene: 'yard', behavior: 'tailRaise',
    claim: 'The tail jerks up, then sinks back slowly over a couple of seconds',
    check({ rows }) {
      const peak = rows.findIndex((r) => r.tailAngle > 0.7);
      expect(peak, 'tail never raised').toBeGreaterThan(-1);
      let start = peak;
      while (start > 0 && rows[start - 1].tailAngle >= 0.2) start--;
      expect(rows[peak].t - rows[Math.max(0, start - 1)].t, 'the raise takes over 0.25 s').toBeLessThanOrEqual(0.25);
      // Sinking starts when the tail leaves the top of its raise and ends when it is nearly down.
      const end = rows.findIndex((r, i) => i > peak && r.tailAngle < 0.1);
      expect(end, 'tail never sinks back').toBeGreaterThan(-1);
      const max = Math.max(...rows.slice(peak, end).map((r) => r.tailAngle));
      let top = end;
      while (rows[top].tailAngle < max - 0.03) top--;
      expect(rows[end].t - rows[top].t, 'sinks back in under 1.2 s').toBeGreaterThanOrEqual(1.2);
    },
  },
];

describe('claim checks', () => {
  for (const c of CLAIMS)
    for (const seed of SEEDS)
      it(`${c.species} (${c.scene}) ${c.behavior}, seed ${seed}: ${c.claim}`, () => {
        c.check(traceBehavior(c.species, c.scene, c.behavior, seed));
      });
});

describe('trace', () => {
  it('records every 1/30 s, every bird of a flock, and the state changes of a dive', () => {
    const tr = traceBehavior('Brown Pelican', 'beach', 'forage');
    expect(tr.rows[1].t - tr.rows[0].t).toBeCloseTo(1 / 30, 2);
    expect(tr.events.some((e) => e.from === 'air' && e.to === 'under')).toBe(true);
    const flock = traceBehavior('Cedar Waxwing', 'yard', 'feedTogether');
    expect(flock.birds.length).toBeGreaterThan(1);
    expect(flock.birds.every((b) => b.rows.length === flock.rows.length)).toBe(true);
  });
});
