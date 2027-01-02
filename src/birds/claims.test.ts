import { describe, expect, it } from 'vitest';
import { Bird, MIN_GAP, drawLength } from './core/Bird';
import { Flock } from './core/Flock';
import { behaviorsOf } from './core/reflect';
import { seededRandom, withRandom } from './core/seed';
import { MotionWatch } from './core/motion';
import { runTraced, type BirdTrace } from './core/trace';
import { HELD_FISH, type HabitatId, type Look, type Script, type Variant, type Vec } from './core/traits';
import { BOUGH_BEND, flockSpots, HABITATS, peekSpot, STAGE, World, type Trunk } from './core/World';
import { CONE_TWIG, FOOD_SITES, FOODS, GALL_TOP, GRASS_DEPTH, REEF, reefTop, SEED_ROWS, STAND, WELL } from './core/food';
import { SPECIES } from './taxonomy';
import { inScene } from '../ui/season';
import { drawBird, drawBirds } from '../render/drawBird';
import { AmericanRobin } from './taxonomy/passeriformes';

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
  /** Left out: the adult (male). */
  variant?: Variant;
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
export function traceBehavior(species: string, scene: HabitatId, key: string, seed = 1, variant: Variant = 'adult'): Trace {
  return withRandom(seededRandom(seed), () => {
    const cls = SPECIES.find((c) => c.taxon.common === species);
    if (!cls) throw new Error(`no species ${species}`);
    const spec = behaviorsOf(cls).find((b) => b.key === key)?.spec;
    if (!spec) throw new Error(`${species} has no behavior ${key}`);
    const bird = new cls(new World(HABITATS[scene]), true, variant);
    // The same steps, in the same order, as the sheets tool, so the same seed draws the same run.
    if (bird.missing(key)) throw new Error(`${species} can't ${key} in the ${scene}`);
    const flock = spec.flock === true ? new Flock(bird) : null;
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

type Row = Trace['rows'][number];

/** The rows a merganser swims with its eyes under water: the middle of the head below the surface, the bill pointing on ahead. */
function snorkeling(species: string, rows: Row[]) {
  const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach));
  bird.pos = { x: 80, y: 0 };
  return rows.filter((r) => {
    if (r.state !== 'afloat' || r.bill[1] >= 0) return false;
    Object.assign(bird.pose, { neck: r.neck, neckExt: r.neckExt, head: r.head, pitch: r.pitch });
    return bird.headPoint().y < 0;
  });
}
const span = (xs: number[]) => Math.max(...xs) - Math.min(...xs);

/** The moments a whole flock is in the air over the scene, one way, in a V (two arms, one stepping up behind the lead and one down) or in one line, each bird behind the one before. */
function formations(birds: BirdTrace[], over = 9) {
  const all = birds[0].rows.map((_, i) => birds.map((b) => b.rows[i]));
  // Not the ones dropping out of it to land.
  const aloft = all.filter((now) => now.every((r) => r.state === 'air' && r.alt > over && r.facing === now[0].facing && r.x > 0 && r.x < 100));
  const shape = (now: Row[]) => {
    const dir = now[0].facing;
    const order = [...now].sort((a, b) => (b.x - a.x) * dir);
    const gaps = order.slice(1).map((r, i) => (order[i].x - r.x) * dir);
    const above = order.slice(1).filter((r) => r.alt > order[0].alt + 1), below = order.slice(1).filter((r) => r.alt < order[0].alt - 1);
    const steps = (arm: Row[]) => arm.every((r, i) => !i || Math.abs(r.alt - order[0].alt) > Math.abs(arm[i - 1].alt - order[0].alt));
    const half = Math.floor((now.length - 1) / 2);
    if (above.length >= half && below.length >= half && steps(above) && steps(below)) return 'V';
    // One line: evenly spaced, no two abreast, and no big step in height from one to the next.
    if (Math.min(...gaps) > 0.6 * Math.max(...gaps) && order.slice(1).every((r, i) => Math.abs(r.alt - order[i].alt) < 5)) return 'line';
    return null;
  };
  return { V: aloft.filter((now) => shape(now) === 'V'), line: aloft.filter((now) => shape(now) === 'line') };
}

/**
 * How a flock flies off in formation and comes back: over the scene no two birds travel on one spot, none goes back the way it came once it is on its way in, and they land in the order they flew in.
 */
function checkFormationFlight(birds: BirdTrace[], size: number, seconds: { V?: number; line?: number }, over = 9) {
  const shapes = formations(birds, over);
  for (const [shape, least] of Object.entries(seconds) as ['V' | 'line', number][]) expect(shapes[shape].length / 30, `seconds in a ${shape}`).toBeGreaterThan(least);
  const n = birds[0].rows.length;
  const now = (i: number) => birds.map((b) => b.rows[i]);
  const inSight = (r: Row) => r.x > 0 && r.x < 100;
  const formed = [...shapes.V, ...shapes.line];
  // Two may cross in the air (one lifting off behind another climbs past it), but not travel on one spot.
  for (const [i, a] of birds.entries())
    for (const b of birds.slice(i + 1)) {
      let run = 0;
      a.rows.forEach((p, k) => {
        const q = b.rows[k];
        run = p.state === 'air' && q.state === 'air' && inSight(p) && Math.hypot(p.x - q.x, p.alt - q.alt) < MIN_GAP * size ? run + 1 : 0;
        if (run > 30) expect.fail(`two birds on one spot for a second at ${p.t} s`);
      });
    }
  // In from out of sight for the last time.
  let back = n - 1;
  while (back > 0 && now(back).some(inSight)) back--;
  expect(back, 'all out of sight at once').toBeGreaterThan(0);
  const dir = now(n - 1)[0].x > now(back)[0].x ? 1 : -1;
  const order = (rows: Row[]) => rows.map((r, i) => ({ x: r.x * dir, i })).sort((a, b) => b.x - a.x).map((r) => r.i);
  for (const b of birds) {
    const way = b.rows.slice(back);
    expect(way.at(-1)!.state, 'down again').not.toBe('air');
    let far = -Infinity;
    for (const r of way) {
      far = Math.max(far, r.x * dir);
      expect((far - r.x * dir) / size, `${r.t}: back the way it came, body lengths`).toBeLessThan(0.15);
      if (r.state === 'air' && inSight(r)) expect(r.facing, `${r.t}: turned round`).toBe(dir);
    }
  }
  // The arms of a V are side by side: only a bird clearly behind another has to land behind it.
  const last = formed.at(-1)!;
  const places = order(now(n - 1));
  last.forEach((p, i) => last.forEach((q, j) => (p.x - q.x) * dir > 0.3 * size && expect(places.indexOf(i), 'lands ahead of the ones behind it').toBeLessThan(places.indexOf(j))));
  checkSmooth(birds);
  checkPace(birds, formed);
  return shapes;
}

/**
 * Nobody stalls: from a second after it lifts off to a second before it lands, each keeps up about half the pace of the
 * formation at least, but within 0.7 s of turning round, when it flies toward us or away.
 */
function checkPace(birds: BirdTrace[], formed: Row[][]) {
  const inSight = (r: Row) => r.x > 0 && r.x < 100;
  const pace = formed.flat().map((r) => r.speed).sort((a, b) => a - b)[formed.flat().length >> 1];
  for (const b of birds) {
    const up = b.rows.filter((r) => r.state === 'air');
    const turns = up.filter((r, i) => i && r.facing !== up[i - 1].facing);
    for (const r of up) if (inSight(r) && !turns.some((q) => Math.abs(q.t - r.t) < 0.7) && r.t > up[0].t + 1 && r.t < up.at(-1)!.t - 1) expect(r.speed, `${r.t}: as slow as this`).toBeGreaterThan(0.45 * pace);
  }
}

/** Before it lifts off, each bird of a flock moves its head from under `low` to over `high` and back again, over and over, faster at the end than at the start. */
function checkSignal(birds: BirdTrace[], of: (r: Row) => number, low: number, high: number) {
  for (const b of birds) {
    const run = b.rows.findIndex((r) => r.wings === 'open' && r.stride !== 0);
    let up = false;
    const beats: number[] = [];
    b.rows.slice(0, run).forEach((r) => {
      if (!up && of(r) > high) beats.push(r.t), (up = true);
      if (of(r) < low) up = false;
    });
    expect(beats.length, 'times').toBeGreaterThanOrEqual(4);
    const gaps = beats.slice(1).map((t, i) => t - beats[i]);
    expect(Math.min(...gaps.slice(-3)), 'faster').toBeLessThan(0.8 * gaps[0]);
  }
}

/** They run, wings beating, and lift off one behind another where the one before did. */
function checkQueue(birds: BirdTrace[], size: number) {
  const runs = birds.map((b) => {
    const lift = b.events.find((e) => e.to === 'air')!;
    const rows = b.rows.filter((r) => r.t < lift.t && r.t > lift.t - 6 && r.wings === 'open' && r.state !== 'air');
    return { t: lift.t, x: lift.x, far: span(rows.map((r) => r.x)) / size, strides: rock(rows.map((r) => r.stride), 0.5) };
  }).sort((a, b) => a.t - b.t);
  for (const [i, r] of runs.entries()) {
    expect(r.far, 'body lengths run').toBeGreaterThan(0.5);
    expect(r.strides, 'steps').toBeGreaterThanOrEqual(3);
    if (i) expect(r.t - runs[i - 1].t, 'one behind another, seconds').toBeGreaterThan(0.2);
    expect(Math.abs(r.x - runs[0].x) / size, 'from the same spot').toBeLessThan(0.3);
  }
}

/** Digging in the shallows: on its feet, bill down on the bottom and working in it, mud rising round it, then up with what it dug out. Returns the bouts, each to the moment it comes away. */
function digs(rows: Row[], size: number) {
  const water = HABITATS.beach.water!.from;
  const standing = (r: Row) => r.state === 'wading' || r.state === 'ground';
  const got = rows.flatMap((r, i) => (i && r.carry === 'weed' && rows[i - 1].carry !== 'weed' && standing(r) ? [i] : []));
  return got.map((i) => {
    const dig = rows.slice(i - 60, i + 1).filter((r) => r.head < -0.8);
    const floor = (x: number) => -Math.max(0, x - water) * 0.3;
    expect(rows[i].bill[0], 'in the water').toBeGreaterThan(water);
    expect(Math.abs(rows[i].bill[1] - floor(rows[i].bill[0])), 'bill at the bottom').toBeLessThan(0.45);
    expect(rock(dig.map((r, j) => (j ? r.head - dig[j - 1].head : 0)), 0.01), 'jabs up and down').toBeGreaterThanOrEqual(4);
    expect(dig.filter((r) => r.mud > 0).length / dig.length, 'mud in the water').toBeGreaterThan(0.6);
    const pull = rows.slice(i, i + 25);
    expect(Math.max(...pull.map((r) => r.pitch)) - rows[i].pitch, 'pulls').toBeGreaterThan(0.15);
    expect(rows.slice(i, i + 40).some((r) => r.carry === 'weed' && r.bill[1] > 0.3 * size), 'comes up with it').toBe(true);
    return rows[i];
  });
}

/**
 * From when the flock is feeding to the end, some birds are looking round with the neck stretched up for at least `always` of the
 * time, their share of the flock on average between `share[0]` and `share[1]` (returned), each takes a turn, and the rest feed.
 */
function checkLookouts(birds: BirdTrace[], always: number, share: [number, number]) {
  const looks = (r: Row) => r.state !== 'air' && r.neck > 1.4 && r.neckExt > 1.3;
  const from = Math.max(...birds.map((b) => b.rows.findIndex(looks)).map((i, _, all) => (i === Math.min(...all) ? i : 0)));
  const during = birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).slice(from);
  expect(during.filter((now) => now.some(looks)).length / during.length, 'someone watching').toBeGreaterThan(always);
  const mean = during.reduce((s, now) => s + now.filter(looks).length, 0) / during.length / birds.length;
  expect(mean, 'heads up').toBeGreaterThan(share[0]);
  expect(mean, 'heads up').toBeLessThan(share[1]);
  for (const b of birds) {
    expect(b.rows.filter(looks).length / 30, 'every bird watches').toBeGreaterThan(1.5);
    expect(b.rows.some((r) => r.state !== 'air' && r.neck < -0.4), 'and feeds').toBe(true);
  }
  return mean;
}

/** From `from` to `to`, someone in the flock is nearly always calling, bill opening, and most of the birds call. */
function checkCalling(birds: BirdTrace[], from: number, to: number) {
  const during = birds.map((b) => b.rows.filter((r) => r.t >= from && r.t <= to));
  expect(during[0].filter((_, i) => during.some((rows) => rows[i].speech)).length / during[0].length, 'someone calling').toBeGreaterThan(0.85);
  expect(during.filter((rows) => rows.some((r) => r.speech && r.beakOpen > 0.5)).length / birds.length, 'birds that call').toBeGreaterThan(0.6);
}

/** The longest the sky is empty from `from` to `to`, seconds: every bird of the flock out past the edge. */
function emptySky(birds: BirdTrace[], from: number, to: number) {
  let run = 0, longest = 0;
  birds[0].rows.forEach((r, i) => {
    run = r.t >= from && r.t <= to && birds.every((b) => b.rows[i].x < -1 || b.rows[i].x > 101) ? run + 1 : 0;
    longest = Math.max(longest, run);
  });
  return longest / 30;
}

/** Over the scene, no bird of a flight jumps, or flies backward. */
function checkSmooth(birds: BirdTrace[]) {
  for (const b of birds)
    b.rows.forEach((r, i) => {
      const was = b.rows[i - 1];
      if (!was || r.state !== 'air' || was.state !== 'air' || [r, was].some((q) => q.x < -8 || q.x > 108)) return;
      expect(Math.hypot(r.x - was.x, r.alt - was.alt), `a step at ${r.t} s`).toBeLessThan(2.5);
      expect((r.x - was.x) * r.facing, `backward at ${r.t} s`).toBeGreaterThan(-0.3);
    });
}

/** How many times `v` swings past `by` to one side, then the other. */
const rock = (v: number[], by: number) => v.filter((q) => Math.abs(q) > by).map(Math.sign).filter((s, i, a) => i > 0 && s !== a[i - 1]).length;

/** A harrier's hunt (Circus.quarter): the search on the wing, the hover (tail fanned), the drop and the landing. */
function harrierHunt(rows: Row[]) {
  const air = rows.filter((r) => r.state === 'air');
  const from = air.findIndex((r) => r.tailFan === 1);
  const to = air.map((r) => r.tailFan).lastIndexOf(1);
  const drop = air.slice(to + 1);
  return { search: air.slice(0, from), hover: air.slice(from, to + 1), drop, land: rows[rows.indexOf(drop[drop.length - 1]) + 1] };
}

/** A Belted Kingfisher's dive ends at the fish: it is there when the bill arrives, taken at once, and carried off facing the way it flies. */
function checkSeized(rows: Row[]) {
  const wet = rows.findIndex((r) => r.state === 'under');
  const took = rows.findIndex((r) => r.carry === 'fish');
  expect(rows[took].t - rows[wet].t, 'seconds from entry to catch').toBeLessThan(0.6);
  const [px, py] = rows[wet].prey!, [bx, by] = rows[took].bill;
  expect(Math.hypot(px - bx, py - by), 'the fish waits where the bill comes').toBeLessThan(0.7);
  const leaving = rows.slice(took).filter((r, i, all) => i && r.state === 'air' && (r.x - all[i - 1].x) * r.facing < -0.05);
  expect(leaving.length, 'frames flying backward').toBe(0);
}

/** A Belted Kingfisher's catch, back on the perch: whacked on the wood, flipped, swallowed head first. */
function checkFishEaten({ rows, size }: Trace) {
  const back = rows.slice(rows.map((r) => r.state).lastIndexOf('air') + 1);
  const post = back[0];
  // The blows: the head swung over from one side to the other, the bill coming down onto the top of the post.
  const down = (r: Row) => r.headTurn > 2 && Math.abs(r.bill[0] - post.x) < 0.2 * size && Math.abs(r.bill[1] - post.y) < 0.15 * size;
  const blows = back.filter((r, i) => i && down(r) && !down(back[i - 1]));
  expect(blows.length, 'blows on the wood').toBeGreaterThanOrEqual(4);
  expect(blows.every((r) => r.carry === 'fish')).toBe(true);
  const tossed = back.findIndex((r) => r.leaping > 0);
  expect(back[tossed].t, 'then flips it').toBeGreaterThan(blows[blows.length - 1].t);
  expect(back[tossed].carry, 'out of the bill').toBeNull();
  const gulp = back.slice(tossed).filter((r) => r.carry === 'fish' && r.swallow > 0);
  expect(gulp.length / 30, 'head first, bill up, going down').toBeGreaterThan(0.5);
  expect(gulp.every((r) => r.head > 0.9)).toBe(true);
  expect(Math.max(...gulp.map((r) => r.swallow))).toBeGreaterThan(0.9);
  expect(back[back.length - 1].carry).toBeNull();
}

/** The longest any two of these birds, both down, are drawn closer than `gap` body lengths, in seconds. */
function mergedFor(birds: { x: number; y: number; down: boolean }[][], size: number, gap = MIN_GAP - 0.01) {
  let longest = 0;
  birds.forEach((p, i) =>
    birds.slice(i + 1).forEach((q) => {
      let run = 0;
      p.forEach((r, k) => {
        const o = q[k];
        run = o && r.down && o.down && Math.hypot(r.x - o.x, r.y - o.y) / size < gap ? run + 1 : 0;
        longest = Math.max(longest, run);
      });
    }),
  );
  return longest / 30;
}

/** A Rock Pigeon's wing clap: the wings meeting over the back on at least `n` beats, and the sound of it. */
const claps = (rows: Row[], n: number) => {
  const up = (r: Row) => r.state === 'air' && r.flap > 1.25;
  expect(rows.filter((r, i) => up(r) && !(i && up(rows[i - 1]))).length, 'wings meet over the back, beats').toBeGreaterThanOrEqual(n);
  expect(rows.filter((r) => r.speech?.startsWith('clap')).length, 'heard').toBeGreaterThan(10);
};

/** A Mourning Dove's wing whistle: a sound of its wings, not its voice. */
const whistles = (rows: Row[]) => {
  const heard = rows.filter((r) => r.speech === 'whistling\u00a0wings');
  expect(heard.length, 'the wings whistle').toBeGreaterThan(10);
  expect(Math.max(...heard.map((r) => r.beakOpen)), 'with the bill shut').toBe(0);
  expect(heard.some((r) => r.state === 'air'), 'as it flies up').toBe(true);
};

/**
 * An oystercatcher's mussel, from its trace: where the shell it opened lies (the first piece gone), when it opened,
 * the blows before that (each a drop of the bill tip onto the shell from at least `rise` higher, within 0.15 s), and
 * whether it hammered (eight blows or more) or stabbed.
 */
function mussel(rows: Row[], rise = 1) {
  // The shell opened in these rows: the first piece gone that wasn't gone at their start.
  const was = new Set(rows[0].gone.map(([x, y]) => `${x},${y}`));
  const open = rows.findIndex((r) => r.gone.some(([x, y]) => !was.has(`${x},${y}`)));
  expect(open, 'opens a mussel').toBeGreaterThan(0);
  const [sx, sy] = rows[open].gone.find(([x, y]) => !was.has(`${x},${y}`))!;
  const at = (r: Row) => Math.hypot(r.bill[0] - sx, r.bill[1] - sy) < 0.8;
  const blows: number[] = [];
  for (let i = 5; i < open; i++)
    if (at(rows[i]) && !at(rows[i - 1]) && rows.slice(i - 5, i).some((q) => q.bill[1] - rows[i].bill[1] >= rise)) blows.push(i);
  return { open, sx, sy, at, blows, hammer: blows.length >= 8 };
}

/**
 * An oystercatcher's run split into its two mussels (owner decision 10: two a run): the second starts when, after the
 * first is open and eaten, it is back on the bed looking (walking, head forward and bill angled down).
 */
function twoMussels(rows: Row[]): Row[][] {
  const first = mussel(rows).open;
  const next = rows.findIndex((r, i) => i > first + 60 && r.state === 'ground' && r.speed > 0.3 && r.head <= -0.5 && r.head >= -1.1);
  expect(next, 'goes on to a second mussel').toBeGreaterThan(0);
  return [rows.slice(0, next), rows.slice(next - 1)];
}

/** One mussel of the Black Oystercatcher forage claim, on that mussel's rows. */
function checkMussel(rows: Row[], size: number) {
    const { open, sx, at, blows, hammer } = mussel(rows);
    expect(blows.length, 'a blow onto the shell').toBeGreaterThanOrEqual(1);
    const first = blows[0];
    // Looking: on foot over the bed before the first blow, head forward and bill angled down, ready.
    const search = rows.slice(0, first).filter((r) => r.state === 'ground' && r.speed > 0.3 && r.head <= -0.5 && r.head >= -1.1);
    expect(search.length / 30, 'walks the bed, bill ready, seconds').toBeGreaterThanOrEqual(0.5);
    // The blow is sharp: from well above the shell down onto it in no more than 0.15 s.
    expect(rows.slice(first - 5, first).some((q) => q.bill[1] - rows[first].bill[1] >= 1), 'a sharp blow').toBe(true);
    if (hammer) {
      // Blow after blow, the bill drawn back by at least a fifth of a body length each time, chips flying.
      expect(blows.length, 'hammers').toBeGreaterThanOrEqual(8);
      const lifts = blows.map((i) => Math.max(...rows.slice(i - 5, i).map((q) => q.bill[1])) - rows[i].bill[1]);
      expect(Math.min(...lifts), 'hard blows, the bill drawn well back').toBeGreaterThanOrEqual(size / 5);
      expect(rows.slice(first, open + 1).some((r) => r.chipsDown > 0), 'shell chips').toBe(true);
    } else {
      // A few fast jabs: the bill jerked up and driven in again, three times or more within a second, ending deeper.
      const after = rows.slice(first, first + 30);
      const jabs = peaks(after, (r) => r.bill[1], 0.2);
      expect(jabs.length, 'a few fast jabs').toBeGreaterThanOrEqual(3);
      const lastJab = first + jabs.at(-1)!;
      const settled = rows.slice(lastJab).find((r) => Math.abs(r.bill[1] - Math.min(...rows.slice(lastJab, lastJab + 8).map((q) => q.bill[1]))) < 0.01)!;
      expect(settled.bill[1], 'deeper in than the first blow').toBeLessThan(rows[first].bill[1] - 0.15);
      // The lever: the bill tip held in the shell while the head rocks to and fro, or while it steps round it.
      const lever = rows.slice(rows.indexOf(settled), open);
      expect(lever.length / 30, 'levers, seconds').toBeGreaterThanOrEqual(0.8);
      const still = Math.max(...lever.map((r) => Math.hypot(r.bill[0] - settled.bill[0], r.bill[1] - settled.bill[1])));
      expect(still, 'bill held in the shell').toBeLessThan(0.15);
      const rocks = peaks(lever, (r) => r.head, 0.15).length;
      const walked = Math.abs(lever.at(-1)!.x - lever[0].x) >= 0.5 && lever.some((r) => Math.abs(r.stride) > 0.3);
      expect(rocks >= 3 || walked, 'twists its head or walks round the shell').toBe(true);
    }
    // Snips: the bill opening and closing at the open shell, three times or more.
    const eat = rows.slice(open, open + 60);
    expect(peaks(eat.filter(at), (r) => r.beakOpen, 0.15).length, 'snips out the meat').toBeGreaterThanOrEqual(3);
    // The empty shell stays where it was, and the bird walks off from it.
    expect(rows.slice(open, -1).every((r) => r.gone.some(([x]) => x === sx)), 'shell left lying, until the behavior ends').toBe(true);
    expect(Math.abs(rows.at(-1)!.x - sx), 'walks away from the shell').toBeGreaterThan(Math.abs(rows[open].x - sx) + 0.5 * size);
}

/** Indexes of the local peaks of `v` over `rows` that stand at least `by` above the dips on either side. */
function peaks(rows: Row[], v: (r: Row) => number, by: number): number[] {
  const out: number[] = [];
  let low = Infinity, best = -1;
  rows.forEach((r, i) => {
    const x = v(r);
    if (best < 0) {
      low = Math.min(low, x);
      if (x - low >= by) best = i;
    } else if (x > v(rows[best])) best = i;
    else if (v(rows[best]) - x >= by) {
      out.push(best);
      best = -1;
      low = x;
    }
  });
  return out;
}

/** Rows where the bird clings to bark or a stem (turned onto its side). */
const clingRow = (r: Trace['rows'][number]) => Math.abs(Math.abs(r.rotation) - Math.PI / 2) < 0.05;
/** Which side of what it clings to the bird is on (1: right of it), and whether its head is down. */
const sideOf = (r: Trace['rows'][number]) => (r.rotation < 0 ? 1 : -1);
const headDown = (r: Trace['rows'][number]) => clingRow(r) && r.facing === sideOf(r);

/**
 * A climber's hitches: runs of clinging rows where it moves, with the crouch it gathered in the row before the move
 * and the crouch at the end of it, how far it went and whether it came out on the other side of the trunk.
 */
function hitches(rows: Trace['rows']) {
  const out: { t: number; secs: number; dx: number; dy: number; around: boolean; gather: number; end: number }[] = [];
  for (let i = 1; i < rows.length; i++) {
    const moved = (j: number) => clingRow(rows[j]) && clingRow(rows[j - 1]) && (rows[j].x !== rows[j - 1].x || rows[j].y !== rows[j - 1].y);
    if (!moved(i)) continue;
    let j = i;
    while (j + 1 < rows.length && moved(j + 1)) j++;
    const a = rows[i - 1], b = rows[j];
    out.push({ t: a.t, secs: b.t - a.t, dx: b.x - a.x, dy: b.y - a.y, around: sideOf(a) !== sideOf(b), gather: a.crouch, end: b.crouch });
    i = j;
  }
  return out;
}

/** The goldenrod galls in the yard, and where a stalk's top is. */
const GALLS = FOOD_SITES.yard.galls!.units!;

/** Northern Flicker tongue reach in stage units: 2 in (0.0508 m) past the bill, to scale with the drawn body. */
const flickerTongueCap = (size: number) => (0.0508 / 0.31) * size;

/** A Brown Pelican's plunge: the rows of the drop (head down in the air, to the first row under water) and the rest. */
function plunge(rows: Trace['rows']) {
  // From tipping over high up to the water (under it, or in shallows only to the surface).
  const top = rows.findIndex((r) => r.state === 'air' && r.alt > 20 && r.pitch < -0.5);
  const entry = rows.findIndex((r, i) => i > top && r.state !== 'air');
  return { entry, top, drop: rows.slice(top, entry), after: rows.slice(entry) };
}

/** A Bald Eagle's two catches: the frame each fish is first in its feet. */
function eagleCatches(rows: Trace['rows']) {
  const light = rows.findIndex((r) => r.carry === 'fish');
  const heavy = rows.findIndex((r) => r.carry === 'bigFish');
  expect(light, 'catches a fish').toBeGreaterThan(0);
  expect(heavy, 'and then a heavy one').toBeGreaterThan(light);
  return { light, heavy };
}

/** An Osprey's hover (`hover`, its legs down), the start of its dive (`top`) and its feet touching the water (`hit`). */
function ospreyDive(rows: Trace['rows']) {
  const hover = rows.findIndex((r) => r.feet >= 0.99);
  const hit = rows.findIndex((r, i) => i > hover && r.foot[1] < 0);
  let top = hit;
  while (top > hover && rows[top].y < rows[top - 1].y && rows[top].speed > 5) top--;
  expect(hover, 'hovers').toBeGreaterThan(0);
  expect(hit, 'dives').toBeGreaterThan(hover);
  return { hover, top, hit };
}

/** Frames of a flock behavior with every bird in the air, as rows of each bird at that frame. */
function allAloft(birds: Trace['birds']) {
  return birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).filter((fr) => fr.every((r) => r.state === 'air'));
}

/** A Pileated's hole a foot long, to scale with the drawn body: 0.3048 m for a 0.46 m bird (AAB life history; Audubon length). */
const pileatedFoot = (size: number) => (0.3048 / 0.46) * size;
/** The Pileated's blows: rows where the neck is pulled back (wind-up), each run one blow. */
function windups(rows: Trace['rows']) {
  const out: Trace['rows'][number][] = [];
  rows.forEach((r, i) => {
    if (clingRow(r) && r.neckExt >= 1.3 && !(i > 0 && rows[i - 1].neckExt >= 1.3)) out.push(r);
  });
  return out;
}
/** The sap wells on the oak. */
const WELLS = FOOD_SITES.yard.sap!.units!;
/** The oak, where the wells are. */
const OAK = HABITATS.yard.trunks.find((t) => t.x === 86)!;
/** Strokes of a drum on the trace: each run of rows with the head driven down. */
function strokes(rows: Trace['rows']) {
  const out: number[] = [];
  rows.forEach((r, i) => {
    if (clingRow(r) && r.head < -0.45 && !(i > 0 && rows[i - 1].head < -0.45)) out.push(r.t);
  });
  return out;
}

/** Seeds every claim is checked on: a description holds every time the behavior runs, not on one lucky run. */
/** An owl's pounce: where it leaves the perch (`off`), the drop on set wings (`swoop`), the row its feet start out (`out`) and the row it has the vole (`took`). */
function owlStrike(rows: Row[], strokes = 0.65) {
  const took = rows.findIndex((r) => r.carry === 'vole');
  // It may fly to its perch first.
  const off = rows.slice(0, took).map((r) => r.state !== 'air').lastIndexOf(true) + 1;
  const out = rows.findIndex((r, i) => i > off && r.feet > 0);
  expect(out, 'the feet come out on the way down').toBeGreaterThan(off);
  return { off, swoop: rows.slice(off, out).filter((r) => r.t > rows[off].t + strokes), out, took };
}

/** Each word a bird says, as its bubble comes up. */
const bubbles = (rows: Row[]) => rows.flatMap((r, i) => (r.speech && r.speech !== rows[i - 1]?.speech ? [r.speech] : []));

/** A Barn or Short-eared Owl's hunt: the search low over the grass, until it goes for the vole, and the row it has it. */
function owlHunt(rows: Row[]) {
  const took = rows.findIndex((r) => r.carry === 'vole');
  // Its last turn, or where the vole comes out, whichever is first of the approach.
  const seen = rows.slice(0, took).map((r) => !r.prey).lastIndexOf(true) + 1;
  const hover = rows.slice(0, took).filter((r) => r.tailFan === 1 && r.feet === 0);
  return { search: rows.slice(0, seen).filter((r) => r.state === 'air'), hover, took };
}

// CLAIM_SEEDS=1,2,... runs others, to measure how often a check fails.
const SEEDS = process.env.CLAIM_SEEDS ? process.env.CLAIM_SEEDS.split(',').map(Number) : [1, 2, 3];

/** A Merlin's chase (Bird.runDown): the rows from the sparrow breaking cover to the catch, which it holds afterwards. */
function chase(rows: Row[]) {
  const from = rows.findIndex((r) => r.others.length > 0);
  const to = rows.findIndex((r) => r.carry === 'prey');
  expect(from, 'a small bird breaks out').toBeGreaterThan(0);
  expect(to, 'catches it').toBeGreaterThan(from);
  return rows.slice(from, to).filter((r) => r.others.length > 0);
}
/** Times a bird's x turns about. */
const reversals = (xs: number[]) => xs.map((x, i) => (i ? Math.sign(x - xs[i - 1]) : 0)).filter(Boolean).filter((d, i, ds) => i && d !== ds[i - 1]).length;
const gapTo = (r: Row) => Math.hypot(r.x - r.others[0][0], r.y - r.others[0][1]);

/** A Cooper's Hawk's dashes (Accipiter.dashFromCover): each from leaving its cover to where it strikes past the shrub, and the wait before it. */
function dashes(rows: Row[]) {
  return rows.flatMap((r, i) => {
    if (r.state !== 'air' || rows[i - 1]?.state !== 'perch' || !rows[i - 1].behind || r.x > 24) return [];
    const run = rows.slice(i, i + rows.slice(i).findIndex((q) => q.x > 57.5) + 1);
    let from = i;
    while (from > 0 && rows[from - 1].state === 'perch') from--;
    return [{ wait: rows.slice(from, i), run, end: i + run.length - 1 }];
  });
}

/** The stretches of a hunt before `until` in which a hawk hangs in one spot (Bird.hangInWind), once it has come to a stop: its bill moves less than half a unit a second. */
function hangs(rows: Row[], until: number): Row[][] {
  const out: Row[][] = [];
  rows.forEach((r, i) => {
    const q = rows[i - 1];
    if (!q || r.t > until || r.state !== 'air' || Math.hypot(r.bill[0] - q.bill[0], r.bill[1] - q.bill[1]) > 0.02) return;
    const run = out.at(-1);
    if (run && r.t - run.at(-1)!.t < 0.05) run.push(r);
    else out.push([r]);
  });
  return out.filter((run) => run.length > 30);
}

/** A Peregrine's stoops (PeregrineFalcon.stoop): each from the top of its climb to where it strikes, level again with its feet out. */
function stoops(rows: Row[]) {
  return rows.flatMap((r, i) => {
    if (r.state !== 'air' || r.feet < 1.9 || rows[i - 1].feet >= 1.9) return [];
    let top = i;
    while (top > 0 && rows[top - 1].y >= rows[top].y) top--;
    // Not the short swoop at the end of a chase.
    return rows[top].y - r.y > 12 ? [{ fall: rows.slice(top, i + 1), end: i }] : [];
  });
}

/** When its tail goes down and comes back up (AmericanKestrel.pumpTail), perched. */
const pumps = (rows: Row[]) => rows.filter((r, i) => i && r.state === 'perch' && r.tailAngle < -0.35 && rows[i - 1].tailAngle >= -0.35);

/** Open sky behind it: no trunk, limb or leaves within half a body length of its middle. */
function checkOpenSky(hang: Row[], scene: HabitatId, size: number) {
  const { trunks, limbs = [], foliage } = HABITATS[scene];
  const near = ({ x, y }: Row) => Math.min(
    ...trunks.filter((t) => t.top > y - size / 2).map((t) => Math.abs(x - t.x) - t.width / 2),
    ...limbs.map(([x1, y1, x2, y2]) => { const k = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2))); return Math.hypot(x - x1 - k * (x2 - x1), y - y1 - k * (y2 - y1)); }),
    ...foliage.map((c) => Math.hypot(x - c.x, y - c.y) - c.r),
  );
  expect(Math.min(...hang.map(near)), 'open sky behind it').toBeGreaterThan(size / 2);
}

/** The head at one point in the air, the body and tail moving under it. */
function checkStillHead(hang: Row[], size: number) {
  expect(Math.max(span(hang.map((r) => r.bill[0])), span(hang.map((r) => r.bill[1]))), 'the head still').toBeLessThan(0.06 * size);
  expect(span(hang.map((r) => r.pitch)), 'the body shifting').toBeGreaterThan(0.08);
  expect(span(hang.map((r) => r.tailAngle)), 'and the tail').toBeGreaterThan(0.15);
}

/** Round in a circle seen a little from the side: on its way up it is lower on the near side than it was on the far one. */
function checkRound(circling: Row[]) {
  const top = circling.map((r, i) => Math.max(...circling.slice(0, i + 1).map((q) => q.y)) - r.y);
  expect(Math.max(...top), 'a round path, not a zigzag').toBeGreaterThan(0.5);
}

/** Comes down on its prey with the feet thrust out ahead, and they are what reaches it. */
function checkFeetFirst(rows: Row[], takes: Trace['takes'], size: number) {
  const strike = rows[rows.findIndex((r) => r.t >= takes[0].t) - 1];
  expect(strike.feet, 'feet first').toBeGreaterThan(1.3);
  expect(Math.hypot(strike.foot[0] - takes[0].x, strike.foot[1] - takes[0].y), 'the talons on the vole').toBeLessThan(0.2 * size);
}

/** Up off the ground with what it took at row `took` within two seconds, and eaten high on a perch, none of it below. */
function checkCarriedUp(rows: Row[], took: number, pecks: Trace['pecks']) {
  const perched = rows.findIndex((r, i) => i > took && r.state === 'perch' && r.alt > 20);
  expect(perched, 'up to a perch').toBeGreaterThan(0);
  expect(rows.slice(took + 1, perched).every((r) => r.carry === 'vole'), 'with it in its feet').toBe(true);
  expect(rows.slice(took, perched).filter((r) => r.state === 'ground').length / 30, 'seconds on the ground').toBeLessThan(2);
  // The strike itself counts as a peck.
  const bites = pecks.filter((p) => p.t > rows[took].t + 0.1);
  expect(bites.length, 'bites').toBeGreaterThanOrEqual(3);
  expect(bites.every((p) => p.t >= rows[perched].t - 0.1), 'all of them up there').toBe(true);
}

const CLAIMS: Claim[] = [
  {
    species: 'Northern Shrike', scene: 'yard', behavior: 'forage',
    claim: 'Sits in the open on the top of a tree or shrub, flies straight down onto a vole, and sometimes hovers over it first',
    check({ rows, takes, size }) {
      expect(takes.length, 'two hunts').toBe(2);
      const hunts = takes.map((k) => {
        const took = rows.findIndex((r) => r.t >= k.t);
        const left = rows.slice(0, took).map((r) => r.state).lastIndexOf('perch');
        return { perch: rows[left], flight: rows.slice(left + 1, took) };
      });
      expect(hunts[0].perch.alt, 'the first from a treetop').toBeGreaterThan(30);
      expect(hunts[1].perch.alt, 'the second from the top of the shrub').toBeCloseTo(9.2, 1);
      // Hanging over the spot, above the ground, moving slower than half a body length a second along it.
      const hung = hunts.map(({ flight }, i) => flight.filter((r, k) => k && r.alt > size * 0.5 && Math.abs(r.x - takes[i].x) < size * 0.5 && Math.abs(r.x - flight[k - 1].x) * 30 < size * 0.5 && r.wings === 'open' && r.head < -0.9).length / 30);
      expect(hung[0], 'no hover the first time').toBeLessThan(0.2);
      expect(hung[1], 'a hover the second').toBeGreaterThan(0.7);
      const { perch } = hunts[0];
      expect(Math.atan2(perch.y, Math.abs(perch.x - takes[0].x)), 'down, not across').toBeGreaterThan(1);
      const last = hunts[1].flight.slice(-8);
      expect(Math.abs(last[0].x - last[7].x), 'drops straight down from the hover').toBeLessThan(size * 0.3);
    },
  },
  {
    species: 'Northern Shrike', scene: 'yard', behavior: 'forage',
    claim: 'kills it with a bite to the neck and a shake of its head, and carries it off to wedge in a fork of twigs',
    check({ rows, takes, size }) {
      for (const k of takes) {
        const held = rows.filter((r) => r.t >= k.t && r.t < k.t + 6 && r.carry);
        const bite = held.find((r) => r.state === 'ground' && r.bill[1] < 0.3);
        expect(bite, 'bites down on it on the ground').toBeDefined();
        const shook = held.filter((r) => r.state === 'ground' && r.carry === 'prey');
        // The head swings over from one side to the other, not up and down.
        const side = shook.map((r) => Math.cos(r.headTurn) > 0);
        expect(side.filter((v, i) => i && v !== side[i - 1]).length, 'shakes its head from side to side').toBeGreaterThanOrEqual(6);
        const off = shook.findIndex((r) => r.headTurn > 0.1);
        expect(shook[off].t - bite!.t, 'after a clear bite').toBeGreaterThan(0.4);
        expect(held.every((r) => r.carry === 'prey'), 'only a dark bundle from the moment it is caught').toBe(true);
        const n = takes.indexOf(k);
        const fork = HABITATS.yard.forks![n];
        const wedged = rows.findIndex((r) => r.stuck.length === n + 1);
        const [x, y] = rows[wedged].stuck[n];
        expect(Math.abs(x - fork.x), 'in the fork').toBeLessThan(0.1);
        expect(y - fork.y, 'resting in its crotch').toBeLessThan(size * 0.2);
        expect(Math.hypot(rows[wedged].bill[0] - x, rows[wedged].bill[1] - y), 'pushed in with the bill').toBeLessThan(0.4);
        expect(rows[wedged].state, 'standing beside it').toBe('perch');
        expect(rows[wedged].cover, 'in view').toBe(0);
        expect(rows.slice(wedged, -2).every((r) => r.stuck.length > n), 'and left there').toBe(true);
      }
    },
  },
  {
    species: 'Northern Shrike', scene: 'yard', behavior: 'impale',
    claim: 'Sticks its catch on a thorn, tears off pieces with its hooked bill, leaves the rest there and comes back to it',
    check({ rows, size }) {
      const thorn = HABITATS.yard.thorn!;
      const on = rows.findIndex((r) => r.stuck.length);
      expect(rows[on - 1].carry).toBe('grasshopper');
      const reach = (r: Row) => Math.hypot(r.bill[0] - thorn.x, r.bill[1] - thorn.y);
      expect(reach(rows[on]), 'put on the thorn with the bill').toBeLessThan(0.3);
      const before = rows.slice(on - 30, on);
      expect(before.filter((r, i) => i && reach(r) < 0.3 && reach(before[i - 1]) >= 0.3).length, 'pushed down onto it').toBeGreaterThanOrEqual(2);
      // Each piece: the catch is smaller, and the bill was at it as it came away.
      const torn = rows.map((_, i) => i).filter((i) => i > on && rows[i - 1].stuck.length && (rows[i].stuck[0]?.[2] ?? 0) < rows[i - 1].stuck[0][2]);
      expect(torn.length, 'pieces').toBe(4);
      for (const i of torn) {
        expect(reach(rows[i]), 'torn off with the bill').toBeLessThan(size * 0.15);
        expect(rows[i].carry, 'a piece in the bill').toBe('meat');
      }
      const away = rows.filter((r) => r.t > rows[torn[1]].t && r.t < rows[torn[2]].t && reach(r) > size * 3);
      expect(away.length / 30, 'away, the rest left hanging').toBeGreaterThan(2);
      expect(away.every((r) => r.stuck.length), 'still there').toBe(true);
      expect(away.some((r) => r.state === 'perch' && r.alt > 30), 'back at its lookout').toBe(true);
    },
  },
  {
    species: 'Cooper’s Hawk', scene: 'yard', behavior: 'forage',
    claim: 'waits out of sight in the trees',
    check: ({ rows, size }) => {
      const all = dashes(rows);
      expect(all.length, 'dashes').toBe(3);
      for (const { wait } of all) {
        expect(wait.length / 30, 'seconds waiting').toBeGreaterThan(1.5);
        // All of it, tail to bill, behind the conifer's crown.
        const crown = HABITATS.yard.boughs!;
        const hidden = (x: number, y: number) => crown.some((o) => y > o.y && y < o.top && Math.abs(x - o.x) < o.shoulder);
        expect(wait.every((r) => r.behind && [-0.6, 0, 0.6].every((dx) => [0, 1].every((dy) => hidden(r.x + dx * size, r.y + dy * size)))), 'behind the tree all the while').toBe(true);
      }
      // It passes to the far side of the tree, and back, only where none of it is across the tree.
      const edge = Math.max(...HABITATS.yard.boughs!.map((o) => o.x + o.half));
      const flips = rows.filter((r, i) => i && r.behind !== rows[i - 1].behind);
      expect(flips.filter((r) => !r.behind).length, 'out for each dash').toBe(3);
      expect(Math.min(...flips.map((r) => r.x)) - edge, 'clear of the crown').toBeGreaterThan(size * 0.6);
    },
  },
  {
    species: 'Cooper’s Hawk', scene: 'yard', behavior: 'forage',
    claim: 'comes across the yard fast and low, a few feet off the ground, with a shrub between it and the birds, its flight steady',
    check: ({ rows, size }) => {
      const [lo, hi] = FOOD_SITES.yard.flock!.x;
      for (const { run } of dashes(rows)) {
        const low = run.filter((r) => r.x > 26 && r.x < lo - 3);
        expect(low.length, 'frames on the level').toBeGreaterThan(8);
        expect(Math.max(...low.map((r) => r.alt)), 'height over the open lawn').toBeLessThan(0.7 * size);
        expect(low.reduce((s, r) => s + r.speed, 0) / low.length, 'speed').toBeGreaterThan(27);
        // Every one of them, the flock's too, on the ground past the shrub until the hawk is at it.
        const birds = (r: Row) => [r.others[0], ...r.flock];
        expect(low.every((r) => birds(r).length === 4 && birds(r).every(([x, y]) => x > hi + 1.5 && y < 0.1)), 'the birds are beyond the shrub').toBe(true);
        // They are all up before it is over the top, and never as close as half its length to the hawk but for the one it is after.
        const top = run.find((r) => r.x > (lo + hi) / 2)!;
        expect(birds(top).every(([, y]) => y > 1), 'up as it bursts over').toBe(true);
        expect(Math.min(...run.flatMap((r) => r.flock.map(([x, y]) => Math.hypot(x - r.x, y - r.y)))), 'clear of the rest').toBeGreaterThan(0.5 * size);
        expect(Math.max(...run.filter((r) => r.x > 26).map((r) => r.alt)), 'over the shrub no higher than it must').toBeLessThan(10);
        // One line across: down, over the shrub, down. No jinks.
        expect(run.every((r) => r.facing === 1)).toBe(true);
        expect(reversals(run.map((r) => Math.round(r.y))), 'changes from up to down').toBeLessThanOrEqual(3);
      }
    },
  },
  {
    species: 'Cooper’s Hawk', scene: 'yard', behavior: 'forage',
    claim: 'the birds scatter as it bursts in, and most dashes miss',
    check: ({ rows }) => {
      const all = dashes(rows);
      expect(all.map((d) => rows[d.end + 9].carry), 'two of three come up empty').toEqual([null, null, 'prey']);
      for (const { run, end } of all) {
        // It flies at 38.4; the last bit used to be one step, which read as faster.
        expect(Math.max(...run.slice(-5).map((r) => r.speed)), 'a burst of speed').toBeGreaterThan(38);
        // All four on the wing and in view (a sheet's frame reaches some 15 units either way) as it comes down past the shrub.
        const seen = rows.slice(end - run.length + 1, end + 6).filter((r) => r.others.length && [r.others[0], ...r.flock].every(([x, y]) => y > 1 && Math.abs(x - r.x) < 15 && y - r.y < 12));
        expect(seen.length / 30, 'seconds with all of them seen flying up').toBeGreaterThan(0.1);
        if (rows[end + 9].carry) continue;
        const grab = rows.slice(end - 12, end + 12).filter((r) => r.feet > 1);
        expect(grab.length / 30, 'seconds with the feet thrown out').toBeGreaterThan(0.2);
        const miss = Math.min(...grab.map((r) => Math.hypot(r.others[0][0] - r.foot[0], r.others[0][1] - r.foot[1])));
        expect(miss, 'the feet just miss it').toBeLessThan(5);
        expect(miss, 'it slips past them').toBeGreaterThan(1.5);
      }
    },
  },
  {
    species: 'Cooper’s Hawk', scene: 'yard', behavior: 'forage',
    claim: 'grabs a bird in its feet and carries it off to eat',
    check: ({ rows, pecks, size }) => {
      const at = rows.findIndex((r) => r.carry === 'prey');
      const before = rows[at - 1];
      expect(Math.max(...rows.slice(at - 3, at + 1).map((r) => r.feet)), 'feet thrown forward').toBeGreaterThan(1.5);
      // Its middle, a third of its length over its own feet, stays in them for a moment before it is a bundle.
      const robin = new AmericanRobin(new World(HABITATS.yard)).size;
      for (const r of rows.slice(at - 3, at)) expect(Math.hypot(r.others[0][0] - r.foot[0], r.others[0][1] + robin * 0.3 - r.foot[1]), 'the feet on the bird').toBeLessThan(0.8);
      expect(Math.hypot(rows[at].foot[0] - before.foot[0], rows[at].foot[1] - before.foot[1]), 'and hold it there').toBeLessThan(3);
      expect(rows[at].carrySize * 0.2 * size, 'the bundle is as long as the body of the bird').toBeGreaterThan(robin * 0.5);
      expect(rows[at].others.length, 'one bundle, no second bird').toBe(0);
      const perched = rows.findIndex((r, i) => i > at && r.state === 'perch');
      expect(Math.hypot(rows[perched].x - rows[at].x, rows[perched].y - rows[at].y), 'carried well away').toBeGreaterThan(15);
      expect(rows.slice(at, perched).every((r) => r.carry === 'prey')).toBe(true);
      expect(Math.min(...rows.slice(at, perched).map((r) => r.feet)), 'hanging from the feet, clear of the breast').toBeGreaterThan(0.4);
      expect(pecks.filter((p) => p.t > rows[perched].t).length, 'bites').toBeGreaterThanOrEqual(3);
    },
  },
  {
    species: 'Merlin', scene: 'yard', behavior: 'lowChase',
    claim: 'drops from a low perch and streaks across open ground a few feet up on rapid wingbeats',
    check: ({ rows }) => {
      const run = chase(rows);
      const start = rows.indexOf(run[0]);
      const perch = rows.slice(0, start).filter((r) => r.state === 'perch').pop()!;
      expect(perch.alt, 'a low perch').toBeLessThan(8);
      const flight = rows.slice(rows.indexOf(perch) + 1, start + run.length);
      expect(Math.max(...flight.map((r) => r.alt)), 'stays low all the way').toBeLessThan(11);
      expect(Math.max(...run.map((r) => r.speed)), 'faster than it cruises').toBeGreaterThan(36);
      // Beats: the wings pass level twice each. Seven a second, set only for the final approach.
      const beats = run.filter((r, i) => i && r.flap * run[i - 1].flap < 0).length / 2;
      expect(beats / (run[run.length - 1].t - run[0].t), 'beats a second').toBeGreaterThan(5);
    },
  },
  {
    species: 'Merlin', scene: 'yard', behavior: 'lowChase',
    claim: 'runs a small bird down in a level chase, swooping again and again as it jinks',
    check: ({ rows }) => {
      const run = chase(rows);
      expect(reversals(run.map((r) => r.others[0][0])), 'the small bird doubles back').toBe(3);
      expect(reversals(run.map((r) => r.x)), 'and the Merlin after it each time').toBe(3);
      // Each swoop brings it within a body length or so, and it draws off again before the next.
      let swoops = 0, off = true;
      for (const r of run) {
        if (off && gapTo(r) < 3) swoops++, (off = false);
        if (gapTo(r) > 5) off = true;
      }
      expect(swoops, 'three misses, then the catch').toBeGreaterThanOrEqual(4);
      expect(Math.min(...run.map((r) => r.speed)), 'never stalls, even coming about').toBeGreaterThan(8);
      expect(gapTo(run[run.length - 1]), 'caught in the air, at the bird').toBeLessThan(2);
    },
  },
  {
    species: 'Merlin', scene: 'yard', behavior: 'forage',
    claim: 'climbs high, stoops at a flock and chases down one that gets separated, less steeply than a Peregrine',
    check: ({ rows }) => {
      const run = chase(rows);
      const start = rows.indexOf(run[0]);
      const top = rows.slice(0, start).reduce((a, b) => (b.alt > a.alt ? b : a));
      expect(top.alt, 'climbs high').toBeGreaterThan(40);
      const dive = (Math.atan2(top.y - run[0].y, Math.abs(top.x - run[0].x)) * 180) / Math.PI;
      expect(dive, 'a dive').toBeGreaterThan(35);
      expect(dive, 'but not a steep one').toBeLessThan(55);
      expect(reversals(run.map((r) => r.others[0][0])), 'the one bird doubles back').toBe(1);
      expect(gapTo(run[run.length - 1]), 'caught in the air, at the bird').toBeLessThan(2);
    },
  },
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
        expect(secs).toBeLessThanOrEqual(3.2);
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
    claim: 'A tongue that reaches two inches past the bill tip: now and then, between bouts while hopping, never while jabbing; twice a run, the second late',
    check({ rows, size }) {
      const out = rows.filter((r) => r.tongue > 0);
      expect(out.length, 'the tongue shows').toBeGreaterThan(0);
      expect(Math.max(...out.map((r) => r.tongue)), 'never past 2 in').toBeLessThanOrEqual(flickerTongueCap(size) + 0.01);
      const inBout = bouts(rows).some((b) => rows.slice(b.from, b.to + 1).some((r) => r.tongue > 0));
      expect(inBout, 'never during a bout of jabs').toBe(false);
      expect(out.every((r) => r.state === 'ground' && r.head > -0.3 && r.beakOpen > 0), 'head up, bill open').toBe(true);
      // Blink-fast and rare: two flicks (runs of frames) per run, each under a quarter second.
      const starts = out.filter((r, i) => i === 0 || r.t - out[i - 1].t > 0.05).map((r) => r.t);
      expect(starts.length, 'two flicks a run').toBe(2);
      expect(out.length / 30 / starts.length, 'blink-fast').toBeLessThanOrEqual(0.25);
      // The second comes late: at least one bout of jabs between the two, and in the last half of the run.
      expect(bouts(rows).some((b) => rows[b.from].t > starts[0] && rows[b.to].t < starts[1]), 'jabs between the flicks').toBe(true);
      expect(starts[1], 'the second late in the run').toBeGreaterThan(rows[rows.length - 1].t / 2);
      // Between bouts, while hopping: a hop (off the ground) within a second before each flick and after it.
      const hop = (r: Trace['rows'][number]) => r.alt > 0.05;
      for (const t of starts) {
        expect(rows.some((r) => hop(r) && r.t < t && r.t > t - 1), 'hops just before').toBe(true);
        expect(rows.some((r) => hop(r) && r.t > t && r.t < t + 1), 'hops just after').toBe(true);
      }
    },
  },
  {
    species: 'Bald Eagle', scene: 'beach', behavior: 'forage',
    claim: 'Swoops down from a high perch or cruises low over the water',
    check({ rows, size }) {
      const { light, heavy } = eagleCatches(rows);
      let off = light;
      while (rows[off].state !== 'perch') off--;
      expect(rows[off].y / size, 'from high up').toBeGreaterThan(2.5);
      const swoop = rows.slice(off + 10, light);
      expect(swoop.every((r) => Math.abs(r.flap) < 0.6 && r.wings === 'open'), 'on set wings').toBe(true);
      // Low: half a body length up, for a couple of seconds, out along the water and back.
      const cruise = rows.slice(light, heavy).filter((r) => r.state === 'air' && r.carry === null && r.x > 62 && r.y < 0.7 * size);
      expect(cruise.length / 30, 'low for a while').toBeGreaterThan(1.5);
      expect(Math.max(...cruise.map((r) => r.x)) - Math.min(...cruise.map((r) => r.x)), 'along the water').toBeGreaterThan(20);
      expect(new Set(cruise.map((r) => r.facing)).size, 'and back').toBe(2);
    },
  },
  {
    species: 'Bald Eagle', scene: 'beach', behavior: 'forage',
    claim: 'Thrusts its feet forward and snatches the fish off the surface, staying dry',
    check({ rows, size, takes }) {
      const { light, heavy } = eagleCatches(rows);
      for (const at of [light, heavy]) {
        const r = rows[at - 1];
        expect(r.feet, 'feet thrust forward').toBeGreaterThan(1.8);
        expect((r.foot[0] - r.x) * r.facing, 'out ahead').toBeGreaterThan(0.2 * size);
        expect(r.foot[1], 'lower than the bill').toBeLessThan(r.bill[1] - 1);
      }
      expect(takes).toHaveLength(2);
      for (const t of takes) expect(Math.abs(t.y), 'at the surface').toBeLessThan(0.7);
      const perched = rows.findIndex((r, i) => i > light && r.state === 'perch');
      const flight = rows.slice(light - 30, perched);
      expect(flight.every((r) => r.state === 'air' && r.y > 0), 'the body never touches the water').toBe(true);
      expect(Math.max(...flight.map((r) => r.splash)), 'hardly a splash').toBeLessThan(size / 2);
      expect(rows.slice(light, perched).every((r) => r.carry === 'fish'), 'lifts it and carries it off').toBe(true);
    },
  },
  {
    species: 'Bald Eagle', scene: 'beach', behavior: 'forage',
    claim: 'A fish too heavy to lift gets towed to shore as the eagle rows with its wings',
    check({ rows, size }) {
      const { heavy } = eagleCatches(rows);
      const down = rows.findIndex((r, i) => i > heavy + 10 && r.state === 'afloat' && r.y === 0);
      expect(Math.max(...rows.slice(heavy, down).map((r) => r.y)), 'cannot lift it').toBeLessThan(size / 2);
      const ashore = rows.findIndex((r, i) => i > down && r.state !== 'afloat');
      const row = rows.slice(down, ashore);
      expect(row.length / 30, 'swims a while').toBeGreaterThan(2);
      const strokes = row.filter((r, i) => i > 0 && row[i - 1].flap >= 0.2 && r.flap < 0.2).length;
      expect(strokes, 'strokes of both wings').toBeGreaterThanOrEqual(3);
      expect(row.every((r) => r.wings === 'open' && r.wingTilt === 0), 'both together').toBe(true);
      expect(row.every((r, i) => i === 0 || (r.x <= row[i - 1].x && r.facing === -1)), 'toward the shore').toBe(true);
      expect(rows[ashore].state).toBe('ground');
      const last = rows.length - 1 - [...rows].reverse().findIndex((r) => r.carry === 'bigFish');
      expect(rows.slice(heavy, last).every((r) => r.carry === 'bigFish'), 'holding on all the way').toBe(true);
      expect(rows[last].x, 'eats it on the beach').toBeLessThan(HABITATS.beach.water!.from);
    },
  },
  {
    species: 'Bald Eagle', scene: 'beach', behavior: 'forage',
    claim: 'Each fish shows for about 2 s or more before it is snatched, as big in the water as it is in the feet',
    check({ rows, size }) {
      const { light, heavy } = eagleCatches(rows);
      for (const [at, item] of [[light, 'fish'], [heavy, 'bigFish']] as const) {
        const seen = rows.slice(0, at).filter((r) => r.prey && Math.abs(r.preyScale * 1.5 - 0.3 * HELD_FISH[item] * size) < 0.05);
        expect(seen.length / 30, `${item} in view`).toBeGreaterThan(1.9);
        expect(rows[at - 1].preyScale, `${item} as big as in the feet`).toBe(seen[0].preyScale);
        const [px, py] = rows[at - 1].prey!, [fx, fy] = rows[at].foot;
        expect(Math.hypot(px - fx, py - fy), `${item} taken where it shows`).toBeLessThan(1.2);
      }
    },
  },
  {
    species: 'Bald Eagle', scene: 'beach', behavior: 'forage',
    claim: 'The wings ease between beating and the level glide, never in one frame',
    check({ rows }) {
      const steps = rows.slice(1).flatMap((r, i) => (r.state === 'air' && r.wings === 'open' && rows[i].wings === 'open' ? [Math.abs(r.wingTilt - rows[i].wingTilt)] : []));
      expect(steps.filter((d) => d > 0.01).length, 'goes between the two').toBeGreaterThan(8);
      expect(Math.max(...steps), 'a little at a time').toBeLessThan(0.08);
    },
  },
  ...(['beach', 'yard'] as const).map((scene): Claim => ({
    species: 'Bald Eagle', scene, behavior: 'soar',
    claim: 'Wide circles without flapping, the wings flat as a plank: one straight line, not raised in a V, not teetering',
    check({ rows, size }) {
      const circling = rows.slice(rows.findIndex((r) => r.t > 3));
      expect(circling.length / 30).toBeGreaterThan(8);
      expect(Math.max(...circling.map((r) => r.x)) - Math.min(...circling.map((r) => r.x)), 'wide').toBeGreaterThan(3 * size);
      // `flap` is how far both wings are raised; the tilt puts one up and one down by the same amount.
      expect(circling.every((r) => Math.abs(r.flap) < 0.05), 'level, and never beating').toBe(true);
      expect(new Set(circling.map((r) => r.wingTilt)).size, 'steady').toBe(1);
      expect(Math.abs(circling[0].wingTilt), 'seen nearly edge-on, neither wing standing up').toBeLessThanOrEqual(0.25);
      // A wing raised as high as it goes reaches 1.1 body lengths above the feet.
      expect(Math.max(...circling.map((r) => r.y)) + 1.1 * size, 'the whole bird in the scene').toBeLessThanOrEqual(STAGE.top + 0.01);
    },
  })),
  {
    species: 'Northern Harrier', scene: 'beach', behavior: 'soar',
    claim: 'Wide circles without flapping, the long wings raised a little above level in a shallow V, tilting and rocking from side to side',
    check({ rows }) {
      // From when it stops climbing to the end: raised, less than a vulture's 0.55, and never beating.
      const circling = rows.slice(rows.map((r) => r.flap > 0.1 && r.flap < 0.45).lastIndexOf(false) + 1);
      expect(circling.length / 30, 'seconds on set wings').toBeGreaterThan(8);
      const tilt = circling.map((r) => r.wingTilt);
      expect(Math.max(...tilt) - Math.min(...tilt), 'rocks').toBeGreaterThan(0.2);
    },
  },
  {
    species: 'Barred Owl', scene: 'yard', behavior: 'forage',
    claim: 'Sits quietly, stares down at a vole in the grass',
    check({ rows }) {
      const sat = rows.slice(0, owlStrike(rows).off);
      const stare = sat.filter((r) => r.head < -0.95 && r.prey);
      expect(stare.length / 30, 'seconds staring down').toBeGreaterThan(1);
      expect(stare.every((r) => (r.prey![0] - r.x) * r.facing > 0), 'toward the vole').toBe(true);
    },
  },
  {
    species: 'Barred Owl', scene: 'yard', behavior: 'forage',
    claim: 'Swoops on open wings, a slanting glide',
    check({ rows }) {
      const { swoop } = owlStrike(rows);
      expect(swoop.length / 30, 'seconds on set wings').toBeGreaterThan(0.4);
      expect(swoop.every((r) => r.wings === 'open' && Math.abs(r.flap - 0.6) < 0.15 && r.head < -0.5), 'wings held open, not beating, face to the prey').toBe(true);
      const [top, low] = [swoop[0], swoop[swoop.length - 1]];
      expect(top.y - low.y, 'units down').toBeGreaterThan(4);
      expect(Math.abs(top.x - low.x) / (top.y - low.y), 'on a slant').toBeGreaterThan(0.6);
      expect(Math.min(...swoop.map((r) => r.pitch)), 'not a headfirst plunge').toBeGreaterThan(-0.6);
    },
  },
  {
    species: 'Barred Owl', scene: 'yard', behavior: 'forage',
    claim: 'At the last moment it pulls its head back and throws its feet forward, talons spread',
    check({ rows, takes, size }) {
      const { out, took } = owlStrike(rows);
      expect(rows[took].t - rows[out].t, 'seconds before the catch the feet come out').toBeLessThan(0.8);
      const strike = rows[took - 1];
      expect(strike.feet, 'thrust forward').toBeGreaterThan(1.4);
      expect((strike.foot[0] - strike.x) * strike.facing, 'out ahead of the body').toBeGreaterThan(0.25 * size);
      expect(strike.headThrust, 'head back').toBeLessThan(-0.5);
      expect(strike.neck, 'and up').toBeGreaterThan(1.4);
      expect(Math.hypot(strike.foot[0] - takes[0].x, strike.foot[1] - takes[0].y), 'the talons on the vole').toBeLessThan(0.15 * size);
      const after = rows.slice(took, took + 14);
      expect(Math.max(...after.map((r) => r.y)) - after[0].y, 'no hop up again').toBeLessThan(0.05 * size);
      const down = rows.slice(took);
      const stay = down.slice(0, down.findIndex((r, i) => i > 20 && r.state === 'air'));
      expect(new Set(stay.map((r) => r.facing)).size, 'and faces one way while it is down').toBe(1);
      expect(Math.max(...after.map((r, i) => (i ? Math.hypot(r.x - after[i - 1].x, r.y - after[i - 1].y) : 0))), 'no jump as it lands').toBeLessThan(0.2 * size);
    },
  },
  {
    species: 'Barred Owl', scene: 'yard', behavior: 'headSwivel',
    claim: 'The body stays put while the head turns far around, up to 270 degrees either way',
    check({ rows }) {
      const turned = rows.filter((r) => r.headTurn);
      expect(Math.max(...turned.map((r) => r.headTurn)), 'one way').toBeCloseTo(1.5 * Math.PI, 1);
      expect(Math.min(...turned.map((r) => r.headTurn)), 'and the other').toBeCloseTo(-1.5 * Math.PI, 1);
      expect(new Set(turned.map((r) => `${r.x} ${r.y} ${r.pitch} ${r.facing}`)).size, 'the body still').toBe(1);
      expect(rows[rows.length - 1].headTurn).toBe(0);
    },
  },
  {
    species: 'Barred Owl', scene: 'yard', behavior: 'headSwivel',
    claim: 'Bobs up and down',
    check({ rows, size }) {
      const bob = rows.slice(rows.map((r) => r.headTurn !== 0).lastIndexOf(true) + 1);
      const ys = bob.map((r) => r.bill[1]);
      const mid = (Math.max(...ys) + Math.min(...ys)) / 2;
      expect(Math.max(...ys) - Math.min(...ys), 'units up and down').toBeGreaterThan(0.15 * size);
      expect(ys.filter((y, i) => i && y < mid && ys[i - 1] >= mid).length, 'dips').toBe(3);
    },
  },
  {
    species: 'Barred Owl', scene: 'yard', behavior: 'hoot',
    claim: 'Eight or nine notes in two phrases, and a mate answers',
    check({ rows }) {
      // The times each note begins: this bird's from its bill, its mate's from the head it lifts with each.
      const notes = (up: (r: Row) => boolean) => rows.filter((r, i) => i && up(r) && !up(rows[i - 1])).map((r) => r.t);
      const own = notes((r) => r.beakOpen > 0.3), mates = notes((r) => r.others.length === 1 && r.others[0][5] > 0.12);
      for (const call of [own, mates]) {
        expect(call.length).toBe(9);
        const gaps = call.slice(1).map((t, i) => t - call[i]);
        expect(gaps.indexOf(Math.max(...gaps)), 'the pause after the fourth').toBe(3);
        expect(gaps[3]).toBeGreaterThan(1.5 * gaps[2]);
      }
      expect(mates[0], 'in turn').toBeGreaterThan(own[8]);
      const { x, y, others } = rows[rows.findIndex((r) => r.others.length)];
      expect(Math.hypot(others[0][0] - x, others[0][1] - y), 'comes in from out of sight').toBeGreaterThan(20);
      const last = rows.filter((r) => r.others.length).pop()!;
      const apart = Math.hypot(last.others[0][0] - last.x, last.others[0][1] - last.y);
      expect(apart, 'and leaves out of sight again').toBeGreaterThan(20);
      expect(last.others[0][0] < 0 || last.others[0][0] > 100, 'past the edge').toBe(true);
      const calling = rows.find((r) => r.t >= mates[0])!;
      expect(Math.hypot(calling.others[0][0] - calling.x, calling.others[0][1] - calling.y), 'from a perch of its own').toBeGreaterThan(10);
      expect(Math.hypot(calling.others[0][0] - calling.x, calling.others[0][1] - calling.y), 'near by').toBeLessThan(19);
      const said = (t: number) => rows.find((r) => r.t >= t + 0.1)!.speech;
      expect(own.map(said)).toEqual([...Array(4).fill('who-cooks-for-you'), ...Array(5).fill('who-cooks-for-you-all')]);
    },
  },
  ...(['Great Horned Owl', 'Western Screech-Owl'] as const).map((species): Claim => ({
    species, scene: 'yard', behavior: 'forage',
    claim: 'Sits quietly, stares down at a vole, swoops on open wings and throws its feet forward onto it',
    check({ rows, takes, size }) {
      const { off, swoop, took } = owlStrike(rows);
      expect(rows.slice(0, off).filter((r) => r.head < -0.95 && r.prey).length / 30, 'seconds staring down').toBeGreaterThan(1);
      expect(swoop.length / 30, 'seconds on set wings').toBeGreaterThan(0.2);
      expect(swoop.every((r) => r.wings === 'open' && Math.abs(r.flap - 0.6) < 0.15), 'not beating').toBe(true);
      const strike = rows[took - 1];
      expect([strike.feet > 1.4, strike.headThrust < -0.5], 'feet forward, head back').toEqual([true, true]);
      expect(Math.hypot(strike.foot[0] - takes[0].x, strike.foot[1] - takes[0].y), 'the talons on the vole').toBeLessThan(0.2 * size);
    },
  })),
  {
    species: 'Great Horned Owl', scene: 'yard', behavior: 'hoot',
    claim: 'About five deep hoots in an uneven rhythm from a perch, and a mate answers',
    check({ rows }) {
      const notes = (up: (r: Row) => boolean) => rows.filter((r, i) => i && up(r) && !up(rows[i - 1])).map((r) => r.t);
      const own = notes((r) => r.beakOpen > 0.3), mates = notes((r) => r.others.length === 1 && r.others[0][5] > 0.12);
      expect([own.length, mates.length]).toEqual([5, 5]);
      const gaps = own.slice(1).map((t, i) => t - own[i]);
      expect(Math.max(...gaps), 'uneven').toBeGreaterThan(1.8 * Math.min(...gaps));
      expect(mates[0], 'in turn').toBeGreaterThan(own[4]);
      expect(rows.filter((r) => r.beakOpen > 0.3).every((r) => r.state === 'perch')).toBe(true);
    },
  },
  {
    species: 'Northern Pygmy-Owl', scene: 'yard', behavior: 'hoot',
    claim: 'One whistled toot after another, evenly spaced, a second or two apart',
    check({ rows }) {
      const toots = rows.filter((r, i) => i && r.beakOpen > 0.3 && rows[i - 1].beakOpen <= 0.3).map((r) => r.t);
      const gaps = toots.slice(1).map((t, i) => t - toots[i]);
      expect(toots.length).toBeGreaterThanOrEqual(6);
      expect(Math.min(...gaps)).toBeGreaterThan(1);
      expect(Math.max(...gaps)).toBeLessThan(2);
      expect(Math.max(...gaps) - Math.min(...gaps), 'even').toBeLessThan(0.1);
      expect(bubbles(rows), 'one word a note').toEqual(toots.map(() => 'toot'));
    },
  },
  {
    species: 'Northern Pygmy-Owl', scene: 'yard', behavior: 'forage',
    claim: 'Sits in the open at the top of a tree, then shoots after a songbird on fast wingbeats, into a bush, and carries it off',
    check({ rows, takes }) {
      const took = rows.findIndex((r) => r.carry === 'prey');
      const off = rows.slice(0, took).map((r) => r.state).lastIndexOf('perch');
      expect(HABITATS.yard.perches.some((q) => q.kind === 'treetop' && Math.hypot(q.x - rows[off].x, q.y - rows[off].y) < 1), 'on a top').toBe(true);
      expect(rows[took].t - rows[off].t, 'seconds to the catch').toBeLessThan(2.5);
      expect(Math.max(...rows.slice(off, took).map((r) => r.speed)), 'faster than it cruises').toBeGreaterThan(20);
      expect(HABITATS.yard.brush!.x[0] < takes[0].x && takes[0].x < HABITATS.yard.brush!.x[1], 'in the bush').toBe(true);
      const bird = rows.slice(0, took).filter((r) => r.others.length).map((r) => r.others[0]);
      const sat = bird.filter((o, i) => i && o[0] === bird[i - 1][0] && o[1] === bird[i - 1][1]);
      expect(sat.length / 30, 'seconds the songbird sits in the bush').toBeGreaterThan(1);
      const up = bird.length - 1 - bird.lastIndexOf(sat[sat.length - 1]);
      expect(up / 30, 'starts up before it is hit').toBeGreaterThan(0.05);
      expect(up / 30, 'at the last moment').toBeLessThan(0.6);
      expect(Math.hypot(takes[0].x - bird[bird.length - 1][0], takes[0].y - bird[bird.length - 1][1]), 'the talons on it').toBeLessThan(1.5);
      expect(rows.some((r, i) => i > took + 10 && r.state === 'perch' && r.carry === 'prey'), 'to a perch').toBe(true);
    },
  },
  {
    species: 'Northern Pygmy-Owl', scene: 'yard', behavior: 'tailFlick',
    claim: 'Flicks its long tail up and down, holds it cocked to one side, and bobs its head',
    check({ rows, size }) {
      const up = rows.filter((r, i) => i && r.tailAngle > 0.6 && rows[i - 1].tailAngle <= 0.6);
      expect(up.length, 'flicks').toBe(5);
      expect(rows.filter((r) => Math.abs(r.tailSway) > 0.45).length / 30, 'seconds held to one side').toBeGreaterThan(3);
      const heads = rows.filter((r) => r.state === 'perch' && r.neckExt > 1.05 || r.neck < 0).map((r) => r.bill[1]);
      expect(Math.max(...heads) - Math.min(...heads), 'bobs').toBeGreaterThan(0.15 * size);
    },
  },
  {
    species: 'Western Screech-Owl', scene: 'yard', behavior: 'hoot',
    claim: 'A run of short hoots that speeds up like a ball bouncing to a stop',
    check({ rows }) {
      const hoots = rows.filter((r, i) => i && r.beakOpen > 0.3 && rows[i - 1].beakOpen <= 0.3).map((r) => r.t);
      const gaps = hoots.slice(1).map((t, i) => t - hoots[i]);
      expect(hoots.length).toBeGreaterThanOrEqual(8);
      expect(gaps.every((g, i) => !i || g < gaps[i - 1] + 0.04), 'each gap no longer than the last').toBe(true);
      expect(gaps[0] / gaps[gaps.length - 1], 'speeds up').toBeGreaterThan(2);
      expect(bubbles(rows), 'one word a note').toEqual(hoots.map(() => 'boo'));
    },
  },
  {
    species: 'Western Screech-Owl', scene: 'yard', behavior: 'stubPose',
    claim: 'Stands tall and thin, raises its ear tufts, closes its eyes to slits and stays perfectly still',
    check({ rows, size }) {
      const thin = rows.filter((r) => r.puff === -1).slice(2, -2);
      expect(thin.length / 30, 'seconds').toBeGreaterThan(2.5);
      expect(thin.every((r) => r.pitch > 1.2 && r.crest === 1 && r.eyeShut >= 0.5 && r.eyeShut < 1), 'upright, tufts up, eyes to slits').toBe(true);
      expect(new Set(thin.map((r) => `${r.x} ${r.y} ${r.bill}`)).size, 'still').toBe(1);
      expect(thin[0].bill[1] - rows[0].bill[1], 'taller than at rest').toBeGreaterThan(0.1 * size);
    },
  },
  ...(['Barn Owl', 'Short-eared Owl'] as const).flatMap((species): Claim[] => [
    {
      species, scene: 'yard', behavior: 'forage',
      claim: 'Flies slowly back and forth a few feet over the grass',
      check({ rows, size }) {
        const { search } = owlHunt(rows);
        // From when it is at its height over the grass (it comes up from the ground, or down from a tree), leg by leg between its turns.
        const low = search.slice(search.findIndex((r) => r.alt > 3.5 && r.alt < 5));
        const turns = low.flatMap((r, i) => (i && r.facing !== low[i - 1].facing ? [i] : []));
        const legs = [0, ...turns].map((t, i) => low.slice(t, turns[i])).map((leg) => Math.abs(leg[leg.length - 1].x - leg[0].x));
        expect(legs.filter((l) => l > 20).length, 'long legs, there and back').toBeGreaterThanOrEqual(2);
        expect(Math.max(...low.map((r) => r.alt)), 'a few feet up').toBeLessThan(size);
        expect(Math.min(...low.map((r) => r.alt)), 'its wings clear of the ground').toBeGreaterThan(3.5);
        const cruise = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.yard)).cruise;
        expect(low.reduce((n, r) => n + r.speed, 0) / low.length, 'slowly').toBeLessThan(0.85 * cruise);
        if (species === 'Short-eared Owl') expect(low.filter((r) => Math.abs(r.flap - 0.25) < 0.02).length / 30, 'seconds gliding with the wings in a slight V').toBeGreaterThan(0.5);
      },
    },
    {
      species, scene: 'yard', behavior: 'forage',
      claim: 'Dives head first, and at the last instant swings its legs forward to strike',
      check({ rows, takes, size }) {
        const { took } = owlHunt(rows);
        const last = rows.slice(took - 25, took);
        const dive = last.filter((r) => r.pitch < -0.7 && r.feet === 0);
        expect(dive.length / 30, 'seconds head first').toBeGreaterThan(0.1);
        expect(dive.every((r) => (r.bill[0] - r.x) * r.facing > 0 && r.bill[1] < r.y), 'the face leads, down').toBe(true);
        expect(last.filter((r) => r.feet > 0).length / 30, 'seconds with the feet out').toBeLessThan(0.4);
        const strike = rows[took - 1];
        expect([strike.feet > 1.4, strike.headThrust < -0.5], 'feet forward, head back').toEqual([true, true]);
        expect(Math.hypot(strike.foot[0] - takes[0].x, strike.foot[1] - takes[0].y), 'the talons on the vole').toBeLessThan(0.2 * size);
        const bites = rows.slice(took).filter((r) => r.carry === 'vole' && r.state === 'ground' && r.head < -1.8);
        expect(Math.min(...bites.map((r) => Math.hypot(r.bill[0] - r.foot[0], r.bill[1] - r.foot[1]))), 'the bill at its feet').toBeLessThan(0.2 * size);
        expect([...new Set(rows.slice(took).filter((r) => r.carry === 'vole').map((r) => r.carrySize))], 'less left with each bite').toEqual([1, 0.85, 0.72, 0.61]);
      },
    },
  ]),
  ...(['adult', 'female'] as const).map((variant): Claim => ({
    species: 'Short-eared Owl', scene: 'yard', behavior: 'skyDance', variant,
    claim: `The male spirals up, hovers with a run of hoots, then dives, clapping his wings under his body (${variant === 'female' ? 'she watches' : 'she comes to watch'})`,
    check({ rows, size }) {
      const shown = rows.filter((r) => r.others.length === 1);
      if (variant === 'female') {
        expect(new Set(rows.slice(-300).map((r) => `${r.x} ${r.y}`)).size, 'she stays on her post').toBe(1);
        expect(Math.max(...shown.map((r) => r.others[0][1])), 'a male goes high up').toBeGreaterThan(30);
        expect(rows.every((r) => r.speech !== 'hoo-hoo-hoo-hoo-hoo-hoo'), 'he does the hooting').toBe(true);
      } else {
        const hoots = rows.filter((r) => r.speech?.startsWith('hoo-')), claps = rows.filter((r) => r.speech?.startsWith('clap'));
        const climb = rows.slice(rows.findIndex((r) => r.state === 'air' && r.y > 9), rows.indexOf(hoots[0]));
        expect(climb.filter((r, i) => i && r.facing !== climb[i - 1].facing).length, 'round and round').toBeGreaterThanOrEqual(3);
        expect(hoots[0].y - climb[0].y, 'up').toBeGreaterThan(3 * size);
        expect(Math.max(...hoots.map((r) => r.x)) - Math.min(...hoots.map((r) => r.x)), 'hangs there').toBeLessThan(0.4 * size);
        const down = claps.filter((r) => r.state === 'air');
        expect(down[0].y - down[down.length - 1].y, 'dives').toBeGreaterThan(3 * size);
        expect(down.filter((r, i) => i && r.flap < -1.1 && down[i - 1].flap >= -1.1).length, 'claps, below the body').toBeGreaterThanOrEqual(3);
        expect(claps.filter((r) => r.flap === 0.2).length / 30, 'seconds the word stays up after the claps').toBeLessThan(0.2);
      }
      const sat = shown.filter((r) => r.state !== 'air' && r.others[0][1] < 7);
      expect(Math.min(...sat.map((r) => Math.abs(r.others[0][0] - r.x))), 'two birds, not one').toBeGreaterThan(MIN_GAP * size);
    },
  })),
  // The rest of the pounce and the head swivel are the Barred Owl's, checked there.
  {
    species: 'Northern Saw-whet Owl', scene: 'yard', behavior: 'forage',
    claim: 'Sits quietly on a low perch, stares down at a vole, then swoops on open wings and throws its feet forward',
    check({ rows, takes, size }) {
      const { off, swoop, out, took } = owlStrike(rows, 0.5);
      const sat = rows.slice(0, off);
      expect(sat[off - 1].y, 'a low perch').toBeLessThan(0.35 * Math.max(...HABITATS.yard.perches.map((q) => q.y)));
      expect(sat.filter((r) => r.head < -0.95 && r.prey && (r.prey[0] - r.x) * r.facing > 0).length / 30, 'seconds staring down at it').toBeGreaterThan(1);
      expect(swoop.length / 30, 'seconds on set wings, from so low').toBeGreaterThan(0.2);
      expect(swoop.every((r) => r.wings === 'open' && Math.abs(r.flap - 0.6) < 0.15), 'on open wings, not beating').toBe(true);
      expect(rows[took].t - rows[out].t, 'seconds before the catch the feet come out').toBeLessThan(0.8);
      const strike = rows[took - 1];
      expect([strike.feet > 1.4, strike.headThrust < -0.5], 'feet forward, head back').toEqual([true, true]);
      expect(Math.hypot(strike.foot[0] - takes[0].x, strike.foot[1] - takes[0].y), 'the talons on the vole').toBeLessThan(0.2 * size);
      const left = [...new Set(rows.slice(took).filter((r) => r.carry === 'vole').map((r) => r.carrySize))];
      expect(left, 'less of it left with each bite').toEqual([1, 0.85, 0.72, 0.61]);
    },
  },
  {
    species: 'Northern Saw-whet Owl', scene: 'yard', behavior: 'hoot',
    claim: 'An even string of toots, about two a second, on and on',
    check({ rows }) {
      const toots = rows.filter((r, i) => i && r.beakOpen > 0.3 && rows[i - 1].beakOpen <= 0.3).map((r) => r.t);
      const gaps = toots.slice(1).map((t, i) => t - toots[i]);
      expect(toots.length).toBeGreaterThanOrEqual(20);
      expect(gaps.length / (toots[toots.length - 1] - toots[0]), 'a second').toBeCloseTo(2, 0);
      expect(Math.max(...gaps) - Math.min(...gaps), 'even').toBeLessThan(0.1);
    },
  },
  {
    species: 'Northern Saw-whet Owl', scene: 'yard', behavior: 'dozeRoost',
    claim: 'Sits still on a low branch of a dense evergreen, partway out from the trunk; small songbirds gather round it',
    check({ rows, size }) {
      const sat = rows.slice(rows.map((r) => r.state).lastIndexOf('air') + 1);
      const { trunks, perches, boughs } = HABITATS.yard;
      expect(new Set(sat.map((r) => `${r.x} ${r.y} ${r.facing}`)).size, 'never shifts, or flies from them').toBe(1);
      expect(sat[0].y, 'low').toBeLessThan(0.35 * Math.max(...perches.map((q) => q.y)));
      const out = sat[0].x - trunks[0].x;
      // The lowest boughs, from the trunk to their tips.
      expect(out / boughs![0].half, 'midway along it').toBeGreaterThan(0.3);
      expect(out / boughs![0].half).toBeLessThan(0.7);
      const calm = sat.filter((r) => r.others.length === 0);
      expect(calm.length / 30, 'seconds undisturbed').toBeGreaterThan(1.5);
      const small = drawLength(0.12);
      const across = sat.filter((r) => r.others.some((o) => Math.abs(o[0] - r.x) < 0.25 * size + 0.5 * small && o[1] > r.y - 0.8 * small && o[1] < r.y + size));
      // One flies across it for a moment in 7% of 1,600 runs, for longer than this in 1.2%, before the birds let their legs down to land and after (107 and 20, then 116 and 18).
      expect(across.length / 30, 'seconds with one drawn across the owl').toBeLessThan(0.35);
      const near = sat.map((r) => r.others.filter((o) => Math.hypot(o[0] - r.x, o[1] - r.y) < 2.7 * size));
      expect(near.filter((o) => o.length >= 5).length / 30, 'seconds with most of the seven round it').toBeGreaterThan(4);
      const x = sat[0].x;
      expect(near.filter((o) => o.some((q) => q[0] < x - size / 2) && o.some((q) => q[0] > x + size / 2)).length / 30, 'seconds with some on both sides').toBeGreaterThan(2);
      const first = sat.find((r) => r.others.length)!;
      expect(Math.min(...first.others.map((o) => Math.hypot(o[0] - first.x, o[1] - first.y))), 'in from out of sight').toBeGreaterThan(20);
    },
  },
  {
    species: 'Northern Saw-whet Owl', scene: 'yard', behavior: 'dozeRoost',
    claim: 'Under threat it freezes: it stretches thin, like a branch stub, with one wing drawn across its front',
    check({ rows, size }) {
      // Without the frames at either end, which can be a hair short of the pose.
      const thin = rows.filter((r) => r.puff === -1).slice(2, -2);
      expect(thin.length / 30, 'seconds').toBeGreaterThan(7);
      expect(thin.every((r) => r.wingAcross === 1 && r.pitch > 1.2 && r.eyeShut === 0), 'upright, a wing across, watching').toBe(true);
      expect(new Set(thin.map((r) => `${r.x} ${r.y} ${r.bill}`)).size, 'frozen').toBe(1);
      const met = rows.filter((r) => r.others.some((o) => Math.hypot(o[0] - r.x, o[1] - r.y) < 2 * size));
      expect(met.filter((r) => r.t > met[0].t + 0.6).every((r) => r.puff === -1), 'as long as they are near').toBe(true);
      const calm = rows.find((r) => r.puff === 0.5)!;
      expect(thin[0].bill[1] - calm.bill[1], 'taller than at rest').toBeGreaterThan(0.1 * size);
      const end = rows[rows.length - 1];
      expect([end.puff, end.wingAcross], 'then eases back').toEqual([0, 0]);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'Flies slowly 30 to 100 feet over the water (high up the stage: heights are relative)',
    check({ rows, size }) {
      const { hover } = ospreyDive(rows);
      const search = rows.slice(0, hover).filter((r) => r.alt > 25 && r.x > 64);
      expect(search.length / 30, 'searches a while').toBeGreaterThan(2.5);
      expect(Math.max(...search.map((r) => r.x)) - Math.min(...search.map((r) => r.x)), 'along the water').toBeGreaterThan(20);
      expect(new Set(search.map((r) => r.facing)).size, 'and back').toBe(2);
      const pace = search.map((r) => r.speed).sort((a, b) => a - b)[Math.floor(search.length / 2)];
      expect(pace, 'slowly').toBeLessThan(0.6 * new (SPECIES.find((c) => c.taxon.common === 'Osprey')!)(new World(HABITATS.beach)).cruise);
      expect(rows[hover].alt / size, 'several body lengths up').toBeGreaterThan(3);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'Stops and hovers with its legs dangling',
    check({ rows, size }) {
      const { hover, top } = ospreyDive(rows);
      const hung = rows.slice(hover, top);
      expect(hung.length / 30, 'for a second or more').toBeGreaterThan(1.5);
      expect(hung.every((r) => r.speed < 5 && r.wings === 'open'), 'in one place').toBe(true);
      expect(Math.max(...hung.map((r) => r.x)) - Math.min(...hung.map((r) => r.x))).toBeLessThan(size / 2);
      expect(hung.every((r) => r.y - r.foot[1] > 0.2 * size), 'legs hanging').toBe(true);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'The fish is as big in the water as it is in the feet, and lies the same way',
    check({ rows, size }) {
      const { top, hit } = ospreyDive(rows);
      const before = rows.slice(top, hit);
      expect(before.every((r) => r.prey && Math.abs(r.preyScale * 1.5 - 0.3 * HELD_FISH.fish * size) < 0.05), 'its held size all the way down').toBe(true);
      // The fish faces the shore (plungeDive), as the bird does when it takes it.
      expect(rows[hit].facing).toBe(-1);
      const [px, py] = rows[hit - 1].prey!, [fx, fy] = rows[hit].foot;
      expect(Math.hypot(px - fx, py - fy), 'taken where it shows').toBeLessThan(1.5);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'At the last second throws its wings back and its feet forward and hits the water feet-first',
    check({ rows }) {
      const { top, hit } = ospreyDive(rows);
      const fall = rows.slice(top, hit);
      expect(fall[Math.floor(fall.length / 2)].feet, 'legs out of the way on the way down').toBe(0);
      const out = fall.findIndex((r, i) => i > fall.length / 3 && r.feet > 0.1);
      expect((fall.length - out) / 30, 'feet out only in the last second').toBeLessThan(0.6);
      const last = fall[fall.length - 1];
      expect(last.feet, 'feet thrust forward').toBeGreaterThan(1.9);
      expect(last.sweep, 'wings back').toBeGreaterThan(0.8);
      expect(last.flap, 'and up').toBeGreaterThan(0.6);
      expect(last.foot[1], 'the talons lowest').toBeLessThan(last.bill[1] - 1);
      expect((last.foot[0] - last.bill[0]) * last.facing, 'and out ahead of the bill').toBeGreaterThan(0);
      const [a, b] = [fall[0], last];
      expect(Math.abs(b.x - a.x), '45 degrees to nearly vertical').toBeLessThan(a.y - b.y);
      expect(rows[hit].carry, 'takes the fish as the talons go in').toBe('fish');
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'In a big splash, going right under',
    check({ rows, size }) {
      const { hit } = ospreyDive(rows);
      const after = rows.slice(hit, hit + 24);
      expect(Math.max(...after.map((r) => r.splash)), 'spray over a body length high').toBeGreaterThan(size);
      expect(after.some((r) => r.state === 'under' && r.alt < -0.45 * size && r.bill[1] < -1), 'under to over its back and head').toBe(true);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'Rises heavily: labors at the surface, then a climb on slow, deep beats that starts slow',
    check({ rows, size }) {
      const { hit } = ospreyDive(rows);
      const shake = rows.findIndex((r, i) => i > hit && Math.abs(r.shake) > 0.1);
      const out = rows.slice(hit + 10, shake);
      const at = out.filter((r) => Math.abs(r.y) < 0.15 * size);
      expect(at.length / 30, 'at the surface').toBeGreaterThan(0.5);
      const climb = out.slice(out.lastIndexOf(at[at.length - 1]) + 1);
      expect(climb.length / 30, 'takes a while').toBeGreaterThan(1);
      const pace = (part: typeof climb) => part.reduce((n, r) => n + r.speed, 0) / part.length;
      const third = Math.floor(climb.length / 3);
      expect(pace(climb.slice(0, third)), 'slow at first').toBeLessThan(0.75 * pace(climb.slice(-third)));
      expect(climb.every((r) => r.wings === 'open'), 'no gliding').toBe(true);
      expect(Math.min(...climb.map((r) => r.flap)), 'deep down').toBeLessThan(-0.8);
      expect(Math.max(...climb.map((r) => r.flap)), 'and up').toBeGreaterThan(0.8);
      const beats = climb.filter((r, i) => i > 0 && r.flap >= 0 && climb[i - 1].flap < 0).length;
      expect(beats / (climb.length / 30), 'slower than its usual 4 a second').toBeLessThan(3.5);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'Carries the fish in its feet, clear below the body, from the catch to the perch',
    check({ rows, size }) {
      const { hit } = ospreyDive(rows);
      const perched = rows.findIndex((r, i) => i > hit && r.state === 'perch');
      const carried = rows.slice(hit, perched);
      expect(carried.every((r) => r.carry === 'fish' && r.feet > 0.4), 'legs down to the fish all the way').toBe(true);
      // The body's lower edge is 0.19 of its length under its center.
      expect(carried.filter((r) => Math.abs(r.roll) < 0.3).every((r) => Math.hypot(r.foot[0] - r.x, r.foot[1] - r.keel - 0.19 * size) > 0.24 * size), 'below the belly').toBe(true);
    },
  },
  {
    species: 'Osprey', scene: 'beach', behavior: 'forage',
    claim: 'Rises heavily, shakes like a dog in midair and carries the fish head-first',
    check({ rows }) {
      const { hit } = ospreyDive(rows);
      const up = rows.findIndex((r, i) => i > hit + 5 && r.state === 'air');
      const shake = rows.findIndex((r, i) => i > up && Math.abs(r.shake) > 0.1);
      const climb = rows.slice(up, shake);
      expect(climb.length / 30, 'takes a while to climb').toBeGreaterThan(0.8);
      expect(climb.reduce((n, r) => n + r.speed, 0) / climb.length, 'slowly').toBeLessThan(12);
      const shaking = rows.slice(shake, shake + 30).filter((r) => r.shake !== 0);
      const swings = shaking.filter((r, i) => i > 0 && r.shake * shaking[i - 1].shake < 0).length;
      expect(swings, 'to and fro several times').toBeGreaterThanOrEqual(5);
      expect(shaking.every((r) => r.state === 'air' && r.alt > 5), 'in midair').toBe(true);
      const perched = rows.findIndex((r, i) => i > shake && r.state === 'perch');
      expect(rows.slice(hit, perched).every((r) => r.carry === 'fish'), 'fish in its feet all the way').toBe(true);
    },
  },
  {
    species: 'Brown Pelican', scene: 'beach', behavior: 'forage',
    claim: 'Circles 30 feet or more above the water, sometimes as high as 60 (high up the stage: heights are relative)',
    check({ rows, events }) {
      const dive = events.find((e) => e.from === 'air' && (e.to === 'under' || e.to === 'afloat'));
      expect(dive, 'dives').toBeDefined();
      expect(dive!.peakAlt, 'drops from high up the stage (51 tall)').toBeGreaterThanOrEqual(30);
      expect(plunge(rows).top, 'tips over into a dive high up').toBeGreaterThan(-1);
      const high = rows.slice(0, plunge(rows).top).filter((r) => r.state === 'air' && r.alt > 25 && r.x > 58);
      expect(new Set(high.map((r) => r.facing)).size, 'round a circle up there: one way, then back').toBe(2);
    },
  },
  {
    species: 'Brown Pelican', scene: 'beach', behavior: 'forage',
    claim: 'Swings the wings back and drops headfirst, twisting',
    check({ rows }) {
      const { entry, drop } = plunge(rows);
      // Past the tip-over (the first 0.4 s), down to the water.
      const fall = drop.slice(12);
      expect(fall.length, 'a long drop').toBeGreaterThan(15);
      expect(fall.every((r) => r.wings === 'open' && r.sweep >= 0.6 && r.flap >= 0.5), 'wings swept back and raised, not tucked').toBe(true);
      expect(Math.max(...fall.map((r) => r.roll)), 'twists on the way down').toBeGreaterThanOrEqual(0.6);
      const at = rows[entry - 1];
      expect(at.pitch, 'steep').toBeLessThanOrEqual(-1.3);
      expect(at.head, 'bill first').toBeLessThanOrEqual(-1.2);
      const [a, b] = [drop[0], drop[drop.length - 1]];
      expect(Math.abs(b.x - a.x), 'near vertical: far more down than across').toBeLessThan(0.35 * (a.y - b.y));
    },
  },
  {
    species: 'Brown Pelican', scene: 'beach', behavior: 'forage',
    claim: 'With a huge splash',
    check({ rows, size }) {
      const { entry } = plunge(rows);
      const spray = rows.slice(entry, entry + 45).map((r) => r.splash);
      expect(Math.max(...spray), 'a column of spray over a body length tall').toBeGreaterThanOrEqual(1.2 * size);
      expect(Math.max(...spray), 'no taller than twice the bird [ML 668065260]').toBeLessThanOrEqual(2 * size);
    },
  },
  {
    species: 'Brown Pelican', scene: 'beach', behavior: 'forage',
    claim: 'Comes up with the pouch full of water, tips the bill down to drain it, then throws its head back to swallow',
    check({ rows }) {
      const afloat = plunge(rows).after.filter((r) => r.state === 'afloat');
      const full = afloat.findIndex((r) => r.throat >= 0.9);
      expect(full, 'pouch full on the water').toBeGreaterThan(-1);
      const drain = afloat.slice(full).filter((r) => r.head <= -0.9 && r.carry);
      expect(drain.length / 30, 'bill held down for a second or more').toBeGreaterThanOrEqual(1);
      expect(drain[drain.length - 1].throat, 'the pouch empties').toBeLessThan(drain[0].throat - 0.5);
      const toss = afloat.findIndex((r) => r.head >= 0.8 && r.carry && r.t > drain[drain.length - 1].t);
      expect(toss, 'head thrown back, bill up, after draining').toBeGreaterThan(-1);
      expect(afloat.slice(toss).some((r) => !r.carry), 'then swallows').toBe(true);
    },
  },
  {
    species: 'Brown Pelican', scene: 'beach', behavior: 'skim',
    claim: 'Glides in a line just above the water, rising and falling with the swells, a few heavy flaps and then a long glide',
    check({ rows, size }) {
      // Out over the water, from when it is first down low to when it comes down on the water.
      const low = rows.findIndex((r) => r.state === 'air' && r.x > 62 && r.alt < 3);
      const end = rows.findIndex((r, i) => i > low && r.state !== 'air');
      // Less the last half second, coming down onto the water.
      const run = rows.slice(low, end - 15);
      expect(run.length / 30, 'a long run low over the water').toBeGreaterThanOrEqual(1.2);
      expect(Math.max(...run.map((r) => r.alt)), 'just above it').toBeLessThanOrEqual(0.3 * size);
      expect(Math.min(...run.map((r) => r.alt)), 'never in it').toBeGreaterThan(0.3);
      const alts = run.map((r) => r.alt);
      expect(Math.max(...alts) - Math.min(...alts), 'rising and falling').toBeGreaterThanOrEqual(0.8);
      expect(new Set(run.map((r) => r.facing)).size, 'one way: it never turns back').toBe(1);
      // Glides: wings held set (flap 0.12) frame after frame.
      const set = (r: Trace['rows'][number]) => r.flap === 0.12;
      const glide = run.reduce((best, r, i) => (set(r) ? Math.max(best, i - run.slice(0, i + 1).map(set).lastIndexOf(false)) : best), 0) / 30;
      const flapping = run.filter((r) => !set(r)).length / 30;
      expect(glide, 'a long glide').toBeGreaterThanOrEqual(1.2);
      expect(glide, 'longer than the flapping').toBeGreaterThan(flapping);
      expect(flapping, 'and some flapping').toBeGreaterThan(0.5);
    },
  },
  {
    species: 'Downy Woodpecker', scene: 'yard', behavior: 'forage',
    claim: 'Hitches up the trunk in jerks, springing with both feet at once',
    check({ rows, size }) {
      const hs = hitches(rows);
      const ups = hs.filter((h) => !h.around && h.dy > 0);
      expect(ups.length, 'hitches up').toBeGreaterThanOrEqual(3);
      // A jerk: a quick move of under half a body length, from a crouch (gathering) that it springs out of.
      for (const h of ups) {
        expect(h.secs, `at ${h.t}s: quick`).toBeLessThanOrEqual(0.15);
        expect(h.dy, `at ${h.t}s: a short hop`).toBeLessThanOrEqual(0.45 * size);
        expect(h.gather, `at ${h.t}s: crouches first`).toBeGreaterThanOrEqual(0.3);
        expect(h.end, `at ${h.t}s: legs straight at the end`).toBeLessThan(0.1);
      }
      expect(rows[rows.length - 1].y - rows.find(clingRow)!.y, 'ends higher up than it started').toBeGreaterThan(size);
    },
  },
  {
    species: 'Downy Woodpecker', scene: 'yard', behavior: 'forage',
    claim: 'Also works sideways and down the trunk',
    check({ rows }) {
      const hs = hitches(rows);
      // Down: a stretch of hitches back down the bark, tail first (head still up), not one slip.
      const downs = hs.filter((h) => h.dy < 0 && !h.around);
      expect(downs.length, 'hitches down').toBeGreaterThanOrEqual(2);
      for (const h of downs) {
        const r = rows.find((k) => k.t === h.t)!;
        expect(!headDown(r), `at ${h.t}s: down tail first`).toBe(true);
        expect(h.gather, `at ${h.t}s: springs down like it springs up`).toBeGreaterThanOrEqual(0.3);
      }
      // Round the trunk it moves across the bark a little each frame (foreshortened), never in a jump.
      for (let i = 1; i < rows.length; i++)
        if (clingRow(rows[i]) && clingRow(rows[i - 1]))
          expect(Math.abs(rows[i].x - rows[i - 1].x), `at ${rows[i].t}s: no jump across the bark`).toBeLessThanOrEqual(0.3);
    },
  },
  {
    species: 'Downy Woodpecker', scene: 'yard', behavior: 'stemProbe',
    claim: 'Perches on top of a tall weed and hammers at a gall to get the larva inside, then moves on',
    check({ rows, pecks }) {
      // Stands on a stalk's top (not clinging) before going down it.
      const tops = GALLS.filter((g) => rows.some((r) => r.state === 'perch' && r.rotation === 0 && Math.abs(r.x - g.x) < 0.3 && Math.abs(r.y - (g.y + GALL_TOP)) < 0.3));
      expect(tops.length, 'perches on top of the stalks').toBeGreaterThanOrEqual(2);
      // Takes the larva with the bill at a gall, clinging to its stem.
      const takes = rows.filter((r, i) => i > 0 && r.carry === 'insect' && !rows[i - 1].carry);
      const at = takes.map((r) => GALLS.find((g) => Math.hypot(r.bill[0] - g.x, r.bill[1] - g.y) < 0.3));
      expect(takes.length, 'takes').toBeGreaterThanOrEqual(2);
      expect(at.every(Boolean), 'each take at a gall').toBe(true);
      expect(takes.every(clingRow), 'clinging to the stem').toBe(true);
      expect(new Set(at).size, 'moves on to another stalk').toBeGreaterThanOrEqual(2);
      // Hammers: full jabs, several in a row, at each gall.
      expect(pecks.every((k) => k.depth === 1 && k.n >= 3), 'hard jabs in runs').toBe(true);
    },
  },
  {
    species: 'Pileated Woodpecker', scene: 'yard', behavior: 'forage',
    claim: 'Braces its tail, pulls its long neck far back, and hits the dead wood with powerful single blows',
    check({ rows }) {
      const ups = windups(rows);
      expect(ups.length, 'blows').toBeGreaterThanOrEqual(8);
      // Single blows, each its own wind-up, not a roll.
      for (let i = 1; i < ups.length; i++) expect(ups[i].t - ups[i - 1].t, `at ${ups[i].t}s: a separate blow`).toBeGreaterThanOrEqual(0.3);
      // On the trunk it flew to (it may start the run clinging where it spawned).
      const clinging = rows.slice(rows.findIndex((r) => r.state === 'air')).filter(clingRow);
      // The neck stretched far back (half again its length) at the top of each wind-up, the body staying upright.
      expect(Math.max(...clinging.map((r) => r.neckExt)), 'neck pulled far back').toBeGreaterThanOrEqual(1.4);
      expect(Math.max(...clinging.map((r) => r.pitch)), 'body upright, not thrown back').toBeLessThanOrEqual(0.3);
      const digging = clinging.filter((r) => r.t >= ups[0].t && r.t <= ups.at(-1)!.t);
      expect(digging.every((r) => r.tailAngle === -0.5), 'tail braced on the bark through every blow').toBe(true);
    },
  },
  {
    species: 'Pileated Woodpecker', scene: 'yard', behavior: 'forage',
    claim: 'Leaves rectangular holes this big, often a foot or more long; large chips pile up on the ground below',
    check({ rows, size }) {
      const biggest = rows.flatMap((r) => r.holes).sort((a, b) => b[3] - a[3])[0];
      expect(biggest, 'cuts a hole').toBeTruthy();
      // A foot long (to scale), never past it, and taller than wide: a rectangle on the trunk it works.
      expect(biggest[3]).toBeCloseTo(pileatedFoot(size), 1);
      expect(biggest[3], 'longer than wide').toBeGreaterThan(2 * biggest[2]);
      const trunk = HABITATS.yard.trunks.find((t) => Math.abs(t.x - biggest[0]) < t.width / 2)!;
      expect(trunk, 'on a trunk').toBeTruthy();
      expect(Math.abs(biggest[0] - trunk.x) + biggest[2] / 2, 'inside the bark').toBeLessThanOrEqual(trunk.width / 2);
      // It grows as the bird works, blow by blow.
      const sizes = [...new Set(rows.filter((r) => r.holes.length).map((r) => r.holes[0][3]))];
      expect(sizes.length, 'grows blow by blow').toBeGreaterThanOrEqual(8);
      // The chips stay where they fall, bigger than the usual chips (0.18).
      const end = rows.filter((r) => r.holes.length).at(-1)!;
      expect(end.chipsDown, 'chips lying on the ground').toBeGreaterThanOrEqual(20);
      expect(end.chipR, 'large chips').toBeGreaterThanOrEqual(0.3);
      // Nothing runs down: hole and chips are gone when the behavior ends.
      expect(rows.at(-1)!.holes.length + rows.at(-1)!.chipsDown, 'gone at the end').toBe(0);
    },
  },
  {
    species: 'Red-breasted Sapsucker', scene: 'yard', behavior: 'forage',
    claim: 'Drills rows of small, shallow wells across a trunk, row above row',
    check({ rows }) {
      const drilled = rows.filter((r) => r.holes.length).at(-1)!.holes;
      expect(drilled.length, 'drills several wells').toBeGreaterThanOrEqual(3);
      const ys = new Set(drilled.map((h) => h[1]));
      expect(ys.size, 'in one horizontal row').toBe(1);
      const top = Math.max(...WELLS.map((u) => u.y));
      expect([...ys][0], 'a row above the patch\'s top row').toBeCloseTo(top + 0.6, 2);
      const xs = drilled.map((h) => h[0]);
      expect(Math.max(...xs) - Math.min(...xs), 'across the trunk').toBeGreaterThanOrEqual(0.6);
      expect(drilled.every((h) => h[2] === WELL.w && h[3] === WELL.h && h[2] > h[3]), 'small, wider than tall').toBe(true);
      // One after another along the row, not all at once.
      const counts = [...new Set(rows.map((r) => r.holes.length))];
      expect(counts, 'one well at a time').toEqual(expect.arrayContaining([1, 2, 3]));
      expect(rows.at(-1)!.holes.length, 'gone at the end').toBe(0);
    },
  },
  {
    species: 'Red-breasted Sapsucker', scene: 'yard', behavior: 'forage',
    claim: 'Stays near its wells and laps up the sap that seeps out',
    check({ rows }) {
      // Lapping: bill a little open at a well, the head dipping.
      const at = (r: Trace['rows'][number]) => WELLS.find((u) => Math.hypot(r.bill[0] - u.x, r.bill[1] - u.y) < 0.3);
      const laps = rows.filter((r) => clingRow(r) && r.beakOpen > 0.1 && at(r));
      const wells = new Set(laps.map(at));
      expect(wells.size, 'laps at several wells').toBeGreaterThanOrEqual(3);
      expect(new Set(laps.map((r) => r.head)).size, 'the head dips as it laps').toBeGreaterThan(5);
      // From the first lap to the last it never goes far from the wells.
      const span = rows.slice(rows.indexOf(laps[0]), rows.indexOf(laps.at(-1)!) + 1);
      expect(Math.max(...span.map((r) => Math.abs(r.x - OAK.x))), 'stays near').toBeLessThanOrEqual(8);
    },
  },
  {
    species: 'Red-breasted Sapsucker', scene: 'yard', behavior: 'forage',
    claim: 'Chasing off other birds',
    check({ rows }) {
      const i = rows.findIndex((r) => r.others.some(([x, y]) => Math.hypot(x - OAK.x, y - 8) < 6));
      expect(i, 'another bird comes to the wells').toBeGreaterThan(0);
      // It leaves the bark and goes at it.
      const j = rows.findIndex((r, k) => k > i && r.state === 'air');
      expect(j, 'flies at it').toBeGreaterThan(i);
      const gap = (r: Trace['rows'][number]) => Math.hypot(r.x - r.others[0][0], r.y - r.others[0][1]);
      expect(Math.min(...rows.slice(j, j + 30).filter((r) => r.others.length).map(gap)), 'within a body length of it').toBeLessThan(5.7);
      // The other bird goes, and the sapsucker is back on the wells' tree.
      const back = rows.findIndex((r, k) => k > j && clingRow(r));
      expect(Math.abs(rows[back].x - OAK.x), 'back at the wells').toBeLessThanOrEqual(OAK.width / 2 + 0.05);
      const out = rows.find((r, k) => k > j && r.others.every(([x, y]) => x < -2 || x > 102 || y > 52));
      expect(out, 'the other bird leaves the scene').toBeTruthy();
    },
  },
  {
    species: 'Red-breasted Sapsucker', scene: 'yard', behavior: 'forage',
    claim: 'The visitor flies in and away at its own cruising speed',
    check({ rows }) {
      // Rows are 1/30 s apart (their t is rounded to 0.01, too coarse for a speed).
      const seen = rows.filter((r) => r.others.length);
      const v = seen.slice(1).map((r, k) => {
        const [x0, y0] = seen[k].others[0], [x1, y1] = r.others[0];
        return Math.hypot(x1 - x0, y1 - y0) * 30;
      });
      const cruise = seen[0].others[0][2];
      // In: from the start until it slows into the hover or onto the bark (the last few units). Away: once it is going.
      const stop = v.findIndex((s) => s < 1);
      expect(stop, 'it stops at the wells').toBeGreaterThan(10);
      const into = v.slice(0, stop).filter((s) => s > 0.6 * cruise);
      const go = v.findIndex((s, k) => k > stop && s > 1);
      const away = v.slice(go + 6, -1);
      const median = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1];
      expect(into.length / stop, 'most of the way in is at speed').toBeGreaterThan(0.8);
      for (const [name, a] of [['in', into], ['away', away]] as const) {
        expect(a.length, `${name}: frames`).toBeGreaterThan(5);
        expect(median(a) / cruise, `${name}: median speed / cruise`).toBeGreaterThan(0.8);
        expect(median(a) / cruise, `${name}: median speed / cruise`).toBeLessThan(1.2);
      }
    },
  },
  {
    species: 'Red-breasted Sapsucker', scene: 'yard', behavior: 'drum',
    claim: 'Not a smooth roll: an irregular, stuttering drum',
    check({ rows }) {
      const ts = strokes(rows);
      const gaps = ts.slice(1).map((t, i) => t - ts[i]).filter((g) => g < 1);
      expect(gaps.length, 'strokes').toBeGreaterThanOrEqual(12);
      // Gaps short and long mixed: the longest at least three times the shortest, and short ones after long ones.
      expect(Math.max(...gaps) / Math.min(...gaps)).toBeGreaterThanOrEqual(3);
      const turns = gaps.slice(1).filter((g, k) => g < gaps[k] * 0.6).length;
      expect(turns, 'quick strokes after slow ones, not a steady slowing').toBeGreaterThanOrEqual(3);
    },
  },
  {
    species: 'Brown Pelican', scene: 'beach', behavior: 'lineFlight',
    claim: 'Pelicans travel in single file low over the waves, flapping and gliding in unison',
    check({ birds, size }) {
      const aloft = allAloft(birds);
      expect(aloft.length / 30, 'the whole flock in the air together a while').toBeGreaterThan(1);
      // Strung out in a line: at one height, each bird a good way from the next.
      const file = aloft.filter((fr) => {
        const xs = fr.map((r) => r.x).sort((a, b) => a - b);
        const ys = fr.map((r) => r.alt);
        return Math.max(...ys) - Math.min(...ys) <= 1.5 && xs.slice(1).every((x, i) => x - xs[i] >= 0.5 * size);
      });
      expect(file.length / 30, 'single file for a second or more').toBeGreaterThanOrEqual(1);
      expect(file.every((fr) => fr.every((r) => r.alt <= 0.6 * size)), 'low').toBe(true);
      expect(file.some((fr) => fr.every((r) => r.x > 58)), 'over the water').toBe(true);
      // In step at least 85% of the time: a bird coming down to land beats its wings on its own, and one moving from
      // one leg to the next is a frame out while its wings ease over.
      const step = file.filter((fr) => Math.max(...fr.map((r) => r.flap)) - Math.min(...fr.map((r) => r.flap)) < 0.05);
      expect(step.length / file.length, 'wings in step').toBeGreaterThanOrEqual(0.85);
      expect(file.some((fr) => fr[0].flap === 0.12) && file.some((fr) => fr[0].flap !== 0.12), 'flapping and gliding').toBe(true);
    },
  },
  // Loons (research/birds/gaviidae.md: All About Birds, Audubon, BirdWeb, Minnesota DNR, Missouri DOC, Kenow et al. 2023).
  ...['Common Loon', 'Pacific Loon', 'Horned Grebe', 'Pied-billed Grebe'].map((species): Claim => ({
    species, scene: 'beach', behavior: 'fly',
    claim: 'A long flapping, pattering run across the water before it lifts, then fast, straight flight with the neck stretched out',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      const run = rows.slice(0, up).filter((r) => r.patter > 0.9);
      expect(Math.abs(run.at(-1)!.x - run[0].x) / size, 'a long run, body lengths').toBeGreaterThan(2);
      expect(Math.max(...run.map((r) => r.flap)) - Math.min(...run.map((r) => r.flap)), 'flapping').toBeGreaterThan(1.5);
      expect(Math.max(...run.map((r) => r.stride)) - Math.min(...run.map((r) => r.stride)), 'feet pattering').toBeGreaterThan(1.5);
      expect(Math.max(...run.map((r) => r.splash)), 'spray at the feet').toBeGreaterThan(0);
      const air = rows.filter((r) => r.state === 'air');
      expect(air[0].facing, 'on the way it ran').toBe(run.at(-1)!.facing);
      expect(air.slice(1).filter((r, i) => r.facing !== air[i].facing).length, 'one turn, no more').toBe(1);
      // Straight: out to the turn, it never strays far from the line between its ends.
      const out = air.slice(0, air.findIndex((r) => r.facing !== air[0].facing));
      const [a, b] = [out[0], out.at(-1)!];
      for (const r of out) expect(Math.abs(r.y - (a.y + ((b.y - a.y) * (r.x - a.x)) / (b.x - a.x))) / size, 'straight').toBeLessThan(0.25);
      expect(Math.max(...air.map((r) => r.speed)), 'faster than it runs').toBeGreaterThan(2 * Math.max(...run.map((r) => r.speed)));
      expect(Math.min(...air.slice(2, -2).map((r) => r.neckExt)), 'neck stretched out').toBeGreaterThan(1.3);
      expect(rows.at(-1)!.state, 'down on the water').toBe('afloat');
    },
  })),
  {
    species: 'Common Loon', scene: 'beach', behavior: 'fly',
    claim: 'Steady, shallow wingbeats, the big feet trailing past the short tail',
    check({ rows }) {
      const air = rows.filter((r) => r.state === 'air').slice(3, -3);
      expect(air.every((r) => r.wings === 'open'), 'no glides').toBe(true);
      expect(Math.max(...air.map((r) => Math.abs(r.flap))), 'shallow').toBeLessThan(0.55);
      expect(Math.max(...air.map((r) => r.flap)) - Math.min(...air.map((r) => r.flap)), 'beating').toBeGreaterThan(0.5);
      const look = SPECIES.find((c) => c.taxon.common === 'Common Loon')!;
      expect(new look(new World(HABITATS.beach)).look.feetTrail, 'feet past the tail').toBeGreaterThan(0.05);
    },
  },
  {
    species: 'Common Loon', scene: 'beach', behavior: 'forage',
    claim: 'Rides low and swims slowly with the head pushed forward and partly under the water; then slips under with hardly a ripple',
    check({ rows, events }) {
      const dives = events.filter((e) => e.to === 'under');
      expect(dives.length, 'dives').toBeGreaterThanOrEqual(2);
      for (const d of dives) {
        const peer = rows.filter((r) => r.t > d.t - 3 && r.t < d.t && r.state === 'afloat' && r.neck < -0.35 && r.neckExt > 1.1);
        expect(peer.length / 30, 'looking, seconds').toBeGreaterThan(1.5);
        expect(Math.max(...peer.map((r) => r.bill[1])), 'bill under').toBeLessThan(0);
        expect(Math.max(...peer.map((r) => r.x)) - Math.min(...peer.map((r) => r.x)), 'swimming').toBeGreaterThan(1);
        expect(Math.max(...peer.map((r) => r.speed)), 'slowly').toBeLessThan(4);
        const going = rows.filter((r) => r.t > d.t - 0.35 && r.t < d.t + 0.6);
        expect(Math.max(...going.map((r) => r.y)), 'no leap').toBeLessThan(0.05);
        expect(Math.max(...going.map((r) => r.neck)), 'the head never comes up again').toBeLessThan(0.3);
        expect(Math.min(...rows.filter((r) => r.t > d.t - 0.2 && r.t < d.t + 1.2).map((r) => r.pitch)), 'sinks forward, never tail-high').toBeGreaterThan(-0.5);
      }
      expect(new (SPECIES.find((c) => c.taxon.common === 'Common Loon')!)(new World(HABITATS.beach)).look.draft, 'rides low').toBeGreaterThan(0.2);
    },
  },
  {
    species: 'Common Loon', scene: 'beach', behavior: 'forage',
    claim: 'Chases the fish, swimming with its feet, and stays down a long time',
    check({ rows, events, size }) {
      const downs = events.filter((e) => e.to === 'under');
      const ups = events.filter((e) => e.from === 'under');
      downs.forEach((d, i) => {
        expect(ups[i].t - d.t, 'down long, for the app').toBeGreaterThanOrEqual(5);
        const under = rows.filter((r) => r.t > d.t && r.t < ups[i].t);
        const chase = under.filter((r) => r.prey);
        const path = (xs: number[]) => xs.slice(1).reduce((sum, x, k) => sum + Math.abs(x - xs[k]), 0) / size;
        expect(path(chase.map((r) => r.x)), 'swims after it, body lengths').toBeGreaterThan(1.2);
        expect(path(chase.map((r) => r.prey![0])), 'the fish flees, body lengths').toBeGreaterThan(2);
        expect(new Set(chase.map((r) => r.facing)).size, 'turns after it as it doubles back').toBe(2);
        const last = chase.at(-1)!;
        expect(Math.hypot(last.bill[0] - last.prey![0], last.bill[1] - last.prey![1]), 'caught in the bill').toBeLessThan(1);
        expect(under.every((r) => r.wings === 'folded'), 'wings shut').toBe(true);
        expect(Math.max(...under.map((r) => r.stride)) - Math.min(...under.map((r) => r.stride)), 'feet kicking').toBeGreaterThan(1.5);
        expect(under.some((r) => r.carry === 'fish'), 'catches it').toBe(true);
      });
    },
  },
  {
    species: 'Pacific Loon', scene: 'beach', behavior: 'forage',
    claim: 'Dips its head into the water again and again, looking, before it slips under',
    check({ rows, events }) {
      const dives = events.filter((e) => e.to === 'under');
      expect(dives.length, 'dives').toBeGreaterThanOrEqual(2);
      for (const d of dives) {
        const before = rows.filter((r) => r.t > d.t - 5 && r.t < d.t && r.state === 'afloat');
        const dips = before.filter((r, i) => i > 0 && r.bill[1] < -0.5 && before[i - 1].bill[1] >= -0.5).length;
        expect(dips, 'dips').toBeGreaterThanOrEqual(3);
      }
    },
  },
  ...['Pacific Loon', 'Red-throated Loon'].map((species): Claim => ({
    species, scene: 'beach', behavior: 'feedTogether',
    claim: 'Birds feed together, each dipping its head to look underwater before it dives after small fish',
    check({ birds, size }) {
      for (const b of birds) {
        expect(b.rows.some((r) => r.state === 'air'), 'swims to its place').toBe(false);
        const dives = b.events.filter((e) => e.to === 'under');
        expect(dives.length, 'each dives').toBeGreaterThanOrEqual(1);
        for (const d of dives) expect(b.rows.some((r) => r.t > d.t - 1 && r.t < d.t && r.bill[1] < 0), 'looks first').toBe(true);
        // Every fish it comes up with was drawn, at its bill as it took it.
        b.rows.forEach((r, i) => {
          if (!i || r.carry !== 'fish' || b.rows[i - 1].carry === 'fish') return;
          // Both from the row before: with the fish in its bill it may turn round at once, to where it comes up.
          const { prey: q, bill } = b.rows[i - 1];
          expect(q, `a fish drawn at ${r.t} s`).not.toBeNull();
          expect(Math.hypot(q![0] - bill[0], q![1] - bill[1]), 'at the bill').toBeLessThan(1);
        });
      }
      // Under water no two on top of each other for more than a moment (a third of a second) as they pass.
      for (const [i, a] of birds.entries())
        for (const b of birds.slice(i + 1)) {
          let on = 0;
          a.rows.forEach((p, k) => {
            const q = b.rows[k];
            on = q && p.state === 'under' && q.state === 'under' && Math.hypot(p.x - q.x, p.y - q.y) < size * MIN_GAP ? on + 1 : 0;
            expect(on, `one on top of the other under water at ${p.t} s`).toBeLessThanOrEqual(10);
          });
        }
      // On the surface no two birds as one, once they have had 2 s to spread out.
      for (let i = 60; i < birds[0].rows.length; i += 5) {
        const xs = birds.map((b) => b.rows[i]).filter((r) => r?.state === 'afloat').map((r) => r.x).sort((a, b) => a - b);
        for (let k = 1; k < xs.length; k++) expect(xs[k] - xs[k - 1], `apart at ${(i / 30).toFixed(1)} s`).toBeGreaterThanOrEqual(size * MIN_GAP - 0.02);
      }
    },
  })),
  // Red-throated Loon and the grebes (research/birds/gaviidae.md, podicipedidae.md: Bent, Audubon, BirdWeb, Animal Diversity Web).
  {
    species: 'Red-throated Loon', scene: 'beach', behavior: 'fly',
    claim: 'Lifts off with hardly a run; lands with a heavy splash and slides to a stop',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      expect(span(rows.slice(0, up).filter((r) => r.patter > 0).map((r) => r.x)) / size, 'run, body lengths').toBeLessThan(0.6);
      const down = rows.findIndex((r, i) => i > up && r.state !== 'air');
      const slide = rows.slice(down);
      expect(slide.at(-1)!.x - slide[0].x, 'slides on, body lengths').toBeGreaterThan(0.6 * size);
      expect(Math.max(...slide.map((r) => r.splash)), 'a heavy splash').toBeGreaterThan(0.8);
      const pace = (from: number) => slide[from + 4].x - slide[from].x;
      expect(pace(8), 'slowing').toBeLessThan(0.7 * pace(1));
    },
  },
  {
    species: 'Red-necked Grebe', scene: 'beach', behavior: 'fly',
    claim: 'Runs a long way over the surface, then flies low over the water, neck stretched out',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      const run = rows.slice(0, up).filter((r) => r.patter > 0.9);
      expect(span(run.map((r) => r.x)) / size, 'a long run, body lengths').toBeGreaterThan(1.5);
      const air = rows.slice(up).filter((r) => r.state === 'air');
      expect(air.length / 30, 'seconds in the air').toBeGreaterThan(3);
      expect(Math.min(...air.map((r) => r.x)), 'over the water all the way').toBeGreaterThan(HABITATS.beach.water!.from);
      expect(Math.max(...air.map((r) => r.y)) / size, 'low, body lengths').toBeLessThan(0.8);
      expect(Math.min(...air.slice(2, -2).map((r) => r.neckExt)), 'neck stretched out').toBeGreaterThan(1.3);
      expect(rows.at(-1)!.state, 'down on the water').toBe('afloat');
    },
  },
  // Western Grebe (research/birds/podicipedidae.md: Bent). It flew a one-second hop back the other way, and leapt straight up.
  {
    species: 'Western Grebe', scene: 'beach', behavior: 'fly',
    claim: 'Runs over the surface first; once up it flies with the long neck and body stretched out in one line',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      expect(span(rows.slice(0, up).filter((r) => r.patter > 0.9).map((r) => r.x)) / size, 'a run, body lengths').toBeGreaterThan(1);
      const air = rows.slice(up).filter((r) => r.state === 'air');
      expect(air.length / 30, 'seconds in the air').toBeGreaterThan(2);
      expect(Math.min(...air.slice(2, -2).map((r) => r.neckExt)), 'neck stretched out').toBeGreaterThan(1.2);
      expect(rows.at(-1)!.state, 'down on the water').toBe('afloat');
    },
  },
  {
    species: 'Western Grebe', scene: 'beach', behavior: 'forage',
    claim: 'Springs forward and goes in head first with its wings tightly closed',
    check({ rows, events }) {
      const downs = events.filter((e) => e.to === 'under');
      expect(downs.length, 'dives').toBeGreaterThan(0);
      for (const d of downs) {
        const leap = rows.filter((r) => r.t > d.t - 0.4 && r.t < d.t + 0.05);
        const top = leap.reduce((a, b) => (b.y > a.y ? b : a));
        // Against the edge of the scene there is no water left to spring into (3 dives in 100).
        if (leap[0].x < 95) expect((top.x - leap[0].x) * top.facing, 'forward as it rises').toBeGreaterThan(0.3);
        expect(leap.every((r) => r.wings === 'folded'), 'wings shut').toBe(true);
      }
    },
  },
  {
    species: 'Red-throated Loon', scene: 'beach', behavior: 'forage',
    claim: 'Slips under, or for a deep dive arches its neck and plunges',
    check({ rows, events }) {
      const downs = events.filter((e) => e.to === 'under');
      expect(downs.length, 'dives').toBe(2);
      const [slips, plunges] = downs.map((d) => rows.filter((r) => r.t > d.t - 0.5 && r.t < d.t + 1));
      const deepest = downs.map((d, i) => Math.min(...rows.filter((r) => r.t > d.t && r.t < (downs[i + 1]?.t ?? Infinity)).map((r) => r.y)));
      expect(Math.max(...slips.map((r) => r.neckCurve)), 'no arch').toBe(0);
      expect(Math.min(...slips.map((r) => r.pitch)), 'slips under near level').toBeGreaterThan(-0.5);
      expect(Math.max(...plunges.map((r) => r.neckCurve)), 'neck arched').toBeGreaterThan(0.9);
      expect(Math.min(...plunges.map((r) => r.pitch)), 'plunges').toBeLessThan(-0.9);
      expect(deepest[1], 'the plunge goes deeper').toBeLessThan(deepest[0]);
    },
  },
  ...(['Horned Grebe', 'Red-necked Grebe', 'Pied-billed Grebe'] as const).map((species): Claim => ({
    species, scene: 'beach', behavior: 'forage',
    claim: 'Goes in bill first with the wings shut, after a small fish, and stays under (Horned: some dives have half a jump, or none; Red-necked: leaps clear of the water; Pied-billed: does not sink first)',
    check({ rows, events, size }) {
      const downs = events.filter((e) => e.to === 'under');
      const ups = events.filter((e) => e.from === 'under');
      expect(downs.length, 'dives').toBeGreaterThanOrEqual(3);
      const jumps = downs.map((d, i) => {
        // 30 to 55 s in the field, drawn as 4 to 6 s.
        expect(ups[i].t - d.t, 'seconds under').toBeGreaterThan(3.8);
        expect(ups[i].t - d.t, 'seconds under').toBeLessThan(6);
        const under = rows.filter((r) => r.t > d.t && r.t < ups[i].t);
        expect(under.every((r) => r.wings === 'folded'), 'wings shut').toBe(true);
        expect(under.some((r) => r.carry === 'fish'), 'a fish').toBe(true);
        const going = rows.filter((r) => r.t > d.t - 0.4 && r.t < d.t + 0.2);
        expect(Math.min(...going.map((r) => r.pitch)), 'head first').toBeLessThan(-0.8);
        const before = rows.filter((r) => r.t > d.t - 1.5 && r.t <= d.t && r.state === 'afloat');
        expect(Math.min(...before.map((r) => r.keel)) / size, 'rides as usual until it goes').toBeGreaterThan(-0.2);
        return Math.max(...going.map((r) => r.y));
      });
      if (species !== 'Pied-billed Grebe') {
        const leap = rows.filter((r) => r.t > downs[0].t - 0.4 && r.t < downs[0].t + 0.05);
        const top = leap.reduce((a, b) => (b.y > a.y ? b : a));
        expect((top.x - leap[0].x) * top.facing, 'forward as it rises').toBeGreaterThan(0.3);
        expect((leap.at(-1)!.x - top.x) * top.facing, 'and as it comes down: a curve').toBeGreaterThan(0.3);
      }
      if (species === 'Horned Grebe') {
        expect(jumps[1] / jumps[0], 'half a jump').toBeLessThan(0.6);
        expect(jumps[3], 'no jump').toBeLessThan(0.05);
      }
      if (species === 'Red-necked Grebe') for (const d of downs) expect(Math.max(...rows.filter((r) => r.t > d.t - 0.4 && r.t < d.t + 0.2).map((r) => r.keel)), 'clear of the water').toBeGreaterThan(0);
    },
  })),
  {
    species: 'Pied-billed Grebe', scene: 'beach', behavior: 'sinkAway',
    claim: 'Sinks where it sits until only the head shows and then nothing, with hardly a ripple, and comes up with little more than its head out',
    check({ rows, size }) {
      const deep = new (SPECIES.find((c) => c.taxon.common === 'Pied-billed Grebe')!)(new World(HABITATS.beach)).frame.b * 2;
      const back = (r: Row) => (r.keel + deep) / size;
      const gone = rows.findIndex((r) => r.crown < 0);
      const up = rows.findIndex((r, i) => i > gone && r.crown > 0);
      expect(gone, 'goes under').toBeGreaterThan(0);
      expect((up - gone) / 30, 'seconds out of sight').toBeGreaterThan(2);
      const headOnly = (rs: Row[]) => rs.filter((r) => back(r) < 0 && r.crown > 0.02 * size).length / 30;
      expect(headOnly(rows.slice(0, gone)), 'seconds with only the head out, going').toBeGreaterThan(1);
      expect(headOnly(rows.slice(up)), 'seconds with only the head out, coming').toBeGreaterThan(1);
      const sinking = rows.slice(gone - 45, up + 30);
      expect(Math.max(...sinking.map((r) => Math.abs(r.pitch))), 'level all the way').toBeLessThan(0.2);
      expect(Math.max(...sinking.map((r) => r.splash)), 'no splash').toBeLessThan(0.05);
      expect(span(rows.slice(gone - 45, gone).map((r) => r.x)), 'where it sits').toBeLessThan(0.1);
      // Down and up without a jump.
      sinking.slice(1).forEach((r, i) => expect(Math.abs(r.crown - sinking[i].crown) / size, `a jump at ${r.t} s`).toBeLessThan(0.05));
      expect(back(rows.at(-1)!), 'and rides high again').toBeGreaterThan(0.1);
    },
  },
  // American Coot (research/birds/rallidae.md).
  {
    species: 'American Coot', scene: 'beach', behavior: 'fly',
    claim: 'Runs a long way across the surface, wings flapping hard and feet slapping, before it lifts off; then a short flight, low over the water',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      expect(up, 'takes off').toBeGreaterThan(0);
      const run = rows.slice(0, up).filter((r) => r.state === 'afloat' && r.patter > 0.9);
      expect(run.length / 30, 'runs on the water first, seconds').toBeGreaterThan(1.2);
      expect(Math.abs(run.at(-1)!.x - run[0].x) / size, 'a long run, body lengths').toBeGreaterThan(1.4);
      expect(Math.max(...run.map((r) => r.flap)) - Math.min(...run.map((r) => r.flap)), 'wings beating').toBeGreaterThan(1.5);
      expect(Math.max(...run.map((r) => r.stride)) - Math.min(...run.map((r) => r.stride)), 'feet slapping in turn').toBeGreaterThan(1.5);
      expect(Math.max(...run.map((r) => r.splash)), 'spray at the feet').toBeGreaterThan(0);
      const air = rows.filter((r) => r.state === 'air');
      // A short flight lasts 1-15 s [TR13]; this one a while, out over the water and back (owner, 2026-12-13).
      expect(air.length / 30, 'a short flight, seconds').toBeGreaterThan(3);
      expect(air.length / 30, 'a short flight, seconds').toBeLessThan(15);
      // Low: under the family's flight ceiling (BirdNote: within twenty feet of the surface).
      expect(Math.max(...air.map((r) => r.y)), 'low over the water').toBeLessThan(10);
      expect(rows.at(-1)!.state, 'down on the water again').toBe('afloat');
      // Over the water all the way: it turns at the water's ends, never out over the land.
      const water = HABITATS.beach.water!.from;
      expect(Math.min(...air.map((r) => r.x)), 'over the water').toBeGreaterThan(water);
    },
  },
  {
    species: 'Western Grebe', scene: 'beach', behavior: 'rush',
    claim: 'Rises upright, neck curved and wings held back, and runs across the surface with its feet slapping',
    check({ rows, size }) {
      const run = rows.filter((r) => r.patter > 1.3);
      // About 4 s (14-20 steps a second, 5-20 m: Clifton et al. 2015); the water holds about 3 body lengths of it.
      expect(run.length / 30, 'seconds').toBeGreaterThan(3);
      expect(run.length / 30, 'seconds').toBeLessThan(7);
      expect((run.at(-1)!.x - run[0].x) / size, 'across the water, body lengths').toBeGreaterThan(2.5);
      for (const r of run) {
        expect(r.state).toBe('afloat');
        expect(r.pitch, 'upright').toBeGreaterThan(0.95);
        expect(r.neckCurve, 'neck curved').toBeGreaterThan(0.9);
        expect(r.wings).toBe('open');
        expect(r.sweep, 'wings back').toBeGreaterThan(0.7);
        expect(Math.abs(r.flap - 0.5), 'held, not beating').toBeLessThan(0.05);
      }
      // The neck held still, the feet not.
      expect(Math.max(...run.map((r) => r.neck)) - Math.min(...run.map((r) => r.neck)), 'neck still').toBeLessThan(0.1);
      const steps = run.filter((r, i) => i && Math.sign(r.stride) !== Math.sign(run[i - 1].stride)).length / (run.length / 30);
      expect(steps, 'steps a second').toBeGreaterThan(11);
      expect(steps, 'steps a second').toBeLessThan(20.5);
      expect(run.filter((r) => r.splash > 0).length / run.length, 'splashing').toBeGreaterThan(0.9);
    },
  },
  {
    species: 'Western Grebe', scene: 'beach', behavior: 'rush',
    claim: 'Then tips forward and dives',
    check({ rows }) {
      const end = rows.map((r) => r.patter > 1.3).lastIndexOf(true);
      const under = rows.findIndex((r, i) => i > end && r.state === 'under');
      expect(under, 'dives').toBeGreaterThan(end);
      expect((under - end) / 30, 'straight from the run, seconds').toBeLessThan(0.7);
      const tip = rows.slice(end, under + 1).map((r) => r.pitch);
      tip.slice(1).forEach((p, i) => expect(p, 'forward all the way').toBeLessThanOrEqual(tip[i] + 0.01));
      expect(rows.slice(under, under + 10).some((r) => r.pitch < -0.7), 'head first').toBe(true);
    },
  },
  {
    species: 'Western Grebe', scene: 'beach', behavior: 'rush',
    claim: 'Two birds rush side by side at the same speed, and both dive',
    check({ rows, size }) {
      const run = rows.filter((r) => r.patter > 1.3);
      const apart = run.map((r) => {
        expect(r.others.length, 'a partner').toBe(1);
        expect(r.others[0][4], 'running too').toBeGreaterThan(1);
        return Math.abs(r.others[0][0] - r.x) / size;
      });
      expect(Math.min(...apart), 'apart, body lengths').toBeGreaterThan(MIN_GAP);
      expect(Math.max(...apart), 'side by side').toBeLessThan(0.6);
      expect(Math.max(...apart) - Math.min(...apart), 'at one speed').toBeLessThan(0.05);
      expect(rows.some((r) => r.state === 'under' && r.others[0]?.[1] < -0.5), 'both under').toBe(true);
      // Before the run neither swims through the other, or up to it head on.
      const from = rows.indexOf(run[0]);
      for (const r of rows.slice(0, from).filter((r) => r.others[0])) {
        const away = r.others[0][0] - r.x;
        expect(Math.abs(away) / size, 'apart on the way, body lengths').toBeGreaterThan(MIN_GAP);
        if (Math.abs(away) < size * 1.4) expect(r.others[0][7], 'facing the same way').toBe(r.facing);
      }
      // Under water they part: a body length between them, or one well below the other.
      const deep = rows.filter((r) => r.state === 'under' && r.y < -3 && r.others[0]);
      expect(deep.length).toBeGreaterThan(10);
      for (const r of deep) expect(Math.hypot(r.others[0][0] - r.x, r.others[0][1] - r.y) / size, 'apart under water').toBeGreaterThan(0.75);
      // The partner is out of the scene before it goes.
      expect(rows.filter((r) => r.others[0]).at(-1)!.others[0][0], 'swims out of the scene').toBeGreaterThan(108);
    },
  },
  {
    species: 'Western Grebe', scene: 'beach', behavior: 'raftTogether',
    claim: 'In winter the flock rests together on open water',
    check({ birds, size }) {
      // In place by 3.5 s; the first to finish is done at 9 s or later.
      const settled = birds.map((b) => b.rows.slice(105, 285));
      for (const rows of settled) {
        expect(rows.every((r) => r.state === 'afloat'), 'on the water').toBe(true);
        expect(rows.filter((r) => r.neckExt < 0.5).length / rows.length, 'neck drawn in most of the time').toBeGreaterThan(0.5);
        expect(rows.some((r) => r.neckExt > 0.65), 'looks round').toBe(true);
      }
      const xs = settled.map((rows) => rows[0].x).sort((a, b) => a - b);
      expect(Math.max(...xs.slice(1).map((x, i) => x - xs[i])) / size, 'together').toBeLessThan(1);
      // Not all in step: at some moment some look round while others rest.
      expect(settled[0].some((_, i) => new Set(settled.map((rows) => (rows[i]?.neckExt ?? 0) > 0.65)).size === 2), 'on their own clocks').toBe(true);
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'patter',
    claim: 'Charges a rival head low and level; the rival runs off ahead of it head up, then dives to escape',
    check({ rows, size }) {
      const chase = rows.filter((r) => r.patter > 0.9 && r.others.length === 1 && r.others[0][4] > 0.9);
      expect(chase.length / 30, 'both running over the water, seconds').toBeGreaterThan(1);
      for (const r of chase) {
        expect(r.neck, 'chaser neck low and level').toBeLessThan(0.3);
        expect(r.others[0][3], 'rival head up').toBeGreaterThan(1);
        expect(Math.sign(r.others[0][0] - r.x), 'rival ahead of it').toBe(r.facing);
        expect(Math.abs(r.others[0][0] - r.x) / size, 'close behind').toBeLessThan(2);
      }
      const after = rows.slice(rows.indexOf(chase.at(-1)!));
      expect(after.some((r) => r.others.length === 1 && r.others[0][1] < -0.5), 'the rival dives').toBe(true);
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'patter',
    claim: 'To fly, it runs a long way before it lifts off',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      expect(up, 'takes off').toBeGreaterThan(0);
      // (The last frame or two before the lift, the feet are up.)
      let k = up - 2;
      while (k > 0 && rows[k - 1].patter > 0.9) k--;
      expect((up - k) / 30, 'runs right up to the takeoff, seconds').toBeGreaterThan(1.2);
      expect(Math.abs(rows[up - 1].x - rows[k].x) / size, 'a long run, body lengths').toBeGreaterThan(1.4);
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'forage',
    claim: 'Dives and comes up with a strand of green in the bill, and a neighbour chases it, trying to snatch it',
    check({ rows, size }) {
      const surfaced = rows.findIndex((r, i) => i > 0 && rows[i - 1].state === 'under' && r.state === 'afloat');
      expect(surfaced, 'dives and comes up').toBeGreaterThan(0);
      expect(rows.slice(surfaced, surfaced + 10).some((r) => r.carry === 'weed'), 'weed in the bill').toBe(true);
      // While it holds the weed, the neighbour closes on it and follows it as it makes off.
      const held = rows.filter((r) => r.carry === 'weed' && r.others.length === 1);
      const near = held.filter((r) => Math.abs(r.others[0][0] - r.x) < 1.5 * size);
      expect(near.length / 30, 'the neighbour at it, seconds').toBeGreaterThan(0.8);
      const moving = near.filter((r, i) => i > 0 && Math.abs(r.x - near[i - 1].x) > 0.01);
      expect(moving.length / 30, 'a short chase, seconds').toBeGreaterThan(0.5);
      // The chase is a run over the surface, both birds pattering [TR13, GU52].
      expect(near.filter((r) => r.patter > 0.5 && r.others[0][4] > 0.5).length / 30, 'both running on the water, seconds').toBeGreaterThan(0.5);
      expect(Math.min(...held.map((r) => Math.abs(r.others[0][0] - r.x))) / size, 'never on top of it').toBeGreaterThan(0.6);
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'forage',
    claim: 'Tips up in the shallows like a dabbling duck',
    check({ rows }) {
      const tipped = rows.filter((r) => r.state === 'afloat' && r.pitch < -0.7 && r.bill[1] < -0.5);
      expect(tipped.length / 30, 'tipped up, head under, seconds').toBeGreaterThan(1.5);
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'graze',
    claim: 'Comes out of the water and walks the shore, cropping the grass',
    check({ rows }) {
      const grazing = rows.filter((r) => r.carry === 'grass' && r.state !== 'air' && r.x < HABITATS.beach.water!.from);
      expect(grazing.length, 'grass in the bill, ashore').toBeGreaterThan(0);
    },
  },
  // Common Nighthawk (research/birds/caprimulgidae.md).
  {
    species: 'Common Nighthawk', scene: 'yard', behavior: 'forage',
    claim: 'High, in bounding zigzags; uneven fast-slow bursts of beats between short glides; darts after each insect and scoops it up in its wide mouth',
    check({ rows, takes: caught }) {
      const look = SPECIES.find((c) => c.taxon.common === 'Common Nighthawk')!;
      expect(new look(new World(HABITATS.yard)).look.wingShape, 'long, pointed, angled wings').toBe('angled');
      const takes = rows.flatMap((r, i) => (r.carry && !rows[i - 1]?.carry ? [i] : []));
      expect(takes.length, 'insects taken').toBeGreaterThanOrEqual(5);
      for (const i of takes) expect(rows[i].beakOpen, `mouth open at ${rows[i].t}`).toBeGreaterThan(0.8);
      for (const c of caught) expect(c.gap, `bill at the insect at ${c.t}`).toBeLessThan(0.3);
      expect(rows.some((r, i) => i > takes[0] && r.state === 'air' && r.beakOpen === 0), 'shut between insects').toBe(true);
      const hunt = rows.slice(takes[0], takes[takes.length - 1] + 1);
      // Above the snag's limb and the oak's, most of the time over the snag's top.
      expect(Math.min(...hunt.map((r) => r.y)), 'high').toBeGreaterThan(26);
      // Zigzags: the path turns from climbing to dropping, or back, by several units, again and again.
      let turns = 0, from = hunt[0].y, way = 0;
      for (const r of hunt) {
        if (way >= 0 ? r.y > from : r.y < from) from = r.y;
        else if (Math.abs(r.y - from) > 3) { way = Math.sign(r.y - from); from = r.y; turns++; }
      }
      expect(turns, 'up and down').toBeGreaterThanOrEqual(5);
      // Glides: the wings held set a moment. Beats: the time from one top of the stroke to the next, within a burst.
      const glides: number[] = [], beats: number[] = [];
      let still = 0, top = -1;
      hunt.forEach((r, i) => {
        if (i && r.flap === 0.4 && hunt[i - 1].flap === 0.4) { still++; top = -1; }
        else {
          if (still > 2) glides.push(still / 30);
          still = 0;
          if (i && i < hunt.length - 1 && r.flap > 0.6 && r.flap >= hunt[i - 1].flap && r.flap > hunt[i + 1].flap) {
            if (top >= 0) beats.push((i - top) / 30);
            top = i;
          }
        }
      });
      expect(glides.length, 'glides').toBeGreaterThanOrEqual(3);
      expect(Math.max(...glides), 'short glides, seconds').toBeLessThan(1.2);
      expect(Math.max(...beats) / Math.min(...beats), 'slow beats against fast ones').toBeGreaterThan(1.8);
    },
  },
  {
    species: 'Common Nighthawk', scene: 'yard', behavior: 'roostStill',
    claim: 'Squats lengthwise along a limb, head sunk into the shoulders, eyes squeezed nearly shut, still',
    check({ rows }) {
      const roost = rows.filter((r) => r.eyeShut === 0.85);
      expect(roost.length / 30, 'eyes nearly shut, seconds').toBeGreaterThan(3.5);
      const { x, y, pitch, facing } = roost[0];
      const limb = HABITATS.yard.limbs.find(([x1, y1, x2, y2]) => x > Math.min(x1, x2) && x < Math.max(x1, x2) && Math.abs(y1 + ((y2 - y1) * (x - x1)) / (x2 - x1) - y) < 0.8);
      expect(limb, 'on a limb, not at its tip').toBeDefined();
      expect(pitch * facing, 'in line with it').toBeCloseTo(Math.atan((limb![3] - limb![1]) / (limb![2] - limb![0])), 1);
      for (const r of roost) {
        expect([r.x, r.y, r.pitch, r.wings], 'motionless').toEqual([x, y, pitch, 'folded']);
        expect(r.crouch, 'squatting').toBe(1);
        expect(r.neckExt, 'head sunk in').toBe(0);
        expect(r.headThrust, 'head drawn back').toBeLessThan(0);
      }
    },
  },
  {
    species: 'Common Nighthawk', scene: 'yard', behavior: 'boomDive',
    claim: 'Circles high on stiff, choppy wingbeats, dives steeply toward the ground, flexes the wings sharply downward near the bottom and swoops back up',
    check({ rows }) {
      const low = rows.reduce((m, r, i) => (r.state === 'air' && r.y < rows[m].y && rows.slice(0, i).some((q) => q.y > 42) ? i : m), rows.findIndex((r) => r.y > 42));
      const top = rows.slice(0, low).reduce((m, r, i) => (r.y > 42 ? i : m), 0);
      const circling = rows.slice(0, top).filter((r) => r.y > 42);
      expect(circling.length / 30, 'high up before the dive, seconds').toBeGreaterThan(2.5);
      const flaps = circling.slice(10, -10).map((r) => r.flap);
      expect(Math.max(...flaps) - Math.min(...flaps), 'a short, stiff stroke').toBeLessThan(1);
      const beats = flaps.filter((f, i) => i > 0 && Math.sign(f - 0.07) !== Math.sign(flaps[i - 1] - 0.07)).length / 2;
      expect(beats / (flaps.length / 30), 'quick, choppy beats a second').toBeGreaterThan(5);
      // Down: nearly straight, wings held and not beating.
      const dive = rows.slice(top + 5, low).filter((r) => r.y > 12);
      expect(Math.atan2(dive[0].y - dive[dive.length - 1].y, Math.abs(dive[0].x - dive[dive.length - 1].x)), 'steep').toBeGreaterThan(1.2);
      expect(new Set(dive.map((r) => r.flap)).size, 'wings set').toBe(1);
      expect(rows[low].y, 'near the ground').toBeLessThan(7);
      // The flex, within a quarter of a second of the bottom, then up again.
      expect(Math.min(...rows.slice(low - 3, low + 8).map((r) => r.flap)), 'wings flexed down').toBeLessThan(-1);
      expect(Math.max(...rows.slice(low, low + 45).map((r) => r.y)), 'swoops back up').toBeGreaterThan(25);
    },
  },
  // Vaux's Swift (research/birds/apodidae.md).
  {
    species: "Vaux's Swift", scene: 'yard', behavior: 'forage',
    claim: 'Continuous flight at all heights in erratic swoops with sudden turns, taking insects on the wing; the stiff wings stay out and beat fast, together',
    check({ rows }) {
      expect(rows.every((r) => r.state === 'air' && r.wings === 'open'), 'on the wing the whole time, wings out').toBe(true);
      expect(rows.some((r) => r.carry !== null), 'takes insects').toBe(true);
      // Once it is hunting, not only on the way in.
      const ys = rows.slice(rows.findIndex((r) => r.carry !== null)).map((r) => r.y);
      expect(Math.max(...ys), 'high').toBeGreaterThan(26);
      expect(Math.min(...ys), 'low').toBeLessThan(15);
      // Sudden turns: it heads the other way several times.
      const turns = rows.filter((r, i) => i > 0 && r.facing !== rows[i - 1].facing).length;
      expect(turns, 'sudden turns').toBeGreaterThanOrEqual(3);
      // Fast, stiff beats: many a second, in a short stroke (one flap value: both wings beat together).
      const flaps = rows.map((r) => r.flap);
      expect(Math.max(...flaps) - Math.min(...flaps), 'a short, stiff stroke').toBeLessThan(0.8);
      const beats = rows.filter((r, i) => i > 0 && Math.sign(r.flap - 0.12) !== Math.sign(rows[i - 1].flap - 0.12)).length / 2;
      expect(beats / (rows.length / 30), 'beats a second').toBeGreaterThan(5);
    },
  },
  {
    species: "Vaux's Swift", scene: 'yard', behavior: 'preen',
    claim: 'Wings set, coasting a moment between bursts of rapid wingbeats: its glides are short',
    check({ rows }) {
      // The glide: the longest run of frames with the wings held still (set). Short pauses in flapping flight don't count.
      const air = rows.filter((r) => r.state === 'air');
      let best = [0, 0];
      for (let i = 1, start = 0; i < air.length; i++) {
        if (air[i].flap !== air[i - 1].flap) start = i;
        else if (i - start > best[1] - best[0]) best = [start, i];
      }
      const beats = (rs: typeof air) => rs.filter((r, i) => i > 0 && r.flap !== rs[i - 1].flap).length;
      expect(beats(air.slice(0, best[0])), 'wingbeats before the glide').toBeGreaterThan(5);
      expect(beats(air.slice(best[1] + 1)), 'wingbeats after the glide').toBeGreaterThan(5);
      const glide = (best[1] - best[0]) / 30;
      expect(glide, 'a glide, seconds').toBeGreaterThan(0.3);
      expect(glide, 'a short glide, seconds').toBeLessThan(3);
    },
  },
  {
    species: "Vaux's Swift", scene: 'yard', behavior: 'roostDrop',
    claim: 'The flock swirls above a hollow tree, swooping in as if to enter; the first few drop in and the rest pour after them, feet first with wings held high, and out of sight',
    check({ birds }) {
      const rim = { x: 32, y: 34 };
      const inAt = birds.map((b) => b.rows.find((r) => r.inside > 0)?.t ?? Infinity);
      expect(inAt.every((t) => t < Infinity), 'every bird goes in').toBe(true);
      const first = Math.min(...inAt);
      // A swoop low over the top before any bird goes in.
      expect(birds.some((b) => b.rows.some((r) => r.t < first - 0.3 && r.inside === 0 && Math.abs(r.x - rim.x) < 2.5 && r.y - rim.y < 5)), 'swoops in as if to enter').toBe(true);
      const order = [...inAt].sort((a, b) => a - b);
      expect(order[order.length - 1] - order[2], 'the rest pour in after the first few').toBeGreaterThan(0.5);
      for (const b of birds) {
        // The way down: from the first frame below the rim until it is deepest.
        const i0 = b.rows.findIndex((r) => r.inside > 0);
        let i1 = i0;
        while (i1 + 1 < b.rows.length && b.rows[i1 + 1].inside > b.rows[i1].inside) i1++;
        const drop = b.rows.slice(i0, i1 + 1);
        expect(drop.length, 'seen dropping in').toBeGreaterThan(0);
        for (const r of drop) {
          expect(r.flap, 'wings held high').toBeGreaterThan(0.7);
          expect(r.pitch, 'feet first').toBeGreaterThan(0.6);
        }
        // Deep inside, out of sight, for a while.
        expect(b.rows.filter((r) => r.inside > 2 * 0.11 * 10).length / 30, 'out of sight, seconds').toBeGreaterThan(1);
      }
      // The whole flock in, together, for 3-5 s before the first comes out (owner, 2026-12-13: the loop compresses
      // the night, but they stay in there a while).
      const lastIn = Math.max(...birds.map((b) => b.rows.find((r) => r.inside > 0.99)!.t));
      const firstOut = Math.min(...birds.map((b) => b.rows.find((r) => r.t > lastIn && r.inside < 0.99)?.t ?? Infinity));
      expect(firstOut - lastIn, 'all inside together, seconds').toBeGreaterThanOrEqual(3);
      expect(firstOut - lastIn, 'all inside together, seconds').toBeLessThanOrEqual(5.5);
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'bunchUp',
    claim: 'A Bald Eagle flies over; the flock swims together into a tight pack and splashes hard; when the eagle stoops, the birds under it dive',
    check({ birds, size }) {
      const lead = birds[0].rows;
      const eagle = lead.filter((r) => r.others.length === 1);
      expect(eagle.length / 30, 'an eagle in the air, seconds').toBeGreaterThan(5);
      const low = eagle.reduce((a, b) => (b.others[0][1] < a.others[0][1] ? b : a));
      expect(low.others[0][1], 'it stoops low over the water').toBeLessThan(3);
      // Packed at the stoop: each bird within about a body length of the next.
      const xs = birds.map((b) => b.rows.reduce((a, r) => (Math.abs(r.t - low.t) < Math.abs(a.t - low.t) ? r : a)).x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) expect((xs[i] - xs[i - 1]) / size, 'packed tight').toBeLessThan(1.6);
      expect(lead.filter((r) => r.t < low.t && r.splash > 0.5).length / 30, 'splashing hard, seconds').toBeGreaterThan(2);
      const dove = birds.filter((b) => b.rows.some((r) => r.state === 'under' && r.t > low.t - 1 && r.t < low.t + 2.5));
      expect(dove.length, 'birds dive').toBeGreaterThan(0);
      for (const b of dove) {
        const at = b.rows.find((r) => r.state === 'under' && r.t > low.t - 1)!;
        expect(Math.abs(at.x - low.others[0][0]), 'under the eagle').toBeLessThan(6);
      }
    },
  },
  {
    species: 'American Coot', scene: 'beach', behavior: 'paddle',
    claim: 'Swims with the head pumping forward and back',
    check({ rows }) {
      const swim = rows.filter((r, i) => r.state === 'afloat' && i > 0 && Math.abs(r.x - rows[i - 1].x) > 0.01);
      expect(swim.length / 30, 'swimming, seconds').toBeGreaterThan(1);
      const thrust = swim.map((r) => r.headThrust);
      expect(Math.max(...thrust) - Math.min(...thrust), 'head pumping').toBeGreaterThan(0.3);
      // Forward and back many times, not one reach.
      const turns = thrust.filter((v, i) => i > 1 && Math.sign(v - thrust[i - 1]) !== Math.sign(thrust[i - 1] - thrust[i - 2])).length;
      expect(turns, 'pumping back and forth').toBeGreaterThan(3);
    },
  },
  // Pigeon Guillemot (research/birds/alcidae.md).
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'forage',
    claim: 'Flies with its wings, steering and paddling with its red feet too',
    check({ rows }) {
      const under = rows.filter((r) => r.state === 'under');
      expect(under.length / 30, 'under water a while').toBeGreaterThan(3);
      const open = under.filter((r) => r.wings === 'open');
      expect(open.length / under.length, 'wings open under water').toBeGreaterThan(0.8);
      expect(Math.max(...open.map((r) => r.flap)) - Math.min(...open.map((r) => r.flap)), 'wings beating').toBeGreaterThan(1.5);
      expect(Math.max(...under.map((r) => r.stride)) - Math.min(...under.map((r) => r.stride)), 'feet paddling').toBeGreaterThan(1.5);
      expect(rows.at(-1)!.wings, 'folded again on top').toBe('folded');
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'forage',
    claim: 'Swims with its head under to look, then slips under',
    check({ rows, events }) {
      const dives = events.filter((e) => e.to === 'under');
      expect(dives.length, 'dives').toBeGreaterThanOrEqual(2);
      for (const d of dives) {
        // In the 2 s before it goes under: afloat, moving, with the bill below the surface.
        const before = rows.filter((r) => r.t > d.t - 2.5 && r.t < d.t - 0.3 && r.state === 'afloat');
        const peer = before.filter((r) => r.bill[1] < 0);
        expect(peer.length / 30, 'head under, looking').toBeGreaterThan(0.6);
        expect(Math.max(...peer.map((r) => r.x)) - Math.min(...peer.map((r) => r.x)), 'swimming as it looks').toBeGreaterThan(1);
      }
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'forage',
    claim: 'Stays down long and comes up well away from where it went under',
    check({ rows, events, size }) {
      const downs = events.filter((e) => e.to === 'under');
      const ups = events.filter((e) => e.from === 'under');
      expect(ups.length, 'every dive comes up').toBe(downs.length);
      const away = downs.map((d, i) => Math.abs(ups[i].x - d.x) / size);
      downs.forEach((d, i) => {
        // Means of 67 and 87 s in the field; the app shortens every dive (grebes 1.6-2.6 s), the guillemot's and the loons' (6 s) least.
        expect(ups[i].t - d.t, 'down long').toBeGreaterThanOrEqual(5);
        // Up to an estimated 75 m in the field; here a body length or more every time (less near the edge of the
        // water), a body length and a half on average over many runs (1.6 over 60 seeds, 1.3 in the shortest).
        expect(away[i], 'away, in body lengths').toBeGreaterThanOrEqual(1);
      });
      expect(away.reduce((a, b) => a + b, 0) / away.length, 'well away on average').toBeGreaterThanOrEqual(1.3);
      expect(rows.filter((r) => r.state === 'under').every((r) => r.y >= -12), 'within the water').toBe(true);
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'fly',
    claim: 'Low and direct over the water; it lands on the water',
    check({ rows, size }) {
      const air = rows.filter((r) => r.state === 'air');
      expect(Math.max(...air.map((r) => r.alt)) / size, 'low, under a body length and a half up').toBeLessThanOrEqual(1.5);
      expect(Math.abs(rows.at(-1)!.x - rows[0].x) / size, 'to a new spot').toBeGreaterThanOrEqual(1.5);
      expect(rows.at(-1)!.state, 'lands on the water').toBe('afloat');
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'raftTogether',
    claim: 'Spaced apart except for mates, which sit close together',
    check({ birds }) {
      // Once settled: every bird in its place, then the gaps along the row alternate, mates closer than pairs.
      const t = birds[0].rows.length - 60;
      const xs = birds.map((b) => b.rows[t]).filter((r) => r.state === 'afloat').map((r) => r.x).sort((a, b) => a - b);
      expect(xs.length, 'the flock on the water').toBe(birds.length);
      const gaps = xs.slice(1).map((x, i) => x - xs[i]);
      const mates = gaps.filter((_, i) => i % 2 === 0);
      const pairs = gaps.filter((_, i) => i % 2 === 1);
      expect(Math.max(...mates), 'mates closer than the next pair').toBeLessThan(Math.min(...pairs));
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'raftTogether',
    claim: 'Birds doze on the water',
    check({ birds }) {
      // Every bird has a doze of 2 s or more: head sunk (neck drawn in) and the bill drooping, afloat and still.
      for (const b of birds) {
        let run = 0, best = 0;
        for (const r of b.rows) {
          run = r.state === 'afloat' && r.head <= -0.3 && r.neck <= 0.5 ? run + 1 : 0;
          best = Math.max(best, run);
        }
        expect(best / 30, 'a doze').toBeGreaterThanOrEqual(2);
      }
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'whistleDisplay',
    claim: 'Hunches with the tail a little raised, throws the head back and whistles with the bill open',
    check({ rows }) {
      const hunch = rows.filter((r) => r.state === 'afloat' && r.beakOpen > 0.9 && r.head >= 0.8 && r.tailAngle >= 0.3 && r.wings === 'open');
      expect(hunch.length / 30, 'in the hunch-whistle').toBeGreaterThan(1);
      const whistles = hunch.filter((r, i) => i === 0 || r.t - hunch[i - 1].t > 0.1);
      expect(whistles.length, 'whistles again and again').toBeGreaterThanOrEqual(3);
    },
  },
  {
    species: 'Pigeon Guillemot', scene: 'beach', behavior: 'whistleDisplay',
    claim: 'Mates whistle in duets, and a male chases his mate on the water',
    check({ rows, size }) {
      // From the moment she is there (it may first have to get onto the water) to the end.
      const withMate = rows.slice(rows.findIndex((r) => r.others.length === 1), -1);
      expect(withMate.length / 30, 'its mate is there throughout').toBeGreaterThan(5);
      expect(withMate.every((r) => r.others.length === 1 && r.others[0][1] === 0), 'she is on the water').toBe(true);
      // The chase: both move off the same way, he within two body lengths behind her.
      const end = withMate.at(-1)!;
      const start = withMate[0];
      expect(Math.abs(end.others[0][0] - start.others[0][0]) / size, 'she makes off').toBeGreaterThanOrEqual(2);
      expect(Math.sign(end.others[0][0] - start.others[0][0]), 'he goes the same way').toBe(Math.sign(end.x - start.x));
      expect(Math.abs(end.x - end.others[0][0]) / size, 'close behind').toBeLessThanOrEqual(2);
    },
  },
  // Lincoln's Sparrow (research/birds/passerellidae.md).
  {
    species: 'Lincoln’s Sparrow', scene: 'yard', behavior: 'forage',
    claim: 'Hops on the ground under dense brush, scratching in the litter and picking up seeds, and rarely strays from cover',
    check({ rows, pecks }) {
      const brush = HABITATS.yard.brush!;
      const under = (x: number) => x >= brush.x[0] - 0.5 && x <= brush.x[1] + 0.5;
      expect(pecks.length, 'picks things up').toBeGreaterThanOrEqual(3);
      expect(pecks.every((p) => under(p.x)), 'every peck under the brush').toBe(true);
      // From its first peck to its last, on the ground it never leaves the brush.
      const span = rows.filter((r) => r.t >= pecks[0].t && r.t <= pecks.at(-1)!.t);
      expect(span.every((r) => under(r.x)), 'stays under cover').toBe(true);
      // Scratching: the feet rake back, again and again, under the brush.
      const rakes = span.filter((r, i) => r.kick > 0.8 && !(i > 0 && span[i - 1].kick > 0.8));
      expect(rakes.length, 'scratches').toBeGreaterThanOrEqual(4);
      // Hops: short lifts off the ground between stops, not a walk.
      const lifts = span.filter((r, i) => r.alt > 0.15 && !(i > 0 && span[i - 1].alt > 0.15));
      expect(lifts.length, 'hops').toBeGreaterThanOrEqual(4);
    },
  },
  {
    species: 'Lincoln’s Sparrow', scene: 'yard', behavior: 'forage',
    claim: 'Peeks out on a low twig with the back of its head raised in a small peak, then slips back into the brush',
    check({ rows }) {
      const brush = HABITATS.yard.brush!;
      const peek = rows.filter((r) => r.state === 'perch' && Math.abs(r.alt - brush.h) < 0.05 && r.crest > 0.8);
      expect(peek.length / 30, 'a moment on the stem, crown raised').toBeGreaterThanOrEqual(0.6);
      expect(peek.length / 30, 'only a moment').toBeLessThanOrEqual(2);
      expect(peek.every((r) => Math.min(Math.abs(r.x - brush.x[0]), Math.abs(r.x - brush.x[1])) < 1), 'at the edge of the brush').toBe(true);
      const last = rows.at(-1)!;
      expect(last.state === 'ground' && last.x > brush.x[0] && last.x < brush.x[1], 'back under the brush').toBe(true);
      expect(last.crest, 'crown down again').toBe(0);
    },
  },
  // House Sparrow (research/birds/passeridae.md).
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'fly',
    claim: 'Flies low and straight, beating its wings all the way without a glide',
    check({ rows, size }) {
      const air = rows.filter((r) => r.state === 'air');
      // From a tree it comes down to it first.
      const low = air.filter((r) => r.alt / size < 1.8 || r.alt < rows[0].alt * 0.5);
      expect(low.length / air.length, 'share of the flight low over the ground').toBeGreaterThan(rows[0].alt > 12 ? 0.5 : 0.85);
      expect(air.slice(2).every((r) => r.wings === 'open'), 'never shuts its wings').toBe(true);
      // The longest stretch between two changes of the wing's height.
      let still = 0, longest = 0;
      air.forEach((r, i) => (longest = Math.max(longest, (still = i && r.flap === air[i - 1].flap ? still + 1 : 0))));
      expect(longest / 30, 'seconds with the wings held set').toBeLessThan(0.15);
      // No rise and dip: the height turns over at most twice, up to its level and down from it.
      let turns = 0, way = 0, mark = air[0].alt;
      for (const r of air) if (Math.abs(r.alt - mark) > 0.4) {
        if (way && Math.sign(r.alt - mark) !== way) turns++;
        way = Math.sign(r.alt - mark), mark = r.alt;
      }
      expect(turns, 'rises and dips').toBeLessThanOrEqual(2);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'forage',
    claim: 'Hops about on the ground in a group, picking up seed',
    check({ rows, size, takes }) {
      expect(Math.max(...rows.map((r) => r.others.length)), 'others with it').toBe(4);
      const down = rows.slice(rows.findIndex((r) => r.others.length && r.others.every((o) => o[1] < 1.3)));
      const hops = rows.filter((r, i) => i && r.state === 'perch' && r.alt / size > 0.18 && rows[i - 1].alt / size <= 0.18);
      expect(hops.length, 'hops a viewer can see').toBeGreaterThanOrEqual(6);
      expect(Math.max(...down.map((r) => r.x)) - Math.min(...down.map((r) => r.x)), 'gets about').toBeGreaterThan(size * 0.7);
      expect(takes.length, 'seeds').toBeGreaterThanOrEqual(4);
      expect(hops[hops.length - 1].t, 'on to the end').toBeGreaterThan(rows[rows.length - 1].t - 3);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'forage',
    claim: 'Threatens another: body level, head forward, wings half open, tail up; then wings lifted, tail fanned, bill open',
    check({ rows, size }) {
      const level = rows.filter((r) => r.state === 'ground' && r.wings === 'open' && Math.abs(r.pitch) < 0.05 && r.neckExt > 1.9 && r.tailAngle > 0.5);
      const half = level.filter((r) => r.flap < -0.4 && r.beakOpen === 0);
      const strong = level.filter((r) => r.flap > 0.7 && r.tailFan > 0.95 && r.beakOpen > 0.95);
      expect(half.length / 30, 'the threat').toBeGreaterThan(0.4);
      expect(strong.length / 30, 'the stronger one').toBeGreaterThan(0.4);
      expect(strong[0].t, 'after it').toBeGreaterThan(half[half.length - 1].t);
      // At a bird right in front of it, which goes.
      const at = strong[0];
      const next = rows.slice(rows.indexOf(at)).slice(0, 60);
      const rival = at.others[0];
      expect(((rival[0] - at.x) * at.facing) / size, 'the rival in front of it').toBeGreaterThan(0.5);
      expect(((rival[0] - at.x) * at.facing) / size, 'close').toBeLessThan(1.4);
      expect(Math.max(...next.map((r) => (r.others[0][0] - rival[0]) * at.facing)) / size, 'hops off').toBeGreaterThan(1);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'dustBath',
    claim: 'Scrapes a hollow in bare soil with its feet, settles in belly first, flicks dust over its back, then shakes hard',
    check({ rows, size }) {
      const [soil] = HABITATS.yard.soil!;
      const dug = rows.findIndex((r) => r.scrapes.some((s) => s[2] === 1 && Math.abs(s[0] - r.x) < 1));
      const rakes = rows.slice(0, dug + 2).filter((r, i, all) => i && r.kick > 0.6 && all[i - 1].kick <= 0.6);
      expect(rakes.length, 'digs with its feet').toBeGreaterThanOrEqual(6);
      expect(rows[dug].x > soil.from && rows[dug].x < soil.to, 'on the bare soil').toBe(true);
      const belly = rows.filter((r) => r.crouch > 0.98 && r.tailFan > 0.95);
      expect(belly[0].t, 'then down').toBeGreaterThan(rows[dug].t);
      expect(belly.length / 30, 'on its belly').toBeGreaterThan(3);
      const flicks = belly.filter((r, i) => i && r.flap > 0.3 && belly[i - 1].flap <= 0.3);
      expect(flicks.length, 'wing flicks').toBeGreaterThanOrEqual(12);
      expect(Math.max(...belly.map((r) => r.dust[1])) / size, 'dust above its back').toBeGreaterThan(0.4);
      const after = rows.filter((r) => r.t > belly[belly.length - 1].t && r.crouch < 0.05);
      const shakes = after.filter((r, i) => i && r.shake > 0.15 && after[i - 1].shake <= 0.15);
      expect(shakes.length, 'shakes').toBeGreaterThanOrEqual(4);
      expect(Math.max(...after.map((r) => r.dust[0])), 'the dust flies').toBeGreaterThan(20);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'dustBath',
    claim: 'Several bathe together, and the shallow hollows remain',
    check({ rows, size }) {
      // Never one bird in front of another, coming, bathing or shaking.
      const near = rows.filter((r) => r.state !== 'air').flatMap((r) => r.others.filter((o) => o[1] < 0.5).map((o) => Math.abs(o[0] - r.x)));
      expect(Math.min(...near) / size, 'apart').toBeGreaterThan(0.75);
      const last = rows.filter((r) => r.others.length).pop()!;
      expect(last.scrapes.length, 'and after they have gone').toBe(3);
      expect(last.others.length === 2 && last.others.every((o) => o[0] < 0 || o[0] > 100), 'the others fly off').toBe(true);
      const end = rows.filter((r) => r.others.every((o) => o[1] < 0.01)).pop()!;
      expect(end.scrapes.length, 'a hollow for each bird, still there at the end').toBe(3);
      const xs = [end.x, ...end.others.map((o) => o[0])];
      for (const [x] of end.scrapes) expect(Math.min(...xs.map((b) => Math.abs(b - x))) / size, 'its bird off to one side').toBeGreaterThan(0.3);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'feedTogether',
    claim: 'The flock hops and pecks together and squabbles; startled, it bursts up and dives into the nearest bushes',
    check({ birds, size }) {
      expect(birds.length).toBe(12);
      const flush = birds.map((b) => b.rows.reduce((last, r, i) => (i && r.state === 'air' && b.rows[i - 1].state !== 'air' ? i : last), -1));
      const up = birds.map((b, i) => b.rows[flush[i]].t);
      expect(Math.max(...up) - Math.min(...up), 'seconds from the first up to the last').toBeLessThan(0.4);
      const shrub = HABITATS.yard.perches.find((p) => p.kind === 'shrub')!;
      let threats = 0;
      const posturing: number[][] = [];
      birds.forEach((b, i) => {
        const fed = b.rows.slice(0, flush[i]);
        expect(b.pecks.length, 'pecks').toBeGreaterThanOrEqual(3);
        expect(fed.some((r) => r.state === 'perch' && r.alt / size > 0.15 && r.alt / size < 0.3), 'hops').toBe(true);
        if (fed.some((r) => r.wings === 'open' && r.state === 'ground' && r.flap > 0.7 && r.beakOpen > 0.9)) threats++;
        const shown = fed.filter((r) => r.wings === 'open' && r.state === 'ground').map((r) => r.t);
        if (shown.length) posturing.push([shown[0], shown[shown.length - 1]]);
        expect(Math.abs(b.rows[flush[i]].x - shrub.x) / size, 'from out in the open').toBeGreaterThan(1.5);
        const end = b.rows[b.rows.length - 1];
        expect(Math.abs(end.x - shrub.x), 'in the shrub').toBeLessThan(9);
        expect(end.cover, 'in among its leaves').toBeGreaterThanOrEqual(0.6);
        const top = Math.max(...HABITATS.yard.foliage.filter((c) => c.y < c.r + 1 && Math.abs(end.x - c.x) < c.r).map((c) => c.y + Math.sqrt(c.r ** 2 - (end.x - c.x) ** 2)));
        expect((top - end.y + end.depth) / size, 'its feet under the top of them').toBeGreaterThan(0.3);
      });
      expect(threats, 'squabbles').toBe(2);
      posturing.sort((a, b) => a[0] - b[0]);
      expect(posturing.length).toBe(2);
      expect(posturing[1][0], 'one at a time').toBeGreaterThan(posturing[0][1]);
      for (const [from, to] of posturing) expect(to - from, 'short').toBeLessThan(2.5);
      // No two feeding birds read as one: apart along the seed or in depth.
      expect(mergedFor(birds.map((b) => b.rows.slice(60, Math.min(...flush)).map((r) => ({ x: r.x, y: r.y - r.depth, down: r.state !== 'air' }))), size), 'longest two are drawn as one, seconds').toBeLessThan(0.4);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'flyTogether',
    claim: 'The flock flies off together on a straight line, wings beating all the way, and lands again as a group',
    check({ birds, size }) {
      const up = birds.map((b) => b.rows.find((r) => r.state === 'air')!.t);
      expect(Math.max(...up) - Math.min(...up), 'seconds from the first up to the last').toBeLessThan(2);
      const air = birds.map((b) => b.rows.filter((r) => r.state === 'air').slice(2));
      const ways = air.map((a) => Math.sign(a[a.length - 1].x - a[0].x));
      expect(ways.filter((w) => w === ways[0]).length, 'all the same way').toBeGreaterThanOrEqual(birds.length - 2);
      expect(air.every((a) => a.every((r) => r.wings === 'open')), 'wings beating').toBe(true);
      // Straight: once up, and until it comes down, each bird keeps one height, low over the ground.
      for (const a of air) {
        const mid = a.filter((r) => r.t > a[0].t + 1.2 && r.t < a[a.length - 1].t - 1.4).map((r) => r.y / size);
        expect(mid.length / 30, 'seconds across').toBeGreaterThan(0.35);
        expect(Math.max(...mid) - Math.min(...mid), 'level').toBeLessThan(0.35);
        expect(Math.max(...mid), 'low').toBeLessThan(2.7);
      }
      const down = birds.map((b) => b.rows[b.rows.length - 1]).sort((a, b) => a.x - b.x);
      expect(down.every((r) => r.state === 'ground'), 'down on the ground').toBe(true);
      expect(Math.max(...down.map((r, k) => (k ? r.x - down[k - 1].x : 0))) / size, 'as one group').toBeLessThan(1);
    },
  },
  {
    species: 'House Sparrow', scene: 'yard', behavior: 'chorus',
    claim: 'The flock chirps together inside a dense shrub, out of sight, and all fall silent',
    check({ birds, size }) {
      const n = Math.min(...birds.map((b) => b.rows.length));
      const inside = birds.map((b) => b.rows.findIndex((r, i) => r.cover >= 0.6 && b.rows[i + 1]?.cover === r.cover));
      expect(Math.min(...inside), 'every bird goes in').toBeGreaterThan(0);
      birds.forEach((b, i) => expect(b.rows.slice(inside[i]).every((r) => r.cover >= 0.6 && r.state === 'perch'), 'and stays').toBe(true));
      const hidden = birds.filter((b) => b.rows[n - 1].cover === 1).length;
      expect(hidden, 'most out of sight').toBeGreaterThanOrEqual(7);
      expect(hidden, 'a few looking out').toBeLessThanOrEqual(10);
      for (const [i, b] of birds.entries())
        for (const o of birds.slice(i + 1)) {
          const [p, q] = [b.rows[n - 1], o.rows[n - 1]];
          expect(Math.hypot(p.x - q.x, p.y - q.y) / size, 'each on its own seat').toBeGreaterThan(MIN_GAP - 0.01);
        }
      const singing = Array.from({ length: n }, (_, k) => birds.filter((b) => b.rows[k].beakOpen > 0.3).length);
      const from = Math.max(...inside);
      let quiet = 0, longest = 0, at = 0;
      for (let k = from; k < n; k++) if ((quiet = singing[k] ? 0 : quiet + 1) > longest) [longest, at] = [quiet, k];
      expect(singing.slice(from, at - longest).reduce((s, v) => s + (v >= 3 ? 1 : 0), 0) / (at - longest - from), 'share of the time three or more call at once').toBeGreaterThan(0.6);
      expect(longest / 30, 'then silence').toBeGreaterThan(1.8);
      expect(singing.slice(at).some((v) => v > 0), 'before they start again').toBe(true);
    },
  },
  // Common Yellowthroat (research/birds/parulidae.md).
  {
    species: 'Common Yellowthroat', scene: 'yard', behavior: 'forage',
    claim: 'Works low through the growth, mostly out of sight, hopping and picking insects off leaves and stems near the ground',
    check({ rows, size }) {
      const work = rows.slice(rows.findIndex((r) => r.state === 'perch' && r.x < STAND.x[1]));
      // Hidden: its back below the top of the growth drawn over it (the feet a body's height, 0.6 of its length, under that).
      const hidden = work.filter((r) => r.x > STAND.x[0] && r.x < STAND.x[1] && r.y < STAND.h - size * 0.6);
      expect(hidden.length / work.length, 'mostly out of sight').toBeGreaterThan(0.75);
      const takes = rows.filter((r, i) => r.carry && !rows[i - 1]?.carry);
      expect(takes.length, 'insect after insect').toBeGreaterThanOrEqual(6);
      const low = takes.filter((r) => r.state === 'perch');
      expect(low.length).toBeGreaterThanOrEqual(5);
      const leaves = FOOD_SITES.yard.stemBugs!.units!;
      for (const r of low) {
        expect(r.bill[1], `${r.t}: near the ground`).toBeLessThan(size * 1.2);
        expect(Math.min(...leaves.map((u) => Math.hypot(u.x - r.bill[0], u.y - r.bill[1]))), `${r.t}: bill on a leaf`).toBeLessThan(0.5);
      }
      // Hops: from leaf to leaf without opening the wings.
      const hops = work.filter((r, i) => i > 0 && r.state === 'perch' && r.speed > 3 && work[i - 1].speed <= 3);
      expect(hops.length, 'hops').toBeGreaterThanOrEqual(4);
      expect(hops.every((r) => r.wings === 'folded'), 'wings shut').toBe(true);
    },
  },
  {
    species: 'Common Yellowthroat', scene: 'yard', behavior: 'forage',
    claim: 'Now and then hovers a moment to take an insect',
    check({ rows, size }) {
      const i = rows.findIndex((r, k) => r.state === 'air' && r.carry && !rows[k - 1].carry);
      expect(i, 'a take in the air').toBeGreaterThan(0);
      const hover = rows.slice(i - 20, i);
      expect(hover.every((r) => r.state === 'air' && r.wings === 'open' && Math.hypot(r.x - rows[i].x, r.y - rows[i].y) < size * 0.6), 'in place, on beating wings').toBe(true);
      // The bill at one leaf for the last 0.3 s before it takes the insect, not only at the take.
      const off = (r: Row) => Math.min(...FOOD_SITES.yard.stemBugs!.units!.map((u) => Math.hypot(u.x - r.bill[0], u.y - r.bill[1])));
      expect(Math.max(...rows.slice(i - 9, i + 1).map(off)), 'bill at the leaf').toBeLessThan(0.7);
      const flips = rows.filter((r, k) => k > 0 && r.state === 'air' && rows[k - 1].state === 'air' && r.facing !== rows[k - 1].facing);
      expect(flips.length, 'no flip in the air').toBe(0);
    },
  },
  {
    species: 'Common Yellowthroat', scene: 'yard', behavior: 'popUp',
    claim: 'Skulks in the low cover, comes up to the top of a tall stalk to sing, and soon drops back out of sight',
    check({ rows, size }) {
      const covered = (r: Row) => r.state === 'perch' && r.x > STAND.x[0] && r.x < STAND.x[1] && r.y < STAND.h - size * 0.6;
      const up = rows.findIndex((r) => STAND.stalks.some((s) => Math.hypot(r.x - s.x, r.y - s.y) < 0.1));
      expect(rows.slice(0, up).filter(covered).length / 30, 'in the cover first').toBeGreaterThan(1.5);
      const calls = rows.slice(0, up).filter((r, i, a) => covered(r) && r.beakOpen > 0.7 && !(a[i - 1]?.beakOpen > 0.7));
      expect(calls.length, 'its call gives it away from inside the cover').toBeGreaterThanOrEqual(3);
      const down = up + rows.slice(up).findIndex(covered);
      const top = rows.slice(up, down).filter((r) => r.state === 'perch');
      expect(top.filter((r, i) => r.beakOpen > 0.8 && !(top[i - 1]?.beakOpen > 0.8)).length, 'sings from the top').toBeGreaterThanOrEqual(8);
      expect((down - up) / 30, 'soon back down').toBeLessThan(7);
      expect(covered(rows.at(-1)!), 'ends out of sight').toBe(true);
    },
  },
  {
    species: 'Common Yellowthroat', scene: 'yard', behavior: 'popUp',
    claim: 'Sings in flight, rising well above the cover, then drops silently back in',
    check({ rows, size }) {
      const peak = rows.reduce((b, r, i) => (r.y > rows[b].y ? i : b), 0);
      let from = peak;
      while (rows[from - 1].state === 'air') from--;
      let to = peak;
      while (rows[to].state === 'air') to++;
      expect(rows[from].y, 'up out of the cover').toBeLessThan(STAND.h);
      expect(rows[peak].y, 'well above it').toBeGreaterThan(STAND.h + size * 3);
      const notes = rows.slice(from, peak).filter((r, i, a) => r.beakOpen > 0.8 && !(a[i - 1]?.beakOpen > 0.8));
      expect(notes.length, 'singing on the way up').toBeGreaterThanOrEqual(5);
      const near = rows.slice(from, to).filter((r) => r.y > rows[peak].y - 2 && r.beakOpen > 0).length;
      expect(near / 30, 'a burst of song at the top').toBeGreaterThan(0.8);
      expect(Math.abs(rows[peak].x - rows[from].x), 'an arc, not straight up').toBeGreaterThan(size * 0.8);
      expect(rows.slice(peak, to).filter((r) => r.y < rows[peak].y - 2).every((r) => r.beakOpen === 0), 'silent on the way down').toBe(true);
      expect(rows[to].x > STAND.x[0] && rows[to].x < STAND.x[1], 'back into the same cover').toBe(true);
      expect(rows[to].y).toBeLessThan(STAND.h - size * 0.6);
    },
  },
  // Glaucous-winged Gull (research/birds/laridae.md).
  {
    species: 'Glaucous-winged Gull', scene: 'beach', behavior: 'soar',
    claim: 'Soars and glides on long, pointed wings, then flies on with slow wingbeats',
    check({ rows }) {
      // The soar: a long stretch aloft without a full wingbeat (the bank shifts the wing a little, never a stroke).
      const air = rows.filter((r) => r.state === 'air');
      let run = 0, best = 0, end = 0;
      air.forEach((r, i) => {
        run = r.flap > -0.5 ? run + 1 : 0;
        if (run > best) [best, end] = [run, i];
      });
      expect(best / 30, 'gliding on set wings').toBeGreaterThanOrEqual(6);
      // Then on, flapping: downstrokes no more than 4 a second.
      const after = air.slice(end + 1);
      const strokes = after.filter((r, i) => i > 0 && r.flap <= -0.5 && after[i - 1].flap > -0.5).length;
      expect(strokes, 'flies on, flapping').toBeGreaterThanOrEqual(2);
      const secs = (after.at(-1)!.t - after[0].t) || 1;
      expect(strokes / secs, 'slow wingbeats').toBeLessThanOrEqual(4);
      // The wing is drawn pointed and tapering (Look.wingShape); an eagle's isn't.
      const look = (name: string) => new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.beach)).look;
      expect(look('Glaucous-winged Gull').wingShape, 'pointed wing').toBe('pointed');
      expect(look('Bald Eagle').wingShape, "an eagle's is the broad one").toBeUndefined();
    },
  },
  {
    species: 'Glaucous-winged Gull', scene: 'beach', behavior: 'roostTogether',
    claim: 'Flocks gather on a beach above the wash; they sit and sleep or stand and preen',
    check({ birds }) {
      const settled = birds.map((b) => b.rows[Math.floor(b.rows.length * 0.6)]);
      expect(settled.every((r) => r.state === 'ground' && r.x < HABITATS.beach.water!.from), 'the flock on the beach').toBe(true);
      let sleepers = 0, preeners = 0;
      for (const b of birds) {
        let sit = 0, bestSit = 0;
        for (const r of b.rows) bestSit = Math.max(bestSit, (sit = r.crouch >= 0.9 && r.neck < 0.5 ? sit + 1 : 0));
        const nibbles = b.rows.filter((r, i) => i > 0 && r.head <= -2.1 && b.rows[i - 1].head > -2.1).length;
        if (bestSit / 30 >= 4) sleepers++;
        else if (nibbles >= 4) preeners++;
      }
      expect(sleepers + preeners, 'every bird sleeps or preens').toBe(birds.length);
      expect(sleepers > 0 && preeners > 0, 'some of each').toBe(true);
    },
  },
  {
    species: 'Glaucous-winged Gull', scene: 'beach', behavior: 'gatherOverFish',
    claim: 'A school of small fish at the surface; gulls fly in from all sides, drop to snatch a fish, and swallow it at the edge',
    check({ birds, rows }) {
      expect(rows.filter((r) => r.leaping > 0).length / rows.length, 'fish leaping at the surface').toBeGreaterThan(0.5);
      // Where the school is: the middle of the drops.
      const drops = birds.flatMap((b) => b.rows.filter((r, i) => r.state === 'air' && r.alt < 1 && i > 0 && b.rows[i - 1].alt >= 1));
      const x0 = drops.reduce((a, r) => a + r.x, 0) / drops.length;
      // From all sides: birds come in over it from beyond it as well as from the shore side.
      const beyond = birds.filter((b) => b.rows.some((r) => r.state === 'air' && r.x > x0 + 8));
      expect(beyond.length, 'some come in from the far side').toBeGreaterThanOrEqual(2);
      for (const b of birds) {
        const caught = b.rows.filter((r, i) => r.carry === 'fish' && i > 0 && b.rows[i - 1].carry !== 'fish');
        expect(caught.length, 'each comes up with fish').toBeGreaterThanOrEqual(3);
        // Each fish is gone (swallowed) by the time it is back up out of the drop, off the middle of the crowd.
        for (const c of caught) {
          const k = b.rows.indexOf(c);
          const done = b.rows.find((r, i) => i > k && r.carry !== 'fish')!;
          expect(done.alt, 'swallowed up off the water').toBeGreaterThan(2);
        }
      }
    },
  },
  {
    species: 'Glaucous-winged Gull', scene: 'beach', behavior: 'footPaddle',
    claim: 'Treads rapidly in place, both feet in turn, for several seconds; then strikes at what came up in front of it',
    check({ rows, pecks }) {
      // Bouts: runs of rows treading (stride swinging) in one place.
      // (A frame where the stride passes zero belongs to the bout: a bout ends after 0.2 s with the feet still.)
      const bouts: Trace['rows'][] = [];
      let cur: Trace['rows'] = [];
      let last = -Infinity;
      for (const r of rows) {
        const treading = Math.abs(r.stride) > 0.05 && (r.state === 'ground' || r.state === 'wading');
        if (!treading && cur.length && r.t - last > 0.2) bouts.push(cur), (cur = []);
        if (treading) last = r.t;
        if (treading || (cur.length && r.t - last <= 0.2)) cur.push(r);
      }
      if (cur.length) bouts.push(cur);
      const long = bouts.filter((b) => b.at(-1)!.t - b[0].t >= 3.5);
      expect(long.length, 'bouts of several seconds').toBeGreaterThanOrEqual(2);
      for (const b of long) {
        expect(Math.max(...b.map((r) => r.x)) - Math.min(...b.map((r) => r.x)), 'in place').toBeLessThan(0.05);
        // Each foot stamps about 3.2 times a second (O'Donnell 2008): stride crosses zero twice per stamp of one foot.
        const crossings = b.filter((r, i) => i > 0 && Math.sign(r.stride) !== Math.sign(b[i - 1].stride)).length;
        const rate = crossings / 2 / (b.at(-1)!.t - b[0].t);
        expect(rate, 'stamps per foot a second').toBeGreaterThan(2.7);
        expect(rate, 'stamps per foot a second').toBeLessThan(3.7);
        // Then, without stepping back, it pecks where it stood.
        const next = pecks.find((p) => p.t >= b.at(-1)!.t - 0.25);
        expect(next, 'strikes after the bout').toBeTruthy();
        expect(Math.abs(next!.x - b.at(-1)!.x), 'no step back').toBeLessThan(0.05);
      }
    },
  },
  // Northern Harrier (research/birds/accipitridae.md).
  ...(['yard', 'beach'] as const).flatMap((scene): Claim[] => [
    {
      species: 'Northern Harrier', scene, behavior: 'forage',
      claim: 'Glides back and forth a few feet above the grass, wings in a shallow V, rocking from side to side, head down: lower than a Turkey Vulture hunts',
      check({ rows, size }) {
        const { search } = harrierHunt(rows);
        // Back and forth: two turns after it sets off. The passes are from before the first of them to the second.
        const turns = search.filter((r, i) => i > 0 && r.t > 0.5 && r.facing !== search[i - 1].facing).slice(-2);
        expect(turns.length, 'turns back').toBe(2);
        const passes = search.filter((r) => r.t > turns[0].t - 1.8 && r.t <= turns[1].t);
        expect(Math.max(...passes.map((r) => r.alt)), 'a few feet up').toBeLessThan(size);
        expect(Math.min(...passes.map((r) => r.alt)), 'clear of the grass').toBeGreaterThan(3);
        const set = passes.filter((r) => Math.abs(r.flap - 0.25) < 0.01);
        expect(set.length / passes.length, 'mostly gliding, wings set in the V').toBeGreaterThan(0.7);
        expect(rock(set.map((r) => r.wingTilt), 0.12), 'tips one way, then the other').toBeGreaterThanOrEqual(4);
        expect(Math.max(...set.map((r) => r.bank)), 'shows its underside').toBeGreaterThan(0.4);
        expect(Math.min(...set.map((r) => r.bank)), 'and its back').toBeLessThan(-0.4);
        expect(Math.max(...passes.map((r) => r.head)), 'looking down all the while').toBeLessThan(-0.35);
        const vulture = traceBehavior('Turkey Vulture', 'beach', 'forage').rows.filter((r) => r.state === 'air' && r.wings === 'open' && Math.abs(r.flap - 0.22) < 0.01);
        expect(Math.max(...set.map((r) => r.alt)), 'lower than a vulture').toBeLessThan(Math.min(...vulture.slice(0, 60).map((r) => r.alt)));
      },
    },
    {
      species: 'Northern Harrier', scene, behavior: 'forage',
      claim: 'When it finds one it hovers a moment, then drops feet-first into the grass',
      check({ rows, takes, size }) {
        const { hover, drop, land } = harrierHunt(rows);
        expect(hover.length / 30, 'seconds hovering').toBeGreaterThan(1);
        expect(hover.length / 30).toBeLessThan(2.5);
        expect(Math.max(...hover.map((r) => r.x)) - Math.min(...hover.map((r) => r.x)), 'over one spot').toBeLessThan(0.2 * size);
        expect(hover.every((r) => r.prey && Math.abs(r.prey[0] - r.x) < 1.5), 'over the vole').toBe(true);
        expect(drop.length / 30, 'a quick drop').toBeLessThan(0.8);
        expect(Math.max(...drop.map((r) => r.x)) - Math.min(...drop.map((r) => r.x)), 'straight down').toBeLessThan(1.5);
        const end = drop[drop.length - 1];
        expect(end.feet, 'legs down').toBeGreaterThan(0.9);
        expect(end.foot[1], 'the feet get there first').toBeLessThan(end.bill[1] - 0.1 * size);
        expect(Math.min(...drop.map((r) => r.foot[1])), 'and not through the ground').toBeGreaterThan(-0.5);
        expect(Math.abs(end.foot[0] - takes[0].x), 'onto the vole').toBeLessThan(1);
        expect(land.carry).toBe('vole');
        // It comes to stand without a jump: the bill moves on no faster than in the drop.
        expect(Math.hypot(land.bill[0] - end.bill[0], land.bill[1] - end.bill[1]), 'no snap at the landing').toBeLessThan(0.12 * size);
        // Then it tears at the vole under its feet, again and again.
        const at = rows.filter((r) => r.t > land.t && Math.hypot(r.bill[0] - r.x, r.bill[1]) < 0.2 * size);
        expect(at.length / 30, 'seconds with the bill at the vole').toBeGreaterThan(0.9);
      },
    },
  ]),
  // Red-tailed, Rough-legged and Sharp-shinned Hawk (research/birds/accipitridae.md).
  ...([['Red-tailed Hawk', 'yard', 'forage'], ['Red-tailed Hawk', 'beach', 'forage'], ['Rough-legged Hawk', 'yard', 'perchHunt']] as const).map(([species, scene, behavior]): Claim => ({
    species, scene, behavior,
    claim: 'Sits upright high up and watches the ground for a long time, swoops down on a vole, grabs it in its feet and carries it up to a perch to eat',
    check({ rows, takes, pecks, size }) {
      expect(takes.length).toBe(1);
      const took = rows.findIndex((r) => r.t >= takes[0].t);
      const off = rows.slice(0, took).map((r) => r.state).lastIndexOf('perch');
      let from = off;
      while (from > 0 && rows[from - 1].state === 'perch') from--;
      const sat = rows.slice(from, off + 1).filter((r) => r.crouch === 0);
      expect(sat.length / 30, 'seconds watching').toBeGreaterThan(5);
      expect(sat[0].alt, 'high up').toBeGreaterThan(20);
      // From the moment it has settled its head stays about level; it leans only as it goes.
      const calm = sat.slice(10, -10);
      expect(Math.min(...calm.map((r) => r.pitch)), 'upright').toBeGreaterThan(0.45);
      expect(Math.min(...calm.map((r) => r.head)), 'head not tipped down').toBeGreaterThan(-0.5);
      const swoop = rows.slice(off + 1, took);
      expect(swoop.filter((r) => r.wings === 'open' && Math.abs(r.flap - 0.6) < 0.15).length / 30, 'seconds on open, still wings').toBeGreaterThan(0.4);
      expect(Math.min(...swoop.map((r) => r.pitch)), 'not a headfirst plunge').toBeGreaterThan(-1.1);
      checkFeetFirst(rows, takes, size);
      checkCarriedUp(rows, took, pecks);
      const eats = rows.slice(took).filter((r) => r.state === 'perch').map((r) => r.bill[0]);
      expect(Math.min(...eats), 'eats inside the scene').toBeGreaterThan(0);
      expect(Math.max(...eats), 'eats inside the scene').toBeLessThan(100);
    },
  })),
  {
    species: 'Rough-legged Hawk', scene: 'yard', behavior: 'forage',
    claim: 'Faces into the wind and hangs over one spot on beating wings, its head perfectly still while the body and tail shift with each gust, then stops flapping and just hangs; then it drops feet first on a vole',
    check({ rows, takes, pecks, size }) {
      const all = hangs(rows, takes[0].t);
      expect(all.length, 'one spot, then another').toBe(2);
      expect(new Set(all.flat().map((r) => r.facing)).size, 'facing one way all the while').toBe(1);
      for (const h of all) {
        expect(h.length / 30, 'seconds on one spot').toBeGreaterThan(2);
        expect(h.length / 30, 'no longer than the real bird').toBeLessThan(7);
        checkStillHead(h, size);
        checkOpenSky(h, 'yard', size);
        // Beating first, wings going up and down about four times a second; then held out in a V.
        const beats = h.filter((r, i) => i && i < h.length - 1 && r.flap > h[i - 1].flap && r.flap >= h[i + 1].flap && r.flap > 0.5);
        expect(beats.length, 'beats').toBeGreaterThan(5);
        const last = h.slice(-30);
        expect(span(last.map((r) => r.flap)), 'the last second on still wings').toBeLessThan(0.15);
        expect(Math.min(...last.map((r) => r.flap)), 'raised').toBeGreaterThan(0.15);
      }
      const drop = rows.filter((r) => r.t > all[1][all[1].length - 1].t && r.t < takes[0].t);
      expect(Math.max(...drop.map((r) => r.sweep)), 'wings drawn in').toBeGreaterThan(0.5);
      checkFeetFirst(rows, takes, size);
      checkCarriedUp(rows, rows.findIndex((r) => r.t >= takes[0].t), pecks);
    },
  },
  ...([['Red-tailed Hawk', 'yard'], ['Red-tailed Hawk', 'beach'], ['Rough-legged Hawk', 'yard']] as const).map(([species, scene]): Claim => ({
    species, scene, behavior: 'kite',
    claim: 'Hangs almost motionless over one spot on set wings, watching for voles, then drops on one feet first',
    check({ rows, takes, pecks, size }) {
      const all = hangs(rows, takes[0].t);
      expect(all.length).toBe(1);
      expect(all[0].length / 30, 'seconds').toBeGreaterThan(5);
      checkStillHead(all[0], size);
      checkOpenSky(all[0], scene, size);
      expect(span(all[0].map((r) => r.flap)), 'not a wingbeat').toBeLessThan(0.2);
      expect(Math.abs(all[0][0].x - takes[0].x), 'over the vole').toBeLessThan(size);
      checkFeetFirst(rows, takes, size);
      checkCarriedUp(rows, rows.findIndex((r) => r.t >= takes[0].t), pecks);
    },
  })),
  ...([['Red-tailed Hawk', 'yard', 0.05, 0.2, 0], ['Red-tailed Hawk', 'beach', 0.05, 0.2, 0], ['Rough-legged Hawk', 'yard', 0.23, 0.45, 0.1]] as const).map(([species, scene, low, high, rocks]): Claim => ({
    species, scene, behavior: 'soar',
    claim: `Wide, slow circles with hardly a wingbeat, the wings raised in a ${rocks ? 'clear V, teetering slightly, less than a Northern Harrier does' : 'very slight V'}`,
    check({ rows, size }) {
      const circling = rows.slice(rows.map((r) => r.flap > low && r.flap < high).lastIndexOf(false) + 15);
      expect(circling.length / 30, 'seconds on set wings').toBeGreaterThan(8);
      expect(span(circling.map((r) => r.x)), 'wide').toBeGreaterThan(3 * size);
      checkRound(circling);
      const rock = span(circling.map((r) => r.wingTilt));
      if (!rocks) return expect(rock, 'steady').toBeLessThan(0.02);
      expect(rock, 'rocks').toBeGreaterThan(rocks);
      const harrier = traceBehavior('Northern Harrier', 'yard', 'soar').rows.slice(-150);
      expect(rock, 'less than a harrier').toBeLessThan(0.6 * span(harrier.map((r) => r.wingTilt)));
    },
  })),
  {
    species: 'Sharp-shinned Hawk', scene: 'yard', behavior: 'soar',
    claim: 'Circles tightly on spread wings, with a few quick flaps between glides',
    check({ rows }) {
      const circling = rows.slice(rows.findIndex((r) => r.t > 2.5));
      const wide = span(traceBehavior('Cooper’s Hawk', 'yard', 'soar').rows.slice(-300).map((r) => r.x));
      expect(span(circling.map((r) => r.x)), 'half as wide as a Cooper’s').toBeLessThan(0.6 * wide);
      expect(reversals(circling.map((r) => r.x)), 'round and round').toBeGreaterThanOrEqual(3);
      checkRound(circling);
      // Between the flaps the wings show, tipped toward us, not edge-on.
      const gliding = circling.filter((r, i) => i > 4 && circling.slice(i - 4, i).every((q) => q.flap === r.flap));
      expect(gliding.length / 30, 'seconds gliding').toBeGreaterThan(3);
      expect(Math.min(...gliding.map((r) => r.flap - r.wingTilt)), 'wing held out in sight').toBeGreaterThan(0.25);
      const beating = circling.filter((r) => r.flap < -0.3).length;
      expect(beating, 'some flaps').toBeGreaterThan(5);
      expect(beating / circling.length, 'mostly gliding').toBeLessThan(0.25);
    },
  },
  {
    species: 'Sharp-shinned Hawk', scene: 'yard', behavior: 'forage',
    claim: 'Waits hidden, bursts out fast and low with the shrub between it and the small birds, a few quick beats and a short glide; most dashes miss, and it carries off one about the size of a sparrow',
    check({ rows, size }) {
      const all = dashes(rows);
      expect(all.length, 'dashes').toBe(3);
      const [lo, hi] = FOOD_SITES.yard.flock!.x;
      for (const { wait, run, end } of all) {
        expect(wait.length / 30, 'seconds waiting').toBeGreaterThan(1.5);
        expect(wait.every((r) => r.behind), 'behind the tree').toBe(true);
        const low = run.filter((r) => r.x > 26 && r.x < lo - 3);
        expect(Math.max(...low.map((r) => r.alt)), 'low').toBeLessThan(0.8 * size);
        expect(low.every((r) => [r.others[0], ...r.flock].every(([x, y]) => x > hi + 1.5 && y < 0.1)), 'the birds beyond the shrub, unaware').toBe(true);
        expect(Math.max(...run.slice(-5).map((r) => r.speed)), 'a burst of speed').toBeGreaterThan(34);
        // Set wings between beats: at least a tenth of a second with no beat, somewhere on the way over or back.
        const back = rows.slice(end, end + 60).filter((r) => r.state === 'air' && r.feet < 0.1);
        expect([...run, ...back].filter((r, i, rs) => i > 2 && r.flap === rs[i - 1].flap && r.flap === rs[i - 2].flap).length, 'frames gliding').toBeGreaterThan(2);
      }
      expect(all.map((d) => rows[d.end + 9].carry), 'two of three come up empty').toEqual([null, null, 'prey']);
      const at = rows.findIndex((r) => r.carry === 'prey');
      expect(rows[at].carrySize * 0.2 * size, 'a sparrow is a small bundle').toBeLessThan(2.5);
      const perched = rows.findIndex((r, i) => i > at && r.state === 'perch');
      expect(Math.hypot(rows[perched].x - rows[at].x, rows[perched].y - rows[at].y), 'carried well away').toBeGreaterThan(15);
    },
  },
  // Peregrine Falcon and American Kestrel (research/birds/falconidae.md).
  ...(['beach', 'yard'] as const).map((scene): Claim => ({
    species: 'Peregrine Falcon', scene, behavior: 'forage',
    claim: 'Climbs high above a flock, folds its wings and falls almost straight down, then levels out hard and strikes with its feet; it misses more often than not, and climbs to try again; it carries its catch to a perch to eat',
    check({ rows, takes, pecks, size }) {
      const all = stoops(rows);
      expect(all.length, 'stoops').toBeGreaterThanOrEqual(2);
      for (const { fall, end } of all) {
        const [top, low] = [fall[0], rows[end]];
        expect(top.others.length, 'a flock').toBeGreaterThanOrEqual(7);
        expect(top.y - Math.max(...top.others.map((o) => o[1])), 'high above it').toBeGreaterThan(3.5 * size);
        const mid = fall.slice(Math.floor(fall.length * 0.3), Math.floor(fall.length * 0.7));
        expect(Math.min(...mid.map((r) => r.sweep)), 'wings folded').toBeGreaterThan(0.9);
        expect(Math.atan2(mid[0].y - mid.at(-1)!.y, Math.abs(mid.at(-1)!.x - mid[0].x)), 'almost straight down').toBeGreaterThan(1.2);
        expect(Math.max(...mid.map((r) => r.pitch)), 'head down').toBeLessThan(-1);
        const [a, b] = [rows[end - 1], low];
        expect(Math.abs(b.y - a.y) / Math.abs(b.x - a.x), 'level at the bottom').toBeLessThan(0.35);
        expect(Math.max(...fall.map((r) => r.speed)), 'faster than it cruises').toBeGreaterThan(45);
        expect(Math.min(...low.others.map((o) => Math.hypot(o[0] - low.foot[0], o[1] - low.foot[1]))), 'in among them').toBeLessThan(4);
      }
      const took = rows.findIndex((r) => r.t >= takes[0].t);
      expect(takes.length, 'one catch').toBe(1);
      for (const { end } of all.slice(0, 2)) expect(Math.hypot(rows[end].others[0][0] - rows[end].foot[0], rows[end].others[0][1] - rows[end].foot[1]), 'the bird slips past its feet').toBeGreaterThan(2);
      expect(all.slice(0, 2).every(({ end }) => end < took && rows[end + 6].carry === null), 'two come up empty').toBe(true);
      expect(rows[took + 1].others.length, 'one of the flock is gone').toBeLessThan(8);
      const perched = rows.findIndex((r, i) => i > took && r.state === 'perch');
      expect(rows.slice(took + 1, perched).every((r) => r.carry === 'prey'), 'in its feet all the way').toBe(true);
      expect(pecks.filter((p) => p.t > rows[perched].t).length, 'bites').toBeGreaterThanOrEqual(3);
    },
  })),
  {
    species: 'American Kestrel', scene: 'yard', behavior: 'forage',
    claim: 'Sits high up and watches the grass, bobs its head and pumps its tail, then swoops down and seizes a vole or a grasshopper in its feet; it eats a grasshopper on the ground and carries a vole back up',
    check({ rows, takes, pecks, size }) {
      const took = rows.findIndex((r) => r.t >= takes[0].t);
      const off = rows.slice(0, took).map((r) => r.state).lastIndexOf('perch');
      let from = off;
      while (from > 0 && rows[from - 1].state === 'perch') from--;
      const sat = rows.slice(from, off + 1);
      expect(sat[0].alt, 'high up').toBeGreaterThan(20);
      expect(sat.length / 30, 'seconds watching').toBeGreaterThan(4);
      const pump = pumps(sat);
      expect(pump.length, 'one pump').toBe(1);
      expect(rows[off].t - pump[0].t, 'just before it goes').toBeLessThan(2);
      expect(span(sat.slice(sat.indexOf(pump[0]) - 6, sat.indexOf(pump[0]) + 8).map((r) => r.head)), 'a bob of the head').toBeGreaterThan(0.2);
      checkFeetFirst(rows, takes, size);
      if (rows[took + 1].carry === 'vole') return checkCarriedUp(rows, took, pecks);
      expect(rows[took + 1].carry).toBe('grasshopper');
      expect(pecks.filter((p) => p.t > takes[0].t).length, 'bites').toBeGreaterThanOrEqual(3);
      expect(rows.slice(took).some((r) => r.state === 'perch'), 'eaten where it was caught').toBe(false);
    },
  },
  {
    species: 'American Kestrel', scene: 'yard', behavior: 'hoverHunt',
    claim: 'Hangs over one spot, wings beating fast with short glides between, the tail shifting and the head perfectly still, drops lower a time or two, then plunges on a vole',
    check({ rows, takes, pecks, size }) {
      const all = hangs(rows, takes[0].t);
      expect([2, 3], 'hangs').toContain(all.length);
      expect(new Set(all.flat().map((r) => r.facing)).size, 'facing one way').toBe(1);
      all.forEach((h, i) => {
        expect(h.length / 30, 'seconds').toBeGreaterThan(1.6);
        checkStillHead(h, size);
        const beats = h.filter((r, k) => k && k < h.length - 1 && r.flap > h[k - 1].flap && r.flap >= h[k + 1].flap && r.flap > 0.5);
        expect(beats.length / (h.length / 30), 'beats a second').toBeGreaterThan(3);
        expect(span(h.slice(-7).map((r) => r.flap)), 'a short glide at the end').toBeLessThan(0.15);
        expect(Math.min(...h.slice(-7).map((r) => r.flap - r.wingTilt)), 'the wings held out in it').toBeGreaterThan(0.25);
        if (!i) return;
        const [a, b] = [all[i - 1].at(-1)!, h[0]];
        expect(a.y - b.y, 'lower').toBeGreaterThan(2);
        expect(Math.abs(a.x - b.x), 'straight down').toBeLessThan(1);
      });
      expect(all.at(-1)![0].y, 'never down at the grass').toBeGreaterThan(size);
      for (const h of all) checkOpenSky(h, 'yard', size);
      const last = all.at(-1)!.at(-1)!, ahead = (takes[0].x - last.x) * last.facing;
      expect(ahead > 0 && ahead < size, `the vole just ahead of it, not ${ahead.toFixed(1)}`).toBe(true);
      checkFeetFirst(rows, takes, size);
      checkCarriedUp(rows, rows.findIndex((r) => r.t >= takes[0].t), pecks);
    },
  },
  {
    species: 'American Kestrel', scene: 'yard', behavior: 'tailPump',
    claim: 'Just after landing it pumps its tail, down and quickly back up, every two or three seconds; while it watches, only now and then, and once more with a bob of the head',
    check({ rows }) {
      const landed = rows.findIndex((r, i) => i && r.state === 'perch' && rows[i - 1].state === 'air');
      const all = pumps(rows.slice(landed));
      expect(all.length).toBe(5);
      const gaps = all.slice(1).map((r, i) => r.t - all[i].t);
      for (const g of gaps.slice(0, 3)) expect(g > 2 && g < 3, `every two or three seconds, not ${g.toFixed(1)}`).toBe(true);
      expect(gaps[3], 'then a long watch').toBeGreaterThan(5.5);
      const last = rows.indexOf(all[4]);
      expect(rows[last + 12].tailAngle, 'quickly back up').toBeGreaterThan(-0.1);
      expect(span(rows.slice(last - 6, last + 8).map((r) => r.head)), 'a bob of the head').toBeGreaterThan(0.2);
    },
  },
  // Turkey Vulture (research/birds/cathartidae.md).
  {
    species: 'Turkey Vulture', scene: 'beach', behavior: 'teeterSoar',
    claim: 'Sails low on wings held up in a shallow V, tipping from side to side as if unsteady and almost never flapping; two-toned underwings',
    check({ rows, size }) {
      const air = rows.filter((r) => r.state === 'air');
      const set = (r: Trace['rows'][number]) => r.wings === 'open' && r.flap > 0.15 && r.flap < 0.3;
      // The longest stretch on set wings, never a wingbeat.
      let run = 0, best = 0, end = 0;
      air.forEach((r, i) => {
        run = set(r) ? run + 1 : 0;
        if (run > best) [best, end] = [run, i];
      });
      // 7.90 to 7.93 s on 20 of seeds 1 to 100 where 8 was asked, never under 7.5.
      expect(best / 30, 'sails on set wings').toBeGreaterThanOrEqual(7.5);
      expect(air.filter(set).length / air.length, 'almost never flapping: set wings most of the time aloft').toBeGreaterThan(0.7);
      const sail = air.slice(end - best + 1, end + 1);
      // Raised in a V the whole way: above an eagle's level 0.12.
      expect(Math.min(...sail.map((r) => r.flap)), 'wings held up').toBeGreaterThanOrEqual(0.2);
      expect(Math.max(...sail.map((r) => r.alt)), 'low: within 2 body lengths of the ground').toBeLessThanOrEqual(2 * size);
      // Tipping: the two wings take turns higher, again and again, by a visible amount.
      const tips = sail.filter((r, i) => i > 0 && Math.sign(r.wingTilt) !== Math.sign(sail[i - 1].wingTilt)).length;
      expect(tips, 'tips from side to side').toBeGreaterThanOrEqual(4);
      expect(Math.max(...sail.map((r) => Math.abs(r.wingTilt))), 'a visible tip').toBeGreaterThanOrEqual(0.15);
      // Unsteady: the tips are not all alike.
      const peaks = sail.filter((r, i) => i > 0 && i < sail.length - 1 && Math.abs(r.wingTilt) >= Math.abs(sail[i - 1].wingTilt) && Math.abs(r.wingTilt) > Math.abs(sail[i + 1].wingTilt)).map((r) => Math.abs(r.wingTilt));
      expect(Math.max(...peaks) - Math.min(...peaks), 'irregular').toBeGreaterThan(0.03);
      const look = new (SPECIES.find((c) => c.taxon.common === 'Turkey Vulture')!)(new World(HABITATS.beach)).look;
      expect(look.flightFeathers && look.flightFeathers !== look.wing, 'pale flight feathers behind dark linings').toBe(true);
    },
  },
  {
    species: 'Turkey Vulture', scene: 'beach', behavior: 'forage',
    claim: 'Flies low on raised, rocking wings, working back and forth over one spot; on the ground it moves in hops',
    check({ rows, pecks, events, size }) {
      const down = events.find((e) => e.from === 'air' && (e.to === 'ground' || e.to === 'perch') && e.t > 1)!;
      expect(down, 'comes down').toBeTruthy();
      const take = pecks.find((p) => p.t > down.t)!;
      expect(take, 'feeds after it lands').toBeTruthy();
      // The search: aloft before it comes down, once it is down low from the perch it left.
      const low = rows.find((r) => r.t > 1.2 && r.alt <= 1.5 * size)!;
      const search = rows.filter((r) => r.state === 'air' && r.t >= low.t && r.t < down.t - 1);
      expect(search.filter((r) => r.wings === 'open' && r.flap > 0.15 && r.flap < 0.3).length / search.length, 'on raised, set wings').toBeGreaterThan(0.8);
      expect(Math.max(...search.map((r) => Math.abs(r.wingTilt))), 'rocking').toBeGreaterThanOrEqual(0.15);
      expect(Math.max(...search.map((r) => r.alt)), 'low').toBeLessThanOrEqual(1.5 * size);
      // Back and forth over the spot: it passes over where it feeds going both ways.
      const over = search.filter((r) => Math.abs(r.x - take.x) < 3);
      expect(new Set(over.map((r) => r.facing)).size, 'passes over it both ways').toBe(2);
      // Down a short way off, then hops (each hop a small arc off the ground) up to it.
      const gap = Math.abs(take.x - down.x);
      expect(gap, 'a short way off').toBeGreaterThanOrEqual(3);
      expect(gap, 'a short way off').toBeLessThanOrEqual(1.5 * size);
      const walk = rows.filter((r) => r.t >= down.t && r.t < take.t);
      const hops = walk.filter((r, i) => i > 0 && r.alt > 0.3 && walk[i - 1].alt <= 0.3).length;
      expect(hops, 'hops the last few steps').toBeGreaterThanOrEqual(2);
    },
  },
  {
    species: 'Turkey Vulture', scene: 'beach', behavior: 'sunWings',
    claim: 'Perched upright with both wings held wide open, still',
    check({ rows }) {
      const spread = rows.filter((r) => r.state === 'perch' && r.wings === 'open' && Math.abs(r.wingTilt) >= 1.3 - 1e-9);
      expect(spread.length / 30, 'wings held wide open, seconds').toBeGreaterThanOrEqual(5);
      expect(spread.every((r) => r.pitch >= 1.3), 'upright').toBe(true);
      const still = (k: 'x' | 'y' | 'flap' | 'wingTilt' | 'pitch') => Math.max(...spread.map((r) => r[k])) - Math.min(...spread.map((r) => r[k]));
      for (const k of ['x', 'y', 'flap', 'wingTilt', 'pitch'] as const) expect(still(k), `still: ${k}`).toBeLessThan(0.01);
    },
  },
  {
    species: 'Turkey Vulture', scene: 'beach', behavior: 'sunTogether',
    claim: 'Several birds sit on the same snag or treetop, each with its wings held wide open, before any of them leaves',
    check({ birds, size }) {
      const isOpen = (r: Trace['rows'][number]) => r.wings === 'open' && Math.abs(r.wingTilt) >= 1.2 && r.state !== 'air';
      // Each bird that sits (one with no seat left circles over them until they go).
      const sitters = birds.filter((b) => b.rows.some((r) => r.t > 3 && r.state === 'perch' && r.alt > 3));
      expect(sitters.length, 'several sit up').toBeGreaterThanOrEqual(3);
      for (const b of sitters) expect(b.rows.filter(isOpen).length / 30, 'each holds its wings wide open').toBeGreaterThanOrEqual(5);
      // Before any of them leaves: the first to fly off goes after the last has opened its wings; and they do leave.
      const opened = Math.max(...sitters.map((b) => b.rows.find(isOpen)!.t));
      const leaves = sitters.map((b) => b.rows.find((r) => r.t > b.rows.find(isOpen)!.t && r.state === 'air')?.t ?? Infinity);
      expect(Math.min(...leaves), 'none leaves before all have opened').toBeGreaterThan(opened);
      expect(leaves.filter((t) => t < Infinity).length, 'then they leave to soar').toBe(sitters.length);
      // Several on one perch, wings open at once.
      const k = birds[0].rows.findIndex((_, i) => sitters.every((b) => isOpen(b.rows[i])));
      expect(k, 'all open at once').toBeGreaterThan(0);
      const perched = birds.map((b) => b.rows[k]).filter((r) => r.state === 'perch' && isOpen(r));
      // (Along one branch of the snag the seats step up the branch: same perch, within a body length.)
      const together = Math.max(0, ...perched.map((r) => perched.filter((q) => Math.abs(q.x - r.x) <= size).length));
      expect(together, 'several on the same snag or treetop').toBeGreaterThanOrEqual(2);
    },
  },
  {
    species: 'Turkey Vulture', scene: 'beach', behavior: 'kettle',
    claim: 'A group circles together on rising warm air, climbing as it circles',
    check({ birds, size }) {
      // Mid-kettle, every bird aloft: their heights spread over more than a body length, not one stack (they keep to
      // the fixed flock frame, so the spread is the frame's, not a real kettle's hundreds of feet).
      const k = birds[0].rows.findIndex((_, i) => birds.every((b) => b.rows[i].state === 'air' && b.rows[i].wings === 'open' && Math.abs(b.rows[i].flap - 0.22) < 0.08));
      expect(k, 'all circling on set wings at once').toBeGreaterThan(0);
      const alts = birds.map((b) => b.rows[k + 90]?.alt ?? b.rows[k].alt).sort((a, b) => a - b);
      // Not a claim (no source gives kettle heights): spread through the frame so no bird is drawn on another.
      expect(alts.at(-1)! - alts[0], 'spread through the frame').toBeGreaterThanOrEqual(size);
      expect(alts[0], 'up in the sky, the lowest too').toBeGreaterThanOrEqual(2 * size);
      // Rising: each bird higher after circling a while than when it joined.
      const rise = birds.filter((b) => b.rows[Math.min(k + 240, b.rows.length - 1)].alt > b.rows[k].alt + 0.5);
      expect(rise.length / birds.length, 'climbing on the rising air').toBeGreaterThanOrEqual(0.8);
    },
  },
  // Black Oystercatcher (research/birds/haematopodidae.md).
  {
    species: 'Black Oystercatcher', scene: 'beach', behavior: 'forage',
    claim: 'Walks over the mussel bed looking, stabs the bill in with one sharp blow and a run of fast jabs (or hammers until the shell breaks), levers it open by twisting the head or walking round the shell, snips out the meat, and leaves the shell behind, for each of its two mussels',
    check({ rows, size }) {
      for (const part of twoMussels(rows)) checkMussel(part, size);
    },
  },
  {
    species: 'Black Oystercatcher', scene: 'beach', behavior: 'forage',
    claim: 'Every run shows each part: a stabber stabs a shell that stays shut, then levers one open by twisting its head and the other by walking round it',
    check({ rows }) {
      const [a, b] = twoMussels(rows);
      if (mussel(a).hammer) return void expect(mussel(b).hammer, 'a hammerer keeps to hammering').toBe(true);
      expect(mussel(b).hammer, 'a stabber keeps to stabbing').toBe(false);
      // A failed stab: a sharp drop of the bill before the shell it opens, away from that shell.
      const { open, sx } = mussel(a);
      const tries = a.slice(5, open).filter((r, i) => r.bill[1] < a[i].bill[1] - 1 && Math.abs(r.bill[0] - sx) > 0.8);
      expect(tries.length, 'a stab at a shell that stays shut').toBeGreaterThan(0);
      const walked = (part: Row[]) => part.slice(0, mussel(part).open).some((r) => Math.abs(r.stride) > 0.3 && r.head < -0.95);
      expect([walked(a), walked(b)], 'twists one open, walks round the other').toEqual([false, true]);
    },
  },
  {
    species: 'Black Oystercatcher', scene: 'beach', behavior: 'roostTogether',
    claim: 'The flock crowds together on a rock or point, the pairs keeping together, to sleep and preen, then spreads out',
    check({ birds, size }) {
      const world = new World(HABITATS.beach);
      const water = HABITATS.beach.water!.from;
      // Mid-roost: when every bird has settled (none moving), the latest any of them arrives.
      const settled = (b: BirdTrace, i: number) => b.rows[i].speed < 0.05 && b.rows[i].state !== 'air';
      const k = birds[0].rows.findIndex((_, i) => i > 30 && birds.every((b) => b.rows.slice(i, i + 15).every((_, j) => settled(b, i + j))));
      expect(k, 'all settle').toBeGreaterThan(0);
      const now = birds.map((b) => b.rows[k]);
      const xs = now.map((r) => r.x).sort((a, b) => a - b);
      // Crowded, but no bird on another (owner decision 6): a dozen stand within about five and a half body lengths.
      expect(xs.at(-1)! - xs[0], 'crowded: the whole flock within a few body lengths').toBeLessThanOrEqual(5.5 * size);
      expect(xs.at(-1)!, 'on the shore, short of the water').toBeLessThan(water);
      const onRock = now.filter((r) => r.state === 'perch' && world.rockTop(r.x) > 0.3 && Math.abs(r.y - world.rockTop(r.x)) < 0.1);
      // The rocks hold the middle of the row; birds that don't fit stand on the ground beside them, not heaped on one
      // another (owner decision 6, notes/anim-audit/HANDOFF.md: no added rocks).
      expect(onRock.length / birds.length, 'the rocks full, a third of the flock or more up on them').toBeGreaterThanOrEqual(1 / 3);
      // Mates side by side: neighbors alternate close (a pair) and further apart (the next pair).
      const gaps = xs.slice(1).map((x, i) => x - xs[i]);
      const within = gaps.filter((_, i) => i % 2 === 0), between = gaps.filter((_, i) => i % 2 === 1);
      const mean = (v: number[]) => v.reduce((s, g) => s + g, 0) / v.length;
      expect(mean(within), 'mates closer together than pair to pair').toBeLessThan(0.7 * mean(between));
      // Asleep (sitting down, head sunk) and preening (bill into the feathers), both, and for seconds.
      const sleepers = birds.filter((b) => b.rows.filter((r) => r.crouch >= 0.9 && r.neck < 0.5).length / 30 >= 4);
      const preeners = birds.filter((b) => peaks(b.rows, (r) => -r.head, 1.2).length >= 2);
      expect(sleepers.length, 'some sleep').toBeGreaterThanOrEqual(2);
      expect(preeners.length, 'some preen').toBeGreaterThanOrEqual(2);
      // Then they spread out over the shore, all down on the sand.
      const end = birds.map((b) => b.rows.at(-1)!);
      expect(end.every((r) => r.state === 'ground'), 'down off the rocks').toBe(true);
      const ends = end.map((r) => r.x);
      // Over the shore as wide as the roost. The roost stands loose enough that no bird is on another (owner decision 6),
      // which fills the fixed flock frame, so the spread is the step down off the rocks onto the sand across that width.
      expect(Math.max(...ends) - Math.min(...ends), 'spread out').toBeGreaterThanOrEqual(xs.at(-1)! - xs[0] - 0.3 * size);
    },
  },
  {
    species: 'Black Oystercatcher', scene: 'beach', behavior: 'piping',
    claim: 'Two or more birds walk slowly and stiffly side by side, necks stretched, shoulders hunched and bills pointed straight down, bobbing as they call: notes that come faster and faster and run into a trill that fades away',
    check({ rows, size }) {
      const show = rows.filter((r) => r.head <= -1.35 && r.neckExt >= 1.3);
      expect(show.length / 30, 'in the display, seconds').toBeGreaterThanOrEqual(4);
      // Two or more, beside each other the whole time, walking the same way at the same pace.
      expect(show.every((r) => r.others.length >= 1), 'two or more').toBe(true);
      expect(show.every((r) => r.others.every(([x]) => Math.abs(x - r.x) <= 1.6 * size)), 'side by side').toBe(true);
      const [a, b] = [show[0], show.at(-1)!];
      const moved = b.x - a.x;
      expect(Math.abs(moved), 'walks').toBeGreaterThan(0.5 * size);
      a.others.forEach(([x], i) => expect(Math.abs(b.others[i][0] - x - moved), 'together').toBeLessThan(0.05));
      // Slowly and stiffly: under half a body length a second, with short strides.
      expect(Math.abs(moved) / (b.t - a.t) / size, 'slowly').toBeLessThan(0.5);
      expect(Math.max(...show.map((r) => Math.abs(r.stride))), 'stiff, short strides').toBeLessThanOrEqual(0.5);
      // Bills straight down (the bill's angle is the head's), shoulders hunched forward of the standing bird.
      expect(show.every((r) => r.pitch < rows[0].pitch - 0.1 || r.pitch < 0.2), 'shoulders hunched').toBe(true);
      // Bobbing: the whole body down and up, again and again.
      expect(peaks(show, (r) => -r.crouch, 0.2).length, 'bobs').toBeGreaterThanOrEqual(5);
      // The call: notes with shrinking gaps, then a trill (fast flutter) that fades.
      const notes = peaks(show, (r) => (r.beakOpen >= 0.45 ? 1 : 0), 0.5).map((i) => show[i].t);
      const gaps = notes.slice(1).map((t, i) => t - notes[i]);
      const run = gaps.findIndex((g, i) => i > 0 && g > gaps[i - 1] + 0.05);
      const first = gaps.slice(0, run < 0 ? undefined : run);
      expect(first.length, 'a run of notes').toBeGreaterThanOrEqual(4);
      expect(first.at(-1)!, 'faster and faster').toBeLessThan(first[0] - 0.1);
      const after = show.filter((r) => r.t > notes[first.length] + 0.1 && r.t < notes[first.length] + 1.1);
      const half = after.length >> 1;
      const flutter = (v: Row[]) => peaks(v, (r) => r.beakOpen, 0.05).length;
      expect(flutter(after), 'a trill').toBeGreaterThanOrEqual(5);
      const amp = (v: Row[]) => Math.max(...v.map((r) => r.beakOpen)) - Math.min(...v.map((r) => r.beakOpen));
      expect(amp(after.slice(half)), 'fading').toBeLessThan(amp(after.slice(0, half)));
    },
  },
  // Band-tailed Pigeon (research/birds/columbidae.md: Peeters 1962, Grinnell & Storer 1924, BirdWeb, Audubon, All About Birds).
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'displayFlight',
    claim: 'A male glides out from a high perch on fully spread wings and tail, head stretched forward',
    check({ rows }) {
      // The last perched row high in a tree before it takes off for the display, and the first second after it.
      const start = rows.findIndex((r, i) => r.state === 'perch' && r.alt >= 30 && rows[i + 1]?.state === 'air');
      expect(start, 'leaves from a treetop').toBeGreaterThanOrEqual(0);
      const glide = rows.slice(start + 4, start + 30).filter((r) => r.state === 'air');
      expect(glide.length).toBeGreaterThan(20);
      expect(Math.max(...glide.map((r) => r.alt)) - rows[start].alt, 'out level, not climbing').toBeLessThan(1.5);
      for (const r of glide) {
        expect(r.wings, `${r.t}: wings spread`).toBe('open');
        expect(Math.abs(r.flap - 0.12), `${r.t}: set, not flapping`).toBeLessThan(0.05);
        expect(r.tailFan, `${r.t}: tail fully spread`).toBeGreaterThan(0.95);
        expect(r.neckExt, `${r.t}: head stretched forward`).toBeGreaterThan(1.3);
      }
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'displayFlight',
    claim: 'and sails a wide circle',
    check({ rows, size }) {
      // Seen from the side: out one way and back, then out the other way and back, at one height, turning edge-on.
      // The display itself: in the air with the head stretched forward (a plain flight carries it in).
      const air = rows.filter((r) => r.state === 'air' && r.neckExt > 1.3);
      const flips = air.filter((r, i) => i > 0 && r.facing !== air[i - 1].facing).length;
      expect(flips, 'turns round twice').toBeGreaterThanOrEqual(2);
      expect(Math.max(...air.map((r) => r.roll)), 'banks edge-on through the turns').toBeGreaterThan(1);
      const xs = air.map((r) => r.x);
      expect(Math.max(...xs) - Math.min(...xs), 'wide: several body lengths across').toBeGreaterThan(3 * size);
      // From the glide out to the last turn: after it, it comes in to land.
      const last = Math.max(...air.map((r, i) => (i > 0 && r.facing !== air[i - 1].facing ? i : 0)));
      const alts = air.slice(15, last).map((r) => r.alt);
      expect(Math.max(...alts) - Math.min(...alts), 'level, not climbing or diving').toBeLessThan(4);
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'displayFlight',
    claim: 'Near the end the wingtips quiver in fast, shallow beats and he slows as he finishes the circle',
    check({ rows }) {
      const air = rows.filter((r) => r.state === 'air' && r.neckExt > 1.3);
      // The quivering stretch: wings beating off their set height, but within a fifth of it either way.
      const quiver = air.filter((r) => r.t > air[0].t + 0.1 && Math.abs(r.flap - 0.12) > 0.01); // past the takeoff frame
      for (const r of quiver) expect(Math.abs(r.flap - 0.12), `${r.t}: shallow`).toBeLessThanOrEqual(0.21);
      expect(quiver.length, 'a second or more of quivering').toBeGreaterThan(30);
      const from = quiver[0].t;
      const to = quiver[quiver.length - 1].t;
      // Not before the first half of the circle is flown: past its first turn (Peeters: after half or three-quarters of it).
      const turned = air.find((r, i) => i > 0 && r.facing !== air[i - 1].facing)!;
      expect(from, 'near the end, not at the start').toBeGreaterThan(turned.t);
      expect(to, 'on until it lands').toBeGreaterThan(air[air.length - 1].t - 0.3);
      const run = air.filter((r) => r.t >= from && r.t <= to);
      const crossings = run.filter((r, i) => i > 0 && Math.sign(r.flap - 0.12) !== Math.sign(run[i - 1].flap - 0.12)).length;
      expect(crossings / (to - from), 'fast beats').toBeGreaterThan(6);
      const median = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
      const before = median(air.filter((r) => r.t < from - 0.3 && r.t > air[0].t + 0.5).map((r) => r.speed));
      expect(median(run.map((r) => r.speed)), 'slows').toBeLessThan(before * 0.75);
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'feedTogether',
    claim: 'The flock settles into fruiting trees and shrubs and spreads through them, climbing out along thin branches',
    check({ birds }) {
      const n = birds.length;
      const rows = birds[0].rows.length;
      // At some moment most of the flock is up in the oak's crown or the shrub, not flying or on the ground.
      const up = (i: number) => birds.filter((b) => b.rows[i].state !== 'air' && b.rows[i].alt > 1.5).length;
      expect(Math.max(...Array.from({ length: rows }, (_, i) => up(i))), 'most of the flock up in the plants at once').toBeGreaterThanOrEqual(Math.ceil(n * 0.75));
      for (const b of birds) for (const r of b.rows) if (r.carry) expect(r.alt, `${r.t}: feeds up in the plants, not on the ground`).toBeGreaterThan(0.5);
      // Both: some feed up in the oak's crown, some in the shrub (owner, 2026-12-18).
      const fed = (lo: number, hi: number) => birds.filter((b) => b.rows.some((r) => r.carry && r.alt > lo && r.alt < hi)).length;
      expect(fed(14, 40), 'some feed in the oak').toBeGreaterThanOrEqual(2);
      expect(fed(0.5, 11), 'some feed in the shrub').toBeGreaterThanOrEqual(2);
      // Moves from twig to twig on its feet, without flying.
      const climbers = birds.filter((b) => b.rows.some((r, i) => i > 0 && r.state === 'perch' && b.rows[i - 1].state === 'perch' && r.alt > 0.5 && Math.hypot(r.x - b.rows[i - 1].x, r.y - b.rows[i - 1].y) > 0.15));
      expect(climbers.length, 'climbing about').toBeGreaterThanOrEqual(Math.ceil(n / 3));
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'feedTogether',
    claim: 'Some tip forward and hang upside down by their feet, wings and tail half open, then drop to a lower branch',
    check({ birds }) {
      const hanging = (r: Row) => Math.abs(Math.abs(r.rotation) - Math.PI) < 0.1;
      const hangers = birds.filter((b) => b.rows.some(hanging));
      expect(hangers.length, 'some, not all').toBeGreaterThanOrEqual(2);
      expect(hangers.length).toBeLessThan(birds.length);
      for (const b of hangers)
        for (const r of b.rows.filter(hanging)) {
          expect(r.wings, `${r.t}: wings open`).toBe('open');
          expect(r.tailFan, `${r.t}: tail half open`).toBeGreaterThan(0.4);
        }
    },
  },
  // American Crow (research/birds/corvidae.md: Audubon, BirdWeb, All About Birds, Zach 1978, Knopf & Knopf 1983, Langley 2014).
  {
    species: 'American Crow', scene: 'beach', behavior: 'dropShellfish',
    claim: 'flies almost straight up over rock, dips a little and lets go, then dives after it; drops the same shell again and again, a little higher each time',
    check({ rows }) {
      const rock = HABITATS.beach.perches.find((q) => q.kind === 'rock')!;
      const drops = rows.map((r, i) => (i > 0 && rows[i - 1].carry && !r.carry && r.state === 'air' ? i : -1)).filter((i) => i > 0);
      expect(drops.length, 'drops the same shell again and again').toBeGreaterThanOrEqual(3);
      const heights = drops.map((i) => rows[i].alt);
      for (let k = 1; k < heights.length; k++) expect(heights[k], `drop ${k + 1} higher`).toBeGreaterThan(heights[k - 1] + 2);
      for (const i of drops) {
        const r = rows[i];
        expect(Math.abs(r.x - rock.x), `${r.t}: over the rock`).toBeLessThan(3);
        // Almost straight up: from where it last stood to the top, far more up than across.
        const from = rows.slice(0, i).map((q) => q.state).lastIndexOf('perch');
        const start = rows[Math.max(from, rows.slice(0, i).map((q) => q.state).lastIndexOf('ground'))];
        const top = rows.slice(rows.indexOf(start), i).reduce((a, q) => (q.alt > a.alt ? q : a));
        expect(Math.abs(top.x - start.x), `${r.t}: almost straight up`).toBeLessThan(0.25 * (top.alt - start.alt));
        expect(top.alt - r.alt, `${r.t}: dips a little before it lets go`).toBeGreaterThan(0.8);
        expect(top.alt - r.alt).toBeLessThan(3);
        // Dives after it: within a second it is well below where it let go, nose down.
        const after = rows.slice(i, i + 30);
        expect(Math.min(...after.map((q) => q.alt)), `${r.t}: dives after it`).toBeLessThan(r.alt - 8);
        expect(Math.min(...after.map((q) => q.pitch)), `${r.t}: nose down`).toBeLessThan(-0.5);
      }
    },
  },
  ...(['yard', 'beach'] as const).map((scene): Claim => ({
    species: 'American Crow', scene, behavior: 'feedTogether',
    claim: `A group feeds on the ground, ${scene === 'yard' ? 'picking up earthworms and insects' : 'poking under seaweed for sand hoppers'}; one or two birds keep watch as lookouts while the rest feed`,
    check({ birds }) {
      const sites = FOOD_SITES[scene];
      const lookouts = birds.filter((b) => b.pecks.length === 0);
      expect(lookouts.length, 'one or two lookouts').toBeGreaterThanOrEqual(1);
      expect(lookouts.length).toBeLessThanOrEqual(2);
      for (const b of lookouts) {
        const calls = b.rows.filter((r, i) => i > 0 && r.beakOpen > 0.5 && b.rows[i - 1].beakOpen <= 0.5).length;
        expect(calls, 'a lookout calls now and then').toBeGreaterThanOrEqual(2);
        const watch = b.rows.filter((r) => r.state !== 'air' && r.neck > 1.05);
        expect(watch.length / 30, 'a lookout stands heads up, watching').toBeGreaterThan(4);
      }
      const feeders = birds.filter((b) => b.pecks.length > 0);
      expect(feeders.length, 'the rest feed').toBe(birds.length - lookouts.length);
      const on = (x: number, k: 'grassBugs' | 'worms' | 'wrack') => !!sites[k] && x > sites[k]!.x[0] - 3 && x < sites[k]!.x[1] + 3;
      const kinds = scene === 'yard' ? (['grassBugs', 'worms'] as const) : (['wrack', 'grassBugs'] as const);
      // Where the bill is as it pecks (a peck is traced where the bird stands).
      const bill = (b: Trace['birds'][number], t: number) => b.rows.reduce((a, r) => (Math.abs(r.t - t - 0.2) < Math.abs(a.t - t - 0.2) ? r : a)).bill[0];
      for (const b of feeders) for (const p of b.pecks) expect(kinds.some((k) => on(bill(b, p.t), k)), `${p.t} bill x ${bill(b, p.t).toFixed(1)}: pecks at the food`).toBe(true);
      if (scene === 'beach') expect(feeders.filter((b) => b.pecks.some((p) => on(bill(b, p.t), 'wrack'))).length, 'pokes under the seaweed').toBeGreaterThanOrEqual(1);
      expect(feeders.every((b) => b.rows.slice(-30).every((r) => r.state === 'ground')), 'on the ground').toBe(true);
    },
  })),
  ...(['yard', 'beach'] as const).map((scene): Claim => ({
    species: 'American Crow', scene, behavior: 'flyTogether',
    claim: 'fly in in loose, uneven streams, small groups joining from every direction until the trees fill',
    check({ birds }) {
      // Each bird's way back in: the first frame back on stage after it was out of sight.
      const back = birds.map((b) => {
        const i = b.rows.findIndex((r, k) => k > 0 && r.x >= 0 && r.x <= 100 && b.rows.slice(0, k).some((q) => q.x < -10 || q.x > 110));
        return i > 0 ? b.rows[i] : null;
      });
      expect(back.every(Boolean), 'everyone flies in from out of sight').toBe(true);
      expect(back.filter((r) => r!.x < 50).length, 'groups from one side').toBeGreaterThanOrEqual(2);
      expect(back.filter((r) => r!.x > 50).length, 'and from the other').toBeGreaterThanOrEqual(2);
      const ts = back.map((r) => r!.t).sort((a, b) => a - b);
      expect(ts[ts.length - 1] - ts[0], 'uneven: groups come in seconds apart').toBeGreaterThan(4);
      // Until the trees fill: most end up perched off the ground.
      const up = birds.filter((b) => b.rows[b.rows.length - 1].state === 'perch' && b.rows[b.rows.length - 1].alt > 8);
      expect(up.length, 'the trees fill').toBeGreaterThanOrEqual(Math.ceil(birds.length * 0.75));
    },
  })),
  // Landfowl bathe in dry, bare soil, never on the lawn.
  ...['California Quail', 'Chicken', 'Ruffed Grouse', 'Sooty Grouse', 'Ring-necked Pheasant'].map((species): Claim => ({
    species, scene: 'yard', behavior: 'dustBathe',
    claim: 'Settles into a scrape on its belly and shuffles its wings to throw dust through the feathers, then stands and shakes',
    check({ rows }) {
      const [soil] = HABITATS.yard.soil!;
      const down = rows.filter((r) => r.crouch > 0.95);
      expect(down.length / 30, 'on its belly').toBeGreaterThan(2);
      for (const r of down) expect(r.x > soil.from && r.x < soil.to, `on bare soil, x ${r.x}`).toBe(true);
      expect(down[0].scrapes.some(([x, , deep]) => deep === 1 && Math.abs(x - down[0].x) < 1), 'into a scrape it has dug').toBe(true);
      expect(Math.max(...down.map((r) => r.dust[0])), 'the dust flies').toBeGreaterThan(10);
      const after = rows.filter((r) => r.t > down[down.length - 1].t && r.crouch < 0.05);
      expect(after.filter((r, i) => i && r.shake > 0.15 && after[i - 1].shake <= 0.15).length, 'shakes').toBeGreaterThanOrEqual(4);
    },
  })),
  // California Quail (research/birds/odontophoridae.md: Williams 1903, Grinnell & Storer 1924, Audubon, All About Birds).
  {
    species: 'California Quail', scene: 'yard', behavior: 'flush',
    claim: 'An explosive takeoff on rapidly whirring wings, a fast, low flight, and it drops down by the brush and runs in under it',
    check({ rows }) {
      const brush = HABITATS.yard.brush!;
      const air = rows.filter((r) => r.state === 'air');
      // Up at once (no freeze first), and the wings beat all the way: no glide, no stretch of half a second without a beat.
      expect(air[0].t, 'bursts up at once').toBeLessThan(0.4);
      for (let i = 0; i + 15 < air.length; i += 5) {
        const f = air.slice(i, i + 15).map((r) => r.flap);
        expect(Math.max(...f) - Math.min(...f), `${air[i].t}: wings whirring`).toBeGreaterThan(0.8);
      }
      expect(Math.max(...air.map((r) => r.alt)), 'low').toBeLessThan(8);
      const down = rows.findIndex((r, i) => i > 0 && r.state === 'ground' && rows[i - 1].state === 'air');
      const land = rows[down];
      expect(land.x < brush.x[0] || land.x > brush.x[1], 'drops down by the brush, outside it').toBe(true);
      const end = rows[rows.length - 1];
      expect(end.x, 'runs on in under it').toBeGreaterThan(brush.x[0]);
      expect(end.x).toBeLessThan(brush.x[1]);
      expect(rows.slice(down).every((r) => r.state === 'ground'), 'runs, not flies, in under it').toBe(true);
    },
  },
  {
    species: 'California Quail', scene: 'yard', behavior: 'sentinel',
    claim: 'runs to the foot of a fence post and gets to the top in one short flight, then keeps watch almost motionless, head turning, now and then giving a call',
    check({ rows }) {
      const posts = HABITATS.yard.perches.filter((q) => q.kind === 'post');
      const up = rows.findIndex((r) => r.state === 'perch' && posts.some((q) => Math.abs(q.x - r.x) < 0.6 && Math.abs(q.y - r.y) < 0.6));
      expect(up, 'on top of a fence post').toBeGreaterThan(0);
      const flight = rows.slice(0, up).filter((r) => r.state === 'air');
      expect(flight.length / 30, 'one short flight up').toBeLessThan(1);
      expect(rows.slice(0, up).filter((r, i) => r.state === 'air' && rows[i - 1]?.state !== 'air').length, 'one flight').toBe(1);
      const watch = rows.slice(up);
      expect(Math.max(...watch.map((r) => r.x)) - Math.min(...watch.map((r) => r.x)), 'stays put on the post').toBeLessThan(0.1);
      expect(Math.max(...watch.map((r) => r.pitch)) - Math.min(...watch.map((r) => r.pitch)), 'body almost motionless').toBeLessThan(0.25);
      const turns = watch.filter((r, i) => i > 0 && r.facing !== watch[i - 1].facing).length + watch.filter((r, i) => i > 0 && Math.abs(r.head - watch[i - 1].head) > 0.01).length;
      expect(turns, 'head turning').toBeGreaterThan(3);
      expect(watch.filter((r, i) => r.beakOpen > 0.5 && watch[i - 1].beakOpen <= 0.5).length, 'calls now and then').toBeGreaterThanOrEqual(2);
    },
  },
  {
    species: 'California Quail', scene: 'yard', behavior: 'coveyFeed',
    claim: 'The covey spreads over open ground near cover, scratching and pecking for seeds, while one male keeps watch from a fence post above',
    check({ birds }) {
      const posts = HABITATS.yard.perches.filter((q) => q.kind === 'post');
      const onPost = (b: Trace['birds'][number]) => b.rows.some((r) => r.state === 'perch' && posts.some((q) => Math.abs(q.x - r.x) < 0.6 && Math.abs(q.y - r.y) < 0.6));
      expect(birds.filter(onPost).length, 'one male keeps watch from a fence post').toBe(1);
      const rest = birds.filter((b) => !onPost(b));
      expect(rest.every((b) => b.rows.slice(60).every((r) => r.state === 'ground' || r.state === 'air')), 'the rest on the ground').toBe(true);
      expect(rest.filter((b) => b.pecks.length > 0).length, 'most peck for seeds').toBeGreaterThanOrEqual(Math.ceil(rest.length * 0.6));
      const brush = HABITATS.yard.brush!;
      expect(rest.filter((b) => b.pecks.some((p) => p.x > brush.x[0] - 15 && p.x < brush.x[1])).length, 'near cover').toBeGreaterThanOrEqual(Math.ceil(rest.length * 0.6));
    },
  },
  // Galliformes.scratch: it steps back onto a seed, and that seed is the one that goes (World.eat takes the nearest within 4 units).
  ...(['yard', 'beach'] as const).flatMap((scene) => ['Chicken', 'California Quail'].map((species): Claim => ({
    species, scene, behavior: 'forage',
    claim: 'Steps back and picks at what it uncovered: every peck that takes a seed has the bill on that seed',
    check({ takes, rows }) {
      expect(takes.length, 'takes').toBe(3);
      for (const k of takes) {
        const i = rows.findIndex((r) => r.t >= k.t);
        const kick = rows.slice(0, i).reverse().find((r) => Math.abs(r.kick) > 0.5)!;
        expect(rows[i].facing, `at ${k.t} s it pecks the way it faced to scratch`).toBe(kick.facing);
      }
      const left = FOOD_SITES[scene].fallenSeed!.units!.map((u) => u.x);
      for (const k of takes) {
        const seed = left.reduce((p, q) => (Math.abs(q - k.x) < Math.abs(p - k.x) ? q : p));
        expect(Math.abs(seed - k.x), `bill at ${k.x}, nearest seed left`).toBeLessThan(0.5);
        left.splice(left.indexOf(seed), 1);
      }
    },
  }))),
  // A flock on fallen seed uses the whole patch (Bird.spreadOver).
  ...([['California Quail', 'yard', 'coveyFeed'], ['Golden-crowned Sparrow', 'yard', 'feedTogether'], ['White-crowned Sparrow', 'beach', 'feedTogether']] as const).map(([species, scene, behavior]): Claim => ({
    species, scene, behavior,
    claim: 'The flock spreads over the whole patch of seed, in all three rows, and pecks nowhere else',
    check({ birds, size }) {
      const [a, b] = FOOD_SITES[scene].fallenSeed!.x;
      const pecks = birds.flatMap((o) => o.pecks.map((p) => o.rows.find((r) => r.t >= p.t) ?? o.rows[o.rows.length - 1])).filter((r) => r.state === 'ground');
      const on = pecks.filter((r) => r.bill[0] > a - 1 && r.bill[0] < b + 1);
      expect(on.length / pecks.length, 'pecks on the patch').toBeGreaterThan(0.9);
      for (const row of [0, 0.3, 0.6]) expect(pecks.filter((r) => Math.abs(r.depth / size - row) < 0.1).length / pecks.length, `pecks in the row ${row} deep`).toBeGreaterThan(0.2);
      for (const third of [0, 1, 2]) expect(on.filter((r) => Math.min(2, Math.max(0, Math.floor((3 * (r.bill[0] - a)) / (b - a)))) === third).length / on.length, `pecks in third ${third}`).toBeGreaterThan(0.15);
    },
  })),
  // Rolling over the lawn, the flock is on a part of the patch at a time, but still in all three rows (Bird.rollInRows).
  ...['Red-winged Blackbird', 'Brewer’s Blackbird'].map((species): Claim => ({
    species, scene: 'yard', behavior: 'rollFeed',
    claim: 'The flock pecks in all three rows of the seed on the lawn, and rolls on to the end without a halt',
    check({ birds, size }) {
      // About 15 s; one bird stopping early used to hold the rest up for over 40.
      expect(Math.max(...birds.map((o) => o.rows[o.rows.length - 1].t)), 'seconds it takes').toBeLessThan(25);
      const pecks = birds.flatMap((o) => o.pecks.map((p) => o.rows.find((r) => r.t >= p.t) ?? o.rows[o.rows.length - 1])).filter((r) => r.state === 'ground');
      for (const row of [0, 0.3, 0.6]) expect(pecks.filter((r) => Math.abs(r.depth / size - row) < 0.1).length / pecks.length, `pecks in the row ${row} deep`).toBeGreaterThan(0.15);
    },
  })),
  {
    species: 'California Quail', scene: 'yard', behavior: 'coveyFlush',
    claim: 'The whole covey bursts up at once on whirring wings and scatters to cover',
    check({ birds }) {
      const brush = HABITATS.yard.brush!;
      const off = birds.map((b) => b.rows.findIndex((r) => r.state === 'air'));
      expect(off.every((i) => i >= 0), 'everyone flies').toBe(true);
      expect((Math.max(...off) - Math.min(...off)) / 30, 'all up within a second').toBeLessThan(1);
      // Scatters: in the first half second up, some head left and some right.
      const way = birds.map((b, k) => Math.sign(b.rows[off[k] + 15].x - b.rows[off[k]].x));
      expect(way.filter((w) => w < 0).length, 'some scatter left').toBeGreaterThanOrEqual(2);
      expect(way.filter((w) => w > 0).length, 'some scatter right').toBeGreaterThanOrEqual(2);
      // To cover: each comes down and sits under the brush before the covey gathers again, most of them well in.
      const under = birds.filter((b) => b.rows.some((r) => r.state === 'ground' && r.crouch > 0.6 && r.x > brush.x[0] && r.x < brush.x[1]));
      expect(under.length, 'most under the brush').toBeGreaterThanOrEqual(Math.ceil(birds.length / 2));
      for (const b of birds) {
        // Crouched and still on the ground for a second or more: sitting tight, not the crouch of a landing.
        const k = b.rows.findIndex((r, i) => i > off[birds.indexOf(b)] && b.rows.slice(i, i + 30).every((q) => q.state === 'ground' && q.crouch > 0.6 && q.x === r.x));
        expect(k, 'sits tight').toBeGreaterThan(0);
        // Under it, or for the last few of a big covey, tight against its edge.
        expect(b.rows[k].x, `${b.rows[k].t}: sits under the brush`).toBeGreaterThan(brush.x[0] - 8);
        expect(b.rows[k].x).toBeLessThan(brush.x[1] + 8);
      }
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'canopyFeed',
    claim: 'leans far out along a thin twig for one berry after another, wings and tail half open for balance, and for one of them tips right over and hangs upside down',
    check({ birds }) {
      const rows = birds[0].rows;
      const hanging = (r: Row) => Math.abs(Math.abs(r.rotation) - Math.PI) < 0.1;
      const yard = new World(HABITATS.yard);
      // Every berry it holds, it took leaning out or hanging, wings and tail held half open, perched, not flying.
      const takes = rows.filter((r, i) => r.carry && !rows[i - 1]?.carry);
      expect(takes.length, 'one berry after another').toBeGreaterThanOrEqual(2);
      for (const r of takes) {
        expect(r.state, `${r.t}: on a twig`).toBe('perch');
        expect(r.wings, `${r.t}: wings open`).toBe('open');
        expect(r.tailFan, `${r.t}: tail half open`).toBeGreaterThan(0.4);
        expect(r.neck, `${r.t}: leaning far out`).toBeGreaterThan(1.3);
        expect(yard.leafy(r.x, r.y), `${r.t}: its feet among the leaves, not on the air`).toBe(true);
      }
      expect(takes.filter(hanging).length, 'hangs for one').toBeGreaterThanOrEqual(1);
      expect(takes.filter((r) => !hanging(r)).length, 'leans for the others').toBeGreaterThanOrEqual(1);
      // Held, not flapped: half open, still, through each reach.
      for (const r of takes) {
        const i = rows.indexOf(r);
        for (const q of rows.slice(i - 2, i + 1)) expect(q.flap, `${q.t}: wings held half open, not flapping`).toBeLessThan(-0.1);
      }
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'wheelTogether',
    claim: 'The flock bursts up together, spread tails showing',
    check({ birds }) {
      const off = birds.map((b) => b.rows.find((r) => r.state === 'air')!.t);
      expect(Math.max(...off) - Math.min(...off), 'all up within half a second').toBeLessThan(0.5);
      for (const b of birds) {
        const air = b.rows.filter((r) => r.state === 'air');
        expect(air.filter((r) => r.tailFan > 0.95).length / air.length, 'tail spread in the air').toBeGreaterThan(0.9);
      }
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'wheelTogether',
    claim: 'and circles wide over the trees several times',
    check({ birds }) {
      for (const b of birds) {
        const high = b.rows.filter((r) => r.state === 'air' && r.alt > 22);
        const flips = high.filter((r, i) => i > 0 && r.facing !== high[i - 1].facing).length;
        expect(flips, 'three circles: five turns or more').toBeGreaterThanOrEqual(5);
        const xs = high.map((r) => r.x);
        expect(Math.max(...xs) - Math.min(...xs), 'wide').toBeGreaterThan(20);
        expect(high.filter((r) => r.roll > 1).length, 'turns banked edge-on').toBeGreaterThan(0);
      }
    },
  },
  {
    species: 'Band-tailed Pigeon', scene: 'yard', behavior: 'wheelTogether',
    claim: 'Then a few birds settle back, and the rest follow',
    check({ birds }) {
      const down = birds.map((b) => {
        const last = b.rows.map((r) => r.state).lastIndexOf('air');
        return b.rows[last + 1]?.t ?? Infinity;
      }).sort((a, b) => a - b);
      expect(down[down.length - 1], 'all land').toBeLessThan(Infinity);
      // The biggest gap between landings comes after the first few.
      const gaps = down.slice(1).map((t, i) => t - down[i]);
      const k = gaps.indexOf(Math.max(...gaps)) + 1;
      expect(k, 'a few first').toBeGreaterThanOrEqual(2);
      expect(k).toBeLessThanOrEqual(4);
      expect(gaps[k - 1], 'then the rest a while after').toBeGreaterThan(0.8);
    },
  },
  // Mourning Dove (research/birds/columbidae.md: Audubon, Mass Audubon, National Park Service, Coleman 2008, BirdNote).
  {
    species: 'Mourning Dove', scene: 'yard', behavior: 'forage',
    claim: 'Walks along the ground with its head bobbing, picking up seeds in quick bouts of pecking and never scratching for them. Once its crop is full it flies up to a perch to rest',
    check({ rows, pecks, takes }) {
      const walking = rows.filter((r) => r.state === 'ground' && Math.abs(r.stride) > 0.1);
      expect(walking.length / 30, 'walks, seconds').toBeGreaterThan(1.5);
      expect(Math.max(...walking.map((r) => r.headThrust)) - Math.min(...walking.map((r) => r.headThrust)), 'head bobs').toBeGreaterThan(0.8);
      expect(takes.length, 'seeds').toBeGreaterThanOrEqual(4);
      const gaps = pecks.slice(1).map((q, i) => q.t - pecks[i].t).sort((a, b) => a - b);
      expect(gaps[gaps.length >> 1], 'quick pecks').toBeLessThan(0.6);
      expect(Math.max(...rows.map((r) => Math.abs(r.kick))), 'no scratching').toBe(0);
      const last = rows[rows.length - 1];
      expect(last.state).toBe('perch');
      const up = rows.filter((r) => r.state === 'perch' && r.t > pecks[pecks.length - 1].t);
      expect(up.length / 30, 'rests on the perch').toBeGreaterThan(2);
    },
  },
  {
    species: 'Mourning Dove', scene: 'yard', behavior: 'clapOff',
    claim: 'it springs off the ground with a sharp whistle from its wings and flies off fast and straight',
    check({ rows, size }) {
      whistles(rows);
      // Down from its perch first, on a slant and level, not nose-down.
      const landed = rows.findIndex((r) => r.state === 'ground');
      for (const r of rows.slice(0, landed)) expect(r.pitch, `${r.t}: level on the way down`).toBeGreaterThan(-0.3);
      const off = rows.map((r, i) => (i > 0 && r.state === 'air' && rows[i - 1].state === 'ground' ? i : 0)).filter(Boolean).pop()!;
      expect(off, 'leaves the ground').toBeGreaterThan(0);
      const air = rows.slice(off).filter((r) => r.state === 'air');
      expect(Math.max(...air.map((r) => r.speed)), 'fast').toBeGreaterThan(size * 5);
      const path = air.slice(1).reduce((sum, r, i) => sum + Math.hypot(r.x - air[i].x, r.y - air[i].y), 0);
      const end = air[air.length - 1];
      expect(Math.hypot(end.x - air[0].x, end.y - air[0].y) / path, 'straight').toBeGreaterThan(0.85);
    },
  },
  {
    species: 'Mourning Dove', scene: 'yard', behavior: 'displayFlight',
    claim: 'flies up from his perch, then sails down in long, wide circles over his mate on stiff, fully spread wings, bowed a little below the body',
    check({ rows, size }) {
      whistles(rows);
      const sail = rows.filter((r) => r.state === 'air' && r.wings === 'open' && Math.abs(r.flap + 0.2) < 0.01 && r.sweep < -0.3);
      const from = rows.indexOf(sail[0]);
      const perched = rows.slice(0, from).filter((r) => r.state === 'perch').pop()!;
      expect(perched, 'from a perch').toBeDefined();
      const climb = rows.slice(rows.indexOf(perched) + 1, from);
      expect(sail[0].alt - perched.alt, 'up').toBeGreaterThan(8);
      expect(Math.max(...climb.map((r) => r.flap)) - Math.min(...climb.map((r) => r.flap)), 'on beating wings').toBeGreaterThan(1);
      expect(sail.length / 30, 'long, seconds').toBeGreaterThan(4);
      const flapped = rows.filter((r) => r.t >= sail[0].t && r.t <= sail[sail.length - 1].t && Math.abs(r.flap + 0.2) > 0.02);
      expect(flapped.length, 'no wingbeat on the way round').toBeLessThanOrEqual(8);
      // The near wing drawn long, well below the body; the middle of the two below level.
      for (const r of sail) expect(r.flap - r.wingTilt, `${r.t}: near wing bowed down`).toBeLessThan(-0.5);
      expect(sail[sail.length - 1].alt, 'down').toBeLessThan(sail[0].alt - 8);
      const turns = sail.filter((r, i) => i > 0 && r.facing !== sail[i - 1].facing).length;
      expect(turns, 'round twice').toBeGreaterThanOrEqual(3);
      const xs = sail.map((r) => r.x);
      expect(Math.max(...xs) - Math.min(...xs), 'wide').toBeGreaterThan(3 * size);
      const mate = sail[0].others[0];
      expect(mate[1], 'the mate is on the ground').toBeLessThan(0.1);
      expect(mate[0], 'under the circle').toBeGreaterThan(Math.min(...xs));
      expect(mate[0]).toBeLessThan(Math.max(...xs));
    },
  },
  {
    species: 'Mourning Dove', scene: 'yard', behavior: 'sunLean',
    claim: 'Lies belly down on open ground, fluffs its feathers and lets both wings droop outward to bare its back, eyes nearly closed',
    check({ rows }) {
      const lying = rows.filter((r) => r.state === 'ground' && r.crouch === 1 && r.puff === 1 && r.eyeShut >= 0.8);
      expect(lying.length / 30, 'lies there, seconds').toBeGreaterThan(5);
      for (const r of lying) {
        expect(r.drape, 'both wings down on the ground').toBeGreaterThan(0.95);
        expect(r.bank, 'back toward us').toBeLessThan(-0.95);
      }
    },
  },
  {
    species: 'Mourning Dove', scene: 'yard', behavior: 'feedTogether',
    claim: 'The flock walks and pecks together for fallen seed, heads bobbing. Startled, the birds go up in a rush of whistling wings and fly off fast',
    check({ birds, size }) {
      expect(birds.filter((b) => b.takes.length > 0).length, 'birds that get seed').toBeGreaterThanOrEqual(birds.length * 0.6);
      for (const b of birds) expect(b.rows.filter((r) => r.state === 'ground' && Math.abs(r.headThrust) > 0.2).length / 30, 'each walks, head bobbing').toBeGreaterThan(1);
      const out = birds.map((b) => b.rows.findIndex((r) => r.x < 0 || r.x > 100));
      expect(Math.min(...out), 'every bird leaves the scene').toBeGreaterThan(0);
      const up = birds.map((b, i) => { let k = out[i]; while (b.rows[k - 1].state === 'air') k--; return k; });
      expect((Math.max(...up) - Math.min(...up)) / 30, 'all up within a second').toBeLessThan(1);
      birds.forEach((b, i) => {
        const away = b.rows.slice(up[i], out[i]);
        expect(Math.max(...away.map((r) => r.speed)), 'fast').toBeGreaterThan(size * 7);
        expect(new Set(away.slice(10).map((r) => r.facing)).size, 'straight off, no turning back').toBe(1);
      });
      whistles(birds[0].rows);
      // From when they are all down until the first goes up, no two birds read as one; nor once they are back.
      const apart = (from: number, to: number) => {
        for (let k = from; k < to; k++)
          birds.forEach((a, i) => birds.slice(i + 1).forEach((b) => {
            const [p, q] = [a.rows[k], b.rows[k]];
            if (p?.state === 'ground' && q?.state === 'ground') expect(Math.hypot(p.x - q.x, p.depth - q.depth), `${p.t}: apart`).toBeGreaterThanOrEqual(MIN_GAP * size * 0.99);
          }));
      };
      const down = Math.max(...birds.map((b, i) => { let k = up[i] - 1; while (k > 0 && b.rows[k - 1].state === 'ground') k--; return k; }));
      apart(down + 60, Math.min(...up));
      apart(Math.max(...out), Math.max(...birds.map((b) => b.rows.length)));
    },
  },
  // Rock Pigeon (research/birds/columbidae.md: Audubon, ADW, oiseaux-birds, Riddle 1971 and Davis 1975 in Wikipedia, Birds of the World in Birds Outside My Window).
  {
    species: 'Rock Pigeon', scene: 'yard', behavior: 'forage',
    claim: 'Walks over open ground pecking up seeds, its head jerking back and forth with every step',
    check({ rows, takes }) {
      const walking = rows.filter((r) => r.state === 'ground' && Math.abs(r.stride) > 0.1);
      expect(walking.length / 30, 'walks, seconds').toBeGreaterThan(1.5);
      expect(Math.max(...walking.map((r) => r.headThrust)) - Math.min(...walking.map((r) => r.headThrust)), 'head bobs, far enough to see').toBeGreaterThan(1.1);
      // Each thrust forward ends a step's hold.
      expect(rows.filter((r, i) => i && r.headThrust - rows[i - 1].headThrust > 0.6).length, 'bobs').toBeGreaterThanOrEqual(5);
      expect(takes.length, 'seeds').toBeGreaterThanOrEqual(4);
    },
  },
  {
    species: 'Rock Pigeon', scene: 'yard', behavior: 'clapOff',
    claim: 'takes off with a loud clatter of clapping wings and flies away fast and straight on steady wingbeats',
    check({ rows, size }) {
      claps(rows, 3);
      const off = rows.map((r) => r.state).lastIndexOf('ground', rows.findIndex((r) => r.flap > 1.1));
      const air = rows.slice(off).filter((r) => r.state === 'air');
      expect(Math.max(...air.map((r) => r.speed)), 'fast').toBeGreaterThan(size * 5);
      expect(air.filter((r) => r.wings !== 'open').length, 'beating all the way (but the frame it leaves the ground)').toBeLessThanOrEqual(1);
      const path = air.slice(1).reduce((sum, r, i) => sum + Math.hypot(r.x - air[i].x, r.y - air[i].y), 0);
      const end = air[air.length - 1];
      expect(Math.hypot(end.x - air[0].x, end.y - air[0].y) / path, 'straight').toBeGreaterThan(0.85);
    },
  },
  ...(['yard', 'beach'] as const).map((scene): Claim => ({
    species: 'Rock Pigeon', scene, behavior: 'displayFlight',
    claim: 'flies out from his perch with a few loud claps of his wings, struck together over his back, then glides with the wings held up in a deep V and the tail a little spread',
    check({ rows, size }) {
      claps(rows, 3);
      const first = rows.findIndex((r) => r.flap > 1.1);
      expect(rows.slice(0, first).map((r) => r.state).lastIndexOf('perch'), 'from a perch').toBeGreaterThan(rows.slice(0, first).map((r) => r.state).lastIndexOf('ground'));
      const glide = rows.filter((r) => r.state === 'air' && Math.abs(r.flap - 0.7) < 0.01 && r.tailFan > 0.4);
      expect(glide.length / 30, 'glides, seconds').toBeGreaterThan(1);
      expect(glide[0].t, 'after the claps').toBeGreaterThan(rows.filter((r) => r.flap > 1.1).pop()!.t);
      expect(Math.abs(glide[glide.length - 1].x - glide[0].x), 'a long way').toBeGreaterThan(2.5 * size);
      for (const r of rows) expect(Math.abs(r.x - 50), `${r.t}: all of it in the scene`).toBeLessThan(50 - size / 2);
    },
  })),
  ...(['yard', 'beach'] as const).map((scene): Claim => ({
    species: 'Rock Pigeon', scene, behavior: 'feedTogether',
    claim: 'The flock walks and pecks together for fallen seed, heads bobbing. When something startles one bird, the clap of its wings as it takes off sends the rest up after it',
    check({ birds, size }) {
      expect(birds.filter((b) => b.takes.length > 0).length, 'birds that get seed').toBeGreaterThanOrEqual(birds.length * 0.6);
      for (const b of birds) expect(b.rows.filter((r) => r.state === 'ground' && Math.abs(r.headThrust) > 0.2).length / 30, 'each walks, head bobbing').toBeGreaterThan(1);
      const up = birds.map((b) => { let k = b.rows.findIndex((r) => r.x < 0 || r.x > 100); expect(k, 'every bird leaves').toBeGreaterThan(0); while (b.rows[k - 1].state === 'air') k--; return k; });
      claps(birds[0].rows.slice(up[0] - 15), 3);
      const rest = up.slice(1);
      expect(Math.min(...rest) - up[0], 'one goes first').toBeGreaterThan(2);
      expect((Math.max(...rest) - up[0]) / 30, 'the rest within a second').toBeLessThan(1);
      // Feeding: from when all are down and in their rows until the first goes up.
      const down = Math.max(...birds.map((b, i) => { let k = up[i] - 1; while (k > 0 && b.rows[k - 1].state === 'ground') k--; return k; })) + 60;
      const feeding = birds.map((b) => b.rows.slice(down, up[0]));
      const all = feeding.flat();
      expect(all.filter((r) => r.stride !== 0).length / all.length, 'share of the time walking').toBeGreaterThan(0.25);
      feeding.forEach((a, i) => feeding.slice(i + 1).forEach((b) => a.forEach((p, k) => expect(Math.hypot(p.x - b[k].x, p.depth - b[k].depth), `${p.t}: apart`).toBeGreaterThanOrEqual(MIN_GAP * size * 0.99))));
      const gone = birds[0].rows.filter((_, k) => birds.every((b) => !b.rows[k] || Math.abs(b.rows[k].x - 50) > 50 + size / 2));
      expect(gone.length / 30, 'soon back, seconds with nobody in sight').toBeLessThan(3.5);
    },
  })),
  {
    species: 'Rock Pigeon', scene: 'yard', behavior: 'wheelTogether',
    claim: 'The flock circles overhead close together, every bird turning at once, now one way and now the other, and the white undersides of the wings flash',
    check({ birds, size }) {
      const n = birds[0].rows.length;
      const aloft = Array.from({ length: n }, (_, k) => k).filter((k) => birds.every((b) => b.rows[k]?.state === 'air' && b.rows[k].alt > 4));
      expect(aloft.length / 30, 'all overhead, seconds').toBeGreaterThan(4);
      const together = aloft.filter((k) => new Set(birds.map((b) => b.rows[k].facing)).size === 1);
      expect(together.length / aloft.length, 'all going one way').toBeGreaterThan(0.7);
      const flips = birds[0].rows.filter((r, i, all) => i && r.state === 'air' && r.facing !== all[i - 1].facing).length;
      expect(flips, 'turns').toBeGreaterThanOrEqual(5);
      for (const side of [1, -1]) expect(aloft.filter((k) => birds.every((b) => b.rows[k].bank === side)).length / 30, 'undersides, then backs, seconds').toBeGreaterThan(0.8);
      for (const k of aloft) {
        const xs = birds.map((b) => b.rows[k].x);
        expect(Math.max(...xs) - Math.min(...xs), 'close together').toBeLessThan(7 * size);
      }
      // Circles, not a shuttle: how far round each bird has gone (nearer and higher on one side, farther and lower on
      // the other), a full circle one way and then a full one the other.
      for (const b of birds) {
        const ring = b.rows.filter((r) => r.state === 'air' && r.near !== 0);
        const xs = ring.map((r) => r.x);
        const [mid, half] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...xs) - Math.min(...xs)) / 2];
        let [turned, last, most, least] = [0, 0, 0, 0];
        ring.forEach((r, i) => {
          const angle = Math.atan2(r.near, (r.x - mid) / half);
          if (i) turned += Math.atan2(Math.sin(angle - last), Math.cos(angle - last));
          last = angle;
          [most, least] = [Math.max(most, turned), Math.min(least, turned)];
        });
        expect(Math.max(most, -least) / (2 * Math.PI), 'circles the first way').toBeGreaterThan(0.9);
        expect(Math.min(Math.abs(most - turned) + Math.abs(least), Math.abs(turned - least) + most) / (2 * Math.PI), 'then the other').toBeGreaterThan(0.9);
        const mean = (side: number) => { const at = ring.filter((r) => r.near * side > 0.7).map((r) => r.alt); return at.reduce((p, q) => p + q, 0) / at.length; };
        expect(mean(1) - mean(-1), 'the near side drawn higher than the far').toBeGreaterThan(size);
      }
    },
  },
  {
    species: 'Rock Pigeon', scene: 'yard', behavior: 'strut',
    claim: 'A male puffs out his throat, spreads his tail, bows low and circles the female, cooing, and follows her around',
    check({ rows, size }) {
      const show = rows.filter((r) => r.throat === 1 && r.tailFan === 1);
      expect(show.length / 30, 'throat out, tail spread, seconds').toBeGreaterThan(5);
      const bow = (r: Row) => r.pitch < -0.45 && r.crouch > 0.35;
      const bows = show.filter((r, i) => bow(r) && !(i && bow(show[i - 1])));
      expect(bows.length, 'bows').toBe(4);
      const tall = Math.max(...show.map((r) => r.bill[1]));
      for (const r of bows) expect(r.bill[1], 'bill well down').toBeLessThan(tall * 0.55);
      // Round her on foot, twice: past her on the far side of her (she stands at the depth he bows at), and back on the near side.
      const passes = show.filter((r, i) => i && (r.x - r.others[0][0]) * (show[i - 1].x - r.others[0][0]) < 0 && r.t - show[i - 1].t < 0.05);
      expect(passes.map((r) => Math.sign(Math.round((r.depth - bows[0].depth) / (0.25 * size)))), 'behind her, then in front, twice').toEqual([-1, 1, -1, 1]);
      for (const side of [-1, 1]) expect(bows.filter((r) => r.facing === side).length, 'bows to her from both sides').toBe(2);
      for (const { t } of passes) expect(new Set(rows.filter((r) => Math.abs(r.t - t) < 0.3).map((r) => r.headThrust)).size, 'head bobbing as he goes round her').toBeGreaterThan(5);
      expect(rows.filter((r) => r.speech === "coo-roo-c'too-coo" && r.throat === 1 && r.beakOpen === 0).length / 30, 'coos with the throat swollen and the bill shut, seconds').toBeGreaterThan(3);
      // The female, in front of him at each bow, and led after her in between.
      for (const r of bows) {
        const dx = r.others[0][0] - r.x;
        expect(Math.sign(dx), 'faces her').toBe(r.facing);
        expect(Math.abs(dx) / size, 'close by').toBeLessThan(2.2);
      }
      expect(Math.abs(bows[3].others[0][0] - bows[0].others[0][0]) / size, 'she walks off').toBeGreaterThan(2);
      expect(Math.abs(bows[3].x - bows[1].x) / size, 'he follows').toBeGreaterThan(2);
    },
  },
  // Double-crested Cormorant: research/birds/phalacrocoracidae.md (AU, BW, BOW, EDW88, NPS, CPW, AAB).
  {
    species: 'Double-crested Cormorant', scene: 'beach', behavior: 'dryWings',
    claim: 'stands upright on a post, rock or snag with both wings held half-spread',
    check({ rows }) {
      const out = rows.filter((r) => r.state === 'perch' && r.alt > 1 && r.wings === 'open' && isHalfSpread(r));
      expect(out.length / 30, 'wings held out on the perch, seconds').toBeGreaterThanOrEqual(5);
      expect(out.every((r) => r.pitch >= 1), 'upright').toBe(true);
    },
  },
  {
    species: 'Double-crested Cormorant', scene: 'beach', behavior: 'forage',
    claim: 'After a bout of fishing it often goes to a perch to dry its wings (after the bout, not after each dive)',
    check({ rows }) {
      // No wings out before the last dive is over.
      const lastDive = rows.map((r) => r.state).lastIndexOf('under');
      expect(lastDive, 'dives').toBeGreaterThan(0);
      expect(rows.slice(0, lastDive).some((r) => isHalfSpread(r) && r.wings === 'open' && r.state === 'perch'), 'not dried between dives').toBe(false);
    },
  },
  {
    species: 'Double-crested Cormorant', scene: 'beach', behavior: 'vFlight',
    claim: 'Flocks cross the bay in long lines or loose V’s',
    check({ birds, size }) {
      // Crossing: all in the air at once, over the water, at height; a V seen from the side: a lead out in front and
      // the rest strung back behind it in two arms, one stepping up, one stepping down.
      // The way they cross: the way the lead faces as it comes down.
      const last = birds[0].rows.map((r) => r.state).lastIndexOf('air');
      const dir = birds[0].rows[last].facing;
      const across = birds[0].rows.map((_, i) => i).filter((i) => birds.every((b) => b.rows[i].state === 'air' && b.rows[i].facing === dir && b.rows[i].x > 0 && b.rows[i].x < 100));
      expect(across.length / 30, 'all in the air over the scene at once, seconds').toBeGreaterThanOrEqual(1);
      const now = birds.map((b) => b.rows[across[across.length >> 1]]);
      expect(now.every((r) => r.facing === dir), 'all one way').toBe(true);
      const lead = now.reduce((a, r) => (r.x * dir > a.x * dir ? r : a));
      const rest = now.filter((r) => r !== lead);
      expect(rest.filter((r) => r.alt > lead.alt + 0.5).length, 'an arm stepping up').toBeGreaterThanOrEqual(2);
      expect(rest.filter((r) => r.alt < lead.alt - 0.5).length, 'an arm stepping down').toBeGreaterThanOrEqual(2);
      const xs = now.map((r) => r.x);
      expect(Math.max(...xs) - Math.min(...xs), 'strung out back from the lead').toBeGreaterThan(2 * size);
      // Across: the flock passes over the bay and comes down on it.
      for (const b of birds) {
        expect(b.rows.some((r) => r.state === 'air' && r.x > 62 && r.alt > 2), 'over the bay').toBe(true);
        expect(b.rows.at(-1)!.state, 'down on the water').toBe('afloat');
      }
    },
  },
  {
    species: 'Double-crested Cormorant', scene: 'beach', behavior: 'vFlight',
    claim: 'each bird’s neck showing a slight crook just behind the head',
    check({ birds }) {
      for (const b of birds) {
        const air = b.rows.filter((r) => r.state === 'air');
        // Neck up from the body, the head bent down from it where they meet: a slight bend, not a fold.
        const crook = air.filter((r) => r.neck > 0.2 && r.neck - r.head > 0.3 && r.neck - r.head < 0.9);
        expect(crook.length / air.length, 'crooked in flight').toBeGreaterThan(0.95);
      }
    },
  },
  // Greater White-fronted Goose (research/birds/anatidae.md).
  {
    species: 'Greater White-fronted Goose', scene: 'beach', behavior: 'forage',
    claim: 'Walks over short grass with its head down, cropping new growth and picking up fallen seed',
    check({ rows, size }) {
      const ashore = rows.filter((r) => r.state === 'ground');
      for (const food of ['grass', 'seed']) expect(ashore.filter((r, i) => i && r.carry === food && ashore[i - 1].carry !== food).length, food).toBeGreaterThanOrEqual(2);
      const first = ashore.findIndex((r) => r.carry === 'grass'), last = ashore.map((r) => r.carry).lastIndexOf('seed');
      const feeding = ashore.slice(first, last + 1);
      expect(feeding.filter((r) => r.neck < 0 && r.head < 0).length / feeding.length, 'head and neck below horizontal').toBeGreaterThan(0.95);
      const walked = feeding.slice(1).reduce((sum, r, i) => sum + Math.abs(r.x - feeding[i].x), 0);
      expect(walked / size, 'body lengths walked with the head down').toBeGreaterThan(1);
      // Each seed is taken where one is drawn.
      const seeds = FOOD_SITES.beach.fallenSeed!.units!.flatMap((u) => SEED_ROWS.map((s) => ({ x: u.x + s.x, y: u.y - s.depth })));
      for (const r of ashore.filter((r, i) => i && r.carry === 'seed' && ashore[i - 1].carry !== 'seed'))
        expect(Math.min(...seeds.map((s) => Math.hypot(s.x - r.bill[0], s.y - (r.bill[1] - r.depth)))), `${r.t}: bill on a seed`).toBeLessThan(0.3);
    },
  },
  {
    species: 'Greater White-fronted Goose', scene: 'beach', behavior: 'forage',
    claim: 'In shallow water it upends for weed like a dabbling duck, tail up and head straight down',
    check({ rows }) {
      const up = rows.filter((r) => r.state === 'afloat' && r.pitch < -1.1 && r.neck < -1.2 && r.bill[1] < -1);
      expect(up.length / 30, 'seconds upended').toBeGreaterThan(2);
      expect(rows.some((r) => r.state === 'afloat' && r.carry === 'weed'), 'comes up with weed').toBe(true);
    },
  },
  {
    species: 'Greater White-fronted Goose', scene: 'beach', behavior: 'feedWithLookouts',
    claim: 'The flock grazes together, and at any moment some birds have stopped to look, neck stretched up, before they go back to feeding while others look up',
    check({ birds, size }) {
      const looks = (r: Row) => r.state === 'ground' && r.neck > 1.4 && r.neckExt > 1.3;
      const feeds = (r: Row) => r.state === 'ground' && r.neck < 0;
      const turns = birds.map((b) => b.rows.filter(looks));
      const from = Math.min(...turns.map((t) => t[0]?.t ?? Infinity)), to = Math.max(...turns.map((t) => t.at(-1)?.t ?? 0));
      const during = birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).filter((now) => now[0].t >= from && now[0].t <= to);
      expect(during.filter((now) => now.some(looks)).length / during.length, 'someone looking').toBeGreaterThan(0.95);
      // Every bite of grass is taken where grass is drawn: along its strip, and no nearer the viewer than it grows.
      const [g0, g1] = FOOD_SITES.beach.grass!.x;
      for (const b of birds)
        for (const r of b.rows.filter((r, i) => i && r.carry === 'grass' && b.rows[i - 1].carry !== 'grass')) {
          expect(r.bill[0] > g0 - 0.5 && r.bill[0] < g1 + 0.5, `${r.t}: a bite at x ${r.bill[0]}, in the grass`).toBe(true);
          expect(r.depth, `${r.t}: as deep as the grass grows`).toBeLessThanOrEqual(GRASS_DEPTH);
        }
      // From the first second of grazing to the end.
      const grazing = birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).filter((now) => now[0].t > Math.min(...birds.map((b) => b.rows.find((r) => r.carry === 'grass')!.t)));
      expect(from, 'the first look').toBeLessThan(grazing[0][0].t + 1);
      expect(to, 'the last').toBeGreaterThan(birds[0].rows.at(-1)!.t - 0.5);
      expect(Math.max(...grazing.map((now) => now.filter((r) => r.state === 'ground' && r.neck > 0.6).length)) / birds.length, 'most heads up at once').toBeLessThan(0.7);
      expect(during.filter((now) => now.filter(feeds).length * 2 >= now.length).length / during.length, 'half or more feeding').toBeGreaterThan(0.75);
      birds.forEach((b, i) => {
        expect(turns[i].length / 30, 'every bird has a look').toBeGreaterThan(2);
        const xs = turns[i].map((r) => r.x);
        // The first group looks twice, first and last, and walks on feeding between.
        const breaks = turns[i].findIndex((r, j) => j > 0 && r.t - turns[i][j - 1].t > 1);
        for (const look of breaks > 0 ? [xs.slice(0, breaks), xs.slice(breaks)] : [xs]) expect(span(look), 'stopped').toBeLessThan(0.05);
        expect(b.rows.some((r) => feeds(r) && r.t > turns[i][0].t), 'goes back to feeding').toBe(true);
      });
      expect(new Set(turns.map((t) => Math.round(t[0].t / 3))).size, 'by turns').toBeGreaterThanOrEqual(3);
      const row = during[during.length >> 1].map((r) => r.x).sort((a, b) => a - b);
      expect(Math.min(...row.slice(1).map((x, i) => x - row[i])) / size, 'apart').toBeGreaterThan(MIN_GAP * 0.7);
      // No heap: birds at one depth stand clear of each other, a head belongs to a bird.
      const close = during.map((now) => Math.min(...now.flatMap((p, i) => now.slice(i + 1).filter((q) => Math.abs(p.depth - q.depth) < 1).map((q) => Math.abs(p.x - q.x) / size))));
      expect(close.filter((d) => d > 0.8).length / close.length, 'clear of the next at its depth').toBeGreaterThan(0.95);
      expect(span(row) / size, 'body lengths from end to end').toBeGreaterThan(2.7);
    },
  },
  {
    species: 'Greater White-fronted Goose', scene: 'beach', behavior: 'flyover',
    claim: 'A wavering line or a V crosses overhead, gabbling and laughing the whole way, and keeps going',
    check({ birds, size }) {
      // From when the whole flock is out of sight, past the edge it left by.
      const gone = birds[0].rows.findIndex((_, i) => birds.every((b) => b.rows[i].x < -5 || b.rows[i].x > 105));
      const { V, line: lines } = formations(birds.map((b) => ({ ...b, rows: b.rows.slice(gone) })));
      const line = lines.filter((now) => now[0].t < V[0][0].t);
      expect(line.length / 30, 'seconds in a line').toBeGreaterThan(1);
      expect(V.length / 30, 'seconds in a V').toBeGreaterThan(1.5);
      expect(Math.min(...[...V, ...line].flatMap((now) => now.map((r) => r.alt))) / size, 'overhead, body lengths up').toBeGreaterThan(1);
      // From the first bird off to the last one out of sight, with hardly a gap of empty sky.
      const off = Math.min(...birds.map((b) => b.events.find((e) => e.to === 'air')!.t)), end = birds[0].rows.at(-1)!.t;
      checkCalling(birds, off + 0.5, end);
      expect(emptySky(birds, off, end - 0.5), 'seconds of empty sky').toBeLessThan(1.5);
      // In by one edge and out by the other, all of them, without a turn.
      const dir = V[0][0].facing;
      for (const b of birds) {
        const pass = b.rows.filter((r) => r.t >= V[0][0].t);
        const out = pass.findIndex((r) => r.x < 0 || r.x > 100);
        expect(Math.sign(pass[out].x - 50), 'out by the far side').toBe(dir);
        expect(pass.slice(0, out).every((r) => r.facing === dir && r.state === 'air'), 'straight on').toBe(true);
        expect(pass.slice(out).every((r) => r.x < 0 || r.x > 100), 'and gone: not back round').toBe(true);
      }
      checkSmooth(birds);
    },
  },
  {
    species: 'Greater White-fronted Goose', scene: 'beach', behavior: 'flyInFormation',
    claim: 'The flock lifts off, climbs into wavering lines and Vs, and calls back and forth on the way',
    check({ birds }) {
      const lift = birds.map((b) => b.events.find((e) => e.to === 'air')!.t);
      expect(span(lift), 'off within').toBeLessThan(1.5);
      const { V, line } = formations(birds);
      expect(V.length / 30, 'seconds in a V').toBeGreaterThan(1.5);
      expect(line.length / 30, 'seconds in a line').toBeGreaterThan(1.5);
      expect(V[0][0].t, 'in a V soon after').toBeLessThan(Math.max(...lift) + 3.5);
      expect(emptySky(birds, lift[0], line[0][0].t), 'seconds of empty sky').toBeLessThan(1.5);
      const mean = (now: Row[]) => now.reduce((s, r) => s + r.alt, 0) / now.length;
      expect(mean(V.at(-1)!), 'climbing into it').toBeGreaterThan(20);
      // Wavering: the birds of the line rise and dip, not all at once.
      const dips = birds.map((_, i) => span(line.map((now) => now[i].alt - mean(now))));
      expect(Math.min(...dips), 'rises and dips in the line').toBeGreaterThan(0.5);
      checkCalling(birds, V[0][0].t, V.at(-1)![0].t);
      // Until the first drops out of the line to land.
      checkCalling(birds, line[0][0].t, line.filter((now) => now.every((r) => r.alt > 12)).at(-1)![0].t);
      checkSmooth(birds);
      checkPace(birds, [...V, ...line]);
      expect(birds.every((b) => b.rows.at(-1)!.state !== 'air'), 'down again').toBe(true);
    },
  },
  // Canada, Cackling and Snow Goose, Brant, Trumpeter Swan (research/birds/anatidae.md).
  ...(['beach', 'yard'] as const).flatMap((scene): Claim[] => [
    {
      species: 'Canada Goose', scene, behavior: 'flyInFormation',
      claim: 'Necks go up, bills toss, then the geese run and lift off one behind another, and in the air they string out into a V, often with one arm longer',
      check({ birds, size }) {
        checkSignal(birds, (r) => r.head, 0.3, 0.7);
        const waiting = birds.map((b) => b.rows.filter((r) => r.t > 3 && r.t < 4));
        expect(Math.min(...waiting.flat().map((r) => r.neck)), 'necks up').toBeGreaterThan(1.35);
        checkQueue(birds, size);
        const { V } = checkFormationFlight(birds, size, { V: 2 });
        const lead = V[0].reduce((a, r) => (r.x * r.facing > a.x * a.facing ? r : a));
        const [above, below] = [1, -1].map((s) => V[0].filter((r) => (r.alt - lead.alt) * s > 1).length);
        expect(Math.abs(above - below), 'one arm longer').toBe(1);
        checkCalling(birds, V[0][0].t, V.at(-1)![0].t);
      },
    },
    {
      species: 'Canada Goose', scene, behavior: 'feedWithLookouts',
      claim: 'The flock grazes together, heads down, while at any moment a few birds stand with necks stretched up, watching',
      check: ({ birds }) => checkLookouts(birds, 0.95, [0.1, 0.45]),
    },
    {
      species: 'Canada Goose', scene, behavior: 'forage',
      claim: 'Mostly grazes ashore, walking and cropping grass with the head down',
      check({ rows, size }) {
        const bites = rows.flatMap((r, i) => (i && r.carry === 'grass' && rows[i - 1].carry !== 'grass' ? [i] : []));
        expect(bites.length, 'bites').toBeGreaterThanOrEqual(4);
        const feeding = rows.slice(bites[0], bites.at(-1)! + 1);
        expect(feeding.every((r) => r.state === 'ground'), 'ashore').toBe(true);
        expect(feeding.filter((r) => r.neck < 0 && r.head < 0).length / feeding.length, 'head down').toBeGreaterThan(0.95);
        expect(feeding.slice(1).reduce((sum, r, i) => sum + Math.abs(r.x - feeding[i].x), 0) / size, 'body lengths walked').toBeGreaterThan(0.6);
      },
    },
  ]),
  {
    species: 'Cackling Goose', scene: 'beach', behavior: 'flyInFormation',
    claim: 'The flock lifts off with high, squeaky honking and falls into a V in the air, the wings beating faster than a Canada Goose’s',
    check({ birds, size }) {
      const { V } = checkFormationFlight(birds, size, { V: 2 });
      checkCalling(birds, V[0][0].t, V.at(-1)![0].t);
      const beats = (b: BirdTrace, from: number) => rock(b.rows.filter((r) => r.t > from && r.t < from + 2).map((r) => r.flap), 0.3);
      const canada = traceBehavior('Canada Goose', 'beach', 'flyInFormation');
      expect(beats(birds[0], V[0][0].t), 'wingbeats in 2 s').toBeGreaterThan(1.2 * beats(canada.birds[0], formations(canada.birds).V[0][0].t));
    },
  },
  {
    species: 'Cackling Goose', scene: 'beach', behavior: 'feedWithLookouts',
    claim: 'The flock grazes together, heads down, while at any moment a few birds stand with necks stretched up, watching',
    check: ({ birds }) => checkLookouts(birds, 0.95, [0.1, 0.45]),
  },
  {
    species: 'Snow Goose', scene: 'beach', behavior: 'forage',
    claim: 'Walks over wet ground or wades in the shallows with the head down, digging with its stout bill and pulling up roots and stems',
    check({ rows, size }) {
      const all = digs(rows, size);
      expect(all.length, 'digs').toBeGreaterThanOrEqual(2);
      expect(rows.some((r) => r.state === 'wading'), 'wades').toBe(true);
      expect(span(all.map((r) => r.x)) / size, 'walks on between, body lengths').toBeGreaterThan(0.1);
      expect(rows.every((r) => r.state !== 'under' && r.pitch > -0.9), 'never tips up').toBe(true);
    },
  },
  {
    species: 'Snow Goose', scene: 'beach', behavior: 'feedWithLookouts',
    claim: 'A packed flock feeds in a constant clamor, some birds with their heads up',
    check({ birds }) {
      checkLookouts(birds, 0.95, [0.1, 0.45]);
      const from = Math.max(...birds.map((b) => b.rows.findIndex((r) => r.carry === 'grass')));
      const during = birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).slice(from);
      expect(during.filter((now) => now.some((r) => r.speech)).length / during.length, 'someone calling').toBeGreaterThan(0.9);
    },
  },
  {
    species: 'Snow Goose', scene: 'beach', behavior: 'flyover',
    claim: 'Long slanting lines and loose Vs cross high overhead, calling almost without a break, and keep going',
    check({ birds, size }) {
      const { V, line } = formations(birds);
      expect(line.length / 30, 'seconds in a line').toBeGreaterThan(1);
      expect(V.length / 30, 'seconds in a V').toBeGreaterThan(2);
      expect(Math.min(...V.flat().map((r) => r.alt)) / size, 'high, body lengths up').toBeGreaterThan(1.8);
      checkCalling(birds, V[0][0].t, birds[0].rows.at(-1)!.t);
      const from = birds[0].rows.findIndex((r) => r.t >= V[0][0].t);
      for (const b of birds) expect(b.rows.slice(from).every((r) => r.state === 'air' && r.facing === V[0][0].facing), 'straight on').toBe(true);
      expect(birds.every((b) => b.rows.at(-1)!.x < 0 || b.rows.at(-1)!.x > 100), 'gone').toBe(true);
      checkSmooth(birds);
    },
  },
  {
    species: 'Snow Goose', scene: 'beach', behavior: 'flyInFormation',
    claim: 'The whole flock goes up at once, circles as it climbs, and then pulls apart into long lines and Vs',
    check({ birds, size }) {
      const lift = birds.map((b) => b.events.find((e) => e.to === 'air')!.t);
      expect(span(lift), 'off within, seconds').toBeLessThan(0.3);
      const { V } = checkFormationFlight(birds, size, { V: 1.5, line: 1.5 });
      // Round once, each bird turning back twice, higher at each turn, before the V.
      for (const b of birds) {
        const up = b.rows.filter((r) => r.state === 'air' && r.t < V[0][0].t);
        const turns = up.filter((r, i) => i && r.facing !== up[i - 1].facing);
        expect(turns.length, 'turns').toBeGreaterThanOrEqual(2);
        expect(turns.at(-1)!.alt - turns.at(-2)!.alt, 'climbs between them').toBeGreaterThan(3);
      }
    },
  },
  {
    species: 'Brant', scene: 'beach', behavior: 'flyInFormation',
    claim: 'The flock flies fast and low over the water in a long, wavering line, side by side or in single file, or bunched close',
    check({ birds, size }) {
      const { V, line } = checkFormationFlight(birds, size, { line: 2 }, 0.5);
      expect(V.length / 30, 'seconds in a V').toBeLessThan(0.5);
      const all = birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).filter((now) => now.every((r) => r.state === 'air' && r.x > 0 && r.x < 100));
      expect(Math.max(...all.flat().map((r) => r.alt)) / size, 'low, body lengths up').toBeLessThan(2.2);
      const mean = (now: Row[]) => now.reduce((s, r) => s + r.alt, 0) / now.length;
      expect(Math.min(...birds.map((_, i) => span(line.map((now) => now[i].alt - mean(now))))), 'wavers').toBeGreaterThan(0.5);
      expect(Math.max(...line.map((now) => span(now.map((r) => r.x)))) / size, 'a long line, body lengths').toBeGreaterThan(4);
      // Coming back, before the first drops out to land.
      const bunch = all.filter((now) => now[0].facing === all.at(-1)![0].facing && now[0].t > line[0][0].t + 5 && span(now.map((r) => r.x)) / size < 4);
      expect(bunch.length / 30, 'seconds bunched close').toBeGreaterThan(1);
      for (const now of bunch) now.forEach((p, i) => now.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.alt - q.alt) / size, 'each bird shows').toBeGreaterThan(0.9 * MIN_GAP)));
    },
  },
  {
    species: 'Brant', scene: 'beach', behavior: 'feedWithLookouts',
    claim: 'The flock feeds in the shallows, tipping up for eelgrass, and at any moment about as many birds float with heads up, watching, as are feeding',
    check({ birds }) {
      const share = checkLookouts(birds, 0.85, [0.3, 0.65]);
      expect(share, 'heads up, on average').toBeGreaterThan(0.38);
      expect(birds.filter((b) => b.rows.some((r) => r.carry === 'weed')).length / birds.length, 'birds that come up with eelgrass').toBeGreaterThan(0.3);
      expect(birds.some((b) => b.rows.some((r) => r.state === 'afloat' && r.pitch < -0.6)), 'tips up').toBe(true);
    },
  },
  {
    species: 'Brant', scene: 'beach', behavior: 'forage',
    claim: 'Tips up like a dabbling duck in the shallows to pull eelgrass, with the tail in the air',
    check({ rows }) {
      expect(rows.filter((r) => r.state === 'afloat' && r.pitch < -0.4 && r.bill[1] < -1).length / 30, 'seconds tail up').toBeGreaterThan(1);
      expect(rows.some((r) => r.state === 'afloat' && r.carry === 'weed'), 'comes up with eelgrass').toBe(true);
    },
  },
  {
    species: 'Trumpeter Swan', scene: 'beach', behavior: 'forage',
    claim: 'In the shallows the long neck alone reaches the bottom, treading with its big feet to wash the mud away',
    check({ rows, size }) {
      const [got] = digs(rows, size);
      expect(got, 'digs').toBeDefined();
      const tread = rows.filter((r) => r.state === 'wading' && r.t < got.t && r.stride !== 0 && r.head === -0.4);
      expect(tread.length / 30, 'seconds treading').toBeGreaterThan(2.5);
      expect(span(tread.map((r) => r.x)), 'on the spot').toBeLessThan(0.1);
      expect(rock(tread.map((r) => r.stride), 0.5) / 2, 'steps with each foot').toBeGreaterThanOrEqual(4);
      expect(tread.filter((r) => r.mud > 0).length / tread.length, 'mud washed up').toBeGreaterThan(0.8);
      expect(rows.filter((r) => r.state === 'wading').every((r) => r.pitch > -0.6), 'with the neck alone').toBe(true);
    },
  },
  {
    species: 'Trumpeter Swan', scene: 'beach', behavior: 'forage',
    claim: 'In deeper water the body tips up after it, tail high and neck straight down',
    check({ rows, size }) {
      const up = rows.filter((r) => r.state === 'afloat' && r.pitch < -0.5 && r.neck < -1.3);
      expect(up.length / 30, 'seconds upended').toBeGreaterThan(2);
      expect(Math.min(...up.map((r) => r.bill[1])) / size, 'body lengths down').toBeLessThan(-0.6);
    },
  },
  {
    species: 'Trumpeter Swan', scene: 'beach', behavior: 'flyInFormation',
    claim: 'The family bobs heads and calls, faster and faster, until one bird starts to run, feet slapping the water, and the rest follow. They fly low in a loose, slanting line',
    check({ birds, size }) {
      checkSignal(birds, (r) => -r.neck, -1.2, -0.9);
      expect(birds.filter((b) => b.rows.some((r) => r.t < 6 && r.state !== 'air' && r.speech)).length / birds.length, 'birds calling first').toBeGreaterThan(0.6);
      checkQueue(birds, size);
      expect(birds.every((b) => b.rows.some((r) => r.state === 'afloat' && r.patter > 0.9)), 'feet slapping the water').toBe(true);
      const { line } = checkFormationFlight(birds, size, { line: 2 }, 1);
      expect(Math.max(...line.flat().map((r) => r.alt)) / size, 'low, body lengths up').toBeLessThan(2.3);
      // Slanting: up from the front bird to the last.
      const climb = line.map((now) => [...now].sort((a, b) => (b.x - a.x) * a.facing)).map((now) => now.at(-1)!.alt - now[0].alt);
      expect(climb.filter((d) => d > 0.3 * size).length / climb.length, 'slants up from the front').toBeGreaterThan(0.75);
      expect(Math.min(...line.flatMap((now) => now.flatMap((p, i) => now.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.alt - q.alt))))) / size, 'each bird shows').toBeGreaterThan(0.5);
    },
  },
  // Red-breasted and Common Merganser (research/birds/anatidae.md, anatidae-2.md).
  ...['Red-breasted Merganser', 'Common Merganser'].map((species): Claim => ({
    species, scene: 'beach', behavior: 'forage',
    claim: 'Swims along with its face in the water, then dives and chases small fish, wings shut, kicking with its feet',
    check({ rows, events, size }) {
      const downs = events.filter((e) => e.to === 'under');
      const ups = events.filter((e) => e.from === 'under');
      expect(downs.length, 'dives').toBeGreaterThanOrEqual(2);
      const looking = snorkeling(species, rows);
      downs.forEach((d, i) => {
        const look = looking.filter((r) => r.t > d.t - 3 && r.t < d.t);
        expect(look.length / 30, 'face in the water, seconds').toBeGreaterThan(1.4);
        expect(span(look.map((r) => r.x)), 'swimming along').toBeGreaterThan(1);
        const under = rows.filter((r) => r.t > d.t && r.t < ups[i].t);
        const chase = under.filter((r) => r.prey);
        const path = (xs: number[]) => xs.slice(1).reduce((sum, x, k) => sum + Math.abs(x - xs[k]), 0) / size;
        expect(path(chase.map((r) => r.x)), 'swims after it, body lengths').toBeGreaterThan(1);
        expect(path(chase.map((r) => r.prey![0])), 'the fish flees, body lengths').toBeGreaterThan(1.5);
        const last = chase.at(-1)!;
        expect(Math.hypot(last.bill[0] - last.prey![0], last.bill[1] - last.prey![1]), 'caught in the bill').toBeLessThan(1);
        expect(under.some((r) => r.carry === 'fish'), 'catches it').toBe(true);
        expect(under.every((r) => r.wings === 'folded'), 'wings shut').toBe(true);
        expect(span(under.map((r) => r.stride)), 'feet kicking').toBeGreaterThan(1.5);
      });
    },
  })),
  ...['Red-breasted Merganser', 'Common Merganser'].map((species): Claim => ({
    species, scene: 'beach', behavior: 'snorkel',
    claim: 'Cruises along with its eyes just under the surface, scanning for fish before it dives',
    check({ rows, events, size }) {
      const dive = events.find((e) => e.to === 'under')!;
      expect(dive, 'dives').toBeDefined();
      const look = snorkeling(species, rows).filter((r) => r.t < dive.t);
      expect(look.length / 30, 'looking, seconds').toBeGreaterThan(5);
      expect(span(look.map((r) => r.x)) / size, 'cruises, body lengths').toBeGreaterThan(1);
      expect(Math.min(...look.map((r) => r.bill[1])), 'just under').toBeGreaterThan(-1.6);
      expect(look.at(-1)!.t, 'up to the dive').toBeGreaterThan(dive.t - 0.3);
    },
  })),
  {
    species: 'Red-breasted Merganser', scene: 'beach', behavior: 'driveFish',
    claim: 'A group lines up and drives a school of small fish into very shallow water, then scoops them up without diving',
    check({ birds, size }) {
      const shore = HABITATS.beach.water!.from;
      const n = birds[0].rows.length;
      const first = Math.min(...birds.flatMap((b) => b.takes.map((t) => t.t)));
      const at = (t: number) => birds.map((b) => b.rows[Math.min(n - 1, Math.round(t * 30))]);
      // The drive: from lined up (5 s before the first catch) to the catch, all heads under and facing the shore.
      const from = at(first - 5), to = at(first - 0.4);
      from.forEach((r, i) => {
        expect(r.x - to[i].x, 'each swims in toward the shore, body lengths').toBeGreaterThan(size);
        expect(from[i].facing, 'facing the shore').toBe(-1);
        expect(to[i].bill[1], 'bill in the water').toBeLessThan(0);
      });
      // The school keeps ahead of the first bill all the way, and ends packed into water too shallow to dive in.
      const school = (row: Row[]) => row.reduce((a, r) => a + r.prey![0], 0) / row.length;
      expect(school(from) - school(to), 'the school flees toward the shore').toBeGreaterThan(2);
      for (let t = first - 5; t < first - 0.6; t += 0.2) {
        const row = at(t);
        expect(Math.max(...row.map((r) => r.prey![0])), `the fish ahead of the first bill at ${t.toFixed(1)} s`).toBeLessThan(Math.min(...row.map((r) => r.bill[0])) + 0.5);
      }
      expect(Math.max(...to.map((r) => r.prey![0])) - shore, 'units from the waterline').toBeLessThan(6);
      // A line: each bird in turn farther along it, none over another in its own lane, over all the lanes.
      const line = [...to].sort((a, b) => a.x - b.x);
      expect((line.at(-1)!.x - line[0].x) / size, 'body lengths long').toBeGreaterThan(2);
      line.forEach((r, i) => line.slice(i + 1).forEach((q) => Math.abs(q.depth - r.depth) < 0.1 && expect((q.x - r.x) / size, 'clear of the next in its lane').toBeGreaterThan(0.75)));
      expect(new Set(to.map((r) => r.depth)).size, 'lanes').toBe(3);
      const held = 0.38 * new (SPECIES.find((c) => c.taxon.common === 'Red-breasted Merganser')!)(new World(HABITATS.beach)).look.catchSize!;
      to.forEach((r) => expect((r.preyScale * 1.25) / size / held, 'as big in the water as in the bill').toBeGreaterThan(0.9));
      for (const b of birds) {
        expect(b.events.some((e) => e.to === 'under'), 'never dives').toBe(false);
        expect(b.takes.length, 'scoops up fish').toBe(2);
        b.rows.forEach((r, i) => {
          if (!i || r.carry !== 'fish' || b.rows[i - 1].carry === 'fish') return;
          expect(Math.hypot(b.rows[i - 1].prey![0] - r.bill[0], b.rows[i - 1].prey![1] - r.bill[1]), 'a drawn fish, at its bill').toBeLessThan(1);
        });
      }
      // Once lined up no two as one.
      for (let t = first - 5; t < first + 3; t += 0.2) {
        const row = at(t);
        row.forEach((p, i) => row.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.depth - q.depth) / size, `apart at ${t.toFixed(1)} s`).toBeGreaterThan(MIN_GAP - 0.01)));
      }
    },
  },
  ...['Red-breasted Merganser', 'Common Merganser'].map((species): Claim => ({
    species, scene: 'beach', behavior: 'takeoffRun',
    claim: 'Patters along the surface, flapping hard, before it lifts',
    check({ rows, size }) {
      const run = rows.filter((r) => r.patter > 0.5);
      expect(span(run.map((r) => r.x)) / size, 'run, body lengths').toBeGreaterThan(1);
      expect(span(run.map((r) => r.flap)), 'flapping').toBeGreaterThan(1);
      const off = rows.findIndex((r) => r.state === 'air');
      expect(rows.slice(off - 5, off + 5).every((r) => r.speed > 5), 'no stop before it lifts').toBe(true);
    },
  })),
  // Hooded Merganser (research/birds/anatidae.md: All About Birds, Audubon, BirdWeb, BirdNote, Johnsgard).
  {
    species: 'Hooded Merganser', scene: 'beach', behavior: 'forage',
    claim: 'Swims with its head underwater, looking for prey, then dives',
    check({ rows, events, size }) {
      const dives = events.filter((e) => e.to === 'under');
      expect(dives.length, 'dives').toBeGreaterThanOrEqual(2);
      for (const d of dives) {
        // In the 2 s before each dive: face under while it swims (2 u, about a quarter body length).
        const look = rows.filter((r) => r.t > d.t - 2 && r.t < d.t && r.state === 'afloat' && r.head <= -1.2);
        expect(Math.min(...look.map((r) => r.crown)) / size, 'head under but for the crown').toBeLessThan(0.08);
        expect(look.length / 30, `looks before the dive at ${d.t} s`).toBeGreaterThanOrEqual(0.6);
        const xs = look.map((r) => r.x);
        expect(Math.max(...xs) - Math.min(...xs), `swims while it looks before the dive at ${d.t} s`).toBeGreaterThanOrEqual(2);
      }
    },
  },
  {
    species: 'Hooded Merganser', scene: 'beach', behavior: 'crestFan',
    claim: 'Fans the crest, shaking his head, and lowers it so it trails behind',
    check({ rows }) {
      const up = rows.filter((r, i) => r.crest >= 0.95 && !(i > 0 && rows[i - 1].crest >= 0.95));
      const down = rows.filter((r, i) => r.crest <= 0.05 && i > 0 && rows[i - 1].crest > 0.05);
      expect(up.length, 'fans it again and again').toBeGreaterThanOrEqual(3);
      expect(down.length, 'lowers it after each fan').toBeGreaterThanOrEqual(3);
      // Shaking: the head swings one way and the other while the crest is up, in more than one round.
      let shakes = 0;
      for (const u of up) {
        const held = rows.filter((r) => r.t >= u.t && r.t < u.t + 1 && r.crest >= 0.95);
        const swings = held.filter((r, i) => i > 0 && Math.sign(r.head - 0.01) !== Math.sign(held[i - 1].head - 0.01) && Math.abs(r.head) > 0.1);
        if (swings.length >= 3) shakes++;
      }
      expect(shakes, 'shakes his head with the crest up').toBeGreaterThanOrEqual(2);
    },
  },
  {
    species: 'Hooded Merganser', scene: 'beach', behavior: 'crestFan',
    claim: 'Jerks the head back until it touches his back, crest raised, with a croak',
    check({ rows }) {
      const thrown = (r: Row) => r.neck >= 2.3 && r.neckExt >= 1.3 && r.head >= 1.5 && r.crest >= 0.95 && r.beakOpen >= 0.4;
      const throws = rows.filter((r, i) => thrown(r) && !(i > 0 && thrown(rows[i - 1])));
      expect(throws.length, 'head-throws').toBeGreaterThanOrEqual(1);
      // A jerk: from the upright fan to the back in under a quarter second.
      for (const t of throws) {
        const from = [...rows].reverse().find((r) => r.t < t.t && r.neck <= 1.15);
        expect(t.t - from!.t, `throw at ${t.t} s`).toBeLessThanOrEqual(0.25);
      }
    },
  },
  {
    species: 'Hooded Merganser', scene: 'beach', behavior: 'crestFan',
    claim: 'Courting a hen, with other drakes around her, and the hen bobs her head',
    check({ rows }) {
      const withParty = rows.slice(rows.findIndex((r) => r.others.length === 3), -1);
      expect(withParty.length / 30, 'the party is there').toBeGreaterThan(5);
      expect(withParty.every((r) => r.others.length === 3 && r.others.every((o) => o[1] === 0)), 'all on the water').toBe(true);
      // Once he has swum out to her: he faces her; the other drakes are one on his side and one beyond her.
      const r0 = withParty.at(-1)!;
      const hen = r0.others[0][0];
      expect(Math.sign(hen - r0.x), 'faces the hen').toBe(r0.facing);
      const sides = r0.others.slice(1).map((o) => Math.sign(o[0] - hen));
      expect(new Set(sides).size, 'drakes on both sides of her').toBe(2);
      // Her bob: the head dips, again and again.
      const bobs = withParty.filter((r, i) => r.others[0][5] <= -0.3 && i > 0 && withParty[i - 1].others[0][5] > -0.3);
      expect(bobs.length, 'the hen bobs').toBeGreaterThanOrEqual(3);
      // Each other drake fans his crest too.
      for (const k of [1, 2]) expect(Math.max(...withParty.map((r) => r.others[k][6])), `drake ${k} fans`).toBeGreaterThanOrEqual(0.95);
    },
  },
  // Red-winged Blackbird (research/birds/icteridae.md: All About Birds, Audubon, Bent, Stanford Birds, MU Extension).
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'epauletDisplay',
    claim: 'Fluffed up on a post, he hunches forward with the bill down, lowers and spreads his tail and half-opens his drooped wings, lifting the red epaulets as he sings',
    check({ rows }) {
      const posts = HABITATS.yard.perches.filter((q) => q.kind === 'post');
      const spread = (r: Row) => r.epaulet >= 0.95 && r.wings === 'open';
      const starts = rows.filter((r, i) => spread(r) && !(i > 0 && spread(rows[i - 1])));
      expect(starts.length, 'song-spreads').toBeGreaterThanOrEqual(3);
      // He settles onto the post from the flight: no jump in body angle from one frame to the next as he lands and after.
      const landed = rows.findIndex((r, i) => i > 0 && r.state === 'perch' && rows[i - 1].state === 'air');
      expect(landed, 'lands on the post').toBeGreaterThan(0);
      for (let i = landed; i < rows.length; i++) expect(Math.abs(rows[i].pitch - rows[i - 1].pitch), `pitch at ${rows[i].t} s`).toBeLessThanOrEqual(0.15);
      for (const s of starts) {
        const held = rows.filter((r) => r.t >= s.t && r.t < s.t + 3).filter((_, i, a) => a.slice(0, i + 1).every(spread));
        const at = `the spread at ${s.t} s`;
        expect(held.length / 30, `${at} lasts`).toBeGreaterThanOrEqual(0.8);
        for (const r of held) {
          expect(r.state === 'perch' && posts.some((q) => Math.abs(q.x - r.x) < 1 && Math.abs(q.y - r.y) < 0.5), `${at}: on a post`).toBe(true);
          expect(r.puff, `${at}: fluffed`).toBeGreaterThanOrEqual(0.9);
          expect(r.pitch <= 0 && r.neckExt <= 0.6, `${at}: hunched forward`).toBe(true);
          expect(r.head, `${at}: bill pointed down`).toBeLessThanOrEqual(-1.1);
          expect(r.tailAngle <= -0.5 && r.tailFan >= 0.9, `${at}: tail lowered and spread`).toBe(true);
          expect(r.wings === 'open' && r.flap <= -0.3 && r.flap >= -0.6, `${at}: wings half-open and drooped`).toBe(true);
        }
        // Quivering: the drooped wings flick up and down, again and again.
        const flicks = held.filter((r, i) => i > 1 && Math.sign(r.flap - held[i - 1].flap) !== Math.sign(held[i - 1].flap - held[i - 2].flap));
        expect(flicks.length, `${at}: wings quiver`).toBeGreaterThanOrEqual(6);
        // Sings: the bill opens wide during the spread.
        expect(Math.max(...held.map((r) => r.beakOpen)), `${at}: sings`).toBeGreaterThanOrEqual(0.9);
      }
    },
  },
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'epauletDisplay',
    claim: 'Between songs on his territory some red and yellow still shows',
    check({ rows }) {
      const first = rows.findIndex((r) => r.epaulet >= 0.95);
      const last = rows.length - 1 - [...rows].reverse().findIndex((r) => r.epaulet >= 0.95);
      const between = rows.slice(first, last).filter((r) => r.wings === 'folded');
      expect(between.length / 30, 'between songs, seconds').toBeGreaterThanOrEqual(1);
      // Red over the yellow edge, about half shown: neither hidden (0) nor raised in full (1).
      for (const r of between) expect(r.epaulet, `at ${r.t} s`).toBeGreaterThanOrEqual(0.4);
      expect(between.filter((r) => r.epaulet <= 0.6).length / 30, 'held part-shown, seconds').toBeGreaterThanOrEqual(1);
    },
  },
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'rollFeed',
    claim: 'Feeding in a flock, he hides all but a thin yellow line',
    check({ birds }) {
      for (const b of birds) expect(b.rows.every((r) => r.epaulet === 0), 'only the yellow edge shows').toBe(true);
    },
  },
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'rollFeed',
    claim: 'Birds at the back keep flying over the rest to land in front',
    check({ birds, size }) {
      // A flock of 15 on the worm strip: 4 leaps a run (seeds 1-3), each from the back of the row, clear of the birds under
      // it and landing in front.
      let leaps = 0, over = 0, front = 0;
      birds.forEach((b, k) => {
        // Leaps once it is feeding, not the flight in to join the others.
        const fed = b.pecks[0]?.t ?? Infinity;
        b.rows.forEach((r, i) => {
          if (r.t < fed || r.state !== 'air' || i === 0 || b.rows[i - 1].state === 'air') return;
          const end = b.rows.findIndex((q, j) => j > i && q.state !== 'air');
          if (end < 0 || Math.abs(b.rows[end].x - r.x) < size * 1.5) return;
          leaps++;
          // Over each bird on the ground it passes, its feet well above that bird's back (a body stands about half its
          // length tall): not through the line. Not counting the birds shoulder to shoulder with it where it takes off and lands.
          const [x0, x1] = [r.x, b.rows[end].x];
          const low = b.rows.slice(i, end).some((q, n) => q.alt < size * 0.8 && birds.some((o, m) => {
            const g = o.rows[i + n];
            return m !== k && g?.state === 'ground' && Math.abs(g.x - q.x) < size * 0.3 && Math.abs(g.x - x0) > size * 0.5 && Math.abs(g.x - x1) > size * 0.5;
          }));
          if (!low) over++;
          // Lands in front: past every bird on the ground the way it flew, or beside the one that leads, in another row (3 of seeds 1 to 100).
          const dir = Math.sign(x1 - x0);
          const others = birds.filter((o, m) => m !== k && o.rows[end]?.state === 'ground').map((o) => o.rows[end].x * dir);
          if (x1 * dir >= Math.max(...others) - size * 0.3) front++;
          // From the back: no bird on the ground behind it as it goes up, but for one beside it in another row (1 of seeds 1 to 100).
          const behind = birds.filter((o, m) => m !== k && o.rows[i]?.state === 'ground' && o.rows[i].x * dir < x0 * dir - size * 0.3).length;
          expect(behind, `birds behind the leaper at ${r.t} s`).toBe(0);
          // Tipping up into the leap and level again on landing over a moment: no jump in body angle from one frame to the next. Until it bends down to its next peck.
          const pecks = b.pecks.find((q) => q.t >= b.rows[end].t - 0.02)?.t ?? Infinity;
          for (let j = Math.max(1, i - 6); j <= Math.min(b.rows.length - 1, end + 9) && b.rows[j].t <= pecks; j++)
            expect(Math.abs(b.rows[j].pitch - b.rows[j - 1].pitch), `pitch at ${b.rows[j].t} s`).toBeLessThanOrEqual(0.15);
        });
      });
      expect(leaps, 'leaps from the back').toBeGreaterThanOrEqual(3);
      expect(leaps - over, 'leaps through the others, not over them').toBe(0);
      expect(leaps - front, 'leaps landing short of the front').toBe(0);
    },
  },
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'rollFeed',
    claim: 'A feeding flock walks across the grass picking up seeds, so the flock rolls along the ground',
    check({ birds, size }) {
      const seed = FOOD_SITES.yard.lawnSeed!.x;
      const brush = HABITATS.yard.brush!.x;
      const fed = Math.max(...birds.map((b) => b.pecks[0]?.t ?? Infinity));
      expect(fed, 'every bird feeds').toBeLessThan(Infinity);
      const rows = (b: Trace['birds'][number]) => b.rows.filter((r) => r.t >= fed);
      // On the seed, and short of the brush under the shrub, where it would be hidden.
      for (const b of birds)
        for (const r of rows(b).filter((q) => q.state === 'ground'))
          expect(r.x >= seed[0] - 0.5 && r.x <= Math.min(seed[1], brush[0] - size * 0.5), `on the seed at ${r.t} s, x ${r.x}`).toBe(true);
      // One way along it, the leaps going on all through the run: never more than 3 s without one.
      const leaps = birds.flatMap((b) => rows(b).filter((r, i, a) => r.state === 'air' && i > 0 && a[i - 1].state !== 'air').map((r) => {
        const land = b.rows.find((q) => q.t > r.t && q.state !== 'air')!;
        return { t: r.t, dir: Math.sign(land.x - r.x) };
      })).sort((p, q) => p.t - q.t);
      expect(new Set(leaps.map((l) => l.dir)).size, 'all one way').toBe(1);
      const ts = [fed, ...leaps.map((l) => l.t), birds[0].rows[birds[0].rows.length - 1].t];
      expect(Math.max(...ts.slice(1, -1).map((t, i) => t - ts[i])), 'longest time without a leap, s').toBeLessThanOrEqual(3);
      // The last leaper down, they feed on where they are, and one still without a seed walks to one: over seeds 1 to 100, 17 runs over 3 s, 5.1 at most.
      expect(ts.at(-1)! - ts.at(-2)!, 'from the last leap to the end, s').toBeLessThanOrEqual(5.5);
      // Walks: between one leap and the next, birds on the ground step on along the worms, most of them some way (the
      // one that leads waits for the next leaper to come down in front of it, and the last to land is at the far end).
      const dir = leaps[0].dir;
      const walk = (b: Trace['birds'][number], t0: number, t1: number) =>
        b.rows.reduce((d, r, i) => (i && r.t > t0 && r.t <= t1 && r.state === 'ground' && b.rows[i - 1].state === 'ground' ? d + (r.x - b.rows[i - 1].x) * dir : d), 0);
      // One stretch a run may go without: the leader is pulling up a worm while the next is packed in behind it.
      const still = leaps.slice(1).filter((l, i) => Math.max(...birds.map((b) => walk(b, ts[i + 1], l.t))) < size * 0.1);
      expect(still.length, `leaps with no one walking on since the last (at ${still.map((l) => l.t)} s)`).toBeLessThanOrEqual(1);
      const walkers = birds.filter((b) => walk(b, fed, Infinity) >= size * 0.1).length;
      // In a flock of 15 the leader holds and feeds while the rest close up behind it: about half walk on (0.53, seed 1).
      expect(walkers / birds.length, 'share of the birds that walked on').toBeGreaterThanOrEqual(0.4);
      // Never two drawn as one: no two birds on the ground closer than MIN_GAP body lengths.
      // A bird of another row may stand beside it along x. One without a seed at the end walks to one that is left, at times past
      // another of its row. Measured along x alone, as it was before the rows, this failed on 13 of seeds 1 to 100 with the old code; with depth, on none.
      let as1 = 0;
      for (let i = 0; i < birds[0].rows.length; i++) {
        const g = birds.map((b) => b.rows[i]).filter((r) => r && r.t >= fed && r.state === 'ground');
        as1 += +g.some((p, k) => g.slice(0, k).some((q) => Math.hypot(p.x - q.x, p.depth - q.depth) < size * MIN_GAP - 0.01));
      }
      expect(as1 / 30, 'seconds with two birds as one').toBeLessThan(1);
    },
  },
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'chorus',
    claim: 'The flock stops in a tree or two, singing and calling noisily for a while',
    check({ birds, size }) {
      const trees = HABITATS.yard.trunks;
      // The oak's limbs reach out 16 from its trunk, to the twig at x 70.
      const inTree = (r: Row) => r.state === 'perch' && r.y >= 12 && trees.some((t) => Math.abs(t.x - r.x) <= 16.5);
      // At one moment, the whole flock (one straggler allowed) up in the trees.
      const together = birds[0].rows.some((_, i) => birds.filter((b) => b.rows[i] && inTree(b.rows[i])).length >= birds.length - 1);
      expect(together, 'the flock in the trees together').toBe(true);
      for (const b of birds) {
        const up = b.rows.filter(inTree);
        if (!up.length) continue;
        const calls = up.filter((r, i) => r.beakOpen >= 0.5 && !(i > 0 && up[i - 1].beakOpen >= 0.5));
        expect(calls.length, 'calls and songs in the tree').toBeGreaterThanOrEqual(6);
      }
      expect(noisy(birds, inTree), 'share of the stop with two or more calling at once').toBeGreaterThanOrEqual(0.35);
      // A natural flock of 15: crowded, never two drawn as one (MIN_GAP).
      expect(apart(birds, inTree, size), 'nearest two in the trees, body lengths').toBeGreaterThanOrEqual(MIN_GAP);
    },
  },
  {
    species: 'Red-winged Blackbird', scene: 'yard', behavior: 'chorus',
    claim: 'Then flies low into a dense shrub and settles for the night, where the din goes on',
    check({ birds, size }) {
      const shrub = HABITATS.yard.perches.find((q) => q.kind === 'shrub')!;
      const inShrub = (r: Row) => r.state === 'perch' && Math.abs(r.x - shrub.x) < 12 && r.y <= shrub.y + 1;
      let settled = 0;
      for (const b of birds) {
        const last = b.rows[b.rows.length - 1];
        if (!inShrub(last)) continue;
        settled++;
        // Came from the trees, and the last half of the way in low: no more than half a body length over the shrub's top.
        const landed = b.rows.length - [...b.rows].reverse().findIndex((r) => !inShrub(r));
        const from = [...b.rows.slice(0, landed)].reverse().find((r) => r.state === 'perch' && r.y >= 12);
        expect(from, 'came down from the trees').toBeTruthy();
        const way = b.rows.slice(b.rows.indexOf(from!), landed).filter((r) => r.state === 'air');
        const half = way.filter((r) => Math.abs(r.x - last.x) <= Math.abs(from!.x - last.x) / 2);
        expect(half.length, 'flies in').toBeGreaterThan(0);
        for (const r of half) expect(r.y, `low at ${r.t} s`).toBeLessThanOrEqual(shrub.y + 3);
        // Calling on in the shrub.
        const there = b.rows.slice(landed);
        const calls = there.filter((r, i) => r.beakOpen >= 0.5 && !(i > 0 && there[i - 1].beakOpen >= 0.5));
        expect(calls.length, 'the din goes on').toBeGreaterThanOrEqual(4);
      }
      expect(settled, 'the flock settles in the shrub').toBeGreaterThanOrEqual(birds.length - 1);
      expect(noisy(birds, inShrub), 'share of the time in the shrub with two or more calling at once').toBeGreaterThanOrEqual(0.35);
      // A natural flock of 15: crowded, never two drawn as one (MIN_GAP).
      expect(apart(birds, inShrub, size), 'nearest two in the shrub, body lengths').toBeGreaterThanOrEqual(MIN_GAP);
    },
  },
  {
    species: 'Ancient Murrelet', scene: 'beach', behavior: 'scurry',
    claim: 'Takes off straight from the water on rapidly beating wings and flies off low and direct over the sea',
    check({ rows, size }) {
      const up = rows.findIndex((r) => r.state === 'air');
      expect(up, 'takes off').toBeGreaterThan(0);
      // No run first: still on the water for the last second and a half before it lifts off, no feet pattering.
      const before = rows.slice(0, up).filter((r) => r.t >= rows[up].t - 1.5);
      const xs = before.map((r) => r.x);
      expect((Math.max(...xs) - Math.min(...xs)) / size, 'no run across the water, body lengths').toBeLessThanOrEqual(1);
      expect(before.every((r) => r.patter === 0), 'no pattering').toBe(true);
      const air = rows.filter((r) => r.state === 'air');
      expect(Math.max(...air.map((r) => r.alt)) / size, 'low, under a body length and a half up').toBeLessThanOrEqual(1.5);
      // Direct: one way only, never doubling back.
      const dx = Math.sign(air.at(-1)!.x - air[0].x);
      expect(air.every((r, i) => i === 0 || (r.x - air[i - 1].x) * dx >= -0.01), 'direct').toBe(true);
      expect(Math.abs(air.at(-1)!.x - air[0].x) / size, 'flies off').toBeGreaterThanOrEqual(3);
    },
  },
  {
    species: 'Ancient Murrelet', scene: 'beach', behavior: 'raftTogether',
    claim: 'When feeding they sometimes dive at almost the same moment',
    check({ birds }) {
      // Each bird's dives (afloat to under); a round in which every bird goes under within 0.6 s of the first bird's
      // dive, and another round in which they don't.
      const dives = birds.map((b) => b.rows.filter((r, i) => i > 0 && r.state === 'under' && b.rows[i - 1].state !== 'under').map((r) => r.t));
      for (const d of dives) expect(d.length, 'each bird dives to feed').toBeGreaterThanOrEqual(2);
      const all = (t: number) => dives.every((d) => d.some((u) => Math.abs(u - t) <= 0.6));
      expect(dives[0].filter(all).length, 'a round when all go under at almost the same moment').toBeGreaterThanOrEqual(1);
      expect(dives[0].some((t) => !all(t)), 'other rounds one by one ("sometimes")').toBe(true);
    },
  },
  {
    species: 'Caspian Tern', scene: 'beach', behavior: 'forage',
    claim: 'patrols high over the water with its bill angled down, stops to hover for a moment over a fish',
    check({ rows, size }) {
      const fan = rows.filter((r) => r.tailFan === 1 && r.prey);
      const from = rows.indexOf(fan[0]);
      const patrol = rows.slice(0, from).filter((r) => r.x > 66 && r.y > 2 * size);
      expect(patrol.length / 30, 'seconds on patrol').toBeGreaterThan(2);
      expect(patrol.filter((r) => r.head < -0.6).length / patrol.length, 'bill down').toBeGreaterThan(0.9);
      expect(new Set(patrol.map((r) => r.facing)).size, 'out and back').toBe(2);
      const hover = fan[fan.length - 1].t - fan[0].t;
      expect(hover, 'hovers').toBeGreaterThan(1);
      expect(hover, 'only for a moment').toBeLessThan(2.5);
      expect(fan.every((r) => r.speed < 5 && r.head < -0.9 && r.prey), 'in place, looking down at a fish').toBe(true);
      expect(fan.every((r) => Math.abs(r.bill[0] - r.prey![0]) < 0.1 * size), 'the bill right over it').toBe(true);
      const slowing = rows.slice(from - 18, from);
      expect(Math.max(...slowing.map((r, i) => (i ? Math.abs(r.pitch - slowing[i - 1].pitch) : 0))), 'eases into it').toBeLessThan(0.15);
    },
  },
  {
    species: 'Caspian Tern', scene: 'beach', behavior: 'forage',
    claim: 'then flexes its wings and drops headfirst, usually going right under',
    check({ rows, size }) {
      const under = rows.findIndex((r) => r.state === 'under');
      const last = rows[under - 1];
      expect(last.pitch, 'body head down').toBeLessThan(-1);
      expect(last.head, 'bill down').toBeLessThan(-1);
      expect(last.bill[1], 'the bill goes in first').toBeLessThan(last.y);
      const drop = rows.slice(under - 10, under);
      expect(drop.every((r) => r.wings === 'open' && r.sweep > 0.3 && r.sweep < 0.8), 'wings bent, neither spread nor shut').toBe(true);
      expect(Math.min(...rows.map((r) => r.alt)) / size, 'back and tail under').toBeLessThan(-0.45);
      expect(Math.max(...drop.map((r) => r.wingBend)), 'bent at the wrist').toBeGreaterThan(0.9);
      expect(drop.every((r) => Math.abs(r.bill[0] - r.prey![0]) < 0.1 * size), 'straight down onto the fish').toBe(true);
      expect(rows.filter((r) => r.state === 'under' && r.alt < -0.4 * size).every((r) => r.wings === 'folded'), 'wings shut once under').toBe(true);
      checkSeized(rows);
    },
  },
  {
    species: 'Caspian Tern', scene: 'beach', behavior: 'forage',
    claim: 'swallows most fish in flight, soon after the catch',
    check({ rows, size }) {
      const took = rows.findIndex((r) => r.carry === 'fish');
      const gone = rows.findIndex((r, i) => i > took && !r.carry);
      expect(rows[gone].state, 'still flying').toBe('air');
      expect(rows[gone].alt).toBeGreaterThan(4);
      expect(rows[gone].t - rows[took].t, 'soon').toBeLessThan(3);
      expect(Math.abs(rows[took - 1].preyScale * 1.5 - 0.3 * size), 'the same fish, no bigger in the bill').toBeLessThan(0.05);
      expect(rows[took].carryGrip, 'crosswise in the bill').toBe(1);
      const gulp = rows.slice(took, gone).filter((r) => r.swallow > 0);
      expect(gulp.length / 30, 'going down head first').toBeGreaterThan(0.6);
      expect(gulp.every((r) => r.state === 'air' && r.head > 0.4), 'bill up').toBe(true);
      expect(Math.max(...gulp.map((r) => r.swallow))).toBeGreaterThan(0.9);
      const down = rows.map((r) => r.state).lastIndexOf('air');
      expect(rows[down].speed, 'lands slowly').toBeLessThan(10);
      expect(rows[down].pitch, 'reared up to brake').toBeGreaterThan(0.4);
    },
  },
  {
    species: 'Belted Kingfisher', scene: 'beach', behavior: 'forage',
    claim: 'sits staring down, then drops headfirst and goes right under',
    check({ rows, size }) {
      const under = rows.findIndex((r) => r.state === 'under');
      const drop = rows.slice(0, under).map((r) => r.state).lastIndexOf('perch');
      const stare = rows.slice(0, drop).filter((r) => r.state === 'perch' && r.head < -0.6 && r.prey);
      expect(stare.length / 30, 'seconds staring down at the fish').toBeGreaterThan(1.3);
      expect(rows[under].pitch, 'body head down').toBeLessThan(-1);
      expect(rows[under].head, 'bill down').toBeLessThan(-1);
      expect(rows.slice(drop, under).some((r) => r.wings === 'folded' && r.alt > 1), 'wings folded').toBe(true);
      checkSeized(rows);
      // The back, a third of a body length above the feet, and the crest are under too.
      expect(Math.min(...rows.map((r) => r.alt)) / size).toBeLessThan(-0.45);
    },
  },
  {
    species: 'Belted Kingfisher', scene: 'beach', behavior: 'forage',
    claim: 'whacks the fish against the wood with sideways swings of the head, flips it into the air, and swallows it head first',
    check: checkFishEaten,
  },
  {
    species: 'Belted Kingfisher', scene: 'beach', behavior: 'hoverHunt',
    claim: 'hovers on rapidly beating wings, head held dead still while the wings and tail work, then folds its wings and plunges headfirst',
    check(trace) {
      const { rows } = trace;
      const fan = rows.filter((r) => r.tailFan === 1);
      const [first, last] = [fan[0].t, fan[fan.length - 1].t];
      expect(last - first, 'hovers, seconds').toBeGreaterThan(4);
      expect(fan[0].alt, 'high over the water').toBeGreaterThan(14);
      // The bill tip stays put (so the head does), while the body, the tail and the wings move.
      const span = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
      expect(span(fan.map((r) => r.bill[0])) + span(fan.map((r) => r.bill[1])), 'the head held still').toBeLessThan(0.05);
      expect(span(fan.map((r) => r.tailAngle)), 'the tail pumps').toBeGreaterThan(0.4);
      expect(reversals(fan.map((r) => r.flap)) / 2 / (last - first), 'beats a second').toBeGreaterThan(6);
      const under = rows.findIndex((r) => r.state === 'under');
      const drop = rows.slice(0, under).filter((r) => r.t > last);
      expect(drop.filter((r) => r.wings === 'folded').length / drop.length, 'wings folded for most of the drop').toBeGreaterThan(0.6);
      expect(rows[under].pitch, 'headfirst').toBeLessThan(-1);
      expect(rows[under].head).toBeLessThan(-1);
      checkSeized(rows);
      checkFishEaten(trace);
    },
  },
  {
    species: 'Belted Kingfisher', scene: 'beach', behavior: 'patrol',
    claim: 'flies low and direct along the shore in uneven bursts, two or three wingbeats then a short glide, rattling as it goes',
    check({ rows, size }) {
      const low = rows.filter((r) => r.state === 'air' && r.alt / size < 0.8);
      expect(low.length / 30, 'seconds low (it may start from either post)').toBeGreaterThan(1.8);
      const air = rows.filter((r) => r.state === 'air');
      // Glides: the wings held set. Everything between two of them is a burst; whole ones only, not the takeoff's or the landing's.
      const glides: { from: number; to: number }[] = [];
      air.forEach((r, i) => {
        if (r.flap !== 0.35) return;
        const last = glides[glides.length - 1];
        if (last && last.to === i - 1) last.to = i;
        else glides.push({ from: i, to: i });
      });
      const held = glides.filter((g) => g.to - g.from >= 3);
      const bursts = held.slice(1).map((g, k) => air.slice(held[k].to, g.from + 1).map((r) => r.flap));
      expect(bursts.length, 'bursts').toBeGreaterThanOrEqual(3);
      // One dip below level to a beat.
      for (const b of bursts) expect([2, 3], 'beats in a burst').toContain(b.filter((flap, i) => i && flap < 0 && b[i - 1] >= 0).length);
      const secs = held.filter((g) => g.to < air.length - 1).map((g) => (g.to - g.from + 1) / 30);
      expect(Math.min(...secs), 'glides that read, seconds').toBeGreaterThan(0.2);
      expect(Math.max(...secs), 'short glides').toBeLessThan(0.65);
      const uneven = (xs: number[]) => Math.max(...xs) / Math.min(...xs);
      expect(Math.max(uneven(bursts.map((b) => b.length)), uneven(secs)), 'uneven bursts or glides').toBeGreaterThan(1.2);
      // One long run: across most of the scene, turning at most once.
      const xs = air.map((r) => r.x);
      expect(Math.max(...xs) - Math.min(...xs), 'a long run').toBeGreaterThan(65);
      expect(air.filter((r, i) => i && r.facing !== air[i - 1].facing).length, 'turns').toBeLessThanOrEqual(1);
      // Rattling: the bill open and chattering for most of the flight, start to end.
      const open = air.filter((r) => r.beakOpen > 0.2);
      expect(open.length / air.length, 'bill open').toBeGreaterThan(0.7);
      expect(open[open.length - 1].t - open[0].t, 'as it goes').toBeGreaterThan(3.5);
    },
  },
];

/** Frames with all of a flock but one at `where`. */
function allAt(birds: Trace['birds'], where: (r: Row) => boolean): Row[][] {
  return birds[0].rows.map((_, i) => birds.map((b) => b.rows[i])).filter((fr) => fr.filter((r) => r && where(r)).length >= fr.length - 1);
}

/** A noisy flock: the share of the frames with it all at `where` in which two or more birds there have the bill open. */
function noisy(birds: Trace['birds'], where: (r: Row) => boolean): number {
  const frames = allAt(birds, where);
  return frames.filter((fr) => fr.filter((r) => r && where(r) && r.beakOpen >= 0.5).length >= 2).length / Math.max(1, frames.length);
}

/** The closest two birds of a flock at `where`, in body lengths, over the frames with it all there. */
function apart(birds: Trace['birds'], where: (r: Row) => boolean, size: number): number {
  let min = Infinity;
  for (const fr of allAt(birds, where)) {
    const ps = fr.filter((r) => r && where(r));
    for (let p = 0; p < ps.length; p++) for (let q = p + 1; q < ps.length; q++) min = Math.min(min, Math.hypot(ps[p].x - ps[q].x, ps[p].y - ps[q].y));
  }
  return min / size;
}

/** Wings held half-spread and drooping, as a cormorant dries them: out to either side less than a vulture's wide open spread, and hanging a little. */
function isHalfSpread(r: Row) {
  return Math.abs(r.wingTilt) >= 0.5 && Math.abs(r.wingTilt) < 1.1 && r.flap < -0.1;
}

describe('Black Oystercatcher: both ways of opening a mussel, over several runs', () => {
  // "Some individuals specialize in one or the other technique" (BirdWeb); each stab is levered by twisting or walking round.
  // No source gives the share, so half and half (owner decision 5).
  it('forage, seeds 1-6: some birds hammer, some stab', () => {
    const runs = [1, 2, 3, 4, 5, 6].map((seed) => traceBehavior('Black Oystercatcher', 'beach', 'forage', seed).rows);
    const hammer = runs.filter((rows) => mussel(rows).hammer).length;
    expect(hammer, 'some hammer').toBeGreaterThanOrEqual(1);
    expect(hammer, 'some stab').toBeLessThanOrEqual(5);
  });
});

describe('Double-crested Cormorant: drying after fishing, over several runs', () => {
  // "After a bout of foraging, they may be seen on exposed perches with their wings spread" (BW): often, not always. Every
  // run shows it (owner decision 10) as two bouts of fishing with drying after one of them.
  it('forage, seeds 1-6: dries on a perch after one bout of fishing, not after the other', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { rows } = traceBehavior('Double-crested Cormorant', 'beach', 'forage', seed);
      const drying = (r: Row) => r.state === 'perch' && r.alt > 1 && r.wings === 'open' && isHalfSpread(r);
      const dry = rows.filter(drying);
      expect(dry.length / 30, `seed ${seed}: dries, seconds`).toBeGreaterThanOrEqual(5);
      const first = rows.findIndex(drying);
      const divesBefore = rows.slice(0, first).filter((r, i, a) => r.state === 'under' && (i === 0 || a[i - 1].state !== 'under')).length;
      const divesAfter = rows.slice(first).filter((r, i, a) => r.state === 'under' && (i === 0 || a[i - 1].state !== 'under')).length;
      expect(divesAfter, `seed ${seed}: dries after the last bout`).toBe(0);
      expect(divesBefore, `seed ${seed}: two bouts, the first without drying after it`).toBeGreaterThanOrEqual(6);
    }
  });
});

describe('Band-tailed Pigeon: a flock in the shrub and the oak, over several runs', () => {
  it('hardly a bird goes without', () => {
    const Pigeon = SPECIES.find((c) => c.taxon.common === 'Band-tailed Pigeon')!;
    let birds = 0, hungry = 0;
    for (let seed = 1; seed <= 20; seed++)
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new Pigeon(new World(HABITATS.yard)));
        f.grow();
        f.update(1 / 30);
        f.perform('feedTogether');
        // Each until its own run ends.
        const fed = new Set<Bird>(), at = new Set(f.birds);
        for (let t = 0; t < 40 && at.size; t += 1 / 30) {
          f.update(1 / 30);
          for (const b of at) {
            if (b.current !== 'feedTogether') at.delete(b);
            else if (b.taken) fed.add(b);
          }
        }
        birds += f.birds.length;
        hungry += f.birds.length - fed.size;
      });
    // 4 of 720 on 60 seeds; 31 when a bird waited for the one place among the leaves that others had.
    expect(hungry / birds, `${hungry} of ${birds} without a bite`).toBeLessThan(0.025);
  });
});

describe('claim checks', () => {
  for (const seed of [1, 2, 3])
    it(`Chicken (yard) feedTogether, seed ${seed}: run after run, the flock works the seed patch and the leaves under the fence in turn, the seed in all three rows`, () => {
      withRandom(seededRandom(seed), () => {
        const bird = new (SPECIES.find((c) => c.taxon.common === 'Chicken')!)(new World(HABITATS.yard), true, 'adult');
        const flock = new Flock(bird);
        flock.grow();
        bird.update(1 / 60);
        const at: string[] = [];
        for (let run = 0; run < 4; run++) {
          const { traces } = runTraced(bird, 'feedTogether', { flock });
          const takes = traces.flatMap((t) => t.takes);
          // Whichever is nearer where the flock starts comes first.
          const kind = takes[0].x < 58 ? 'fallenSeed' : 'litterBugs';
          const [a, b] = FOOD_SITES.yard[kind]!.x;
          at.push(kind);
          expect(traces.filter((t) => t.takes.length).length, `${kind}: birds that find something`).toBeGreaterThanOrEqual(flock.birds.length - 1);
          expect(takes.filter((k) => k.x > a - 1 && k.x < b + 1).length / takes.length, `${kind}: takes on the patch`).toBeGreaterThan(0.9);
          const deep = new Set(traces.map((t) => Math.round((t.rows[t.rows.length - 1].depth / bird.size) * 10)));
          if (kind === 'fallenSeed') expect([...deep].sort(), 'rows').toEqual([0, 3, 6]);
        }
        expect(at.every((k, i) => !i || k !== at[i - 1]), at.join()).toBe(true);
      });
    });

  for (const c of CLAIMS)
    for (const seed of SEEDS)
      it(`${c.species} (${c.scene}) ${c.behavior}, seed ${seed}: ${c.claim}`, () => {
        c.check(traceBehavior(c.species, c.scene, c.behavior, seed, c.variant));
      });
});

it('Band-tailed Pigeon feedTogether (yard): after hanging upside down, some drop to a lower branch', () => {
  // Counted over the flocks of three seeds: in one of eight flocks none does (49 of 400 before the birds landed on their feet, 52 after).
  const hanging = (r: Row) => Math.abs(Math.abs(r.rotation) - Math.PI) < 0.1;
  const drops = SEEDS.flatMap((seed) => traceBehavior('Band-tailed Pigeon', 'yard', 'feedTogether', seed).birds).filter((b) => {
    const i = b.rows.findIndex(hanging);
    if (i < 0) return false;
    // The next twig it feeds from is lower, reached without flying.
    const after = b.rows.slice(i).findIndex((r) => !hanging(r) && r.carry && r.state === 'perch');
    return after > 0 && b.rows[i + after].alt < b.rows[i].alt - 1 && b.rows.slice(i, i + after).every((r) => r.state !== 'air');
  });
  expect(drops.length).toBeGreaterThanOrEqual(1);
});

// Clips ML464905 (heron) and ML201785521 (flycatcher): research/birds/ardeidae.md and tyrannidae.md.
describe('landing on its feet', () => {
  for (const [species, scene, lo, hi] of [['Great Blue Heron', 'beach', 0.7, 1.2], ['Greater Yellowlegs', 'beach', 0.3, 0.9], ['American Robin', 'yard', 0.3, 0.6], ['Western Flycatcher', 'yard', 0.3, 0.6]] as const)
    for (const seed of SEEDS)
      it(`${species}, seed ${seed}: the legs come down ${lo} to ${hi} s before it lands and are at full length as it does; then they give a little and straighten`, () => {
        const { rows, size } = traceBehavior(species, scene, 'fly', seed);
        const down = rows.findIndex((r, i) => i > 0 && r.state !== 'air' && rows[i - 1].state === 'air');
        const flown = rows.slice(rows.findIndex((r) => r.state === 'air'), down).map((r) => r.stand);
        const up = down - flown.length + flown.lastIndexOf(Math.min(...flown));
        // A yellowlegs's flight of a second is over before they are up all the way.
        expect(rows[up].stand, 'legs up in flight').toBeLessThan(0.3);
        expect(rows[down].t - rows[up].t, 'seconds').toBeGreaterThan(lo);
        expect(rows[down].t - rows[up].t, 'seconds').toBeLessThan(hi);
        expect(rows[down - 1].stand, 'down in time').toBeGreaterThan(0.85);
        const legs = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS[scene])).look.legLength * size;
        for (let i = down - 3; i < down + 9 && i < rows.length; i++) expect(Math.abs(rows[i].keel - rows[i - 1].keel), `body at ${rows[i].t} s`).toBeLessThan(0.1 * size);
        const after = rows.slice(down, down + 9).map((r) => r.stand);
        expect(Math.min(...after), 'gives').toBeLessThan(0.93);
        expect(Math.min(...after) * legs, 'only a little').toBeGreaterThan(0.75 * legs);
        expect(rows.slice(down + 9).every((r) => r.stand === 1), 'and stands').toBe(true);
      });
});

describe('coming down to land', () => {
  const landing = (species: string, scene: HabitatId, seed: number) => {
    const { rows } = traceBehavior(species, scene, 'fly', seed);
    return { rows, down: rows.findIndex((r, i) => i > 0 && r.state !== 'air' && rows[i - 1].state === 'air') };
  };
  for (const seed of SEEDS) {
    it(`Great Blue Heron, seed ${seed}: its trailing legs keep their length as they swing down, and back up after takeoff, but for a joint bent off the ground`, () => {
      const { rows, down } = landing('Great Blue Heron', 'beach', seed);
      const full = rows[down - 1].leg![0];
      const world = new World(HABITATS.beach);
      const swing = rows.filter((r) => r.leg);
      expect(swing.length / 30, 'seconds').toBeGreaterThan(1);
      for (const r of swing) expect(r.leg![0] > 0.95 * full || r.leg![1] < Math.min(0, world.floorY(r.x)) + 0.05, `${r.t} s: ${r.leg} of ${full}`).toBe(true);
      expect(swing.filter((r) => r.t > rows[down].t - 1.5).every((r) => r.leg![0] > 0.95 * full), 'at full length all the way down').toBe(true);
    });
    for (const [species, scene] of [['Mallard', 'beach'], ['Dark-eyed Junco', 'yard'], ['California Quail', 'yard'], ['American Robin', 'yard'], ['Great Blue Heron', 'beach']] as const)
      it(`${species}, seed ${seed}: level, not nose down, with its feet out 0.3 s before it lands`, () => {
        const { rows, down } = landing(species, scene, seed);
        const last = rows.slice(Math.max(0, down - 8), down);
        expect(Math.min(...last.map((r) => r.pitch)), 'body').toBeGreaterThan(-0.1);
        expect(Math.min(...last.map((r) => r.stand)), 'legs').toBeGreaterThan(0.2);
      });
  }
});

/** Runs an "either way" behavior with the whole flock: traceBehavior has one bird do those. */
function traceFlock(species: string, key: string, seed: number): Trace & { size: number } {
  return withRandom(seededRandom(seed), () => {
    const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach), true, 'adult');
    const flock = new Flock(bird);
    flock.grow();
    bird.update(1 / 60);
    const { traces } = runTraced(bird, key, { flock });
    return { ...traces[0], birds: traces, size: bird.size } as Trace & { size: number };
  });
}

// research/birds/phalacrocoracidae.md and alcidae.md.
describe('Cormorants and auks', () => {
  const run = (species: string, key: string, seed: number) => traceBehavior(species, 'beach', key, seed);
  /** The rows of each dive, and the rows just before the first. */
  const under = (rows: Row[]) => rows.filter((r) => r.state === 'under');
  const dives = (rows: Row[]) => rows.filter((r, i) => i > 0 && r.state === 'under' && rows[i - 1].state !== 'under');
  for (const seed of SEEDS) {
    for (const species of ['Pelagic Cormorant', 'Brandt’s Cormorant']) {
      it(`${species} forage, seed ${seed}: paddles down with its feet after fish near the bottom, and dries its wings on a rock or piling after the last dive`, () => {
        const { rows, takes, size } = run(species, 'forage', seed);
        expect(under(rows).every((r) => r.wings !== 'open'), 'wings shut under water').toBe(true);
        expect(Math.max(...under(rows).map((r) => Math.abs(r.stride))), 'feet paddling').toBeGreaterThan(0.8);
        expect(takes.length, 'fish').toBeGreaterThanOrEqual(5);
        const world = new World(HABITATS.beach);
        const off = takes.map((k) => (k.y - world.floorY(k.x)) / size);
        expect(off.reduce((a, b) => a + b, 0) / off.length, 'how far off the bottom it takes them on average, body lengths').toBeLessThan(0.6);
        const last = rows.map((r) => r.state).lastIndexOf('under');
        const dry = (r: Row) => r.state === 'perch' && r.wings === 'open' && isHalfSpread(r) && r.pitch >= 1;
        const dries = rows.slice(last).filter(dry).length / 30;
        expect(dries, 'dries, seconds').toBeGreaterThan(species === 'Pelagic Cormorant' ? 2.8 : 1.2);
        // Unlike other cormorants, not for long (All About Birds).
        if (species !== 'Pelagic Cormorant') expect(dries, 'only briefly, seconds').toBeLessThan(2.5);
        expect(rows.slice(0, last).some(dry), 'not between dives').toBe(false);
      });
      it(`${species} dryTogether, seed ${seed}: many, not all, of the flock hold their wings half open`, () => {
        const { birds } = run(species, 'dryTogether', seed);
        const held = birds.map((b) => b.rows.filter((r) => r.wings === 'open' && isHalfSpread(r) && r.pitch >= 1).length / 30);
        const brief = species !== 'Pelagic Cormorant';
        const drying = held.filter((secs) => secs > (brief ? 1.2 : 2)).length;
        if (brief) {
          expect(Math.max(...held), 'only for a short time, seconds').toBeLessThan(2.5);
          // Then they stay there with their wings folded.
          for (const b of birds) expect(b.rows.slice(b.rows.map((r) => r.wings).lastIndexOf('open') + 1).filter((r) => r.wings === 'folded' && r.y > 0.9).length / 30, 'rests after it, seconds').toBeGreaterThan(3);
        }
        expect(drying / birds.length, 'share with the wings out').toBeGreaterThanOrEqual(0.5);
        expect(drying, 'not every one').toBeLessThan(birds.length);
      });
      it(`${species} skimLow, seed ${seed}: straight and low over the water, neck stretched out`, () => {
        const { rows, size } = run(species, 'skimLow', seed);
        // From when it is down off its rock or piling to when it settles on the water.
        const air = rows.filter((r) => r.state === 'air');
        const over = air.slice(air.findIndex((r) => r.y < 0.4 * size)).filter((r) => r.x > 62);
        expect(over.length / 30, 'low over the water, seconds').toBeGreaterThan(0.5);
        expect(Math.max(...over.map((r) => r.y)) / size, 'low').toBeLessThan(0.45);
        expect(over.every((r) => r.facing === over[0].facing && r.neckExt > 1), 'one way, neck out').toBe(true);
      });
    }
    it(`Brandt’s Cormorant skimLow, seed ${seed}: a flock strings out in a long line low over the water`, () => {
      const { birds, size } = traceFlock('Brandt’s Cormorant', 'skimLow', seed);
      expect(birds.length).toBeGreaterThanOrEqual(8);
      const line = allAloft(birds).filter((fr) => {
        const xs = fr.map((r) => r.x).sort((a, b) => a - b);
        return Math.max(...fr.map((r) => r.alt)) < 0.9 * size && xs.slice(1).every((x, i) => x - xs[i] >= 0.35 * size);
      });
      expect(line.length / 30, 'all in line and low, seconds').toBeGreaterThan(4);
      expect(line.filter((fr) => fr.filter((r) => r.x > 62).length >= birds.length / 2).length / 30, 'over the water, seconds').toBeGreaterThan(1);
    });
    it(`Brandt’s Cormorant feedTogether, seed ${seed}: many birds crowd the water, long necks up, and dive again and again`, () => {
      const { birds } = run('Brandt’s Cormorant', 'feedTogether', seed);
      for (const b of birds) {
        expect(dives(b.rows).length, 'dives').toBeGreaterThanOrEqual(3);
        expect(b.takes.length, 'fish').toBeGreaterThanOrEqual(2);
        const floating = b.rows.filter((r) => r.state === 'afloat');
        expect(floating.filter((r) => r.neck > 0.8).length / floating.length, 'neck up on the water').toBeGreaterThan(0.6);
      }
    });
    for (const species of ['Rhinoceros Auklet', 'Marbled Murrelet', 'Common Murre', 'Ancient Murrelet'])
      it(`${species} forage, seed ${seed}: flies through the water with its wings, not its feet, and doesn’t peer first`, () => {
        const { rows, takes } = run(species, 'forage', seed);
        expect(takes.length, 'fish').toBeGreaterThanOrEqual(2);
        // From the end of the roll under to the surface.
        const deep = under(rows).filter((r) => r.y < -1);
        expect(deep.filter((r) => r.wings === 'open').length / deep.length, 'wings open').toBeGreaterThan(0.95);
        const flaps = deep.map((r) => r.flap);
        expect(Math.max(...flaps) - Math.min(...flaps), 'and beating').toBeGreaterThan(0.5);
        expect(deep.every((r) => r.stride === 0), 'feet still').toBe(true);
        const first = rows.findIndex((r) => r.state === 'under');
        expect(rows.slice(0, first).filter((r) => r.wings !== 'open' && r.pitch > 0 && r.head < -0.5).length, 'head not dipped before it').toBeLessThan(3);
        // Only the murre opens its wings, halfway, as it goes under.
        const entry = rows.slice(first - 8, first);
        if (species === 'Common Murre') expect(entry.some((r) => r.wings === 'open' && r.sweep === 0.5), 'wings half open as it goes under').toBe(true);
        else expect(entry.every((r) => r.wings === 'folded'), 'wings shut as it goes under').toBe(true);
      });
    for (const species of ['Rhinoceros Auklet', 'Marbled Murrelet', 'Common Murre'])
      it(`${species} fly, seed ${seed}: ${species === 'Marbled Murrelet' ? 'rises without a run' : 'patters along the surface to get up'}, then low and straight`, () => {
        const { rows, size } = run(species, 'fly', seed);
        const ran = rows.filter((r) => r.state === 'afloat' && r.patter > 0);
        const run_ = ran.length ? Math.abs(ran.at(-1)!.x - ran[0].x) / size : 0;
        if (species === 'Marbled Murrelet') expect(run_, 'run').toBe(0);
        else expect(run_, 'run, body lengths').toBeGreaterThan(1);
        const air = rows.filter((r) => r.state === 'air');
        expect(Math.max(...air.map((r) => r.alt)) / size, 'low').toBeLessThan(1.4);
        expect(Math.abs(air.at(-1)!.x - air[0].x) / size, 'flies on').toBeGreaterThan(1);
        if (species === 'Common Murre') expect(air.filter((r) => r.neck < 0).length / air.length, 'head held low').toBeGreaterThan(0.9);
      });
    it(`Rhinoceros Auklet carryFishHome, seed ${seed}: comes up with several fish, waits on the water with them, and flies out of the scene with them uneaten`, () => {
      const { rows } = run('Rhinoceros Auklet', 'carryFishHome', seed);
      const up = rows.map((r) => r.state).lastIndexOf('under') + 1;
      const off = rows.findIndex((r, i) => i > up && r.state === 'air');
      expect(rows.slice(up, off).every((r) => r.carry === 'fishes'), 'the load in its bill').toBe(true);
      expect((off - up) / 30, 'waits, seconds').toBeGreaterThan(4);
      const gone = rows.findIndex((r, i) => i > off && r.x > 105);
      expect(gone, 'out past the edge').toBeGreaterThan(off);
      expect(rows.slice(off, gone).every((r) => r.carry === 'fishes'), 'still with the fish').toBe(true);
      expect(rows.at(-1)!.state, 'back on the water').toBe('afloat');
      expect(rows.at(-1)!.carry).toBe(null);
    });
    it(`Marbled Murrelet dawnFlight, seed ${seed}: the pair climbs high over the land, calling, goes out of sight and comes back to the water`, () => {
      const { birds, size } = traceFlock('Marbled Murrelet', 'dawnFlight', seed);
      expect(birds.length, 'a pair').toBe(2);
      for (const { rows } of birds) {
        expect(rows.some((r) => r.speech?.startsWith('keer')), 'calls').toBe(true);
        const gone = rows.findIndex((r) => r.x < -10);
        expect(gone, 'gone inland').toBeGreaterThan(0);
        const out = rows.slice(0, gone).filter((r) => r.state === 'air' && r.x > 0);
        expect(out.every((r, i) => !i || r.y >= out[i - 1].y - 0.05), 'climbs all the way').toBe(true);
        expect(out.at(-1)!.y / size, 'high').toBeGreaterThan(3);
        expect(rows.at(-1)!.state, 'back on the water').toBe('afloat');
      }
      expect(Math.abs(birds[0].rows.at(-1)!.x - birds[1].rows.at(-1)!.x) / size, 'side by side, not on one spot').toBeGreaterThanOrEqual(MIN_GAP);
    });
    it(`Common Murre wingFlap, seed ${seed}: rises up on the water, flaps, and settles back down`, () => {
      const { rows } = run('Common Murre', 'wingFlap', seed);
      const flapping = rows.filter((r) => r.state === 'afloat' && r.wings === 'open' && r.pitch > 0.9);
      expect(flapping.length / 30, 'seconds').toBeGreaterThan(1.5);
      expect(Math.max(...flapping.map((r) => r.flap)) - Math.min(...flapping.map((r) => r.flap)), 'full beats').toBeGreaterThan(1.5);
      expect(rows.at(-1)!.pitch, 'settled').toBeLessThan(0.7);
    });
  }

  for (const seed of SEEDS) {
    it(`Common Murre and Rhinoceros Auklet in a flock, seed ${seed}: never off the water without a pattering run, and no flight to a new spot ends where it began`, () => {
      for (const name of ['Common Murre', 'Rhinoceros Auklet'])
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.beach), true, 'adult'));
          f.grow();
          const on = new Map<Bird, { key: string; x: number; ran: boolean; up: boolean }>();
          let flights = 0, together = 0;
          for (let i = 0; i < 30 * 240; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              const q = on.get(b);
              if (q && b.current !== q.key) {
                on.delete(b);
                if (!q.up) continue;
                if (q.key === 'flyTogether') together++;
                else {
                  flights++;
                  expect(Math.abs(b.pos.x - q.x) / b.size, `${name}: how far it flew, body lengths, at ${i / 30} s`).toBeGreaterThan(1.5);
                }
              }
              if (b.current !== 'fly' && b.current !== 'flyTogether') continue;
              const r = on.get(b) ?? { key: b.current, x: b.pos.x, ran: !b.afloat, up: false };
              on.set(b, r);
              if (b.pose.patter > 0) r.ran = true;
              if (b.airborne && !r.up) expect(r.ran, `${name} ${r.key}: off the water without a run at ${i / 30} s`).toBe(true);
              r.up ||= b.airborne;
            }
          }
          expect(flights, `${name}: flights of its own`).toBeGreaterThan(0);
          expect(together, `${name}: flights together`).toBeGreaterThan(0);
        });
    });
    for (const species of ['Common Murre', 'Rhinoceros Auklet'])
      it(`${species} flyTogether, seed ${seed}: one after another they run along the surface and lift off, ${species === 'Common Murre' ? 'string out in a line low over the water' : 'the flock flies off together'}, and they come back`, () => {
        const { birds, size } = run(species, 'flyTogether', seed);
        const up = birds.map((b) => b.rows.findIndex((r) => r.state === 'air'));
        for (const [j, b] of birds.entries()) {
          expect(b.rows.slice(up[j] - 4, up[j]).some((r) => r.patter === 1), 'runs up to the moment it lifts off').toBe(true);
          expect(b.rows.at(-1)!.state, 'back on the water').toBe('afloat');
        }
        const order = [...up].sort((a, b) => a - b);
        expect(Math.min(...order.slice(1).map((t, i) => t - order[i])), 'one after another, frames').toBeGreaterThan(3);
        expect(Math.min(...birds.map((b, j) => b.rows.findIndex((r, i) => i > up[j] && r.state !== 'air'))), 'none down before the last is up').toBeGreaterThan(order.at(-1)!);
        // Two that fly as one, less than MIN_GAP apart: a tangle at the turn was half the time.
        let on = 0, all = 0;
        for (let i = 0; i < Math.min(...birds.map((b) => b.rows.length)); i++) {
          const air = birds.map((b) => b.rows[i]).filter((r) => r.state === 'air' && r.x > 0 && r.x < 100);
          all += air.length;
          on += air.filter((r) => air.some((o) => o !== r && Math.hypot(o.x - r.x, o.y - r.y) < (MIN_GAP - 0.01) * size)).length;
        }
        expect(on / all, 'share of the time in the air on another').toBeLessThan(0.25);
        if (species !== 'Common Murre') return;
        const line = allAloft(birds).filter((fr) => {
          const xs = fr.map((r) => r.x).sort((a, b) => a - b);
          return Math.max(...fr.map((r) => r.alt)) < 1.2 * size && xs.slice(1).every((x, i) => x - xs[i] >= 0.3 * size);
        });
        expect(line.length / 30, 'all in line and low, seconds').toBeGreaterThan(3);
        expect(line.some((fr) => fr.filter((r) => r.x > 62).length >= birds.length / 2), 'over the water').toBe(true);
      });
    for (const species of ['Ancient Murrelet', 'Marbled Murrelet'])
      it(`${species} fly, seed ${seed}: straight there, with no swing round in the air`, () => {
        const bird = traceBehavior(species, 'beach', 'fly', seed);
        const air = bird.rows.filter((r) => r.state === 'air');
        expect(new Set(air.map((r) => r.facing)).size, 'one way').toBe(1);
        expect(Math.max(...air.map((r) => Math.abs(r.roll))), 'level').toBeLessThan(0.3);
        // Whichever way it faces to begin with.
        withRandom(seededRandom(seed), () => {
          const b = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach), true, 'adult');
          b.pos = { x: 70 + (seed % 3) * 10, y: 0 };
          b.pose.facing = b.pos.x < 80 ? -1 : 1;
          const { traces } = runTraced(b, 'fly', { flock: null });
          expect(new Set(traces[0].rows.filter((r) => r.state === 'air').map((r) => r.facing)).size, 'one way, from facing the other').toBe(1);
        });
      });
    it(`Brandt’s Cormorant forage, seed ${seed}: leaps clear of the water before every dive, goes in head first and on down without a stop`, () => {
      const { rows, size } = run('Brandt’s Cormorant', 'forage', seed);
      const downs = rows.map((_, i) => i).filter((i) => i > 0 && rows[i].state === 'under' && rows[i - 1].state !== 'under');
      expect(downs.length, 'dives').toBeGreaterThanOrEqual(5);
      for (const i of downs) {
        const w = rows.slice(i - 12, i + 6);
        expect(Math.max(...w.map((r) => r.keel)) / size, 'the whole body over the water, body lengths').toBeGreaterThan(0.15);
        expect(Math.min(...w.map((r) => r.pitch)), 'head first').toBeLessThan(-0.8);
        // 0.76 to 0.79 in 600 dives; 0.40 to 0.45, the tail up at the surface, without the speed of the leap.
        const dive = rows.slice(i, i + rows.slice(i).findIndex((r) => r.state !== 'under'));
        expect(dive[21].y / Math.min(...dive.map((r) => r.y)), 'share of the way down after 0.7 s').toBeGreaterThan(0.6);
        // The Red-necked Grebe's leap takes 0.09.
        expect(Math.max(...w.slice(1).map((r, k) => Math.abs(r.keel - w[k].keel))) / size, 'no jerk, body lengths a frame').toBeLessThan(0.13);
      }
    });
    for (const species of ['Pelagic Cormorant', 'Double-crested Cormorant', 'Common Murre', 'Rhinoceros Auklet', 'Marbled Murrelet'])
      it(`${species} forage, seed ${seed}: goes under smoothly, never up on its legs`, () => {
        const { rows, size } = run(species, 'forage', seed);
        const downs = rows.map((_, i) => i).filter((i) => i > 0 && rows[i].state === 'under' && rows[i - 1].state !== 'under');
        expect(downs.length, 'dives').toBeGreaterThan(1);
        for (const i of downs) {
          const w = rows.slice(i - 12, i + 6);
          expect(w.every((r) => r.y < 0.05), 'no hop').toBe(true);
          expect(Math.max(...w.slice(1).map((r, k) => Math.abs(r.keel - w[k].keel))) / size, 'the body moves smoothly, body lengths a frame').toBeLessThan(0.05);
        }
        if (/Cormorant/.test(species)) return;
        const ups = downs.map((i) => rows.findIndex((r, k) => k > i && r.state !== 'under'));
        const away = downs.map((i, k) => Math.abs(rows[ups[k]].x - rows[i].x) / size);
        expect(away.reduce((a, b) => a + b, 0) / away.length, 'comes up some way off, body lengths').toBeGreaterThan(0.9);
        expect(Math.min(...downs.map((i, k) => rows[ups[k]].t - rows[i].t)), 'seconds under').toBeGreaterThan(2.7);
      });
    for (const species of ['Pelagic Cormorant', 'Brandt’s Cormorant'])
      it(`${species} dryTogether, seed ${seed}: every bird up on a rock, a log or a piling, and none on another`, () => {
        const { birds, size } = run(species, 'dryTogether', seed);
        const n = Math.min(...birds.map((b) => b.rows.length));
        const at = birds.map((b) => b.rows[Math.min(n - 1, 30 * 4)]);
        expect(Math.min(...at.map((r) => r.y)), 'the lowest').toBeGreaterThan(0.9);
        for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y) / size, 'apart').toBeGreaterThanOrEqual(MIN_GAP - 0.01);
      });
    for (const species of ['Common Murre', 'Rhinoceros Auklet'])
      it(`${species} raftTogether, seed ${seed}: a loose raft, resting, birds facing either way`, () => {
        const { birds, size } = run(species, 'raftTogether', seed);
        const at = birds.map((b) => b.rows[30 * 6]).sort((a, b) => a.x - b.x);
        expect(new Set(at.map((r) => r.facing)).size, 'both ways').toBe(2);
        expect(Math.min(...at.slice(1).map((r, i) => r.x - at[i].x)) / size, 'apart').toBeGreaterThanOrEqual(MIN_GAP - 0.01);
        for (const b of birds) expect(b.rows.filter((r) => r.head <= -0.3).length / 30, 'dozes, seconds').toBeGreaterThan(2);
      });
  }
  for (const species of ['Pelagic Cormorant', 'Brandt’s Cormorant', 'Double-crested Cormorant'])
    it(`${species} preen: the bill is in the breast feathers, not in the air ahead of them`, () => {
      const { rows } = run(species, 'preen', 1);
      const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach), true, 'adult');
      const { a, b } = bird.frame;
      const nibbling = rows.filter((r) => r.head <= -1.8 && r.head >= -2.2 && r.wings === 'folded');
      expect(nibbling.length).toBeGreaterThan(10);
      for (const r of nibbling) {
        const x = (r.bill[0] - r.x) * r.facing, y = r.bill[1] - r.keel - b;
        const u = x * Math.cos(r.pitch) + y * Math.sin(r.pitch), v = y * Math.cos(r.pitch) - x * Math.sin(r.pitch);
        expect(Math.hypot(u / a, v / b), 'from the middle of the body (1 is its outline)').toBeLessThan(1.12);
      }
    });

  it('Brandt’s Cormorant feedTogether: many of the dives start with a leap, and hardly one comes down by another bird or one just going under', () => {
    let leaps = 0, dives = 0, on = 0, pairs = 0;
    const SEEDS24 = 24;
    for (let seed = 1; seed <= SEEDS24; seed++) {
      const { birds, size } = run('Brandt’s Cormorant', 'feedTogether', seed);
      for (const b of birds)
        b.rows.forEach((r, i) => {
          if (r.state === 'afloat') pairs += birds.slice(birds.indexOf(b) + 1).filter((o) => o.rows[i]?.state === 'afloat' && Math.abs(o.rows[i].x - r.x) < 1).length;
          if (!i || r.state !== 'under' || b.rows[i - 1].state === 'under') return;
          dives++;
          if (Math.max(...b.rows.slice(Math.max(0, i - 8), i).map((q) => q.y)) < 0.7) return;
          leaps++;
          // Afloat, or on its way under with its back still out.
          const there = (q?: Row) => !!q && Math.abs(q.x - r.x) < (MIN_GAP - 0.01) * size && (q.state === 'afloat' || (q.state === 'under' && q.keel + 0.4 * size > 0));
          if (birds.some((o) => o !== b && there(o.rows[i]))) on++;
        });
    }
    // With no room to come down it slips under. Five groups of 24 seeds: 0.33 to 0.36; 0.26 to 0.28 when it doesn't wait for room.
    expect(leaps / dives, 'share with a leap').toBeGreaterThan(0.3);
    // 0.03 to 0.05; 0.05 to 0.1 (0.075 on these seeds) when it takes no notice of a bird going under.
    expect(on / leaps, 'share of the leaps down within MIN_GAP of another').toBeLessThan(0.06);
    // 22 to 26; 40 to 46 when it goes on waiting with another on its spot; 24 to 31 before it leapt.
    expect(pairs / 30 / SEEDS24, 'seconds a run that two float on one spot').toBeLessThan(33);
  });

  it('Brandt’s Cormorant: leaps only where it comes down clear: not by a bird afloat, one just gone under, or one about to come up there', () => {
    const flock = new Flock(new (SPECIES.find((c) => c.taxon.common === 'Brandt’s Cormorant')!)(new World(HABITATS.beach), true, 'adult'));
    flock.grow();
    const [bird, mate, ...rest] = flock.birds;
    const leap = (bird as unknown as { clearLeap(): number }).clearLeap.bind(bird);
    const put = (b: Bird, x: number, y: number, claim = x) => Object.assign(b, { pos: { x, y }, airborne: false, claim: { x: claim, y: 0 } });
    rest.forEach((b) => put(b, 10, 0));
    put(bird, 80, 0);
    bird.pose.facing = 1;
    for (const [what, y, x, claim, clear] of [['afloat ahead', 0, 82, 82, false], ['just gone under ahead', -0.5, 82, 82, false], ['coming up ahead', -3, 89, 82, false], ['well down ahead', -7, 82, 89, true], ['afloat behind', 0, 77, 77, true]] as const) {
      put(mate, x, y, claim);
      expect(leap() > 0, what).toBe(clear);
    }
  });

  // Half the time a bird floating between dives was on top of another (0.55 to 0.75): each now comes up, and goes down
  // to land, only where there is room. 0.04 to 0.27 on 20 flocks.
  for (const [name, key] of [['Brandt’s Cormorant', 'feedTogether'], ['Common Murre', 'forage'], ['Rhinoceros Auklet', 'forage']] as const)
    it(`${name} ${key}: birds of a flock float apart between dives`, () => {
      let on = 0, seen = 0;
      for (let seed = 1; seed <= 6; seed++)
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.beach), true, 'adult'));
          f.grow();
          f.perform(key);
          const was = f.birds.map((b) => b.pos.x);
          for (let i = 0; i < 30 * 40 && f.birds.some((b) => b.current); i++) {
            f.update(1 / 30);
            const still = f.birds.filter((b, j) => b.afloat && b.current === key && Math.abs(b.pos.x - was[j]) < 0.02 && i > 150);
            f.birds.forEach((b, j) => (was[j] = b.pos.x));
            seen += still.length;
            on += still.filter((b) => f.birds.some((o) => o !== b && o.afloat && Math.abs(o.pos.x - b.pos.x) < (MIN_GAP - 0.01) * b.size)).length;
          }
        });
      expect(seen).toBeGreaterThan(500);
      expect(on / seen, 'share of the time on top of another').toBeLessThan(0.45);
    });
});

describe('Pigeon Guillemot: wide turns, over several runs', () => {
  // "Like other auks it swings wide when it turns" (alcids "slide sideways for a while" in a turn, UPS). Only a flight
  // back the way it faces turns, so check every run of seeds 1-8 that does.
  it('fly, seeds 1-8: a turn is level and banked, never a loop up, and it flies on direct after it', () => {
    let turns = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const { rows, size } = traceBehavior('Pigeon Guillemot', 'beach', 'fly', seed);
      const air = rows.filter((r) => r.state === 'air');
      const turn = air.findIndex((r, i) => i > 0 && r.facing !== air[i - 1].facing);
      if (turn < 0) continue;
      turns++;
      // The turn: the banked rows either side of the moment it comes round.
      let a = turn, b = turn;
      while (a > 0 && Math.abs(air[a - 1].roll) > 0.05) a--;
      while (b < air.length - 1 && Math.abs(air[b + 1].roll) > 0.05) b++;
      const swing = air.slice(a, b + 1);
      expect(Math.max(...swing.map((r) => r.alt)) - Math.min(...swing.map((r) => r.alt)), 'level through the turn').toBeLessThan(0.3 * size);
      expect(Math.max(...swing.map((r) => Math.abs(r.roll))), 'banked edge-on').toBeGreaterThan(0.8);
      expect(air.slice(turn).every((r) => r.facing === air[turn].facing), 'direct after the turn').toBe(true);
    }
    expect(turns, 'some runs turn').toBeGreaterThanOrEqual(2);
  });
});

describe('Pileated Woodpecker: often low, over several runs', () => {
  // "Often near tree bases, at all heights" (AAB overview): low on the trunk in at least half of six runs, and not every time.
  it('forage, seeds 1-6: often works low on the trunk', () => {
    const low = [1, 2, 3, 4, 5, 6].map((seed) => {
      const { rows } = traceBehavior('Pileated Woodpecker', 'yard', 'forage', seed);
      // Where it lands to dig (it may start the run clinging where it spawned).
      const first = rows.slice(rows.findIndex((r) => r.state === 'air')).find(clingRow)!;
      const trunk = HABITATS.yard.trunks.find((t) => Math.abs(first.x - t.x) <= t.width / 2 + 0.05)!;
      return first.y <= trunk.climb![0] + 1.05;
    });
    expect(low.filter(Boolean).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Downy Woodpecker: often, over several runs', () => {
  const runs = (key: string) => SEEDS.map((seed) => traceBehavior('Downy Woodpecker', 'yard', key, seed));
  // "Often" per the source [AU], not "usually": head down at a gall in every run, and a good part of the time.
  it('stemProbe, seeds 1-3: often hanging upside down (head down at a gall in every seed, at least a third of clinging time)', () => {
    const all = runs('stemProbe');
    for (const tr of all) {
      const takes = tr.rows.filter((r, i) => i > 0 && r.carry === 'insect' && !tr.rows[i - 1].carry);
      expect(takes.some(headDown), 'head down at a gall in this run').toBe(true);
    }
    const clinging = all.flatMap((tr) => tr.rows.filter(clingRow));
    expect(clinging.filter(headDown).length / clinging.length).toBeGreaterThanOrEqual(0.33);
  });
  it('forage, seeds 1-3: works sideways and down the trunk, both; a Hairy only climbs up', () => {
    const hs = runs('forage').flatMap((tr) => hitches(tr.rows));
    expect(hs.some((h) => h.around), 'round the trunk').toBe(true);
    expect(hs.some((h) => h.dy < 0 && !h.around), 'down it').toBe(true);
    const hairy = SEEDS.flatMap((seed) => hitches(traceBehavior('Hairy Woodpecker', 'yard', 'forage', seed).rows));
    expect(hairy.every((h) => h.dy > 0 && !h.around)).toBe(true);
  });
});

describe('Bark foragers take a grub with a strike at the bark', () => {
  // "Stopping to tap and probe": the grub is taken as the bill hits the bark, never with the bill held off it, and
  // not before the strike (the owner saw a grub in a Downy's and a Hairy's bill before it pecked, and one taken without a peck).
  for (const species of ['Downy Woodpecker', 'Hairy Woodpecker'])
    it(`${species} forage, seeds 1-3: every take comes as the bill strikes in to the bark`, () => {
      for (const seed of SEEDS) {
        const { rows, size } = traceBehavior(species, 'yard', 'forage', seed);
        const takes = rows.map((_, i) => i).filter((i) => i > 15 && rows[i].carry === 'insect' && !rows[i - 1].carry && clingRow(rows[i]));
        expect(takes.length, `seed ${seed}: takes`).toBeGreaterThanOrEqual(1);
        for (const i of takes) {
          const r = rows[i], before = rows[i - 12];
          const gap = (q: typeof r) => Math.abs(q.bill[0] - q.x);
          expect(gap(before) - gap(r), `seed ${seed}, ${r.t}s: the bill came in to the bark for it`).toBeGreaterThanOrEqual(0.2 * size);
          expect(gap(r), `seed ${seed}, ${r.t}s: the bill at the bark`).toBeLessThanOrEqual(0.1 * size);
        }
      }
    });
});

/**
 * Every tree climbable (ENGINE.md S1, PLAN decision 5). The bird's feet stay on the bark of the trunk it climbs:
 * at the trunk's edge (or crossing its face on the way round), inside the trunk's climb range. Rows where it clings (turned onto its side) are the climb.
 */
function onBark(rows: Trace['rows'], trunks: Trunk[]) {
  const clinging = rows.filter((r) => Math.abs(Math.abs(r.rotation) - Math.PI / 2) < 0.05);
  expect(clinging.length, 'clings to a trunk').toBeGreaterThan(0);
  // At its edge, or crossing the bark in front on the way round it (a Downy's sideways hitch).
  const on = (r: Trace['rows'][number], k: Trunk) => Math.abs(r.x - k.x) <= k.width / 2 + 0.05;
  for (const r of clinging) {
    const t = trunks.find((k) => on(r, k));
    expect(t, `at ${r.t}s, x ${r.x}: on a trunk`).toBeTruthy();
    expect(r.y, `at ${r.t}s: up the bark, not below it`).toBeGreaterThanOrEqual(t!.climb![0]);
    expect(r.y, `at ${r.t}s: no higher than the bark goes`).toBeLessThanOrEqual(t!.climb![1]);
  }
  return new Set(clinging.map((r) => trunks.find((k) => on(r, k))));
}

/** Runs with `findTrunk` always answering `trunk`: what the behavior does on that tree. */
function onTrunk<T>(trunk: Trunk, run: () => T): T {
  const proto = Bird.prototype as unknown as { findTrunk: () => Trunk | null };
  const own = proto.findTrunk;
  proto.findTrunk = () => trunk;
  try {
    return run();
  } finally {
    proto.findTrunk = own;
  }
}

const climbable = (scene: HabitatId) => HABITATS[scene].trunks.filter((t) => t.climb);
/** The trunk-climbers that go after insects in the bark, all in the yard. */
const BARK_FORAGERS = ['Downy Woodpecker', 'Hairy Woodpecker', 'Pileated Woodpecker', 'Brown Creeper', 'Red-breasted Nuthatch'];
/** Every woodpecker drum, in every scene the bird lives in. */
const DRUMS: [string, HabitatId][] = [
  ['Downy Woodpecker', 'yard'], ['Hairy Woodpecker', 'yard'], ['Pileated Woodpecker', 'yard'], ['Red-breasted Sapsucker', 'yard'],
  ['Northern Flicker', 'yard'], ['Northern Flicker', 'beach'],
];

describe('every tree climbable', () => {
  it('every tree in both scenes has bark to climb', () => {
    for (const scene of ['yard', 'beach'] as HabitatId[]) expect(climbable(scene)).toEqual(HABITATS[scene].trunks);
  });

  it('insects in the bark are on every climbable tree, so a bark forager picks any of them', () => {
    const cls = SPECIES.find((c) => c.taxon.common === 'Downy Woodpecker')!;
    withRandom(seededRandom(1), () => {
      const world = new World(HABITATS.yard);
      const bird = new cls(world);
      world.stock(['barkBugs']);
      (bird as unknown as { meal: unknown }).meal = { kind: 'barkBugs', site: world.site('barkBugs') };
      const find = () => (bird as unknown as { findTrunk: () => Trunk }).findTrunk();
      const picked = new Set(Array.from({ length: 60 }, find));
      expect([...picked].sort((a, b) => a.x - b.x)).toEqual(climbable('yard'));
      const units = world.food.find((f) => f.kind === 'barkBugs')!.units;
      for (const t of climbable('yard')) expect(units.some((u) => u.x === t.x), `places in the bark at x ${t.x}`).toBe(true);
    });
  });

  for (const species of BARK_FORAGERS)
    for (const trunk of climbable('yard'))
      for (const seed of SEEDS)
        it(`${species} (yard) forage on the trunk at x ${trunk.x}, seed ${seed}: climbs it, feet on the bark, and pecks there`, () => {
          const tr = onTrunk(trunk, () => traceBehavior(species, 'yard', 'forage', seed));
          // After spawning on any tree, it works the one it picked.
          expect(onBark(tr.rows, climbable('yard')).has(trunk), 'climbs the tree it picked').toBe(true);
          // The Pileated's blows aren't pecks; its take is checked in birds.test.ts.
          if (species !== 'Pileated Woodpecker')
            expect(tr.pecks.some((k) => Math.abs(Math.abs(k.x - trunk.x) - trunk.width / 2) < 0.05), 'pecks on this tree').toBe(true);
        });

  for (const [species, scene] of DRUMS)
    for (const seed of SEEDS)
      it(`${species} (${scene}) drum, seed ${seed}: on the tallest bare trunk, feet on the bark`, () => {
        const tallest = [...climbable(scene)].sort((a, b) => b.climb![1] - a.climb![1])[0];
        expect(onBark(traceBehavior(species, scene, 'drum', seed).rows, climbable(scene)).has(tallest)).toBe(true);
      });

  for (const seed of SEEDS)
    it(`Red-breasted Sapsucker (yard) forage, seed ${seed}: at its sap wells, feet on the bark`, () => {
      onBark(traceBehavior('Red-breasted Sapsucker', 'yard', 'forage', seed).rows, climbable('yard'));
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

describe('Chickadees (research/birds/paridae.md)', () => {
  for (const species of ['Chestnut-backed Chickadee', 'Black-capped Chickadee'])
    for (const seed of SEEDS) {
      it(`${species} (yard) seedHammer, seed ${seed}: takes a conifer seed to a branch, holds it between its feet and hammers it open with its bill`, () => {
        const { rows, size } = traceBehavior(species, 'yard', 'seedHammer', seed);
        const got = rows.findIndex((r) => r.carry === 'seed');
        const [cone] = rows[got].gone;
        expect(FOOD_SITES.yard.cones!.units!.some((u) => Math.hypot(u.x - cone[0], u.y - cone[1]) < 0.1), 'out of a cone').toBe(true);
        expect(Math.hypot(rows[got].bill[0] - cone[0], rows[got].bill[1] - cone[1]), 'with its bill').toBeLessThan(1);
        const held = rows.filter((r) => r.underfoot);
        expect(held.length / 30, 'seconds it is held under the feet').toBeGreaterThan(3);
        expect(held.every((r) => r.state === 'perch' && r.carry === 'seed' && r.x === held[0].x)).toBe(true);
        expect(HABITATS.yard.perches.some((q) => q.kind === 'branch' && Math.hypot(q.x - held[0].x, q.y - held[0].y) < 1), 'on a branch').toBe(true);
        // Blow after blow, the bill tip onto the seed between its feet (drawn at 0.03 of its length above the perch) from
        // clear off it.
        const at = (r: Row) => Math.hypot(r.bill[0] - r.x - r.facing * size * 0.01, r.bill[1] - r.y - size * 0.03) < size * 0.06;
        const blows = held.filter((r, i) => at(r) && i > 0 && !at(held[i - 1])).length;
        expect(blows, 'blows on the seed').toBeGreaterThanOrEqual(12);
      });

      it(`${species} (yard) feedTogether, seed ${seed}: with kinglets and a nuthatch, hanging, calling, needles, twigs and bark, then on to the next tree`, () => {
        const { birds, rows, size } = traceBehavior(species, 'yard', 'feedTogether', seed);
        expect(birds.length).toBe(12);
        const [fir, oak] = [(x: number) => x < 45, (x: number) => x > 60];
        for (const [i, b] of birds.entries())
          for (const tree of [fir, oak]) expect(b.rows.filter((r) => Math.abs(r.rotation) > 3 && tree(r.x)).length / 30, `bird ${i} hangs in each tree, seconds`).toBeGreaterThan(0.5);
        // Everyone leaves the first tree for the second, and nobody goes back.
        for (const b of birds) {
          const hung = b.rows.filter((r) => Math.abs(r.rotation) > 3).map((r) => fir(r.x));
          expect(hung.filter((v, i) => i > 0 && v !== hung[i - 1]).length, 'moves on once').toBe(1);
        }
        const calls = birds.map((b) => b.rows.filter((r, i) => r.beakOpen === 1 && b.rows[i - 1].beakOpen < 1).map((r) => r.t));
        expect(calls.filter((c) => c.length).length, 'birds that call').toBeGreaterThanOrEqual(9);
        expect(calls.flat().filter((t) => t < 11).length, 'calls in the first tree').toBeGreaterThanOrEqual(4);
        // Just 3 in 3 of 200 runs, before and after the birds let their legs down to land; fewer in none before and 1 after.
        expect(calls.flat().filter((t) => t >= 11).length, 'calls in the second').toBeGreaterThanOrEqual(3);
        const taken = birds.flatMap((b) => b.rows.flatMap((r) => r.gone));
        expect(taken.some(([x]) => x < 22), 'from the needles').toBe(true);
        expect(taken.some(([x]) => x > 33 && x < 38), 'from the bark of the snag').toBe(true);
        expect(taken.some(([x, y]) => x > 69 && y < 22), 'from the oak twigs').toBe(true);
        // Two kinglets and a nuthatch, near the flock in both trees, gone past the edge at the end.
        for (const k of [0, 1, 2])
          for (const tree of [fir, oak]) expect(rows.filter((r) => r.others[k] && tree(r.others[k][0]) && r.others[k][0] > 0 && r.others[k][0] < 100).length / 30, `guest ${k} in each tree, seconds`).toBeGreaterThan(4);
        // A hovering guest may sway past a feeding chickadee, but never stays on one so the two read as one bird.
        for (const k of [0, 1, 2]) {
          let on = 0;
          rows.forEach((r, i) => {
            const o = r.others[k];
            on = o && birds.some((b) => b.rows[i].state !== 'air' && Math.hypot(b.rows[i].x - o[0], b.rows[i].y - o[1]) < MIN_GAP * size) ? on + 1 : 0;
            expect(on / 30, `guest ${k} on a chickadee at ${r.t} s, seconds`).toBeLessThan(1);
          });
        }
        const last = rows.filter((r) => r.others.length).at(-1)!.others;
        expect(last.every(([x]) => x < -9 || x > 109), 'the guests have left').toBe(true);
      });
    }

  for (const seed of SEEDS)
    it(`Black-capped Chickadee (yard) feeBee, seed ${seed}: two whistled notes, the second a step lower`, () => {
      const { rows } = traceBehavior('Black-capped Chickadee', 'yard', 'feeBee', seed);
      const notes = rows.filter((r, i) => i > 0 && r.beakOpen >= 0.5 && rows[i - 1].beakOpen < 0.5).length;
      expect(notes, 'three phrases of two notes').toBe(6);
    });
});

describe('Killdeer (research/birds/charadriidae.md)', () => {
  const KILLDEER = 'Killdeer';
  for (const seed of [1, 2, 3]) {
    for (const scene of ['yard', 'beach'] as const)
      it(`forage (${scene}), seed ${seed}: tilts forward and runs a few quick steps, stops dead with the head up and bobs, then stabs once`, () => {
        const { rows, pecks, takes, size } = traceBehavior(KILLDEER, scene, 'forage', seed);
        expect(pecks.length, 'pecks').toBeGreaterThanOrEqual(4);
        expect(pecks.every((p) => p.n === 1), 'one stab at a time').toBe(true);
        expect(takes.length, 'catches').toBeGreaterThanOrEqual(3);
        let last = 0;
        let ran = 0;
        for (const p of pecks) {
          const leg = rows.filter((r) => r.t > last && r.t <= p.t);
          const moving = leg.filter((r) => r.speed > 8);
          const run = moving.reduce((sum, r) => sum + r.speed / 30, 0);
          if (run >= size * 0.8) {
            ran++;
            expect(Math.min(...moving.map((r) => r.pitch)), 'tilted forward on the run').toBeLessThan(0.15);
          }
          // From the last row it moved: standing still, upright, and the head up and down again at least twice.
          const stop = leg.slice(leg.map((r) => r.speed > 1).lastIndexOf(true) + 1);
          expect(stop.length / 30, `stands before the stab at ${p.t} s`).toBeGreaterThan(0.8);
          expect(Math.max(...stop.map((r) => r.pitch)), 'drawn upright').toBeGreaterThan(0.6);
          expect(peaks(stop, (r) => r.bill[1], size * 0.08).length, `bobs before the stab at ${p.t} s`).toBeGreaterThanOrEqual(2);
          last = p.t;
        }
        expect(ran, 'runs, not steps').toBeGreaterThanOrEqual(pecks.length - 1);
        // One foot, trembling, while it stands.
        const stir = rows.filter((r) => r.kick < -0.6 && r.speed < 0.1);
        expect(stir.length / 30, 'trembles a foot, seconds').toBeGreaterThan(0.9);
        expect(peaks(stir, (r) => r.legUp, 0.15).length, 'trembles, lifted and put down').toBeGreaterThanOrEqual(6);
        for (const p of pecks) expect(rows.some((r) => r.prey && r.t <= p.t - 0.45 && r.t > p.t - 0.8), `the prey shows before the stab at ${p.t} s`).toBe(true);
      });

    it(`forage (yard), seed ${seed}: at an insect or a worm`, () => {
      const held = new Set(traceBehavior(KILLDEER, 'yard', 'forage', seed).rows.map((r) => r.carry).filter(Boolean));
      expect([...held].sort()).toEqual(['insect', 'worm']);
    });

    for (const scene of ['yard', 'beach'] as const) {
      it(`brokenWing (${scene}), seed ${seed}: one wing beats the ground, the other waves over the back, again and again away from the nest; then it flies off`, () => {
        const { rows, size } = traceBehavior(KILLDEER, scene, 'brokenWing', seed);
        const eggs = rows.find((r) => r.t > 0.05)!.eggs;
        expect(eggs.length, 'a nest of four, from the start').toBe(4);
        const nest = eggs.reduce((a, b) => a + b) / 4;
        const act1 = rows.findIndex((r) => r.wings === 'open' && r.tailFan > 0.95);
        const off = rows.findIndex((r, i) => i > act1 && r.state === 'air');
        const display = rows.slice(0, off).filter((r) => r.wings === 'open' && r.tailFan > 0.95 && r.crouch > 0.7);
        const spots = [...new Set(display.map((r) => r.x))];
        expect(spots.length, 'three rounds of it').toBe(3);
        let from = 0;
        for (const x of spots) {
          const act = display.filter((r) => r.x === x);
          expect(Math.sign(x - nest), 'tail toward the nest').toBe(act[0].facing);
          expect(Math.abs(x - nest) - from, 'farther from the nest each time').toBeGreaterThan(size);
          from = Math.abs(x - nest);
          expect(Math.max(...act.map((r) => r.tailAngle)), 'tail pressed down').toBeLessThan(0);
          expect(Math.min(...act.map((r) => r.flap + r.wingTilt)), 'the far wing stays up over the back').toBeGreaterThan(0.45);
          expect(peaks(act, (r) => r.flap + r.wingTilt, 0.3).length, 'and waves').toBeGreaterThanOrEqual(3);
          expect(peaks(act, (r) => r.flap - r.wingTilt, 0.3).length, 'the near wing beats').toBeGreaterThanOrEqual(5);
          // The wing's tip strikes the ground out past the body, and comes up off it, over and over.
          const strikes = act.filter((r, i) => i > 0 && r.wingTip![1] <= 0 && act[i - 1].wingTip![1] > 0);
          expect(strikes.length, 'strikes the ground').toBeGreaterThanOrEqual(5);
          for (const r of strikes) expect(Math.abs(r.wingTip![0] - r.x), 'out beyond the body').toBeGreaterThan(size * 0.45);
          expect(peaks(act, (r) => r.beakOpen, 0.5).length, 'calling').toBeGreaterThanOrEqual(2);
        }
        const air = rows.slice(off).filter((r) => r.state === 'air');
        expect(air.length / 30, 'flies, seconds').toBeGreaterThan(1.2);
        expect(Math.max(...air.map((r) => r.alt)), 'well up').toBeGreaterThan(size);
        expect(air.slice(5).every((r) => r.wingTilt === 0), 'on two good wings').toBe(true);
        expect(Math.abs(rows.at(-1)!.x - nest) / size, 'comes down well away from the nest').toBeGreaterThan(5);
      });

      it(`roostTogether (${scene}), seed ${seed}: most crouched asleep, some asleep on one foot, all looking round now and then, one or two awake`, () => {
        const { birds, size } = traceBehavior(KILLDEER, scene, 'roostTogether', seed);
        const slept = birds.map(({ rows }) => rows.filter((r) => r.eyeShut === 1));
        const awake = slept.filter((r) => !r.length).length;
        expect(awake, 'on watch').toBeGreaterThanOrEqual(1);
        expect(awake, 'on watch').toBeLessThanOrEqual(2);
        const onOne = slept.filter((r) => r.length && r.every((q) => q.legUp === 1)).length;
        const crouched = slept.filter((r) => r.length && r.every((q) => q.crouch > 0.9)).length;
        expect(onOne + crouched + awake).toBe(birds.length);
        expect(crouched, 'most crouched').toBeGreaterThan(birds.length / 2);
        expect(onOne, 'some on one foot').toBeGreaterThanOrEqual(2);
        // Those on their feet in front of those lying down, so their legs show.
        const down = slept.filter((r) => r.length && r[0].crouch > 0.9);
        const up = birds.map((b) => b.rows).filter((_, i) => !down.includes(slept[i]));
        const depth = (r: Row[]) => r.find((q) => q.t >= 8)!.depth;
        expect(Math.min(...up.map(depth)) - Math.max(...down.map(depth)), 'the standing in front').toBeGreaterThan(size * 0.2);
        birds.forEach(({ rows }, i) => {
          if (!slept[i].length) return;
          const open = rows.filter((r) => r.t > slept[i][0].t && r.t < slept[i].at(-1)!.t && r.eyeShut === 0);
          expect(open.length / 30, 'opens its eyes in between').toBeGreaterThan(0.4);
        });
        // Close together, never as one: in the middle of it, each at least MIN_GAP from the next.
        const xs = birds.map((b) => b.rows.find((r) => r.t >= 8)!.x).sort((a, b) => a - b);
        const gaps = xs.slice(1).map((x, i) => x - xs[i]);
        expect(Math.min(...gaps) / size).toBeGreaterThanOrEqual(MIN_GAP - 0.01);
        expect(Math.max(...gaps) / size, 'close together').toBeLessThan(1);
        if (scene === 'yard') expect(xs.at(-1)!, 'on the lawn, clear of the shrub').toBeLessThan(HABITATS.yard.brush!.x[0]);
      });
    }
  }
});

/** The most of its feeding time a bird of each flock may be within MIN_GAP of another: above the worst of 25 groups of 3 flocks, below the best of them without the rows. A third number is flocks per seed, where one is too few to tell. */
const CROWDED: [string, number, number?][] = [['Western Sandpiper', 0.38], ['Least Sandpiper', 0.06], ['Short-billed Dowitcher', 0.12], ['Semipalmated Plover', 0.2], ['Black-bellied Plover', 0.24], ['Dunlin', 0.4], ['Sanderling', 0.32], ['Whimbrel', 0.24, 3], ['Black Turnstone', 0.1], ['Red-necked Phalarope', 0.2]];

describe('Shorebirds (research/birds/scolopacidae.md, charadriidae.md)', () => {
  const EDGE = HABITATS.beach.water!.from;
  /** Every time the bill goes into the mud: when, for how long, and how deep in bill lengths (`bill` long). */
  const thrusts = (rows: Row[], bill: number) => {
    const out: { t: number; seconds: number; deep: number; x: number }[] = [];
    rows.forEach((r, i) => {
      const deep = (Math.min(0, -0.3 * (r.bill[0] - EDGE)) - r.bill[1]) / bill;
      if (r.state !== 'ground' && r.state !== 'wading') return;
      if (deep <= 0.05) return;
      const last = out.at(-1);
      if (last && Math.abs(last.t + last.seconds - rows[i - 1].t) < 0.01) (last.seconds = r.t - last.t), (last.deep = Math.max(last.deep, deep));
      else out.push({ t: r.t, seconds: 0, deep, x: r.x });
    });
    return out;
  };
  /** How far the animal it is after gets away from the bird in the last `secs` before it is taken at `t`, not counting the grab itself. */
  const fled = (rows: Row[], t: number, secs: number) => {
    const p = rows.filter((r) => r.t > t - secs && r.t < t - 0.1 && r.prey);
    return p.length ? (p.at(-1)!.prey![0] - p[0].prey![0]) * p.at(-1)!.facing : 0;
  };
  const make = (name: string) => new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.beach));
  const billOf = (name: string) => ((b) => b.look.beakLength * 2 * b.headPoint().r)(make(name));

  for (const seed of SEEDS) {
    it(`Short-billed Dowitcher forage, seed ${seed}: about one thrust a second in one patch for half a minute, half quick jabs and half held in, then on to a new patch`, () => {
      const { rows, size, takes } = traceBehavior('Short-billed Dowitcher', 'beach', 'forage', seed);
      const all = thrusts(rows, billOf('Short-billed Dowitcher'));
      // The walk between the patches.
      const walk = rows.findIndex((r) => r.t > all[0].t + 5 && r.speed > size * 0.8);
      const first = all.filter((q) => q.t < rows[walk].t), second = all.filter((q) => q.t > rows[walk].t);
      const spent = first.at(-1)!.t - first[0].t;
      expect(spent, 'seconds in the first patch').toBeGreaterThan(20);
      expect(spent, 'seconds in the first patch').toBeLessThan(33);
      expect(span(rows.filter((r) => r.t >= first[0].t && r.t <= first.at(-1)!.t).map((r) => r.x)) / size, 'stays on the spot, body lengths').toBeLessThan(0.7);
      const rate = (60 * (first.length - 1)) / spent;
      expect(rate, 'thrusts a minute').toBeGreaterThan(36);
      expect(rate, 'thrusts a minute').toBeLessThan(80);
      const jabs = first.filter((q) => q.seconds < 0.5), held = first.filter((q) => q.seconds >= 0.5);
      expect(jabs.length / first.length).toBeGreaterThan(0.2);
      expect(held.length / first.length).toBeGreaterThan(0.2);
      expect(Math.max(...jabs.map((q) => q.deep)), 'jabs go less than half the bill in').toBeLessThan(0.52);
      // Now and then the bill meets the mud too soon to go a third of the way in.
      // The quiver: up and down about nine times a second while it is held in.
      const long = held.find((q) => q.seconds > 1)!;
      const dips = peaks(rows.filter((r) => r.t > long.t + 0.25 && r.t < long.t + long.seconds - 0.25), (r) => r.bill[1], 0.03).length;
      expect(dips / (long.seconds - 0.5), 'quivers, times a second').toBeGreaterThan(4);
      expect(held.filter((q) => q.deep > 0.3).length / held.length, 'probes a third of the bill or more').toBeGreaterThan(0.85);
      expect(second.length, 'and on in a new patch').toBeGreaterThanOrEqual(3);
      expect(Math.abs(second[0].x - first.at(-1)!.x) / size, 'a few steps on').toBeGreaterThan(0.3);
      expect(first.filter((q) => q.x > EDGE - 2.5).length, 'at or in the water').toBe(first.length);
      expect(takes.length, 'finds something').toBeGreaterThanOrEqual(2);
    });

    it(`Least Sandpiper forage, seed ${seed}: walks slowly head down up on the flats and picks from the surface; it only sometimes probes`, () => {
      const { rows, size, pecks, takes } = traceBehavior('Least Sandpiper', 'beach', 'forage', seed);
      expect(pecks.reduce((n, p) => n + p.n, 0), 'pecks').toBeGreaterThanOrEqual(8);
      expect(takes.length).toBeGreaterThanOrEqual(4);
      const at = rows.filter((r) => r.t > pecks[1].t && r.t < pecks.at(-1)!.t);
      expect(Math.max(...at.map((r) => r.speed)) / size, 'slowly, body lengths a second').toBeLessThan(1);
      expect(Math.max(...at.map((r) => r.head)), 'head down, walking too').toBeLessThan(-0.6);
      expect(Math.max(...at.map((r) => r.bill[0])), 'up from the water').toBeLessThan(EDGE - 1.5);
      expect(thrusts(at, billOf('Least Sandpiper')).filter((q) => q.deep > 0.2).length, 'only the surface').toBe(0);
    });

    it(`Western Sandpiper forage, seed ${seed}: probes the mud again and again at the edge and in the shallows, its head in the water at times`, () => {
      const { rows, size } = traceBehavior('Western Sandpiper', 'beach', 'forage', seed);
      const all = thrusts(rows, billOf('Western Sandpiper'));
      expect(all.length, 'thrusts').toBeGreaterThanOrEqual(15);
      expect(Math.min(...all.map((q) => q.x)), 'at the edge').toBeGreaterThan(EDGE - 10);
      const feeding = rows.filter((r) => r.t > all[0].t && r.t < all.at(-1)!.t);
      expect(feeding.filter((r) => r.speed > 1).length / 30, 'walking between, seconds').toBeGreaterThan(1);
      // The longest it stays put.
      let still = 0, most = 0;
      for (const r of feeding) most = Math.max(most, (still = r.speed < 0.1 ? still + 1 / 30 : 0));
      expect(most, 'constantly on the move').toBeLessThan(5);
      expect(size).toBeGreaterThan(0);
    });

    it(`Least Sandpiper wheel, seed ${seed}: zigzags away, calling, and comes down`, () => {
      const { rows } = traceBehavior('Least Sandpiper', 'beach', 'wheel', seed);
      const air = rows.filter((r) => r.state === 'air');
      const up = air.map((r, i) => Math.sign(r.y - (air[i - 1]?.y ?? r.y))).filter((s) => s).filter((s, i, all) => s !== all[i - 1]);
      expect(up.length, 'up, down, up, down, up').toBeGreaterThanOrEqual(5);
      expect(Math.abs(rows.at(-1)!.x - rows[0].x), 'down again a good way off').toBeGreaterThan(12);
      expect(rows.at(-1)!.state).toBe('ground');
    });

    it(`Least Sandpiper wheelTogether, seed ${seed}: the little flock circles over where it was and drops down close by`, () => {
      const { birds, size } = traceBehavior('Least Sandpiper', 'beach', 'wheelTogether', seed);
      expect(birds.length).toBeLessThan(12);
      const mid = (i: number) => birds.reduce((s, b) => s + b.rows.at(i)!.x, 0) / birds.length;
      expect(Math.abs(mid(-1) - mid(0)) / size, 'close to where it started, body lengths').toBeLessThan(1.5);
      for (const b of birds) {
        const turns = b.rows.filter((r, i) => i && r.state === 'air' && r.facing !== b.rows[i - 1].facing && b.rows[i - 1].state === 'air').length;
        expect(turns, 'this way and that').toBeGreaterThanOrEqual(3);
        expect(b.rows.at(-1)!.state).toBe('ground');
      }
    });

    it(`Western Sandpiper wheelTogether, seed ${seed}: springs up at once, turns together, lands bunched and scatters`, () => {
      const { birds, size } = traceBehavior('Western Sandpiper', 'beach', 'wheelTogether', seed);
      const lift = birds.map((b) => b.rows.find((r) => r.state === 'air')!.t);
      expect(span(lift), 'all at once').toBeLessThan(0.3);
      for (const b of birds) expect(b.rows.some((r) => r.bank > 0.9) && b.rows.some((r) => r.bank < -0.9), 'bellies, then backs').toBe(true);
      const down = birds.map((b) => b.rows.find((r, i) => i > 30 && r.state === 'ground')!);
      const wide = (xs: number[]) => span(xs) / size;
      expect(span(down.map((r) => r.t)), 'down within a moment').toBeLessThan(2);
      expect(wide(birds.map((b) => b.rows.at(-1)!.x)) / wide(down.map((r) => r.x)), 'spreads out from where it landed').toBeGreaterThan(1.2);
    });

    for (const name of ['Semipalmated Plover', 'Black-bellied Plover'])
      it(`${name} forage, seed ${seed}: runs a few steps, stops with its head up to look, then takes one thing`, () => {
        const { rows, size, takes } = traceBehavior(name, 'beach', 'forage', seed);
        expect(takes.length).toBeGreaterThanOrEqual(3);
        for (const t of takes) {
          const before = rows.filter((r) => r.t > t.t - 1 && r.t < t.t - 0.5);
          expect(Math.max(...before.map((r) => r.speed)), 'stands and looks').toBeLessThan(0.5);
          // The stop it trembles a foot at takes longer.
          if (name === 'Semipalmated Plover') expect(Math.max(...rows.filter((r) => r.t > t.t - 2.9 && r.t < t.t - 0.5).map((r) => r.pitch)), 'upright').toBeGreaterThan(0.5);
        }
        expect(Math.max(...rows.map((r) => r.speed)) / size, 'quick').toBeGreaterThan(1.8);
        const stir = rows.filter((r) => r.kick < -0.6 && r.speed < 0.1);
        if (name === 'Semipalmated Plover') {
          expect(stir.length / 30, 'trembles a foot, seconds').toBeGreaterThan(0.9);
          expect(peaks(stir, (r) => r.legUp, 0.15).length).toBeGreaterThanOrEqual(6);
        } else {
          expect(stir.length, 'no source for its feet').toBe(0);
          expect(thrusts(rows, billOf(name)).some((q) => q.deep > 0.2 && q.seconds > 0), 'probes once').toBe(true);
        }
      });

    for (const [name, most] of [['Western Sandpiper', 'stand'], ['Least Sandpiper', 'stand'], ['Dunlin', 'stand'], ['Short-billed Dowitcher', 'stand'], ['Semipalmated Plover', 'lie'], ['Black-bellied Plover', 'lie']] as const)
      it(`${name} roostTogether, seed ${seed}: asleep close together, ${most === 'stand' ? 'most on one leg with the bill tucked back' : 'most of them lying down'}, a few awake`, () => {
        const { birds, size } = traceBehavior(name, 'beach', 'roostTogether', seed);
        const slept = birds.map((b) => b.rows.filter((r) => r.eyeShut === 1));
        const awake = slept.filter((r) => !r.length).length;
        expect(awake, 'on watch').toBeGreaterThanOrEqual(1);
        expect(awake, 'on watch').toBeLessThanOrEqual(2);
        const lying = slept.filter((r) => r.length && r.every((q) => q.crouch > 0.9)).length, legs = slept.filter((r) => r.length && r.every((q) => q.legUp === 1)).length;
        expect(lying + legs + awake).toBe(birds.length);
        expect(most === 'stand' ? legs - lying : lying - legs).toBeGreaterThan(0);
        // Asleep, a sandpiper's head is turned back over its shoulder; a plover's is not (no source).
        const back = slept.filter((r) => r.length && r.filter((q) => Math.abs(q.headTurn) > 2.5).length > 0.9 * r.length).length;
        expect(back, 'with the bill in the back feathers').toBe(name.includes('Plover') ? 0 : birds.length - awake);
        const at = birds.map((b) => b.rows.find((r) => r.t >= 9)!);
        const xs = at.map((r) => r.x).sort((a, b) => a - b);
        const gaps = xs.slice(1).map((x, i) => (x - xs[i]) / size);
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(MIN_GAP - 0.01);
        expect(Math.max(...gaps), 'close together').toBeLessThan(1.1);
        expect(Math.max(...xs), 'above the water').toBeLessThan(EDGE - 2);
        if (name === 'Short-billed Dowitcher') expect(xs.reduce((a, b) => a + b) / xs.length, 'up by the dune grass').toBeLessThan(25);
      });
    it(`Red-necked Phalarope forage, seed ${seed}: spins about once a second on one spot, foreshortened as it comes round, pecking two or three times a turn`, () => {
      const { rows, size, takes } = traceBehavior('Red-necked Phalarope', 'beach', 'forage', seed);
      const spins = rows.filter((r) => r.yaw !== 0);
      const bouts = spins.reduce<Row[][]>((all, r) => (all.length && r.t - all.at(-1)!.at(-1)!.t < 0.3 ? all.at(-1)!.push(r) : all.push([r]), all), []);
      expect(bouts.length, 'bouts').toBe(2);
      for (const b of bouts) {
        const secs = b.at(-1)!.t - b[0].t;
        const flips = b.filter((r, i) => i && r.facing !== b[i - 1].facing);
        expect(flips.length / 2 / secs, 'turns a second').toBeGreaterThan(0.85);
        expect(flips.length / 2 / secs, 'turns a second').toBeLessThan(1.15);
        // Never a flip from side to side: end-on where it changes sides.
        for (const r of flips) expect(Math.abs(r.yaw), 'end-on').toBeGreaterThan(1.2);
        const pecks = takes.filter((q) => q.t >= b[0].t && q.t <= b.at(-1)!.t);
        expect(pecks.length / secs, 'pecks a turn').toBeGreaterThan(2);
        expect(pecks.length / secs, 'pecks a turn').toBeLessThan(3.3);
        for (const q of pecks) expect(q.y, 'at the surface').toBeLessThan(0.3);
        expect(span(b.map((r) => r.x)) / size, 'on one spot, body lengths').toBeLessThan(0.3);
        expect(b.every((r) => r.state === 'afloat')).toBe(true);
      }
    });

    it(`Whimbrel forage, seed ${seed}: walks far between single stabs, runs after two crabs, one caught on the mud and one in its burrow, and turns each in its bill`, () => {
      const { rows, size, takes } = traceBehavior('Whimbrel', 'beach', 'forage', seed);
      expect(takes.length).toBe(2);
      let burrows = 0;
      for (const { t } of takes) {
        const before = rows.filter((r) => r.t > t - 1.8 && r.t <= t);
        const crab = before.filter((r) => r.prey).map((r) => r.prey![0]);
        expect(crab.length / 30, 'sees it first, seconds').toBeGreaterThan(0.2);
        expect(fled(rows, t, 1.8), 'the crab makes off ahead of it').toBeGreaterThan(1);
        if (before.some((r) => r.prey && r.bill[1] < -0.5 && r.holes.some(([x]) => Math.abs(x - r.bill[0]) < 1))) burrows++;
        const held = rows.filter((r) => r.t > t && r.t < t + 7 && r.carry === 'crab');
        expect(span(held.map((r) => r.carryTurn)), 'turns it in the bill').toBeGreaterThan(1.8);
        expect(held.some((r) => r.chipsFalling > 0), 'legs break off').toBe(true);
      }
      expect(burrows, 'one of them out of its burrow').toBe(1);
      expect(rows.filter((r) => r.holes.length).at(-1)!.holes[0][2], 'the burrow closes, it does not vanish').toBeLessThan(0.3);
      // No source has it shake a crab.
      expect(rows.every((r) => r.shake === 0 && r.headTurn === 0)).toBe(true);
      expect(Math.max(...rows.map((r) => r.speed)) / size, 'runs, body lengths a second').toBeGreaterThan(1.4);
      expect(rows.filter((r) => r.stride !== 0).length / rows.length, 'much of it walking').toBeGreaterThan(0.1);
    });

    it(`Black Turnstone forage, seed ${seed}: flips weed for what is under it, then pries one shell off the rocks and hammers one open`, () => {
      const { rows, takes } = traceBehavior('Black Turnstone', 'beach', 'forage', seed);
      const got = takes.map((q) => rows.find((r) => r.t >= q.t && r.carry)!.carry);
      expect(got.filter((c) => c === 'insect').length, 'from under the weed').toBeGreaterThanOrEqual(3);
      expect(got.filter((c) => c === 'meat').length, 'off the rocks').toBe(2);
      // The bill goes down under the weed and is jerked up, bits flying, before each.
      for (const { t } of takes.filter((_, i) => got[i] === 'insect')) {
        const at = rows.filter((r) => r.t > t - 1 && r.t < t);
        const under = at.findIndex((r) => r.head < -1);
        const up = at.findIndex((r, i) => i > under && r.head > -0.3);
        expect(under, `${t}: the bill down under the weed`).toBeGreaterThanOrEqual(0);
        expect(up > under && at[up].t - at[under].t, `${t}: and jerked up, seconds`).toBeLessThan(0.25);
        expect(up, `${t}: jerked up`).toBeGreaterThan(under);
        expect(at.slice(up).some((r) => r.dust[0] > 0), 'bits of it fly').toBe(true);
      }
      const shells = takes.filter((_, i) => got[i] === 'meat').map((q) => {
        const at = rows.filter((r) => r.t > q.t - 3.8 && r.t < q.t);
        return { x: q.x, blows: peaks(at, (r) => r.head, 0.4).length };
      });
      for (const q of shells) expect(q.x > 41 && q.x < 52, 'on the rocks').toBe(true);
      expect(Math.max(...shells.map((q) => q.blows)), 'blows at the one it hammers').toBeGreaterThanOrEqual(8);
      expect(Math.min(...shells.map((q) => q.blows)), 'and none at the one it pries').toBeLessThanOrEqual(3);
    });

    it(`Greater Yellowlegs forage, seed ${seed}: wades slowly, dashes after a fish, and turns it head first to swallow`, () => {
      const { rows, size, takes } = traceBehavior('Greater Yellowlegs', 'beach', 'forage', seed);
      const fish = takes.filter((q) => rows.filter((r) => r.t > q.t && r.t < q.t + 1).every((r) => r.carry === 'fish'));
      expect(fish.length, 'fish').toBe(2);
      expect(Math.max(...fish.map((q) => fled(rows, q.t, 2))), 'a fish makes off ahead of it').toBeGreaterThan(0.5);
      let dash = 0;
      for (const { t } of fish) {
        const run = rows.filter((r) => r.t > t - 1.2 && r.t < t && r.state === 'wading');
        expect(run.length, 'in the water').toBeGreaterThan(10);
        dash = Math.max(dash, ...run.map((r) => r.speed / size));
        const eaten = rows.filter((r) => r.t > t && r.t < t + 5);
        expect(Math.max(...eaten.map((r) => r.carryTurn)), 'turned head first').toBeGreaterThan(1.2);
        const last = eaten.filter((r) => r.swallow > 0);
        expect(last.length / 30, 'goes down in gulps, seconds').toBeGreaterThan(0.5);
      }
      const wading = rows.filter((r) => r.state === 'wading' && r.speed > 0.2);
      expect(wading.filter((r) => r.speed / size < 0.4).length / 30, 'slowly, seconds').toBeGreaterThan(0.3);
      expect(dash, 'the dash, body lengths a second').toBeGreaterThan(1.8);
    });

    it(`Greater Yellowlegs bob, seed ${seed}: dips the front of the body again and again while calling`, () => {
      const { rows } = traceBehavior('Greater Yellowlegs', 'beach', 'bob', seed);
      const bobs = peaks(rows, (r) => r.crouch, 0.2);
      expect(bobs.length).toBeGreaterThanOrEqual(5);
      expect(rows.some((r) => r.speech !== null && r.crouch > 0.2), 'calling').toBe(true);
    });

    it(`Wilson’s Snipe forage, seed ${seed}: works slowly along, its bill straight down in the ground again and again, half of it or more`, () => {
      const { rows, takes, size } = traceBehavior('Wilson’s Snipe', 'beach', 'forage', seed);
      const all = thrusts(rows, billOf('Wilson’s Snipe'));
      expect(all.length, 'thrusts').toBeGreaterThanOrEqual(18);
      expect(all.filter((q) => q.deep > 0.4).length / all.length, 'deep').toBeGreaterThan(0.8);
      const mid = rows.filter((r) => r.t > all[2].t && r.t < all[4].t);
      expect(mid.length / 30 / 2, 'seconds a thrust').toBeLessThan(0.5);
      expect(Math.max(...rows.map((r) => r.speed)) / size, 'slowly').toBeLessThan(0.8);
      expect(takes.length).toBe(3);
      expect(rows.every((r) => !r.carry || r.carry === 'worm'), 'worms, no crabs').toBe(true);
      expect(rows.at(-1)!.x, 'above the water').toBeLessThan(EDGE - 2);
    });

    it(`Wilson’s Snipe flush, seed ${seed}: crouches motionless, then zigzags away low, calling`, () => {
      const { rows, size } = traceBehavior('Wilson’s Snipe', 'beach', 'flush', seed);
      const up = rows.findIndex((r) => r.state === 'air');
      const still = rows.slice(0, up).filter((r) => r.crouch > 0.4 && r.speed === 0);
      expect(still.length / 30, 'motionless, seconds').toBeGreaterThan(0.9);
      const air = rows.filter((r) => r.state === 'air');
      const bends = air.map((r, i) => Math.sign(r.y - (air[i - 1]?.y ?? r.y))).filter((q) => q).filter((q, i, all) => q !== all[i - 1]);
      expect(bends.length).toBeGreaterThanOrEqual(5);
      expect(air.some((r) => r.speech), 'calls').toBe(true);
      expect(Math.max(...air.map((r) => r.alt)) / size, 'low, body lengths').toBeLessThan(1.5);
      expect(Math.abs(rows.at(-1)!.x - rows[0].x) / size, 'away, and not back').toBeGreaterThan(2);
    });

    for (const [name, rocks] of [['Whimbrel', 0], ['Black Turnstone', 4], ['Greater Yellowlegs', 2]] as const)
      it(`${name} roostTogether, seed ${seed}: asleep ${rocks ? 'on the rocks' : 'close together on the sand'}, the bill tucked back, on one leg or squatting, with a bird on guard`, () => {
        const { birds, size } = traceBehavior(name, 'beach', 'roostTogether', seed);
        const slept = birds.map((b) => b.rows.filter((r) => r.eyeShut === 1));
        const awake = slept.filter((r) => !r.length).length;
        expect(awake, 'on guard').toBeGreaterThanOrEqual(1);
        expect(awake, 'on guard').toBeLessThanOrEqual(2);
        expect(slept.filter((r) => r.length && r.every((q) => q.legUp === 1)).length, 'on one leg').toBeGreaterThanOrEqual(1);
        expect(slept.every((r) => r.every((q) => q.crouch > 0.9 || q.legUp === 1)), 'or squatting').toBe(true);
        expect(slept.filter((r) => r.length && r.filter((q) => Math.abs(q.headTurn) > 2.5).length > 0.9 * r.length).length, 'bill tucked back').toBe(birds.length - awake);
        const at = birds.map((b) => b.rows.find((r) => r.t >= 9)!);
        expect(at.filter((r) => r.y > 0.3).length, 'up on the rocks').toBeGreaterThanOrEqual(rocks);
        if (!rocks) expect(at.every((r) => r.y === 0)).toBe(true);
        const xs = at.map((r) => r.x).sort((a, b) => a - b);
        const gaps = xs.slice(1).map((x, i) => (x - xs[i]) / size);
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(MIN_GAP - 0.01);
        expect(Math.max(...gaps), 'close together').toBeLessThan(1.1);
        // Black on black, they ran together: those on the sand stand in two rows.
        const sand = at.filter((r) => r.y === 0);
        if (name === 'Black Turnstone') sand.forEach((p, i) => sand.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.depth - q.depth) / size, 'apart on the sand').toBeGreaterThan(0.5)));
      });
  }

  it('Greater Yellowlegs forage: sometimes walks along swinging its bill from side to side in the water', () => {
    let runs = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const swing = traceBehavior('Greater Yellowlegs', 'beach', 'forage', seed).rows.filter((r) => r.state === 'wading' && r.bill[1] < 0.1 && Math.abs(r.headTurn) > 0.5);
      if (swing.some((r) => r.headTurn > 0) && swing.some((r) => r.headTurn < 0)) runs++;
    }
    expect(runs, 'of 100 runs').toBeGreaterThan(15);
    expect(runs, 'of 100 runs').toBeLessThan(65);
  });

  it('Wilson’s Snipe forage: often swallows a worm with its bill still in the ground', () => {
    let below = 0, all = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const { rows, takes } = traceBehavior('Wilson’s Snipe', 'beach', 'forage', seed);
      for (const q of takes) all++, (below += +(q.y < -0.5 && !rows.find((r) => r.t > q.t)?.carry));
    }
    expect(below / all).toBeGreaterThan(0.4);
    expect(below / all, 'not always').toBeLessThan(0.85);
  });

  it('Whimbrel forage: most of its stabs find nothing: about 4 pecks, 4 jabs and 2 probes in 10 (Dann 1993); as a rule it rinses the crab in the water', () => {
    let pecks = 0, jabs = 0, probes = 0, rinsed = 0;
    const bill = billOf('Whimbrel');
    for (let seed = 1; seed <= 100; seed++) {
      const { rows, pecks: p, takes } = traceBehavior('Whimbrel', 'beach', 'forage', seed);
      pecks += p.length;
      // Not the two crabs.
      for (const q of thrusts(rows, bill)) if (q.deep > 0.12 && !takes.some((k) => Math.abs(k.t - q.t - q.seconds) < 1)) q.deep > 0.5 ? probes++ : jabs++;
      if (rows.some((r) => r.carry === 'crab' && r.bill[0] > EDGE && r.bill[1] < 0)) rinsed++;
    }
    const all = pecks + jabs + probes;
    expect(all, 'in 100 runs').toBeGreaterThan(250);
    expect(pecks / all).toBeGreaterThan(0.3);
    expect(pecks / all).toBeLessThan(0.48);
    expect(jabs / all).toBeGreaterThan(0.28);
    expect(probes / all).toBeGreaterThan(0.13);
    expect(probes / all).toBeLessThan(0.33);
    // 100 of 100; 50 or fewer when it rinsed one crab in four.
    expect(rinsed, 'rinses one, of 100 runs').toBeGreaterThan(80);
  });

  it('Whimbrel forage, the whole flock at once: crabs are rinsed there too, as far as there is room at the water', () => {
    let crabs = 0, rinsed = 0;
    for (let seed = 1; seed <= 16; seed++)
      for (const { rows, takes } of traceFlock('Whimbrel', 'forage', seed).birds)
        for (const { t } of takes) {
          const held = rows.filter((r) => r.t > t && r.t < t + 9);
          const eaten = held.findIndex((r, i) => i > 0 && !r.carry && held[i - 1].carry);
          crabs++;
          if (held.slice(0, eaten < 0 ? undefined : eaten).some((r) => r.carry === 'crab' && r.bill[0] > EDGE && r.bill[1] < 0)) rinsed++;
        }
    expect(crabs, 'crabs').toBeGreaterThan(100);
    // 0.26; 0.09 when it rinsed one crab in four. A flock left to itself, with fewer hunting at a time, rinses over half.
    expect(rinsed / crabs, 'share rinsed').toBeGreaterThan(0.17);
  });

  it('marks of the larger waders and the phalarope: bills, stripes, white backs, and a phalarope hen brighter than her mate', () => {
    const look = (n: string) => make(n).look;
    expect(look('Whimbrel').beakBend, 'curved down').toBeGreaterThan(0.05);
    expect(look('Greater Yellowlegs').beakBend, 'a little up').toBeLessThan(0);
    expect(look('Greater Yellowlegs').tailBand, 'barred at the end of a white tail').toBeTruthy();
    expect(look('Black Turnstone').wingStripe && look('Black Turnstone').rump, 'black and white in flight').toBeTruthy();
    expect(look('Wilson’s Snipe').backStripes).toBeTruthy();
    const him = look('Red-necked Phalarope');
    const Phalarope = SPECIES.find((c) => c.taxon.common === 'Red-necked Phalarope')!;
    const her = new Phalarope(new World(HABITATS.beach), true, 'female').look;
    expect(him.wingStripe && her.wingStripe).toBeTruthy();
    expect([!!him.eyeLine, !!her.eyeLine], 'the white line is his').toEqual([true, false]);
    // How far the neck's red is from gray.
    const red = (c: string) => parseInt(c.slice(1, 3), 16) - parseInt(c.slice(5, 7), 16);
    expect(red(her.neck!), 'her neck the redder').toBeGreaterThan(red(him.neck!) + 30);
  });

  // Of 200 flocks standing about, a bird that took any place in reach stopped within MIN_GAP of another 59 to 100 times (25 rounds of 200).
  for (const [name, most] of [['Whimbrel', 50], ['Black Turnstone', 58]] as const)
    it(`${name}: goes to feed where there is room`, () => {
      let tight = 0;
      for (let seed = 1; seed <= 200; seed++)
        withRandom(seededRandom(seed * 7919), () => {
          const f = new Flock(make(name));
          f.grow();
          const bird = f.birds[0] as unknown as { size: number; perform(key: string): void; stopSpot(range: number, min: number): number; elbowRoom(x: number): number };
          for (const b of f.birds) b.pos = { x: 30 + Math.random() * 25, y: 0 };
          bird.perform('forage');
          if (bird.elbowRoom(bird.stopSpot(9, bird.size * 0.6)) < MIN_GAP) tight++;
        });
      expect(tight, 'of 200').toBeLessThan(most);
    });

  it('a snipe is seen alone, and has no roost', () => {
    const Snipe = SPECIES.find((c) => c.taxon.common === 'Wilson’s Snipe')!;
    expect(Flock.sizeOf(make('Wilson’s Snipe'))).toBe(1);
    expect(behaviorsOf(Snipe).some((b) => b.key === 'roostTogether')).toBe(false);
  });

  it('the rows of a flock run together at the water: no bird is drawn under it, flying or standing', () => {
    for (const seed of SEEDS)
      for (const name of ['Sanderling', 'Western Sandpiper'])
        for (const b of traceBehavior(name, 'beach', 'wheelTogether', seed).birds) for (const r of b.rows) if (r.x > EDGE) expect(r.depth, `${name} at ${r.t} s`).toBeLessThanOrEqual(0);
  });

  it('Western Sandpiper forage: often with its head in the water', () => {
    const bird = make('Western Sandpiper');
    let runs = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { rows } = traceBehavior('Western Sandpiper', 'beach', 'forage', seed);
      const under = rows.some((r) => {
        if (r.x < EDGE || r.state === 'air') return false;
        bird.pos = { x: r.x, y: r.y };
        Object.assign(bird.pose, { neck: r.neck, neckExt: r.neckExt, head: r.head, pitch: r.pitch, crouch: r.crouch, facing: r.facing });
        return bird.headPoint().y < 0;
      });
      if (under) runs++;
    }
    expect(runs, 'of 20 runs').toBeGreaterThanOrEqual(15);
  });

  it('Least Sandpiper forage: only sometimes probes', () => {
    let runs = 0;
    for (let seed = 1; seed <= 100; seed++) if (thrusts(traceBehavior('Least Sandpiper', 'beach', 'forage', seed).rows, billOf('Least Sandpiper')).some((q) => q.deep > 0.2)) runs++;
    expect(runs, 'of 100 runs').toBeGreaterThan(10);
    expect(runs, 'of 100 runs').toBeLessThan(42);
  });

  for (const name of ['Western Sandpiper', 'Short-billed Dowitcher'])
    it(`${name} forage: the animal it finds in the shallows is on the bottom, where its bill goes in`, () => {
      let shown = 0;
      for (let seed = 1; seed <= 10; seed++)
        withRandom(seededRandom(seed), () => {
          const bird = make(name);
          bird.perform('forage');
          for (let i = 0; i < 30 * 60 && bird.current; i++) {
            bird.world.step(1 / 30);
            bird.update(1 / 30);
            const q = bird.world.prey;
            if (!q || q.x < EDGE + 0.3 || !bird.onGround || bird.pose.stride) continue;
            shown++;
            expect(q.y - bird.world.floorY(q.x), `seed ${seed}, up from the bottom`).toBeLessThan(0.45);
            expect(Math.abs(q.x - bird.billTip().x), `seed ${seed}, from the bill`).toBeLessThan(1.2);
          }
        });
      expect(shown, 'frames it shows').toBeGreaterThan(30);
    });

  // They feed on the upper flats, and a peek may be nearer the water: the animal used to vanish as the bird came for it.
  for (const name of ['Least Sandpiper'])
    it(`${name} forage: an animal it goes for below where it feeds stays put until it is taken`, () => {
      let lost = 0, took = 0;
      for (let seed = 1; seed <= 60; seed++)
        withRandom(seededRandom(seed), () => {
          const bird = make(name);
          const { world } = bird;
          bird.update(1 / 30);
          world.peek = { kind: 'sandCritters', x: 52 + Math.random() * 6, y: 0, t: 1, seconds: 2 };
          const spot = peekSpot(world.peek, world.habitat).x;
          let taken = false, picked = false;
          world.eat = () => void (taken = true);
          bird.perform('forage');
          for (let i = 0; i < 30 * 30 && !taken && bird.current; i++) {
            world.step(1 / 30);
            bird.update(1 / 30);
            if (taken) break;
            if (world.prey && !picked && Math.abs(world.prey.x - spot) > 2) return;
            if (picked && !world.prey) return void lost++;
            picked ||= !!world.prey;
          }
          if (taken) took++;
        });
      expect(lost, 'vanished on the way').toBe(0);
      expect(took, 'taken').toBeGreaterThan(15);
    });

  it('Wilson’s Snipe forage: a worm it saw on the surface stays where it is until the bill comes down on it', () => {
    let far = 0, took = 0;
    for (let seed = 1; seed <= 60; seed++)
      withRandom(seededRandom(seed), () => {
        const bird = make('Wilson’s Snipe');
        const { world } = bird;
        bird.update(1 / 30);
        world.peek = { kind: 'worms', x: 46 + Math.random() * 7, y: 0, t: 1, seconds: 2 };
        const spot = peekSpot(world.peek, world.habitat).x;
        let last: { x: number; y: number } | null = null, taken = false;
        world.eat = () => void (taken = true);
        bird.perform('forage');
        for (let i = 0; i < 30 * 30 && !taken && bird.current; i++) {
          world.step(1 / 30);
          bird.update(1 / 30);
          const q = world.prey;
          if (q && last) far = Math.max(far, Math.hypot(q.x - last.x, q.y - last.y));
          last = q && { x: q.x, y: q.y };
        }
        if (taken && Math.abs(bird.billTip().x - spot) < 1) took++;
      });
    expect(took, 'takes the one it saw, of 60 runs').toBeGreaterThan(55);
    expect(far, 'the most it moves in a frame').toBeLessThan(0.8);
  });

  it('marks in flight and on the ground: wing stripes and tail sides of the peeps, the dowitcher’s white back, the Black-bellied Plover’s wing pits, the Semipalmated’s bill', () => {
    const look = (n: string) => make(n).look;
    for (const n of ['Western Sandpiper', 'Least Sandpiper']) expect(look(n).wingStripe && look(n).tailEdge, n).toBeTruthy();
    expect(look('Short-billed Dowitcher').rump && look('Short-billed Dowitcher').wingEdge).toBeTruthy();
    expect(look('Black-bellied Plover').wingPit && look('Black-bellied Plover').rump).toBeTruthy();
    expect(look('Semipalmated Plover').beakBands).toHaveLength(1);
    expect(make('Black-bellied Plover').flight.flapRate, 'four beats a second (Bent 1929)').toBe(4);
  });

  // Feeding on one line, a bird stood within MIN_GAP of another 52 to 77% of the time it fed.
  for (const [name, most, flocks = 1] of CROWDED)
    it(`${name}: a feeding flock keeps apart, and every run of feeding ends with a bite`, () => {
      let near = 0, all = 0, runs = 0, dry = 0;
      for (const seed of SEEDS.flatMap((s) => Array.from({ length: flocks }, (_, k) => s + 1000 * k)))
        withRandom(seededRandom(seed * 7919), () => {
          const f = new Flock(make(name));
          f.grow();
          const was = new Map<Bird, string | null>(), had = new Map<Bird, number>();
          for (let i = 0; i < 30 * 480; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              if (was.get(b) === 'forage' && b.current !== 'forage') runs++, (dry += +(had.get(b) === b.taken));
              if (b.current !== was.get(b)) had.set(b, b.taken);
              was.set(b, b.current);
              if (i % 5 || b.airborne || b.current !== 'forage') continue;
              all++;
              if (f.birds.some((o) => o !== b && !o.airborne && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y, o.depth - b.depth) < MIN_GAP * b.size)) near++;
            }
          }
        });
      expect(runs).toBeGreaterThan(3);
      expect(dry, 'runs without a bite').toBeLessThanOrEqual(1);
      expect(near / all, 'share of its feeding within MIN_GAP of another').toBeLessThan(most);
    });
});

describe('American Pipit (research/birds/motacillidae.md)', () => {
  const PIPIT = 'American Pipit';
  /** Tail pumps in these rows: the tail goes from below its rest to above it (rest is level, 0). */
  const pumps = (rows: Row[]) => {
    let down = false;
    let n = 0;
    for (const r of rows) {
      if (r.tailAngle < -0.15) down = true;
      else if (down && r.tailAngle > 0.15) (down = false), n++;
    }
    return n;
  };
  /** Its flush: its last flight, from the row it leaves the ground to the one it lands on. */
  const flushOf = (rows: Row[]) => {
    const top = rows.map((r) => r.state).lastIndexOf('air');
    let up = top;
    while (rows[up - 1].state === 'air') up--;
    let down = top;
    while (rows[down].state === 'air') down++;
    return { up, down };
  };
  /** Up calling, round in a circle and down in steps to where it rose. */
  const flushes = (rows: Row[], who: string, levels: number) => {
    const { up, down } = flushOf(rows);
    const air = rows.slice(up, down);
    expect(rows.slice(up - 15, up).some((r) => r.beakOpen > 0.9), `${who} calls just before it takes wing`).toBe(true);
    expect(air.slice(0, 15).some((r) => r.tailFan > 0.9 && r.pitch > 0.5), `${who} springs up with its tail spread`).toBe(true);
    expect(Math.abs(rows[down].x - rows[up - 1].x), `${who} lands near where it rose`).toBeLessThan(3);
    // Round and round: it turns over in the air, high up, at least three times (half a circle each).
    const high = air.filter((r) => r.y > 8);
    expect(high.filter((r, i) => i > 0 && r.facing !== high[i - 1].facing).length, `${who} circles`).toBeGreaterThanOrEqual(3);
    // Down in steps: after the circle, level stretches (falling under 4 units a second) between steep drops (over 8).
    const last = air.map((r) => r.y > 11).lastIndexOf(true);
    let steps = 0;
    let dropping = false;
    for (let i = last + 1; i < air.length; i++) {
      const vy = (air[i].y - air[i - 1].y) * 30;
      if (vy < -8) dropping = true;
      else if (vy > -4 && dropping && air[i].y > 1.5) (dropping = false), steps++;
    }
    expect(steps, `${who} levels off on the way down`).toBeGreaterThanOrEqual(levels);
    return air;
  };

  for (const seed of SEEDS) {
    it(`forage, seed ${seed}: walks nodding, the tail wagging down and up almost without pause walking and standing, pecks up insects, and runs at one`, () => {
      const { rows, size, pecks } = traceBehavior(PIPIT, 'yard', 'forage', seed);
      const ground = rows.filter((r) => r.state === 'ground');
      expect(ground.every((r) => r.y < 0.05), 'never hops').toBe(true);
      const walking = ground.filter((r) => r.speed > 1);
      const standing = ground.filter((r) => r.speed < 0.1);
      expect(pumps(walking) / (walking.length / 30), 'pumps a second, walking').toBeGreaterThan(1.2);
      expect(pumps(standing) / (standing.length / 30), 'pumps a second, standing').toBeGreaterThan(1.2);
      let still = 0;
      let longest = 0;
      for (const r of ground) longest = Math.max(longest, (still = Math.abs(r.tailAngle) < 0.05 ? still + 1 : 0));
      expect(longest / 30, 'longest pause of the tail, seconds').toBeLessThan(0.6);
      const thrust = walking.map((r) => r.headThrust);
      expect(Math.max(...thrust) - Math.min(...thrust), 'nods as it walks').toBeGreaterThan(0.7);
      expect(pecks.length).toBe(4);
      expect(new Set(rows.filter((r) => r.carry === 'insect').map((r) => r.x)).size, 'insects in the bill').toBeGreaterThan(0);
      // A run of a body length or more, much faster than its walk, ending in a peck.
      const run = ground.filter((r) => r.speed > 12 && r.t > pecks[0].t);
      expect(Math.abs(run.at(-1)!.x - run[0].x), 'runs').toBeGreaterThan(size);
      expect(pecks.some((p) => p.t > run.at(-1)!.t - 0.1 && p.t < run.at(-1)!.t + 0.5), 'and strikes').toBe(true);
      // At an insect that shows ahead of it before it starts, and stays where it is until the bill comes down on it.
      const before = ground.filter((r) => r.t > run[0].t - 0.3 && r.t <= run.at(-1)!.t);
      expect(before.every((r) => r.prey && Math.abs(r.prey[0] - before[0].prey![0]) < 0.25), 'the insect shows from before the run').toBe(true);
      expect((before[0].prey![0] - before[0].x) * run[0].facing, 'ahead of it').toBeGreaterThan(size);
    });

    it(`flushCalling, seed ${seed}: calls, springs up with its white-edged tail spread, bounds off, circles, and comes down in steps to where it rose`, () => {
      const { rows } = traceBehavior(PIPIT, 'yard', 'flushCalling', seed);
      const air = flushes(rows, 'the pipit', 2);
      expect(SPECIES.find((c) => c.taxon.common === PIPIT)!.look!.tailEdge).toBe('#f4f1ea');
      // Bouncing: up on beating wings, down with them shut, a third of a body length or more each time.
      const high = air.filter((r) => r.y > 11);
      const bounces = high.filter((r, i) => i > 4 && i < high.length - 5 && r.wings === 'folded' && high[i - 1].wings === 'open');
      expect(bounces.length, 'bounds').toBeGreaterThanOrEqual(4);
      expect(peaks(high, (r) => r.y, 1.5).length, 'rises and falls').toBeGreaterThanOrEqual(4);
    });

    it(`feedTogether, seed ${seed}: the flock walks across the field wagging and feeding, then flies up calling, circles and lands where it rose`, () => {
      const { birds, size } = traceBehavior(PIPIT, 'yard', 'feedTogether', seed);
      expect(birds.length).toBe(15);
      const ways = birds.map(({ rows, pecks, takes }, i) => {
        const { up } = flushOf(rows);
        let land = up - 1;
        while (land > 0 && rows[land - 1].state === 'ground') land--;
        const feed = rows.slice(land, up);
        expect(pumps(feed) / (feed.length / 30), `bird ${i} pumps a second`).toBeGreaterThan(1.2);
        expect(pecks.length, `bird ${i} pecks`).toBeGreaterThanOrEqual(3);
        // Each has an insect of its own: drawn as the bill comes down, at nearly every take.
        const seen = takes.filter((k) => rows.some((r) => r.prey && r.t > k.t - 0.4 && r.t < k.t && Math.abs(r.prey[0] - k.x) < size * 0.3));
        expect(seen.length / takes.length, `bird ${i}'s takes with an insect drawn`).toBeGreaterThan(0.9);
        expect(rows.some((r) => r.prey && r.carry), `bird ${i}'s insect is gone from the ground once it is in the bill`).toBe(false);
        const way = rows[up - 1].x - feed[0].x;
        expect(Math.abs(way), `bird ${i} walks across`).toBeGreaterThan(size * 1.5);
        flushes(rows, `bird ${i}`, 1);
        return Math.sign(way);
      });
      expect(new Set(ways).size, 'all one way').toBe(1);
      const ups = birds.map((b) => b.rows[flushOf(b.rows).up].t);
      // Three deep on the field, and no two read as one: once they are all down, no two birds are drawn
      // less than MIN_GAP apart, all but a moment of the time.
      const down = Math.max(...birds.map((b) => { let i = flushOf(b.rows).up - 1; while (i > 0 && b.rows[i - 1].state === 'ground') i--; return b.rows[i].t; }));
      let stacked = 0;
      let all = 0;
      birds[0].rows.forEach((r, i) => {
        if (r.t < down || r.t > Math.min(...ups)) return;
        for (const [k, a] of birds.entries())
          for (const b of birds.slice(k + 1)) {
            const [p, q] = [a.rows[i], b.rows[i]];
            all++;
            if (Math.hypot(p.x - q.x, p.depth - q.depth) < MIN_GAP * size) stacked++;
          }
      });
      expect(all).toBeGreaterThan(0);
      expect(stacked / all, 'share of pairs that read as one').toBeLessThan(0.002);
      expect(Math.max(...ups) - Math.min(...ups), 'up within a moment of each other, seconds').toBeLessThan(2.5);
      const at = birds.map((b) => b.rows.at(-1)!.x).sort((a, b) => a - b);
      expect(Math.min(...at.slice(1).map((x, i) => x - at[i])), 'room between them').toBeGreaterThanOrEqual(MIN_GAP * size);
    });
  }
});

describe('European Starling (research/birds/sturnidae.md)', () => {
  const STARLING = 'European Starling';
  /** Each probe: the rows with the bill in the ground, from going in to coming out. */
  const probes = (rows: Row[]) => {
    const out: Row[][] = [];
    rows.forEach((r, i) => {
      if (r.state !== 'ground' || r.bill[1] > -0.1) return;
      if (i && rows[i - 1].state === 'ground' && rows[i - 1].bill[1] <= -0.1) out.at(-1)?.push(r);
      else out.push([r]);
    });
    return out;
  };
  /** In shut, opened there in a hole that widens, and only then the food shows, in the hole. */
  const pries = (probe: Row[], who: string, alone = true) => {
    const open = probe.findIndex((r) => r.beakOpen > 0.05);
    expect(probe.slice(0, open).length, `${who}: in with the bill shut, frames`).toBeGreaterThanOrEqual(3);
    const shut = probe.slice(0, open);
    const wide = probe.findIndex((r) => r.beakOpen > 0.95);
    expect(wide, `${who}: opens it in the ground`).toBeGreaterThan(open);
    const holes = (r: Row) => r.holes.filter((h) => Math.abs(h[0] - r.bill[0]) < 0.6 && h[1] < 0).map((h) => h[2]);
    // In a flock a neighbour's hole, in another row, may be at the same x.
    if (alone) expect(Math.max(0, ...holes(shut.at(-2)!)), `${who}: no hole while the bill is shut`).toBeLessThan(0.1);
    expect(Math.max(...holes(probe[wide])), `${who}: opening it makes one`).toBeGreaterThan(0.6);
    expect(Math.max(...probe.map((r) => r.beakOpen)), `${who}: wide open`).toBeGreaterThan(1.5);
    expect(shut.every((r) => !r.prey), `${who}: no food in view before it opens`).toBe(true);
    const seen = probe.slice(wide).filter((r) => r.prey && Math.abs(r.prey[0] - r.bill[0]) < 0.5 && r.prey[1] < 0 && r.beakOpen > 0.9);
    expect(seen.length / 30, `${who}: looks into the hole at it, seconds`).toBeGreaterThan(0.2);
    expect(Math.max(...seen.map((r) => r.headTilt)), `${who}: the head tipped to look`).toBeGreaterThan(0.5);
  };

  for (const seed of SEEDS) {
    for (const scene of ['yard', 'beach'] as const)
      it(`forage (${scene}), seed ${seed}: walks, often fast, and pries: the bill in shut, opened in the ground, food in the hole`, () => {
        const { rows, takes, size } = traceBehavior(STARLING, scene, 'forage', seed);
        const all = probes(rows);
        expect(all.length).toBe(3);
        all.forEach((p, i) => pries(p, `probe ${i}`));
        expect(takes.length).toBe(3);
        // Each is swallowed standing, the head back, not carried off on the walk.
        const gulps = rows.filter((r, i) => i && !r.carry && rows[i - 1].carry);
        expect(gulps.length, 'swallows').toBe(3);
        expect(gulps.every((r) => r.head > 0.2 && !r.stride), 'head back, standing').toBe(true);
        const ground = rows.filter((r) => r.state === 'ground');
        expect(ground.every((r) => r.y < 0.05), 'never hops').toBe(true);
        const fast = ground.filter((r) => r.speed > size * 1.5 && r.stride);
        expect(fast.length / 30, 'walks fast, over 1.5 body lengths a second, seconds').toBeGreaterThan(scene === 'yard' ? 0.7 : 0.2);
      });

    it(`rollFeed, seed ${seed}: the flock moves across the grass probing, birds at the back overtaking the leaders, one way`, () => {
      const { birds, size } = traceBehavior(STARLING, 'yard', 'rollFeed', seed);
      expect(birds.length).toBe(15);
      birds.forEach((b, k) => {
        const all = probes(b.rows);
        expect(all.length, `bird ${k} probes`).toBeGreaterThanOrEqual(2);
        pries(all[1], `bird ${k}`, false);
        // A few steps on between probes, or over the flock: a new hole each time.
        const at = all.map((p) => p[0].x);
        for (let i = 1; i < at.length; i++) expect(Math.abs(at[i] - at[i - 1]), `bird ${k} probe ${i}: moved on`).toBeGreaterThan(size * 0.08);
      });
      // From when the last bird has come down out of the trees.
      const rows0 = birds[0].rows;
      // (they set off within 1.4 s; one that stood in its place already has no such flight).
      const arrive = birds.map((b) => {
        const off = b.rows.findIndex((r) => r.state === 'air');
        return b.rows[off].t < 1.4 ? b.rows.findIndex((r, i) => i > off && r.state === 'ground') : 0;
      });
      const at = Math.max(...arrive);
      const last = rows0.length - 1;
      const ends = [Math.min, Math.max].map((f) => (i: number) => f(...birds.map((b) => b.rows[i].x)));
      const mean = (i: number) => birds.reduce((s, b) => s + b.rows[i].x, 0) / birds.length;
      const dir = Math.sign(mean(last) - mean(at));
      expect(Math.abs(mean(last) - mean(at)) / size, 'the whole flock moves on, body lengths').toBeGreaterThan(2);
      for (const end of ends) expect(((end(last) - end(at)) * dir) / size, 'back and front both').toBeGreaterThan(1.5);
      const over = new Set<number>();
      let first = Infinity;
      birds.forEach((b, k) => {
        b.rows.forEach((r, i) => {
          if (i <= arrive[k] || r.state !== 'air' || b.rows[i - 1].state === 'air') return;
          const end = b.rows.findIndex((q, j) => j > i && q.state !== 'air');
          const xs = (j: number) => birds.filter((o, m) => m !== k && o.rows[j].state === 'ground').map((o) => o.rows[j].x * dir);
          // Birds walk on while they wait their turn, so now and then one is a step behind it.
          expect(xs(i).filter((x) => x < r.x * dir - size * 0.15).length, `bird ${k} at ${r.t} s goes from the back`).toBeLessThanOrEqual(3);
          // In front of all that were feeding when it took off (another on its way over may come down ahead), give or take a step: over 0.3 body lengths short in 3 runs of 100, over 0.5 in none of 600.
          const feeding = birds.filter((o, m) => m !== k && [i, end].every((j) => o.rows[j].state === 'ground')).map((o) => o.rows[end].x * dir);
          expect(b.rows[end].x * dir, `bird ${k} lands in front at ${b.rows[end].t} s`).toBeGreaterThan(Math.max(...feeding) - size * 0.5);
          over.add(k);
          first = Math.min(first, r.t);
        });
      });
      expect(over.size, 'birds that overtake, of 15').toBeGreaterThanOrEqual(11);
      expect(first - rows0[at].t, 'from the start, seconds after the last is down').toBeLessThan(1);
      // To the end: in every half second of the last three, some of them are walking or have the bill in the ground.
      for (let k = 0; k < 6; k++) {
        const busy = birds.filter((b) => b.rows.slice(last - 15 * (k + 1), last - 15 * k).some((r) => r.stride || r.bill[1] < -0.1));
        expect(busy.length, `feeding on, ${(k + 1) / 2} s before the end`).toBeGreaterThanOrEqual(4);
      }
      const aloft = rows0.map((_, i) => (i > at ? birds.filter((b) => b.rows[i].state === 'air').length : 0));
      expect(Math.max(...aloft), 'several over at once').toBeGreaterThanOrEqual(2);
      const back = birds.flatMap((b) => b.rows.slice(at).filter((r, i, a) => i && r.state === 'ground' && a[i - 1].state === 'ground' && (r.x - a[i - 1].x) * dir < -0.05));
      expect(back.length, 'steps back the other way').toBe(0);
      // Three deep on the lawn (depth): never two drawn as one, all but a moment of the time.
      let [close, seen] = [0, 0];
      for (let i = at; i <= last; i++) {
        const g = birds.map((b) => b.rows[i]).filter((r) => r.state === 'ground');
        g.forEach((p, a) => g.slice(0, a).forEach((q) => (seen++, Math.hypot(p.x - q.x, p.depth - q.depth) < size * MIN_GAP - 0.02 && close++)));
      }
      expect(close / seen, 'share of pairs closer than MIN_GAP').toBeLessThan(0.003);
    });

    for (const scene of ['yard', 'beach'] as const)
      it(`murmurate (${scene}), seed ${seed}: one cloud wheels, tilts, stretches and bunches up, then all drop into one tree`, () => {
        const { birds, size } = traceBehavior(STARLING, scene, 'murmurate', seed);
        expect(birds.length).toBe(15);
        // The cloud: every bird up, from the first turn to the first bird coming down to the roost.
        const n = birds[0].rows.length;
        const up = [...Array(n).keys()].filter((i) => birds.every((b) => b.rows[i].state === 'air' && b.rows[i].y > 20));
        expect(up.length / 30, 'seconds in the air together').toBeGreaterThan(6);
        const shape = up.map((i) => {
          const q = birds.map((b) => b.rows[i]);
          const [mx, my] = [q.reduce((s, r) => s + r.x, 0) / q.length, q.reduce((s, r) => s + r.y, 0) / q.length];
          const sum = (f: (r: Row) => number) => q.reduce((s, r) => s + f(r), 0) / q.length;
          const xx = sum((r) => (r.x - mx) ** 2);
          return { wide: Math.sqrt(xx), tilt: sum((r) => (r.x - mx) * (r.y - my)) / xx, far: Math.max(...q.map((r) => Math.hypot(r.x - mx, r.y - my))) };
        });
        expect(Math.max(...shape.filter((_, k) => up[k] > 75).map((s) => s.far)), 'one cloud once gathered (2.5 s), no bird far off').toBeLessThan(size * 4);
        expect(Math.max(...shape.map((s) => s.wide)) / Math.min(...shape.map((s) => s.wide)), 'stretches and bunches up').toBeGreaterThan(1.5);
        expect(Math.max(...shape.map((s) => s.tilt)), 'tilts one way').toBeGreaterThan(0.1);
        expect(Math.min(...shape.map((s) => s.tilt)), 'and the other').toBeLessThan(-0.1);
        // Every bird makes the same turns, within a moment of the rest.
        const turns = birds.map((b) => up.filter((i) => i > up[0] && b.rows[i].facing !== b.rows[i - 1].facing).map((i) => b.rows[i].t).slice(0, 5));
        const some = Math.min(...turns.map((t) => t.length));
        expect(some, 'turns').toBeGreaterThanOrEqual(4);
        for (let j = 0; j < some; j++) expect(Math.max(...turns.map((t) => t[j])) - Math.min(...turns.map((t) => t[j])), `turn ${j}, seconds from first bird to last`).toBeLessThan(0.7);
        // Wheels in loops, not back and forth on a beat: turns at uneven intervals, and one way higher than the other.
        const gaps = turns[0].slice(1).map((t, j) => t - turns[0][j]);
        expect(Math.max(...gaps) / Math.min(...gaps), 'longest over shortest time between turns').toBeGreaterThan(1.8);
        const mid = (f: number) => { const q = up.filter((i) => birds[0].rows[i].facing === f && birds[0].rows[i].t > turns[0][0]).map((i) => birds[0].rows[i].y); return q.reduce((a, y) => a + y, 0) / q.length; };
        expect(Math.abs(mid(1) - mid(-1)) / size, 'out and back at different heights, body lengths').toBeGreaterThan(0.6);
        expect(birds[0].rows.filter((r) => r.t > turns[0][0] - 0.3 && r.t < turns[0].at(-1)! + 0.3 && r.roll > 1.21).length, 'never edge-on in a turn').toBe(0);
        const land = birds.map((b) => b.rows[b.rows.map((r) => r.state).lastIndexOf('air')].t);
        expect(Math.max(...land) - Math.min(...land), 'down together, seconds').toBeLessThan(2);
        // Over the roost: the loops pass right over its trunk and stay about it.
        const mean = (i: number, k: 'x' | 'y') => birds.reduce((a, b) => a + b.rows[i][k], 0) / birds.length;
        const trunk = scene === 'yard' ? 86 : 8;
        const off = up.map((i) => Math.abs(mean(i, 'x') - trunk) / size);
        expect(off.reduce((a, d) => a + d, 0) / off.length, 'how far off the roost on average, body lengths').toBeLessThan(3.2);
        expect(Math.min(...off), 'and at its nearest').toBeLessThan(1.5);
        // Down onto it from above, falling all the way.
        const high = up.reduce((a, i) => (i > n - 90 && mean(i, 'y') > mean(a, 'y') ? i : a), up.at(-1)!);
        expect((mean(high, 'y') - mean(n - 1, 'y')) / size, 'drops, body lengths').toBeGreaterThan(2);
        for (let i = high + 1; i < n; i++) expect(mean(i, 'y') - mean(i - 1, 'y'), `falling at ${birds[0].rows[i].t} s`).toBeLessThan(0.05);
        const end = birds.map((b) => b.rows.at(-1)!);
        expect(HABITATS[scene].trunks.some((t) => end.every((r) => r.state === 'perch' && r.y > 12 && Math.abs(r.x - t.x) <= 16.5)), 'all in one tree').toBe(true);
        const perched = end.flatMap((p, a) => end.slice(0, a).map((q) => Math.hypot(p.x - q.x, p.y - q.y) / size));
        expect(Math.min(...perched), 'nearest two in the roost, body lengths').toBeGreaterThan(0.4);
        const stacked = end.some((p, a) => end.slice(0, a).some((q) => Math.abs(p.x - q.x) < size * 0.2 && Math.abs(p.y - q.y) < size * 0.5));
        expect(stacked, 'one standing on another').toBe(false);
        expect(end.every((r) => r.x > size / 2 && r.x < 100 - size / 2), 'all whole in the scene').toBe(true);
        expect(Math.max(...birds.flatMap((b) => b.rows.map((r) => r.y))), 'none flies out of the top').toBeLessThan(47.5);
      });
  }
});

describe('American Robin (research/birds/turdidae.md)', () => {
  const ROBIN = 'American Robin';
  for (const scene of ['yard', 'beach'] as const)
    for (const seed of SEEDS)
      it(`forage (${scene}), seed ${seed}: short runs and hops, each ending in a dead stop, tall and still, then a cocked head; at the last a stab at the food`, () => {
        const { rows, size, takes } = traceBehavior(ROBIN, scene, 'forage', seed);
        const start = rows.findIndex((r) => r.state === 'ground');
        const take = rows.findIndex((r) => r.t >= takes[0].t);
        const foot = rows.slice(start, take);
        expect(foot.every((r) => r.wings === 'folded'), 'on foot from landing to the stab').toBe(true);
        // The legs between stops: over a body length each, no more than a third of a second apart inside one leg (between hops).
        const legs: Row[][] = [];
        for (const r of foot.filter((q) => q.speed > 3)) {
          const leg = legs.at(-1);
          if (leg && r.t - leg.at(-1)!.t < 0.33) leg.push(r);
          else legs.push([r]);
        }
        const moves = legs.filter((l) => Math.abs(l.at(-1)!.x - l[0].x) > size * 0.8).slice(-3);
        expect(moves.length, 'three legs').toBe(3);
        const hopped = moves.filter((l) => Math.max(...l.map((r) => r.alt)) > size * 0.08);
        expect(hopped.length, 'one hopped').toBe(1);
        for (const l of moves.filter((m) => m !== hopped[0])) expect(Math.max(...l.map((r) => r.speed)), 'the others run').toBeGreaterThan(size * 2);
        moves.forEach((l, i) => {
          const stop = foot.filter((r) => r.t > l.at(-1)!.t + 0.05 && r.t < (moves[i + 1]?.[0].t ?? Infinity) - 0.05);
          expect(stop.every((r) => Math.abs(r.x - stop[0].x) < 0.01), 'stops dead, feet planted').toBe(true);
          const still = stop.filter((r) => r.pitch > 0.7 && r.neck > 1.2 && r.head === 0 && r.headTilt === 0);
          expect(still.length / 30, 'stands tall and still, seconds').toBeGreaterThan(0.4);
          const cocked = stop.filter((r) => Math.abs(r.headTilt) > 0.6);
          expect(cocked.length / 30, 'then cocks its head, seconds').toBeGreaterThan(0.5);
          expect(cocked[0].t, 'after it stood').toBeGreaterThan(still[0].t);
        });
        // One eye and then the other before the stab, the animal in sight and staying put.
        const last = foot.filter((r) => r.t > moves[2].at(-1)!.t && Math.abs(r.headTilt) > 0.6);
        expect(new Set(last.map((r) => Math.sign(r.headTilt))).size, 'both eyes').toBe(2);
        const prey = foot.filter((r) => r.prey).map((r) => r.prey![0]);
        expect(prey.length / 30, 'the animal shows, seconds').toBeGreaterThan(1);
        expect(Math.max(...prey) - Math.min(...prey), 'and stays put').toBeLessThan(0.3);
        // The stab: from upright to the ground within 0.2 s, into the soil for a worm.
        expect(takes.length).toBe(1);
        const near = rows.slice(take - 12, take + 1).map((r) => r.bill[1]);
        const low = Math.min(...near);
        const hit = take - 12 + near.findIndex((y) => y < low + 0.05);
        expect(Math.max(...rows.slice(hit - 6, hit).map((r) => r.bill[1])) - low, 'a fast stab').toBeGreaterThan(size * 0.4);
        expect(rows.every((r) => !r.carry || r.bill[1] > -0.05), 'never holds the catch under the ground').toBe(true);
        if (scene === 'yard') expect(low, 'into the soil').toBeLessThan(-0.3);
        else expect(low, 'on the ground').toBeCloseTo(0, 1);
        expect(rows.some((r) => r.carry === (scene === 'yard' ? 'worm' : 'grasshopper'))).toBe(true);
      });

  it('fly, seeds 1-3: quick wingbeats with short closed-wing glides between', () => {
    const shut: number[] = [];
    for (const seed of SEEDS) {
      const air = traceBehavior(ROBIN, 'yard', 'fly', seed).rows.filter((r) => r.state === 'air');
      let n = 0;
      for (const r of air) {
        if (r.wings === 'folded') n++;
        else if (n) shut.push(n / 30), (n = 0);
      }
      expect(air.filter((r) => r.wings === 'open').length / air.length, 'mostly flapping').toBeGreaterThan(0.5);
    }
    expect(shut.length, 'glides').toBeGreaterThanOrEqual(3);
    expect(Math.max(...shut), 'short').toBeLessThan(0.4);
  });
});

describe('Spotted Sandpiper (research/birds/scolopacidae.md)', () => {
  const SPOTTED = 'Spotted Sandpiper';
  /** Height of the tail end of its back, and of the base of its neck, from the body's middle (body half-length 0.27 of its size). */
  const rear = (r: Row, size: number) => bodyY(r, size) - 0.27 * size * Math.sin(r.pitch);
  const front = (r: Row, size: number) => bodyY(r, size) + 0.27 * 0.7 * size * Math.sin(r.pitch);
  const bodyY = (r: Row, size: number) => r.y + 0.22 * size * (1 - r.crouch);
  /** On its feet, on the sand or in the shallows. */
  const onFeet = (r: Row) => r.state === 'ground' || r.state === 'wading';
  const swing = (v: number[]) => Math.max(...v) - Math.min(...v);
  /** The rear goes up and down in every half second it is on its feet, while the front half stays much stiller. */
  const teeters = (rows: Row[], size: number) => {
    const spans = rows.map((_, i) => rows.slice(i, i + 15)).filter((s) => s.length === 15 && s.every((r) => onFeet(r)));
    // Past the first moment on its feet, as the bob starts up after a landing.
    const all = spans.filter((s) => rows.some((r) => onFeet(r) && r.t < s[0].t - 0.3 && r.t > s[0].t - 0.4));
    expect(all.length).toBeGreaterThan(60);
    for (const s of all) {
      // Less, but still, while it crouches to stalk.
      const least = s.some((r) => r.neck < 0.9 && r.crouch > 0.3) ? 0.25 : 1;
      expect(swing(s.map((r) => rear(r, size))) / size, `rear moves at ${s[0].t}`).toBeGreaterThan(0.05 * least);
      expect(swing(s.map((r) => r.tailAngle)), `tail moves at ${s[0].t}`).toBeGreaterThan(0.3 * least);
    }
    // While the pose under the bob holds still (standing or walking upright), the front is the still half.
    const upright = all.filter((s) => s.every((r) => r.neck === s[0].neck && r.neck > 0.9 && r.y === s[0].y));
    expect(upright.length).toBeGreaterThan(20);
    const calm = upright.filter((s) => swing(s.map((r) => front(r, size))) < 0.3 * swing(s.map((r) => rear(r, size))));
    expect(calm.length / upright.length, 'the front half stays still').toBeGreaterThan(0.9);
  };

  for (const seed of SEEDS) {
    it(`teeter, seed ${seed}: bobs its rear and tail constantly, walking the water's edge and standing, nodding as it walks`, () => {
      const { rows, size } = traceBehavior(SPOTTED, 'beach', 'teeter', seed);
      teeters(rows, size);
      const walking = rows.filter((r) => onFeet(r) && r.speed > 1);
      expect(walking.length / 30, 'seconds walking').toBeGreaterThan(3);
      expect(swing(walking.map((r) => r.headThrust)), 'nods').toBeGreaterThan(0.7);
      const xs = walking.map((r) => r.x);
      expect(Math.min(...xs), "stays within half a body length of the water's edge, or in it").toBeGreaterThan(58 - size / 2);
      expect(Math.max(...xs)).toBeGreaterThan(59);
      const still = rows.filter((r, i) => i > 0 && onFeet(r) && r.speed === 0 && rows[i - 1].speed === 0 && r.head === 0);
      const steps = still.map((r) => r.bill[1] - r.y);
      expect(swing(steps), 'the bill holds its height while the rear bobs').toBeLessThan(0.4);
    });

    it(`forage, seed ${seed}: teeters all along, picks insects and crabs off the ground and the shallows, stalks and dashes, and snaps an insect out of the air`, () => {
      const { rows, size, takes } = traceBehavior(SPOTTED, 'beach', 'forage', seed);
      teeters(rows, size);
      expect(takes.length).toBe(6);
      expect(new Set(rows.map((r) => r.carry).filter(Boolean))).toEqual(new Set(['insect', 'crab']));
      expect(takes.filter((k) => k.y > 4).length, 'one out of the air').toBe(1);
      expect(rows.some((r) => onFeet(r) && r.prey && r.prey[1] > 4), 'which flew in').toBe(true);
      expect(takes.filter((k) => k.y < -0.4 && k.x > 60).length, 'one from the shallows').toBe(1);
      const wade = takes.at(-1)!;
      expect(rows.filter((r) => r.t < wade.t && r.t > wade.t - 0.8 && r.prey && r.prey[1] < -0.4).length / 30, 'in sight before it is taken').toBeGreaterThan(0.6);
      expect(rows.find((r) => r.t >= wade.t)!.y, 'standing in the water').toBeLessThan(-0.5);
      for (const k of takes) expect(k.gap).toBeLessThan(0.5);
      // Low and slow (under half its walk), then at once a dash at over twice its walk, with the crab in sight all along.
      const dash = rows.filter((r) => onFeet(r) && r.speed > 6 && r.prey);
      expect(Math.max(...dash.map((r) => r.speed)), 'fast').toBeGreaterThan(12);
      expect(Math.abs(dash.at(-1)!.x - dash[0].x), 'dashes over a body length').toBeGreaterThan(size);
      const stalk = rows.filter((r) => r.t < dash[0].t && r.t > dash[0].t - 1.2 && r.speed > 0.5);
      expect(stalk.length / 30, 'seconds of stalking').toBeGreaterThan(0.5);
      for (const r of stalk) {
        expect(r.speed).toBeLessThan(2.5);
        expect(r.crouch, 'crouched, low and steady').toBeGreaterThan(0.45);
        expect(r.crouch).toBeLessThan(0.65);
        expect(r.facing, 'toward the crab').toBe(dash[0].facing);
      }
      for (const r of rows.filter((r) => r.t >= stalk[0].t && r.t <= dash.at(-1)!.t)) expect(r.prey, 'the crab in sight').not.toBeNull();
      expect(takes.some((k) => k.t > dash.at(-1)!.t && k.t < dash.at(-1)!.t + 0.4), 'and grabs it').toBe(true);
    });
  }
});

describe('Rock Pigeon in a flock', () => {
  // The hen, a flockmate, may already stand where he wants her: she still steps out of the flock's line, or he passes in front of her twice.
  // 126 and 137: seeds on which every flockmate was busy when he was ready, and he strutted round nobody.
  for (const seed of [...SEEDS, 126, 137])
    it(`strut, seed ${seed}: he passes behind a flockmate, then in front of her`, () =>
      withRandom(seededRandom(seed), () => {
        const him = new (SPECIES.find((c) => c.taxon.common === 'Rock Pigeon')!)(new World(HABITATS.beach), true, 'adult');
        const flock = new Flock(him);
        flock.grow();
        flock.update(1 / 60);
        him.perform('strut');
        const passes: string[] = [];
        let was = 0;
        let hen: Bird | undefined;
        while (him.current === 'strut') {
          flock.update(1 / 60);
          const others = flock.birds.filter((b) => b !== him && b.current === 'strut');
          // A second pair in the same row walked through this one, two hens standing on one spot.
          expect(others.length, 'one pair at a time').toBeLessThanOrEqual(1);
          hen ??= others[0];
          const at = hen && him.pose.throat === 1 ? him.pos.x - hen.pos.x : 0;
          if (at * was < 0) passes.push(him.depth < hen!.depth ? 'behind' : 'in front');
          was = at;
        }
        expect(hen, 'a flockmate to strut to').toBeDefined();
        expect(passes).toEqual(['behind', 'in front', 'behind', 'in front']);
      }));
});

describe('Falcons', () => {
  it('A Peregrine sometimes runs down a bird that has split off, in a level chase, and more often catches one in a stoop', () => {
    const ends = Array.from({ length: 30 }, (_, i) => traceBehavior('Peregrine Falcon', 'beach', 'forage', 1000 + 97 * i)).map(({ rows, takes }) => {
      const all = stoops(rows), took = rows.findIndex((r) => r.t >= takes[0].t);
      if (all.length > 2) {
        const q = rows[took - 1].others[0];
        expect(Math.hypot(q[0] - takes[0].x, q[1] - takes[0].y), 'the feet on the bird').toBeLessThan(2);
        return 'stoop';
      }
      const run = rows.slice(all[1].end + 25, took);
      expect(span(run.map((r) => r.y)), 'level').toBeLessThan(10);
      expect(reversals(run.map((r) => r.others[0][0])), 'the bird doubles back').toBeGreaterThanOrEqual(1);
      const q = rows[took - 1].others[0];
      expect(rows[took].feet, 'the feet thrown forward').toBeGreaterThan(1.9);
      expect(Math.hypot(q[0] - takes[0].x, q[1] - takes[0].y), 'caught in the feet').toBeLessThan(2.6);
      return 'chase';
    });
    const chases = ends.filter((e) => e === 'chase').length;
    expect(chases).toBeGreaterThan(2);
    expect(chases).toBeLessThan(18);
  });

  it('A Kestrel hunts from a perch much more often than from a hover, takes voles and grasshoppers, and tries another perch in some hunts', () => {
    const kestrel = new (SPECIES.find((c) => c.taxon.common === 'American Kestrel')!)(new World(HABITATS.yard));
    const weight = (key: string) => kestrel.autoOptions().find((o) => o.key === key)!.weight;
    expect(weight('forage')).toBeGreaterThan(4 * weight('hoverHunt'));
    const runs = Array.from({ length: 20 }, (_, i) => traceBehavior('American Kestrel', 'yard', 'forage', i + 1));
    const caught = new Set(runs.map(({ rows }) => rows.find((r) => r.carry)!.carry));
    expect([...caught].sort()).toEqual(['grasshopper', 'vole']);
    for (const { rows } of runs) expect(rows.some((r) => r.state === 'perch' && r.carry === 'grasshopper'), 'a grasshopper eaten on the ground').toBe(false);
    // Perches it sat on, watching, before the catch.
    const sat = runs.map(({ rows, takes }) => new Set(rows.filter((r, i) => i > 30 && r.t < takes[0].t && r.state === 'perch').map((r) => `${Math.round(r.x)}`)).size);
    expect(Math.min(...sat)).toBe(1);
    expect(Math.max(...sat)).toBeGreaterThan(1);
  });

  it.each([['Peregrine Falcon', 'forage'], ['Merlin', 'forage'], ['Turkey Vulture', 'teeterSoar'], ['Cooper’s Hawk', 'forage']] as const)('%s (%s) goes into a level turn without a jerk or a stop', (species, behavior) => {
    let turns = 0;
    for (const seed of SEEDS)
      withRandom(seededRandom(seed), () => {
        const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.yard), true, 'adult');
        const turning = bird as unknown as { swingRound(...a: number[]): Generator<void, void, number> };
        const swing = turning.swingRound.bind(bird);
        let since = Infinity;
        turning.swingRound = function* (...a) { since = 0; turns++; yield* swing(...a); };
        bird.update(1 / 60);
        bird.perform(behavior);
        for (let i = 0; i < 60 * 60 && bird.current; i++) {
          const { x, y } = bird.pos, { pitch } = bird.pose, pace = Math.hypot(bird.vel.x, bird.vel.y);
          bird.world.step(1 / 60);
          bird.update(1 / 60);
          // The frame it begins in belongs to the flight before it.
          if (since > 0 && since < 0.15) {
            expect(Math.abs(bird.pose.pitch - pitch), `seed ${seed}: the body tips over bit by bit`).toBeLessThan(0.1);
            expect(Math.hypot(bird.pos.x - x, bird.pos.y - y) * 60, `seed ${seed}: it flies on`).toBeGreaterThan(0.5 * pace);
          }
          since += 1 / 60;
        }
      });
    expect(turns).toBeGreaterThan(0);
  });

  it('A male Kestrel has blue-gray wings and one broad band near the tip of its tail, a female rusty wings and many tail bars', () => {
    const look = (v: Variant) => new (SPECIES.find((c) => c.taxon.common === 'American Kestrel')!)(new World(HABITATS.yard), false, v).look;
    const [male, female] = [look('adult'), look('female')];
    const [red, blue] = [1, 5].map((i) => (hex: string) => parseInt(hex.slice(i, i + 2), 16));
    // Two bars down a pale face, in both.
    for (const k of [male, female]) expect([k.faceBars?.at.length, red(k.cheekPatch!) > 220, k.eyeLine]).toEqual([2, true, undefined]);
    expect([red(male.wing) < blue(male.wing), !!male.tailBand, male.tailBars ?? 1]).toEqual([true, true, 1]);
    expect([red(female.wing) > blue(female.wing), !!female.tailBand, female.tailBars! > 3]).toEqual([true, true, true]);
  });
});

describe('Hawks and vultures in the air', () => {
  it.each([['Bald Eagle', 'beach'], ['Turkey Vulture', 'beach'], ['Red-tailed Hawk', 'yard'], ['Rough-legged Hawk', 'yard']] as const)('%s (%s) beats its wings on the way up to a perch, not rising on set ones', (species, scene) => {
    let climbs = 0;
    for (const seed of SEEDS.flatMap((s) => [s, s + 100, s + 200])) {
      const { rows } = traceBehavior(species, scene, 'fly', seed);
      let still = 0;
      rows.forEach((r, i) => {
        const up = i && r.state === 'air' ? r.y - rows[i - 1].y : 0;
        if (up > 0.15) climbs++;
        still = up > 0.15 && Math.abs(r.flap - rows[i - 1].flap) < 0.02 ? still + up : 0;
        expect(still, `units up on still wings at ${r.t} s, seed ${seed}`).toBeLessThan(3);
      });
    }
    expect(climbs, 'flights that go up').toBeGreaterThan(10);
  });

  it.each([['Red-tailed Hawk', 'forage'], ['Rough-legged Hawk', 'perchHunt']] as const)('%s, a vole showing right under its perch: drops straight onto it, never tail first, turning round or sinking into the ground', (species, key) => {
    for (const seed of SEEDS)
      for (const x of [32, 37])
        withRandom(seededRandom(seed), () => {
          const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.yard), true, 'adult');
          bird.update(1 / 60);
          bird.world.peek = { kind: 'voles', x, y: 0, t: 0.6, seconds: 2 };
          const watch = new MotionWatch(bird);
          const { rows, takes } = runTraced(bird, key, { onStep: (_, frame) => frame && watch.step(1 / 60) }).traces[0];
          watch.end();
          expect(takes.length).toBe(1);
          expect(watch.faults, `vole at ${x}, seed ${seed}`).toEqual([]);
          const drop = rows.filter((r) => r.state === 'air' && r.t > takes[0].t - 1 && r.t < takes[0].t + 0.4);
          expect(new Set(drop.map((r) => r.facing)).size, `facing one way, vole at ${x}, seed ${seed}`).toBe(1);
          // The two frames it touches down in may show the talons under the grass, as the owls' do.
          expect(drop.filter((r) => r.foot[1] < -0.6).length, `frames with its feet in the ground, vole at ${x}, seed ${seed}`).toBeLessThan(3);
        });
  });

  it.each([['Red-tailed Hawk', 'yard', 'kite'], ['Red-tailed Hawk', 'beach', 'kite'], ['Rough-legged Hawk', 'yard', 'forage']] as const)('%s (%s) %s from a treetop on the left: goes round to hang in open sky all the same', (species, scene, key) => {
    for (const seed of SEEDS)
      withRandom(seededRandom(seed), () => {
        const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS[scene]), true, 'adult');
        bird.update(1 / 60);
        const { x, y } = HABITATS[scene].perches.find((q) => q.kind === 'treetop')!;
        bird.pos = { x, y };
        const watch = new MotionWatch(bird);
        const { rows, takes } = runTraced(bird, key, { onStep: (_, frame) => frame && watch.step(1 / 60) }).traces[0];
        watch.end();
        // Hanging still in the wind is what it does.
        expect(watch.faults.filter((f) => f.kind !== 'stuck'), `seed ${seed}`).toEqual([]);
        const all = hangs(rows, takes[0].t);
        expect(all.length).toBeGreaterThan(0);
        for (const h of all) checkOpenSky(h, scene, bird.size);
        const drop = rows.filter((r) => r.t >= all[0][0].t && r.t <= takes[0].t);
        expect(new Set(drop.map((r) => r.facing)).size, `the vole ahead of it from the first hang to the strike, seed ${seed}`).toBe(1);
      });
  });

  it('A Turkey Vulture that lands at the edge of the scene faces into it, its head in sight', () => {
    let edge = 0;
    for (const seed of SEEDS.flatMap((s) => [s, s + 100, s + 200, s + 300])) {
      const end = traceBehavior('Turkey Vulture', 'beach', 'fly', seed).rows.at(-1)!;
      if (end.x < 5) edge++;
      expect(end.bill[0], `seed ${seed}`).toBeGreaterThan(0);
    }
    expect(edge, 'landings at the edge').toBeGreaterThan(0);
  });

  it('A Turkey Vulture kettle climbs all the while it circles, not only at first', () => {
    for (const seed of SEEDS)
      for (const { rows } of traceBehavior('Turkey Vulture', 'beach', 'kettle', seed).birds) {
        const circling = rows.filter((r) => r.state === 'air' && r.wings === 'open' && Math.abs(r.flap - 0.22) < 0.01 && r.speed < 15);
        const [mid, late] = [circling[Math.floor(circling.length * 0.5)], circling[Math.floor(circling.length * 0.85)]];
        expect(late.alt - mid.alt, `units climbed in the second half, seed ${seed}`).toBeGreaterThan(0.5);
      }
  });

  it('A Rough-legged Hawk: the male has a dark bib, a mottled belly and several tail bands, the female a solid dark belly, a pale head and one band', () => {
    const look = (v: Variant) => new (SPECIES.find((c) => c.taxon.common === 'Rough-legged Hawk')!)(new World(HABITATS.yard), false, v).look;
    const [male, female] = [look('adult'), look('female')];
    const light = (hex?: string) => parseInt(hex!.slice(1, 3), 16);
    expect([light(male.breast) < 100, !!male.spots, male.tailBars! > 1]).toEqual([true, true, true]);
    expect([light(female.breast) > 180, light(female.belly) < 60, light(female.head) > light(male.head), female.tailBars]).toEqual([true, true, true, 1]);
  });
});

describe('Turns: foreshortened, never a flip', () => {
  // Owner decision 2 (notes/anim-audit/HANDOFF.md): a flying bird that comes round rolls edge-on as it turns, as in a
  // level U-turn, and swaps sides only at the narrowest. A one-frame flip from side to side mid-turn is what it replaces.
  const TURNING: [string, HabitatId, string][] = [
    ['Turkey Vulture', 'beach', 'teeterSoar'],
    ['Northern Harrier', 'yard', 'forage'],
    ['Northern Harrier', 'beach', 'forage'],
    ['Turkey Vulture', 'beach', 'kettle'],
    ['Turkey Vulture', 'beach', 'forage'],
    ['Turkey Vulture', 'beach', 'sunTogether'],
    ['Bald Eagle', 'beach', 'soar'],
    ['Bald Eagle', 'beach', 'forage'],
    ['Glaucous-winged Gull', 'beach', 'soar'],
    ['Pigeon Guillemot', 'beach', 'fly'],
    ['Band-tailed Pigeon', 'yard', 'wheelTogether'],
    ['Dunlin', 'beach', 'wheelTogether'],
    ['American Pipit', 'yard', 'flushCalling'],
    ['American Pipit', 'yard', 'feedTogether'],
    ['Merlin', 'yard', 'lowChase'],
    ['Peregrine Falcon', 'beach', 'forage'],
    ['Peregrine Falcon', 'yard', 'forage'],
    ['Cooper’s Hawk', 'yard', 'forage'],
    ['Sharp-shinned Hawk', 'yard', 'forage'],
    ['Rough-legged Hawk', 'yard', 'soar'],
    ['Sharp-shinned Hawk', 'yard', 'soar'],
    ['Sanderling', 'beach', 'wheelTogether'],
    ['Dunlin', 'beach', 'wheel'],
    ['Sanderling', 'beach', 'wheel'],
  ];
  for (const [species, scene, key] of TURNING)
    // A plain flight turns only when it heads back the way it faces, so it is checked on more runs.
    it(`${species} (${scene}) ${key}, seeds 1-${key === 'fly' ? 8 : 3}: every bird in the air turns edge-on, never flipping sides in one frame`, () => {
      let turns = 0;
      for (const seed of key === 'fly' ? [1, 2, 3, 4, 5, 6, 7, 8] : SEEDS)
        for (const b of traceBehavior(species, scene, key, seed).birds ?? []) {
          b.rows.forEach((r, i) => {
            const prev = b.rows[i - 1];
            if (!prev || r.state !== 'air' || prev.state !== 'air' || r.facing === prev.facing) return;
            turns++;
            expect(Math.abs(Math.cos(r.roll)), `turns at ${r.t.toFixed(2)} s with the body only ${Math.abs(Math.cos(r.roll)).toFixed(2)} of full height`).toBeLessThanOrEqual(0.5);
            // Narrowing to it over several frames, not in one.
            const before = b.rows.slice(Math.max(0, i - 3), i);
            expect(Math.max(...before.map((q) => Math.abs(Math.cos(q.roll)))), `snaps edge-on at ${r.t.toFixed(2)} s`).toBeLessThan(0.97);
          });
        }
      expect(turns, 'turns in the air at least once').toBeGreaterThan(0);
    });

  /** Seconds the bird spends rolled, and flying tail first, as it flies level out and back. */
  const turnBack = (species: string) =>
    withRandom(seededRandom(1), () => {
      const cls = SPECIES.find((c) => c.taxon.common === species)!;
      class TurnsBack extends (cls as unknown as typeof AmericanRobin) {
        *turnBack() {
          yield* this.flyTo({ x: 55, y: 22 }, { land: false });
          yield* this.flyTo({ x: 15, y: 22 }, { land: false });
        }
      }
      const bird = new TurnsBack(new World(HABITATS[inScene(cls, 'beach') ? 'beach' : 'yard']), true);
      bird.pos = { x: 25, y: 22 };
      bird.airborne = true;
      bird.pose.facing = 1;
      const watch = new MotionWatch(bird);
      let rolled = 0, back = 0;
      bird.perform('turnBack');
      while (bird.current && bird.airborne) {
        bird.update(1 / 60);
        watch.step(1 / 60);
        if (Math.cos(bird.pose.roll) < 0.97) rolled += 1 / 60;
        if (watch.back) back += 1 / 60;
      }
      return { rolled, back };
    });
  it('a bird turns back in the air at its own pace: a hummingbird in a moment, a robin slower, an eagle and a swan slowest', () => {
    const [hummingbird, robin, eagle, swan] = ["Anna's Hummingbird", 'American Robin', 'Bald Eagle', 'Trumpeter Swan'].map((s) => turnBack(s).rolled);
    expect(robin).toBeGreaterThan(hummingbird * 1.2);
    expect(eagle).toBeGreaterThan(robin * 1.5);
    expect(swan).toBeGreaterThan(hummingbird * 2.5);
  });
  it('no bird flies tail first through its turn', () => {
    const slow = SPECIES.map((c) => [c.taxon.common, turnBack(c.taxon.common).back] as const).filter(([, s]) => s > 0.1);
    expect(slow).toEqual([]);
  });
});

describe('Dunlin and Sanderling', () => {
  const EDGE = HABITATS.beach.water!.from;

  for (const seed of SEEDS)
    it(`Dunlin forage, seed ${seed}: short runs, and at each stop the bill goes in several times a second`, () => {
      const { rows, size } = traceBehavior('Dunlin', 'beach', 'forage', seed);
      const stops = bouts(rows);
      expect(stops.length, 'stops to probe').toBeGreaterThanOrEqual(3);
      for (const { from, to } of stops) {
        const r = rows.slice(from, to + 1);
        expect(Math.max(...r.map((q) => q.speed)), 'stands while it probes').toBeLessThan(0.5);
        // Thrusts: the bill comes from well off the mud down to it.
        let thrusts = 0, up = false, first = 0, last = 0;
        for (const q of r) {
          const under = Math.min(0, -0.3 * (q.bill[0] - EDGE)) - q.bill[1];
          if (under < 0) up = true;
          // Into the sand, or the bottom where there is water over it, not just onto it.
          else if (up && under > 0.02 * size) (up = false), thrusts++ ? (last = q.t) : (first = last = q.t);
        }
        expect(thrusts, 'thrusts in one stop').toBeGreaterThanOrEqual(4);
        expect((thrusts - 1) / (last - first), 'thrusts a second').toBeGreaterThan(3);
      }
      for (let i = 1; i < stops.length; i++) {
        const run = rows.slice(stops[i - 1].to, stops[i].from);
        expect(Math.max(...run.map((q) => q.speed)) / size, 'runs between stops, body lengths a second').toBeGreaterThan(1.5);
      }
      expect(rows.some((q) => q.carry), 'finds something').toBe(true);
    });

  it('Dunlin forage: mostly less than a quarter inch deep, now and then deeper', () => {
    const { look, size } = new (SPECIES.find((c) => c.taxon.common === 'Dunlin')!)(new World(HABITATS.beach));
    const inches = (units: number) => (units * look.length) / size / 0.0254;
    const deep: number[] = [];
    for (let seed = 1; seed <= 30; seed++) {
      let most = 0;
      for (const r of traceBehavior('Dunlin', 'beach', 'forage', seed).rows) {
        const under = r.state === 'ground' ? Math.min(0, -0.3 * (r.bill[0] - EDGE)) - r.bill[1] : 0;
        if (under > 0.02) most = Math.max(most, under);
        else if (most) deep.push(inches(most)), (most = 0);
      }
    }
    expect(deep.length, 'thrusts').toBeGreaterThan(400);
    const shallow = deep.filter((d) => d < 0.25).length / deep.length;
    expect(shallow, 'share under a quarter inch').toBeGreaterThan(0.6);
    expect(shallow, 'not all').toBeLessThan(0.95);
  });

  for (const seed of SEEDS)
    it(`Sanderling roostTogether, seed ${seed}: closely packed, all facing the wind, some standing and some squatting, the ones most exposed moving to the sheltered end`, () => {
      const { birds, size } = traceBehavior('Sanderling', 'beach', 'roostTogether', seed);
      const at = (t: number) => birds.map((b) => b.rows.find((r) => r.t >= t)!);
      for (const rows of [at(4.9), at(13.9)]) {
        expect(new Set(rows.map((r) => r.facing)), 'toward the water, where the wind comes from').toEqual(new Set([1]));
        const xs = rows.map((r) => r.x).sort((a, b) => a - b);
        const gaps = xs.slice(1).map((x, i) => (x - xs[i]) / size);
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(MIN_GAP - 0.01);
        expect(Math.max(...gaps), 'closely packed').toBeLessThan(0.55);
        expect(rows.every((r) => r.y === 0) && Math.max(...xs) < EDGE - 2, 'on the beach').toBe(true);
      }
      const settled = at(13.9);
      expect(settled.filter((r) => r.crouch > 0.8).length, 'squatting').toBeGreaterThanOrEqual(4);
      expect(settled.filter((r) => r.crouch < 0.3).length, 'standing').toBeGreaterThanOrEqual(4);
      // From the windward end of the row to the other.
      const order = at(4.9).map((r, i) => ({ i, x: r.x })).sort((a, b) => b.x - a.x);
      const last = Math.min(...order.slice(4).map((q) => settled[q.i].x));
      for (const q of order.slice(0, 4)) expect(settled[q.i].x, 'past the last of the others').toBeLessThan(last);
    });

  for (const seed of SEEDS)
    it(`Sanderling forage, seed ${seed}: down after each wave, a crab, and back up ahead of the next`, () => {
      const { rows, size } = traceBehavior('Sanderling', 'beach', 'forage', seed);
      const wave = (i: number) => rows[i].wash! - rows[i - 1].wash!;
      let down = 0, up = 0, started = false;
      rows.forEach((r, i) => {
        const prev = rows[i - 1];
        if (!prev || r.wash === null || prev.wash === null) return;
        expect(r.x, `the wash never reaches its feet, ${r.t} s`).toBeLessThan(r.wash);
        // On its way through the middle of the run, once it is up above the waves to begin with.
        const mid = EDGE - 9;
        started ||= r.x < mid - 3;
        if (!started) return;
        if (prev.x < mid && r.x >= mid) {
          expect(wave(i), 'the wave is sliding back').toBeGreaterThan(0);
          expect(r.speed / size, 'races').toBeGreaterThan(3);
          down++;
        }
        if (prev.x > mid && r.x <= mid) {
          expect(wave(i), 'the next wave is coming in').toBeLessThan(0);
          expect(r.speed / size, 'sprints').toBeGreaterThan(3);
          up++;
        }
      });
      expect([down, up], 'runs down and up').toEqual([4, 4]);
      expect(rows.filter((r, i) => r.carry && !rows[i - 1]?.carry).length, 'a crab from every wave').toBe(4);
    });

  for (const species of ['Dunlin', 'Sanderling'])
    for (const seed of SEEDS)
      it(`${species} wheelTogether, seed ${seed}: out over the water, turning together, backs then underparts, and back to the shore`, () => {
        const { birds, size } = traceBehavior(species, 'beach', 'wheelTogether', seed);
        const lift = birds.map((b) => b.rows.find((r) => r.state === 'air')!.t);
        expect(Math.max(...lift) - Math.min(...lift), 'the whole flock lifts').toBeLessThan(0.3);
        const sides = birds.map((b) => {
          const seen: { t: number; side: number }[] = [];
          for (const r of b.rows) if (Math.abs(r.bank) > 0.5 && Math.sign(r.bank) !== seen[seen.length - 1]?.side) seen.push({ t: r.t, side: Math.sign(r.bank) });
          return seen;
        });
        for (const [i, b] of birds.entries()) {
          expect(sides[i].map((s) => s.side), 'underparts, then back, in turn').toEqual([1, -1, 1, -1, 1]);
          const wheeling = b.rows.filter((r) => r.t >= sides[i][0].t && r.t <= sides[i][4].t);
          expect(wheeling.filter((r) => r.x > EDGE).length / wheeling.length, 'over the water').toBeGreaterThan(0.9);
          if (species === 'Sanderling') expect(wheeling.reduce((s, r) => s + r.alt, 0) / wheeling.length / size, 'low, body lengths up').toBeLessThan(2.3);
          const end = b.rows[b.rows.length - 1];
          expect(end.state).toBe('ground');
          const land = b.rows.findIndex((r, k) => k > 30 && r.state === 'ground');
          if (species === 'Sanderling') expect(Math.abs(b.rows[land].x - end.x), 'comes down on the run').toBeGreaterThan(3);
        }
        // Down, no two stand as one bird, nor come down on one another; running up to its place, one may pass another in a moment.
        const n = birds[0].rows.length;
        let brief = 0;
        for (let k = Math.floor(n * 0.8); k < n; k++) {
          const down = birds.map((b) => b.rows[k]).filter((r) => r.state === 'ground').sort((a, b) => a.x - b.x);
          for (let i = 1; i < down.length; i++) {
            const still = down[i].speed < 0.5 && down[i - 1].speed < 0.5;
            const gap = (down[i].x - down[i - 1].x) / size;
            if (still) expect(gap, `gap standing, row ${k}`).toBeGreaterThan(MIN_GAP - 0.01);
            else if (gap < 0.1) brief++;
          }
        }
        // Counted over all 15 birds, in frames of 1/30 s.
        expect(brief / 30, 'seconds with one bird on another as they run in').toBeLessThan(0.4);
        for (let k = 0; k < 5; k++) {
          const at = sides.map((s) => s[k].t);
          const spread = Math.max(...at) - Math.min(...at);
          expect(spread, 'the turn ripples through the flock').toBeGreaterThan(0.1);
          expect(spread, 'and is over in a moment').toBeLessThan(0.5);
        }
      });

  for (const species of ['Dunlin', 'Sanderling'])
    for (const seed of SEEDS)
      it(`${species} wheel, seed ${seed}: out over the water and down on another stretch of shore`, () => {
        const { rows, size } = traceBehavior(species, 'beach', 'wheel', seed);
        expect(Math.max(...rows.map((r) => r.x))).toBeGreaterThan(EDGE + 10);
        expect(Math.max(...rows.map((r) => r.speed)) / size, 'fast').toBeGreaterThan(4);
        expect(Math.max(...rows.map((r) => r.alt)) / size, 'low').toBeLessThan(1.5);
        const end = rows[rows.length - 1];
        expect(end.state).toBe('ground');
        expect(Math.abs(end.x - rows[0].x), 'another stretch').toBeGreaterThan(size);
      });
});

/** Body lengths between the nearest two of `rows`, on the water (across it and out from us, Bird.depth) or in the air. */
const nearest = (rows: Row[], size: number) => {
  let d = Infinity;
  rows.forEach((p, i) => rows.slice(i + 1).forEach((q) => (d = Math.min(d, Math.hypot(p.x - q.x, p.y - p.depth - q.y + q.depth)))));
  return d / size;
};

describe('Red Crossbill (research/birds/fringillidae.md)', () => {
  const CONES = FOOD_SITES.yard.cones!.units!;
  const hangs = (r: Row) => Math.abs(Math.abs(r.rotation) - Math.PI) < 0.1;
  /** How far a point is from the nearest drawn twig. */
  const offTwig = (x: number, y: number) => Math.min(...CONES.map((u) => Math.hypot(Math.max(0, Math.abs(x - u.x) - CONE_TWIG.half), y - u.y - CONE_TWIG.up)));

  /** Steps of a climb: the bill shut on a drawn twig, still, the feet on theirs; then the feet come over to where it holds. */
  const pulls = (rows: Row[]) => {
    let n = 0;
    for (let i = 3; i < rows.length; i++) {
      const [x, y] = rows[i].bill;
      const still = rows.slice(i - 3, i + 1).every((q) => q.state === 'perch' && q.beakOpen < 0.1 && Math.hypot(q.bill[0] - x, q.bill[1] - y) < 0.05 && q.x === rows[i].x && q.y === rows[i].y);
      if (!still || offTwig(x, y) > 0.3 || offTwig(rows[i].x, rows[i].y) > 0.3) continue;
      if (Math.hypot(x - rows[i].x, y - rows[i].y) < 2.5) continue;
      const over = rows.slice(i, i + 25).findIndex((q) => q.state === 'perch' && Math.hypot(q.x - x, q.y - y) < 0.3);
      if (over > 0) (n++, (i += over));
    }
    return n;
  };

  it('every twig a bird stands on in the fir is in among the drawn boughs', () => {
    const { boughs = [], twigs = [] } = HABITATS.yard;
    /** How far a point is out past the side of the widest bough at its height. */
    const outside = (x: number, y: number) =>
      Math.min(...boughs.filter((b) => y >= b.y && y <= b.top).map((b) => {
        let reach = 0;
        for (let t = 0; t <= 1; t += 0.005) {
          const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
          if (p * b.top + q * (b.y + (b.top - b.y) * BOUGH_BEND.up) + r * b.y >= y) reach = p * b.shoulder + q * (b.shoulder + (b.half - b.shoulder) * BOUGH_BEND.out) + r * b.half;
        }
        return Math.abs(x - b.x) - reach;
      }));
    const feet = [
      ...CONES.flatMap((u) => [-1, 1].map((side) => [u.x + side * CONE_TWIG.half, u.y + CONE_TWIG.up])),
      ...twigs.flatMap(([x1, y1, x2, y2]) => [[x1, y1], [x2, y2]]),
    ];
    const bare = feet.map(([x, y]) => [x, y, outside(x, y)].map((n) => +n.toFixed(1))).filter((f) => f[2] > 0.1);
    expect(bare).toEqual([]);
  });

  for (const seed of SEEDS) {
    it(`forage, seed ${seed}: clambers with bill and feet, often hanging; pushes the bill between the scales, the jaw sideways, and the tongue lifts the seed`, () => {
      const { rows, takes } = traceBehavior('Red Crossbill', 'yard', 'forage', seed);
      expect(pulls(rows), 'steps, the bill holding a twig').toBeGreaterThanOrEqual(3);
      const at = takes.map((k) => rows.findIndex((r) => r.t >= k.t));
      for (const i of at) expect(offTwig(rows[i].x, rows[i].y), 'feet on a twig').toBeLessThan(0.3);
      expect(takes[0].y, 'high in the tree').toBeGreaterThan(27);
      expect(takes.length).toBeGreaterThanOrEqual(4);
      expect(at.filter((i) => hangs(rows[i])).length / at.length, 'hanging').toBeGreaterThanOrEqual(0.5);
      takes.forEach((k, n) => {
        expect(CONES.some((u) => Math.hypot(u.x - k.x, u.y - k.y) < 0.1), 'out of a cone').toBe(true);
        expect(k.gap, 'the bill in the cone').toBeLessThan(0.6);
        const before = rows.slice(Math.max(0, at[n] - 60), at[n] + 1);
        const wide = before.filter((r, i) => i && r.jaw > 0.9 && before[i - 1].jaw <= 0.9);
        expect(wide.length, 'sideways pushes').toBeGreaterThanOrEqual(2);
        for (const r of wide) expect(Math.hypot(r.bill[0] - k.x, r.bill[1] - k.y), 'between its scales').toBeLessThan(1);
        const tongue = before.findIndex((r) => r.tongue > 0.05);
        expect(tongue, 'then the tongue').toBeGreaterThan(before.indexOf(wide[1]));
        expect(rows[at[n] + 1].carry, 'and the seed').toBe('seed');
      });
    });

    it(`feedTogether, seed ${seed}: spread through one conifer, clambering and hanging, then on to the next tree in groups, calling`, () => {
      const { birds, size } = traceBehavior('Red Crossbill', 'yard', 'feedTogether', seed);
      const left: number[] = [];
      for (const { rows, takes } of birds) {
        expect(takes.length, 'seeds').toBeGreaterThanOrEqual(2);
        for (const k of takes) expect(CONES.some((u) => Math.hypot(u.x - k.x, u.y - k.y) < 0.1)).toBe(true);
        const fed = rows.filter((r) => r.t > takes[0].t && r.t <= takes[takes.length - 1].t);
        expect(fed.every((r) => r.state !== 'ground'), 'in the tree').toBe(true);
        const end = rows[rows.length - 1];
        expect(end.state).toBe('perch');
        expect(end.x, 'in the next tree').toBeGreaterThan(65);
        const away = rows.filter((r) => r.t > takes[takes.length - 1].t && r.state === 'air');
        left.push(away[0].t);
      }
      expect(birds.filter((b) => b.rows.some((r) => r.carry && hangs(r))).length, 'hang').toBeGreaterThan(birds.length * 0.7);
      expect(birds.filter((b) => pulls(b.rows) > 0).length, 'most clamber').toBeGreaterThan(birds.length / 2);
      left.sort((a, b) => a - b);
      const calling = birds.filter((b) => b.rows.some((r) => r.t > left[0] && r.state === 'air' && r.beakOpen > 0.5 && r.speech?.startsWith('kip-kip')));
      expect(calling.length, 'calling on the way').toBeGreaterThanOrEqual(4);
      expect(calling, 'the first bird too').toContain(birds[0]);
      // Bodies apart, hanging ones too: the body is over the feet or under them, its middle between bill and feet.
      const [from, to] = [6, left[0]];
      const body = (r: Row) => ({ x: r.x - Math.sin(r.rotation) * 0.31 * size, y: r.y + Math.cos(r.rotation) * 0.31 * size });
      const mid = (r: Row) => ({ x: (r.x + r.bill[0]) / 2, y: (r.y + r.bill[1]) / 2 });
      const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) / size;
      const fed = birds.map((b) => b.rows.filter((r) => r.t > from && r.t < to));
      fed.forEach((a, i) => fed.slice(i + 1).forEach((b) => {
        let run = 0, longest = 0;
        a.forEach((r, k) => (longest = Math.max(longest, (run = far(body(r), body(b[k])) < MIN_GAP || far(mid(r), mid(b[k])) < 0.15 ? run + 1 : 0))));
        expect(longest / 30, 'seconds two bodies are as one (one climbing past)').toBeLessThan(1.5);
      }));
      // Never a frozen clump: over any 3 s some birds get about while others stay at their cones.
      for (let t = from; t + 3 < to; t += 1) {
        const got = fed.filter((a) => { const w = a.filter((r) => r.t >= t && r.t <= t + 3); return Math.max(...w.map((r) => r.x)) - Math.min(...w.map((r) => r.x)) + Math.max(...w.map((r) => r.y)) - Math.min(...w.map((r) => r.y)) > 1; }).length;
        expect(got, `on the move at ${t} s`).toBeGreaterThan(0);
        expect(got, `on the move at ${t} s`).toBeLessThan(birds.length);
      }
      // Over 0.5 s apart: 1 run of 100 has fewer than three groups. With 1.5 s between the groups and a gap of 0.8 s asked for, 3 of 100 did.
      expect(left.filter((t, i) => i && t - left[i - 1] > 0.5).length + 1, 'groups').toBeGreaterThanOrEqual(3);
      const ends = birds.map((b) => b.rows[b.rows.length - 1]);
      ends.forEach((p, i) => ends.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.y - q.y), 'apart').toBeGreaterThan(MIN_GAP * size)));
    });
  }
});

// Mallard and the other dabblers (research/birds/anatidae.md: Ducks Unlimited, Missouri Dept. of Conservation, Audubon, Stanford).
describe('Dabbling ducks', () => {
  /** From the water: no run, a splash from the wings, then up a body length at 70 degrees or more. */
  const springsUp = (rows: Row[], size: number) => {
    const i = rows.findIndex((r, k) => r.state === 'air' && rows[k - 1]?.state === 'afloat');
    expect(i, 'takes off from the water').toBeGreaterThan(0);
    expect(Math.abs(rows[i].x - rows[0].x), 'no run').toBeLessThan(0.5);
    expect(Math.max(...rows.slice(i, i + 12).map((r) => r.splash)), 'wings smack the water').toBeGreaterThan(0);
    const up = rows.slice(i).find((r) => r.alt > 0.9 * size)!;
    const angle = (Math.atan2(up.alt, Math.abs(up.x - rows[i].x)) * 180) / Math.PI;
    expect(angle, 'degrees up').toBeGreaterThan(70);
  };

  for (const species of ['Mallard', 'Northern Pintail', 'Green-winged Teal', 'American Wigeon', 'Northern Shoveler', 'Ring-necked Duck'])
    for (const seed of SEEDS) {
      it(`${species} flyTogether, seed ${seed}: springs almost straight up off the water with no run, wings smacking the surface, and climbs away`, () => {
        const { birds, size } = traceBehavior(species, 'beach', 'flyTogether', seed);
        for (const b of birds) {
          if (b.rows[0].state !== 'afloat') continue;
          springsUp(b.rows, size * 0.92);
          expect(Math.max(...b.rows.map((r) => r.alt)) / size, 'climbs on past the spring').toBeGreaterThan(1.3);
        }
        expect(birds.filter((b) => b.rows[0].state === 'afloat').length).toBeGreaterThan(birds.length / 2);
      });
      it(`${species} takeoffRun, seed ${seed}: dabbling ducks spring almost straight up`, () => {
        const { rows, size } = traceBehavior(species, 'beach', 'takeoffRun', seed);
        springsUp(rows, size);
      });
    }

  for (const species of ['Mallard', 'Northern Pintail'])
    for (const seed of SEEDS)
      it(`${species} forage, seed ${seed}: stern in the air, head and neck under, feet paddling, food from the bottom`, () => {
        const { rows, takes } = traceBehavior(species, 'beach', 'forage', seed);
        expect(takes.length).toBe(3);
        for (const take of takes) {
          const held = rows.filter((r) => r.t > take.t - 0.7 && r.t < take.t - 0.05);
          expect(Math.max(...held.map((r) => r.pitch)), 'near vertical, radians').toBeLessThan(-1.1);
          expect(Math.max(...held.map((r) => r.bill[1])), 'bill under').toBeLessThan(-1);
          expect(Math.max(...held.map((r) => r.x)) - Math.min(...held.map((r) => r.x)), 'holds its place').toBeLessThan(0.05);
          // Each foot in and out of the water, and never far above it, with a small splash.
          for (const foot of [0, 1]) {
            const y = held.map((r) => r.kicks![foot]);
            expect(Math.min(...y), 'foot in the water').toBeLessThan(-0.3);
            expect(Math.max(...y), 'and just out of it').toBeGreaterThan(0.3);
            expect(Math.max(...y), 'but not up in the air').toBeLessThan(1);
          }
          const splash = Math.max(...held.map((r) => r.splash));
          expect(splash, 'a splash').toBeGreaterThan(0);
          expect(splash, 'a small one').toBeLessThan(1);
        }
      });


  // Diving ducks (research/birds/anatidae.md: DAD, MDC-D, EDW-D, MDC-G).
  for (const species of ['Red-breasted Merganser', 'Common Merganser', 'Common Goldeneye', 'Surf Scoter', 'White-winged Scoter', 'Harlequin Duck', 'Long-tailed Duck', 'Ruddy Duck', 'Greater Scaup'])
    for (const seed of SEEDS) {
      it(`${species} flyTogether, seed ${seed}: the flock patters off the water, climbs, wheels round and lands on it again`, () => {
        const { birds, size } = traceBehavior(species, 'beach', 'flyTogether', seed);
        const off = birds.map((b) => b.rows.findIndex((r) => r.state === 'air'));
        expect((Math.max(...off) - Math.min(...off)) / 30, 'seconds from the first off to the last').toBeLessThan(2);
        const n = Math.min(...birds.map((b) => b.rows.length));
        const lands: number[] = [];
        birds.forEach(({ rows }, i) => {
          expect(rows.slice(0, off[i]).filter((r) => r.patter > 0.5).length / 30, 'patters along first, seconds').toBeGreaterThan(0.3);
          expect(Math.min(...rows.slice(off[i], off[i] + 8).map((r) => r.speed)), 'no stop as it lifts').toBeGreaterThan(4);
          expect(Math.max(...rows.map((r) => r.alt)) / size, 'climbs').toBeGreaterThan(3);
          expect(rows.at(-1)!.state, 'down on the water').toBe('afloat');
          expect(rows.some((r) => Math.abs(r.bank) > 0.5), 'banks in the turns').toBe(true);
          expect(rows.filter((r) => Math.abs(r.roll) < 0.4 && r.bank !== 0).length, 'side-on along the straight legs').toBe(0);
          lands.push(rows.length - [...rows].reverse().findIndex((r) => r.state === 'air'));
        });
        expect((Math.max(...lands) - Math.min(...lands)) / 30, 'down together, seconds').toBeLessThan(2);
        let brief = 0;
        for (let k = Math.max(...off) + 15; k < n; k++) {
          const up = birds.map((b) => b.rows[k]).filter((r) => r.state === 'air');
          if (up.length > 1 && nearest(up, size) < MIN_GAP) brief++;
        }
        expect(brief / 30, 'seconds with two birds in the air as one').toBeLessThan(0.7);
      });
      for (const key of ['fly', 'takeoffRun'])
        it(`${species} ${key}, seed ${seed}: patters off the water, in the frame all the way, and settles on it again`, () => {
          const { rows } = traceBehavior(species, 'beach', key, seed);
          expect(rows.some((r) => r.patter > 0.9), 'patters').toBe(true);
          expect(rows.some((r) => r.state === 'air'), 'flies').toBe(true);
          expect(rows.every((r) => r.x > 5 && r.x < 97), 'in the frame').toBe(true);
          const down = rows.length - [...rows].reverse().findIndex((r) => r.state === 'air');
          expect(rows[down - 1].speed, 'slows before it settles').toBeLessThan(0.7 * Math.max(...rows.map((r) => r.speed)));
          expect(rows.slice(down).every((r) => r.state === 'afloat') && rows.at(-1)!.state === 'afloat', 'on the water at the end').toBe(true);
        });
    }

  for (const species of ['Mallard', 'Northern Pintail', 'Green-winged Teal', 'American Wigeon', 'Northern Shoveler', 'Ring-necked Duck'])
    for (const seed of SEEDS)
      it(`${species} flyTogether, seed ${seed}: climbs away ${/Teal|Shoveler/.test(species) ? 'in a tight bunch' : 'in a loose group'}, and comes round and down`, () => {
        const { birds, size } = traceBehavior(species, 'beach', 'flyTogether', seed);
        const off = birds.map((b) => b.rows.findIndex((r) => r.state === 'air'));
        expect((Math.max(...off) - Math.min(...off)) / 30, 'seconds from the first off to the last').toBeLessThan(0.8);
        const n = Math.min(...birds.map((b) => b.rows.length));
        const at = (k: number) => birds.map((b) => b.rows[k]);
        const high = Array.from({ length: n }, (_, k) => at(k).reduce((a, r) => a + r.alt, 0) / birds.length);
        const top = high.indexOf(Math.max(...high));
        expect(top / 30, 'seconds climbing').toBeGreaterThan(6);
        expect(high[top], 'high over the scene').toBeGreaterThan(30);
        // Between turns, when none is edge-on: how far apart neighbours are.
        const gaps: number[] = [];
        let [brief, edgeOn] = [0, 0];
        for (let k = Math.max(...off) + 15; k < n; k++) {
          const up = at(k).filter((r) => r.state === 'air');
          if (up.length < 2) continue;
          if (up.filter((r) => Math.abs(r.roll) > 1).length > up.length * 0.6) edgeOn++;
          const d = nearest(up, size);
          if (d < MIN_GAP) brief++;
          if (k > 90 && k < top) gaps.push(d);
        }
        expect(brief / 30, 'seconds with two birds in the air as one').toBeLessThan(0.5);
        if (!/Teal|Shoveler/.test(species)) expect(edgeOn / 30, 'seconds with most of a loose group edge-on').toBeLessThan(0.1);
        const mean = gaps.reduce((a, d) => a + d, 0) / gaps.length;
        if (/Teal|Shoveler/.test(species)) expect(mean, 'tight').toBeLessThan(0.5);
        else expect(mean, 'loose').toBeGreaterThan(0.5);
        // Back on the water, all but a wigeon flock bound for the grass.
        const down = birds.map((b) => b.rows[b.rows.length - 1].state);
        if (species === 'American Wigeon') expect(new Set(down).size, 'down together').toBe(1);
        // A teal flock bound for the muddy edge has one end of its row there, one bird at most on the sand.
        else expect(down.filter((d) => d !== 'afloat').length, 'not down on the water').toBeLessThanOrEqual(species === 'Green-winged Teal' ? 1 : 0);
      });

  for (const species of ['Mallard', 'Green-winged Teal'])
    for (const seed of SEEDS)
      it(`${species} courtGroup, seed ${seed}: the drakes swim round the hens and display toward them; the hens swim with the neck low`, () => {
        const { birds, size } = traceBehavior(species, 'beach', 'courtGroup', seed);
        const whistles = (b: BirdTrace) => b.rows.some((r) => r.speech?.includes('whistle'));
        const drakes = birds.filter(whistles), hens = birds.filter((b) => !whistles(b));
        if (species === 'Mallard') expect([4, 5]).toContain(drakes.length);
        expect(hens.length).toBeGreaterThanOrEqual(4);
        const mid = (k: number) => hens.reduce((a, h) => a + h.rows[Math.min(k, h.rows.length - 1)].x, 0) / hens.length;
        const lane = Math.min(...hens[0].rows.map((r) => r.depth));
        let [front, behind] = [0, 0];
        for (const { rows } of drakes) {
          // Past them in front (nearer us) one way, and behind them the other.
          const past = rows.slice(105).filter((r, k) => r.speed > 1 && Math.abs(r.x - mid(k + 105)) < size);
          if (past.some((r) => r.depth > lane + 0.1 * size && r.facing > 0)) front++;
          if (past.some((r) => r.depth < lane - 0.1 * size && r.facing < 0)) behind++;
          const up = rows.findIndex((r) => r.pitch > 0.85);
          if (species === 'Mallard') expect(Math.min(...rows.slice(up - 12, up).map((r) => r.bill[1])), 'dips the bill in the water first').toBeLessThan(0);
          rows.forEach((r, at) => {
            if (!r.speech?.includes('whistle') || rows[at - 1].speech?.includes('whistle')) return;
            if (species === 'Mallard') expect(r.splash / size, 'spray off the bill').toBeGreaterThan(0.3);
            else {
              // A teal: reared up, the head bent down in front, the bill shaken in the water as he whistles.
              const shake = rows.slice(at, at + 14);
              expect(Math.min(...shake.map((q) => q.pitch)), 'reared up').toBeGreaterThan(0.4);
              expect(Math.max(...shake.map((q) => q.bill[1])), 'bill in the water').toBeLessThan(0);
              expect(shake.filter((q, k) => k && k < 13 && (q.headTurn - shake[k - 1].headTurn) * (shake[k + 1].headTurn - q.headTurn) < 0).length, 'shaken to and fro').toBeGreaterThanOrEqual(4);
            }
            const ahead = (all: BirdTrace[]) => Math.min(...all.map((b) => (b.rows[at].x - r.x) * r.facing).filter((d) => d > 0.2 * size));
            expect(ahead(hens) / size, 'a hen ahead of him, in body lengths').toBeLessThan(2);
            // On his own side of the hens, no drake as near as where the spray comes down.
            const same = drakes.filter((b) => b.rows !== rows && Math.abs(b.rows[at].depth - r.depth) < 0.07 * size);
            expect(ahead(same) / size, 'and no drake in the spray').toBeGreaterThan(1.2);
          });
          const show = rows.findIndex((r) => r.hunch > 0.95);
          const rest = rows[show - 12];
          expect(show, 'head and tail up').toBeGreaterThan(0);
          expect(rows[show].tailAngle, 'tail straight up').toBeGreaterThan(1.2);
          expect((rows[show].bill[1] - rest.bill[1]) / size, 'head clearly higher').toBeGreaterThan(0.1);
        }
        expect(front, 'drakes that pass in front').toBeGreaterThanOrEqual(drakes.length * 0.6);
        expect(behind, 'drakes that pass behind').toBeGreaterThanOrEqual(drakes.length * 0.6);
        for (const { rows } of hens) {
          const low = rows.filter((r) => r.neck < 0.15);
          expect(low.length / rows.length, 'share of the time neck low').toBeGreaterThan(0.4);
          expect(Math.min(...low.map((r) => r.bill[1])), 'bill clear of the water').toBeGreaterThan(0);
        }
        const n = Math.min(...birds.map((b) => b.rows.length));
        let [close, allLow] = [0, 0];
        for (let k = 90; k < n; k++) {
          const now = birds.map((b) => b.rows[k]);
          // Stopped, none reads as one with another; swimming round, a drake is right in front of a hen only as he passes her.
          if (nearest(now, size) < MIN_GAP - 0.01) {
            close++;
            expect(drakes.some((b) => b.rows[k].speed > 1), `a drake swimming past at ${k / 30}`).toBe(true);
          }
          expect(nearest(drakes.map((b) => b.rows[k]), size), `gap between drakes at ${k / 30}`).toBeGreaterThan(MIN_GAP - 0.01);
          expect(nearest(hens.map((b) => b.rows[k]), size), `gap between hens at ${k / 30}`).toBeGreaterThan(species === 'Mallard' ? 0.65 : MIN_GAP);
          if (hens.every((b) => b.rows[k].neck < 0.15)) allLow++;
          expect(drakes.filter((b) => b.rows[k].pitch > 0.6 || b.rows[k].hunch > 0.6).length, `drakes displaying at ${k / 30}`).toBeLessThanOrEqual(2);
          // On the strip of open water: the front lane at the waterline, none below it.
          for (const r of now) {
            expect(r.depth, 'not nearer than the waterline').toBeLessThanOrEqual(0);
            expect(r.depth / size, 'nor far up the bay').toBeGreaterThan(-0.3);
          }
        }
        expect(allLow / n, 'share of the time all the hens are low at once').toBeLessThan(0.05);
        expect(close / n, 'share of the time some drake is passing close by a hen').toBeLessThan(0.3);
      });

  const overPlankton = (r: Row) => {
    const [lo, hi] = FOOD_SITES.beach.plankton!.x;
    expect(Math.max(lo - r.bill[0], r.bill[0] - hi), `bill past the plankton at ${r.t}`).toBeLessThan(1);
  };

  // What they do only now and then, over 40 runs.
  const share = (species: string, did: (rows: Row[]) => boolean) =>
    Array.from({ length: 40 }, (_, i) => traceBehavior(species, 'beach', 'forage', i + 1).rows).filter(did).length / 40;
  const tailUp = (rows: Row[]) => rows.some((r) => r.state === 'afloat' && r.pitch < -1.1 && r.bill[1] < -1);
  it('an American Wigeon sometimes tips up, and so does a Green-winged Teal; a Northern Shoveler does not', () => {
    for (const species of ['American Wigeon', 'Green-winged Teal']) {
      expect(share(species, tailUp), species).toBeGreaterThan(0.1);
      expect(share(species, tailUp), species).toBeLessThan(0.6);
    }
    expect(share('Northern Shoveler', tailUp)).toBe(0);
  });
  it('a Northern Shoveler now and then turns in a tight circle', () => {
    // Out by the other lane and back, facing each way in turn, the bill in the water.
    const circled = share('Northern Shoveler', (rows) => {
      const round = rows.filter((r) => r.beakOpen > 0.02 && r.depth < -0.5);
      return round.length / 30 > 2 && new Set(round.map((r) => r.facing)).size === 2 && span(round.map((r) => r.x)) < 9;
    });
    expect(circled).toBeGreaterThan(0.2);
    expect(circled).toBeLessThan(0.8);
  });

  it('a Northern Pintail reaches food on the bottom deeper than a Green-winged Teal can', () => {
    const deepest = (species: string) => Math.min(...SEEDS.flatMap((seed) => traceBehavior(species, 'beach', 'forage', seed).rows.map((r) => r.bill[1])));
    expect(deepest('Northern Pintail')).toBeLessThan(1.4 * deepest('Green-winged Teal'));
  });

  for (const seed of SEEDS) {
    it(`Green-winged Teal forage, seed ${seed}: wades and swims at the muddy edge, bill down, sifting the mud; sometimes tips up`, () => {
      const { rows, size, takes } = traceBehavior('Green-winged Teal', 'beach', 'forage', seed);
      const sifting = rows.filter((r) => r.beakOpen > 0.02);
      expect(sifting.filter((r) => r.mud > 0).length / sifting.length, 'mud stirred up').toBeGreaterThan(0.4);
      for (const state of ['wading', 'afloat'] as const) expect(sifting.filter((r) => r.state === state).length / 30, `seconds ${state}`).toBeGreaterThan(3);
      const { from } = HABITATS.beach.water!;
      for (const r of sifting) {
        expect(Math.abs(r.bill[1] - Math.min(0, (from - r.bill[0]) * 0.3)), 'bill on the bottom').toBeLessThan(0.3);
        expect(-r.bill[1] / size, 'in very shallow water, body lengths').toBeLessThan(0.3);
      }
      const tipped = rows.filter((r) => r.pitch < -1).length;
      expect(sifting.length, 'mostly sifting').toBeGreaterThan(3 * tipped);
      expect(takes.length, 'mouthfuls').toBeGreaterThanOrEqual(6);
    });

    it(`American Wigeon, seed ${seed}: head and neck under for weed; crops the grass ashore`, () => {
      const { rows, takes } = traceBehavior('American Wigeon', 'beach', 'forage', seed);
      expect(takes.length).toBe(3);
      for (const take of takes) expect(rows.find((q) => q.t >= take.t - 0.05)!.bill[1], 'bill under').toBeLessThan(-0.5);
      const ashore = traceBehavior('American Wigeon', 'beach', 'graze', seed).rows.filter((r) => r.carry === 'grass');
      expect(ashore.length, 'grass in the bill').toBeGreaterThan(0);
      expect(ashore.every((r) => r.state === 'ground'), 'on land').toBe(true);
    });

    it(`Northern Shoveler forage, seed ${seed}: swims slowly forward, neck out, the bill skimming the water and swinging from side to side`, () => {
      const { rows, size } = traceBehavior('Northern Shoveler', 'beach', 'forage', seed);
      const skim = rows.filter((r) => r.beakOpen > 0.02);
      expect(skim.length / 30, 'seconds').toBeGreaterThan(6);
      for (const r of skim) {
        expect(Math.abs(r.bill[1]), 'bill in the surface').toBeLessThan(0.3);
        overPlankton(r);
        expect(r.pitch, 'level').toBeGreaterThan(-0.1);
      }
      expect(span(skim.map((r) => r.x)) / size, 'gets on').toBeGreaterThan(0.9);
      const turns = skim.slice(1).filter((r, i) => r.facing !== skim[i].facing).length;
      expect(turns, 'turns, few').toBeLessThanOrEqual(3);
      const side = skim.filter((r) => r.headTurn).map((r) => r.headTurn > 0);
      expect(side.filter((s, i) => i && s !== side[i - 1]).length, 'swings').toBeGreaterThan(5);
    });

    it(`Northern Shoveler circleTogether, seed ${seed}: round and round, head to tail, bills in the water, no two as one`, () => {
      const { birds, size } = traceBehavior('Northern Shoveler', 'beach', 'circleTogether', seed);
      const n = Math.min(...birds.map((b) => b.rows.length));
      const on = Array.from({ length: n }, (_, k) => birds.map((b) => b.rows[k])).filter((now) => now.every((r) => r.beakOpen > 0));
      expect(on.length / 30, 'seconds all at it').toBeGreaterThan(12);
      const back = Math.min(...on.flat().map((r) => r.depth));
      // One way round: those in the far lane all face one way, those in the near lane the other.
      const ways = new Set(on.flat().filter((r) => r.depth > back * 0.02 || r.depth < back * 0.98).map((r) => (r.depth < back / 2 ? r.facing : -r.facing)));
      expect(ways.size, 'one way round').toBe(1);
      birds.forEach((_, i) => {
        const facing = on.map((now) => now[i].facing);
        expect(facing.filter((f, k) => k && f !== facing[k - 1]).length, 'half laps').toBeGreaterThanOrEqual(3);
      });
      for (const now of on) {
        expect(Math.max(...now.map((r) => Math.abs(r.bill[1]))), 'bill in the water').toBeLessThan(0.3);
        now.forEach(overPlankton);
        expect(nearest(now, size), `apart at ${now[0].t}`).toBeGreaterThan(MIN_GAP - 0.01);
      }
    });

    it(`Northern Pintail courtGroup, seed ${seed}: several drakes crowd round one hen, whistling; when she flies, they go after her`, () => {
      const { birds, size } = traceBehavior('Northern Pintail', 'beach', 'courtGroup', seed);
      const drakes = birds.filter((b) => b.rows.some((r) => r.speech?.includes('whistle')));
      expect(drakes.length).toBeGreaterThanOrEqual(3);
      const off = (b: BirdTrace) => b.rows.findIndex((r, i) => i > 240 && r.state === 'air');
      const flown = birds.filter((b) => !drakes.includes(b) && off(b) > 0);
      expect(flown.length, 'one hen flies').toBe(1);
      const [hen] = flown;
      const before = off(hen) - 1;
      for (const d of drakes) {
        expect(Math.abs(d.rows[before].x - hen.rows[before].x) / size, 'close round her').toBeLessThan(1.6);
        expect((hen.rows[before].x - d.rows[before].x) * d.rows[before].facing, 'facing her').toBeGreaterThan(0);
        expect(off(d), 'after her').toBeGreaterThan(off(hen));
        expect((off(d) - off(hen)) / 30, 'soon, seconds').toBeLessThan(3);
        // Along the way she went a moment before, turning where she turned, and down after her.
        const down = hen.rows.findIndex((r, i) => i > off(hen) && r.state !== 'air');
        for (let k = off(hen) + 75; k < down; k++) {
          const way = hen.rows.slice(k - 36, k - 2).map((h) => Math.hypot(h.x - d.rows[k].x, h.y - d.rows[k].y) / size);
          expect(Math.min(...way), `off her track at ${k / 30}`).toBeLessThan(0.4);
        }
        expect(d.rows[down].state, 'still up as she comes down').toBe('air');
        expect(d.rows[d.rows.length - 1].state).toBe('afloat');
      }
      const last = birds.map((b) => b.rows[b.rows.length - 1]);
      expect(nearest(last, size), 'apart again on the water').toBeGreaterThan(MIN_GAP - 0.01);
      // In the air they may cross, not travel on one spot.
      for (const [i, a] of [hen, ...drakes].entries())
        for (const b of [hen, ...drakes].slice(i + 1)) {
          let run = 0;
          a.rows.forEach((p, k) => {
            const q = b.rows[k];
            run = q && p.state === 'air' && q.state === 'air' && Math.hypot(p.x - q.x, p.y - q.y) < MIN_GAP * size ? run + 1 : 0;
            expect(run / 30, `as one at ${p.t}`).toBeLessThan(0.8);
          });
        }
    });
  }

  for (const species of ['Mallard', 'Northern Pintail', 'Green-winged Teal'])
    it(`${species} in a flock: one that goes to feed gets a bite, and none on land keeps its lane of the water`, () => {
      let [runs, empty] = [0, 0];
      for (let seed = 1; seed <= 5; seed++)
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach)));
          f.grow();
          const was = f.birds.map((b) => ({ on: false, taken: b.taken }));
          for (let i = 0; i < 30 * 300; i++) {
            f.update(1 / 30);
            f.birds.forEach((b, j) => {
              if (!b.airborne && b.pos.x < HABITATS.beach.water!.from && b.depth < -0.1) expect.fail(`seed ${seed}: depth ${b.depth} at x ${b.pos.x}`);
              const on = b.current === 'forage';
              if (on && !was[j].on) was[j].taken = b.taken;
              if (!on && was[j].on) runs++, (empty += Number(b.taken === was[j].taken));
              was[j].on = on;
            });
          }
        });
      // Two in three of a Mallard's or a pintail's runs ended without one before, out where the bottom is too deep for them.
      expect(empty / runs, 'runs without a bite').toBeLessThan(0.05);
    });

  // In flock mode, over ten turns of two minutes: birds tipping up, or sifting the mud, keep off everyone else on the water.
  for (const species of ['Mallard', 'Northern Pintail', 'Green-winged Teal'])
    it(`${species} tipping up in a flock: no two read as one`, () => {
      let [close, all] = [0, 0];
      for (let seed = 1; seed <= 10; seed++)
        withRandom(seededRandom(seed), () => {
          const cls = SPECIES.find((c) => c.taxon.common === species)!;
          const f = new Flock(new cls(new World(HABITATS.beach)));
          f.grow();
          for (let i = 0; i < 30 * 120; i++) {
            f.update(1 / 30);
            for (const b of f.birds.filter((b) => b.current === 'forage' && (b.pose.beakOpen > 0 || (b.afloat && b.pose.pitch < -0.35)))) {
              all++;
              if (f.birds.some((o) => o !== b && !o.airborne && Math.hypot(o.pos.x - b.pos.x, o.depth - b.depth) < MIN_GAP * b.size)) close++;
            }
          }
        });
      expect(all / 30, 'seconds of tipping up').toBeGreaterThan(60);
      // The mean is 0.076 over 50 seeds (Mallard); ten at a time it comes out anywhere from 0.04 to 0.11.
      // Teal at the muddy edge: 0.106 over 100 seeds, ten at a time from 0.06 to 0.16.
      expect(close / all, 'share of it on top of another').toBeLessThan(species === 'Green-winged Teal' ? 0.2 : 0.12);
    });
});

describe('House Finch (research/birds/fringillidae.md)', () => {
  /** Each seed worked in the bill: when it was let go, how often the bill opened, and how far it was turned. */
  const husked = (rows: Row[]) => {
    const out: { t: number; state: string; bites: number; turned: number; fell: boolean }[] = [];
    let from = -1;
    rows.forEach((r, i) => {
      if (r.carry === 'seed' && from < 0) from = i;
      if (r.carry === 'seed' || from < 0) return;
      const held = rows.slice(from, i);
      const opens = held.filter((q, k) => k && q.beakOpen > 0.3 && held[k - 1].beakOpen <= 0.3).length;
      out.push({ t: r.t, state: r.state, bites: opens, turned: Math.max(...held.map((q) => q.carryTurn)), fell: r.chipsFalling > 0 });
      from = -1;
    });
    return out;
  };

  for (const [species, call] of [['House Finch', 'cheep'], ['Red Crossbill', 'kip-kip']] as const) for (const seed of SEEDS)
    it(`${species} fly, seed ${seed}: rises and dips in bounds, climbing on quick wingbeats, and calls as it flies`, () => {
      const { rows, size } = traceBehavior(species, 'yard', 'fly', seed);
      const air = rows.filter((r) => r.state === 'air');
      // From each crest down to the next trough, in body lengths.
      const dips: number[] = [];
      let top = air[0].y, low = top;
      for (const r of air) {
        if (r.y <= low) low = r.y;
        else if (r.y > low + 0.3) {
          if (top - low > 0.2 * size) dips.push((top - low) / size);
          top = low = r.y;
        }
      }
      expect(dips.length, 'dips that show').toBeGreaterThanOrEqual(2);
      expect(Math.max(...dips), 'the deepest, body lengths').toBeGreaterThan(0.35);
      const rise = air.filter((r, i) => i && r.y - air[i - 1].y > 0.4);
      expect(rise.filter((r) => r.wings === 'open').length / rise.length, 'beating as it climbs').toBeGreaterThan(0.65);
      const calls = air.filter((r, i) => r.speech?.startsWith(call) && r.beakOpen > 0.5 && !(air[i - 1]?.beakOpen > 0.5));
      expect(calls.length, 'calls on the way').toBeGreaterThanOrEqual(2);
    });

  for (const seed of SEEDS)
    it(`forage, seed ${seed}: on a seed head, then on the ground below; works each seed in its bill, and the husk falls`, () => {
      const { rows } = traceBehavior('House Finch', 'yard', 'forage', seed);
      const seeds = husked(rows);
      expect(seeds.map((s) => s.state), 'where it eats them').toEqual(['perch', 'perch', 'ground', 'ground']);
      for (const s of seeds) {
        expect(s.bites, 'small bill movements').toBeGreaterThanOrEqual(5);
        expect(s.turned, 'turned over, radians').toBeGreaterThan(3);
        expect(s.fell, 'the husk falls').toBe(true);
      }
      expect(rows.every((r) => !r.carry || r.chipsFalling === 0), 'and is gone before the next seed').toBe(true);
      const [lo, hi] = FOOD_SITES.yard.seedHeads!.x;
      for (const r of rows.filter((r) => r.carry && r.state === 'ground')) {
        expect(r.x, 'below the weeds').toBeGreaterThan(lo - 9);
        expect(r.x).toBeLessThan(hi + 3);
      }
    });

  for (const seed of SEEDS)
    it(`feedTogether, seed ${seed}: some on the weeds, others on the ground below, no two as one bird`, () => {
      const { birds, size } = traceBehavior('House Finch', 'yard', 'feedTogether', seed);
      const eaten = birds.map((b) => husked(b.rows));
      expect(eaten.filter((e) => e.length >= 3).length, 'birds husking seeds, but for one at most').toBeGreaterThanOrEqual(birds.length - 1);
      const up = eaten.filter((e) => e.every((s) => s.state === 'perch')).length;
      const down = eaten.filter((e) => e.every((s) => s.state === 'ground')).length;
      expect(up, 'on the weeds').toBeGreaterThanOrEqual(3);
      expect(down, 'on the ground').toBeGreaterThanOrEqual(5);
      expect(up + down, 'each keeps to its place').toBe(birds.length);
      // Once the last bird is down and feeding.
      const settled = Math.max(...eaten.map((e) => e[0].t));
      birds[0].rows.forEach((q, k) => {
        if (q.t < settled) return;
        const at = birds.map((b) => b.rows[k]);
        for (let i = 0; i < at.length; i++)
          for (let j = i + 1; j < at.length; j++) expect(Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y) / size, `gap at ${q.t} s`).toBeGreaterThan(MIN_GAP - 0.02);
      });
    });

  for (const species of ['House Finch', 'Red Crossbill']) for (const seed of SEEDS)
    it(`${species} flyTogether, seed ${seed}: all up within a second or two, one flock in the air going one way, down in one place`, () => {
      const { birds, size } = traceBehavior(species, 'yard', 'flyTogether', seed);
      const flights = birds.map((b) => b.rows.filter((r) => r.state === 'air'));
      expect(flights.every((a) => a.length > 0), 'every bird lifts off').toBe(true);
      const up = flights.map((a) => a[0].t), down = flights.map((a) => a[a.length - 1].t);
      expect(Math.max(...up) - Math.min(...up), 'the rest follow the first').toBeLessThan(2);
      expect(Math.min(...down) - Math.max(...up), 'seconds with all of them in the air').toBeGreaterThan(1);
      const way = new Set(flights.flatMap((a) => a.filter((r, k) => k && Math.abs(r.x - a[k - 1].x) > 0.25).map((r) => r.facing)));
      expect(way.size, 'ways they fly').toBe(1);
      // Midway: together, but no two as one bird.
      const t = (Math.max(...up) + Math.min(...down)) / 2;
      const mid = birds.map((b) => b.rows.reduce((a, r) => (Math.abs(r.t - t) < Math.abs(a.t - t) ? r : a)));
      const xs = mid.map((r) => r.x);
      expect((Math.max(...xs) - Math.min(...xs)) / size, 'one flock, body lengths across').toBeLessThan(8);
      const end = birds.map((b) => b.rows[b.rows.length - 1]).sort((a, b) => a.x - b.x);
      expect(end.every((r) => r.state === 'ground'), 'down on one patch of ground').toBe(true);
      expect((end[end.length - 1].x - end[0].x) / size, 'body lengths across').toBeLessThan(birds.length * 0.5);
      const gaps = end.slice(1).map((r, k) => (r.x - end[k].x) / size);
      expect(Math.min(...gaps), 'apart').toBeGreaterThanOrEqual(MIN_GAP);
      expect(Math.max(...gaps) / Math.min(...gaps), 'a loose bunch, not an even row').toBeGreaterThan(1.5);
      // To the nearest row: one bird of 100 flocks stood a little short of its own.
      expect(new Set(end.map((r) => Math.round(r.depth / (0.35 * size)))).size, 'rows deep').toBe(3);
      expect(Math.abs(end[7].x - birds.reduce((a, b) => a + b.rows[0].x, 0) / birds.length), 'somewhere else').toBeGreaterThan(20);
    });

  for (const seed of SEEDS)
    it(`sing, seed ${seed}: from high in a tree, song after song`, () => {
      const { rows } = traceBehavior('House Finch', 'yard', 'sing', seed);
      const singing = rows.filter((r) => r.speech?.startsWith('\u266a'));
      expect(Math.min(...singing.map((r) => r.alt)), 'high').toBeGreaterThan(20);
      expect(singing.at(-1)!.t - singing[0].t, 'seconds of song').toBeGreaterThan(10);
      expect(singing.some((r) => r.beakOpen > 0.9), 'bill open').toBe(true);
    });
});

describe('Blackbirds (research/birds/icteridae.md)', () => {
  const BREWERS = 'Brewer’s Blackbird', COWBIRD = 'Brown-headed Cowbird', LARK = 'Western Meadowlark';
  /** The times a value goes up past a level. */
  const ups = (rows: Row[], of: (r: Row) => number, over: number) => rows.filter((r, i) => i && of(r) > over && of(rows[i - 1]) <= over);
  const walking = (rows: Row[]) => rows.filter((r) => r.state === 'ground' && r.stride !== 0);
  const inAir = (rows: Row[]) => rows.filter((r) => r.state === 'air');

  for (const [species, scene] of [[BREWERS, 'yard'], [BREWERS, 'beach'], [COWBIRD, 'yard'], [LARK, 'yard']] as const)
    for (const seed of SEEDS)
      it(`${species} forage (${scene}), seed ${seed}: walks, never hops, and finds something at every stop`, () => {
        const { rows, takes, size } = traceBehavior(species, scene, 'forage', seed);
        const down = rows.slice(rows.findIndex((r) => r.state === 'ground'));
        expect(Math.max(...down.map((r) => r.y)), 'feet on the ground').toBeLessThan(0.05);
        expect(walking(down).length / 30, 'seconds walking').toBeGreaterThan(0.25);
        expect(Math.max(...down.map((r) => r.x)) - Math.min(...down.map((r) => r.x)), 'gets about').toBeGreaterThan(size * 0.2);
        expect(takes.length, 'takes').toBeGreaterThanOrEqual(4);
        for (const k of takes) expect(k.gap, 'bill at the food').toBeLessThan(0.3);
      });

  it("Brewer's Blackbird forage: the head jerks forward at every step, the tail low", () => {
      const walk = SEEDS.flatMap((seed) => walking(traceBehavior(BREWERS, 'yard', 'forage', seed).rows));
      const jerks = ups(walk, (r) => r.headThrust, 0).length;
      const steps = walk.filter((r, i) => i && Math.sign(r.stride) !== Math.sign(walk[i - 1].stride)).length;
      expect(steps, 'steps').toBeGreaterThan(8);
      expect(jerks / steps, 'jerks a step').toBeGreaterThan(0.7);
      expect(jerks / steps, 'jerks a step').toBeLessThan(1.4);
      expect(Math.max(...walk.map((r) => r.tailAngle)), 'tail').toBeLessThan(0.2);
  });

  for (const seed of SEEDS) {
    it(`Brewer's Blackbird sing, seed ${seed}: one short note, again and again`, () => {
      const { rows } = traceBehavior(BREWERS, 'yard', 'sing', seed);
      const notes = ups(rows, (r) => r.beakOpen, 0.3);
      expect(notes.length, 'notes').toBe(3);
      notes.slice(1).forEach((n, i) => expect(n.t - notes[i].t, 'a pause between').toBeGreaterThan(0.6));
    });

    it(`Brewer's Blackbird chorus, seed ${seed}: calls from the trees, does not sing, and stays there for the night`, () => {
      const { birds, size } = traceBehavior(BREWERS, 'yard', 'chorus', seed);
      const inTree = (r: Row) => r.state === 'perch' && r.y > 12;
      expect(birds.filter((b) => inTree(b.rows.at(-1)!)).length / birds.length, 'in the trees at the end').toBe(1);
      expect(birds.some((b) => b.rows.some((r) => r.speech?.includes('ksh-eeek'))), 'sings').toBe(false);
      expect(noisy(birds, inTree), 'share of the time two or more call at once').toBeGreaterThan(0.35);
      expect(apart(birds, (r) => inTree(r) && r.t > 4, size), 'nearest two, once settled').toBeGreaterThanOrEqual(MIN_GAP - 0.01);
    });

    for (const [species, scene] of [[BREWERS, 'yard'], [BREWERS, 'beach'], ['Red-winged Blackbird', 'yard']] as const)
      it(`${species} chorus (${scene}), seed ${seed}: spread over the limbs as they call, each bird whole in the scene`, () => {
        const { birds, size } = traceBehavior(species, scene, 'chorus', seed);
        const high = birds.map((b) => b.rows.filter((r) => r.state === 'perch' && r.y > 12));
        for (const r of high.flat()) expect(Math.min(r.x, STAGE.width - r.x), 'from the edge of the scene').toBeGreaterThan(size * 0.5);
        expect(apart(birds, (r) => r.state === 'perch' && r.y > 12 && r.t > 4 && r.t < 8, size), 'nearest two, body lengths').toBeGreaterThan(0.4);
      });

    it(`Brown-headed Cowbird forage, seed ${seed}: the tail cocked as it walks and pecks`, () => {
      const { rows, takes } = traceBehavior(COWBIRD, 'yard', 'forage', seed);
      const rest = rows.at(-1)!.tailAngle;
      const walk = walking(rows).filter((r) => r.t > takes[0].t);
      expect(Math.min(...walk.map((r) => r.tailAngle)) - rest, 'tail over its rest, walking').toBeGreaterThan(0.5);
      for (const k of takes) expect(rows.find((r) => r.t >= k.t)!.tailAngle - rest, 'tail over its rest, pecking').toBeGreaterThan(0.5);
    });

    it(`Brown-headed Cowbird fly, seed ${seed}: straight, the wings beating all the way`, () => {
      const air = inAir(traceBehavior(COWBIRD, 'yard', 'fly', seed).rows).slice(3, -8);
      // The longest it holds its wings still.
      let still = 0, longest = 0;
      air.forEach((r, i) => i && (longest = Math.max(longest, (still = r.wings === 'folded' || Math.abs(r.flap - air[i - 1].flap) < 0.02 ? still + 1 : 0))));
      expect(longest / 30, 'seconds with the wings still').toBeLessThan(0.15);
    });

    it(`Brown-headed Cowbird bowDisplay, seed ${seed}: faces the other, fluffs up, pumps his wings and bows as he folds them, lowest to a male, who bows back`, () => {
      const { rows, size } = traceBehavior(COWBIRD, 'yard', 'bowDisplay', seed);
      // From the wings going out to the bow after them.
      const bows = rows.filter((r, i) => i && r.state === 'ground' && r.wings === 'open' && rows[i - 1].wings === 'folded' && r.puff > 0.5);
      expect(bows.length, 'displays').toBe(3);
      for (const b of bows) {
        const run = rows.filter((r) => r.t >= b.t && r.t < b.t + 3);
        const shut = run.findIndex((r) => r.wings === 'folded');
        const out = run.slice(0, shut);
        const other = b.others[0];
        expect(Math.sign(other[0] - b.x), 'faces it').toBe(b.facing);
        expect(Math.abs(other[0] - b.x) / size, 'beside it, body lengths').toBeLessThan(1.8);
        expect(reversals(out.map((r) => r.flap)), 'wings pumped').toBeGreaterThanOrEqual(5);
        expect(Math.max(...out.map((r) => r.puff)), 'fluffed').toBeGreaterThan(0.9);
        expect(Math.max(...out.map((r) => r.tailFan)), 'tail spread').toBeGreaterThan(0.9);
        const low = Math.min(...run.slice(shut).map((r) => r.bill[1])), up = Math.max(...out.map((r) => r.bill[1]));
        expect(low, 'bows').toBeLessThan(up - size * 0.25);
      }
    });

    it(`Western Meadowlark forage, seed ${seed}: the shut bill goes into the ground and opens a hole there, with the food in it`, () => {
      const { rows, pecks } = traceBehavior(LARK, 'yard', 'forage', seed);
      const inGround = rows.filter((r) => r.state === 'ground' && r.bill[1] <= -0.1);
      const probes: Row[][] = [];
      for (const r of inGround) (probes.at(-1) && r.t - probes.at(-1)!.at(-1)!.t < 0.05 ? probes.at(-1)! : probes[probes.push([]) - 1]).push(r);
      const pries = probes.filter((p) => Math.max(...p.map((r) => r.beakOpen)) > 1);
      expect(pries.length, 'pries').toBeGreaterThanOrEqual(1);
      for (const p of pries) {
        const open = p.findIndex((r) => r.beakOpen > 0.05), wide = p.findIndex((r) => r.beakOpen > 0.95);
        expect(open, 'in with the bill shut, frames').toBeGreaterThanOrEqual(3);
        expect(p[wide].holes.some((h) => Math.abs(h[0] - p[wide].bill[0]) < 0.6 && h[1] < 0 && h[2] > 0.6), 'makes a hole').toBe(true);
        expect(p.slice(wide).some((r) => r.prey && Math.abs(r.prey[0] - r.bill[0]) < 0.5 && r.prey[1] < 0), 'food in the hole').toBe(true);
      }
      // The rest, picked up off the surface.
      expect(pecks.length, 'pecks').toBeGreaterThanOrEqual(1);
    });

    it(`Western Meadowlark postSong, seed ${seed}: head thrown back to sing, and the tail snaps open with each call only`, () => {
      const { rows } = traceBehavior(LARK, 'yard', 'postSong', seed);
      const sat = rows.filter((r) => r.state === 'perch');
      const song = sat.filter((r) => r.speech?.startsWith('♪') && r.beakOpen > 0.3);
      expect(ups(sat, (r) => +!!r.speech?.startsWith('♪'), 0.5).length, 'songs').toBe(2);
      expect(Math.min(...song.map((r) => r.head)), 'head back').toBeGreaterThan(0.7);
      expect(Math.max(...song.map((r) => r.tailFan)), 'tail shut in the song').toBeLessThan(0.2);
      const snaps = ups(sat.slice(3), (r) => r.tailFan, 0.6);
      expect(snaps.length, 'snaps').toBe(4);
      for (const r of snaps) expect(r.speech, 'with a call').toBe('chupp');
    });
  }

  it('Brown-headed Cowbird bowDisplay: the bill to the ground before a male, who bows back, not before a female', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 12; seed++)
      withRandom(seededRandom(seed), () => {
        const him = new (SPECIES.find((c) => c.taxon.common === COWBIRD)!)(new World(HABITATS.yard));
        him.perform('bowDisplay');
        let low = Infinity, back = 0, other: Bird | undefined;
        while (him.current) {
          him.world.step(1 / 30);
          him.update(1 / 30);
          other ??= him.party[0];
          if (him.onGround && him.pose.puff > 0.5) low = Math.min(low, him.billTip().y);
          if (other && other.pose.wings === 'open' && other.pose.puff > 0.9 && other.onGround) back++;
        }
        const female = other!.variant === 'female';
        seen.add(other!.variant);
        if (female) expect(low, `seed ${seed}: to a female, bill above the ground`).toBeGreaterThan(0.5);
        else expect(low, `seed ${seed}: to a male, bill to the ground`).toBeLessThan(0.15);
        expect(back / 30 > 1, `seed ${seed}: the other bows back`).toBe(!female);
      });
    expect(seen.size, 'both met').toBe(2);
  });

  const bowing = (b: Bird) => b.onGround && b.current === 'bowDisplay' && b.pose.wings === 'open' && b.pose.puff > 0.8;

  for (const seed of SEEDS) {
    it(`Brown-headed Cowbird bowDisplay, seed ${seed}: only a male displays, to a female too when it is she who starts it`, () =>
      withRandom(seededRandom(seed), () => {
        const her = new (SPECIES.find((c) => c.taxon.common === COWBIRD)!)(new World(HABITATS.yard), true, 'female');
        her.perform('bowDisplay');
        let shows = 0, on = false;
        while (her.current) {
          her.world.step(1 / 30);
          her.update(1 / 30);
          expect(bowing(her), 'she displays').toBe(false);
          const his = her.party.some(bowing);
          if (his && !on) shows++;
          on = his;
        }
        expect(shows, 'displays to her').toBe(3);
        // And in a flock, whoever starts it.
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === COWBIRD)!)(new World(HABITATS.yard)));
        f.grow();
        for (let i = 0; i < 6000; i++) {
          f.update(1 / 30);
          expect(f.birds.filter((b) => b.variant === 'female' && bowing(b)).length, 'females displaying in a flock').toBe(0);
        }
      }));

    it(`Brown-headed Cowbird, seed ${seed}: with the flock turned off in a display or a roll, the bird that stays is soon done with it`, () =>
      withRandom(seededRandom(seed), () => {
        const make = () => {
          const f = new Flock(new (SPECIES.find((c) => c.taxon.common === COWBIRD)!)(new World(HABITATS.yard)));
          f.grow();
          return f;
        };
        // Seconds until the one that stays is free.
        const left = (f: Flock) => {
          const b = f.solo();
          const key = b.current;
          let t = 0;
          for (; b.current && b.current === key && t < 60; t += 1 / 30) f.update(1 / 30);
          return t;
        };
        const roll = make();
        roll.update(1 / 30);
        roll.perform('rollFeed');
        for (let i = 0; i < 120; i++) roll.update(1 / 30);
        expect(left(roll), 'seconds after a roll').toBeLessThan(3);
        const f = make();
        for (let i = 0; i < 36000 && !f.birds.some(bowing); i++) f.update(1 / 30);
        const him = f.birds.find(bowing);
        if (!him) return;
        // The one nearest the middle of the flock stays: him.
        f.center = () => ({ ...him.pos });
        expect(left(f), 'seconds after a display').toBeLessThan(5);
      }));
  }

  for (const seed of SEEDS)
    it(`Cedar Waxwing, seed ${seed}: with the flock turned off while two pass a berry, the bird that stays is soon done with it`, () =>
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === 'Cedar Waxwing')!)(new World(HABITATS.yard)));
        f.grow();
        // Both up on the rail or the shrub's crown, face to face and leaning in, one with the berry (lower down, two may only be plucking).
        const passing = (b: Bird) => b.current === 'forage' && !b.airborne && f.birds.some((o) => o !== b && o.current === 'forage' && !o.airborne && o.pose.facing !== b.pose.facing && Math.abs(o.pos.x - b.pos.x) < b.size * 1.5 && Math.abs(o.pos.y - b.pos.y) < 1 && b.pos.y > 4 && b.pose.neck > 1.4 && o.pose.neck > 1.4 && !!(b.pose.carry || o.pose.carry));
        for (let i = 0; i < 36000 && !f.birds.some(passing); i++) f.update(1 / 30);
        const him = f.birds.find(passing);
        if (!him) return;
        f.center = () => ({ ...him.pos });
        const b = f.solo();
        let t = 0;
        for (; b.current === 'forage' && t < 60; t += 1 / 30) f.update(1 / 30);
        expect(t, 'seconds after the flock is off').toBeLessThan(6);
      }));

  for (const [species, scene] of [[BREWERS, 'yard'], [BREWERS, 'beach'], [COWBIRD, 'yard'], ['Red-winged Blackbird', 'yard'], [LARK, 'yard']] as const)
    it(`${species} flyTogether (${scene}): all go the same way and land together on the ground, ${species === LARK ? 'farther apart than they rose' : 'no wider than they stood'}`, () =>
      withRandom(seededRandom(SEEDS[0]), () => {
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS[scene])));
        f.grow();
        const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
        const nearest = (at: { x: number; y: number }[]) => at.reduce((s, p) => s + Math.min(...at.filter((q) => q !== p).map((q) => Math.hypot(p.x - q.x, p.y - q.y))), 0) / at.length;
        let from: { x: number; y: number }[] | null = null, runs = 0, before = 0, after = 0, grown = 0, stood = 0, close = 0;
        // Six flights as they come up in the flock's own time, from wherever each finds the birds.
        for (let i = 0; i < 90000 && runs < 6; i++) {
          f.update(1 / 30);
          if (i % 30 === 0) {
            const down = f.birds.filter((b) => b.onGround);
            stood += down.length;
            close += down.filter((b) => down.some((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.depth - b.depth) < b.size * MIN_GAP - 0.02)).length;
          }
          if (f.current === 'flyTogether') from ??= f.birds.map((b) => ({ ...b.pos }));
          else if (from) {
            const at = f.birds.map((b) => ({ ...b.pos }));
            const ways = new Set(at.map((p, k) => Math.sign(p.x - from![k].x)));
            expect(ways.size, 'ways they go').toBe(1);
            expect(Math.max(...at.map((p) => p.y)), 'on the ground').toBeLessThan(0.3);
            // A bird steps clear of another as it lands: 69 of 3,049 flights ended over 5% wider than they began, by 6.3 units at most.
            const wider = spread(at.map((p) => p.x)) - spread(from.map((p) => p.x));
            if (species !== LARK) expect(wider, 'wider as they land').toBeLessThan(7);
            grown += wider;
            before += nearest(from), (after += nearest(at)), runs++;
            from = null;
          }
        }
        expect(runs, 'flights').toBe(6);
        // Between flights too, whatever they do: 0.4 to 0.9% over many flocks, 7 to 11% in one row.
        expect(close / stood, 'share of the time on another').toBeLessThan(0.045);
        if (species !== LARK) expect(grown / runs, 'wider as they land, on average').toBeLessThan(2);
        else expect(grown / runs, 'wider as they land, on average').toBeGreaterThan(1);
        if (species === LARK) expect(after / before, 'distance to the nearest, landed over risen').toBeGreaterThan(1.05);
      }));

  it('Western Meadowlark flies low, in bursts of wingbeats and short glides, its tail spread', () => {
    let glides = 0, beats = 0, high = 0;
    for (const seed of SEEDS) {
      for (const b of traceBehavior(LARK, 'yard', 'flyTogether', seed).birds) {
        const air = inAir(b.rows).slice(6, -8);
        air.forEach((r, i) => i && (Math.abs(r.flap - air[i - 1].flap) < 0.02 ? glides++ : beats++));
        // From the ground to the ground.
        const first = b.rows.findIndex((r) => r.state === 'air');
        if (air.length && b.rows[first - 1]?.state === 'ground' && b.rows.at(-1)!.state === 'ground') high = Math.max(high, ...air.map((r) => r.y));
        if (air.length > 10) expect(air[5].tailFan, 'tail spread').toBeGreaterThan(0.5);
      }
    }
    expect(glides / (glides + beats), 'share of the flight on set wings').toBeGreaterThan(0.15);
    expect(glides / (glides + beats), 'share of the flight on set wings').toBeLessThan(0.7);
    expect(high, 'height over the grass').toBeLessThan(9);
  });

  // None goes without in 640 flocks; with no second go at a seed that is left, 18 in 192.
  it('a rolling flock: one without a seed walks on to one that is left', () => {
    let dry = 0;
    for (const species of [BREWERS, COWBIRD])
      for (let k = 0; k < 20; k++) dry += traceBehavior(species, 'yard', 'rollFeed', SEEDS[0] + 100 * k).birds.filter((b) => !b.takes.length).length;
    expect(dry, 'birds without a bite in 40 flocks').toBe(0);
  });

  it('a rolling flock on the beach, from wherever it stands: one that missed the wrack goes back to it', () => {
    let runs = 0, dry = 0;
    for (let k = 0; k < 4; k++)
      withRandom(seededRandom(SEEDS[0] + 100 * k), () => {
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === BREWERS)!)(new World(HABITATS.beach)));
        f.grow();
        let from: number[] | null = null;
        for (let i = 0; i < 18000; i++) {
          f.update(1 / 30);
          if (f.current === 'rollFeed') from ??= f.birds.map((b) => b.taken);
          else if (from) {
            dry += f.birds.filter((b, j) => b.taken === from![j]).length;
            runs++;
            from = null;
          }
        }
      });
    expect(runs, 'rolls').toBeGreaterThan(10);
    // 1 bird on one of 40 seeds, else none; with no way back to the wrack, 7 to 20.
    expect(dry, 'birds without a bite').toBeLessThanOrEqual(2);
  });

  it('Western Meadowlark: no rolling flock and no roost in the trees', () => {
    const keys = behaviorsOf(SPECIES.find((c) => c.taxon.common === LARK)!).map((b) => b.key);
    expect(keys).not.toContain('rollFeed');
    expect(keys).not.toContain('chorus');
  });

  for (const [species, scene, key] of [[BREWERS, 'yard', 'rollFeed'], [BREWERS, 'beach', 'rollFeed'], [COWBIRD, 'yard', 'rollFeed'], [LARK, 'yard', 'feedTogether']] as const)
    for (const seed of SEEDS)
      it(`${species} ${key} (${scene}), seed ${seed}: the birds all eat, and the flock stands in rows, none long on another`, () => {
        const { birds, size } = traceBehavior(species, scene, key, seed);
        // Over seeds 1 to 100, 3 of the 400 runs left one bird without: stepping clear of another, it stood short of its seed.
        expect(birds.filter((b) => !b.takes.length).length, 'birds without a bite').toBeLessThanOrEqual(1);
        expect(new Set(birds.map((b) => Math.round(b.rows.at(-1)!.depth * 10))).size, 'rows').toBeGreaterThanOrEqual(3);
        let close = 0, all = 0;
        for (let i = 0; i < birds[0].rows.length; i++) {
          const g = birds.map((b) => b.rows[i]).filter((r) => r?.state === 'ground');
          for (const p of g) all++, (close += +g.some((q) => q !== p && Math.hypot(p.x - q.x, p.depth - q.depth) < size * MIN_GAP - 0.02));
        }
        expect(close / all, 'share of the time on another').toBeLessThan(0.15);
        if (key === 'rollFeed') {
          // Once they are in their rows (3 s): on foot the way the flock rolls, and over the rest.
          const rows = (b: Trace['birds'][number]) => b.rows.filter((r) => r.t >= 3);
          const mid = (i: number) => birds.reduce((s, b) => s + b.rows[i].x, 0) / birds.length;
          const dir = Math.sign(mid(birds[0].rows.length - 1) - mid(90));
          const walked = birds.map((b) => rows(b).reduce((s, r, i, a) => (i && r.state === 'ground' && a[i - 1].state === 'ground' ? s + (r.x - a[i - 1].x) * dir : s), 0) / size);
          expect(walked.reduce((s, w) => s + w, 0) / walked.length, 'body lengths a bird walks on').toBeGreaterThan(1);
          const leaps = birds.flatMap((b) => rows(b).filter((r, i, a) => i && r.state === 'air' && a[i - 1].state !== 'air'));
          expect(leaps.length, 'birds that fly over the rest').toBeGreaterThanOrEqual(2);
          const xs = birds.map((b) => b.rows.at(-1)!.x);
          expect(Math.max(...xs) - Math.min(...xs), 'as wide as its rows need').toBeGreaterThan((size * MIN_GAP * (birds.length - 1)) / 3);
          if (scene === 'yard') return;
          // From the sand on one side of the wrack to the sand on the other.
          const { x } = FOOD_SITES.beach.wrack!;
          const [near, far] = dir > 0 ? x : [x[1], x[0]];
          expect(birds.some((b) => b.rows.slice(60, 120).some((r) => r.state === 'ground' && (r.x - near) * dir < -size)), 'starts on the sand before it').toBe(true);
          expect(xs.some((q) => (q - far) * dir > size), 'ends on the sand past it').toBe(true);
          return;
        }
        const at = birds.map((b) => b.rows[Math.floor(birds[0].rows.length / 2)]?.x ?? 0);
        expect(Math.max(...at) - Math.min(...at), 'spread over the field').toBeGreaterThan(18);
      });
});

describe('Finches (research/birds/fringillidae.md)', () => {
  const CONES = FOOD_SITES.yard.cones!.units!;
  const hangs = (r: Row) => Math.abs(Math.abs(r.rotation) - Math.PI) < 0.1;
  const from = (k: { x: number; y: number }) => (CONES.some((u) => Math.hypot(u.x - k.x, u.y - k.y) < 0.1) ? 'cone' : k.y < 1 ? 'ground' : 'plant');
  const TRUNK = (FOOD_SITES.yard.cones!.x[0] + FOOD_SITES.yard.cones!.x[1]) / 2;
  /** Whether no cone at about the height of this one is farther out on its side of the tree. */
  const outer = (k: { x: number; y: number }) => CONES.every((u) => Math.abs(u.y - k.y) > 1.2 || (u.x - TRUNK) * Math.sign(k.x - TRUNK) <= Math.abs(k.x - TRUNK) + 0.6);
  /** Each thing it had in its bill: from when to when, and how it was worked. */
  const held = (rows: Row[]) => {
    const out: { from: Row; secs: number; bites: number; fell: boolean; items: string[] }[] = [];
    let i0 = -1;
    rows.forEach((r, i) => {
      if (r.carry && i0 < 0) i0 = i;
      if (r.carry || i0 < 0) return;
      const run = rows.slice(i0, i);
      out.push({ from: run[0], secs: r.t - run[0].t, bites: run.filter((q, k) => k && q.beakOpen > 0.3 && run[k - 1].beakOpen <= 0.3).length, fell: rows.slice(i0, i + 3).some((q) => q.chipsFalling > 0), items: [...new Set(run.map((q) => q.carry!))] });
      i0 = -1;
    });
    return out;
  };

  /** Every bird of a flock at a share of the way, from the last one up to the first one down (circling, 4 s at most). */
  const underWay = (birds: { rows: Row[] }[]) => {
    const up = Math.max(...birds.map((b) => b.rows.find((r) => r.state === 'air')!.t));
    const over = Math.min(...birds.map((b) => [...b.rows].reverse().find((r) => r.state === 'air')!.t), up + 4);
    return (k: number) => birds.map((b) => b.rows.find((r) => r.t >= up + (over - up) * k)!);
  };

  for (const [species, call] of [['American Goldfinch', 'per-chick-o-ree'], ['Pine Siskin', 'tit-i-tit'], ['Purple Finch', 'pik'], ['Evening Grosbeak', 'peer'], ['House Finch', 'cheep'], ['Red Crossbill', 'kip-kip']] as const)
    it(`${species} fly: calls as its wings beat and carry it up, not on the dip; wings folded at the top and on the way down`, () => {
      let calling = 0, up = 0, calls = 0, folded = 0, down = 0, shut = 0, top = 0;
      for (const seed of SEEDS) {
        const air = traceBehavior(species, 'yard', 'fly', seed).rows.filter((r) => r.state === 'air');
        air.forEach((r, i) => {
          if (i < 15 || i > air.length - 20) return;
          const rise = air[i + 1].y - air[i - 1].y;
          if (r.beakOpen > 0.5) {
            calling++;
            if (!(air[i - 1].beakOpen > 0.5) && air.slice(i, i + 3).some((q) => q.speech?.startsWith(call))) calls++;
            if (r.wings === 'open') up++;
          }
          if (r.wings === 'folded') (folded++, rise < 0 && shut++);
          if (rise < -0.3) (down++, r.wings === 'folded' && top++);
        });
      }
      expect(calls, 'calls').toBeGreaterThanOrEqual(3);
      expect(up / calling, 'of its calling with the wings beating').toBeGreaterThan(0.95);
      expect(shut / folded, 'of the time with folded wings on the way down').toBeGreaterThan(0.5);
      expect(top / down, 'of the way down with folded wings').toBeGreaterThan(0.5);
    });

  for (const seed of SEEDS) {
    it(`Purple Finch forage, seed ${seed}: at the tips of the fir's boughs and in the shrub; each seed turned, cracked, the husk falling, 2 to 3 seconds`, () => {
      const { rows, takes } = traceBehavior('Purple Finch', 'yard', 'forage', seed);
      const cones = takes.filter((k) => from(k) === 'cone');
      expect(cones.length, 'seeds out of cones').toBe(4);
      for (const k of cones) expect(outer(k), `the cone at ${k.x}, ${k.y} at the end of its bough`).toBe(true);
      expect(takes.filter((k) => from(k) === 'plant').length, 'berries').toBe(2);
      expect(rows.some(hangs), 'upside down').toBe(false);
      for (const h of held(rows)) {
        expect(h.secs, 'seconds a seed').toBeGreaterThan(1.9);
        expect(h.secs).toBeLessThan(3);
        expect(h.bites, 'small bill movements').toBeGreaterThanOrEqual(12);
        expect(h.fell, 'the husk falls').toBe(true);
      }
    });

    it(`Pine Siskin forage, seed ${seed}: from cone to cone, often upside down, then a seed head`, () => {
      const { rows, takes } = traceBehavior('Pine Siskin', 'yard', 'forage', seed);
      const cones = takes.filter((k) => from(k) === 'cone');
      expect(cones.length, 'cones').toBe(3);
      expect(cones.filter((k) => hangs(rows.find((r) => r.t >= k.t)!)).length, 'of them hanging').toBe(2);
      expect(takes.filter((k) => from(k) === 'plant').length, 'seeds off a seed head').toBe(2);
      for (const k of takes) expect(k.gap, 'the bill at the seed').toBeLessThan(0.6);
      for (const h of held(rows)) (expect(h.secs).toBeGreaterThan(1.9), expect(h.secs).toBeLessThan(3), expect(h.fell).toBe(true));
    });

    it(`Evening Grosbeak forage, seed ${seed}: works the flesh off a berry, cracks the stone, swallows what is in it, the shell falling; up in the shrub and on the ground`, () => {
      const { rows, takes } = traceBehavior('Evening Grosbeak', 'yard', 'forage', seed);
      expect(takes.map(from)).toEqual(['plant', 'plant', 'ground', 'ground']);
      const all = held(rows);
      expect(all.map((h) => h.items)).toEqual([['berry', 'seed'], ['berry', 'seed'], ['seed'], ['seed']]);
      for (const h of all) (expect(h.fell, 'the shell falls').toBe(true), expect(h.secs, 'longer than a small seed').toBeGreaterThan(2.4));
      expect(rows.filter((r, i) => r.swallow > 0.5 && !(rows[i - 1].swallow > 0.5)).length, 'swallowed').toBe(4);
    });

    it(`Pine Siskin feedTogether, seed ${seed}: all over one tree, every way up, calling all the while; then all leave at once, circle, and come down`, () => {
      const { birds } = traceBehavior('Pine Siskin', 'yard', 'feedTogether', seed);
      expect(birds.every((b) => b.takes.length > 0 && b.takes.every((k) => from(k) === 'cone')), 'every bird fed from a cone').toBe(true);
      const at = birds.flatMap((b) => b.takes.map((k) => hangs(b.rows.find((r) => r.t >= k.t)!)));
      const upside = at.filter(Boolean).length / at.length;
      expect(upside, 'upside down').toBeGreaterThan(0.25);
      expect(upside).toBeLessThan(0.8);
      const off = birds.map((b) => b.rows.find((r) => r.state === 'air' && r.t > b.takes.at(-1)!.t)!.t);
      const leave = Math.min(...off);
      expect(Math.max(...off) - leave, 'seconds from the first off to the last').toBeLessThan(0.3);
      // Somebody calls in nearly every second they feed.
      const secs = Array.from({ length: Math.floor(leave) - 5 }, (_, i) => i + 5);
      expect(secs.filter((t) => birds.some((b) => b.rows.some((r) => r.t >= t && r.t < t + 1 && r.speech))).length / secs.length, 'seconds with a call').toBeGreaterThan(0.6);
      for (const { rows } of birds) {
        const away = rows.filter((r) => r.t > leave && r.state === 'air');
        expect(away.filter((r, i) => i && r.facing !== away[i - 1].facing).length, 'turns, circling').toBeGreaterThanOrEqual(2);
        expect(rows.at(-1)!.x, 'in the next tree').toBeGreaterThan(60);
      }
    });

    it(`Purple Finch feedTogether, seed ${seed}: a small flock at the ends of the boughs`, () => {
      const { birds } = traceBehavior('Purple Finch', 'yard', 'feedTogether', seed);
      expect(birds.length).toBe(12);
      const takes = birds.flatMap((b) => b.takes);
      expect(birds.every((b) => b.takes.length > 1)).toBe(true);
      expect(takes.filter(outer).length / takes.length, 'at the end of a bough').toBeGreaterThan(0.6);
    });

    it(`American Goldfinch feedTogether, seed ${seed}: all on the seed heads, close by one another, calling as they fly from one to the next`, () => {
      const { birds, size } = traceBehavior('American Goldfinch', 'yard', 'feedTogether', seed);
      expect(birds.length, 'a small flock').toBe(12);
      for (const b of birds) (expect(b.takes.length, 'seeds').toBeGreaterThanOrEqual(3), expect(b.takes.every((k) => from(k) === 'plant')).toBe(true));
      const flights = birds.map((b) => b.rows.filter((r, i) => r.t > b.takes[0].t && r.state === 'air' && b.rows[i - 1].state !== 'air').length);
      expect(flights.reduce((a, n) => a + n, 0) / birds.length, 'flights to another plant, a bird').toBeGreaterThan(1.2);
      expect(birds.some((b) => b.rows.some((r) => r.t > b.takes[0].t && r.state === 'air' && r.beakOpen > 0.5 && r.speech)), 'calling on the way').toBe(true);
      let [beside, all] = [0, 0];
      for (let t = 6; t <= 14; t++) {
        const sit = birds.map((b) => b.rows.find((r) => r.t >= t)!).filter((r) => r.state === 'perch');
        all += sit.length;
        beside += sit.filter((r) => sit.some((q) => q !== r && Math.hypot(q.x - r.x, q.y - r.y) < 0.6 * size)).length;
      }
      expect(beside / all, 'of the time with another beside it').toBeGreaterThan(0.5);
    });

    it(`Evening Grosbeak feedTogether, seed ${seed}: noisy, each bird back and forth between shrub, tree and ground`, () => {
      const { birds, size } = traceBehavior('Evening Grosbeak', 'yard', 'feedTogether', seed);
      const drawn = birds.map((b) => b.rows.map((r, i) => ({ x: r.x, y: r.y - r.depth, down: r.state !== 'air' && r.x === b.rows[i - 1]?.x })));
      expect(mergedFor(drawn, size, MIN_GAP / 2), 'seconds one stands on the spot of another').toBeLessThanOrEqual(0.51);
      const where = birds.map((b) => new Set(b.takes.map(from)));
      // Up in the shrub each has room to be told from the next. One berry in the run may miss it.
      const gaps = birds.flatMap((b) => b.takes.filter((k) => from(k) === 'plant').map((k) => {
        const at = (o: BirdTrace) => o.rows.find((r) => r.t >= k.t)!;
        return Math.min(...birds.filter((o) => o !== b && at(o).state === 'perch').map((o) => Math.hypot(at(o).x - at(b).x, at(o).y - at(b).y) / size));
      }));
      expect(gaps.filter((d) => d < 0.4).length, 'berries taken on top of another bird').toBeLessThanOrEqual(1);
      expect(where.filter((w) => w.has('plant') && w.has('ground')).length / birds.length, 'feed both up and down').toBeGreaterThan(0.5);
      expect(birds.filter((b) => b.rows.some((r) => r.state === 'perch' && r.y > 14 && r.t > 1)).length / birds.length, 'up in the oak').toBeGreaterThan(0.35);
      expect(birds.reduce((n, b) => n + b.rows.filter((r, i) => i && r.speech && !b.rows[i - 1].speech).length, 0), 'calls').toBeGreaterThan(55);
    });

    it(`flyTogether, seed ${seed}: siskins and goldfinches go as one flock, each bird rising and falling on its own`, () => {
      for (const species of ['Pine Siskin', 'American Goldfinch'] as const) {
        const { birds } = traceBehavior(species, 'yard', 'flyTogether', seed);
        const now = underWay(birds);
        expect(now(0.5).every((r) => r.state === 'air'), 'all in the air').toBe(true);
        for (const k of [0.35, 0.42, 0.5, 0.58]) {
          const beating = now(k).filter((r) => r.wings === 'open').length / birds.length;
          expect(beating, 'some climb').toBeGreaterThan(0.05);
          expect(beating, 'while others drop').toBeLessThan(0.95);
        }
      }
    });
  }

  for (const seed of SEEDS) {
    it(`Pine Siskin, seed ${seed}: circling, the turn runs through the flock, never most of it edge-on at once, and the flock keeps its width`, () => {
      for (const key of ['flyTogether', 'feedTogether']) {
        const { birds, size } = traceBehavior('Pine Siskin', 'yard', key, seed);
        const n = Math.min(...birds.map((b) => b.rows.length));
        let most = 0;
        for (let k = 0; k < n; k++) most = Math.max(most, birds.filter((b) => Math.abs(b.rows[k].roll) > 1.2).length / birds.length);
        expect(most, `${key}: the most of the flock edge-on in one moment`).toBeLessThanOrEqual(0.5);
        expect(most, 'they do turn').toBeGreaterThan(0);
        // From the first turn to the last, the way back between them included.
        const turning = Array.from({ length: n }, (_, k) => k).filter((k) => birds.some((b) => Math.abs(b.rows[k].roll) > 1.2));
        const wide = Array.from({ length: turning.at(-1)! - turning[0] }, (_, i) => turning[0] + i).map((k) => Math.max(...birds.map((b) => b.rows[k].x)) - Math.min(...birds.map((b) => b.rows[k].x)));
        expect(Math.min(...wide) / size, `${key}: body lengths across while it circles`).toBeGreaterThan(2);
      }
    });

    it(`in a flock, seed ${seed}: a bird that hung upside down is upright again when it idles or calls`, () => {
      for (const species of ['House Finch', 'Purple Finch', 'Pine Siskin', 'American Goldfinch', 'Red Crossbill', 'Evening Grosbeak'])
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((s) => s.taxon.common === species)!)(new World(HABITATS.yard)));
          f.grow();
          const since = new Map<Bird, number>();
          const over = (b: Bird) => !b.airborne && Math.abs(b.pose.rotation) > 0.1;
          for (let i = 1; i <= 30 * 60; i++) {
            if (i % 600 === 30) for (const b of f.birds) b.perform('forage');
            // Cut off by a call, some in the middle of feeding, some halfway round as they climb over with the bill, and left to idle.
            for (const b of f.birds) if (i % 600 === 330 || (b.current === 'forage' && over(b) && Math.abs(Math.abs(b.pose.rotation) - Math.PI / 2) < 0.05)) b.perform('call');
            f.update(1 / 30);
            // A third of a second to turn upright.
            for (const b of f.birds) {
              since.set(b, over(b) && (b.current === null || b.current === 'call') ? (since.get(b) ?? 0) + 1 : 0);
              if (since.get(b)! > 10) throw new Error(`${species} upside down at ${i / 30} s, ${b.current ?? 'idle'}`);
            }
          }
        });
    });
  }

  it('flyTogether: siskins fly close together, goldfinches looser', () => {
    const wide = (species: string) => {
      let sum = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const { birds, size } = traceBehavior(species, 'yard', 'flyTogether', seed);
        const xs = underWay(birds)(0.85).map((r) => r.x);
        sum += (Math.max(...xs) - Math.min(...xs)) / size / 8;
      }
      return sum;
    };
    expect(wide('American Goldfinch') / wide('Pine Siskin'), 'how much wider 12 goldfinches fly than 24 siskins').toBeGreaterThan(1.25);
  });

  it('American Goldfinch forage: mostly upright on the head, bending down to it and fluttering for balance; now and then upside down', () => {
    let up = 0, down = 0, flutters = 0;
    const runs = 12;
    for (let seed = 1; seed <= runs; seed++) {
      const { rows, takes } = traceBehavior('American Goldfinch', 'yard', 'forage', seed);
      expect(takes.length).toBe(6);
      for (const k of takes) {
        const r = rows.find((q) => q.t >= k.t)!;
        if (hangs(r)) down++;
        else (up++, expect(k.y, 'below its feet, or level with them').toBeLessThan(r.y + 0.6));
      }
      for (const h of held(rows)) (expect(h.secs).toBeGreaterThan(1.9), expect(h.secs).toBeLessThan(3), expect(h.fell).toBe(true));
      if (rows.some((r, i) => i && r.state === 'perch' && r.wings === 'open' && Math.abs(r.flap - rows[i - 1].flap) > 0.1)) flutters++;
    }
    expect(up / (up + down), 'upright').toBeGreaterThan(0.55);
    expect(down, 'upside down').toBeGreaterThan(0);
    expect(flutters, 'runs with fluttering').toBeGreaterThanOrEqual(runs - 1);
  });

  it('flocks are as big as the research has them', () => {
    const size = (name: string) => SPECIES.find((s) => s.taxon.common === name)!;
    for (const [name, n] of [['Purple Finch', 12], ['American Goldfinch', 12]] as const) {
      const f = new Flock(new (size(name))(new World(HABITATS.yard)));
      f.grow();
      expect(f.lead.ecology.flockSize, name).toBe(n);
      expect(f.birds.length, name).toBe(n);
    }
  });
});

describe('Seed heads: the bill lands on one', () => {
  // Each take off the ground is within half a head's width (0.5) of a head that is drawn there.
  for (const [species, key] of [['House Finch', 'forage'], ['House Finch', 'feedTogether'], ['Pine Siskin', 'forage'], ['American Goldfinch', 'forage'], ['American Goldfinch', 'feedTogether'], ['Black-headed Grosbeak', 'crackSeed'], ['Lazuli Bunting', 'crackSeed']] as const)
    for (const seed of SEEDS)
      it(`${species} ${key}, seed ${seed}`, () => {
        const { birds } = traceBehavior(species, 'yard', key, seed);
        // Not those out of a cone (a siskin takes both).
        const takes = birds.flatMap((b) => b.takes).filter((k) => k.y > 2 && !FOOD_SITES.yard.cones!.units!.some((u) => Math.hypot(u.x - k.x, u.y - k.y) < 0.1));
        expect(takes.length, 'seeds taken on the weeds').toBeGreaterThan(0);
        for (const k of takes) expect(Math.min(...FOOD_SITES.yard.seedHeads!.units!.map((u) => Math.hypot(u.x - k.x, u.y - k.y))), `to the nearest head at ${k.t} s`).toBeLessThan(0.5);
      });
});

describe('Common Raven: roll in flight', () => {
  const Raven = SPECIES.find((s) => s.taxon.common === 'Common Raven')!;
  // From all across the scene, both sides of the middle, where it has to come back on itself to roll.
  for (const x of [5, 30, 40, 48, 52, 60, 70, 95])
    it(`from x ${x}: rolls the way it flies, never tail first`, () =>
      withRandom(seededRandom(x), () => {
        const bird = new Raven(new World(HABITATS.yard));
        bird.pos = { x, y: 20 };
        bird.airborne = true;
        bird.perform('barrelRoll');
        let over = 0;
        for (let i = 0; i < 60 * 20 && bird.current === 'barrelRoll'; i++) {
          const from = bird.pos.x;
          bird.world.step(1 / 60);
          bird.update(1 / 60);
          if (bird.pose.roll < 3) continue;
          over++;
          expect((bird.pos.x - from) * bird.pose.facing, `frame ${i}`).toBeGreaterThan(0);
        }
        expect(over / 60, 'seconds on its back').toBeGreaterThan(0.3);
      }));
});

describe('Preen and stretch (Bird.preen)', () => {
  for (const [species, scene] of [['House Finch', 'yard'], ['Mallard', 'beach'], ['Killdeer', 'beach'], ['Bald Eagle', 'beach']] as const)
    it(`${species}: ends in a small fluff and shake of the feathers`, () => {
      const { rows } = traceBehavior(species, scene, 'preen', 1);
      const shake = rows.filter((r) => r.puff > 0);
      const turned = shake.map((r) => r.shake);
      expect(shake.length / 30, 'seconds with the feathers out').toBeGreaterThan(0.5);
      expect(shake.length / 30, 'soon over').toBeLessThan(0.9);
      expect(Math.max(...shake.map((r, i) => (i ? Math.abs(r.puff - shake[i - 1].puff) : 0))), 'they lift and sink softly').toBeLessThan(0.07);
      expect(Math.max(...shake.map((r) => r.puff)), 'only a little fluffed').toBeLessThan(0.3);
      expect(Math.max(...turned) - Math.min(...turned), 'a tremor').toBeGreaterThan(0);
      expect(Math.max(...turned) - Math.min(...turned), 'the body hardly moves').toBeLessThan(0.03);
      expect(shake.every((r) => r.wings === 'folded' && r.tailFan === 0), 'wings and tail closed').toBe(true);
      const end = rows[rows.length - 1];
      expect([end.puff, end.shake, end.wings], 'then settles').toEqual([0, 0, 'folded']);
    });

  it('a fluffed-out bird has a bigger body, not a bigger head', () => {
    for (const C of SPECIES) {
      const bird = new C(new World(HABITATS.yard));
      const { b, hr } = bird.frame;
      bird.pose.puff = 1;
      expect(bird.frame.b, C.taxon.common).toBeGreaterThan(b);
      expect(bird.frame.hr, C.taxon.common).toBe(hr);
    }
  });
});

// Long-tailed Duck (research/birds/anatidae.md: Audubon, All About Birds, Outdoor Alabama, Animal Diversity Web, Guide to Boreal Birds).
describe('Long-tailed Duck', () => {
  for (const seed of SEEDS) {
    it(`forage, seed ${seed}: goes under with its wings half open, beats them and kicks, takes shellfish off the bottom, and is under far more than on top`, () => {
      const { rows, size, takes } = traceBehavior('Long-tailed Duck', 'beach', 'forage', seed);
      const starts = rows.flatMap((r, i) => (i && r.state === 'under' && rows[i - 1].state !== 'under' ? [i] : []));
      expect(starts.length, 'dives').toBe(3);
      expect(takes.length, 'shellfish taken').toBe(3);
      expect(Math.max(...rows.map((r) => r.y)), 'no leap').toBeLessThan(0.02 * size);
      for (const i of starts) {
        expect(rows[i].wings, 'wings open as it goes under').toBe('open');
        const n = rows.slice(i).findIndex((r) => r.state !== 'under');
        const dive = rows.slice(i, i + n);
        // The last frame or two is the surface.
        for (const r of dive.slice(0, -2)) {
          expect(r.wings).toBe('open');
          expect(r.sweep, 'held half folded').toBeGreaterThan(0.5);
          expect(Math.abs(r.flap), 'never fully spread').toBeLessThan(0.5);
        }
        expect(reversals(dive.map((r) => r.flap)), 'wing strokes').toBeGreaterThan(6);
        expect(reversals(dive.map((r) => r.stride)), 'kicks').toBeGreaterThan(6);
        expect(-Math.min(...dive.map((r) => r.y)) / size, 'depth in body lengths').toBeGreaterThan(0.35);
      }
      for (const { x, y } of takes) expect(y - new World(HABITATS.beach).floorY(x), 'the bill within a fifth of a body length of the bottom').toBeLessThan(0.2 * size);
      for (const { t } of takes) {
        const from = rows.findIndex((r) => r.t >= t - 1.5), to = rows.findIndex((r) => r.t >= t);
        expect(Math.abs(rows[to].x - rows[from].x) / size, 'still swimming along until the food is at its bill').toBeGreaterThan(0.15);
      }
      const feeding = rows.slice(starts[0], starts[2]);
      const under = feeding.filter((r) => r.state === 'under').length;
      expect(under / (feeding.length - under), 'time under over time on top').toBeGreaterThan(3);
    });

    it(`yodel, seed ${seed}: several drakes crowd round a hen; each shakes his head, lifts the tail, bows and tosses his head back calling, again and again`, () => {
      const { birds, size } = traceBehavior('Long-tailed Duck', 'beach', 'yodel', seed);
      const calls = (b: BirdTrace) => b.rows.flatMap((r, i) => (i && r.speech && !b.rows[i - 1].speech ? [i] : []));
      const drakes = birds.filter((b) => calls(b).length), hens = birds.filter((b) => !calls(b).length);
      expect(drakes.length).toBeGreaterThanOrEqual(4);
      const at = 150;
      const mid = drakes.reduce((a, b) => a + b.rows[at].x, 0) / drakes.length;
      const hen = hens.reduce((q, b) => (Math.abs(b.rows[at].x - mid) < Math.abs(q.rows[at].x - mid) ? b : q));
      for (const side of [-1, 1]) expect(drakes.filter((b) => (b.rows[at].x - hen.rows[at].x) * side > 0).length, 'drakes on each side of her').toBeGreaterThanOrEqual(2);
      const [far, near] = [Math.min(...hens.filter((b) => b !== hen).map((b) => Math.abs(b.rows[at].x - hen.rows[at].x))), Math.max(...drakes.map((b) => Math.abs(b.rows[at].x - hen.rows[at].x)))];
      expect((far - near) / size, 'the other hens clear of the ring').toBeGreaterThan(0.3);
      // On the way there, two in one lane never swap places.
      for (const p of birds) for (const q of birds) {
        const same = p.rows.slice(0, at).map((r, k) => (Math.abs(r.depth - q.rows[k].depth) < 0.02 * size ? Math.sign(r.x - q.rows[k].x) : 0)).filter(Boolean);
        if (p !== q) expect(new Set(same.slice(15)).size, 'sides').toBeLessThanOrEqual(1);
      }
      for (const b of drakes) {
        expect(Math.abs(b.rows[at].x - hen.rows[at].x) / size, 'near her').toBeLessThan(1.3);
        const cs = calls(b);
        expect(cs.length, 'calls').toBe(3);
        for (const i of cs) {
          const before = b.rows.slice(i - 45, i);
          expect(b.rows[i].facing, 'faces her').toBe(Math.sign(hen.rows[i].x - b.rows[i].x));
          expect(reversals(before.map((r) => r.headTurn)), 'head shaken from side to side').toBeGreaterThanOrEqual(4);
          expect(Math.min(...before.slice(-15).map((r) => r.neck)), 'bows first').toBeLessThan(0.2);
          const toss = b.rows.slice(i, i + 27);
          expect(Math.max(...toss.map((r) => r.head)), 'bill to the sky').toBeGreaterThan(1.5);
          expect(Math.max(...toss.map((r) => r.neck)), 'head back').toBeGreaterThan(Math.PI / 2);
          expect(reversals(toss.map((r) => r.beakOpen)), 'the bill opens on each note').toBeGreaterThanOrEqual(6);
          expect(Math.max(...toss.map((r) => r.headTurn)), 'in profile, not face on').toBeLessThan(0.05);
          expect(b.rows[i].tailAngle, 'tail high').toBeGreaterThan(1);
        }
      }
      const n = Math.min(...birds.map((b) => b.rows.length));
      for (let k = 105; k < n; k++) expect(nearest(birds.map((b) => b.rows[k]), size), `gap at ${k / 30}`).toBeGreaterThan(MIN_GAP);
    });
  }

  it('feeding in a flock: comes up clear of the others more often than not', () => {
    let [close, all] = [0, 0];
    for (let seed = 1; seed <= 10; seed++)
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === 'Long-tailed Duck')!)(new World(HABITATS.beach)));
        f.grow();
        for (let i = 0; i < 30 * 120; i++) {
          f.update(1 / 30);
          for (const b of f.birds.filter((b) => b.current === 'forage' && b.afloat)) {
            all++;
            if (f.birds.some((o) => o !== b && o.afloat && Math.hypot(o.pos.x - b.pos.x, o.depth - b.depth) < MIN_GAP * b.size)) close++;
          }
        }
      });
    // 0.26 here; 0.61 when they came up anywhere.
    expect(close / all, 'share of the time on top of another').toBeLessThan(0.4);
  });
});

// research/birds/trochilidae.md.
describe('Hummingbird displays', () => {
  const turns = (xs: number[]) => xs.filter((x, i) => i > 1 && (x - xs[i - 1]) * (xs[i - 1] - xs[i - 2]) < 0).length;
  /** No jump: the most it moves between two rows (1/30 s), in body lengths. */
  const step = ({ rows, size }: Trace) => Math.max(...rows.slice(1).map((r, i) => Math.hypot(r.x - rows[i].x, r.y - rows[i].y))) / size;

  /** He sits on a perch, not hanging in the air, while she flies in. */
  const waits = ({ rows }: Trace) => {
    const coming = rows.slice(0, rows.findIndex((r) => r.others[0]?.[0] === 51 && r.others[0][1] === 9.2)).filter((r) => r.others.length);
    expect(coming.length / 30, 'seconds she takes').toBeGreaterThan(1);
    expect(coming.every((r) => r.state === 'perch'), 'he waits perched').toBe(true);
  };

  for (const seed of SEEDS)
    it(`Rufous shuttle, seed ${seed}: back and forth in a bouncy flight just in front of a perched female, facing her with his throat flared, wings buzzing at each pass`, () => {
      const trace = traceBehavior('Rufous Hummingbird', 'yard', 'shuttle', seed);
      const { rows, size } = trace;
      const show = rows.filter((r) => r.throat > 0.95);
      expect(show.length / 30, 'seconds with the throat flared').toBeGreaterThan(4);
      for (const r of show) {
        const [x, y] = r.others[0];
        expect([x, y], 'she stays on the shrub').toEqual([51, 9.2]);
        expect(Math.sign(x - r.x), `${r.t}: facing her`).toBe(r.facing);
        expect(Math.abs(r.x - x) / size, `${r.t}: body lengths from her`).toBeLessThan(2.8);
        expect(r.state).toBe('air');
      }
      waits(trace);
      const passes = turns(show.map((r) => r.x)) + 1;
      expect(passes, 'passes').toBeGreaterThanOrEqual(10);
      expect(turns(show.map((r) => r.y)), 'a bounce to each pass').toBeGreaterThanOrEqual(passes);
      expect(show.filter((r, i) => i && r.speech && !show[i - 1].speech).length, 'a buzz at each pass').toBeGreaterThanOrEqual(passes - 1);
      expect(step(trace)).toBeLessThan(0.6);
    });

  for (const [species, dives] of [['Rufous Hummingbird', 3], ['Anna\'s Hummingbird', 2]] as const)
    for (const seed of SEEDS)
      it(`${species} dive, seed ${seed}: climbs high and dives in a J close over a female, tail spread at the bottom`, () => {
        const trace = traceBehavior(species, 'yard', 'diveDisplay', seed);
        const { rows, size } = trace;
        const tops = rows.flatMap((r, i) => (i && i < rows.length - 1 && r.y > 35 && r.y >= rows[i - 1].y && r.y > rows[i + 1].y ? [i] : []));
        expect(tops.length, 'dives').toBe(dives);
        waits(trace);
        for (const i of tops) {
          const down = rows.slice(i, i + 50);
          const low = down.reduce((a, b) => (b.y < a.y ? b : a));
          const at = down.indexOf(low);
          expect(rows[i].y - low.y, 'units down').toBeGreaterThan(25);
          expect(Math.min(...down.slice(0, at).map((r) => r.pitch)), 'steep').toBeLessThan(-0.7);
          const [x, y] = low.others[0];
          expect(Math.hypot(low.x - x, low.y - y) / size, 'body lengths from her at the bottom').toBeLessThan(2);
          expect([low.tailFan > 0.9, !!low.speech], 'tail spread and sounding at the bottom').toEqual([true, true]);
          expect(down.slice(0, at - 8).every((r) => r.tailFan < 0.1 && !r.speech), 'neither on the way down').toBe(true);
          // The climb: from the last low point before the top, slower than the dive and on a line of its own.
          const before = rows.slice(Math.max(0, i - 75), i);
          const start = before.reduce((a, b) => (b.y < a.y ? b : a));
          expect((rows[i].t - start.t) / (low.t - rows[i].t), 'times as long climbing').toBeGreaterThan(1.5);
          const mid = (low.y + rows[i].y) / 2;
          const across = (rs: typeof rows) => rs.reduce((a, b) => (Math.abs(b.y - mid) < Math.abs(a.y - mid) ? b : a)).x;
          expect(Math.abs(across(before) - across(down.slice(0, at))) / size, 'body lengths between climb and dive').toBeGreaterThan(0.8);
          const up = rows.slice(i + at, i + at + (dives === 3 ? 46 : 22));
          expect(up[up.length - 1].y - low.y, 'swings up a little way').toBeGreaterThan(2);
          expect(up.slice(1).every((r, n) => r.y >= up[n].y), 'rising all the while').toBe(true);
          if (dives === 3) expect(turns(up.map((r) => r.tailAngle)), 'tail flipped up and down').toBeGreaterThanOrEqual(8);
        }
        expect(step(trace)).toBeLessThan(0.8);
      });

  for (const seed of SEEDS)
    it(`Feed at flowers, seed ${seed}: hovers with its bill in the flower, then backs straight out`, () => {
      const { rows, takes, size } = traceBehavior('Rufous Hummingbird', 'yard', 'forage', seed);
      const flowers = HABITATS.yard.perches.filter((q) => q.kind === 'flower');
      expect(takes.length).toBe(3);
      // From the first flower to the second, close by, it doesn't go off past it and turn back.
      const slide = rows.filter((r) => r.t > takes[0].t && r.t < takes[1].t);
      expect(new Set(slide.map((r) => r.facing)).size, 'faces one way').toBe(1);
      expect((Math.max(...slide.map((r) => r.x)) - slide[slide.length - 1].x) / size, 'body lengths out past where it feeds').toBeLessThan(0.5);
      // To the third, beside it on the other side, it turns round once and doesn't back off far.
      const over = rows.filter((r) => r.t > takes[1].t && r.t < takes[2].t);
      expect(over.filter((r, i) => i && r.facing !== over[i - 1].facing).length, 'turns round once').toBe(1);
      expect((over[over.length - 1].x - Math.min(...over.slice(over.findIndex((r) => r.facing === 1)).map((r) => r.x))) / size, 'body lengths back from where it feeds').toBeLessThan(0.5);
      for (const k of takes) {
        expect(Math.min(...flowers.map((q) => Math.hypot(q.x - k.x, q.y - k.y))), 'bill to the flower').toBeLessThan(0.3);
        const i = rows.findIndex((r) => r.t >= k.t);
        const held = rows.slice(i + 2, i + 24);
        expect(Math.max(...held.map((r) => r.speed)), 'still').toBeLessThan(0.5);
        const back = rows.slice(i, i + 65).filter((r) => r.facing === rows[i].facing);
        expect(Math.max(...back.map((r) => (rows[i].x - r.x) * r.facing)) / size, 'body lengths backward').toBeGreaterThan(0.7);
      }
    });
});

// Harlequin Duck (research/birds/anatidae.md: WCS, Hinterland Who's Who, Regan 2011, Rodway 2006, Alaska Dept. of Fish and Game).
describe('Harlequin Duck', () => {
  for (const seed of SEEDS) {
    it(`forage, seed ${seed}: dives again and again into the surf, pries mussels, snails and small crabs out of the crevices, pops back up like a float, then swims with just its head under`, () => {
      const { rows, size, takes } = traceBehavior('Harlequin Duck', 'beach', 'forage', seed);
      const dives = rows.flatMap((r, i) => (i && r.state === 'under' && rows[i - 1].state !== 'under' ? [i] : []));
      expect(dives.length, 'dives').toBeGreaterThanOrEqual(3);
      expect(rows.filter((r) => r.wash !== null).length / rows.length, 'waves running').toBeGreaterThan(0.9);
      expect(Math.max(...rows.map((r) => r.splash)), 'spray as they break on the rocks').toBeGreaterThan(2);
      const caught: (string | null)[] = [];
      for (const [k, from] of dives.entries()) {
        const up = rows.findIndex((r, i) => i > from && r.state !== 'under');
        const took = rows.findIndex((r, i) => i > from && r.carry);
        expect(took, 'takes it under water').toBeLessThan(up);
        caught.push(rows[took].carry);
        const [bx, by] = rows[took].bill;
        expect(by, 'on the rock, not above it').toBeLessThan(reefTop(bx));
        const gaps = FOOD_SITES.beach.reef!.units!;
        expect(Math.min(...gaps.map((u) => Math.hypot(u.x - bx, u.y - by))), 'in a crevice').toBeLessThan(0.6);
        // Prying: the whole body levers both ways, the bill hardly leaving the crevice.
        const pry = rows.slice(took - 26, took);
        for (const of of ['head', 'pitch'] as const) expect(Math.max(...pry.map((r) => r[of])) - Math.min(...pry.map((r) => r[of])), `wrenches at it (${of})`).toBeGreaterThan(0.55);
        expect(Math.max(...pry.map((r) => Math.hypot(r.bill[0] - bx, r.bill[1] - by))) / size, 'at the crevice').toBeLessThan(0.2);
        // Up fast, on up past its waterline, and rocking to rest, the catch in its bill.
        expect((rows[up - 1].y - rows[up - 4].y) * 10, 'units a second as it breaks the surface').toBeGreaterThan(5);
        const bob = rows.slice(up, up + 36);
        expect(Math.max(...bob.map((r) => r.heave)) / size, 'pops up').toBeGreaterThan(0.08);
        expect(Math.min(...bob.map((r) => r.heave)), 'and down again').toBeLessThan(-0.1);
        expect(Math.max(...bob.map((r) => r.keel - r.swell)), 'never clear of the water').toBeLessThan(-0.1);
        expect(bob.every((r) => r.carry)).toBe(true);
        if (k === dives.length - 1) {
          const after = rows.slice(up + 40);
          const picks = takes.filter((q) => q.t > after[0].t);
          expect(picks.length, 'bites off the weedy shoulder').toBeGreaterThanOrEqual(2);
          for (const q of picks) {
            const r = after.find((o) => o.t >= q.t)!;
            expect(r.state, 'afloat').toBe('afloat');
            expect(Math.abs(r.pitch), 'level, not tipped up').toBeLessThan(0.2);
            expect(Math.abs(q.x - REEF[0].x), 'at the weedy shoulder of the rock').toBeLessThan(REEF[0].r);
            expect(q.y, 'on the rock').toBeLessThan(reefTop(q.x) + 0.1);
            expect(r.crown, 'its whole head under').toBeLessThan(r.swell - 0.15);
            const peck = after.filter((o) => Math.abs(o.t - q.t) < 0.5).map((o) => o.head);
            expect(Math.max(...peck) - Math.min(...peck), 'dips to it').toBeGreaterThan(0.5);
            expect(q.gap / size, 'the bill on it').toBeLessThan(0.1);
          }
          const swims = after.filter((r) => r.crown < r.swell && r.speed > 1);
          expect(swims.length / 30, 'seconds swimming with its head under').toBeGreaterThan(1);
        }
      }
      expect(new Set(caught)).toEqual(new Set(['mussel', 'snail', 'crab']));
    });

    it(`haulOut, seed ${seed}: a small group climbs out of the water onto wave-washed rocks and huddles there to rest, going back in when the waves return`, () => {
      const { birds, size } = traceBehavior('Harlequin Duck', 'beach', 'haulOut', seed);
      expect(birds.length, 'a small group').toBeGreaterThanOrEqual(5);
      expect(birds.length).toBeLessThanOrEqual(8);
      const waves = birds[0].rows.map((r) => r.wash !== null);
      expect(waves[60], 'waves wash the rocks first').toBe(true);
      const high = (rows: Row[]) => Math.max(...rows.map((r) => r.swell));
      const calm = waves.findIndex((w, i) => i > 60 && !w);
      const back = waves.findIndex((w, i) => i > calm && w);
      const lifted = (from: number, to?: number) => Math.max(...birds.map((b) => high(b.rows.slice(from, to))));
      expect(lifted(back) / lifted(0, calm), 'higher when they return').toBeGreaterThan(1.4);
      const onRock = (r: Row) => r.state === 'perch' && Math.abs(r.y - reefTop(r.x)) < 0.05;
      for (const { rows } of birds) {
        expect(rows.some((r) => r.state === 'air'), 'climbs, never flies').toBe(false);
        const out = rows.findIndex((r) => r.state === 'perch');
        const last = rows.map((r) => r.state).lastIndexOf('perch');
        expect(rows[out - 1].state, 'out of the water').toBe('afloat');
        expect(out, 'once the waves have died down').toBeGreaterThan(calm);
        expect(rows.slice(out, last + 1).every(onRock), 'on the rock all along').toBe(true);
        expect(last, 'back in after the waves return').toBeGreaterThan(back);
        expect(rows.at(-1)!.state).toBe('afloat');
        expect(rows.slice(out, last).filter((r) => r.crouch > 0.95 && r.speed < 0.05).length / 30, 'seconds lying down').toBeGreaterThan(7);
        // No jump as it comes out of the water or goes in: the head moves on smoothly.
        for (const i of [out, last + 1]) expect(Math.hypot(rows[i].bill[0] - rows[i - 1].bill[0], rows[i].bill[1] - rows[i - 1].bill[1])).toBeLessThan(0.6);
      }
      // All on the rock together, each beside the next.
      const k = Math.round((back + calm) / 2) + 60;
      const xs = birds.map((b) => b.rows[k]).map((r) => (expect(onRock(r)).toBe(true), r.x)).sort((a, b) => a - b);
      const gaps = xs.slice(1).map((x, i) => (x - xs[i]) / size);
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(MIN_GAP);
      expect(Math.max(...gaps), 'huddled').toBeLessThan(0.5);
      const heads = birds.map((b) => b.rows[k].bill[0]).sort((a, b) => a - b);
      expect(Math.min(...heads.slice(1).map((x, i) => (x - heads[i]) / size)), 'every head clear of the next').toBeGreaterThan(0.25);
    });
  }

  // Swimming past each other over one ledge they overlap now and then (24% of the time over 48 seeds, 19 to 26% in groups of six; 76% before).
  it('foraging as a flock: seldom two that read as one', () => {
    let [close, all] = [0, 0];
    for (let seed = 1; seed <= 6; seed++)
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === 'Harlequin Duck')!)(new World(HABITATS.beach)));
        f.grow();
        for (let i = 0; i < 30 * 120; i++) {
          f.update(1 / 30);
          for (const b of f.birds.filter((b) => b.current === 'forage' && b.afloat)) {
            all++;
            if (f.birds.some((o) => o !== b && o.afloat && Math.abs(o.pos.x - b.pos.x) < MIN_GAP * b.size)) close++;
          }
        }
      });
    expect(all / 30, 'seconds on the water').toBeGreaterThan(60);
    expect(close / all, 'share of it on top of another').toBeLessThan(0.3);
  });
});

// research/birds/troglodytidae.md
describe('Bewick’s Wren', () => {
  const oak = HABITATS.yard.trunks.find((t) => t.x === 86)!;
  // How far the bill tip is above the top of the nearest of the oak's side limbs it is over.
  const overLimb = ([x, y]: [number, number]) =>
    Math.min(...HABITATS.yard.limbs.filter(([x1, , x2]) => x1 === oak.x && (x - x1) * (x2 - x1) > 0 && Math.abs(x - x1) <= Math.abs(x2 - x1) && Math.abs(x2 - x1) > 5)
      .map(([x1, y1, x2, y2, w]) => y - (y1 + ((y2 - y1) * (x - x1)) / (x2 - x1) + w / 2)).sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, 1));

  for (const seed of SEEDS)
    it(`forage, seed ${seed}: hops in the litter flipping leaves, then up a trunk and along a branch, probing the bark; tail cocked`, () => {
      const { rows, takes, size } = traceBehavior('Bewick’s Wren', 'yard', 'forage', seed);
      const ground = takes.filter((k) => k.y < 0.5), bark = takes.filter((k) => k.y > 2);
      expect(ground.length, 'takes in the litter').toBe(3);
      // Each litter stop: the bill down on the leaves (the flip), up, and down again to peck twice.
      const down = rows.filter((r, i) => r.t < ground[2].t + 1 && r.state === 'ground' && r.bill[1] < 0.3 && rows[i - 1]?.bill[1] >= 0.3);
      expect(down.length, 'bill down: a flip and two pecks a stop').toBeGreaterThanOrEqual(8);
      const hops = rows.filter((r, i) => r.t < ground[2].t && r.t > ground[0].t && r.alt > 0.05 && rows[i - 1].alt <= 0.05);
      expect(hops.length, 'hops between stops').toBeGreaterThanOrEqual(4);
      // It feeds where it turned the leaves, not behind it.
      for (const k of ground) expect(new Set(rows.filter((r) => r.t > k.t - 1.1 && r.t <= k.t).map((r) => r.facing)).size, `faces one way at the leaves before ${k.t} s`).toBe(1);
      expect(bark.length, 'takes on the trunk').toBe(3);
      for (const k of bark) expect(oak.width / 2 - Math.abs(k.x - oak.x), 'bill into the bark').toBeGreaterThan(0.1);
      // The insect shows on the bark, where the bill then takes it, for a good half second before each take.
      for (const k of bark) {
        const seen = rows.filter((r) => r.t > k.t - 1.2 && r.t < k.t && r.prey && Math.hypot(r.prey[0] - k.x, r.prey[1] - k.y) < 0.6);
        expect(seen.length / 30, `insect on the bark before ${k.t} s`).toBeGreaterThan(0.5);
      }
      expect(bark[2].y - bark[0].y, 'climbs').toBeGreaterThan(size * 0.7);
      expect(new Set(bark.map((k) => Math.sign(k.x - oak.x))).size, 'both sides of the trunk').toBe(2);
      const limb = rows.filter((r) => r.t > bark[2].t && r.state === 'perch' && r.rotation === 0);
      expect(Math.max(...limb.map((r) => r.x)) - Math.min(...limb.map((r) => r.x)), 'along the branch').toBeGreaterThan(size * 0.7);
      const probes = limb.filter((r, i) => i && !r.carry && r.headTurn === 0 && overLimb(r.bill) < -0.2 && overLimb(limb[i - 1].bill) >= -0.2);
      expect(probes.length, 'probes in the branch').toBe(2);
      // Right up over the back, again and again, on the ground and on the branch.
      const cocks = (where: Row[]) => where.filter((r, i) => i && r.tailAngle > 1.1 && where[i - 1].tailAngle <= 1.1).length;
      expect(cocks(rows.filter((r) => r.t < bark[0].t && r.state !== 'air')), 'tail cocked in the litter').toBeGreaterThanOrEqual(2);
      expect(cocks(limb), 'and on the branch').toBeGreaterThanOrEqual(2);
      expect(rows.filter((r) => r.tailAngle > 1.1).length / 30, 'seconds cocked').toBeGreaterThan(3);
    });

  for (const seed of SEEDS)
    it(`forage, seed ${seed}: beats a catch against a branch, swallows it and wipes its bill on the wood`, () => {
      const { rows, takes } = traceBehavior('Bewick’s Wren', 'yard', 'forage', seed);
      const on = rows.filter((r) => r.t > takes[takes.length - 1].t && r.state === 'perch' && r.rotation === 0);
      const held = on.filter((r) => r.carry === 'insect'), after = on.filter((r) => !r.carry);
      const hit = held.map((r) => Math.abs(overLimb(r.bill)) < 0.2);
      expect(hit.filter((h, i) => h && !hit[i - 1]).length, 'blows on the wood').toBe(4);
      // Every catch, in the litter and on the bark too, goes down with a toss of the head.
      const gone = rows.filter((r, i) => r.carry === 'insect' && rows[i + 1] && !rows[i + 1].carry);
      expect(gone.length, 'swallowed').toBe(6);
      for (const r of gone) expect([r.swallow > 0.8, r.beakOpen], `tossed down at ${r.t} s`).toEqual([true, 0.5]);
      expect(held[held.length - 1].head, 'head up to swallow').toBeGreaterThan(0.4);
      const wipe = after.filter((r) => r.headTurn > 0.15);
      expect(reversals(wipe.map((r) => r.headThrust)), 'strokes to and fro').toBeGreaterThanOrEqual(5);
      expect(Math.max(...wipe.slice(3, -6).map((r) => Math.abs(overLimb(r.bill)))), 'bill at the wood').toBeLessThan(0.8);
    });

  for (const seed of SEEDS)
    it(`tailFlick, seed ${seed}: the tail cocked, wagged from side to side, fanned in some bouts and not in others`, () => {
      const { rows } = traceBehavior('Bewick’s Wren', 'yard', 'tailFlick', seed);
      const wag = rows.filter((r) => Math.abs(r.tailSway) > 0.9);
      expect(wag.filter((r, i) => i && Math.sign(r.tailSway) !== Math.sign(wag[i - 1].tailSway)).length, 'swings from one side to the other').toBeGreaterThanOrEqual(12);
      // As cocked at one side as at the other: a wag, not a pump.
      const swinging = rows.filter((r) => Math.abs(r.tailSway) > 0.05).map((r) => r.tailAngle);
      expect(Math.min(...swinging), 'cocked').toBeGreaterThan(1.1);
      expect(Math.max(...swinging) - Math.min(...swinging), 'the cock kept').toBeLessThan(0.05);
      // Smoothly: no jump from one frame to the next.
      expect(Math.max(...rows.slice(1).map((r, i) => Math.abs(r.tailSway - rows[i].tailSway))), 'radians in 1/30 s').toBeLessThan(0.4);
      expect(wag.some((r) => r.tailFan > 0.95) && wag.some((r) => r.tailFan < 0.3), 'some fanned, some not').toBe(true);
    });

  it('the tail swung toward us is drawn in front of the rump and wing, swung away behind the body', () => {
    const bird = new (SPECIES.find((c) => c.taxon.common === 'Bewick’s Wren')!)(new World(HABITATS.yard));
    (bird as { look: Look }).look = { ...bird.look, tail: '#aa1111', body: '#222222', wing: '#333333' };
    // The colors in the order they are painted.
    const painted = (sway: number) => {
      const fills: string[] = [];
      const ctx = new Proxy({ fillStyle: '' } as Record<string, unknown>, { get: (o, k) => (k === 'fill' ? () => fills.push(o.fillStyle as string) : k in o ? o[k as string] : () => undefined) });
      bird.pose.tailSway = sway;
      drawBird(ctx as unknown as CanvasRenderingContext2D, bird);
      return fills;
    };
    const [near, straight, far] = [painted(1), painted(0), painted(-1)];
    expect(near.indexOf('#aa1111'), 'toward us, over the wing').toBeGreaterThan(near.indexOf('#333333'));
    for (const f of [straight, far]) {
      expect(f.indexOf('#aa1111')).toBeGreaterThanOrEqual(0);
      expect(f.indexOf('#aa1111'), 'else behind the body').toBeLessThan(f.indexOf('#222222'));
    }
  });

  for (const seed of SEEDS)
    it(`sing, seed ${seed}: from a perch, bill open`, () => {
      const { rows } = traceBehavior('Bewick’s Wren', 'yard', 'sing', seed);
      const song = rows.filter((r) => r.speech?.startsWith('\u266a'));
      expect(song.every((r) => r.state === 'perch'), 'perched').toBe(true);
      expect(song.filter((r) => r.beakOpen > 0.9).length, 'bill open').toBeGreaterThan(5);
    });
});

// Bullock's Oriole (research/birds/icteridae.md: All About Birds, BirdWeb, Audubon, Audubon magazine, BirdNote).
describe('Bullock’s Oriole', () => {
  const ORIOLE = 'Bullock’s Oriole';
  // How far a point is above the middle line of the nearest limb over or under it.
  const offLimb = (x: number, y: number) =>
    HABITATS.yard.limbs.filter(([x1, , x2]) => x >= Math.min(x1, x2) && x <= Math.max(x1, x2)).map(([x1, y1, x2, y2]) => y - (y1 + ((y2 - y1) * (x - x1)) / (x2 - x1))).sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? Infinity;

  for (const seed of SEEDS)
    it(`forage, seed ${seed}: gleans high in the leafy tree from branch to branch, often hanging upside down, beats a caterpillar and drinks from a flower`, () => {
      const { rows, takes, size } = traceBehavior(ORIOLE, 'yard', 'forage', seed);
      expect(takes.length).toBe(6);
      const insects = takes.slice(0, 5), at = (t: number) => rows.find((r) => r.t >= t)!;
      for (const k of insects) {
        const r = at(k.t);
        expect(k.y, 'high up').toBeGreaterThan(15);
        expect(HABITATS.yard.foliage.some((f) => Math.hypot(f.x - k.x, f.y - k.y) < f.r), 'the insect in the leaves').toBe(true);
        expect(k.gap, 'bill on the insect').toBeLessThan(0.6);
        expect(Math.abs(offLimb(r.x, r.y)), `feet on a limb at ${k.t} s`).toBeLessThan(0.5);
        expect(HABITATS.yard.foliage.some((f) => f.x > 60 && Math.hypot(f.x - r.x, f.y - r.y) < f.r + size * 0.8), 'among the leaves').toBe(true);
      }
      expect(insects.filter((k) => Math.abs(at(k.t).rotation) > 3).length, 'taken hanging upside down').toBe(2);
      insects.slice(1).forEach((k, i) => expect(Math.hypot(at(k.t).x - at(insects[i].t).x, at(k.t).y - at(insects[i].t).y), 'moved on').toBeGreaterThan(1));
      const slid = rows.filter((r, i) => i && r.state === 'perch' && r.wings === 'folded' && Math.hypot(r.x - rows[i - 1].x, r.y - rows[i - 1].y) > 0.7);
      expect(slid.length, 'no long slides with folded wings').toBeLessThan(4);
      const beat = rows.filter((r) => r.t > insects[4].t && r.t < takes[5].t && r.carry === 'caterpillar');
      const hit = beat.map((r) => r.headTurn > 0.9 && Math.abs(offLimb(...r.bill)) < 0.6);
      expect(hit.filter((h, i) => h && !hit[i - 1]).length, 'blows on the wood').toBe(4);
      const flowers = HABITATS.yard.perches.filter((q) => q.kind === 'flower');
      const sips = rows.filter((r) => r.t >= takes[5].t).map((r) => flowers.some((f) => Math.hypot(f.x - r.bill[0], f.y - r.bill[1]) < 0.4));
      expect(sips.filter((h, i) => h && !sips[i - 1]).length, 'bill in the flower').toBe(3);
    });

  for (const variant of ['adult', 'female'] as const)
    for (const seed of SEEDS)
      it(`weaveNest, ${variant}, seed ${seed}: the female brings fibers to the drooping twig tip, jabs and pulls them in, and the pouch hangs and swings`, () => {
        const { rows, size } = traceBehavior(ORIOLE, 'yard', 'weaveNest', seed, variant);
        const built = rows.filter((r) => r.nests.length).map((r) => ({ ...r.nests[0], t: r.t, others: r.others, at: [r.x, r.y] }));
        expect(built.every((n) => n.female), 'the female weaves').toBe(true);
        expect(Math.abs(built[0].tip - 70), 'at the tip of the drooping twig').toBeLessThan(0.5);
        expect([built[0].grown, built[0].loops < 0.2], 'starts from nothing').toEqual([0, true]);
        // Wound on turn by turn: for each, the bill goes over the twig and under it.
        const first = built.filter((n) => n.grown === 0 && n.strand);
        const twigY = (x: number) => 17 + (2.8 / 7) * (x - 70);
        const above = first.filter((n) => n.loops < 4).map((n) => n.bill[1] > twigY(n.bill[0]));
        expect(above.filter((v, i) => i && !v && above[i - 1]).length, 'times round the twig').toBeGreaterThanOrEqual(4);
        expect(Math.max(...built.map((n, i) => (i ? n.loops - built[i - 1].loops : 0))), 'no ready-made coil').toBeLessThan(0.4);
        expect(built.at(-1)!.loops).toBe(8);
        // The fibers lie on the grass where she takes them.
        expect(rows.map((r) => r.fibers.length).filter((n, i, a) => n !== a[i - 1] && n > 0), 'one fewer each trip').toEqual([3, 2, 1]);
        const done = built.at(-1)!;
        expect(done.grown).toBeCloseTo(1, 1);
        expect(done.h / size, 'a deep pouch').toBeGreaterThan(0.5);
        expect(done.h, 'deeper than wide').toBeGreaterThan(done.w);
        expect(built.filter((n, i) => n.carry === 'fiber' && built[i - 1]?.carry !== 'fiber').length, 'fibers after the first').toBe(2);
        // Jab and pull: the bill goes in toward the pouch and out again, several times a second.
        const work = built.filter((n) => n.strand && n.grown > 0);
        const out = work.map((n) => n.bill[0] - n.x);
        expect(reversals(out) / 2 / (work.length / 30), 'jabs a second').toBeGreaterThan(2);
        expect(Math.max(...work.map((n) => Math.hypot(n.strand![2] - n.bill[0], n.strand![3] - n.bill[1]))), 'the fiber in her bill').toBeLessThan(0.1);
        const drawn = work.filter((n) => n.grown > 0.4).map((n) => Math.hypot(n.strand![0] - n.strand![2], n.strand![1] - n.strand![3]));
        expect(Math.max(...drawn) - Math.min(...drawn), 'a pull draws the fiber out').toBeGreaterThan(size * 0.2);
        expect(Math.min(...out), 'reaches the pouch').toBeLessThan(done.w / 2);
        const after = built.filter((n) => n.grown > 0.99 && !n.strand && n.swing > 0.1);
        expect(after.length / 30, 'seconds swinging finished').toBeGreaterThan(5);
        if (variant === 'adult') {
          const apart = (list: typeof built) => Math.min(...list.flatMap((n) => n.others.map((o) => Math.hypot(o[0] - n.at[0], o[1] - n.at[1])))) / size;
          expect(apart(built), 'clear of the male, flying past too').toBeGreaterThan(MIN_GAP);
          expect(apart(after), 'room between them').toBeGreaterThan(1.3);
        }
        if (variant === 'adult') expect(new Set(rows.filter((r) => r.nests.length).map((r) => Math.round(r.x))).size, 'he shifts about').toBeGreaterThan(1);
      });

  it('the finished nest stays a while after she is done', () => {
    withRandom(seededRandom(1), () => {
      const bird = new (SPECIES.find((c) => c.taxon.common === ORIOLE)!)(new World(HABITATS.yard), true, 'female');
      bird.update(1 / 60);
      bird.perform('weaveNest');
      const step = () => (bird.world.step(1 / 60), bird.update(1 / 60));
      for (let i = 0; i < 60 * 90 && bird.current; i++) step();
      for (let i = 0; i < 60 * 20; i++) step();
      expect(bird.world.nests.map((n) => [n.strand, Math.round(n.grown * 10)])).toEqual([[null, 10]]);
      for (let i = 0; i < 60 * 30; i++) step();
      expect(bird.world.nests.filter((n) => n.until < Infinity).length).toBe(0);
    });
  });

  it('no blackbird flock behaviors', () => {
    const keys = behaviorsOf(SPECIES.find((c) => c.taxon.common === ORIOLE)!).map((b) => b.key);
    expect(keys).not.toContain('rollFeed');
    expect(keys).not.toContain('chorus');
  });
});

// Ruddy Duck (research/birds/anatidae.md: Aquarium of the Pacific, Animal Diversity Web, All About Birds, Clark & Brennan 2024).
describe('Ruddy Duck', () => {
  for (const seed of SEEDS) {
    it(`forage, seed ${seed}: dives at a slant to the bottom, wings shut, kicking with both feet together, and strains mouthfuls of mud for midge larvae and seeds`, () => {
      const { rows, takes, size } = traceBehavior('Ruddy Duck', 'beach', 'forage', seed);
      const bed = (x: number) => -0.3 * (x - 58);
      expect(rows.every((r) => r.state !== 'air'), 'swims to it').toBe(true);
      const dives = rows.flatMap((r, i) => (i && r.state === 'under' && rows[i - 1].state !== 'under' ? [i] : []));
      expect(dives.length).toBe(3);
      const pieces = FOOD_SITES.beach.mud!.units!;
      const eaten = new Set<string>();
      for (const from of dives) {
        const up = rows.findIndex((r, i) => i > from && r.state !== 'under');
        const dive = rows.slice(from, up);
        expect(dive.every((r) => r.wings === 'folded'), 'wings shut').toBe(true);
        const stroke = dive.map((r) => r.stride);
        expect(rock(stroke, 0.5), 'kicks').toBeGreaterThan(8);
        const mud = dive.filter((r) => r.beakOpen > 0);
        expect(mud.length / 30, 'seconds straining').toBeGreaterThan(1.3);
        for (const r of mud) expect(r.bill[1], 'bill in the mud').toBeLessThan(bed(r.bill[0]) + 0.1);
        expect(rock(mud.map((r) => r.beakOpen - 0.2), 0.05), 'opens and shuts it').toBeGreaterThan(6);
        expect(Math.max(...mud.map((r) => r.keel)), 'all the way under').toBeLessThan(-1);
        // On the way down it goes forward as well as down.
        const way = dive.slice(0, dive.indexOf(mud[0]));
        const [dx, dy] = [Math.abs(way.at(-1)!.x - way[0].x), way[0].y - way.at(-1)!.y];
        expect(Math.atan2(dy, dx), 'slant').toBeLessThan(1.2);
        expect(dx / size, 'forward').toBeGreaterThan(0.25);
        const bites = takes.filter((q) => q.t >= dive[0].t && q.t <= dive.at(-1)!.t);
        expect(bites.length, 'mouthfuls').toBe(3);
        for (const q of bites) eaten.add(pieces.reduce((a, b) => (Math.hypot(a.x - q.x, a.y + bed(a.x) - q.y) < Math.hypot(b.x - q.x, b.y + bed(b.x) - q.y) ? a : b)).item!);
      }
      expect(eaten).toEqual(new Set(['worm', 'seed']));
    });

    it(`slipAway, seed ${seed}: goes under rather than fly: dives and swims off, then sinks slowly out of sight without a ripple`, () => {
      const { rows, size } = traceBehavior('Ruddy Duck', 'beach', 'slipAway', seed);
      expect(rows.every((r) => r.state !== 'air' && r.wings === 'folded'), 'never flies').toBe(true);
      const downs = rows.flatMap((r, i) => (i && r.state === 'under' && rows[i - 1].state !== 'under' ? [i] : []));
      expect(downs.length).toBe(2);
      const spell = (from: number) => rows.slice(from, rows.findIndex((r, i) => i > from && r.state !== 'under'));
      const [dive, sink] = downs.map(spell);
      // Under as the hawk goes low over it, each time, and all but gone from view.
      for (const s of [dive, sink]) {
        expect(s.some((r) => r.crown < 0 && Math.abs(r.others[0][0] - r.x) < 3 && r.others[0][1] < 7), 'out of sight under the hawk').toBe(true);
        expect(Math.max(...s.map((r) => r.murk)), 'faded in the water').toBeGreaterThan(0.95);
      }
      expect(rows.filter((r) => r.state !== 'under').every((r) => r.murk === 0)).toBe(true);
      const between = rows.slice(rows.indexOf(dive.at(-1)!) + 1, rows.indexOf(sink[0]));
      expect(between.length / 30, 'seconds between').toBeLessThan(6);
      // The hawk turns about edge-on, and it is in the scene all that while.
      expect(between.every((r) => r.others[0][0] > 40 && r.others[0][0] < 100), 'in view').toBe(true);
      expect(Math.min(...dive.map((r) => r.pitch)), 'head first').toBeLessThan(-0.7);
      expect(Math.abs(dive.at(-1)!.x - dive[0].x) / size, 'swims off').toBeGreaterThan(0.9);
      expect(Math.max(...sink.map((r) => Math.abs(r.pitch))), 'level').toBeLessThan(0.2);
      expect(Math.abs(sink.at(-1)!.x - sink[0].x), 'where it floats').toBeLessThan(0.1);
      expect(sink.findIndex((r) => r.crown < 0) / 30, 'seconds going down').toBeGreaterThan(0.8);
      expect(Math.max(...sink.map((r) => r.speed)), 'slowly').toBeLessThan(5);
      expect(Math.max(...sink.map((r) => r.splash)), 'not a ripple').toBe(0);
    });

    it(`bubbleDisplay, seed ${seed}: close beside a hen, tail over his back, neck swollen, eight or nine blows in about a second, faster and faster until the water froths, then a croak`, () => {
      withRandom(seededRandom(seed), () => {
        const drake = new (SPECIES.find((c) => c.taxon.common === 'Ruddy Duck')!)(new World(HABITATS.beach));
        drake.update(1 / 60);
        drake.perform('bubbleDisplay');
        // Every frame, not every other: the last blows are 0.06 s apart.
        const rows: { t: number; head: number; tail: number; neck: number; froth: number; speech: string | null; open: number; hen: Bird | undefined; henX: number; x: number; bill: number }[] = [];
        for (let i = 0; i < 60 * 30 && drake.current; i++) {
          drake.world.step(1 / 60);
          drake.update(1 / 60);
          const p = drake.pose;
          rows.push({ t: i / 60, head: p.head, tail: p.tailAngle, neck: p.throat, froth: drake.world.particles.filter((q) => q.kind === 'splash' && q.gravity === 0).length, speech: p.speech, open: p.beakOpen, hen: drake.party[0], henX: drake.party[0]?.pos.x, x: drake.pos.x, bill: drake.billTip().x });
        }
        // She swims in from past the edge of the scene and out again.
        const hers = rows.map((r) => r.henX).filter((x) => x !== undefined);
        expect(Math.min(hers[0], hers.at(-1)!), 'out of view at both ends').toBeGreaterThan(103);
        expect(Math.max(...hers.slice(1).map((x, i) => Math.abs(x - hers[i]))), 'no jump').toBeLessThan(0.2);
        const croaks = rows.flatMap((r, i) => (r.speech && !rows[i - 1].speech ? [i] : []));
        expect(croaks.length, 'displays').toBe(3);
        for (const end of croaks) {
          const bout = rows.slice(end - 75, end);
          const blows = bout.filter((r, i) => i && i < bout.length - 1 && r.head < -1.6 && r.head < bout[i - 1].head && r.head <= bout[i + 1].head);
          expect(blows.length, 'blows').toBeGreaterThanOrEqual(8);
          expect(blows.length).toBeLessThanOrEqual(9);
          const gaps = blows.slice(1).map((r, i) => r.t - blows[i].t);
          expect(gaps.at(-1)! / gaps[0], 'faster and faster').toBeLessThan(0.65);
          const secs = rows[end].t - blows[0].t + 0.25;
          expect(secs, 'about a second').toBeGreaterThan(0.75);
          expect(secs).toBeLessThan(1.3);
          expect(blows[1].froth, 'no froth from the first blows').toBe(0);
          expect(blows.at(-1)!.froth, 'froth from the last').toBeGreaterThan(12);
          for (const r of blows) {
            expect(r.tail, 'tail over the back').toBeGreaterThan(Math.PI / 2);
            expect(r.tail - rows[0].tail, 'far up from where it rests').toBeGreaterThan(1.2);
            expect(r.neck, 'neck swollen').toBeGreaterThan(0.6);
            expect(r.hen?.variant).toBe('female');
            expect(Math.abs(r.henX - r.x) / drake.size, 'close beside her').toBeLessThan(1.3);
            expect(Math.sign(r.bill - r.x), 'facing her').toBe(Math.sign(r.henX - r.x));
          }
          expect(Math.max(...rows.slice(end, end + 20).map((r) => r.open)), 'bill a little open').toBeGreaterThan(0.2);
        }
      });
    });
  }

  it('slipAway as a flock: one hawk, and every bird goes under from it, twice', () =>
    withRandom(seededRandom(2), () => {
      const f = new Flock(new (SPECIES.find((c) => c.taxon.common === 'Ruddy Duck')!)(new World(HABITATS.beach)));
      f.grow();
      f.perform('slipAway');
      let under = 0;
      const downs = new Map(f.birds.map((b) => [b, 0]));
      const was = new Map(f.birds.map((b) => [b, false]));
      for (let i = 0; i < 60 * 25; i++) {
        f.update(1 / 60);
        expect(f.birds.filter((b) => b.party.length).length).toBeLessThanOrEqual(1);
        const down = f.birds.filter((b) => b.current === 'slipAway' && b.submerged);
        under = Math.max(under, down.length);
        for (const b of f.birds) {
          if (b.submerged && !was.get(b)) downs.set(b, downs.get(b)! + 1);
          was.set(b, b.submerged);
        }
        if (f.birds.every((b) => b.current === null)) break;
      }
      expect(under / f.birds.length, 'share of the flock under at once').toBeGreaterThan(0.8);
      expect([...downs.values()].every((n) => n === 2), `times under: ${[...downs.values()].join()}`).toBe(true);
    }));
});

describe('grebes ride low in the water', () => {
  for (const species of ['Western Grebe', 'Horned Grebe', 'Red-necked Grebe', 'Pied-billed Grebe'].filter((n) => SPECIES.some((c) => c.taxon.common === n)))
    for (const seed of SEEDS)
      it(`${species} sinkLow, seed ${seed}: settles slowly until the back is awash and only the neck and head show, then swims along that way`, () => {
        const { rows, size } = traceBehavior(species, 'beach', 'sinkLow', seed);
        // The top of the back is as far over the underside as the body is deep.
        const deep = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach)).frame.b * 2;
        const back = (r: Row) => r.keel + deep;
        const afloat = rows.filter((r) => r.state === 'afloat');
        expect(Math.max(...afloat.slice(0, 20).map(back)) / size, 'rides high first').toBeGreaterThan(0.1);
        const low = afloat.filter((r) => back(r) < 0.02 * size);
        expect(low.length / 30, 'seconds with the back awash').toBeGreaterThan(3);
        expect(low.every((r) => r.crown > 0.1 * size), 'the head well out of the water').toBe(true);
        expect(Math.max(...low.map((r) => r.x)) - Math.min(...low.map((r) => r.x)), 'swims along like that').toBeGreaterThan(4);
        const down = afloat.indexOf(low[0]) - afloat.findIndex((r) => back(r) < 0.95 * Math.max(...afloat.slice(0, 20).map(back)));
        expect(down / 30, 'seconds settling').toBeGreaterThan(0.8);
        expect(back(rows[rows.length - 1]) / size, 'and rides high again').toBeGreaterThan(0.1);
      });
});

describe('marks on wing and bill', () => {
  const look = (name: string) => new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.beach)).look;
  it('white shows in the wings of the Horned and Red-necked Grebe, not of the Pied-billed', () => {
    for (const name of ['Horned Grebe', 'Red-necked Grebe']) {
      expect(look(name).flightFeathers, name).toBeTruthy();
      // Without the dark tip the whole rear half of the wing turns white, not only the secondaries.
      expect(look(name).wingTip, name).toBe(look(name).wing);
    }
    expect(look('Western Grebe').wingStripe).toBeTruthy();
    expect(look('Pied-billed Grebe').flightFeathers).toBeUndefined();
  });
  it('a Ring-necked Duck drake has a white ring near the tip of his bill and white at its base; the Pied-billed Grebe, drawn in winter plumage, has no black band', () => {
    const [base, ring, tip] = look('Ring-necked Duck').beakBands!;
    expect([base.from, ring.color === base.color, ring.to === tip.from, tip.to]).toEqual([0, true, true, 1]);
    expect(look('Pied-billed Grebe').beakBands).toBeUndefined();
  });
});

describe('Red-throated Loons in a flock slide in', () => {
  it('head first, on the way they fly, and hardly ever through one another', () => {
    const cls = SPECIES.find((c) => c.taxon.common === 'Red-throated Loon')!;
    let [slides, through, frames] = [0, 0, 0];
    // 7, 13 and 36: seeds on which it slid tail first when it could land behind where it turned.
    for (const seed of [...SEEDS, 7, 13, 36])
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new cls(new World(HABITATS.beach)));
        f.grow();
        const was = f.birds.map((b) => ({ x: b.pos.x, air: false, sliding: false }));
        for (let i = 0; i < 120 * 30; i++) {
          for (const b of f.birds) if (!b.current) b.perform('fly');
          f.update(1 / 30);
          f.birds.forEach((b, j) => {
            const q = was[j];
            if (q.air && !b.airborne) (q.sliding = true), slides++;
            const went = (b.pos.x - q.x) * b.pose.facing;
            // Paddling out for its next run turns it round: the slide is over once it stops.
            if (q.sliding && Math.abs(went) < 0.02) q.sliding = false;
            if (q.sliding) {
              frames++;
              expect(went, `tail first at ${(i / 30).toFixed(1)} s, seed ${seed}`).toBeGreaterThan(0);
              if (f.birds.some((o) => o !== b && o.afloat && Math.hypot(o.pos.x - b.pos.x, o.depth - b.depth) < MIN_GAP * b.size)) through++;
            }
            Object.assign(q, { x: b.pos.x, air: b.airborne });
          });
        }
      });
    expect(slides, 'landings').toBeGreaterThan(30);
    // All four at it without a rest, over 102 seeds, three at a time: 0.09 to 0.15 of the slide; 0.17 to 0.21 when it took no notice of them.
    expect(through / frames, 'share of the slide on another bird').toBeLessThan(0.16);
  });
});

describe('a loon turns round under water edge-on', () => {
  for (const [species, key] of [['Red-throated Loon', 'feedTogether'], ['Pacific Loon', 'feedTogether'], ['Common Loon', 'forage']] as const)
    // 6, 8 and 10: seeds on which it turned in one frame, with its fish.
    for (const seed of [...SEEDS, 6, 8, 10])
      it(`${species} ${key}, seed ${seed}`, () => {
        for (const { rows } of traceBehavior(species, 'beach', key, seed).birds)
          rows.forEach((r, i) => {
            const p = rows[i - 1];
            if (p?.state === 'under' && r.state === 'under' && p.facing !== r.facing) expect(Math.max(Math.abs(p.roll), Math.abs(r.roll)), `turned in one frame at ${r.t} s`).toBeGreaterThan(1);
          });
      });
});

describe('how a duck, goose or swan says it leaves the water', () => {
  it('says it springs up where it springs, and patters where it runs', () => {
    for (const c of SPECIES) {
      const cue = behaviorsOf(c).find((b) => b.key === 'takeoffRun')?.spec.cue;
      const springs = (new c(new World(HABITATS.beach)) as unknown as { springUp: number }).springUp > 0;
      if (cue) expect(/^Springs/.test(cue), c.taxon.common).toBe(springs);
    }
  });
});

describe('over a school of fish, gulls and terns go the way they face', () => {
  // They hung facing one way, dropped the other, and pulled out of the drop tail first: 10 to 13% of their time in the air.
  for (const species of ['Glaucous-winged Gull', 'Short-billed (Mew) Gull', 'California Gull', 'Heermann’s Gull', 'Bonaparte’s Gull', 'Caspian Tern', 'Common Tern'])
    for (const seed of SEEDS)
      it(`${species}, seed ${seed}`, () => {
        const { birds } = traceBehavior(species, 'beach', 'gatherOverFish', seed);
        // The school is there to see, in the water, under the birds that drop to it, until the last has dropped.
        for (const b of birds)
          for (const [i, r] of b.rows.entries())
            if (r.carry === 'fish' && b.rows[i - 1]?.carry !== 'fish') {
              expect(r.school.length, `fish at ${r.t} s`).toBeGreaterThan(20);
              expect(r.school.every(([, y]) => y < 0), 'under the surface').toBe(true);
              expect(Math.min(...r.school.map(([x]) => Math.abs(x - r.bill[0]))), 'the bill comes down on the school').toBeLessThan(5);
            }
        let [air, back, drops, wrong] = [0, 0, 0, 0];
        for (const { rows } of birds)
          rows.forEach((r, i) => {
            const was = rows[i - 1];
            if (r.state !== 'air' || was?.state !== 'air') return;
            const [dx, dy] = [r.x - was.x, r.y - was.y];
            // Faster than the wobble of a hover.
            const tailFirst = -dx * r.facing > Math.max(0.08, 0.1 * Math.abs(dy));
            air++;
            if (tailFirst) back++;
            if (dy < -0.1 && Math.abs(dy) > 2 * Math.abs(dx)) {
              drops++;
              if (tailFirst) wrong++;
            }
          });
        expect(drops, 'steep drops seen').toBeGreaterThan(50);
        expect(wrong / drops, 'share of the steep drops facing the wrong way').toBeLessThan(0.03);
        // A turn at speed still shows the old side for a moment.
        expect(back / air, 'share of the time in the air going tail first').toBeLessThan(0.05);
      });
});

// Bay ducks, Bufflehead, Common Goldeneye and scoters (research/birds/anatidae-2.md).
describe('Bay ducks, Bufflehead, Common Goldeneye and scoters', () => {
  /** Each dive of a run: its rows, the last row before it and the ones after it up to the next. */
  const divesOf = (rows: Row[]) => {
    const downs = rows.flatMap((r, i) => (i && r.state === 'under' && rows[i - 1].state !== 'under' ? [i] : []));
    return downs.map((from, k) => {
      const up = rows.findIndex((r, i) => i > from && r.state !== 'under');
      return { from, up, under: rows.slice(from, up), after: rows.slice(up, downs[k + 1] ?? rows.length) };
    });
  };
  const DIVERS = ['Greater Scaup', 'Lesser Scaup', 'Ring-necked Duck', 'Bufflehead', 'Common Goldeneye'];
  for (const species of DIVERS)
    for (const seed of SEEDS)
      it(`${species} forage, seed ${seed}: goes under for seconds on end, takes food off the bottom with its bill, and comes up`, () => {
        const { rows, takes, size } = traceBehavior(species, 'beach', 'forage', seed);
        const dives = divesOf(rows);
        expect(dives.length, 'dives').toBe(species === 'Ring-necked Duck' ? 2 : species === 'Bufflehead' ? 4 : 3);
        for (const { from, up, under, after } of dives) {
          expect((up - from) / 30, 'seconds under').toBeGreaterThan(3.5);
          expect((up - from) / 30, 'seconds under').toBeLessThan(6.5);
          expect(under.some((r) => r.crown < 0), 'out of sight').toBe(true);
          expect(takes.filter((q) => q.t >= under[0].t && q.t <= under.at(-1)!.t && q.y < -1).length, 'one bite below').toBe(1);
          expect(under.some((r) => r.carry), 'seen in its bill').toBe(true);
          expect(Math.max(...rows.slice(Math.max(0, from - 12), from).map((r) => r.y)), 'a jump').toBeGreaterThan(species === 'Common Goldeneye' ? -1 : 0.1);
          const far = Math.abs(rows[up].x - rows[from].x) / size;
          if (species === 'Greater Scaup') expect(far, 'comes up close by').toBeLessThan(1.2);
          if (species === 'Lesser Scaup') expect(far, 'goes on at a slant').toBeGreaterThan(0.4);
          if (/Bufflehead|Goldeneye/.test(species)) expect(after.every((r) => !r.carry), 'nothing in its bill').toBe(true);
        }
        if (species === 'Common Goldeneye')
          for (const [k, d] of dives.entries()) {
            const before = rows.slice(Math.max(0, d.from - 30), d.from);
            expect(Math.max(...before.map((r) => r.head)), 'jerks its head').toBeGreaterThan(0.2);
            expect(Math.min(...before.map((r) => r.puff)), 'sleek').toBeLessThan(-0.4);
            if (k) expect((d.from - dives[k - 1].up) / (d.up - d.from), 'rests about as long').toBeGreaterThan(0.7);
          }
        if (species === 'Ring-necked Duck') {
          const tips = rows.slice(dives[1].up).filter((r) => r.state === 'afloat' && r.pitch < -0.9);
          expect(tips.length / 30, 'seconds tipped up in the shallows').toBeGreaterThan(0.5);
          expect(takes.some((q) => q.t >= tips[0].t), 'and feeds there').toBe(true);
        }
      });

  for (const species of ['Surf Scoter', 'White-winged Scoter']) {
    for (const seed of SEEDS)
      it(`${species} forage, seed ${seed}: goes under with its wings half open, kicks to the bottom and takes a mussel there`, () => {
        const { rows, takes } = traceBehavior(species, 'beach', 'forage', seed);
        const dives = divesOf(rows);
        expect(dives.length, 'dives').toBe(3);
        for (const { from, under } of dives) {
          expect(under.length / 30, 'seconds under').toBeGreaterThan(3.5);
          expect(under.every((r) => r.wings === 'open' && r.sweep > 0.4 && r.sweep < 0.8), 'wings half open').toBe(true);
          // On the bottom: past the first and before the last part of a second. Near .4 of it in the shallows before it was held down.
          const deep = under.slice(12, -9);
          expect(deep.filter((r) => r.wingTip![1] > 0.2).length / deep.length, 'share of it with a wing out of the water').toBeLessThan(0.35);
          expect(span(under.map((r) => r.stride)), 'feet kicking').toBeGreaterThan(1.5);
          expect(takes.filter((q) => q.t >= under[0].t && q.t <= under.at(-1)!.t && q.y < -1).length, 'one bite below').toBe(1);
          if (species === 'Surf Scoter') expect(Math.max(...rows.slice(Math.max(0, from - 12), from).map((r) => r.y)), 'springs forward').toBeGreaterThan(0.2);
        }
      });
    for (const seed of SEEDS)
      it(`${species} diveTogether, seed ${seed}: most of the raft is under within seconds, and up again nearly together`, () => {
        const { birds } = traceBehavior(species, 'beach', 'diveTogether', seed);
        const dives = birds.map((b) => divesOf(b.rows)).filter((d) => d.length);
        expect(dives.length / birds.length, 'share that dives').toBeGreaterThan(0.7);
        const gone = Math.max(...birds[0].rows.map((_, i) => birds.filter((b) => b.rows[i]?.state === 'under').length));
        expect(gone / birds.length, 'share under at once').toBeGreaterThan(0.6);
        for (const k of [0, 1, 2]) {
          const wave = dives.map((d) => d[k]);
          expect(wave.every(Boolean), 'all in every wave').toBe(true);
          expect(span(wave.map((d) => d.from)) / 30, `wave ${k + 1}: seconds from the first down to the last`).toBeLessThan(5);
          expect(span(wave.map((d) => d.up)) / 30, `wave ${k + 1}: seconds from the first up to the last`).toBeLessThan(5);
          expect(wave.filter((d) => Math.min(...d.under.map((r) => r.y)) < -2.5).length / wave.length, `wave ${k + 1}: share well down`).toBeGreaterThan(0.6);
        }
      });
    it(`${species} diveTogether: comes up clear of the others`, () => {
      let [ups, close] = [0, 0];
      for (let seed = 1; seed <= 12; seed++) {
        const { birds, size } = traceBehavior(species, 'beach', 'diveTogether', seed);
        for (const b of birds)
          for (const { up } of divesOf(b.rows)) {
            const at = b.rows[up];
            if (!at) continue;
            ups++;
            if (birds.some((o) => o !== b && o.rows[up]?.state === 'afloat' && Math.hypot(o.rows[up].x - at.x, o.rows[up].depth - at.depth) / size < MIN_GAP - 0.01)) close++;
          }
      }
      expect(close / ups, 'share that comes up within MIN_GAP of another').toBeLessThan(0.15);
    });
  }

  for (const [species, keys] of [['Common Merganser', ['forage', 'snorkel']], ['Red-breasted Merganser', ['forage', 'snorkel']], ['Horned Grebe', ['forage']], ['Red-necked Grebe', ['forage']], ['Pied-billed Grebe', ['forage']]] as const)
    for (const key of keys)
      it(`${species} ${key}: swims to its food, never through the air`, () => {
        for (const seed of SEEDS) expect(traceBehavior(species, 'beach', key, seed).rows.some((r) => r.state === 'air'), `seed ${seed}`).toBe(false);
      });

  for (const species of ['Greater Scaup', 'Lesser Scaup', 'Ring-necked Duck', 'Surf Scoter', 'White-winged Scoter'])
    it(`${species}: some catches are swallowed below, some brought up`, () => {
      const up = Array.from({ length: 12 }, (_, i) => divesOf(traceBehavior(species, 'beach', 'forage', i + 1).rows)).flat().map((d) => d.after.some((r) => r.carry && r.t < d.after[0].t + 0.5));
      expect(up.some((v) => v) && up.some((v) => !v)).toBe(true);
    });

  for (const [species, key] of [['Bufflehead', 'skiDisplay'], ['Common Goldeneye', 'headThrow'], ['Ruddy Duck', 'bubbleDisplay']] as const)
    it(`${species} ${key} in a flock: always one drake and one hen, and only the drake displays`, () =>
      withRandom(seededRandom(4), () => {
        const f = new Flock(new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach)));
        f.grow();
        const pairs: string[] = [];
        for (const b of f.birds) {
          const o = b as unknown as { enlist(mate: Bird, part: unknown): void };
          const enlist = o.enlist.bind(b);
          o.enlist = (mate, part) => {
            if (b.current === key) pairs.push([b.variant, mate.variant].sort().join());
            enlist(mate, part);
          };
        }
        for (let i = 0; i < 60 * 300; i++) {
          if (i % 600 === 0) f.birds[(i / 600) % f.birds.length].perform(key);
          f.update(1 / 60);
          for (const b of f.birds) if (b.variant !== 'adult' && b.current === key) expect(b.pose.feet > 1.9 || b.pose.neck > 2.5 || b.pose.throat > 0.5, 'a hen displaying').toBe(false);
        }
        expect(new Set(pairs)).toEqual(new Set(['adult,female']));
        expect(pairs.length).toBeGreaterThan(10);
      }));

  it('a duck that dives from a lane farther out is drawn cut at its own waterline till it is out of it', () => {
    withRandom(seededRandom(1), () => {
      const f = new Flock(new (SPECIES.find((c) => c.taxon.common === 'Common Goldeneye')!)(new World(HABITATS.beach)));
      f.grow();
      const b = f.birds[0];
      f.birds.forEach((o) => (o.depth = (o as unknown as { depthTo: number }).depthTo = -2));
      f.perform('diveTogether');
      let [under, cut] = [0, 0];
      for (let i = 0; i < 60 * 20 && under < 90; i++) {
        f.update(1 / 60);
        if (!b.submerged) continue;
        under++;
        if (b.depth > -0.05) continue;
        // The strips it is drawn through, bottom and top.
        const strips: [number, number][] = [];
        const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k === 'rect' ? (_x: number, y: number, _w: number, h: number) => strips.push([y, y + h]) : k in o ? o[k as string] : () => undefined) });
        drawBirds(ctx as unknown as CanvasRenderingContext2D, [b]);
        if (strips.some(([lo, hi]) => Math.abs(lo) < 1e-9 && Math.abs(hi + b.depth) < 1e-9)) cut++;
        else cut = -Infinity;
      }
      expect(cut, 'frames cut at its own waterline').toBeGreaterThan(3);
      expect(under).toBe(90);
    });
  });

  it('Bufflehead diveTogether: a small flock goes under within a few seconds, and often one stays up to watch until the rest are done', () => {
    let watched = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { birds } = traceBehavior('Bufflehead', 'beach', 'diveTogether', seed);
      const first = birds.map((b) => b.rows.findIndex((r) => r.state === 'under'));
      const divers = first.filter((i) => i >= 0);
      expect(birds.length - divers.length, 'up').toBeLessThanOrEqual(1);
      expect((Math.max(...divers) - Math.min(...divers)) / 30, 'seconds from the first under to the last').toBeLessThan(6);
      watched += birds.length - divers.length;
      const lookout = birds.find((_, i) => first[i] < 0)?.rows;
      const up = Math.max(...birds.map((b) => b.rows.length - [...b.rows].reverse().findIndex((r) => r.state === 'under')).filter((_, j) => first[j] >= 0));
      if (lookout) expect(lookout[up].neckExt, 'neck up till the last diver is back').toBeGreaterThan(1.25);
    }
    expect(watched, 'flocks of 12 with a lookout').toBeGreaterThanOrEqual(5);
    expect(watched, 'not all').toBeLessThan(12);
  });

  for (const seed of SEEDS) {
    it(`Bufflehead skiDisplay, seed ${seed}: bobs his puffed head very fast before a hen, flies low over her, skis in on his feet, crest raised, and jerks up his wings`, () => {
      const { rows, size } = traceBehavior('Bufflehead', 'beach', 'skiDisplay', seed);
      const off = rows.findIndex((r) => r.state === 'air');
      const bobs = rows.slice(0, off).filter((r) => r.crest > 0.95);
      expect(rock(bobs.map((r) => r.neckExt - 1.08), 0.2), 'swings of the head').toBeGreaterThanOrEqual(12);
      expect(bobs.length / 30, 'in seconds').toBeLessThan(2.5);
      expect(bobs.every((r) => (r.others[0][0] - r.x) * r.facing > 0), 'facing her').toBe(true);
      const flight = rows.filter((r) => r.state === 'air');
      const over = flight.reduce((a, r) => (Math.abs(r.x - r.others[0][0]) < Math.abs(a.x - a.others[0][0]) ? r : a));
      expect(Math.abs(over.x - over.others[0][0]) / size, 'over her').toBeLessThan(0.15);
      expect(over.y / size, 'above her back').toBeGreaterThan(0.5);
      expect(Math.max(...flight.map((r) => r.y)) / size, 'low').toBeLessThan(1.5);
      const ski = rows.filter((r) => r.feet > 1.9 && r.y < 0.2 * size);
      expect(Math.abs(ski.at(-1)!.x - ski[0].x) / size, 'skis along').toBeGreaterThan(0.4);
      expect(ski.every((r) => r.crest > 0.9 && r.pitch > 0.2), 'crest and breast high').toBe(true);
      expect(Math.max(...ski.slice(2).map((r) => Math.abs(r.foot[1]))) / size, 'soles on the surface').toBeLessThan(0.05);
      expect(ski.every((r) => r.keel < 0.1 * size), 'the body just over it').toBe(true);
      expect(Math.max(...ski.map((r) => r.splash)), 'a spray').toBeGreaterThan(0.2);
      const down = rows.slice(rows.indexOf(ski.at(-1)!));
      const jerk = down.findIndex((r) => r.state === 'afloat' && r.wings === 'open' && r.flap > 0.95);
      expect(jerk, 'wings up').toBeGreaterThan(0);
      expect(jerk / 30, 'at once').toBeLessThan(0.6);
      expect(rock(down.filter((r) => r.wings === 'folded' && r.crest > 0.95).map((r) => r.neckExt - 1.08), 0.2), 'and bobs again').toBeGreaterThanOrEqual(8);
    });

    it(`Common Goldeneye headThrow, seed ${seed}: head whipped back to the rump, bill to the sky, slung forward with a call as the feet kick water up behind him, in little more than a second`, () =>
      withRandom(seededRandom(seed), () => {
        const drake = new (SPECIES.find((c) => c.taxon.common === 'Common Goldeneye')!)(new World(HABITATS.beach));
        drake.update(1 / 60);
        drake.perform('headThrow');
        const rest = drake.pose.neck;
        let far = 0;
        let throws = 0, moving = 0, back = false;
        for (let i = 0; i < 60 * 30 && drake.current; i++) {
          drake.world.step(1 / 60);
          drake.update(1 / 60);
          const p = drake.pose;
          if (p.neck > 2.5) far = Math.max(far, Math.abs((drake.party[0]?.pos.x ?? Infinity) - drake.pos.x) / drake.size);
          if (Math.abs(p.neck - rest) > 0.005 || Math.abs(p.neckExt - 1) > 0.005) moving++;
          else if (moving) {
            expect(back, 'head back').toBe(true);
            expect(moving / 60, 'seconds').toBeGreaterThan(1.1);
            expect(moving / 60, 'seconds').toBeLessThan(1.45);
            [moving, back] = [0, false];
            throws++;
          }
          const head = drake.headPoint();
          const [aft, up] = [(drake.pos.x - head.x) * p.facing, drake.billTip().y - head.y];
          if (aft > 0.05 * drake.size && up > 0.1 * drake.size) back = true;
          for (const q of drake.world.particles.filter((q) => q.kind === 'splash')) {
            expect((q.x - drake.pos.x) * p.facing, 'behind him').toBeLessThan(0);
            expect(back || !moving || p.speech !== null, 'once the head has been back').toBe(true);
          }
        }
        expect(throws).toBe(3);
        expect(far, 'to a hen close by').toBeLessThan(1.4);
      }));

    it(`Common Goldeneye courtGroup, seed ${seed}: drakes throw their heads round one hen; she swims off and dives, and they all go after her`, () => {
      const { birds, size } = traceBehavior('Common Goldeneye', 'beach', 'courtGroup', seed);
      const thrown = (b: BirdTrace) => b.rows.filter((r, i) => i && r.neck > 2.5 && b.rows[i - 1].neck <= 2.5).length;
      const drakes = birds.filter((b) => thrown(b));
      const hens = birds.filter((b) => !drakes.includes(b) && b.rows.some((r) => r.state === 'under'));
      expect(drakes.length, 'drakes').toBeGreaterThanOrEqual(5);
      expect(hens.length, 'one hen dives').toBe(1);
      // Through the whole courtship the hen is never one with another.
      const others = birds.filter((b) => !drakes.includes(b) && b !== hens[0]);
      let one = 0;
      hens[0].rows.forEach((r, k) => {
        if (k > 105 && r.state !== 'under' && others.some((b) => b.rows[k] && Math.hypot(b.rows[k].x - r.x, b.rows[k].depth - r.depth) < MIN_GAP * size * 0.9)) one++;
      });
      expect(one / 30, 'seconds with another hen as one').toBeLessThan(0.4);
      const hen = hens[0].rows;
      const down = hen.findIndex((r) => r.state === 'under');
      expect(Math.abs(hen[down - 1].x - hen[down - 90].x) / size, 'swims off').toBeGreaterThan(0.6);
      const up = hen.findIndex((r, i) => i > down && r.state !== 'under');
      for (const { rows } of drakes) {
        const after = rows.findIndex((r, i) => i >= down && r.state === 'under');
        expect(after, 'dives too').toBeGreaterThan(down);
        expect((after - down) / 30, 'at once').toBeLessThan(1.5);
        expect(rows[after + 45].depth, 'out of its lane on the water within 1.5 s').toBeGreaterThan(-0.05);
        const last = rows.slice(up).findIndex((r) => r.neck > 2.5) + up;
        expect(last, 'displays there').toBeGreaterThan(up);
        expect(Math.abs(rows[last].x - hen[last].x) / size, 'comes up round her').toBeLessThan(1.7);
      }
    });

    for (const species of ['Greater Scaup', 'Lesser Scaup'])
      it(`${species} holdPlace, seed ${seed}: the raft faces the current and is carried back, and the birds at the back fly up to the front, so it stays where it is`, () => {
        const { birds, size } = traceBehavior(species, 'beach', 'holdPlace', seed);
        const n = Math.min(...birds.map((b) => b.rows.length));
        const at = (k: number) => birds.map((b) => b.rows[k]).filter((r) => r.state === 'afloat' && r.patter < 0.1);
        const flown = birds.map((b) => b.rows.findIndex((r) => r.state === 'air'));
        const trips = flown.filter((i) => i > 0);
        expect(trips.length, 'birds flying up').toBeGreaterThanOrEqual(6);
        for (const [j, i] of flown.entries()) {
          if (i < 0) continue;
          const rows = birds[j].rows;
          expect(rows.slice(i - 30, i).filter((r) => r.patter > 0.5).length, 'patters off').toBeGreaterThan(8);
          expect(rows[i - 40].x, 'from the back').toBeLessThanOrEqual(Math.min(...at(i - 40).map((r) => r.x)) + 0.05);
          const down = rows.findIndex((r, k) => k > i && r.state !== 'air');
          expect(rows[down].x, 'to the front').toBeGreaterThan(Math.max(...at(down).filter((r) => r !== rows[down]).map((r) => r.x)));
        }
        const [t0, t1] = [Math.min(...trips) - 30, n - 1];
        for (let k = t0; k < t1; k++) expect(at(k).every((r) => r.facing === 1), 'all facing the current').toBe(true);
        const still = birds[flown.indexOf(Math.max(...trips))].rows;
        expect(still[t0].x - still[Math.max(...trips) - 40].x, 'carried back').toBeGreaterThan(size);
        const mid = (k: number) => { const xs = at(k).map((r) => r.x); return (Math.max(...xs) + Math.min(...xs)) / 2; };
        expect(Math.abs(mid(t1) - mid(t0)) / size, 'the raft stays').toBeLessThan(0.5);
      });

    it(`takeoffRun, seed ${seed}: a Bufflehead and a goldeneye run less far than a scaup`, () => {
      const run = (species: string) => {
        const { rows } = traceBehavior(species, 'beach', 'takeoffRun', seed);
        const steps = rows.filter((r) => r.patter > 0);
        return Math.abs(steps.at(-1)!.x - steps[0].x);
      };
      const [bufflehead, goldeneye, scaup] = ['Bufflehead', 'Common Goldeneye', 'Greater Scaup'].map(run);
      expect(bufflehead).toBeLessThan(0.7 * scaup);
      expect(goldeneye).toBeLessThan(0.85 * scaup);
    });
  }
});

// Gulls, Common Tern and Parasitic Jaeger (research/birds/laridae-2.md, stercorariidae.md).
describe('Gulls, tern and jaeger', () => {
  const look = (name: string) => new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.beach)).look;
  const LAND = HABITATS.beach.water!.from;
  /** Rows where a catch comes into the bill. */
  const catches = (rows: Row[]) => rows.flatMap((r, i) => (i && r.carry && !rows[i - 1].carry ? [i] : []));

  for (const seed of SEEDS) {
    it(`Heermann’s Gull pirate, seed ${seed}: sits in front of a pelican that has dived, and snatches the fish as it lifts its bill`, () => {
      const { rows, size } = traceBehavior('Heermann’s Gull', 'beach', 'pirate', seed);
      const pelican = (i: number) => rows[i].others[0];
      expect(Math.max(...rows.flatMap((r) => r.others.map((o) => o[1]))), 'the pelican dives from high up').toBeGreaterThan(24);
      // Whole as it circles: its raised wing reaches about 15 over its feet, and the scene ends at STAGE.top.
      expect(Math.max(...rows.flatMap((r) => r.others.filter((o) => o[0] < STAGE.width).map((o) => o[1]))), 'none of it cut off at the top').toBeLessThan(STAGE.top - 15);
      const [i] = catches(rows);
      expect(rows[i].carry, 'a fish').toBe('fish');
      expect(pelican(i - 1)[8], 'the pelican had it').toBe('fish');
      expect(pelican(i)[8], 'and has lost it').toBeNull();
      // Its bill was held down until then, and is on the way up.
      expect(pelican(i)[5] - pelican(i - 20)[5], 'the pelican lifts its bill').toBeGreaterThan(0.1);
      const sitting = rows.slice(0, i).filter((r) => r.state === 'afloat');
      expect(sitting.length / 30, 'seconds waiting on the water').toBeGreaterThan(1.5);
      for (const r of sitting.slice(10)) {
        const [x, , , , , , , facing] = r.others[0];
        expect((r.x - x) * facing, 'in front of it').toBeGreaterThan(0);
        expect(r.facing, 'facing it').toBe(-facing);
      }
      expect(Math.abs(rows[i].x - pelican(i)[0]) / size, 'body lengths from the pelican as it snatches').toBeLessThan(2);
      expect(sitting.some((r) => r.beakOpen > 0.3), 'whining').toBe(true);
      const end = rows.at(-1)!;
      expect(end.carry, 'swallowed').toBeNull();
      expect(end.x, 'back ashore').toBeLessThan(LAND);
      const last = rows.filter((r) => r.others[0]).at(-1)!.others[0];
      expect(last[0] < -8 || last[0] > 108, `the pelican flies out of the scene, last seen at ${last[0]}`).toBe(true);
    });

    it(`Parasitic Jaeger forage, seed ${seed}: chases through twists and turns; a tern that is not robbed leaves with its fish`, () => {
      const { rows } = traceBehavior('Parasitic Jaeger', 'beach', 'forage', seed);
      // Each tern in turn: a new one comes in from past the right edge.
      const starts = rows.flatMap((r, i) => (r.others[0] && (!i || !rows[i - 1].others[0] || r.others[0][0] - rows[i - 1].others[0][0] > 40 || (r.others[0][0] > 103 && r.others[0][7] < 0 && rows[i - 1].others[0][7] > 0)) ? [i] : []));
      const chases = starts.map((from, k) => rows.slice(from, starts[k + 1] ?? rows.length));
      expect(chases.length, 'chases').toBeGreaterThanOrEqual(2);
      expect(chases.length, 'chases').toBeLessThanOrEqual(4);
      for (const [k, chase] of chases.entries()) {
        const near = chase.filter((r) => r.state === 'air' && Math.hypot(r.x - r.others[0][0], r.y - r.others[0][1]) < 13);
        expect(near.length / 30, 'seconds close behind').toBeGreaterThan(2);
        const turns = near.filter((r, i) => i > 0 && r.others[0][7] !== near[i - 1].others[0][7]).length;
        const mine = near.filter((r, i) => i > 0 && r.facing !== near[i - 1].facing).length;
        expect(turns, 'the tern turns about').toBeGreaterThanOrEqual(2);
        expect(mine, 'and the jaeger with it').toBeGreaterThanOrEqual(2);
        const last = chase.filter((r) => r.others[0]).at(-1)!.others[0];
        expect(last[0] < -8 || last[0] > 108, 'the tern flies out of the scene').toBe(true);
        expect(last[8], 'with its fish, but for the last').toBe(k < chases.length - 1 ? 'fish' : null);
      }
      const [i] = catches(rows);
      expect(rows[i].state, 'takes it in the air').toBe('air');
      expect(rows[i].alt, 'above the water').toBeGreaterThan(1);
    });

    for (const species of ['Short-billed (Mew) Gull', 'Bonaparte’s Gull'])
      it(`${species} footPaddle, seed ${seed}: treads in an inch of water, one foot then the other, and pecks what comes up`, () => {
        const { rows, takes, pecks, size } = traceBehavior(species, 'beach', 'footPaddle', seed);
        const treading = rows.filter((r) => Math.abs(r.stride) > 0.05 && r.state === 'wading');
        expect(treading.length / 30, 'seconds treading in the water').toBeGreaterThan(3);
        expect(span(treading.map((r) => r.x)), 'on one spot').toBeLessThan(0.05 * size);
        for (const r of treading) expect(-r.y, 'deep enough to be water, no deeper than its legs').toBeLessThan(0.16 * size);
        expect(Math.max(...rows.map((r) => r.mud)), 'the sand is stirred up').toBeGreaterThan(3);
        expect(takes.length, 'eats').toBeGreaterThanOrEqual(1);
        for (const p of pecks) expect(Math.abs(p.x - treading[0].x), 'no step back').toBeLessThan(0.05 * size);
      });

    it(`Common Tern forage, seed ${seed}: bill down, a hover, a steep drop with half-closed wings, about a second under`, () => {
      const { rows, takes } = traceBehavior('Common Tern', 'beach', 'forage', seed);
      const ins = rows.flatMap((r, i) => (i && r.alt < -0.5 && rows[i - 1].alt >= -0.5 ? [i] : []));
      expect(ins.length, 'plunges').toBeGreaterThanOrEqual(1);
      for (const i of ins) {
        const out = rows.findIndex((r, k) => k > i && r.alt >= -0.5);
        expect((out - i) / 30, 'seconds under').toBeGreaterThan(0.6);
        expect((out - i) / 30, 'seconds under').toBeLessThan(1.6);
        let top = i;
        while (rows[top - 1].alt > rows[top].alt) top--;
        expect(rows[top].alt, 'drops from').toBeGreaterThan(10);
        expect(Math.abs(rows[i].x - rows[top].x) / (rows[top].alt - rows[i].alt), 'all but straight down').toBeLessThan(0.35);
        expect(Math.min(...rows.slice(i - 5, i).map((r) => r.wingBend)), 'wings half closed').toBeGreaterThan(0.3);
        const before = rows.slice(top - 20, top);
        expect(span(before.map((r) => r.x)), 'hovers first').toBeLessThan(4);
        expect(before.every((r) => r.head < -0.6), 'bill down').toBe(true);
      }
      expect(takes.length, 'one fish, at the last').toBe(1);
      expect(takes[0].t, 'the plunges before it missed').toBeGreaterThan(rows[ins.at(-1)!].t - 0.1);
    });

    it(`California Gull soar, seed ${seed}: hangs in the wind, slowly forward, with hardly a flap`, () => {
      const { rows, size } = traceBehavior('California Gull', 'beach', 'soar', seed);
      // The longest stretch in the air at a slow pace.
      let slow: Row[] = [], run: Row[] = [];
      for (const r of rows) {
        run = r.state === 'air' && r.speed > 0 && r.speed < size * 0.6 ? [...run, r] : [];
        if (run.length > slow.length) slow = run;
      }
      expect(slow.length / 30, 'seconds hanging').toBeGreaterThan(4);
      expect(new Set(slow.map((r) => r.facing)).size, 'one way').toBe(1);
      expect(span(slow.map((r) => r.flap)), 'the wings held').toBeLessThan(0.2);
      expect(Math.min(...slow.map((r) => r.wingTip![1] - r.y)) / size, 'the length of the wing to see').toBeGreaterThan(0.6);
      expect((slow.at(-1)!.x - slow[0].x) * slow[0].facing / size, 'forward').toBeGreaterThan(1.5);
    });

    it(`dips, seed ${seed}: the bill goes to the water, not only the breast`, () => {
      for (const [species, key, dips] of [['Short-billed (Mew) Gull', 'dipFeed', 1], ['Bonaparte’s Gull', 'skimDips', 3]] as const) {
        const { rows, takes } = traceBehavior(species, 'beach', key, seed);
        expect(takes.length, `${species}: dips`).toBe(dips);
        for (const t of takes) expect(Math.min(...rows.filter((r) => Math.abs(r.t - t.t) < 0.1).map((r) => r.bill[1])), `${species}: bill over the water at ${t.t} s`).toBeLessThan(0.5);
      }
      for (const { rows } of traceBehavior('Heermann’s Gull', 'beach', 'gatherOverFish', seed).birds)
        for (const i of catches(rows)) expect(Math.min(...rows.slice(Math.max(0, i - 3), i + 2).map((r) => r.bill[1])), 'bill over the water as it snatches a fish').toBeLessThan(0.7);
    });

    it(`dropShellfish, seed ${seed}: holds the clam from the sand to the drop, and follows it down`, () => {
      for (const species of ['Short-billed (Mew) Gull', 'California Gull', 'Glaucous-winged Gull', 'Heermann’s Gull'])
        withRandom(seededRandom(seed), () => {
          const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach));
          bird.perform('dropShellfish');
          let [had, dropped, falls] = [false, false, 0];
          while (bird.current) {
            bird.world.step(1 / 60);
            bird.update(1 / 60);
            const clam = bird.world.particles.find((p) => p.kind === 'clam');
            if (bird.pose.carry) had = true;
            if (clam) dropped = true;
            else if (had && !dropped && !bird.pose.carry) expect.fail(`${species}: its bill is empty before it has dropped the clam`);
            if (clam && clam.y > clam.floor + 0.5) {
              falls++;
              expect(clam.y, `${species}: the clam is under it all the way`).toBeLessThan(bird.pos.y + 0.5);
            }
          }
          expect(falls, `${species}: frames falling`).toBeGreaterThan(30);
        });
    });

    it(`roostTogether, seed ${seed}: some sit and rest, others stand and preen`, () => {
      for (const species of ['Short-billed (Mew) Gull', 'California Gull', 'Heermann’s Gull', 'Bonaparte’s Gull', 'Common Tern', 'Caspian Tern']) {
        const { birds } = traceBehavior(species, 'beach', 'roostTogether', seed);
        expect(birds.filter((b) => b.rows.some((r) => r.head <= -2.1)).length, `${species}: preening`).toBeGreaterThan(0);
        expect(birds.filter((b) => b.rows.filter((r) => r.crouch > 0.9).length > 90).length, `${species}: sitting`).toBeGreaterThan(0);
      }
    });

    it(`dropShellfish, seed ${seed}: a gull comes down off the drop the way it faces`, () => {
      for (const species of ['Short-billed (Mew) Gull', 'California Gull', 'Glaucous-winged Gull', 'Heermann’s Gull']) {
        const { rows } = traceBehavior(species, 'beach', 'dropShellfish', seed);
        const air = rows.filter((r, i) => i && r.state === 'air' && rows[i - 1].state === 'air');
        const back = rows.filter((r, i) => i && r.state === 'air' && rows[i - 1].state === 'air' && -(r.x - rows[i - 1].x) * r.facing > Math.max(0.08, 0.25 * Math.abs(r.y - rows[i - 1].y)));
        expect(back.length / air.length, `${species}: share of the flight tail first`).toBeLessThan(0.02);
      }
    });
  }

  it('about two in three of the jaeger’s chases fail', () => {
    let [won, all] = [0, 0];
    for (let seed = 1; seed <= 60; seed++)
      withRandom(seededRandom(seed), () => {
        const bird = new (SPECIES.find((c) => c.taxon.common === 'Parasitic Jaeger')!)(new World(HABITATS.beach));
        bird.perform('forage');
        const terns = new Set<Bird>();
        while (bird.current) bird.world.step(1 / 30), bird.update(1 / 30), bird.party.forEach((o) => terns.add(o));
        all += terns.size;
        won++;
      });
    expect(won / all).toBeGreaterThan(0.28);
    expect(won / all).toBeLessThan(0.4);
  });

  it('a gull or tern that goes out of its flock’s room for fish catches one and comes back', () => {
    for (const [species, key] of [['Common Tern', 'forage'], ['Caspian Tern', 'forage'], ['Heermann’s Gull', 'pirate']] as const) {
      let trips = 0;
      for (const seed of SEEDS)
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach)));
          f.grow();
          const out = new Map<Bird, number>();
          for (let i = 0; i < 30 * 60 * 10; i++) {
            // As the last bird is done the flock's next turn begins, and its room may move: the one before it counts.
            const [lo, hi] = f.area!.x;
            f.update(1 / 30);
            for (const b of f.birds) {
              if (b.current === key && !out.has(b)) out.set(b, b.taken);
              if (b.current !== key) {
                // The other way out: home to the beach from the crowd over a school.
                if (b.current !== 'gatherOverFish') expect(b.roaming, 'only for this').toBe(false);
                if (!out.has(b)) continue;
                trips++;
                expect(b.taken, `${species}, seed ${seed}: a catch`).toBeGreaterThan(out.get(b)!);
                out.delete(b);
                expect(b.pos.x > lo - 1 && b.pos.x < hi + 1, `${species}, seed ${seed}: back in the room, at ${b.pos.x.toFixed(1)}`).toBe(true);
              }
            }
          }
        });
      expect(trips, `${species}: trips`).toBeGreaterThan(5);
    }
  });

  it('black wingtips with white spots, marks on the bill, and a streaked head where most are seen outside the breeding season', () => {
    for (const name of ['Short-billed (Mew) Gull', 'California Gull']) expect([look(name).wingTip, look(name).wingTipSpots], name).toEqual(['#1c1c1e', '#ffffff']);
    expect(look('Glaucous-winged Gull').wingTip, 'no black').toBeUndefined();
    expect(look('Short-billed (Mew) Gull').beakBands, 'unmarked').toBeUndefined();
    expect(look('California Gull').beakBands!.length, 'red and black').toBe(2);
    expect(look('Heermann’s Gull').headStreaks).toBeTruthy();
    expect(look('Heermann’s Gull').beakBands![0].to, 'a black tip').toBe(1);
    expect(look('Bonaparte’s Gull').wingEdge).toBeTruthy();
    expect(look('California Gull').eyeRing, 'a plain dark eye').toBeUndefined();
    expect(look('Common Tern').tailFork, 'a deep fork').toBeGreaterThan(0.5);
    // The bar crosses the open wing only on this shape (drawAngledWing).
    expect([look('Parasitic Jaeger').wingShape, !!look('Parasitic Jaeger').wingBar], 'the white flash shows in flight').toEqual(['angled', true]);
  });

  it('no soaring for the Bonaparte’s Gull and the Common Tern, which every source has flapping', () => {
    const soars = (name: string) => behaviorsOf(SPECIES.find((c) => c.taxon.common === name)!).find((b) => b.key === 'soar')?.spec.cue;
    for (const name of ['Bonaparte’s Gull', 'Common Tern']) expect(soars(name), name).toBeUndefined();
    const texts = ['Short-billed (Mew) Gull', 'California Gull', 'Heermann’s Gull', 'Glaucous-winged Gull', 'Caspian Tern'].map(soars);
    expect(new Set(texts).size, 'a text of its own each').toBe(5);
  });

  it('a gull treading in the shallows has them to itself, in a flock too', () => {
    // Over 20 flocks: 68% (Short-billed) and 70% (Bonaparte's) of the time with another bird on it, before; 6% and 5% now.
    for (const species of ['Short-billed (Mew) Gull', 'Bonaparte’s Gull']) {
      let [wet, near, runs] = [0, 0, 0];
      for (let seed = 1; seed <= 6; seed++)
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.beach)));
          f.grow();
          const was = new Map<Bird, string | null>();
          for (let i = 0; i < 30 * 60 * 10; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              if (b.current === 'footPaddle' && was.get(b) !== 'footPaddle') runs++;
              was.set(b, b.current);
              if (b.current !== 'footPaddle' || b.airborne || b.pos.y >= 0) continue;
              wet++;
              if (f.birds.some((o) => o !== b && !o.airborne && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y, o.depth - b.depth) < MIN_GAP * b.size)) near++;
            }
          }
        });
      expect(runs, `${species}: bouts in an hour`).toBeGreaterThan(8);
      expect(near / wet, `${species}: share of it on top of another`).toBeLessThan(0.25);
    }
  });

  it('over a school of fish each keeps to a place in the crowd', () => {
    // Bonaparte's, 20 flocks: 43% of the time within MIN_GAP of another before, 30% now.
    let [air, near] = [0, 0];
    for (let seed = 1; seed <= 10; seed++) {
      const { birds, size } = traceBehavior('Bonaparte’s Gull', 'beach', 'gatherOverFish', seed);
      birds[0].rows.forEach((_, i) => {
        const up = birds.map((b) => b.rows[i]).filter((r) => r.state === 'air' && r.x > LAND + 2);
        for (const r of up) {
          air++;
          if (up.some((o) => o !== r && Math.hypot(o.x - r.x, o.y - r.y) < MIN_GAP * size)) near++;
        }
      });
    }
    expect(near / air).toBeLessThan(0.36);
  });
});

describe('Scratching sparrows (research/birds/passerellidae.md)', () => {
  const [TOWHEE, FOX, SONG, JUNCO] = ['Spotted Towhee', 'Fox Sparrow', 'Song Sparrow', 'Dark-eyed Junco'];
  const [WHITE, GOLD, THROATED, SAVANNAH, CHIPPING] = ['White-crowned Sparrow', 'Golden-crowned Sparrow', 'White-throated Sparrow', 'Savannah Sparrow', 'Chipping Sparrow'];
  const cls = (name: string) => SPECIES.find((c) => c.taxon.common === name)!;
  /** Each scratch: both feet out in front, then raked back behind. Its first and last row. */
  const scratches = (rows: Row[]) => {
    const out: { from: number; to: number }[] = [];
    let from = -1;
    rows.forEach((r, i) => {
      if (r.kick < 0 && from < 0) from = i - 1;
      if (from >= 0 && r.kick === 0) {
        if (rows.slice(from, i).some((q) => q.kick > 0.5)) out.push({ from, to: i });
        from = -1;
      }
    });
    return out;
  };

  for (const seed of SEEDS) {
    for (const species of [TOWHEE, FOX])
      it(`${species} forage, seed ${seed}: a small hop forward, then a kick back with both feet, a few times in one place, leaves flying out behind; then it picks up what it uncovered`, () => {
        const { rows, takes, pecks, size } = traceBehavior(species, 'yard', 'forage', seed);
        const all = scratches(rows);
        expect(all.length, 'scratches').toBeGreaterThanOrEqual(2);
        for (const { from, to } of all) {
          const during = rows.slice(from, to + 1);
          expect(Math.abs(rows[to].x - rows[from].x) / size, 'ends where it began').toBeLessThan(0.02);
          const ahead = Math.max(...during.map((r) => (r.x - rows[from].x) * r.facing)) / size;
          expect(ahead, 'a hop forward').toBeGreaterThan(0.05);
          expect(ahead, 'a small one').toBeLessThan(0.2);
          expect(rows[to].t - rows[from].t, 'at once').toBeLessThan(0.45);
          expect(Math.min(...during.map((r) => r.head)), 'bill down at the spot').toBeLessThan(-0.8);
          // Behind its feet a moment later, and none out in front.
          const after = rows[Math.min(rows.length - 1, to + 5)];
          const thrown = after.leaves.map((x) => (rows[to].x - x) * rows[to].facing);
          expect(thrown.length, 'leaves in the air').toBeGreaterThan(0);
          expect(thrown.filter((d) => d > 0.1 * size).length, 'behind it').toBeGreaterThan(thrown.length / 2);
        }
        const bouts = all.filter((s, i) => i === all.length - 1 || rows[all[i + 1].from].t - rows[s.to].t > 0.3);
        for (const b of bouts) {
          expect(rows.slice(b.to, b.to + 6).every((r) => r.head < -0.5 && r.kick === 0), 'looks at the bared spot').toBe(true);
          expect(pecks.find((p) => p.t > rows[b.to].t)!.t - rows[b.to].t, 'for a moment').toBeGreaterThan(0.2);
          const found = takes.find((q) => q.t > rows[b.to].t);
          expect(found && found.t - rows[b.to].t, 'seconds until it picks something up').toBeLessThan(1.2);
        }
        // Under the brush or in the leaf litter, not out on the open lawn.
        const { brush, litter } = HABITATS.yard;
        for (const q of takes) expect([brush!.x, litter!].some(([lo, hi]) => q.x > lo - 3 && q.x < hi + 3), `at ${q.x}`).toBe(true);
      });

    it(`${TOWHEE}, seed ${seed}: the tail is held up at an angle on the ground, and spread in flight`, () => {
      const { rows } = traceBehavior(TOWHEE, 'yard', 'forage', seed);
      const ground = rows.filter((r) => r.state === 'ground');
      expect(ground.filter((r) => r.tailAngle > 0.35).length / ground.length).toBeGreaterThan(0.95);
      expect(Math.max(...rows.filter((r) => r.state === 'air').map((r) => r.tailFan))).toBeGreaterThan(0.5);
    });

    for (const scene of ['yard', 'beach'] as const) {
      it(`${JUNCO} forage (${scene}), seed ${seed}: hops quickly, turning this way and that, stopping to pick up food over a wide area`, () => {
        const { rows, takes, size } = traceBehavior(JUNCO, scene, 'forage', seed);
        const fed = rows.filter((r) => r.t >= takes[0].t && r.state !== 'air');
        expect(takes.length, 'finds').toBeGreaterThanOrEqual(4);
        // Round the other way, or toward the viewer after away.
        const legs = fed.filter((r, i) => i && Math.abs(r.depth - fed[i - 1].depth) > 0.02).map((r) => r.depth);
        const zags = legs.filter((d, i) => i > 1 && Math.sign(d - legs[i - 1]) * Math.sign(legs[i - 1] - legs[i - 2]) < 0).length;
        expect(fed.filter((r, i) => i && r.facing !== fed[i - 1].facing).length + zags, 'turns').toBeGreaterThanOrEqual(1);
        expect(span(fed.map((r) => r.x)) / size, 'body lengths covered').toBeGreaterThan(1);
        expect(fed.some((r) => r.alt > 0.1 * size), 'hops').toBe(true);
      });

      it(`${JUNCO} tailFlash (${scene}), seed ${seed}: opens and shuts its tail a little now and then, and spreads it wide as it flies up to cover`, () => {
        const { rows } = traceBehavior(JUNCO, scene, 'tailFlash', seed);
        const down = rows.filter((r) => r.state === 'ground');
        const flicks = down.filter((r, i) => i && r.tailFan > 0.2 && down[i - 1].tailFan <= 0.2);
        expect(flicks.length, 'flicks').toBe(2);
        expect(Math.max(...down.map((r) => r.tailFan)), 'a little').toBeLessThan(0.5);
        expect(down.filter((r) => r.tailFan > 0.02).length / down.length, 'for an instant').toBeLessThan(0.3);
        const up = rows.slice(rows.indexOf(down.at(-1)!) + 1).filter((r) => r.state === 'air');
        expect(Math.min(...up.slice(5, -5).map((r) => r.tailFan)), 'wide all the way up').toBeGreaterThan(0.8);
        expect(rows.at(-1)!.state).toBe('perch');
      });

      it(`${JUNCO} feedTogether (${scene}), seed ${seed}: the flock spreads out over the seed, and every bird finds some`, () => {
        const { birds, size } = traceBehavior(JUNCO, scene, 'feedTogether', seed);
        expect(birds.length).toBe(15);
        expect(birds.every((b) => b.takes.length > 0), 'a bite each').toBe(true);
        const T = Math.min(...birds.map((b) => b.pecks.at(-1)!.t));
        const now = birds.map((b) => b.rows.find((r) => r.t >= T)!);
        expect(span(now.map((r) => r.x)) / size, 'body lengths across').toBeGreaterThan(3);
        let [near, seen] = [0, 0];
        for (let i = Math.round(T * 15); i < T * 30; i += 5)
          for (const b of birds) {
            seen++;
            if (birds.some((o) => o !== b && Math.hypot(o.rows[i].x - b.rows[i].x, o.rows[i].y - b.rows[i].y, o.rows[i].depth - b.rows[i].depth) < MIN_GAP * size)) near++;
          }
        expect(near / seen, 'share of the time within MIN_GAP of another').toBeLessThan(0.15);
      });
    }

    for (const [name, scene] of [[WHITE, 'yard'], [WHITE, 'beach'], [GOLD, 'yard']] as const)
      it(`${name} feedTogether (${scene}), seed ${seed}: spread out over the seed; at an alarm all dash into cover, sit still, then hop up to look, and come out again`, () => {
        const { birds, size } = traceBehavior(name, scene, 'feedTogether', seed);
        expect(birds.every((b) => b.takes.length > 0), 'a bite each').toBe(true);
        const n = Math.min(...birds.map((b) => b.rows.length));
        const now = (i: number) => birds.map((b) => b.rows[i]);
        const T = Math.max(...birds.map((b) => b.pecks.at(-1)!.t));
        const fed = Array.from({ length: n }, (_, i) => i).find((i) => birds[0].rows[i].t >= T)!;
        expect(span(now(fed).map((r) => r.x)) / size, 'body lengths across while it feeds').toBeGreaterThan(2.5);
        // Startled as they feed: nearly all have pecked or hopped on in the last two seconds.
        const alarm = Math.min(...birds.map((b) => b.rows.find((r, i) => i > fed - 30 && r.state === 'air')!.t));
        const late = (t: number) => t > alarm - 2 && t <= alarm;
        expect(birds.filter((b) => b.pecks.some((p) => late(p.t)) || b.rows.some((r) => late(r.t) && r.speed > 1)).length / birds.length, 'feeding up to the alarm').toBeGreaterThan(0.7);
        // In among the leaves, off the ground.
        const sits = (r: Row) => r.state === 'perch' && r.cover >= 0.6;
        const into = birds.map((b) => b.rows.findIndex((r, i) => i > fed - 30 && r.state === 'air'));
        const inside = birds.map((b) => b.rows.findIndex(sits));
        expect(Math.min(...inside), 'every bird goes in').toBeGreaterThan(0);
        expect((Math.max(...into) - Math.min(...into)) / 30, 'seconds between the first off and the last').toBeLessThan(1);
        const lines = birds.map((b, k) => b.rows[into[k]]).map((r, k) => Math.atan2(birds[k].rows[inside[k]].y - r.y, birds[k].rows[inside[k]].x - r.x));
        expect(span(lines), 'each on its own course').toBeGreaterThan(0.3);
        let up = 0;
        birds.forEach((b, k) => {
          const still = b.rows.slice(inside[k], inside[k] + 75);
          expect(still.every((r) => sits(r) && r.speed === 0 && !r.speech), 'still and silent for 2.5 s').toBe(true);
          // On top, in full view, higher than it sat.
          if (b.rows.slice(inside[k] + 75).some((r) => r.state === 'perch' && r.cover === 0 && r.y > b.rows[inside[k]].y + 0.3)) up++;
        });
        expect(up, 'birds that hop up to look').toBeGreaterThanOrEqual(3);
        expect(birds.every((b) => b.rows.at(-1)!.y < 1 && b.rows.at(-1)!.cover === 0), 'and out again').toBe(true);
      });

    for (const scene of ['yard', 'beach'] as const) {
      it(`${SAVANNAH} forage (${scene}), seed ${seed}: walks and runs through the grass, never hops, picking up food`, () => {
        const { rows, takes, size } = traceBehavior(SAVANNAH, scene, 'forage', seed);
        const fed = rows.filter((r) => r.t >= takes[0].t && r.state === 'ground' && r.speed > 0.5 && r.stride);
        expect(takes.length, 'finds').toBeGreaterThanOrEqual(3);
        expect(fed.filter((r) => r.speed < 5).length, 'walking, frames').toBeGreaterThan(20);
        expect(fed.filter((r) => r.speed > 10).length, 'running, frames').toBeGreaterThan(8);
        expect(Math.max(...rows.filter((r) => r.state === 'ground').map((r) => r.alt)) / size, 'hops').toBeLessThan(0.05);
      });

      it(`${SAVANNAH} flush (${scene}), seed ${seed}: up out of the grass in a jerky zigzag, a short way, and suddenly down again`, () => {
        const { rows, size } = traceBehavior(SAVANNAH, scene, 'flush', seed);
        const down = rows.at(-1)!;
        expect(down.state).toBe('ground');
        const states = rows.map((r) => r.state);
        const land = states.lastIndexOf('air') + 1;
        const from = states.lastIndexOf('ground', land - 1);
        const air = rows.slice(from + 1, land);
        expect(reversals(air.map((r) => r.y)), 'up, down, up, down').toBeGreaterThanOrEqual(3);
        const way = Math.abs(rows[land].x - rows[from].x) / size;
        expect(way, 'body lengths on').toBeGreaterThan(1.5);
        expect(way, 'a short way').toBeLessThan(5);
        // From 0.6 of a body length or more up to the ground, steeply.
        const top = air.filter((r) => r.alt > 0.6 * size).at(-1)!;
        expect(Math.abs(rows[land].x - top.x) / top.alt, 'units on to one down').toBeLessThan(1.5);
      });
    }

    it(`${SAVANNAH} feedTogether, seed ${seed}: well apart, farther than the other flocks here`, () => {
      const apart = (name: string) => {
        const { birds, size } = traceBehavior(name, 'yard', 'feedTogether', seed);
        const T = Math.min(...birds.map((b) => b.pecks.at(-1)!.t));
        const now = birds.map((b) => b.rows.find((r) => r.t >= T)!);
        const gaps = now.map((r) => Math.min(...now.filter((o) => o !== r).map((o) => Math.hypot(o.x - r.x, o.depth - r.depth))) / size);
        return gaps.reduce((a, b) => a + b, 0) / gaps.length;
      };
      const own = apart(SAVANNAH);
      expect(own, 'body lengths to the nearest').toBeGreaterThan(0.75);
      for (const name of [WHITE, GOLD, JUNCO]) expect(own / apart(name), name).toBeGreaterThan(1.3);
    });

    it(`${CHIPPING} forage, seed ${seed}: hops busily over open ground, picking from the surface and soon moving on`, () => {
      const { rows, takes, pecks, size } = traceBehavior(CHIPPING, 'yard', 'forage', seed);
      expect(takes.length, 'finds').toBeGreaterThanOrEqual(4);
      expect(pecks.length, 'stops').toBeGreaterThanOrEqual(6);
      const at = pecks.map((p) => rows.find((r) => r.t >= p.t)!);
      expect(span(at.map((r) => r.x)) / size, 'body lengths covered').toBeGreaterThan(0.7);
      expect(pecks.slice(1).every((p, i) => p.t - pecks[i].t < 5), 'soon on to the next').toBe(true);
      expect(rows.some((r) => r.state !== 'air' && r.t > takes[0].t && r.alt > 0.08 * size), 'hops').toBe(true);
      expect(rows.every((r) => !r.kick), 'no scratching').toBe(true);
    });

    it(`${CHIPPING} topTrill, seed ${seed}: one long, unbroken trill from a perch`, () => {
      const { rows } = traceBehavior(CHIPPING, 'yard', 'topTrill', seed);
      const open = rows.filter((r) => r.beakOpen > 0.5);
      expect(open.every((r) => r.state === 'perch')).toBe(true);
      expect(open.at(-1)!.t - open[0].t, 'seconds').toBeGreaterThan(2);
      expect(open.length / 30, 'without a break').toBeGreaterThan(open.at(-1)!.t - open[0].t - 0.1);
    });

    it(`${THROATED} whistle, seed ${seed}: in a tree, against its leaves, two long notes, then three quick triplets`, () => {
      const { rows } = traceBehavior(THROATED, 'yard', 'whistle', seed);
      const notes: number[] = [];
      rows.forEach((r, i) => {
        if (r.beakOpen <= 0.4) return;
        if (i && rows[i - 1].beakOpen > 0.4) notes[notes.length - 1]++;
        else notes.push(1);
        expect([r.state, HABITATS.yard.foliage.some((c) => c.y - c.r > 9 && Math.hypot(r.x - c.x, r.y - c.y) < c.r)], 'in the leaves of a tree').toEqual(['perch', true]);
      });
      expect(notes.length, 'notes').toBe(11);
      expect(Math.min(...notes.slice(0, 2)), 'two long').toBeGreaterThan(3 * Math.max(...notes.slice(2)));
    });

    it(`${SONG} pumpFlight, seed ${seed}: a short, low flight, the tail pumping up and down`, () => {
      const { rows } = traceBehavior(SONG, 'yard', 'pumpFlight', seed);
      const air = rows.filter((r) => r.state === 'air');
      const ends = Math.max(rows[0].alt, rows.at(-1)!.alt);
      expect(Math.max(...air.map((r) => r.alt)) - ends, 'low: hardly above the perches it goes between').toBeLessThan(5);
      const pumps = air.filter((r, i) => i && Math.sign(r.tailAngle) !== Math.sign(air[i - 1].tailAngle)).length / 2;
      expect(pumps / (air.length / 30), 'pumps a second').toBeGreaterThan(2);
      expect(span(air.map((r) => r.tailAngle)), 'up and down').toBeGreaterThan(0.6);
    });
  }

  it('how much each one scratches: a towhee and a Fox Sparrow at nearly every stop, a Song Sparrow sometimes, a junco now and then; never in seaweed', () => {
    const share = (name: string, scene: HabitatId) => {
      let [stops, raked, wrack, times, open] = [0, 0, 0, 0, 0];
      for (let seed = 1; seed <= 40; seed++) {
        const { rows, pecks } = traceBehavior(name, scene, 'forage', seed);
        const all = scratches(rows);
        stops += pecks.length;
        times += all.length;
        // Out on the lawn, 5 units (a body length) from the brush.
        if (scene === 'yard') open += pecks.filter((p) => p.x < HABITATS.yard.brush!.x[0] - 5).length;
        const at = pecks.map((p) => all.some((s) => rows[s.to].t <= p.t && p.t - rows[s.to].t < 0.7));
        raked += at.filter(Boolean).length;
        wrack += pecks.filter((p, i) => at[i] && p.x > 30).length;
      }
      return { share: raked / stops, wrack, times: times / raked, open };
    };
    for (const name of [TOWHEE, FOX]) {
      const s = share(name, 'yard');
      expect(s.share, name).toBeGreaterThan(0.8);
      expect(s.times, `${name}: a few in a row`).toBeGreaterThan(1.6);
      expect(s.open, `${name}: out in the open`).toBe(0);
    }
    const { share: song, open } = share(SONG, 'yard');
    expect(open, `${SONG}: out in the open`).toBe(0);
    expect(song, SONG).toBeGreaterThan(0.18);
    expect(song, SONG).toBeLessThan(0.45);
    const { share: junco, open: lawn } = share(JUNCO, 'yard');
    expect(lawn, `${JUNCO}: out on the open grass too`).toBeGreaterThan(10);
    expect(junco, JUNCO).toBeGreaterThan(0.05);
    expect(junco, JUNCO).toBeLessThan(0.25);
    expect(share(SONG, 'beach').wrack, 'scratches in the wrack').toBe(0);
    // Over 200 seeds: White-throated 59%, White-crowned 15, Golden-crowned 11, Savannah 5.
    const throated = share(THROATED, 'yard');
    expect(throated.share, `${THROATED}: often`).toBeGreaterThan(0.45);
    expect(throated.share, `${THROATED}: less than a towhee`).toBeLessThan(0.75);
    expect(throated.open, `${THROATED}: out in the open`).toBe(0);
    for (const name of [WHITE, GOLD]) {
      const s = share(name, 'yard');
      expect(s.share, `${name}: at times`).toBeGreaterThan(0.03);
      expect(s.share, `${name}: much less than a towhee`).toBeLessThan(0.25);
      expect(s.open, `${name}: out on open ground`).toBeGreaterThan(50);
    }
    expect(share(CHIPPING, 'yard').open, `${CHIPPING}: out on open ground`).toBeGreaterThan(30);
    expect(share(SAVANNAH, 'yard').share, `${SAVANNAH}: hardly`).toBeLessThan(0.12);
    expect(share(CHIPPING, 'yard').times || 0, `${CHIPPING}: never`).toBe(0);
  });

  // The last number is the most of its time on the ground a bird may stand within MIN_GAP of another. Of 12 lots of three seeds, White-crowneds at
  // most 0.9% and Golden-crowneds 0.7; going to a stop without a look for others, at least 1.4 and 0.9; in one line, 12 to 18 and 8.
  for (const [name, scenes, limit] of [[JUNCO, ['yard', 'beach'], 0.1], [WHITE, ['yard', 'beach'], 0.012], [GOLD, ['yard'], 0.009], [SAVANNAH, ['yard', 'beach'], 0.04], [CHIPPING, ['yard'], 0.03]] as [string, HabitatId[], number][]) it(`${name} in a flock: a taken seed stays gone until the bird that took it is done, every run still ends with a bite, and no two stand as one for long`, () => {
    let [near, seen, runs] = [0, 0, 0];
    for (const scene of scenes)
      for (const seed of SEEDS)
        withRandom(seededRandom(seed * 7919), () => {
          const f = new Flock(new (cls(name))(new World(HABITATS[scene])));
          f.grow();
          const units = f.lead.world.food.flatMap((q) => (FOODS[q.kind].item === 'seed' ? q.units : []));
          const was = new Map<Bird, { key: string | null; taken: number }>();
          let gone = new Map<(typeof units)[number], Bird>();
          let back: { by: Bird; key: string | null }[] = [];
          for (let i = 0; i < 30 * 480; i++) {
            f.update(1 / 30);
            // A bird that is done says so in the next frame.
            for (const { by, key } of back) if (by.current === key) expect.fail(`${scene}, seed ${seed}, ${(i / 30).toFixed(1)} s: a seed is back while ${key} goes on`);
            back = [...gone].filter(([u, by]) => by.current && !u.gone).map(([, by]) => ({ by, key: by.current }));
            gone = new Map(units.filter((u) => u.gone).map((u) => [u, u.by!]));
            for (const b of f.birds) {
              const q = was.get(b);
              if (q?.key !== b.current) {
                if (q && (q.key === 'forage' || q.key === 'feedTogether')) {
                  runs++;
                  expect(b.taken, `${scene}, seed ${seed}, ${(i / 30).toFixed(1)} s: ${q.key} ends without a bite`).toBeGreaterThan(q.taken);
                }
                was.set(b, { key: b.current, taken: b.taken });
              }
              if (i % 5 || b.airborne) continue;
              seen++;
              if (f.birds.some((o) => o !== b && !o.airborne && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y, o.depth - b.depth) < MIN_GAP * b.size)) near++;
            }
          }
        });
    expect(runs).toBeGreaterThan(name === CHIPPING ? 50 : 100);
    // Left to itself, feeding or not. A junco: 1% of the time in the yard and 8% on the beach; 28 and 17% on one line.
    expect(near / seen, 'share of its time on the ground within MIN_GAP of another').toBeLessThan(limit);
  });

  it('a bird cut off in the middle of a hop or a scratch comes down before it does the next thing; one up on a perch stays there', () => {
    let cut = 0;
    for (const name of [TOWHEE, SONG, JUNCO, 'Steller’s Jay', 'House Sparrow', 'White-crowned Sparrow'].filter((n) => cls(n)))
      for (let seed = 1; seed <= 10; seed++)
        withRandom(seededRandom(seed), () => {
          const bird = new (cls(name))(new World(HABITATS.yard));
          bird.perform('forage');
          for (let i = 0; i < 60 * 20 && bird.current; i++) {
            bird.world.step(1 / 60);
            bird.update(1 / 60);
            if (i < 60 * seed * 0.3 || bird.airborne || bird.pos.y < 0.2 || bird.pos.y > 1) continue;
            cut++;
            bird.perform('preen');
            expect(bird.pos.y, `${name}, seed ${seed}`).toBe(0);
            break;
          }
          bird.pos = { x: 51, y: 9.2 };
          bird.perform('call');
          expect(bird.pos.y, `${name} on the shrub`).toBe(9.2);
        });
    expect(cut, 'cut off in a hop').toBeGreaterThan(30);
  });

  it('what the feet rake up: leaves where leaves lie, sand on the beach, nothing off the lawn', () => {
    const raked = (scene: HabitatId, x: number, seeds = true) => {
      const world = new World(HABITATS[scene]);
      world.stock(seeds ? ['fallenSeed'] : []);
      world.kickUp(x + 1, x);
      return [...new Set(world.particles.map((q) => q.kind))].join();
    };
    expect(raked('yard', 66), 'the litter').toBe('leaf');
    expect(raked('yard', 45), 'among the fallen seed').toBe('leaf');
    expect(raked('yard', 45, false), 'the same place with no seed or leaves drawn').toBe('');
    expect(raked('yard', 15), 'the lawn').toBe('');
    expect(raked('beach', 15)).toBe('dust');
  });

  it('in a flock, an animal that shows outside its room is let be: the bird feeds on its other food, in the room', () => {
    const f = new Flock(new (cls(JUNCO))(new World(HABITATS.yard)));
    f.grow();
    f.area = { x: [10, 48], y: [0, 20] };
    const b = f.lead;
    b.pos = { x: 40, y: 0 };
    b.airborne = false;
    b.world.peek = { kind: 'litterBugs', x: 66, y: 0, t: 0.5, seconds: 2 };
    b.perform('forage');
    expect((b as unknown as { meal: { kind: string } }).meal.kind).toBe('fallenSeed');
  });

  it(`${GOLD}: nips green shoots as well as picking up seed, and doesn’t scratch there; ${THROATED}: flips leaves aside with the bill, too`, () => {
    let [shoots, seeds, raked, flips] = [0, 0, 0, 0];
    for (let seed = 1; seed <= 20; seed++) {
      const { rows } = traceBehavior(GOLD, 'yard', 'forage', seed);
      rows.forEach((r, i) => {
        if (i && r.carry !== rows[i - 1].carry) (shoots += +(r.carry === 'grass')), (seeds += +(r.carry === 'seed'));
      });
      // What it picks up next after a scratch.
      raked += scratches(rows).filter((s) => rows.slice(s.to).find((r, i, a) => r.carry && r.carry !== a[i - 1]?.carry)?.carry === 'grass').length;
      const { rows: leafy } = traceBehavior(THROATED, 'yard', 'forage', seed);
      // Leaves off the bill, not the feet: it hasn't kicked for a second.
      leafy.forEach((r, i) => {
        if (i && r.leaves.length > leafy[i - 1].leaves.length && !leafy.slice(Math.max(0, i - 30), i + 1).some((q) => q.kick)) {
          flips++;
          expect(Math.min(...r.leaves.map((x) => Math.abs(x - r.bill[0]))), `seed ${seed}, ${r.t} s: from the bill`).toBeLessThan(1.5);
        }
      });
    }
    expect(shoots, 'shoots').toBeGreaterThan(8);
    expect(seeds, 'seeds').toBeGreaterThan(20);
    expect(raked, 'scratches at the grass').toBe(0);
    expect(flips, 'leaves flipped').toBeGreaterThan(8);
  });

  for (const [name, scene, key] of [[WHITE, 'yard', 'feedTogether'], [WHITE, 'beach', 'feedTogether'], [GOLD, 'yard', 'feedTogether'], ['House Sparrow', 'yard', 'feedTogether'], ['House Sparrow', 'yard', 'chorus']] as const)
    it(`${name} ${key} (${scene}): of a bird in the bush nothing shows past the edge of the leaves, or in front of a trunk`, () => {
      const { foliage, trunks } = HABITATS[scene];
      const leafy = (x: number, y: number) => x > -0.1 && foliage.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + 0.1) && !trunks.some((t) => Math.abs(x - t.x) < t.width / 2 - 0.1 && y < t.top);
      for (const seed of SEEDS)
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (cls(name))(new World(HABITATS[scene])));
          f.grow();
          f.update(1 / 60);
          f.perform(key);
          const [hidden, out, before, at] = [new Set<Bird>(), new Set<Bird>(), new Map<Bird, number>(), new Map<Bird, number>()];
          for (let i = 0; i < 30 * 60 && f.current === key; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              const { cover, facing } = b.pose;
              // Settled, not still going in.
              const was = before.get(b);
              before.set(b, cover);
              // Up on top to look: on the leaves, not against a trunk.
              const stays = at.get(b) === b.pos.x;
              at.set(b, b.pos.x);
              if (stays && !b.airborne && cover === 0 && b.pos.y > 2 && trunks.some((t) => Math.abs(b.pos.x - t.x) < t.width / 2 && b.pos.y < t.top)) expect.fail(`seed ${seed}, ${(i / 30).toFixed(1)} s: stands on a trunk at ${b.pos.x.toFixed(1)}, ${b.pos.y.toFixed(1)}`);
              if (b.airborne || cover < 0.7 || was !== cover) continue;
              const head = b.headPoint();
              if (!leafy(b.pos.x, b.pos.y)) expect.fail(`seed ${seed}, ${(i / 30).toFixed(1)} s: sits outside the leaves at ${b.pos.x.toFixed(1)}, ${b.pos.y.toFixed(1)}`);
              (cover === 1 ? hidden : out).add(b);
              // The gap it shows through (drawBird).
              for (let a = 0; a < 6.28; a += 0.4) {
                const [x, y] = [head.x - facing * b.size * 0.07 + Math.cos(a) * b.size * (1 - cover), head.y - b.size * 0.06 - b.depth + Math.sin(a) * b.size * (1 - cover)];
                if (cover < 1 && !leafy(x, y)) expect.fail(`seed ${seed}, ${(i / 30).toFixed(1)} s: shows outside the leaves at ${x.toFixed(1)}, ${y.toFixed(1)}`);
              }
            }
          }
          expect(out.size, 'at least one looks out').toBeGreaterThanOrEqual(1);
          expect(hidden.size, 'most out of sight').toBeGreaterThan(f.birds.length / 2);
        });
    });

  it(`${SAVANNAH} in a flock: every flush starts and ends in the grass`, () => {
    let flushes = 0;
    for (const scene of ['yard', 'beach'] as const)
      for (const seed of SEEDS)
        withRandom(seededRandom(seed * 7919), () => {
          const f = new Flock(new (cls(SAVANNAH))(new World(HABITATS[scene])));
          f.grow();
          const [lo, hi] = scene === 'yard' ? [5, 43] : [4, 34];
          const was = new Map<Bird, { flush: boolean; up: boolean }>();
          for (let i = 0; i < 30 * 480; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              const q = was.get(b);
              const now = { flush: b.current === 'flush', up: b.airborne };
              was.set(b, now);
              // Off the ground, once it has called, and down again.
              if (!now.flush || !q?.flush || q.up === now.up || !b.pose.speech) continue;
              if (now.up) flushes++;
              if (b.pos.x < lo || b.pos.x > hi) expect.fail(`${scene}, seed ${seed}, ${(i / 30).toFixed(1)} s: ${now.up ? 'up' : 'down'} at ${b.pos.x.toFixed(1)}`);
            }
          }
        });
    expect(flushes).toBeGreaterThan(20);
  });

  it('both feet together', () =>
    withRandom(seededRandom(1), () => {
      const bird = new (cls(TOWHEE))(new World(HABITATS.yard));
      bird.perform('forage');
      let raked = 0;
      for (let i = 0; i < 60 * 20 && bird.current; i++) {
        bird.world.step(1 / 60);
        bird.update(1 / 60);
        if (bird.pose.kickNear || bird.pose.kickFar) raked++;
        expect(bird.pose.kickNear).toBe(bird.pose.kickFar);
      }
      expect(raked).toBeGreaterThan(30);
    }));

  it('marks: a towhee’s white tail corners and white belly between rusty sides, on both sexes; a junco’s white tail edges, hidden when shut; a Song Sparrow’s cocked tail and no white in it', () => {
    for (const v of ['adult', 'female'] as const) {
      const { look } = new (cls(TOWHEE))(new World(HABITATS.yard), true, v);
      expect([look.tailCorners, look.belly, look.sides], v).toEqual(['#f4f1ea', '#f2efe8', '#b5531f']);
    }
    const junco = new (cls(JUNCO))(new World(HABITATS.yard)).look;
    expect([junco.tailEdge, junco.tailEdgeHides]).toEqual(['#f4f1ea', true]);
    // As drawn: how much of this color, by the area of the shapes filled with it.
    const inked = (bird: Bird, color: string) => {
      let [area, path] = [0, [] as [number, number][]];
      const add = (x: number, y: number) => void path.push([x, y]);
      const ctx: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
        get: (o, k) => {
          if (k === 'beginPath') return () => (path = []);
          if (k === 'moveTo' || k === 'lineTo') return add;
          if (k === 'ellipse') return (x: number, y: number, a: number, b: number) => [[-a, -b], [a, -b], [a, b], [-a, b]].forEach(([dx, dy]) => add(x + dx, y + dy));
          if (k === 'fill') return () => void (o.fillStyle === color && (area += Math.abs(path.reduce((s, [x, y], i) => s + x * path[(i + 1) % path.length][1] - path[(i + 1) % path.length][0] * y, 0)) / 2));
          return k in o ? o[k as string] : () => undefined;
        },
      });
      bird.pos = { x: 40, y: 0 };
      bird.airborne = false;
      drawBird(ctx as unknown as CanvasRenderingContext2D, bird);
      return area / bird.size ** 2;
    };
    for (const v of ['adult', 'female'] as const) expect(inked(new (cls(TOWHEE))(new World(HABITATS.yard), true, v), '#b5531f'), 'rust along the side').toBeGreaterThan(0.02);
    const bird = new (cls(JUNCO))(new World(HABITATS.yard));
    const shut = inked(bird, '#f4f1ea');
    bird.pose.tailFan = 0.35;
    expect(inked(bird, '#f4f1ea') / shut, 'white in a tail opened a little, against a shut one').toBeGreaterThan(5);
    const song = new (cls(SONG))(new World(HABITATS.yard)).look;
    expect(song.tailCock, 'well above the line of its back as it stands').toBeGreaterThan(0.5);
    expect([song.tailEdge, song.tailCorners, song.wingBar]).toEqual([undefined, undefined, undefined]);
  });

  it(`${JUNCO} feedTogether (beach): once down in their rows no two stand as one, at the ends of the seed either`, () => {
    // Over 100 seeds: 45 runs with two as one for over 0.4 s before, 0.2 s at most now.
    for (let seed = 1; seed <= 10; seed++) {
      const { birds, size } = traceBehavior(JUNCO, 'beach', 'feedTogether', seed);
      const T = Math.min(...birds.map((b) => b.pecks.at(-1)!.t));
      const down = birds.map((b) => b.rows.filter((r) => r.t > 2.5 && r.t < T).map((r) => ({ x: r.x, y: r.y - r.depth, down: r.state === 'ground' })));
      expect(mergedFor(down, size), `seconds, seed ${seed}`).toBeLessThan(0.35);
    }
  });

  it('a California Quail that flushes from a front row of the feeding covey sits in among the shrub’s grass, not in front of it', () => {
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++)
      withRandom(seededRandom(seed), () => {
        const lead = new (cls('California Quail'))(new World(HABITATS.yard));
        const flock = new Flock(lead);
        flock.grow();
        runTraced(lead, 'coveyFeed', { flock });
        const [lo, hi] = HABITATS.yard.brush!.x;
        for (const { rows } of runTraced(lead, 'coveyFlush', { flock }).traces)
          for (const r of rows.filter((r) => r.state === 'ground' && r.crouch > 0.65 && r.x > lo && r.x < hi)) {
            seen++;
            if (r.depth > 0.2) expect.fail(`seed ${seed}, ${r.t} s: ${r.depth} in front`);
          }
      });
    expect(seen).toBeGreaterThan(1000);
  });

  it('a bird with its feet in front of the shrub’s grass is drawn over it, one in it under it', () => {
    const order = (birds: Bird[]) => {
      const drawn: string[] = [];
      const ctx = new Proxy({} as Record<string, unknown>, {
        get: (o, k) => (k in o ? o[k as string] : () => undefined),
        set: (o, k, v) => {
          if (k === 'fillStyle' || k === 'strokeStyle') drawn.push(String(v));
          return Reflect.set(o, k, v);
        },
      });
      drawBirds(ctx as unknown as CanvasRenderingContext2D, birds);
      return drawn;
    };
    const STEM = '#5a4a30';
    const world = new World(HABITATS.yard);
    const at = (name: string, depth: number) => Object.assign(new (cls(name))(world), { pos: { x: 50, y: 0 }, airborne: false, depth });
    for (const name of [JUNCO, TOWHEE, FOX, 'California Quail', 'White-crowned Sparrow', 'Chicken'])
      for (const depth of [0, 1.33, 3]) {
        const bird = at(name, depth);
        const drawn = order([bird]);
        expect(drawn.filter((c) => c === STEM).length, 'the grass is drawn once').toBe(1);
        expect(drawn.indexOf(bird.look.legs) > drawn.indexOf(STEM), `${name} at depth ${depth}: over the grass`).toBe(depth > 0);
      }
    const [near, far] = [at(JUNCO, 1.33), at(TOWHEE, 0)];
    const both = order([near, far]);
    expect([far.look.legs, STEM, near.look.legs].map((c) => both.indexOf(c))).toEqual([far.look.legs, STEM, near.look.legs].map((c) => both.indexOf(c)).sort((a, b) => a - b));
  });

  it('seen alone: no flock for the towhee, the Fox Sparrow, the Song Sparrow or, here, the White-throated Sparrow', () => {
    for (const name of [TOWHEE, FOX, SONG, THROATED]) expect(Flock.sizeOf(new (cls(name))(new World(HABITATS.yard))), name).toBe(1);
  });
});

describe('Fruit and seed eaters (research/birds/bombycillidae.md, cardinalidae.md)', () => {
  const [WAXWING, TANAGER, GROSBEAK, BUNTING] = ['Cedar Waxwing', 'Western Tanager', 'Black-headed Grosbeak', 'Lazuli Bunting'];
  const MANY = Array.from({ length: 20 }, (_, i) => i + 1);
  const flight = (name: string) => new (SPECIES.find((s) => s.taxon.common === name)!)(new World(HABITATS.yard)).flight;
  /** Stretches of rows for which `on` holds. */
  const spells = (rows: Trace['rows'], on: (r: Trace['rows'][number]) => boolean) =>
    rows.reduce<Trace['rows'][]>((out, r, i) => {
      if (on(r)) i && on(rows[i - 1]) ? out.at(-1)!.push(r) : out.push([r]);
      return out;
    }, []);
  /** When the berry goes from one of the pair to the other, and who has it then (his: the bird the trace follows). */
  const passes = ({ rows }: Trace) => {
    const out: { at: number; his: boolean }[] = [];
    let his: boolean | null = null;
    rows.forEach((r, at) => {
      const now = r.carry === 'berry' ? true : r.others[0]?.[8] === 'berry' ? false : null;
      if (now !== null && his !== null && now !== his) out.push({ at, his: now });
      his = now ?? his;
    });
    return out;
  };

  for (const seed of SEEDS) {
    it(`${WAXWING} forage, seed ${seed}: two pass a berry back and forth several times; each takes it, hops one small step aside, stands erect about a second, hops back and offers it`, () => {
      const trace = traceBehavior(WAXWING, 'yard', 'forage', seed);
      const { rows, size, takes } = trace;
      expect(takes.length, 'berries picked for it').toBe(1);
      const got = passes(trace);
      expect(got.length, 'passes').toBeGreaterThanOrEqual(4);
      got.forEach(({ at, his }, k) => {
        expect(his, 'back and forth').toBe(k % 2 === 1);
        const r = rows[at], o = r.others[0];
        expect(Math.min(r.neck, o[3]), 'both lean in').toBeGreaterThan(1.3);
        expect(r.facing, 'facing each other').toBe(-o[7]);
        // Until it gives it back, or eats it.
        const end = got[k + 1]?.at ?? rows.length;
        const has = rows.slice(at, end).map((q) => (his ? { x: q.x, facing: q.facing } : { x: q.others[0]?.[0], facing: q.others[0]?.[7] })).filter((q) => q.x !== undefined);
        const home = has[0].x, away = -has[0].facing;
        const aside = has.filter((q) => Math.abs(Math.abs(q.x - home) - 0.17 * size) < 0.03 * size && q.facing === away);
        expect(aside.length / 30, 'seconds it stands a small hop aside, turned away').toBeGreaterThan(0.8);
        if (got[k + 1]) expect(aside.length / 30, 'and no more').toBeLessThan(1.6);
      });
      // She comes from outside the scene and goes there again.
      const her = rows.filter((r) => r.others.length).map((r) => r.others[0][0]);
      expect([her[0], her.at(-1)!].every((x) => x < 0 || x > STAGE.width)).toBe(true);
    });

    it(`${WAXWING} feedTogether, seed ${seed}: every bird eats, among the leaves of the shrub, one berry at a time; those that wait sit in rows; they go up into the tree together`, () => {
      const { birds, size } = traceBehavior(WAXWING, 'yard', 'feedTogether', seed);
      const last = Math.max(...birds.flatMap((b) => b.takes.map((k) => k.t)));
      for (const b of birds) {
        expect(b.takes.length, 'berries').toBeGreaterThanOrEqual(2);
        b.takes.slice(1).forEach((k, i) => expect(k.t - b.takes[i].t, 'seconds between two').toBeGreaterThan(0.7));
        for (const k of b.takes) {
          const r = b.rows.find((q) => q.t >= k.t)!;
          expect(r.state, 'feet not on the ground').not.toBe('ground');
          expect(r.y, 'up in the shrub').toBeGreaterThan(0.2 * size);
        }
        expect(b.rows.at(-1)!.y, 'up in the tree at the end').toBeGreaterThan(12);
      }
      const off = birds.map((b) => b.rows.find((r) => r.t > last && r.state === 'air' && r.t > b.rows.at(-1)!.t - 9)?.t).filter((t) => t !== undefined);
      expect(off.length, 'on the wing after the last berry').toBeGreaterThan(birds.length * 0.6);
      // At the shrub, on a twig or in a hover: at least a third of the flock.
      const [x0, x1] = HABITATS.yard.brush!.x;
      const busy = birds[0].rows.filter((r) => r.t > 3 && r.t < last).map((_, i) => birds.filter((b) => { const r = b.rows[i + 90]; return r && r.x > x0 - 1 && r.x < x1 + 1 && r.y < 9; }).length);
      expect(busy.filter((n) => n >= birds.length / 3).length / busy.length, 'share of the time a third of them are at the berries').toBeGreaterThan(0.5);
      const down = birds.map((b) => b.rows.filter((r) => r.t > 8 && r.t < last).map((r) => ({ x: r.x, y: r.y - r.depth, down: r.state !== 'air' })));
      // 0.37 s at most over 100 seeds.
      expect(mergedFor(down, size), 'seconds two are drawn as one').toBeLessThan(0.5);
    });

    it(`${GROSBEAK} crackSeed, seed ${seed}: takes the seed from a head beside the one it stands on, not from between its toes`, () => {
      const { rows, takes, size } = traceBehavior(GROSBEAK, 'yard', 'crackSeed', seed);
      expect(takes.length, 'seeds').toBeGreaterThan(0);
      for (const k of takes) {
        const from = rows.find((r) => r.t >= k.t)!;
        const head = FOOD_SITES.yard.seedHeads!.units!.filter((u) => Math.hypot(u.x - from.x, u.y - from.y) > 0.3 * size);
        expect(Math.min(...head.map((u) => Math.hypot(u.x - k.x, u.y - k.y))), 'the bill on another head').toBeLessThan(0.5);
      }
    });

    for (const species of [WAXWING, 'House Finch'])
      it(`${species} flock left to itself, seed ${seed}: up on a twig, however low, or on the fence rail, each is drawn with its feet on it, not down in its row of the ground`, () =>
        withRandom(seededRandom(seed), () => {
          const f = new Flock(new (SPECIES.find((s) => s.taxon.common === species)!)(new World(HABITATS.yard)));
          f.grow();
          const sat = new Map<Bird, number>();
          let [up, off] = [0, 0];
          for (let i = 0; i < 7200; i++) {
            f.update(1 / 30);
            for (const b of f.birds) {
              const perched = !b.airborne && b.pos.y > 0.3;
              sat.set(b, perched ? (sat.get(b) ?? 0) + 1 : 0);
              // From half a second after it lands.
              if (sat.get(b)! < 15) continue;
              up++;
              if (b.depth > 0.1) off++;
            }
          }
          expect(up / 30, 'seconds up on something').toBeGreaterThan(60);
          expect(off / up, 'share of it drawn below the perch').toBeLessThan(0.002);
        }));

    it(`${WAXWING} flycatch, seed ${seed}: from the bare treetop, out after an insect and back to it each time`, () => {
      const { rows, takes, size } = traceBehavior(WAXWING, 'yard', 'flycatch', seed);
      expect(takes.length).toBe(3);
      const from = rows.filter((r) => r.t < takes[0].t && r.state === 'perch').at(-1)!;
      const top = HABITATS.yard.perches.find((q) => q.kind === 'treetop' && Math.hypot(q.x - from.x, q.y - from.y) < 0.5)!;
      expect(top, 'a treetop to start from').toBeDefined();
      takes.forEach((k, i) => {
        const back = rows.filter((r) => r.t > k.t && r.t < (takes[i + 1]?.t ?? Infinity) && r.state === 'perch');
        expect(back.length, 'perched after it').toBeGreaterThan(0);
        expect(Math.hypot(back[0].x - top.x, back[0].y - top.y), 'on the treetop').toBeLessThan(0.5);
        expect(Math.hypot(k.x - top.x, k.y - top.y) / size, 'out from it, body lengths').toBeGreaterThan(1.5);
      });
    });

    it(`${WAXWING} lineUp, seed ${seed}: close together in rows on bare limbs, upright`, () => {
      const { birds, size } = traceBehavior(WAXWING, 'yard', 'lineUp', seed);
      const at = birds.map((b) => b.rows.at(-30)!).filter((r) => r.state === 'perch');
      expect(at.length, 'perched').toBeGreaterThan(birds.length * 0.7);
      const near = at.map((r) => Math.min(...at.filter((o) => o !== r).map((o) => Math.hypot(o.x - r.x, o.y - r.y))) / size);
      expect(near.filter((d) => d < 0.6).length / at.length, 'beside another').toBeGreaterThan(0.8);
      expect(Math.min(...near)).toBeGreaterThan(MIN_GAP - 0.01);
    });

    it(`${TANAGER} forage, seed ${seed}: sits quite still in the leaves turning only its head from side to side, picks an insect, and goes on along the canopy`, () => {
      const { rows, takes } = traceBehavior(TANAGER, 'yard', 'forage', seed);
      // Not the one it may fly out after.
      const picked = takes.filter((k) => rows.find((r) => r.t >= k.t)!.state === 'perch');
      expect(picked.length).toBeGreaterThanOrEqual(3);
      const places = new Set<string>();
      for (const k of picked) {
        const i = rows.findIndex((r) => r.t >= k.t);
        // Where it stood before it leaned out.
        const before = rows.slice(Math.max(0, i - 75), i - 15);
        places.add(before[0].x.toFixed(1));
        expect(new Set(before.map((r) => `${r.x} ${r.y} ${r.wings}`)).size, 'keeps its place').toBe(1);
        const pitch = before.map((r) => r.pitch), turn = before.map((r) => r.headTurn);
        expect(Math.max(...pitch) - Math.min(...pitch), 'body').toBeLessThan(0.05);
        expect(Math.max(...turn) - Math.min(...turn), 'head').toBeGreaterThan(1);
      }
      expect(places.size, 'places').toBeGreaterThanOrEqual(3);
    });

    it(`${GROSBEAK} forage, seed ${seed}: along the branches of the tree and through the shrub, never on the ground`, () => {
      const { rows, takes } = traceBehavior(GROSBEAK, 'yard', 'forage', seed);
      expect(takes.filter((k) => k.y > 15).length, 'in the tree').toBeGreaterThanOrEqual(2);
      expect(takes.filter((k) => k.y < 10 && k.x < 60).length, 'in the shrub').toBeGreaterThanOrEqual(1);
      expect(rows.some((r) => r.state === 'ground' && r.y < 0.05)).toBe(false);
    });

    for (const species of [GROSBEAK, BUNTING])
      it(`${species} crackSeed, seed ${seed}: turns each seed in its bill, cracks it where it stands, and the husk falls`, () => {
        const { rows, takes } = traceBehavior(species, 'yard', 'crackSeed', seed);
        expect(takes.length).toBeGreaterThanOrEqual(3);
        for (const held of spells(rows, (r) => r.carry === 'seed')) {
          expect(held.length / 30, 'seconds in the bill').toBeGreaterThan(1.2);
          expect(Math.max(...held.map((r) => r.carryTurn)), 'turned over').toBeGreaterThan(3);
          expect(new Set(held.map((r) => r.x)).size, 'stays there').toBe(1);
          expect(rows.filter((r) => r.t > held.at(-1)!.t - 0.3 && r.t < held.at(-1)!.t + 0.3).some((r) => r.chipsFalling > 0), 'husk').toBe(true);
        }
      });

    it(`${GROSBEAK} songFlight, seed ${seed}: up off a perch, wings and tail spread, singing nearly all the way for 8 to 10 seconds, and back on the same perch`, () => {
      const { rows, size } = traceBehavior(GROSBEAK, 'yard', 'songFlight', seed);
      const up = spells(rows, (r) => r.state === 'air').at(-1)!;
      const [from, to] = [rows[rows.indexOf(up[0]) - 1], rows.at(-1)!];
      expect(up.length / 30, 'seconds aloft').toBeGreaterThan(8);
      expect(up.length / 30).toBeLessThan(10);
      expect((Math.max(...up.map((r) => r.y)) - from.y) / size, 'body lengths up').toBeGreaterThan(1.5);
      expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeLessThan(0.1);
      expect(up.filter((r) => r.wings === 'open' && r.tailFan > 0.9).length / up.length, 'spread').toBeGreaterThan(0.75);
      const quiet = spells(up, (r) => !r.speech).map((s) => s.length / 30);
      expect(Math.max(0, ...quiet), 'longest silence, seconds').toBeLessThan(1);
    });

    it(`${BUNTING} pairedSong, seed ${seed}: from the top of a bush, notes in quick pairs or threes with no longer gap between different ones`, () => {
      const { rows } = traceBehavior(BUNTING, 'yard', 'pairedSong', seed);
      const top = HABITATS.yard.perches.find((q) => q.kind === 'shrub')!;
      const peaks = rows.filter((r, i) => i && r.beakOpen > 0.4 && r.beakOpen >= rows[i - 1].beakOpen && r.beakOpen > (rows[i + 1]?.beakOpen ?? 0));
      expect(peaks.length, 'notes').toBeGreaterThanOrEqual(16);
      expect(peaks.every((r) => Math.hypot(r.x - top.x, r.y - top.y) < 0.5)).toBe(true);
      const songs = peaks.reduce<Trace['rows'][]>((out, r, i) => (i && r.t - peaks[i - 1].t < 1 ? out.at(-1)!.push(r) : out.push([r]), out), []);
      expect(songs.length).toBe(2);
      for (const notes of songs) {
        const gaps = notes.slice(1).map((r, i) => r.t - notes[i].t);
        expect(Math.max(...gaps), 'seconds between notes').toBeLessThan(0.25);
        const groups = notes.reduce<number[]>((g, r, i) => (i && r.beakOpen > 0.75 === notes[i - 1].beakOpen > 0.75 ? g[g.length - 1]++ : g.push(1), g), []);
        expect(groups.every((n) => n === 2 || n === 3), `groups ${groups}`).toBe(true);
      }
    });
  }

  it(`${WAXWING} forage: the one it was brought to usually eats the berry`, () => {
    const hers = MANY.filter((seed) => !passes(traceBehavior(WAXWING, 'yard', 'forage', seed)).at(-1)!.his).length;
    expect(hers).toBeGreaterThan(MANY.length * 0.6);
    expect(hers).toBeLessThan(MANY.length);
  });

  // The share of berries picked in the air; those from just under them, the body more upright than in flight.
  const hovered = (traces: Trace[]) => {
    const all = traces.flatMap((t) => t.birds.flatMap((b) => b.takes.map((k) => ({ k, size: t.size, r: b.rows.find((q) => q.t >= k.t)! }))));
    const air = all.filter(({ r }) => r.state === 'air');
    for (const { k, r } of air) {
      expect(r.y, 'below the berry').toBeLessThan(k.y);
      expect(r.pitch, 'body up').toBeGreaterThan(0.6);
      expect(r.speed, 'hardly moving').toBeLessThan(4);
    }
    return air.length / all.length;
  };
  it(`${WAXWING} feedTogether: usually perched, sometimes in a brief hover just below the berry`, () => {
    const share = hovered(MANY.slice(0, 4).map((seed) => traceBehavior(WAXWING, 'yard', 'feedTogether', seed)));
    expect(share).toBeGreaterThan(0.03);
    expect(share).toBeLessThan(0.4);
  });
  it(`${TANAGER} pluckFruit: from a perch or in a short hover`, () => {
    const share = hovered(MANY.map((seed) => traceBehavior(TANAGER, 'yard', 'pluckFruit', seed)));
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.7);
  });
  it(`${TANAGER} forage: now and then it flies out to catch an insect in the air`, () => {
    const out = MANY.filter((seed) => traceBehavior(TANAGER, 'yard', 'forage', seed).rows.some((r) => r.carry === 'insect' && r.state === 'air')).length;
    expect(out).toBeGreaterThan(2);
    expect(out).toBeLessThan(MANY.length * 0.75);
  });
  it(`${TANAGER} fly: swift, on fast wingbeats that hardly stop`, () => {
    const { rows } = traceBehavior(TANAGER, 'yard', 'fly', 1);
    const air = rows.filter((r) => r.state === 'air');
    expect(air.filter((r) => r.wings === 'open').length / air.length).toBeGreaterThan(0.85);
    expect(flight(TANAGER).cruiseSpeed).toBeGreaterThan(flight(GROSBEAK).cruiseSpeed);
  });
  it('marks: the waxwing’s yellow tail tip and small red dots on the folded wing; the white patch of the male grosbeak’s open wing', () => {
    const waxwing = new (SPECIES.find((s) => s.taxon.common === WAXWING)!)(new World(HABITATS.yard)).look;
    expect(waxwing.tailBand).toBeTruthy();
    expect(waxwing.wingTipSpots).toBeTruthy();
    expect(waxwing.wingBar, 'no red bars across it').toBeUndefined();
    const male = new (SPECIES.find((s) => s.taxon.common === GROSBEAK)!)(new World(HABITATS.yard)).look;
    expect(male.flightFeathers).toBe('#ffffff');
    expect(male.wingTip, 'the rest of the wing dark').toBe(male.wing);
  });
  it('bills: the grosbeak’s is short and thick, not as long as its head; its female has a white line over the eye', () => {
    const { look } = new (SPECIES.find((s) => s.taxon.common === GROSBEAK)!)(new World(HABITATS.yard), true, 'female');
    expect(look.beakShape).toBe('stout');
    expect(look.beakLength).toBeLessThan(0.7);
    expect(look.eyeLine).toBe('#f6f2ea');
  });
});

describe('Owls (research/birds/strigidae.md, tytonidae.md)', () => {
  const look = (name: string, variant: Variant) => new (SPECIES.find((c) => c.taxon.common === name)!)(new World(HABITATS.yard), false, variant).look;

  it('a Barn Owl often hovers before it dives, a Short-eared Owl sometimes', () => {
    const share = (species: string) => {
      const runs = Array.from({ length: 40 }, (_, i) => owlHunt(traceBehavior(species, 'yard', 'forage', i + 1).rows).hover);
      const hung = runs.filter((h) => h.length > 0);
      for (const h of hung) {
        expect(h.length / 30, 'a moment').toBeGreaterThan(1);
        expect(h.length / 30).toBeLessThan(2.5);
        expect(Math.max(...h.map((r) => r.x)) - Math.min(...h.map((r) => r.x)), 'over one spot').toBeLessThan(1.5);
      }
      return hung.length / runs.length;
    };
    const [barn, shortEared] = [share('Barn Owl'), share('Short-eared Owl')];
    expect(barn, 'often').toBeGreaterThan(0.55);
    expect(barn, 'not always').toBeLessThan(0.95);
    expect(shortEared, 'sometimes').toBeGreaterThan(0.25);
    expect(shortEared).toBeLessThan(0.7);
  });

  it('they catch voles all along the grass, and come down on them clear of the shrub', () => {
    const { foliage } = HABITATS.yard, shrub = Math.min(...foliage.filter((o) => o.y < 6).map((o) => o.x - o.r));
    for (const species of ['Barn Owl', 'Short-eared Owl']) {
      const at = Array.from({ length: 40 }, (_, i) => {
        const { rows, takes } = traceBehavior(species, 'yard', 'forage', i + 1), { hover, took } = owlHunt(rows);
        return { x: takes[0].x, over: Math.max(...[...hover, ...rows.slice(took - 25, took)].map((r) => r.x)) > shrub };
      });
      const xs = at.map((o) => o.x).sort((a, b) => a - b), [lo, hi] = FOOD_SITES.yard.voles!.x;
      expect(xs[30] - xs[10], `${species}: the middle half of the catches, units apart`).toBeGreaterThan(4);
      expect(xs.filter((x) => x > hi - 3 || x < lo + 1).length / 40, `${species}: caught at the very end`).toBeLessThan(0.25);
      expect(at.filter((o) => o.over).length / 40, `${species}: over the shrub`).toBeLessThan(0.1);
    }
  });

  it('a Pygmy-Owl’s flight dips like a woodpecker’s: up on beating wings, down with them shut', () => {
    const air = SEEDS.flatMap((seed) => {
      const rows = traceBehavior('Northern Pygmy-Owl', 'yard', 'fly', seed).rows;
      return rows.flatMap((r, i) => (i && r.state === 'air' && rows[i - 1].state === 'air' ? [{ shut: r.wings === 'folded', vy: 30 * (r.y - rows[i - 1].y) }] : []));
    });
    const mean = (v: typeof air) => v.reduce((n, r) => n + r.vy, 0) / v.length;
    const [shut, beating] = [air.filter((r) => r.shut), air.filter((r) => !r.shut)];
    expect(shut.length / air.length, 'share with the wings shut').toBeGreaterThan(0.2);
    expect(mean(beating) - mean(shut), 'units a second between rising and sinking').toBeGreaterThan(3);
  });

  it('neither Barn nor Short-eared Owl hoots from a perch', () => {
    for (const name of ['Barn Owl', 'Short-eared Owl']) expect(behaviorsOf(SPECIES.find((c) => c.taxon.common === name)!).map((b) => b.key)).not.toContain('hoot');
  });

  it('males are paler than females: Barn Owl without spots below, Short-eared Owl whiter', () => {
    const light = (hex: string) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0);
    for (const name of ['Barn Owl', 'Short-eared Owl']) for (const part of ['body', 'belly'] as const)
      expect(light(look(name, 'adult')[part]), `${name} ${part}`).toBeGreaterThan(light(look(name, 'female')[part]) + 20);
    expect(look('Barn Owl', 'adult').spots).toBeUndefined();
    expect(look('Barn Owl', 'female').spots).toBeTruthy();
  });
});

describe('Flycatchers (research/birds/tyrannidae.md)', () => {
  const [OLIVE, PEWEE, WESTERN, KINGBIRD, PHOEBE] = ['Olive-sided Flycatcher', 'Western Wood-Pewee', 'Western Flycatcher', 'Western Kingbird', 'Say’s Phoebe'];
  const RUNS = Array.from({ length: 40 }, (_, i) => i + 1 + 40 * (SEEDS[0] - 1));
  const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];

  /** The flights of a hunt: the perch it left, what it took on the way with the row it took it in, and the rows from its landing until it leaves again. */
  interface Go { from: Row; caught: { x: number; y: number; gap: number; row: Row }[]; after: Row[] }
  const flights = ({ rows, takes }: Trace) => {
    const out: Go[] = [];
    let from: Row | null = null, i = 0;
    while (i < rows.length) {
      if (rows[i].state === 'perch') {
        const start = i;
        while (i < rows.length && rows[i].state === 'perch') i++;
        const last = out.at(-1);
        if (last && !last.after.length) last.after = rows.slice(start, i);
        from = rows[i - 1];
      } else {
        const start = i;
        while (i < rows.length && rows[i].state !== 'perch') i++;
        const [t0, t1] = [rows[start].t, rows[i - 1].t];
        // `gap`: from the bill as it takes it to the insect as it was drawn at any time on the way there.
        const caught = takes.filter((k) => k.t >= t0 - 0.02 && k.t <= t1).map((k, n, all) => {
          const drawn = rows.filter((r) => r.prey !== null && r.t > (n ? all[n - 1].t + 0.05 : t0 - 0.1) && r.t < k.t - 0.001);
          return { x: k.x, y: k.y, gap: Math.max(k.gap, ...drawn.map((r) => Math.hypot(k.x - r.prey![0], k.y - r.prey![1]))), row: rows.find((r) => r.t >= k.t - 0.001)! };
        });
        if (from && caught.length) out.push({ from, caught, after: [] });
      }
    }
    return out.filter((g) => g.after.length);
  };
  const cache = new Map<string, Go[]>();
  const hunts = (species: string) => {
    if (!cache.has(species)) cache.set(species, RUNS.flatMap((seed) => flights(traceBehavior(species, 'yard', 'forage', seed))));
    return cache.get(species)!;
  };
  const out = (g: Go) => Math.hypot(g.caught[0].x - g.from.x, g.caught[0].y - g.from.y);
  const same = (g: Go) => Math.hypot(g.after[0].x - g.from.x, g.after[0].y - g.from.y) < 0.3;
  const share = (gs: Go[], ok: (g: Go) => boolean) => gs.filter(ok).length / gs.length;
  const hovering = (r: Row) => r.state === 'air' && r.speed < 5;

  it('the pewee flies more than twice as far out as the Western Flycatcher (3.75 and 1.68 m, 323 and 113 flights [VER])', () => {
    const [far, near] = [median(hunts(PEWEE).map(out)), median(hunts(WESTERN).map(out))];
    expect(near, 'in units, 4 to a meter').toBeGreaterThan(6);
    expect(near).toBeLessThan(11);
    expect(far / near).toBeGreaterThan(1.8);
  });

  it('the Olive-sided Flycatcher flies a long way out, clearly farther than the pewee', () => {
    expect(median(hunts(OLIVE).map(out)) / median(hunts(PEWEE).map(out))).toBeGreaterThan(1.25);
  });

  it('the Olive-sided Flycatcher sits bolt upright, more so than the others', () => {
    const lean = (n: string) => median(hunts(n).flatMap((g) => g.after.map((r) => r.pitch)));
    expect(lean(OLIVE)).toBeGreaterThan(0.85);
    for (const n of [PEWEE, WESTERN, KINGBIRD, PHOEBE]) expect(lean(n), n).toBeLessThan(0.75);
  });

  it('the pewee and the Olive-sided watch from bare perches, and a new one of the pewee’s is close by', () => {
    const world = new World(HABITATS.yard);
    for (const n of [OLIVE, PEWEE])
      for (const g of hunts(n)) for (const r of [g.from, g.after[0]]) expect(world.habitat.foliage.some((c) => Math.hypot(r.x - c.x, r.y - c.y) < c.r + 1.5), `${n}: at the leaves, ${r.x}, ${r.y}`).toBe(false);
    const moves = hunts(PEWEE).filter((g) => !same(g)).map((g) => Math.hypot(g.after[0].x - g.from.x, g.after[0].y - g.from.y));
    expect(Math.max(...moves)).toBeLessThan(18);
  });

  it('a hunt asked for again in midair goes on: none of the five hangs there on still wings', () => {
    for (const species of [OLIVE, PEWEE, WESTERN, KINGBIRD, PHOEBE]) {
      let cut = 0;
      for (const seed of RUNS)
        withRandom(seededRandom(seed), () => {
          const bird = new (SPECIES.find((c) => c.taxon.common === species)!)(new World(HABITATS.yard), true, 'adult');
          const watch = new MotionWatch(bird);
          const run = (frames: number, until = () => false) => {
            for (let i = 0; i < frames && !until(); i++) {
              bird.world.step(1 / 60);
              bird.update(1 / 60);
              watch.step(1 / 60);
            }
          };
          bird.perform('forage');
          run(60 + Math.random() * 600);
          run(600, () => bird.airborne);
          run(20);
          if (bird.airborne) cut++;
          bird.perform('forage');
          run(300);
          watch.end();
          expect(watch.faults.filter((f) => f.kind === 'stuck'), `${species}, seed ${seed}`).toEqual([]);
        });
      expect(cut, species).toBeGreaterThan(8);
    }
  });

  // 38.1 and 2.7% to the same spot [VER]; "usually" for the others, without a number.
  for (const [species, lo, hi] of [[OLIVE, 0.7, 0.98], [PEWEE, 0.25, 0.52], [WESTERN, 0, 0.12], [KINGBIRD, 0.6, 0.9], [PHOEBE, 0.78, 1]] as const)
    it(`${species} forage: ${Math.round(lo * 100)} to ${Math.round(hi * 100)}% of its flights end on the perch it left`, () => {
      const back = share(hunts(species), same);
      expect(back).toBeGreaterThanOrEqual(lo);
      expect(back).toBeLessThan(hi);
    });

  it('each has its bill at the insect it takes', () => {
    for (const species of [OLIVE, PEWEE, WESTERN, KINGBIRD, PHOEBE]) for (const g of hunts(species)) for (const c of g.caught) expect(c.gap, species).toBeLessThan(0.6);
  });

  it(`${OLIVE} forage: from the top of the tree, always in the air, and a big insect is beaten on the wood`, () => {
    const all = hunts(OLIVE);
    for (const g of all) {
      expect(g.from.y, 'the top').toBeGreaterThan(33);
      for (const c of g.caught) expect(c.row.state).toBe('air');
    }
    const beaten = share(all, (g) => g.after.some((r) => r.carry === 'insect' && r.headTurn > 0.9 && r.bill[1] < r.y + 0.5));
    expect(beaten).toBeGreaterThan(0.2);
    expect(beaten).toBeLessThan(0.65);
  });

  it(`${PEWEE} forage: out into the open air`, () => {
    for (const g of hunts(PEWEE)) {
      for (const c of g.caught) {
        expect(c.row.state).toBe('air');
        expect(new World(HABITATS.yard).leafy(c.x, c.y), 'in the open').toBe(false);
      }
    }
  });

  it(`${WESTERN} forage: from inside the oak, a third to a half of the insects off a leaf in a hover, and on to a different twig`, () => {
    const all = hunts(WESTERN);
    for (const g of all) for (const r of [g.from, g.after[0]]) expect(r.x > 60 && [0, 1, 2, 3, 4, 5, 6, 7].some((up) => new World(HABITATS.yard).leafy(r.x, r.y + up)), `among or right under the leaves at ${r.x}, ${r.y}`).toBe(true);
    const picked = share(all, (g) => hovering(g.caught[0].row));
    const world = new World(HABITATS.yard);
    const onTree = (p: { x: number; y: number }) => world.leafy(p.x, p.y) || world.habitat.limbs.some(([x1, y1, x2, y2]) => {
      const k = Math.min(1, Math.max(0, ((p.x - x1) * (x2 - x1) + (p.y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
      return Math.hypot(p.x - x1 - k * (x2 - x1), p.y - y1 - k * (y2 - y1)) < 1.5;
    });
    for (const { caught: [c] } of all) if (hovering(c.row)) expect(onTree(c), `hovers at a leaf or twig: ${c.x}, ${c.y}`).toBe(true);
    expect(picked).toBeGreaterThan(0.28);
    expect(picked).toBeLessThan(0.65);
  });

  it(`${KINGBIRD} forage: from a low perch, in the air or off the ground, sometimes two in one trip`, () => {
    const all = hunts(KINGBIRD);
    for (const g of all) expect(g.from.y).toBeLessThan(11);
    const ground = share(all, (g) => g.caught[0].row.state === 'ground'), two = share(all, (g) => g.caught.length > 1);
    expect(ground).toBeGreaterThan(0.12);
    expect(ground).toBeLessThan(0.6);
    expect(two).toBeGreaterThan(0.05);
    expect(two).toBeLessThan(0.45);
    expect(share(all, (g) => g.after.some((r) => r.carry && r.headTurn > 0.9)), 'beaten on the wood').toBeGreaterThan(0.25);
  });

  it(`${PHOEBE} forage: from a low perch, in the air or off the ground, and flicks its tail as it lands back`, () => {
    const all = hunts(PHOEBE);
    for (const g of all) {
      expect(g.from.y).toBeLessThan(11);
      expect(Math.min(...g.after.slice(0, 15).map((r) => r.tailAngle)), 'tail down').toBeLessThan(g.after.at(-1)!.tailAngle - 0.3);
    }
    const ground = share(all, (g) => g.caught[0].row.state === 'ground');
    expect(ground).toBeGreaterThan(0.2);
    expect(ground).toBeLessThan(0.75);
  });

  for (const seed of SEEDS) {
    for (const [species, lo, hi, hangs] of [[KINGBIRD, 4.5, 8, 1], [PHOEBE, 3, 6.5, 2]] as const)
      it(`${species} hoverHunt, seed ${seed}: hovers over the grass, drops to the ground on an insect and takes it back to its perch`, () => {
        const { rows, takes } = traceBehavior(species, 'yard', 'hoverHunt', seed);
        const down = rows.findIndex((r) => r.state === 'ground');
        const start = rows.slice(0, down).map((r) => r.state).lastIndexOf('perch');
        const hung = rows.slice(start + 1, down).filter((r) => r.speed < 5 && r.pitch > 0.6 && r.head < -0.5);
        expect(hung.length / 30, 'seconds').toBeGreaterThan(0.8 * hangs);
        for (const r of hung) {
          expect(r.y).toBeGreaterThan(lo);
          expect(r.y).toBeLessThan(hi);
        }
        // The last place it hung at is over where it comes down.
        expect(Math.abs(hung.at(-1)!.x - rows[down].x)).toBeLessThan(2);
        const places = hung.filter((r, i) => !i || Math.abs(r.x - hung[i - 1].x) > 2).length;
        expect(places).toBe(hangs);
        expect(takes).toHaveLength(1);
        expect(takes[0].y).toBeLessThan(0.5);
        const back = rows.slice(down).find((r) => r.state === 'perch')!;
        expect([back.x, back.y, back.carry]).toEqual([rows[start].x, rows[start].y, 'insect']);
      });

    it(`${KINGBIRD} chaseIntruder, seed ${seed}: its tail spread, down onto the crow’s back again and again, riding there and pecking, until the crow has left`, () =>
      withRandom(seededRandom(seed), () => {
        const bird = new (SPECIES.find((c) => c.taxon.common === KINGBIRD)!)(new World(HABITATS.yard), true, 'adult');
        bird.update(1 / 60);
        bird.perform('chaseIntruder');
        let on = 0, onBefore = false, visits = 0, pecks = 0, up = false, last = 50, shut = 0, chased = 0, calls = 0;
        for (let i = 0; i < 60 * 40 && bird.current; i++) {
          bird.world.step(1 / 60);
          bird.update(1 / 60);
          const crow = bird.party[0];
          if (!crow) continue;
          last = crow.pos.x;
          const [dx, dy] = [bird.pos.x - crow.pos.x, bird.pos.y - crow.pos.y];
          if (!bird.airborne || Math.hypot(dx, dy) > 9) continue;
          chased++;
          if (bird.pose.tailFan < 0.9) shut++;
          if (bird.pose.speech) calls++;
          const riding = Math.abs(dx) < 1.5 && dy > 1 && dy < 3.2;
          if (riding) on++;
          if (riding && !onBefore) visits++;
          onBefore = riding;
          const low = riding && bird.pose.head < -0.8;
          if (low && !up) pecks++;
          up = low;
        }
        expect(chased / 60, 'seconds at it').toBeGreaterThan(2.5);
        expect(shut / chased, 'tail shut').toBeLessThan(0.2);
        expect(calls / chased, 'calling').toBeGreaterThan(0.25);
        expect(visits, 'times on its back').toBeGreaterThanOrEqual(2);
        expect(on / 60, 'seconds on its back').toBeGreaterThan(0.8);
        expect(pecks).toBeGreaterThanOrEqual(3);
        expect(last < 0 || last > 100, 'the crow has left').toBe(true);
      }));

    it(`${WESTERN} tailFlick, seed ${seed}: quick flicks of tail and wings together, three as it lands and then one now and then; ${PHOEBE} tailDip: slower dips, the wings shut`, () => {
      const { rows } = traceBehavior(WESTERN, 'yard', 'tailFlick', seed);
      const land = rows.findIndex((r, i) => i > 0 && r.state === 'perch' && rows[i - 1].state === 'air');
      expect(land).toBeGreaterThan(0);
      const sat = rows.slice(land + 4);
      const starts = sat.filter((r, i) => i > 0 && r.wings === 'open' && sat[i - 1].wings === 'folded').map((r) => r.t - rows[land].t);
      expect(starts.filter((t) => t < 0.8).length, 'as it lands').toBeGreaterThanOrEqual(2);
      const later = starts.filter((t) => t > 0.8);
      expect(later).toHaveLength(4);
      later.forEach((t, i) => i && expect(t - later[i - 1]).toBeGreaterThan(0.4));
      const rest = median(sat.map((r) => r.tailAngle));
      for (const r of sat) if (r.wings === 'open') expect(Math.abs(r.flap), 'wings only part way out').toBeLessThan(0.35);
      expect(sat.filter((r) => r.wings === 'open').some((r) => r.tailAngle > rest + 0.15), 'the tail with them').toBe(true);
      const dip = traceBehavior(PHOEBE, 'yard', 'tailDip', seed).rows.filter((r) => r.state === 'perch');
      const low = dip.filter((r, i) => i > 0 && r.tailAngle < -0.3 + median(dip.map((q) => q.tailAngle)) && dip[i - 1].tailAngle >= -0.3 + median(dip.map((q) => q.tailAngle)));
      expect(low.length).toBeGreaterThanOrEqual(4);
      expect(dip.slice(20).every((r) => r.wings === 'folded')).toBe(true);
    });
  }

  it(`${PHOEBE} sing: from an open perch; sometimes it flutters up into the air and comes back`, () => {
    const up = RUNS.filter((seed) => {
      const rows = traceBehavior(PHOEBE, 'yard', 'sing', seed).rows;
      const sang = rows.findIndex((r) => r.beakOpen > 0.5);
      const flew = rows.slice(sang).filter((r) => r.state === 'air');
      if (!flew.length) return false;
      expect(Math.max(...flew.map((r) => r.y)) - rows[sang].y, 'up').toBeGreaterThan(5);
      expect(flew.filter((r) => r.beakOpen > 0.3).length / 30, 'seconds of trill').toBeGreaterThan(0.8);
      expect([rows.at(-1)!.x, rows.at(-1)!.y]).toEqual([rows[sang].x, rows[sang].y]);
      return true;
    }).length;
    expect(up).toBeGreaterThan(5);
    expect(up).toBeLessThan(32);
  });

  it('looks and texts: narrow white edges on the kingbird’s tail; each has its own text for the hunt and the song', () => {
    const cls = (n: string) => SPECIES.find((c) => c.taxon.common === n)!;
    const { look } = new (cls(KINGBIRD))(new World(HABITATS.yard));
    expect(look.tailEdge).toBe('#f6f4ee');
    expect(look.tailEdgeWidth).toBeLessThan(0.3);
    for (const key of ['forage', 'sing']) expect(new Set([OLIVE, PEWEE, WESTERN, KINGBIRD, PHOEBE].map((n) => behaviorsOf(cls(n)).find((b) => b.key === key)!.spec.cue)).size).toBe(5);
  });
});

describe('Swallows (research/birds/hirundinidae.md)', () => {
  const [VIOLET, TREE, BARN] = ['Violet-green Swallow', 'Tree Swallow', 'Barn Swallow'];
  const ALL = [VIOLET, TREE, BARN];
  const MANY = Array.from({ length: 40 }, (_, i) => i + 1 + 40 * (SEEDS[0] - 1));
  const cls = (n: string) => SPECIES.find((c) => c.taxon.common === n)!;
  const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const cache = new Map<string, Trace[]>();
  const runs = (species: string, key: string, scene: HabitatId = 'yard') => {
    const k = `${species} ${key} ${scene}`;
    if (!cache.has(k)) cache.set(k, SEEDS.map((seed) => traceBehavior(species, scene, key, seed)));
    return cache.get(k)!;
  };
  /** A hunt from its first catch to its last. */
  const hunt = ({ rows, takes }: Trace) => rows.filter((r) => r.t >= takes[0].t && r.t <= takes.at(-1)!.t);
  const air = (species: string) => runs(species, 'forage').flatMap(hunt);
  const held = (rows: Row[]) => rows.filter((r, i) => i > 0 && Math.abs(r.flap - rows[i - 1].flap) < 0.02).length / rows.length;
  /** The level turns of a hunt: the bird rolls edge-on and faces the other way. */
  const turns = (rows: Row[]) => rows.flatMap((r, i) => (i && r.facing !== rows[i - 1].facing ? [rows.slice(Math.max(0, i - 8), i + 8)] : []));

  it('hunting heights in the yard: the Violet-green over the trees, the Tree Swallow lower, the Barn Swallow within a few feet of the grass', () => {
    const [violet, tree, barn] = ALL.map((n) => median(air(n).map((r) => r.y)));
    expect(violet).toBeGreaterThan(28);
    expect(tree).toBeGreaterThan(9);
    expect(tree).toBeLessThan(20);
    expect(barn).toBeLessThan(6);
    // One foot is about 1.2 units.
    expect(Math.max(...air(BARN).map((r) => r.y)), 'never up and over').toBeLessThan(10);
  });

  it('wings set: the Tree Swallow the most, the Violet-green less, the Barn Swallow only for short rests', () => {
    const [violet, tree, barn] = ALL.map((n) => held(air(n)));
    expect(tree).toBeGreaterThan(violet + 0.1);
    expect(violet).toBeGreaterThan(barn + 0.1);
    expect(tree).toBeGreaterThan(0.6);
    const beats = (n: string) => runs(n, 'forage').map(hunt).reduce((k, rows) => k + rows.filter((r, i) => i > 0 && r.flap * rows[i - 1].flap < 0 && Math.abs(r.flap - rows[i - 1].flap) > 0.1).length / 2, 0) / (air(n).length / 30);
    expect(beats(TREE), 'beats a second, sails counted').toBeLessThan(1.5);
    expect(beats(VIOLET)).toBeGreaterThan(2.8);
    expect(barn).toBeLessThan(0.4);
  });

  it('beats: the Violet-green’s are quicker and shallower than the Tree Swallow’s', () => {
    const [v, t] = [new (cls(VIOLET))(new World(HABITATS.yard)).flight, new (cls(TREE))(new World(HABITATS.yard)).flight];
    expect(v.flapRate).toBeGreaterThan(1.3 * t.flapRate);
    const top = (n: string) => Math.max(...air(n).map((r) => r.flap));
    expect(top(VIOLET)).toBeLessThan(0.85 * top(TREE));
  });

  it('the Barn Swallow’s wingtips are drawn back at the end of the stroke and half folded in its rests; the others’ are not', () => {
    const rows = air(BARN).filter((r) => Math.abs(r.roll) < 0.3);
    const [still, down] = [rows.filter((r, i) => i > 0 && r.flap === rows[i - 1].flap), rows.filter((r) => r.flap < -0.6)];
    expect(median(still.map((r) => r.sweep))).toBeGreaterThan(0.4);
    expect(median(down.map((r) => r.sweep))).toBeGreaterThan(0.25);
    expect(median(rows.filter((r) => r.flap > 0.6).map((r) => r.sweep)), 'raised, wide open').toBeLessThan(0.2);
    for (const n of [VIOLET, TREE]) expect(median(air(n).map((r) => r.sweep)), n).toBeLessThan(0.1);
  });

  it('the Tree Swallow glides round its turns on set wings, the tips lowered', () => {
    const round = runs(TREE, 'forage').flatMap((t) => turns(hunt(t)));
    expect(round.length).toBeGreaterThan(SEEDS.length);
    expect(round.filter((rows) => held(rows) > 0.85).length / round.length).toBeGreaterThan(0.8);
    expect(median(round.flat().map((r) => r.flap))).toBeLessThan(0);
  });

  it('turns: the Violet-green loops up and over, the Tree and Barn Swallows turn level', () => {
    const [violet, tree, barn] = ALL.map((n) => median(runs(n, 'forage').flatMap((t) => turns(hunt(t)).map((rows) => span(rows.map((r) => r.y))))));
    expect(violet).toBeGreaterThan(5);
    expect(tree).toBeLessThan(1);
    expect(barn).toBeLessThan(1);
  });

  it('all turn back again and again after insects, and never hang edge-on', () => {
    for (const n of ALL)
      for (const t of runs(n, 'forage')) {
        const rows = hunt(t);
        expect(turns(rows).length, n).toBeGreaterThanOrEqual(2);
        let edge = 0;
        for (const r of t.rows) expect((edge = Math.abs(Math.cos(r.roll)) < 0.25 && r.state === 'air' ? edge + 1 : 0) / 30, `${n}, seconds edge-on`).toBeLessThan(0.35);
      }
  });

  it('each insect is taken in the bill, in the air, across the whole swarm and not at its ends', () => {
    for (const n of ALL)
      for (const scene of ['yard', 'beach'] as const) {
        let off = 0;
        const takes = MANY.map((seed) => traceBehavior(n, scene, 'forage', seed)).flatMap((t) => {
          expect(t.takes.length, `${n}, catches a hunt`).toBeGreaterThanOrEqual(5);
          for (const k of t.takes) {
            if (k.gap > 0.6) off++;
            expect(t.rows.find((r) => r.t >= k.t - 0.001)!.state).toBe('air');
          }
          return t.takes.map((k) => k.x);
        });
        expect(off, `${n}, ${scene}: catches with the bill off the insect`).toBe(0);
        const [lo, hi] = [Math.min(...takes), Math.max(...takes)];
        const middle = takes.filter((x) => x > lo + 0.2 * (hi - lo) && x < hi - 0.2 * (hi - lo)).length / takes.length;
        expect(middle, `${n}, ${scene}: the middle three fifths`).toBeGreaterThan(0.5);
      }
  });

  it('together: every bird of the flock feeds at its swarm, bill at the insect, and rests on wood afterwards', () => {
    for (const n of ALL)
      for (const { birds, size } of runs(n, 'feedTogether')) {
        expect(birds.length).toBeGreaterThanOrEqual(12);
        for (const b of birds) {
          expect(b.takes.length, `${n}, catches`).toBeGreaterThanOrEqual(3);
          for (const k of b.takes) expect(k.gap, n).toBeLessThan(0.6);
        }
        const ends = birds.map((b) => b.rows.at(-1)!);
        expect(ends.filter((r) => r.state === 'ground').length, `${n} on the ground`).toBeLessThanOrEqual(1);
        const sat = ends.filter((r) => r.state === 'perch');
        for (const r of sat) expect(sat.some((o) => o !== r && Math.hypot(o.x - r.x, o.y - r.y) < 0.4 * size), `${n}, one on another`).toBe(false);
      }
  });

  it('lineUp: rows close but not touching; one that lands too near is met with an open bill and moves along', () => {
    for (const n of ALL) {
      let met = 0;
      for (const { birds, size } of runs(n, 'lineUp')) {
        const at = birds.map((b) => b.rows.find((r) => r.t >= 9) ?? b.rows.at(-1)!);
        const sat = at.filter((r) => r.state === 'perch');
        expect(sat.length, `${n} in rows`).toBeGreaterThanOrEqual(0.85 * birds.length);
        const near = sat.map((r) => Math.min(...sat.filter((o) => o !== r).map((o) => Math.hypot(o.x - r.x, o.y - r.y))) / size);
        expect(median(near), 'close').toBeLessThan(0.95);
        // Too near a neighbor for 2.2 s at the most (102 seeds).
        birds.forEach((b, i) =>
          birds.slice(i + 1).forEach((o) => {
            let spell = 0;
            b.rows.forEach((r, k) => {
              const q = o.rows[k];
              spell = q && r.state === 'perch' && q.state === 'perch' && Math.hypot(r.x - q.x, r.y - q.y) < 0.42 * size ? spell + 1 : 0;
              expect(spell / 30, `${n}, seconds too near`).toBeLessThan(2.5);
            });
          }),
        );
        // Its neighbor's bill is open at it, and then it is farther off.
        for (const b of birds)
          for (const o of birds) {
            const i = b === o ? -1 : b.rows.findIndex((r, i) => o.rows[i]?.beakOpen > 0.9 && r.state === 'perch' && o.rows[i].state === 'perch' && Math.hypot(r.x - o.rows[i].x, r.y - o.rows[i].y) < 0.42 * size);
            if (i >= 0 && b.rows.slice(i).some((r, j) => o.rows[i + j] && Math.hypot(r.x - o.rows[i + j].x, r.y - o.rows[i + j].y) > 0.45 * size)) met++;
          }
      }
      expect(met, `${n}: met with an open bill and moved off`).toBeGreaterThanOrEqual(Math.ceil(SEEDS.length / 3));
    }
  });

  /** Runs `fn` on a flock of `n` in `scene`; `step` moves it on a thirtieth of a second. */
  const inFlock = (n: string, scene: HabitatId, seed: number, fn: (flock: Flock, step: () => void) => void, auto = false) =>
    withRandom(seededRandom(seed), () => {
      const bird = new (cls(n))(new World(HABITATS[scene]), true, 'adult');
      bird.auto = auto;
      const flock = new Flock(bird);
      flock.grow();
      fn(flock, () => flock.update(1 / 30));
    });
  const SCENES = ['yard', 'beach'] as const;

  it('together: spread through the swarm, not in a pile, from the first moment on the wing', () => {
    for (const n of ALL) {
      let on = 0;
      let flying = 0;
      for (const scene of SCENES)
        for (const seed of SEEDS)
          inFlock(n, scene, seed, (flock, step) => {
            expect(flock.birds.filter((b) => b.pos.y < 0.05).length, `${n}, on the ground as the flock appears`).toBe(0);
            flock.perform('feedTogether');
            for (let i = 0; i < 150; i++) {
              step();
              const air = flock.birds.filter((b) => i >= 90 && b.airborne);
              flying += air.length;
              // Within 1.5 units across and 1 up of another; a body is 5 long.
              on += air.filter((b) => air.some((o) => o !== b && Math.abs(o.pos.x - b.pos.x) < 1.5 && Math.abs(o.pos.y - b.pos.y) < 1)).length;
            }
          });
      expect(on / flying, `${n}, flying on top of another`).toBeLessThan(0.26);
    }
  });

  it('on their own time a flock rests on wood, not on the ground', () => {
    let down = 0;
    let sat = 0;
    for (const n of ALL)
      for (const scene of SCENES)
        for (const seed of SEEDS)
          inFlock(n, scene, seed, (flock, step) => {
            for (let i = 0; i < 4500; i++) {
              step();
              for (const b of flock.birds) if (!b.airborne) (sat++, b.pos.y < 0.05 && down++);
            }
          }, true);
    expect(down / sat, 'of the birds not flying').toBeLessThan(0.25);
  });

  it('lineUp again: who sits in the row stays where it is', () => {
    let moved = 0;
    let all = 0;
    for (const n of ALL)
      for (const seed of SEEDS)
        inFlock(n, 'beach', seed, (flock, step) => {
          flock.perform('lineUp');
          for (let i = 0; i < 900 && flock.birds.some((b) => b.current); i++) step();
          const at = flock.birds.map((b) => (b.airborne || b.pos.y < 0.1 ? null : { ...b.pos }));
          flock.perform('lineUp');
          for (let i = 0; i < 270; i++) step();
          // Not the late ones, every fifth, which land in another place first.
          flock.birds.forEach((b, i) => at[i] && i % 5 !== 4 && (all++, Math.hypot(b.pos.x - at[i].x, b.pos.y - at[i].y) > 0.5 && moved++));
        });
    expect(moved / all).toBeLessThan(0.08);
  });

  it('lineUp from the air: nobody hangs still up there waiting for its neighbor to sit', () => {
    for (const n of ALL)
      for (const seed of SEEDS)
        inFlock(n, 'yard', seed, (flock, step) => {
          flock.perform('feedTogether');
          for (let i = 0; i < 120; i++) step();
          flock.perform('lineUp');
          const still = flock.birds.map(() => 0);
          for (let i = 0; i < 300; i++) {
            const was = flock.birds.map((b) => ({ ...b.pos }));
            step();
            flock.birds.forEach((b, k) => {
              still[k] = b.airborne && Math.hypot(b.pos.x - was[k].x, b.pos.y - was[k].y) < 0.02 ? still[k] + 1 : 0;
              expect(still[k] / 30, `${n}, seconds still in midair`).toBeLessThan(0.5);
            });
          }
        });
  });

  it('lineUp ends for the one bird left when the flock is turned off while a neighbor presses it', () => {
    for (const n of ALL) {
      let pressed = 0;
      for (const seed of MANY.slice(0, 12))
        inFlock(n, 'yard', seed, (flock, step) => {
          flock.perform('lineUp');
          const met = () => flock.birds.map((b) => (b as unknown as { pressing: Bird | null }).pressing).find((b) => b?.pose.beakOpen === 1);
          for (let i = 0; i < 360 && !met(); i++) step();
          const bird = met();
          if (!bird) return;
          pressed++;
          // The one that stays is the nearest to the middle of the flock (Flock.solo).
          flock.center = () => ({ ...bird.pos });
          expect(flock.solo()).toBe(bird);
          for (let i = 0; i < 900 && bird.current; i++) step();
          expect(bird.current, `${n}, seed ${seed}: still at it after half a minute`).toBeNull();
        });
      expect(pressed, `${n}, pressed`).toBeGreaterThan(0);
    }
  });

  it('white patches beside the rump: on the Violet-green, not on the Tree Swallow', () => {
    const look = (n: string) => new (cls(n))(new World(HABITATS.yard)).look;
    expect(look(VIOLET).rump).toBe(look(VIOLET).belly);
    expect(look(TREE).rump).toBeUndefined();
  });

  it('songs: the Violet-green’s in flight, back and forth over a small area; the others’ from a perch', () => {
    const singing = (rows: Row[]) => rows.filter((r) => r.speech?.startsWith('♪'));
    for (const t of runs(VIOLET, 'sing')) {
      const rows = singing(t.rows);
      expect(rows.length).toBeGreaterThan(60);
      expect(rows.filter((r) => r.state === 'air').length / rows.length).toBeGreaterThan(0.85);
      expect(reversals(rows.map((r) => r.x)), 'back and forth').toBeGreaterThanOrEqual(4);
      expect(span(rows.slice(30).map((r) => r.x)), 'a small area').toBeLessThan(40);
    }
    for (const n of [TREE, BARN]) for (const t of runs(n, 'sing')) expect(singing(t.rows).every((r) => r.state === 'perch'), n).toBe(true);
  });

  it('each has its own text for the hunt, the flock and the song', () => {
    for (const key of ['forage', 'feedTogether', 'sing']) expect(new Set(ALL.map((n) => behaviorsOf(cls(n)).find((b) => b.key === key)!.spec.cue)).size, key).toBe(3);
  });
});

describe('Warblers, kinglets and vireos (research/birds/parulidae.md)', () => {
  it('a Yellow-rumped flock feeding together stays up in the trees', () => {
    const Warbler = SPECIES.find((c) => c.taxon.common === 'Yellow-rumped Warbler')!;
    let down = 0, all = 0;
    for (let seed = 1; seed <= 20; seed++)
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new Warbler(new World(HABITATS.yard)));
        f.grow();
        f.update(1 / 30);
        f.perform('feedTogether');
        // From when the last have come up off the lawn, to before the first may go down again.
        for (let i = 0; i < 30 * 17; i++) {
          f.update(1 / 30);
          if (i < 30 * 3) continue;
          for (const b of f.birds) {
            all++;
            if (b.pos.y < 0.5 && !b.airborne) down++;
          }
        }
      });
    // 2.4% on 60 seeds; 7.5% when a bird that found no insect free waited on the grass.
    expect(down / all, 'share of the time on the ground').toBeLessThan(0.045);
  });

  const [YELLOW, ORANGE, WILSON, TOWNSEND, GRAY] = ['Yellow-rumped Warbler', 'Orange-crowned Warbler', "Wilson's Warbler", "Townsend's Warbler", 'Black-throated Gray Warbler'];
  const yard = new World(HABITATS.yard);
  const RUNS = Array.from({ length: 40 }, (_, i) => i + 1 + 40 * (SEEDS[0] - 1));
  const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  type Bite = Trace['takes'][number] & { row: Row; how: 'dart' | 'hover' | 'hang' | 'perch' };
  const cache = new Map<string, { trace: Trace; bites: Bite[] }[]>();
  /** Forty runs, and how each insect in them was taken. */
  const runs = (species: string, key = 'forage') => {
    const id = species + key;
    if (!cache.has(id)) cache.set(id, RUNS.map((seed) => {
      const trace = traceBehavior(species, 'yard', key, seed);
      return { trace, bites: trace.takes.map((k) => ({ ...k, ...taken(trace.rows, k.t) })) };
    }));
    return cache.get(id)!;
  };
  const taken = (rows: Row[], t: number): Pick<Bite, 'row' | 'how'> => {
    const i = rows.findIndex((r) => r.t >= t - 0.001), row = rows[i];
    const how = rows.slice(i, i + 4).some((r) => r.carry === 'insect') ? 'dart' : row.state === 'air' ? 'hover' : Math.abs(row.rotation) > 3 ? 'hang' : 'perch';
    return { row, how };
  };
  const bites = (species: string, key?: string) => runs(species, key).flatMap((r) => r.bites);
  const share = (species: string, how: Bite['how'], key?: string) => bites(species, key).filter((b) => b.how === how).length / bites(species, key).length;
  const offLeaves = (species: string) => bites(species).filter((b) => b.how !== 'dart');
  /** Seconds from one insect to the next. */
  const between = (species: string, key?: string) => median(runs(species, key).flatMap(({ bites: b }) => b.slice(1).map((k, i) => k.t - b[i].t)));
  /** Seconds it stays on where it swallowed an insect, when it does not move its tail there. */
  const pause = (species: string) => median(runs(species).flatMap(({ trace: { rows } }) => rows.flatMap((r, i) => {
    if (r.carry || rows[i - 1]?.carry !== 'caterpillar' || r.state !== 'perch') return [];
    const stay = rows.slice(i).findIndex((q) => q.x !== r.x || q.y !== r.y);
    return stay < 0 || rows.slice(i, i + stay).some((q) => q.tailAngle > 0.3) ? [] : [stay / 30];
  })));
  /** Quick lifts of the tail by `up` while perched, each back down within half a second. */
  const jerks = (rows: Row[], up: number) => rows.filter((r, i) => i > 0 && r.state === 'perch' && r.tailAngle > up && rows[i - 1].tailAngle <= up && rows.slice(i, i + 15).some((q) => q.tailAngle <= up)).length;

  it('each has its bill at every insect or berry it takes, and no run goes without one', () => {
    for (const [species, key] of [[YELLOW, 'forage'], [YELLOW, 'glean'], [YELLOW, 'pluckFruit'], [ORANGE, 'forage'], [WILSON, 'forage'], [TOWNSEND, 'forage'], [GRAY, 'forage']] as const)
      for (const { bites: b } of runs(species, key)) {
        expect(b.length, `${species} ${key}`).toBeGreaterThan(2);
        for (const k of b) expect(k.gap, `${species} ${key}`).toBeLessThan(0.6);
      }
  });

  // The sources say "often", "frequently", "now and then"; the numbers are ours.
  for (const [species, key, hover, dart] of [[YELLOW, 'glean', [0.1, 0.35], [0.05, 0.3]], [ORANGE, 'forage', [0.08, 0.32], [0.02, 0.18]], [WILSON, 'forage', [0.12, 0.42], [0.15, 0.5]], [TOWNSEND, 'forage', [0.25, 0.52], [0.03, 0.22]], [GRAY, 'forage', [0.03, 0.25], [0.04, 0.24]]] as const)
    it(`${species} ${key}: ${hover.map((v) => Math.round(v * 100)).join(' to ')}% of its insects in a hover at a leaf, ${dart.map((v) => Math.round(v * 100)).join(' to ')}% in the air`, () => {
      for (const [how, [lo, hi]] of [['hover', hover], ['dart', dart]] as const) {
        expect(share(species, how, key), how).toBeGreaterThan(lo);
        expect(share(species, how, key), how).toBeLessThan(hi);
      }
    });

  it(`${ORANGE} forage: low, now stretching up, now leaning down, a fifth or so hanging head down, with flicks of the tail`, () => {
    for (const b of offLeaves(ORANGE)) expect(b.y, 'in the shrub or on the low limbs').toBeLessThan(24);
    expect(share(ORANGE, 'hang')).toBeGreaterThan(0.12);
    expect(share(ORANGE, 'hang')).toBeLessThan(0.4);
    const perched = bites(ORANGE).filter((b) => b.how === 'perch');
    expect(perched.filter((b) => b.row.pitch > 0.5).length / perched.length, 'stretched up').toBeGreaterThan(0.1);
    expect(perched.filter((b) => b.row.pitch < 0).length / perched.length, 'leaning down').toBeGreaterThan(0.1);
    expect(runs(ORANGE).filter(({ trace }) => jerks(trace.rows, 0.3) >= 2).length / RUNS.length, 'runs with two flicks or more').toBeGreaterThan(0.75);
  });

  it(`${WILSON} forage: in the bushes, no more than ten feet up, with jerks of the tail, and off again sooner than the ${ORANGE}`, () => {
    for (const b of offLeaves(WILSON)) expect(b.y, '4 units to a meter').toBeLessThan(12.2);
    expect(runs(WILSON).filter(({ trace }) => jerks(trace.rows, 0.6) >= 1).length / RUNS.length).toBeGreaterThan(0.75);
    expect(pause(WILSON), 'seconds').toBeLessThan(pause(ORANGE) - 0.1);
  });

  for (const seed of SEEDS)
    it(`${WILSON} tailWag, seed ${seed}: from twig to twig in the bush, the tail jerked up and waved to both sides at each`, () => {
      const { rows } = traceBehavior(WILSON, 'yard', 'tailWag', seed);
      const stops = rows.reduce<Row[][]>((out, r) => {
        const last = out.at(-1)?.at(-1);
        if (last && last.x === r.x && last.y === r.y) out.at(-1)!.push(r);
        else out.push([r]);
        return out;
      }, []).filter((s) => s.length > 9 && s[0].state === 'perch');
      const wagged = stops.filter((s) => Math.max(...s.map((r) => r.tailAngle)) > 0.9 && Math.max(...s.map((r) => r.tailSway)) > 0.7 && Math.min(...s.map((r) => r.tailSway)) < -0.7);
      expect(wagged.length).toBeGreaterThanOrEqual(7);
      for (const s of wagged) expect(yard.leafy(s[0].x, s[0].y), 'among the leaves').toBe(true);
    });

  it(`${TOWNSEND} forage: high in the fir, out at the tips, and never long at one place`, () => {
    for (const b of offLeaves(TOWNSEND)) {
      expect(b.y).toBeGreaterThan(24);
      expect(b.x).toBeLessThan(22);
      // The crown is as wide as its outermost pieces at that height: none is near the trunk.
      expect(Math.abs(b.x - 12), 'from the trunk').toBeGreaterThan(3);
    }
    expect(between(TOWNSEND)).toBeLessThan(between(GRAY) * 0.85);
  });

  it(`${GRAY} forage: on the limbs of the oak, looking around before it leans down or reaches up, slower than the others`, () => {
    const perched = bites(GRAY).filter((b) => b.how === 'perch');
    for (const { row: r } of perched)
      expect(HABITATS.yard.limbs.some(([x1, y1, x2, y2]) => r.x > Math.min(x1, x2) - 0.5 && r.x < Math.max(x1, x2) + 0.5 && Math.abs(y1 + ((y2 - y1) * (r.x - x1)) / (x2 - x1) - r.y) < 0.5), `on wood at ${r.x}, ${r.y}`).toBe(true);
    expect(perched.filter((b) => b.row.pitch < 0).length, 'leaning down').toBeGreaterThan(10);
    expect(perched.filter((b) => b.row.pitch > 0.3).length, 'reaching up').toBeGreaterThan(10);
    let looked = 0;
    for (const { trace: { rows }, bites: b } of runs(GRAY))
      for (const k of b.filter((q) => q.how === 'perch')) {
        // Where it stands and looks, before it leans out: the bill opens only at the end of the reach.
        const i = rows.indexOf(k.row);
        let from = i;
        while (from && rows[from - 1].x === k.row.x && rows[from - 1].y === k.row.y && rows[from - 1].state === 'perch') from--;
        const looks = rows.slice(from, i).filter((r) => Math.abs(r.pitch - rows[from].pitch) < 0.02);
        looked += +(span(looks.map((r) => r.head)) > 0.05);
      }
    // A turn can be a small one by chance.
    expect(looked / perched.length, 'the head turning first').toBeGreaterThan(0.8);
    for (const other of [YELLOW, ORANGE, WILSON, TOWNSEND]) expect(between(GRAY), other).toBeGreaterThan(between(other, other === YELLOW ? 'glean' : 'forage'));
  });

  it(`${GRAY} forage: comes down on a limb, never left hanging in the air by it`, () => {
    for (const { trace: { rows } } of runs(GRAY)) {
      let still = 0;
      rows.forEach((r, i) => {
        still = i && r.state === 'air' && r.x === rows[i - 1].x && r.y === rows[i - 1].y ? still + 1 : 0;
        expect(still, `frames in one place in the air at ${r.t.toFixed(1)} s`).toBeLessThan(20);
      });
    }
  });

  /** A Yellow-rumped flock in the yard. */
  const flockOf = () => {
    const flock = new Flock(new (SPECIES.find((c) => c.taxon.common === YELLOW)!)(new World(HABITATS.yard)));
    flock.grow();
    return flock;
  };

  for (const seed of SEEDS) {
    it(`${YELLOW} flock, seed ${seed}: spread out on the ground, not one on another`, () =>
      withRandom(seededRandom(seed), () => {
        const flock = flockOf(), { birds } = flock;
        const close = new Map<string, number>();
        let pairs = 0;
        for (let i = 0; i < 30 * 180; i++) {
          flock.update(1 / 30);
          birds.forEach((b, j) => birds.slice(j + 1).forEach((c, k) => {
            const on = b.pos.y < 1 && !b.airborne && !c.airborne && Math.hypot(b.pos.x - c.pos.x, b.pos.y - c.pos.y, b.depth - c.depth) < (MIN_GAP - 0.01) * b.size;
            const t = on ? (close.get(`${j} ${k}`) ?? 0) + 1 : 0;
            close.set(`${j} ${k}`, t);
            if (t === 31) pairs++;
          }));
        }
        expect(pairs, 'too close for over a second, in three minutes').toBeLessThan(3);
      }));

    it(`${YELLOW} flock, seed ${seed}: an insect that shows goes to one bird, no two to one spot`, () =>
      withRandom(seededRandom(seed), () => {
        for (let run = 0; run < 12; run++) {
          const flock = flockOf(), { world } = flock.lead;
          for (let i = 0; i < 30; i++) flock.update(1 / 30);
          const { units } = world.food.find((f) => f.kind === 'treeBugs')!, u = units[Math.floor(Math.random() * units.length)];
          world.peek = { kind: 'treeBugs', x: u.x, y: u.y, t: 0.3, seconds: 2 };
          flock.perform('feedTogether');
          for (let i = 0; i < 30 * 6; i++) {
            flock.update(1 / 30);
            const spots = flock.birds.flatMap((b) => (b.claim && b.claim.y > 1 ? [b.claim] : []));
            spots.forEach((p, j) => spots.slice(j + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.y - q.y) / flock.lead.size, `two at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`).toBeGreaterThan(0.24)));
          }
        }
      }));
  }

  it(`${YELLOW} forage: from a perch in the open, the head turning, always in the air, the tail spread as it turns back; now and then two in one trip`, () => {
    let trips = 0, two = 0, turned = 0;
    for (const { trace: { rows }, bites: b } of runs(YELLOW)) {
      let from = -1;
      for (const k of b) {
        expect(k.how).toBe('dart');
        const i = rows.indexOf(k.row);
        const left = rows.map((r, j) => (j < i && r.state === 'perch' ? j : -1)).reduce((a, j) => Math.max(a, j));
        if (left === from) {
          two++;
          continue;
        }
        trips++;
        from = left;
        expect(yard.leafy(rows[left].x, rows[left].y), `bare at ${rows[left].x}, ${rows[left].y}`).toBe(false);
        // Two turns of the head can be about the same by chance.
        turned += +(span(rows.slice(Math.max(0, left - 60), left).map((r) => r.head)) > 0.1);
        const back = rows.slice(i).findIndex((r) => r.state === 'perch');
        expect(Math.max(...rows.slice(i, i + back).map((r) => r.tailFan)), 'the tail').toBeGreaterThan(0.9);
      }
    }
    expect(turned / trips, 'the head turning').toBeGreaterThan(0.85);
    expect(two / trips).toBeGreaterThan(0.12);
    expect(two / trips).toBeLessThan(0.5);
  });

  it('each sings in words of its own, and the call in the bubble of the Yellow-rumped is the one its text names', () => {
    const of = (name: string) => SPECIES.find((c) => c.taxon.common === name)!;
    const cues = [YELLOW, ORANGE, WILSON, TOWNSEND, GRAY, 'Common Yellowthroat'].map((name) => behaviorsOf(of(name)).find((k) => k.key === 'sing')!.spec.cue);
    expect(new Set(cues).size).toBe(6);
    for (const cue of cues.slice(0, 5)) expect(cue, 'the shared text').not.toContain('Learn the rhythm');
    expect(new (of(YELLOW))(yard).ecology.call).toMatch(/^check/);
  });

  it(`${YELLOW}: yellow rump, yellow flanks and white in the tail`, () => {
    const { look } = new (SPECIES.find((c) => c.taxon.common === YELLOW)!)(yard);
    expect([look.rump, look.sides, look.tailCorners]).toEqual(['#f2cf3a', '#f2cf3a', '#f4f4f0']);
  });

  it(`${YELLOW} pluckFruit: perched in the bush, one berry after another`, () => {
    for (const { trace, bites: b } of runs(YELLOW, 'pluckFruit')) {
      expect(b.length).toBe(4);
      for (const { row } of b) expect(row.state === 'perch' && yard.leafy(row.x, row.y)).toBe(true);
      expect(trace.rows.filter((r, i) => i > 0 && trace.rows[i - 1].carry === 'berry' && !r.carry).length, 'swallowed').toBe(4);
    }
  });

  for (const seed of SEEDS)
    it(`${YELLOW} feedTogether, seed ${seed}: the whole flock from one tree to the next, off the leaves and in the air, calling`, () => {
      const { birds } = traceBehavior(YELLOW, 'yard', 'feedTogether', seed);
      expect(birds.length).toBeGreaterThan(15);
      for (const [i, b] of birds.entries()) {
        // Where it is most of the time: it may dart out over the middle after an insect.
        const before = median(b.rows.filter((r) => r.t > 5 && r.t < 9).map((r) => r.x)), after = median(b.rows.filter((r) => r.t > 14).map((r) => r.x));
        expect(before < 45 ? after > 60 : before > 60 && after < 45, `bird ${i} moves on, from ${before} to ${after}`).toBe(true);
        expect(b.takes.length, `bird ${i} feeds`).toBeGreaterThan(0);
      }
      const how = birds.flatMap((b) => b.takes.map((k) => taken(b.rows, k.t).how));
      expect(how.filter((h) => h === 'dart').length, 'in the air').toBeGreaterThan(3);
      expect(how.filter((h) => h !== 'dart').length, 'off the leaves').toBeGreaterThan(15);
      expect(birds.filter((b) => b.rows.some((r) => r.speech)).length, 'birds that call').toBeGreaterThan(5);
    });

  for (const [species, where, ok] of [[YELLOW, 'the top of the tallest tree', (r: Row) => r.y > 40], [TOWNSEND, 'the top of the tallest tree', (r: Row) => r.y > 40], [GRAY, 'the top of the tallest tree', (r: Row) => r.y > 40], [WILSON, 'in among the leaves of the bush', (r: Row) => r.y < 9 && yard.leafy(r.x, r.y)]] as const)
    for (const seed of SEEDS)
      it(`${species} sing, seed ${seed}: from ${where}`, () => {
        const singing = traceBehavior(species, 'yard', 'sing', seed).rows.filter((r) => r.beakOpen > 0.5);
        expect(singing.length).toBeGreaterThan(10);
        for (const r of singing) expect(ok(r), `at ${r.x}, ${r.y}`).toBe(true);
      });

  describe('Kinglets and vireos (research/birds/regulidae.md, vireonidae.md)', () => {
    const [GOLDEN, RUBY, HUTTON, WARBLING] = ['Golden-crowned Kinglet', 'Ruby-crowned Kinglet', 'Hutton’s Vireo', 'Warbling Vireo'];
    const ALL = [GOLDEN, RUBY, HUTTON, WARBLING];
    const cls = (name: string) => SPECIES.find((c) => c.taxon.common === name)!;
    /** Flicks of the wings on a perch: open for no more than a few frames, not on the way to a leap. */
    const flicks = (rows: Row[]) => rows.filter((r, i) => {
      if (!i || r.state !== 'perch' || r.wings !== 'open' || rows[i - 1].wings !== 'folded') return false;
      const shut = rows.slice(i, i + 6).findIndex((q) => q.wings === 'folded');
      return shut > 0 && rows.slice(i - 1, i + shut + 1).every((q) => q.x === r.x && q.y === r.y);
    }).length;

    it('each has its bill at every insect it takes, and no run goes without one', () => {
      for (const [species, key] of [...ALL.map((n) => [n, 'forage']), [WARBLING, 'singWhileGleaning']])
        for (const { bites: b } of runs(species, key)) {
          expect(b.length, `${species} ${key}`).toBeGreaterThan(2);
          for (const k of b) expect(k.gap, `${species} ${key}`).toBeLessThan(0.6);
        }
    });

    // The sources say "often", "less often", "now and then"; the numbers are ours.
    for (const [species, hover, hang] of [[GOLDEN, [0.07, 0.24], [0.3, 0.53]], [RUBY, [0.35, 0.57], [0.01, 0.13]], [HUTTON, [0.14, 0.4], [0.02, 0.17]], [WARBLING, [0.26, 0.54], [0.01, 0.16]]] as const)
      it(`${species} forage: ${hover.map((v) => Math.round(v * 100)).join(' to ')}% of its insects in a hover, ${hang.map((v) => Math.round(v * 100)).join(' to ')}% hanging upside down`, () => {
        for (const [how, [lo, hi]] of [['hover', hover], ['hang', hang]] as const) {
          expect(share(species, how), how).toBeGreaterThan(lo);
          expect(share(species, how), how).toBeLessThan(hi);
        }
      });

    it(`${GOLDEN} forage: in the fir; ${WARBLING}: high in the leafy tree`, () => {
      for (const b of bites(GOLDEN)) expect(b.x).toBeLessThan(22);
      for (const key of ['forage', 'singWhileGleaning'])
        for (const b of bites(WARBLING, key)) {
          expect(b.x, key).toBeGreaterThan(60);
          expect(b.y, key).toBeGreaterThan(17);
        }
    });

    it('the vireos stop to look about where they swallowed an insect, and take longer from one to the next than the kinglets', () => {
      for (const species of [HUTTON, WARBLING]) {
        let looked = 0, all = 0;
        for (const { trace: { rows } } of runs(species))
          rows.forEach((r, i) => {
            if (r.carry || rows[i - 1]?.carry !== 'caterpillar') return;
            const stay = rows.slice(i).findIndex((q) => q.x !== r.x || q.y !== r.y);
            // From when the head is level again after the swallow.
            const still = rows.slice(i + 10, stay < 0 ? undefined : i + stay);
            all++;
            looked += +(still.length > 12 && span(still.map((q) => q.head)) > 0.05);
          });
        expect(all).toBeGreaterThan(150);
        expect(looked / all, species).toBeGreaterThan(0.65);
        for (const kinglet of [GOLDEN, RUBY]) expect(between(species), `${species} and ${kinglet}`).toBeGreaterThan(between(kinglet) * 1.2);
      }
    });

    it('the kinglets flick their wings between insects, the Ruby-crowned the most, and the vireos do not', () => {
      const rate = (species: string) => runs(species).reduce((n, { trace }) => n + flicks(trace.rows), 0) / bites(species).length;
      expect(rate(GOLDEN)).toBeGreaterThan(0.7);
      expect(rate(RUBY)).toBeGreaterThan(rate(GOLDEN) * 1.8);
      for (const species of [HUTTON, WARBLING]) expect(rate(species), species).toBeLessThan(0.05);
    });

    for (const species of [GOLDEN, RUBY])
      for (const seed of SEEDS)
        it(`${species} flickWings, seed ${seed}: from place to place among the leaves, flicking at each`, () => {
          const { rows } = traceBehavior(species, 'yard', 'flickWings', seed);
          const stops = rows.reduce<Row[][]>((out, r) => {
            const last = out.at(-1)?.at(-1);
            if (last && last.x === r.x && last.y === r.y) out.at(-1)!.push(r);
            else out.push([r]);
            return out;
          }, []).filter((s) => s.length > 5 && s[0].state === 'perch' && flicks(s));
          expect(stops.length, 'places').toBeGreaterThanOrEqual(6);
          for (const [r] of stops) expect([-0.02, 0, 0.02].some((d) => yard.leafy(r.x + d, r.y) || yard.leafy(r.x, r.y + d)) || yard.habitat.perches.some((q) => Math.hypot(q.x - r.x, q.y - r.y) < 0.6), `among the leaves at ${r.x}, ${r.y}`).toBe(true);
        });

    for (const variant of ['adult', 'female'] as const)
      it(`${RUBY} crestFlash, picked for a ${variant === 'female' ? 'female: a male comes and shows his red to her' : 'male: his red up only as he faces the other, leaning forward, fluttering and singing'}`, () => {
        let rivals = 0;
        for (const seed of RUNS) {
          const { rows } = traceBehavior(RUBY, 'yard', 'crestFlash', seed, variant);
          const mine = rows.filter((r) => r.crest > 0.9), theirs = rows.filter((r) => r.others[0]?.[6] > 0.9);
          if (variant === 'female') {
            expect(mine.length, 'she has none').toBe(0);
            expect(theirs.length / 30, 'seconds').toBeGreaterThan(1);
          } else {
            expect(mine.length / 30, 'seconds').toBeGreaterThan(1);
            for (const r of mine) {
              expect(r.state).toBe('perch');
              expect(Math.sign(r.others[0][0] - r.x), 'faces the other').toBe(r.facing);
              expect(Math.abs(r.others[0][0] - r.x), 'near').toBeLessThan(12);
              expect(r.crouch).toBeGreaterThan(0.4);
            }
            const before = rows.filter((r) => r.t < mine[0].t && r.state === 'perch').at(-15)!;
            expect(mine[5].pitch, 'leans forward').toBeLessThan(before.pitch - 0.2);
            expect(flicks(mine), 'flutters').toBeGreaterThan(10);
            expect(mine.some((r) => r.speech?.startsWith('♪') && r.beakOpen === 1), 'sings').toBe(true);
            rivals += +(theirs.length > 0);
          }
          expect(rows.at(-1)!.crest).toBe(0);
        }
        // A rival raises his own; a female has none.
        if (variant === 'adult') expect(rivals / RUNS.length).toBeGreaterThan(0.2);
        if (variant === 'adult') expect(rivals / RUNS.length).toBeLessThan(0.8);
      });

    it(`${RUBY}: the red shows only while it is raised, and never on a female; no flock of its own`, () => {
      const [he, she] = (['adult', 'female'] as const).map((v) => new (cls(RUBY))(yard, false, v));
      expect([he.look.cap, he.look.crest, he.look.capHides]).toEqual(['#c0242c', 'peak', true]);
      expect([she.look.cap, she.look.crest]).toEqual([undefined, 'none']);
      expect(behaviorsOf(cls(RUBY)).some((b) => b.key === 'feedTogether')).toBe(false);
    });

    for (const seed of SEEDS)
      it(`${GOLDEN} feedTogether, seed ${seed}: from one tree to the next, hopping and hanging, with calls`, () => {
        const { birds } = traceBehavior(GOLDEN, 'yard', 'feedTogether', seed);
        expect(birds.length).toBe(6);
        for (const [i, b] of birds.entries()) {
          const before = median(b.rows.filter((r) => r.t > 5 && r.t < 9).map((r) => r.x)), after = median(b.rows.filter((r) => r.t > 14).map((r) => r.x));
          expect(before < 45 ? after > 60 : before > 60 && after < 45, `bird ${i} moves on, from ${before} to ${after}`).toBe(true);
          expect(b.takes.length, `bird ${i} feeds`).toBeGreaterThan(1);
          for (const k of b.takes) expect(k.gap, `bird ${i}`).toBeLessThan(0.6);
        }
        const how = birds.flatMap((b) => b.takes.map((k) => taken(b.rows, k.t).how));
        expect(how.filter((h) => h === 'hang').length, 'hanging').toBeGreaterThanOrEqual(3);
        expect(birds.filter((b) => b.rows.some((r) => r.speech)).length, 'birds that call').toBeGreaterThan(2);
      });

    it(`${GOLDEN} feedTogether: spread through the tree, not two on one spot as the insects run out, and now and then hovering`, () => {
      let close = 0, hovers = 0;
      // The middle of the body: below the feet of one that hangs.
      const mid = (r: Row, size: number) => r.y + 0.35 * size * Math.cos(r.rotation);
      for (const seed of RUNS.slice(0, 20)) {
        const { birds, size } = traceBehavior(GOLDEN, 'yard', 'feedTogether', seed);
        hovers += birds.flatMap((b) => b.takes.filter((k) => taken(b.rows, k.t).how === 'hover')).length;
        birds.forEach((b, j) => birds.slice(j + 1).forEach((c) => {
          let on = 0;
          b.rows.forEach((r, i) => {
            const q = c.rows[i];
            // Two in the air between the trees may cross.
            on = q && (r.state !== 'air' || q.state !== 'air') && Math.hypot(r.x - q.x, mid(r, size) - mid(q, size)) < 0.35 * size ? on + 1 : 0;
            if (on === 12) close++;
          });
        }));
      }
      // 14 in 60 runs; 141 with no room asked for, 92 with room for the feet only.
      expect(close, 'pairs within 0.35 body lengths for 0.4 s, in 20 runs').toBeLessThan(12);
      expect(hovers, 'hovering').toBeGreaterThan(20);
    });

    for (const seed of SEEDS)
      it(`${WARBLING} sing, seed ${seed}: from high among the leaves`, () => {
        const singing = traceBehavior(WARBLING, 'yard', 'sing', seed).rows.filter((r) => r.beakOpen > 0.5);
        expect(singing.length).toBeGreaterThan(10);
        for (const r of singing) expect(yard.leafy(r.x, r.y) && r.y > 25, `at ${r.x}, ${r.y}`).toBe(true);
      });

    it('a bird that has chosen a twig as its flock moves on lands on the twig, not on the ground at the edge', () => {
      for (const [from, to, on] of [[{ x: 96, y: 24 }, { x: 78, y: 22 }, 12], [{ x: 8, y: 20 }, { x: 18, y: 23 }, 85]] as const) {
        const flock = new Flock(new (cls(GOLDEN))(new World(HABITATS.yard)));
        flock.grow();
        flock.moveTo(from.x, 23);
        const bird = flock.birds[1] as unknown as { pos: Vec; airborne: boolean; script: Script; flyTo(to: Vec): Script };
        Object.assign(bird, { pos: { ...from }, airborne: false });
        const flight = bird.flyTo(to);
        flight.next();
        flock.moveTo(on, 23);
        for (let i = 0; i < 300 && !flight.next(1 / 30).done; i++);
        expect(Math.hypot(bird.pos.x - to.x, bird.pos.y - to.y), `from ${from.x}: ends at ${bird.pos.x}, ${bird.pos.y}`).toBeLessThan(1);
      }
    });

    it(`${WARBLING} singWhileGleaning: a song of about 2.5 seconds in among the leaves after each insect`, () => {
      for (const { trace: { rows }, bites: b } of runs(WARBLING, 'singWhileGleaning')) {
        const songs = rows.filter((r, i) => r.speech?.startsWith('♪') && !rows[i - 1]?.speech);
        expect(songs.length).toBe(b.length);
        songs.forEach((r, i) => {
          expect(r.t).toBeGreaterThan(b[i].t);
          expect(r.t).toBeLessThan(b[i + 1]?.t ?? Infinity);
          expect(yard.leafy(r.x, r.y)).toBe(true);
          const notes = rows.filter((q) => q.t >= r.t && q.t < (b[i + 1]?.t ?? Infinity) - 0.5 && q.state === 'perch' && q.beakOpen > 0.9);
          expect(notes.at(-1)!.t - notes[0].t, 'seconds').toBeGreaterThan(1.8);
        });
      }
    });

    it('each has a text of its own for each behavior', () => {
      const cues = ALL.flatMap((n) => behaviorsOf(cls(n)).filter((b) => ['forage', 'flickWings', 'feedTogether', 'sing', 'singWhileGleaning', 'crestFlash'].includes(b.key)).map((b) => b.spec.cue));
      expect(cues.length).toBe(13);
      expect(new Set(cues).size).toBe(13);
      expect(cls(HUTTON).taxon.note).toMatch(/flicks its wings much less often/);
    });
  });
});

describe('Small birds a hunter flushes', () => {
  it('leave the frame from where they were, on the wing, and come back the same way', () => {
    for (const [scene, side] of [['yard', 0], ['yard', 1], ['yard', -1], ['beach', 0]] as const) {
      const world = new World(HABITATS[scene]);
      world.stock(['flock']);
      const patch = world.food.find((f) => f.kind === 'flock')!;
      if (side) {
        world.gather('flock', side);
        for (let i = 0; i < 120; i++) world.step(1 / 60);
      }
      const gone = () => patch.away >= 1;
      let was = flockSpots(patch);
      const run = () => {
        world.step(1 / 60);
        const now = flockSpots(patch);
        now.forEach((q, i) => expect(Math.hypot(q.x - was[i].x, q.y - was[i].y) * 60, `${scene} ${side}: units a second`).toBeLessThan(75));
        was = now;
      };
      world.startle('flock');
      while (!gone()) run();
      for (const q of was) expect(q.x < -1 || q.x > 101, `${scene} ${side}: out of the frame at ${q.x.toFixed(0)}`).toBe(true);
      if (side) continue;
      world.restore();
      while (patch.away > 0) run();
      expect(was.every((q) => !q.flying), 'settled').toBe(true);
    }
  });
});

describe('What hunts from a perch, and what it watches (the owner, 2027-01-01)', () => {
  it('no swarm hangs over a perch its birds sit on', () => {
    const over: string[] = [];
    for (const cls of SPECIES) for (const scene of ['yard', 'beach'] as const) {
      const bird = new cls(new World(HABITATS[scene]), true);
      const kinds = [...(bird['huntsFrom'] ?? []), ...bird.ecology.perches];
      const eats = behaviorsOf(cls).flatMap(({ spec }) => (spec.eats && typeof spec.eats === 'object' && !Array.isArray(spec.eats) ? (spec.eats as Partial<Record<HabitatId, string | string[]>>)[scene] ?? [] : spec.eats ?? []) as string | string[]);
      for (const kind of new Set(eats) as Set<keyof typeof FOODS>) {
        const site = FOOD_SITES[scene][kind];
        if (!site || !FOODS[kind].onWing) continue;
        for (const q of HABITATS[scene].perches.filter((p) => kinds.includes(p.kind))) {
          const dx = Math.max(site.x[0] - q.x, q.x - site.x[1], 0), dy = Math.max(Math.abs(q.y - site.y) - (site.spread ?? 3), 0);
          if (Math.hypot(dx, dy) < 2) over.push(`${cls.taxon.common}: ${kind} at the ${q.kind} at ${q.x}, ${q.y} (${scene})`);
        }
      }
    }
    expect(over).toEqual([]);
  });

  it('a flycatcher or a Yellow-rumped Warbler faces the insects while it sits waiting between flights', () => {
    for (const species of ['Olive-sided Flycatcher', 'Western Wood-Pewee', 'Say’s Phoebe', 'Yellow-rumped Warbler']) {
      let [facing, sitting] = [0, 0];
      for (const seed of SEEDS) {
        const { rows } = traceBehavior(species, 'yard', 'forage', seed);
        rows.forEach((r, i) => {
          // Where it takes its next insect; the sitting before the last flight home has none.
          const next = rows.slice(i).find((q, k, rest) => k && q.carry && !rest[k - 1].carry);
          if (r.state === 'air' || !next) return;
          sitting++;
          if ((next.bill[0] - r.x) * r.facing > 0) facing++;
        });
      }
      expect(sitting, `${species} sits between flights`).toBeGreaterThan(60);
      expect(facing / sitting, `${species}: share of its time on the perch`).toBeGreaterThan(0.75);
    }
  });

  it('a Barred Owl sways its head from side to side, the body still', () => {
    for (const seed of SEEDS) {
      const { rows, size } = traceBehavior('Barred Owl', 'yard', 'headSwivel', seed);
      const sway = rows.filter((r) => r.headThrust !== 0);
      const xs = sway.map((r) => r.bill[0] - r.x);
      expect(Math.max(...xs) - Math.min(...xs), 'side to side').toBeGreaterThan(0.08 * size);
      expect(new Set(sway.map((r) => `${r.x} ${r.y} ${r.pitch}`)).size, 'the body still').toBe(1);
    }
  });

  it('Short-eared Owls share one field, each taking a vole of its own', () => {
    for (const seed of SEEDS) {
      const { birds, size } = traceBehavior('Short-eared Owl', 'yard', 'feedTogether', seed);
      expect(birds.length, 'owls over the field (3 to 6 [BOS])').toBeGreaterThanOrEqual(3);
      expect(birds.filter((b) => b.rows.some((r) => r.carry === 'vole')).length, 'that catch one').toBe(birds.length);
      // Never two that read as one: on the ground at the same time for a second, a quarter of a length apart or less.
      const close = birds.flatMap((a, i) => birds.slice(i + 1).map((b) => a.rows.filter((r, k) => r.state === 'ground' && b.rows[k]?.state === 'ground' && Math.abs(b.rows[k].x - r.x) < MIN_GAP * size).length));
      expect(Math.max(...close) / 30, 'seconds two stand on one spot').toBeLessThan(1);
    }
  });
});

describe('Thrushes (research/birds/turdidae.md)', () => {
  it('a Varied Thrush hops back as it throws the leaves, and stands still before it searches the spot', () => {
    for (const seed of SEEDS) {
      const { rows, size } = traceBehavior('Varied Thrush', 'yard', 'forage', seed);
      // Each throw: the frame its leaves fly, and where it is a quarter of a second on.
      const throws = rows.flatMap((r, i) => (i && r.leaves.length && !rows[i - 1].leaves.length ? [i] : []));
      expect(throws.length, 'throws').toBeGreaterThanOrEqual(3);
      const back = throws.map((i) => (rows[i].x - rows[i + 8].x) * rows[i].facing);
      // At the end of the land or of its room it has less to hop back into.
      expect(back.filter((d) => d > 0.35 * size).length, 'hops back with the throw').toBeGreaterThanOrEqual(throws.length - 1);
      const still = throws.filter((i) => rows.slice(i + 9, i + 18).every((r) => Math.abs(r.x - rows[i + 9].x) < 0.05));
      expect(still.length, 'then stands still').toBe(throws.length);
    }
  });

  it('a Hermit Thrush pats the leaves with one foot for one to three seconds, the tail down as the foot goes up', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Hermit Thrush', 'yard', 'patLeaves', seed);
      const pat = rows.filter((r) => r.kick < -0.15 && r.state === 'ground');
      expect(pat.length / 30 / 3, 'seconds in each of the three places').toBeGreaterThan(0.9);
      expect(pat.length / 30 / 3).toBeLessThan(3);
      expect(Math.max(...pat.map((r) => r.tailAngle)) - Math.min(...pat.map((r) => r.tailAngle)), 'the tail moves with it').toBeGreaterThan(0.15);
      expect(rows.some((r) => r.carry), 'takes what it stirred up').toBe(true);
    }
  });

  it('a Swainson’s Thrush feeds on the ground and in the trees', () => {
    const where = Array.from({ length: 12 }, (_, i) => traceBehavior('Swainson’s Thrush', 'yard', 'forage', i + 1).rows.find((r) => r.carry)!.y);
    expect(where.filter((y) => y > 3).length, 'in the trees').toBeGreaterThan(2);
    expect(where.filter((y) => y < 1).length, 'on the ground').toBeGreaterThan(2);
  });

  it('a Townsend’s Solitaire watches from a treetop, drives off the robin, and only then feeds', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Townsend’s Solitaire', 'yard', 'forage', seed);
      const came = rows.findIndex((r) => r.others.length > 0);
      expect(rows[came].y, 'on its lookout').toBeGreaterThan(30);
      const gone = rows.findIndex((r, i) => i > came && r.others.every(([x]) => x > 100) && rows[i - 1].others.some(([x]) => x <= 100));
      expect(gone, 'the robin leaves').toBeGreaterThan(came);
      expect(rows.findIndex((r) => r.carry === 'berry'), 'then feeds').toBeGreaterThan(gone);
    }
  });

  it('a Western Bluebird mostly drops without a hover, sometimes hovers first', () => {
    const low = Array.from({ length: 40 }, (_, i) => {
      const { rows } = traceBehavior('Western Bluebird', 'yard', 'forage', i + 1);
      const took = rows.findIndex((r) => r.carry);
      // A hover: a second in the air without getting anywhere.
      return rows.slice(0, took).filter((r, k) => r.state === 'air' && rows[k + 15]?.state === 'air' && Math.hypot(rows[k + 15].x - r.x, rows[k + 15].y - r.y) < 1).length > 10;
    });
    const share = low.filter(Boolean).length / low.length;
    expect(share).toBeGreaterThan(0.05);
    expect(share).toBeLessThan(0.5);
  });

  it('bluebird and Varied Thrush flocks all get berries', () => {
    for (const species of ['Western Bluebird', 'Varied Thrush']) {
      const fed = SEEDS.flatMap((seed) => traceBehavior(species, 'yard', 'feedTogether', seed).birds.map((b) => b.rows.some((r) => r.carry === 'berry')));
      expect(fed.filter(Boolean).length / fed.length, species).toBeGreaterThan(0.85);
    }
  });
});

describe('Trunks and twigs (research/birds/sittidae.md, troglodytidae.md, paridae.md, picidae.md)', () => {
  it('a Red-breasted Nuthatch goes up, down head first, and round the trunk in every run', () => {
    for (const seed of Array.from({ length: 12 }, (_, i) => i + 1)) {
      const { rows } = traceBehavior('Red-breasted Nuthatch', 'yard', 'forage', seed);
      const on = rows.map((r, i) => ({ ...r, dy: i ? r.y - rows[i - 1].y : 0 })).filter((r) => Math.abs(Math.abs(r.rotation) - Math.PI / 2) < 0.01);
      const headUp = (r: (typeof on)[number]) => r.facing === (r.rotation < 0 ? -1 : 1);
      const moving = on.filter((r) => Math.abs(r.dy) > 0.05);
      expect(moving.some((r) => r.dy > 0), 'up').toBe(true);
      expect(moving.some((r) => r.dy < 0), 'down').toBe(true);
      expect(moving.filter((r) => r.dy > 0 === headUp(r)).length / moving.length, 'head first either way').toBeGreaterThan(0.95);
      expect(new Set(on.map((r) => Math.sign(r.rotation))).size, 'both sides of the trunk').toBe(2);
      // It turns end for end over several frames, never at full length from one to the next.
      const flips = on.filter((r, i) => i && headUp(r) !== headUp(on[i - 1]) && r.t - on[i - 1].t < 0.05);
      expect(flips.length, 'turns').toBeGreaterThan(0);
      expect(Math.min(...flips.map((r) => r.yaw)), 'end-on as it turns').toBeGreaterThan(1);
    }
  });

  it('a Pacific Wren bobs its whole body several times, turning about, its tail cocked throughout', () => {
    for (const seed of SEEDS) {
      const rows = traceBehavior('Pacific Wren', 'yard', 'bob', seed).rows.filter((r) => r.state === 'perch');
      const down = rows.filter((r, i) => i && r.crouch > 0.3 && rows[i - 1].crouch <= 0.3).length;
      expect(down, 'bobs').toBeGreaterThanOrEqual(8);
      expect(new Set(rows.map((r) => r.facing)).size, 'turns from side to side').toBe(2);
      const first = rows.findIndex((r) => r.crouch > 0.3);
      expect(Math.min(...rows.slice(first).map((r) => r.tailAngle)), 'tail cocked').toBeGreaterThan(0.9);
    }
  });

  it('a Pacific Wren shakes all over as it sings, its tail up, for five to ten seconds', () => {
    for (const seed of SEEDS) {
      const song = traceBehavior('Pacific Wren', 'yard', 'sing', seed).rows.filter((r) => Math.abs(r.shake) > 0.02);
      expect(song[song.length - 1].t - song[0].t).toBeGreaterThan(5);
      expect(song[song.length - 1].t - song[0].t).toBeLessThan(11);
      expect(Math.min(...song.map((r) => r.tailAngle)), 'tail up').toBeGreaterThan(1);
    }
  });

  it('a Black-capped Chickadee throws its head back to whistle', () => {
    for (const seed of SEEDS) {
      const notes = traceBehavior('Black-capped Chickadee', 'yard', 'feeBee', seed).rows.filter((r) => r.beakOpen > 0.6);
      expect(Math.min(...notes.map((r) => r.head))).toBeGreaterThan(0.6);
    }
  });

  it('a Hairy Woodpecker hammers longer at each stop than a Downy', () => {
    const taps = (species: string) => {
      const n = SEEDS.flatMap((seed) => traceBehavior(species, 'yard', 'forage', seed).pecks.map((p) => p.n));
      return n.reduce((a, b) => a + b, 0) / n.length;
    };
    expect(taps('Hairy Woodpecker')).toBeGreaterThan(taps('Downy Woodpecker') + 1.5);
  });

  it('only male Downy, Hairy and Pileated Woodpeckers and flickers have their red marks', () => {
    const red = '#c4161c';
    for (const [species, mark] of [['Downy Woodpecker', 'nape'], ['Hairy Woodpecker', 'nape'], ['Pileated Woodpecker', 'mustache'], ['Northern Flicker', 'mustache']] as const) {
      const cls = SPECIES.find((c) => c.taxon.common === species)!;
      const bird = new cls(new World(HABITATS.yard));
      expect(bird.look[mark], `${species}, male`).toBe(red);
      expect(Object.hasOwn(cls.variants!, 'female') && { ...bird.look, ...cls.variants!.female }[mark], `${species}, female`).not.toBe(red);
    }
  });
});

describe('American Robin flock (research/birds/turdidae.md, "The flock")', () => {
  it('on the lawn they hunt out of step, in short runs, never two as one', () => {
    for (const seed of SEEDS) {
      const { birds, size } = traceBehavior('American Robin', 'yard', 'lawnTogether', seed);
      expect(birds.length).toBeGreaterThan(5);
      const takes = birds.map((b) => b.rows.findIndex((r) => r.carry));
      expect(takes.filter((t) => t >= 0).length / birds.length, 'catch something').toBeGreaterThan(0.8);
      expect(new Set(takes.map((t) => Math.round(t / 10))).size, 'different moments').toBeGreaterThan(birds.length / 2);
      // Once all have come: standing birds within MIN_GAP of each other, on the ground plane.
      const from = Math.max(...birds.map((b) => b.rows.findIndex((r, i) => i > 30 && r.state === 'ground' && b.rows.slice(i, i + 30).every((q) => q.state === 'ground'))));
      const n = Math.min(...birds.map((b) => b.rows.length));
      let close = 0, all = 0;
      for (let i = from + 30; i < n; i += 5) {
        const still = birds.map((b) => [b.rows[i], b.rows[i - 3]]).filter(([r, q]) => r.state === 'ground' && Math.abs(r.x - q.x) < 0.02).map(([r]) => r);
        for (const r of still) { all++; if (still.some((o) => o !== r && Math.hypot(o.x - r.x, o.depth - r.depth) < (MIN_GAP - 0.02) * size)) close++; }
      }
      expect(close / all, 'standing as one').toBeLessThan(0.03);
      // How far each goes on foot between its two hunts.
      const runs = birds.map((b) => { const xs = b.rows.slice(from + 30).filter((r) => r.state === 'ground').map((r) => r.x); return (Math.max(...xs) - Math.min(...xs)) / size; }).sort((p, q) => p - q);
      expect(runs[Math.floor(runs.length / 2)], 'run in body lengths').toBeGreaterThan(0.8);
    }
  });

  it('a flock takes berries perched and in the air', () => {
    const states = SEEDS.flatMap((seed) => traceBehavior('American Robin', 'yard', 'feedTogether', seed).birds.flatMap((b) => b.rows.filter((r, i) => i && r.carry === 'berry' && !b.rows[i - 1].carry).map((r) => r.state)));
    expect(states.filter((s) => s === 'air').length, 'in the air').toBeGreaterThan(2);
    expect(states.filter((s) => s === 'perch').length, 'perched').toBeGreaterThan(5);
  });
});

describe('Game birds (research/birds/phasianidae.md)', () => {
  it('a Ruffed Grouse drums about 45 beats in ten seconds, ever faster, up on a pole', () => {
    for (const seed of SEEDS) {
      const rows = traceBehavior('Ruffed Grouse', 'yard', 'drum', seed).rows.filter((r) => r.wings === 'open' && r.state === 'perch' && r.tailFan > 0.9);
      expect(rows[rows.length - 1].t - rows[0].t).toBeGreaterThan(8.5);
      expect(Math.min(...rows.map((r) => r.y))).toBeGreaterThan(4);
      const ups = rows.filter((r, i) => i && r.flap > 0 && rows[i - 1].flap <= 0).map((r) => r.t - rows[0].t);
      expect(ups.length).toBeGreaterThan(35);
      expect(ups.filter((t) => t > 6).length, 'most of them at the end').toBeGreaterThan(ups.length / 2);
    }
  });

  it('a Sooty Grouse gives six hoots high in the fir, by its trunk', () => {
    for (const seed of SEEDS) {
      const rows = traceBehavior('Sooty Grouse', 'yard', 'boom', seed).rows.filter((r) => r.state === 'perch' && r.neckExt > 1.05);
      expect(rows.filter((r, i) => i && r.neckExt > 1.4 && rows[i - 1].neckExt <= 1.4).length).toBe(6);
      expect(Math.abs(rows[0].x - 12)).toBeLessThan(5);
      expect(rows[0].y).toBeGreaterThan(15);
    }
  });

  it('grouse pluck berries from the branches and never scratch', () => {
    for (const bird of ['Ruffed Grouse', 'Sooty Grouse']) for (const seed of SEEDS) {
      const { rows } = traceBehavior(bird, 'yard', 'forage', seed);
      expect(rows.filter((r, i) => i && r.carry === 'berry' && !rows[i - 1].carry).length, bird).toBeGreaterThanOrEqual(2);
      expect(Math.max(...rows.map((r) => Math.abs(r.kick))), bird).toBe(0);
    }
  });

  it('a Chicken goes up to roost in three short flights, each higher', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Chicken', 'yard', 'roost', seed);
      const stops = rows.filter((r, i) => i && r.state === 'perch' && rows[i - 1].state !== 'perch').map((r) => r.y);
      expect(stops.length).toBe(3);
      expect(stops[0] < stops[1] && stops[1] < stops[2]).toBe(true);
    }
  });

  it('a cock pheasant crows from a raised spot; a hen never does', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Ring-necked Pheasant', 'yard', 'crow', seed);
      const crow = rows.find((r) => r.beakOpen === 1)!;
      expect(crow.y).toBeGreaterThan(4);
      const whirr = rows.find((r) => r.wings === 'open' && r.t > crow.t)!;
      expect(whirr.state).toBe('perch');
      expect(whirr.t - crow.t).toBeLessThan(1);
    }
    const hen = new (SPECIES.find((s) => s.taxon.common === 'Ring-necked Pheasant')!)(new World(HABITATS.yard), false, 'female');
    expect(hen.missing('crow')).toBe('a male');
  });

  it('on the fence, pheasants and chickens of a flock never share one spot', () => {
    for (const name of ['Ring-necked Pheasant', 'Chicken']) for (const seed of SEEDS) withRandom(seededRandom(seed), () => {
      const f = new Flock(new (SPECIES.find((s) => s.taxon.common === name)!)(new World(HABITATS.yard)));
      f.grow();
      for (let i = 0; i < 30 * 180; i++) {
        f.update(1 / 30);
        const up = f.birds.filter((b) => !b.airborne && b.pos.y > 2);
        for (const b of up) expect(up.some((o) => o !== b && Math.hypot(o.pos.x - b.pos.x, o.pos.y - b.pos.y) < 0.24 * b.size), `${name}, seed ${seed}, t=${(i / 30).toFixed(0)}`).toBe(false);
      }
    });
  });

  it('a pheasant flock is all of one sex', () => {
    for (const variant of ['adult', 'female'] as const) {
      const lead = new (SPECIES.find((s) => s.taxon.common === 'Ring-necked Pheasant')!)(new World(HABITATS.yard), false, variant);
      const flock = new Flock(lead);
      flock.grow();
      expect(flock.birds.length).toBeGreaterThan(3);
      expect(flock.birds.every((b) => b.variant === variant)).toBe(true);
    }
  });
});

describe('Crow family (research/birds/corvidae.md)', () => {
  it("a Steller's Jay flies off with its acorns and buries them one at a time, farther with other jays about", () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior("Steller's Jay", 'yard', 'cache', seed);
      const flight = rows.findIndex((r) => r.state === 'air' && r.carry);
      expect(flight, 'flies with them').toBeGreaterThan(0);
      const buried = rows.slice(flight).filter((r, i, a) => i && !r.carry && a[i - 1].carry).map((r) => r.x);
      expect(buried.length).toBe(3);
      expect(Math.min(Math.abs(buried[0] - buried[1]), Math.abs(buried[1] - buried[2])), 'each in its own place').toBeGreaterThan(1);
      // It covers each where it put it, without turning round.
      rows.forEach((r, i) => { if (i > flight && !r.carry && rows[i - 1].carry) for (const q of rows.slice(i, i + 30)) expect(q.facing).toBe(rows[i - 1].facing); });
    }
    // How far from the oak it flies, alone and among its flock.
    const Jay = SPECIES.find((s) => s.taxon.common === "Steller's Jay")!;
    const flown = (flocked: boolean) => Array.from({ length: 24 }, (_, seed) => withRandom(seededRandom(seed + 1), () => {
      const bird = new Jay(new World(HABITATS.yard));
      const f = new Flock(bird);
      if (flocked) { f.grow(); f.moveTo(75); }
      bird.perform('cache');
      let from: number | null = null;
      for (let i = 0; i < 30 * 30 && bird.current === 'cache'; i++) {
        if (flocked) f.update(1 / 30); else { bird.world.step(1 / 30); bird.update(1 / 30); }
        if (bird.airborne && bird.pose.carry) from ??= bird.pos.x;
        else if (from !== null) return Math.abs(bird.pos.x - from);
      }
      return null;
    })).filter((d): d is number => d !== null).sort((a, b) => a - b);
    const [alone, among] = [flown(false), flown(true)];
    expect(among.length, 'runs in a flock with acorns').toBeGreaterThan(5);
    expect(among[Math.floor(among.length / 2)], 'farther among others').toBeGreaterThan(alone[Math.floor(alone.length / 2)] * 1.3);
  });

  it('a scolding jay has its crest straight up, and nearly flat while it feeds', () => {
    for (const seed of SEEDS) {
      expect(Math.max(...traceBehavior("Steller's Jay", 'yard', 'crestDisplay', seed).rows.map((r) => r.crest))).toBe(1);
      expect(Math.max(...traceBehavior("Steller's Jay", 'yard', 'forage', seed).rows.map((r) => r.crest))).toBeLessThan(0.4);
    }
  });

  it('a raven rolls onto its back two or three times in a row, wings closed, dropping each time', () => {
    let most = 0;
    for (const seed of SEEDS) for (const scene of ['yard', 'beach'] as const) {
      const { rows } = traceBehavior('Common Raven', scene, 'barrelRoll', seed);
      const starts = rows.map((r, i) => (i && r.roll > 3 && rows[i - 1].roll <= 3 ? i : 0)).filter(Boolean);
      expect(starts.length).toBeGreaterThanOrEqual(2);
      most = Math.max(most, starts.length);
      for (const i of starts) {
        expect(rows[i].wings).toBe('folded');
        expect(rows[i + 15].y).toBeLessThan(rows[i].y);
      }
      for (let k = 1; k < starts.length; k++) expect(rows[starts[k]].t - rows[starts[k - 1]].t).toBeGreaterThan(1.5);
    }
    expect(most, 'three in some runs').toBe(3);
  });
});

describe('Three singles', () => {
  it("an Anna's Hummingbird sings in a hover, dives with its wings closed and fans its tail only for an instant", () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior("Anna's Hummingbird", 'yard', 'diveDisplay', seed);
      const fast = rows.filter((r, i) => i && r.state === 'air' && rows[i - 1].y - r.y > 1.2);
      expect(fast.length).toBeGreaterThan(4);
      expect(fast.filter((r) => r.wings === 'folded').length / fast.length, 'wings closed on the way down').toBeGreaterThan(0.5);
      const fans = rows.filter((r) => r.tailFan > 0.5).length;
      expect(fans / 30 / 2, 'seconds a dive').toBeLessThan(0.35);
      expect(rows.some((r, i) => r.speech?.startsWith('♪') && r.state === 'air' && i > 0 && r.beakOpen !== rows[i - 1].beakOpen), 'sings').toBe(true);
    }
  });

  it('a Eurasian Collared-Dove coos at least six times in a row without a bow', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Eurasian Collared-Dove', 'yard', 'perchCoo', seed);
      const from = rows.findIndex((r) => r.speech);
      const song = rows.slice(from);
      expect(song.filter((r, i) => r.beakOpen > 0.2 && song[i - 1]?.beakOpen <= 0.2).length).toBeGreaterThanOrEqual(6);
      const pitch = song.map((r) => r.pitch);
      expect(Math.max(...pitch) - Math.min(...pitch), 'no bow').toBeLessThan(0.15);
      expect(Math.max(...song.map((r) => r.tailFan))).toBe(0);
    }
  });

  it('a Great Blue Heron turns its fish head first before it goes down', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Great Blue Heron', 'beach', 'forage', seed);
      const held = rows.filter((r) => r.carry);
      expect(Math.max(...held.map((r) => r.carryTurn))).toBeGreaterThan(1.4);
      expect(rows.some((r) => r.beakOpen > 0.3 && r.carry)).toBe(true);
    }
  });
});

describe('Osprey and Mourning Dove: male and female', () => {
  const look = (name: string, variant: Variant) => new (SPECIES.find((s) => s.taxon.common === name)!)(new World(HABITATS.yard), true, variant).look;
  it('the female Osprey has the necklace, the male a clean breast', () => {
    expect([!!look('Osprey', 'female').band, !!look('Osprey', 'adult').band]).toEqual([true, false]);
  });
  it('the male Mourning Dove has the blue-gray crown and the pink breast, and a flock has both', () => {
    expect([!!look('Mourning Dove', 'adult').cap, !!look('Mourning Dove', 'female').cap]).toEqual([true, false]);
    const f = new Flock(new (SPECIES.find((s) => s.taxon.common === 'Mourning Dove')!)(new World(HABITATS.yard)));
    f.grow();
    expect(new Set(f.birds.map((b) => b.variant)).size).toBe(2);
  });
  it('only the male Mourning Dove is offered the display flight', () => {
    const keys = (v: Variant) => new (SPECIES.find((s) => s.taxon.common === 'Mourning Dove')!)(new World(HABITATS.yard), true, v).autoOptions().map((o) => o.key);
    expect([keys('adult').includes('displayFlight'), keys('female').includes('displayFlight')]).toEqual([true, false]);
  });
});

describe('Common Nighthawk flock', () => {
  it('works slowly into the wind and comes back fast', () => {
    for (const seed of SEEDS) {
      const { rows } = traceBehavior('Common Nighthawk', 'yard', 'gatherAtDusk', seed);
      const pace = (dir: number) => {
        const v = rows.flatMap((r, i) => (i && r.state === 'air' && rows[i - 1].y > 28 && Math.sign(r.x - rows[i - 1].x) === dir ? [Math.abs(r.x - rows[i - 1].x)] : []));
        return v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
      };
      expect(pace(1) / pace(-1), 'downwind over upwind').toBeGreaterThan(1.3);
    }
  });
});

describe('A male-only behavior picked while a flock is on', () => {
  it('is done by a male, the nearest to the middle', () => {
    for (let seed = 1; seed <= 20; seed++)
      withRandom(seededRandom(seed), () => {
        const f = new Flock(new (SPECIES.find((s) => s.taxon.common === 'Mourning Dove')!)(new World(HABITATS.yard)));
        f.grow();
        expect(f.solo('displayFlight').variant, `seed ${seed}`).not.toBe('female');
      });
  });
  it('a hummingbird display is not offered for a female', () => {
    for (const name of ["Anna's Hummingbird", 'Rufous Hummingbird']) {
      const her = new (SPECIES.find((s) => s.taxon.common === name)!)(new World(HABITATS.yard), true, 'female');
      expect(her.autoOptions().filter((o) => o.key === 'diveDisplay' || o.key === 'shuttle'), name).toEqual([]);
    }
  });
});
