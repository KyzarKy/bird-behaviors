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

/** Head-down stretches of a flicker's ant probing: from the trace rows, runs where the bill is held down in the soil. */
function bouts(rows: Trace['rows']) {
  const out: { from: number; to: number }[] = [];
  let start = -1;
  rows.forEach((r, i) => {
    const down = r.state === 'ground' && r.head < -0.4;
    if (down && start < 0) start = i;
    if (!down && start >= 0) out.push({ from: start, to: i - 1 }), (start = -1);
  });
  if (start >= 0) out.push({ from: start, to: rows.length - 1 });
  // A jab's lift can dip just above the line for a frame: join runs less than 0.15 s apart at the same spot.
  return out.reduce<typeof out>((acc, b) => {
    const last = acc[acc.length - 1];
    if (last && rows[b.from].t - rows[last.to].t < 0.15 && rows[b.from].x === rows[last.to].x) last.to = b.to;
    else acc.push({ ...b });
    return acc;
  }, []);
}

/** Northern Flicker tongue reach in stage units: 2 in (0.0508 m) past the bill, to scale with the drawn body. */
const flickerTongueCap = (size: number) => (0.0508 / 0.31) * size;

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
  {
    species: 'Northern Flicker', scene: 'yard', behavior: 'forage',
    claim: 'Crouches low and flat while it hammers',
    check({ rows }) {
      // The middle of each bout: the first and last 0.2 s are the body settling in and getting up.
      const down = bouts(rows).flatMap((b) => rows.slice(b.from + 6, b.to - 5));
      expect(down.length, 'never hammers').toBeGreaterThan(30);
      expect(Math.min(...down.map((r) => r.crouch)), 'belly near the grass').toBeGreaterThanOrEqual(0.7);
      expect(Math.max(...down.map((r) => Math.abs(r.pitch))), 'body held flat').toBeLessThanOrEqual(0.1);
    },
  },
  {
    species: 'Northern Flicker', scene: 'yard', behavior: 'forage',
    claim: 'Hammers its bill into the soil in one spot, in bouts of rapid jabs at a changing rhythm',
    check({ rows }) {
      const bs = bouts(rows);
      expect(bs.length, 'several bouts').toBeGreaterThanOrEqual(4);
      const gaps: number[] = [];
      for (const b of bs) {
        const run = rows.slice(b.from, b.to + 1);
        const secs = run[run.length - 1].t - run[0].t;
        expect(secs, 'a bout lasts about 1-3 s').toBeGreaterThanOrEqual(0.9);
        expect(secs).toBeLessThanOrEqual(3.5);
        expect(new Set(run.map((r) => r.x)).size, 'in one spot').toBe(1);
        // Each jab lifts the head a little and drives it back: a peak in `head`.
        const peaks = run.filter((r, i) => i > 0 && i < run.length - 1 && r.head > run[i - 1].head && r.head >= run[i + 1].head).map((r) => r.t);
        expect(peaks.length / secs, 'rapid: at least 3 jabs a second').toBeGreaterThanOrEqual(3);
        peaks.slice(1).forEach((t, i) => gaps.push(t - peaks[i]));
      }
      expect(Math.max(...gaps) - Math.min(...gaps), 'the rhythm changes').toBeGreaterThanOrEqual(0.08);
    },
  },
  {
    species: 'Northern Flicker', scene: 'yard', behavior: 'forage',
    claim: 'Lifts its head now and then to look around (bill level, about 0.5-1 s)',
    check({ rows }) {
      const bs = bouts(rows);
      const ups = bs.slice(1).flatMap((b, i) => (rows[b.from].x === rows[bs[i].to].x ? [rows.slice(bs[i].to + 1, b.from)] : []));
      expect(ups.length, 'looks up between bouts at a spot').toBeGreaterThanOrEqual(2);
      for (const up of ups) {
        const level = up.filter((r) => Math.abs(r.head) < 0.1);
        const secs = level.length / 30;
        expect(secs, 'bill level about 0.5-1 s').toBeGreaterThanOrEqual(0.35);
        expect(secs).toBeLessThanOrEqual(1.1);
      }
    },
  },
  {
    species: 'Northern Flicker', scene: 'yard', behavior: 'forage',
    claim: 'A tongue that reaches two inches past the bill tip: now and then, between bouts while hopping, never while jabbing',
    check({ rows, size }) {
      const out = rows.filter((r) => r.tongue > 0);
      expect(out.length, 'the tongue shows').toBeGreaterThan(0);
      expect(Math.max(...out.map((r) => r.tongue)), 'never past 2 in').toBeLessThanOrEqual(flickerTongueCap(size) + 0.01);
      const inBout = bouts(rows).some((b) => rows.slice(b.from, b.to + 1).some((r) => r.tongue > 0));
      expect(inBout, 'never during a bout of jabs').toBe(false);
      expect(out.every((r) => r.state === 'ground' && r.head > -0.3 && r.beakOpen > 0), 'head up, bill open').toBe(true);
      // Blink-fast and rare: one flick (a run of frames) per run, each under a quarter second.
      const flicks = out.filter((r, i) => i === 0 || r.t - out[i - 1].t > 0.05).length;
      expect(flicks, 'occasional').toBeLessThanOrEqual(2);
      expect(out.length / 30 / flicks, 'blink-fast').toBeLessThanOrEqual(0.25);
      // Between bouts, while hopping: a hop (off the ground) within a second before the flick and after it.
      const t = out[0].t;
      const hop = (r: Trace['rows'][number]) => r.alt > 0.05;
      expect(rows.some((r) => hop(r) && r.t < t && r.t > t - 1), 'hops just before').toBe(true);
      expect(rows.some((r) => hop(r) && r.t > t && r.t < t + 1), 'hops just after').toBe(true);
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
