/**
 * Draws the food on show, the animal a bird is hunting, and the occasional peek of a small animal.
 * Expects a y-up context in stage units.
 * drawFoodBack goes under the bird. drawFoodFront goes over it: the cover that hides carrion.
 */
import { FOODS, GALL_TOP, GRASS_DEPTH, lookOf, REEF, reefTop, SEED_ROWS, STAND, STONES, WELL, type FoodKind } from '../birds/core/food';
import { TAU } from '../birds/core/Bird';
import { drawBigInsect } from './drawBird';
import { disc, dot, oval } from './shapes';
import { still } from './still';
import { flockSpots, peekSpot, STAGE, type FoodPatch, type Peek, type World } from '../birds/core/World';

type Ctx = CanvasRenderingContext2D;

type Draw = (ctx: Ctx, f: FoodPatch, world: World) => void;

/**
 * How each food looks while it is on show. Keyed by every food, so a new one can't be forgotten.
 * Small animals that keep out of sight draw nothing here; they show in a peek, or as PREY while a bird hunts them.
 */
const BACK: Partial<Record<FoodKind, Draw>> = {
  berries: (ctx, f) => units(ctx, f, (r) => disc(ctx, '#b3263a', 0.36 * r)),
  acorns: (ctx, f) => units(ctx, f, (r) => acorn(ctx, r)),
  // One a bird has taken a seed out of stays on the tree, its scales spread.
  cones(ctx, f) {
    for (const u of f.units) cone(ctx, u.x, u.y, u.gone);
  },
  sap(ctx, f) {
    // Each well a small dark rectangle, wider than tall; sap beads at its foot until a bird has licked it.
    for (const u of f.units) {
      ctx.fillStyle = '#2a1c12';
      ctx.fillRect(u.x - WELL.w / 2, u.y - WELL.h / 2, WELL.w, WELL.h);
      if (!u.gone) {
        ctx.save();
        ctx.translate(u.x, u.y - WELL.h / 2);
        disc(ctx, '#e0a43a', 0.07);
        ctx.restore();
      }
    }
  },
  seedHeads(ctx, f) {
    // Thistle and dock gone to seed: the stalks stay, the heads get eaten.
    ctx.strokeStyle = '#8a7a4a';
    ctx.lineWidth = 0.16;
    for (const u of f.units) line(ctx, u.x + 0.3, 0, u.x, u.y);
    // A head a bird has picked at keeps its base, so a bird perched on it still has something under its feet.
    for (const u of f.units)
      if (u.gone) {
        ctx.fillStyle = '#b49a5e';
        dot(ctx, u.x, u.y, 0.32);
      }
    units(ctx, f, (r) => {
      disc(ctx, '#b49a5e', 0.5 * r);
      disc(ctx, '#e6dcc0', 0.28 * r);
    });
  },
  galls(ctx, f) {
    // Dead goldenrod stalks, each with a round gall part way up; one a bird has opened shows its hole.
    for (const u of f.units) {
      ctx.strokeStyle = '#8a7a4a';
      ctx.lineWidth = 0.18;
      line(ctx, u.x + 0.15, 0, u.x, u.y + GALL_TOP);
      ctx.save();
      ctx.translate(u.x, u.y + GALL_TOP);
      oval(ctx, '#b49a5e', 0.3, 0.7);
      ctx.restore();
      ctx.save();
      ctx.translate(u.x, u.y);
      oval(ctx, '#9c8350', 0.5, 0.55);
      if (u.gone) disc(ctx, '#3b2a1e', 0.2);
      ctx.restore();
    }
  },
  fallenSeed: seedRows,
  lawnSeed: seedRows,
  // The flowers themselves are the nectar.
  grass(ctx, f, world) {
    // Dune grass on the beach. The yard's lawn is already grass.
    if (world.habitat.ground !== 'sand') return;
    tufts(ctx, f.site.x[0], f.site.x[1], '#8fa65a', 3.2);
    // Short grass in rows on toward the viewer, as deep as a flock grazes, each row set over from the one behind.
    const rows = 5;
    for (let i = 1; i <= rows; i++) {
      ctx.save();
      ctx.translate((i % 2) * 0.35, (-GRASS_DEPTH * i) / rows);
      tufts(ctx, f.site.x[0], f.site.x[1], '#8fa65a', 1.2, 0.7);
      ctx.restore();
    }
  },
  eelgrass(ctx, f, world) {
    ctx.strokeStyle = '#3f7a4a';
    ctx.lineWidth = 0.22;
    for (let x = f.site.x[0] + 0.5; x < f.site.x[1]; x += 1.1) {
      const y0 = world.floorY(x);
      const sway = Math.sin(world.time * 1.3 + x) * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + sway, y0 + 0.9, x + sway * 1.6, Math.min(-0.15, y0 + 1.8));
      ctx.stroke();
    }
  },
  ants(ctx, f, world) {
    // An anthill in the lawn; on the beach they live in the drift log.
    if (world.habitat.ground === 'sand') return;
    ctx.fillStyle = '#9a7650';
    ctx.beginPath();
    ctx.ellipse((f.site.x[0] + f.site.x[1]) / 2, 0, 1.4, 0.8, 0, 0, Math.PI);
    ctx.fill();
  },
  swarm(ctx, f, world) {
    // The cloud fills the site exactly, so a bird hawking anywhere in the site is in the swarm.
    const mid = (f.site.x[0] + f.site.x[1]) / 2;
    const wide = (f.site.x[1] - f.site.x[0]) / 2 - 0.6;
    const tall = (f.site.spread ?? 3) - 0.4;
    ctx.fillStyle = 'rgba(40,40,40,0.55)';
    const n = Math.round((wide / 4.4) * 9);
    for (let i = 0; i < n; i++) {
      const x = mid + Math.sin(world.time * 0.7 + i * 2.1) * wide + Math.sin(world.time * 3.1 + i) * 0.6;
      const y = f.site.y + Math.cos(world.time * 0.9 + i * 1.7) * tall + Math.sin(world.time * 4 + i * 3) * 0.4;
      dot(ctx, x, y, 0.09);
    }
  },
  clams: (ctx, f) => units(ctx, f, (r) => oval(ctx, '#7d6c4c', 0.16 * r, 0.07 * r)),
  mussels(ctx, f) {
    // One a bird has opened lies where it was, empty: the two valves splayed apart, pale inside (research/birds/haematopodidae.md).
    for (const u of f.units) {
      ctx.save();
      ctx.translate(u.x, u.y);
      if (!u.gone) oval(ctx, '#27303d', 0.42, 0.24);
      else
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.rotate(side * 0.5);
          oval(ctx, '#27303d', 0.42, 0.13, side * 0.3, 0.08);
          oval(ctx, '#c9d2dc', 0.32, 0.07, side * 0.3, 0.1);
          ctx.restore();
        }
      ctx.restore();
    }
  },
  mud(ctx, f, world) {
    // A soft dark layer along the bottom, thinning out at either end, with pale-ended red larvae and seeds in it.
    const [lo, hi] = [f.site.x[0] - 2, f.site.x[1] + 2];
    ctx.fillStyle = '#5d5140';
    ctx.beginPath();
    ctx.moveTo(lo, world.floorY(lo));
    ctx.quadraticCurveTo(lo + 1, world.floorY(lo + 1) + 0.35, lo + 3, world.floorY(lo + 3) + 0.25);
    ctx.lineTo(hi - 3, world.floorY(hi - 3) + 0.25);
    ctx.quadraticCurveTo(hi - 1, world.floorY(hi - 1) + 0.3, hi, world.floorY(hi));
    ctx.lineTo(hi, world.floorY(hi) - 0.9);
    ctx.lineTo(lo + 1, world.floorY(lo + 1) - 0.9);
    ctx.closePath();
    ctx.fill();
    for (const u of f.units) {
      if (u.gone) continue;
      if (u.item === 'seed') {
        ctx.save();
        ctx.translate(u.x, u.y);
        oval(ctx, '#d9c48a', 0.2, 0.13);
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = '#d0563c';
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      ctx.moveTo(u.x - 0.32, u.y);
      ctx.quadraticCurveTo(u.x - 0.1, u.y + 0.3, u.x + 0.05, u.y);
      ctx.quadraticCurveTo(u.x + 0.2, u.y - 0.25, u.x + 0.35, u.y + 0.08);
      ctx.stroke();
    }
  },
  // The mussel bed on the bottom of the shallows, for the diving ducks.
  shellfish: (ctx, f) =>
    units(ctx, f, (r) => {
      oval(ctx, '#27303d', 0.4 * r, 0.22 * r);
      oval(ctx, '#3a4558', 0.3 * r, 0.14 * r, 0.6, 0.1);
    }),
  reef(ctx, f, world) {
    still(ctx, 'reef', { x: [REEF[0].x - REEF[0].r - 0.5, 96], y: [STAGE.bottom, 2.5] }, (c) => reefRock(c, world));
    ctx.lineCap = 'round';
    for (let x = REEF[0].x - 1.6, i = 0; x < 94; x += 0.45, i++) {
      const top = reefTop(x);
      // Weed hanging below the barnacles and standing on the low boulders.
      if (top < -3) continue;
      const y = Math.min(top, 0.45);
      const low = x < 71.7 && top < -0.7;
      ctx.strokeStyle = low ? (i % 2 ? '#8fae3e' : '#a99a3c') : i % 2 ? '#5d6b2e' : '#7a7434';
      ctx.lineWidth = low ? 0.3 : 0.2;
      const sway = 0.35 * Math.sin(world.time * 1.4 + x);
      ctx.beginPath();
      ctx.moveTo(x, y);
      // Short tufts on the boulders, hanging over their edges, so the rock shows below.
      if (low) ctx.quadraticCurveTo(x + sway * 0.5, y + 0.35, x + sway, y - 0.45);
      else ctx.quadraticCurveTo(x + 0.15, y - 0.5, x + (y < 0 ? sway : 0.1), y - 0.9 - (i % 3) * 0.25);
      ctx.stroke();
    }
    for (const u of f.units) {
      if (u.gone) continue;
      ctx.save();
      ctx.translate(u.x, u.y);
      if (u.item === 'crab') {
        ctx.translate(0, -0.25);
        ctx.scale(1.3, 1.3);
        crab(ctx, 0);
      } else if (u.item === 'snail') {
        disc(ctx, '#a58d68', 0.27);
        disc(ctx, '#d6c39c', 0.13, 0.05, 0.02);
      } else {
        oval(ctx, '#1b2233', 0.42, 0.22);
        oval(ctx, '#46536b', 0.28, 0.1, 0.05, 0.05);
      }
      ctx.restore();
    }
  },
  wrack(ctx, f) {
    // A line of kelp and eelgrass left by the tide.
    ctx.lineWidth = 0.28;
    for (let x = f.site.x[0], i = 0; x < f.site.x[1]; x += 0.8, i++) {
      ctx.strokeStyle = ['#5a5a2a', '#6b6a33', '#4a4f2a'][i % 3];
      ctx.beginPath();
      ctx.moveTo(x, 0.1);
      ctx.quadraticCurveTo(x + 0.5, 0.45 + (i % 2) * 0.2, x + 1.2, 0.1);
      ctx.stroke();
    }
  },
  plankton(ctx, f) {
    // A cloudy, greenish slick at the surface, flecked with the tiny animals in it.
    const [x0, x1] = f.site.x;
    ctx.fillStyle = 'rgba(196, 222, 170, 0.6)';
    ctx.fillRect(x0, -0.6, x1 - x0, 0.6);
    ctx.fillStyle = 'rgba(120, 140, 90, 0.8)';
    for (let x = x0 + 0.3, i = 0; x < x1; x += 0.7, i++) ctx.fillRect(x, -0.12 - ((i * 7) % 5) * 0.1, 0.14, 0.14);
  },
  flock: drawFlock,
  carrion(ctx, f) {
    // A dull, shapeless mound. The cover drawn over the bird hides most of it.
    ctx.fillStyle = '#6e5a48';
    ctx.beginPath();
    ctx.ellipse((f.site.x[0] + f.site.x[1]) / 2, 0, 1.6, 0.7, 0, 0, Math.PI);
    ctx.fill();
  },
  stemBugs(ctx, f) {
    // The shaded back of the stand, and the cattail stalks a bird comes up to the top of.
    const [lo, hi] = STAND.x;
    tufts(ctx, lo, hi, '#3f6b35', STAND.h, 0.3, 0.4);
    // A leaf arching over to each place an insect sits.
    ctx.strokeStyle = '#6f9446';
    ctx.lineWidth = 0.32;
    for (const u of f.units) {
      ctx.beginPath();
      ctx.moveTo(u.x + 1, 0);
      ctx.quadraticCurveTo(u.x + 1, u.y * 1.1, u.x - 0.5, u.y - 0.15);
      ctx.stroke();
    }
    for (const s of STAND.stalks) {
      ctx.strokeStyle = '#7d7a45';
      ctx.lineWidth = 0.24;
      line(ctx, s.x + 0.3, 0, s.x, s.y);
      ctx.save();
      ctx.translate(s.x + 0.05, s.y - 1.7);
      oval(ctx, '#6e4524', 0.38, 1.1);
      ctx.restore();
    }
  },
  // Dune grass on the beach; the yard's lawn is already grass.
  voles: (ctx, f, world) => BACK.grass!(ctx, f, world),
};

/** The rock of the reef (REEF, STONES), without the weed that sways on it or what lives there. */
function reefRock(ctx: Ctx, world: World) {
  // The ledge and in front of it the two boulders, their feet in the sand: dry and pale on top, dark with weed and wet up to the high waves,
  // and under water a pile of stones with black gaps between them. The boulders are pale, so a head down among
  // their weed shows against them.
  for (const o of [...REEF.slice(2), ...REEF.slice(0, 2)]) {
    const path = (top: number, bottom = -Infinity) => {
      ctx.beginPath();
      const y = (x: number) => Math.max(world.floorY(x), o.foot + (o.top - o.foot) * Math.sqrt(Math.max(0, 1 - ((x - o.x) / o.r) ** 2)));
      for (let i = 0; i <= 40; i++) ctx.lineTo(o.x - o.r + (i * o.r) / 20, Math.min(top, y(o.x - o.r + (i * o.r) / 20)));
      for (let i = 40; i >= 0; i--) ctx.lineTo(o.x - o.r + (i * o.r) / 20, Math.max(bottom, world.floorY(o.x - o.r + (i * o.r) / 20) - 0.2));
    };
    const fill = (color: string, top = Infinity) => {
      ctx.fillStyle = color;
      path(top);
      ctx.fill();
    };
    if (o.top < 0) {
      fill('#ddd6c4');
      ctx.strokeStyle = '#3c3a35';
      ctx.lineWidth = 0.16;
      ctx.stroke();
      continue;
    }
    fill('#8b8d8f');
    fill('#565c55', 0.75);
    fill('#14181a', -0.75);
    ctx.save();
    path(-0.5);
    ctx.clip();
    for (const [i, s] of STONES.entries()) {
      ctx.fillStyle = ['#4a4e48', '#444842', '#525148'][i % 3];
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = ['#6c6f66', '#62665e', '#747164'][i % 3];
      ctx.beginPath();
      ctx.ellipse(s.x - 0.05, s.y + 0.14, s.rx * 0.78, s.ry * 0.6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  // Barnacles along the top of the wet band.
  ctx.fillStyle = '#d5d3c8';
  for (let x = REEF[0].x - 1.6, i = 0; x < 94; x += 0.45, i++) if (reefTop(x) > 0.7) dot(ctx, x, 0.72 + ((i * 3) % 4) * 0.08, 0.09);
}

export function drawFoodBack(ctx: Ctx, world: World) {
  for (const f of world.food) (BACK[f.kind] ?? BACK[lookOf(f.kind)])?.(ctx, f, world);
  for (const q of [world.prey, ...world.chased]) {
    const prey = q && PREY[lookOf(q.kind)];
    if (!q || !prey) continue;
    ctx.save();
    ctx.translate(q.x, q.y - (q.depth ?? 0));
    if (q.scale) ctx.scale(q.scale, q.scale);
    // The same insect the bird will hold in its bill.
    if (q.by?.look.bigInsects && FOODS[q.kind].item === 'insect') drawBigInsect(ctx, q.by.size);
    else prey(ctx, world.time, world, q.facing);
    ctx.restore();
  }
  const p = world.peek;
  const draw = p && PEEKS[lookOf(p.kind)];
  if (p && draw) {
    const t = p.t / p.seconds;
    ctx.save();
    ctx.globalAlpha = p.held ? 1 : Math.min(1, Math.sin(Math.PI * t) * 2.5);
    draw(ctx, p, t, world);
    ctx.restore();
  }
}

/** Three small birds feeding in the bush (on the beach, at the tideline). A hunter flushes them; they come back later. */
function drawFlock(ctx: Ctx, f: FoodPatch, world: World) {
  const sand = world.habitat.ground === 'sand';
  const [lo, hi] = f.site.x;
  // 0 while settled; climbs to 1 as they burst away, and falls back to 0 as they drift in again.
  const away = f.away;
  if (away >= 1) return;
  if (f.side) {
    for (const q of flockSpots(f)) smallBird(ctx, q.x, q.y, q.face, sand, q.flying);
    return;
  }
  ctx.save();
  ctx.globalAlpha = 1 - away;
  for (const [dx, dy, face] of [[0.15, 0.2, 1], [0.5, 0.55, -1], [0.85, 0.3, 1]] as const) {
    const x = lo + dx * (hi - lo) + (dx - 0.5) * 30 * away;
    const y = f.site.y * dy + (sand ? 0 : 1.5) + 18 * away * (0.6 + dy);
    smallBird(ctx, x, y, away > 0 ? (dx < 0.5 ? -1 : 1) : face, sand, away > 0);
  }
  ctx.restore();
}

export function drawFoodFront(ctx: Ctx, world: World) {
  if (world.food.some((f) => f.kind === 'stemBugs')) {
    // The near side of the stand, over a bird in it: it shows only between the blades.
    const [lo, hi] = STAND.x;
    tufts(ctx, lo - 0.4, hi + 0.2, '#55853f', STAND.h, 0.62, 0.36);
    tufts(ctx, lo - 0.1, hi + 0.4, '#7a9a4c', STAND.h * 0.85, 0.83, 0.3);
  }
  const carrion = world.food.find((f) => f.kind === 'carrion');
  if (!carrion) return;
  const [lo, hi] = carrion.site.x;
  if (world.habitat.ground === 'sand') {
    // Heaped kelp.
    ctx.fillStyle = '#4f5326';
    ctx.beginPath();
    ctx.ellipse((lo + hi) / 2, 0, 2.6, 1.1, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#6b6a33';
    ctx.lineWidth = 0.3;
    for (let i = 0; i < 6; i++) line(ctx, lo - 0.6 + i * 0.9, 0.2, lo + i * 0.9, 1.1 - (i % 2) * 0.3);
  } else tufts(ctx, lo - 0.8, hi + 0.8, '#5c8a45', 2.2, 0.32);
}

/** A grass tussock: blades fanning up from the ground. */
function tufts(ctx: Ctx, lo: number, hi: number, color: string, height: number, step = 0.45, width = 0.16) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (let x = lo, i = 0; x < hi; x += step, i++) {
    const h = height * (0.55 + ((i * 7) % 5) * 0.1);
    const lean = (((i * 3) % 5) - 2) * 0.25;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + lean * 0.3, h * 0.6, x + lean, h);
    ctx.stroke();
  }
}

/** Each piece of a patch still there. */
function units(ctx: Ctx, f: FoodPatch, draw: (r: number) => void) {
  for (const u of f.units) {
    if (u.gone) continue;
    ctx.save();
    ctx.translate(u.x, u.y);
    draw(1);
    ctx.restore();
  }
}

/**
 * Grass and weed seed on the ground, caught in dead leaves and broken stems, thicker here and thinner there
 * (research/birds/seeds.md). The seeds birds take lie in three rows as deep as a flock feeds (SEED_ROWS, Bird.depth),
 * and one taken goes only from the row nearest the bird. The rest are scattered over the whole patch, as many at one end
 * as at the other, and stay, so a feeding flock always has seed under it.
 */
function seedRows(ctx: Ctx, f: FoodPatch, world: World) {
  const sand = world.habitat.ground === 'sand';
  const colors = seedColors(sand);
  const [a, b] = f.site.x;
  still(ctx, `${f.kind} ${world.habitat.id}`, { x: [a - 2, b + 3], y: [STAGE.bottom, 4] }, (c) => seedLitter(c, f, sand));
  f.units.forEach((u, n) => SEED_ROWS.forEach(({ x, depth }, row) => {
    if (u.gone && Math.abs(depth - Math.min(u.depth ?? 0, 3.8)) < 0.95) return;
    // Ragged, not ruled: a flock's depth goes by its size, so its birds don't stand exactly on the rows. The goose on the
    // beach does work along the middle one (White-fronted Goose forage), and the back one lies at the edge of the ground.
    const ragged = row === 0 ? 0 : sand && row === 1 ? 0.45 : 1.7;
    const y = u.y - depth + (spread(n * 3 + row, 0.5698) - 0.5) * ragged;
    oval(ctx, colors[Math.floor(spread(n * 3 + row + 1, 0.618) * colors.length)], 0.16, 0.1, u.x + x, y);
  }));
}

const seedColors = (sand: boolean) => (sand ? ['#6b5536', '#4a3822'] : ['#4a3822', '#e0c98f', '#6b5536']);
/** 0..1, scattered but the same every time. */
const spread = (i: number, step: number) => (i * step) % 1;

/** What never changes in a patch of seed: the dead grass, the leaves and broken stems, and the seed no bird takes. */
function seedLitter(ctx: Ctx, f: FoodPatch, sand: boolean) {
  const colors = seedColors(sand);
  // Dead grass gone to seed, bent over the patch it dropped. The beach has its dune grass.
  if (!sand && f.kind === 'fallenSeed')
    for (const [tuft, n] of [[34.6, 4], [38.9, 3], [41.6, 5]])
      for (let i = 0; i < n; i++) {
        const lean = (i - (n - 1) / 2) * 0.55 + 0.35;
        const h = 1.5 + 1.1 * spread(i + tuft, 0.7549);
        const x = tuft + i * 0.12;
        ctx.strokeStyle = '#a8925a';
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + lean * 0.2, h * 0.8, x + lean, h);
        ctx.stroke();
        // The seed head: a loose spike along the end of the stem.
        for (let k = 0; k < 5; k++) oval(ctx, k % 2 ? '#c9b071' : '#a3854a', 0.09, 0.13, x + lean * (1 - k * 0.09) + (k % 2 ? 0.08 : -0.08), h + 0.1 - k * 0.14);
      }

  /** `n` pieces to a unit of the patch's width, in gentle drifts, thinning out at the edges. */
  const scatter = (n: number, from: number, draw: (i: number, x: number, y: number) => void) => {
    const [a, b] = f.site.x;
    for (let i = from; i < from + n * (b - a); i++) {
      const x = a + (b - a) * spread(i, 0.7549);
      const y = 0.12 - 4.9 * spread(i, 0.5698);
      const drift = 0.62 + 0.2 * Math.sin(x * 1.13 + y * 0.8) + 0.18 * Math.sin(x * 0.47 - y * 1.3);
      const edge = Math.min(1, (x - a + 0.4) / 1.5, (b - x + 0.4) / 1.5, (y + 5) / 1.2);
      if (spread(i, 0.4142) < drift * edge) draw(i, x, y);
    }
  };
  scatter(8, 1, (i, x, y) => {
    const turn = spread(i, 0.382) * Math.PI;
    if (sand || i % 2) {
      ctx.strokeStyle = sand ? '#a8935f' : '#c2a868';
      ctx.lineWidth = 0.07;
      line(ctx, x, y, x + Math.cos(turn) * 0.6, Math.min(0.15, y + Math.sin(turn) * 0.18));
    } else {
      ctx.fillStyle = ['#a8763e', '#8c5a2b', '#c08a4a'][Math.floor(spread(i, 0.618) * 3)];
      ctx.beginPath();
      ctx.ellipse(x, y, 0.3 + 0.14 * spread(i, 0.236), 0.12, (turn - Math.PI / 2) * 0.4, 0, TAU);
      ctx.fill();
    }
  });
  scatter(8, 1000, (i, x, y) => oval(ctx, colors[Math.floor(spread(i, 0.618) * colors.length)], 0.1 + 0.05 * spread(i, 0.382), 0.08, x, y));
}

type PeekDraw = (ctx: Ctx, p: Peek, t: number, world: World) => void;

/**
 * The small animals that keep out of sight, showing themselves for a moment. Only foods marked
 * hidden in FOODS peek, and a test checks this table against them. They are drawn about twice
 * life size, or nobody would see them.
 */
export const PEEKS: Partial<Record<FoodKind, PeekDraw>> = {
  worms(ctx, p, t) {
    const e = Math.sin(Math.PI * t);
    big(ctx, p.x, 0);
    ctx.strokeStyle = '#c9788a';
    ctx.lineWidth = 0.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.25 * e, 0.5 * e, -0.1, 1.1 * e);
    ctx.stroke();
  },
  grassBugs(ctx, p, t, world) {
    // A grasshopper hops out of the grass and lands again.
    const s = peekSpot(p, world.habitat);
    big(ctx, s.x, s.y + 0.15);
    grasshopper(ctx, t);
  },
  litterBugs(ctx, p, t, world) {
    // A beetle runs out of the leaves and back.
    big(ctx, peekSpot(p, world.habitat).x, 0.12);
    ctx.scale(t < 0.5 ? 1 : -1, 1);
    beetle(ctx, t);
  },
  barkBugs(ctx, p, t, world) {
    // An ant climbs the trunk where the food is.
    const s = peekSpot(p, world.habitat);
    big(ctx, s.x, s.y);
    ctx.rotate(Math.PI / 2);
    ant(ctx, t);
  },
  leafBugs(ctx, p, t, world) {
    // A caterpillar inching along under a leaf.
    const s = peekSpot(p, world.habitat);
    big(ctx, s.x, s.y);
    caterpillar(ctx, t);
  },
  ants(ctx, p, t) {
    // A file of ants out of the hill, or along the log.
    for (let i = 0; i < 5; i++) {
      ctx.save();
      big(ctx, p.x - 1.5 + ((t * 1.5 + i / 5) % 1) * 3, p.y + 0.12);
      ant(ctx, t + i * 0.3);
      ctx.restore();
    }
  },
  sandCritters(ctx, p, t, world) {
    // A crab runs sideways.
    big(ctx, peekSpot(p, world.habitat).x, 0);
    crab(ctx, t);
  },
  wrack(ctx, p, t) {
    // Kelp flies lift off the weed.
    for (let i = 0; i < 6; i++) {
      ctx.save();
      big(ctx, p.x + Math.sin(i * 1.7 + t * 6) * 0.8 + (i - 3) * 0.4, 0.3 + t * (1 + (i % 3) * 0.6));
      fly(ctx, t * 40 + i);
      ctx.restore();
    }
  },
  minnows(ctx, p, t, world) {
    // A few minnows dart through the shallows, and dimple the surface.
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(peekSpot(p, world.habitat).x + (i - 1) * 0.9, p.y - i * 0.25);
      fish(ctx, world.time + i, 0.8);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.ellipse(p.x + 1.5, 0, 0.3 + 1.6 * t, 0.12 + 0.3 * t, 0, 0, TAU);
    ctx.stroke();
  },
  baitfish(ctx, p, t) {
    // Silver flashes as the school breaks the surface.
    ctx.fillStyle = '#e8eef2';
    for (let i = 0; i < 7; i++) {
      const k = (t * 1.6 + i / 7) % 1;
      dot(ctx, p.x + (i - 3) * 0.9, -0.3 + 0.8 * Math.sin(Math.PI * k), 0.2);
    }
  },
  voles(ctx, p, _t, world) {
    // A vole runs between clumps of grass.
    big(ctx, peekSpot(p, world.habitat).x, 0.3);
    vole(ctx);
  },
};

type PreyDraw = (ctx: Ctx, time: number, world: World, facing?: 1 | -1) => void;

/**
 * The one animal a bird is hunting, drawn where it is (the context is already moved there) until the
 * bird takes it: the worm the robin pulls, the fish the merganser chases. Every hidden food has one,
 * and so does the flock, and a test checks it.
 */
export const PREY: Partial<Record<FoodKind, PreyDraw>> = {
  worms(ctx, time) {
    // Half out of its burrow, swaying.
    ctx.scale(2, 2);
    ctx.strokeStyle = '#c9788a';
    ctx.lineWidth = 0.2;
    ctx.lineCap = 'round';
    const sway = Math.sin(time * 3) * 0.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.3 + sway, 0.4, sway, 0.8);
    ctx.stroke();
  },
  grassBugs(ctx, time) {
    ctx.translate(0, 0.15);
    ctx.scale(2, 2);
    grasshopper(ctx, (time * 0.3) % 1);
  },
  litterBugs(ctx, time) {
    ctx.translate(Math.sin(time * 2) * 0.3, 0.12);
    ctx.scale(2, 2);
    beetle(ctx, time);
  },
  barkBugs(ctx, time) {
    ctx.translate(0, Math.sin(time) * 0.3);
    ctx.scale(2, 2);
    ctx.rotate(Math.PI / 2);
    ant(ctx, time);
  },
  leafBugs(ctx, time) {
    ctx.scale(2, 2);
    caterpillar(ctx, time * 0.2);
  },
  ants(ctx, time) {
    ctx.translate(Math.sin(time * 2) * 0.4, 0.12);
    ctx.scale(2, 2);
    ant(ctx, time);
  },
  // The one of the swarm a bird is going for: a fly, its wings a blur, a little larger than the dots around it.
  swarm(ctx, time) {
    const beat = 0.12 + 0.08 * Math.sin(time * 40);
    ctx.fillStyle = 'rgba(120,130,140,0.6)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 0.16, 0.12, 0.2, beat, side * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2b2724';
    dot(ctx, 0, 0, 0.18);
  },
  sandCritters(ctx, time) {
    ctx.translate(Math.sin(time * 1.5) * 0.4, 0);
    ctx.scale(2, 2);
    crab(ctx, time);
  },
  wrack(ctx, time) {
    // A kelp fly buzzing over the weed.
    ctx.translate(Math.sin(time * 5) * 0.5, 0.6 + Math.sin(time * 7) * 0.25);
    ctx.scale(3, 3);
    fly(ctx, time * 40);
  },
  minnows: (ctx, time, _w, facing) => fish(ctx, time, 1, facing),
  baitfish: (ctx, time, _w, facing) => fish(ctx, time, 1.2, facing),
  voles(ctx, time) {
    ctx.translate(Math.sin(time * 1.2) * 0.4, 0.3);
    ctx.scale(2, 2);
    vole(ctx);
  },
  flock(ctx, time, world) {
    // The one the hunter singled out, fluttering to get away.
    ctx.translate(Math.sin(time * 6) * 0.3, Math.sin(time * 9) * 0.3);
    smallBird(ctx, 0, 0, Math.sin(time * 2) > 0 ? 1 : -1, world.habitat.ground === 'sand', true);
  },
};

/** A small silver fish, its tail beating: milling about, or with `facing` swimming straight that way. */
function fish(ctx: Ctx, time: number, length: number, facing?: number) {
  if (!facing) ctx.translate(Math.sin(time * 1.3) * 0.5, Math.sin(time * 2.1) * 0.15);
  ctx.scale((facing ?? Math.cos(time * 1.3)) > 0 ? length : -length, length);
  const beat = Math.sin(time * 14) * 0.12;
  oval(ctx, '#c9d3da', 0.5, 0.16);
  oval(ctx, '#7f8e99', 0.42, 0.06, -0.02, 0.07);
  ctx.fillStyle = '#c9d3da';
  ctx.beginPath();
  ctx.moveTo(-0.45, 0);
  ctx.lineTo(-0.75, 0.16 + beat);
  ctx.lineTo(-0.75, -0.16 + beat);
  ctx.closePath();
  ctx.fill();
  disc(ctx, '#1e1a18', 0.035, 0.36, 0.03);
}

function crab(ctx: Ctx, t: number) {
  ctx.strokeStyle = '#a0552e';
  ctx.lineWidth = 0.08;
  for (const s of [-1, 1]) for (const k of [0.15, 0.3]) line(ctx, s * k, 0.2, s * (k + 0.2), 0.02 + Math.abs(Math.sin(t * 30 + k * 9)) * 0.08);
  oval(ctx, '#b5653a', 0.32, 0.18, 0, 0.25);
}

function vole(ctx: Ctx) {
  oval(ctx, '#6b5643', 0.55, 0.3);
  disc(ctx, '#6b5643', 0.22, 0.5, 0.08);
  ctx.strokeStyle = '#6b5643';
  ctx.lineWidth = 0.06;
  line(ctx, -0.5, -0.05, -0.85, -0.2);
}

/** Six legs scuttling, three a side, at these points along the body. */
function legs(ctx: Ctx, t: number, len: number, at: number[]) {
  ctx.strokeStyle = '#1e1a18';
  ctx.lineWidth = 0.035;
  at.forEach((x, i) => {
    const swing = Math.sin(t * 60 + i * 2) * 0.06;
    line(ctx, x, 0.06, x + swing - 0.05, 0.06 - len * 0.5);
    line(ctx, x, 0.12, x - swing + 0.05, 0.12 + len * 0.4);
  });
}

function ant(ctx: Ctx, t: number) {
  legs(ctx, t, 0.22, [-0.08, 0, 0.08]);
  ctx.fillStyle = '#1e1a18';
  dot(ctx, -0.22, 0.08, 0.1);
  dot(ctx, 0, 0.08, 0.07);
  dot(ctx, 0.17, 0.09, 0.07);
}

function beetle(ctx: Ctx, t: number) {
  legs(ctx, t, 0.26, [-0.12, 0, 0.12]);
  oval(ctx, '#2a2420', 0.26, 0.15, 0, 0.12);
  disc(ctx, '#2a2420', 0.09, 0.28, 0.12);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 0.025;
  line(ctx, -0.24, 0.12, 0.2, 0.12);
}

function grasshopper(ctx: Ctx, t: number) {
  ctx.strokeStyle = '#5f6e28';
  ctx.lineWidth = 0.04;
  // The big hind leg folds up in a Z; the front legs are short.
  const kick = Math.sin(Math.PI * t) * 0.15;
  line(ctx, -0.05, 0.12, -0.25, 0.32 + kick);
  line(ctx, -0.25, 0.32 + kick, -0.42, 0.02);
  line(ctx, 0.15, 0.08, 0.2, -0.04);
  line(ctx, 0.22, 0.1, 0.28, -0.02);
  oval(ctx, '#7c9a3a', 0.34, 0.11, 0, 0.12);
  disc(ctx, '#7c9a3a', 0.1, 0.32, 0.16);
  line(ctx, 0.38, 0.22, 0.6, 0.38);
}

function caterpillar(ctx: Ctx, t: number) {
  // Inches along: the middle arches up and flattens again.
  const arch = Math.abs(Math.sin(t * 9)) * 0.18;
  for (let i = 0; i < 6; i++) disc(ctx, i === 5 ? '#3a2a1a' : i % 2 ? '#e8d24a' : '#c9a62e', 0.09, i * 0.13 * (1 - arch), Math.sin((i / 5) * Math.PI) * arch);
}

function fly(ctx: Ctx, phase: number) {
  oval(ctx, 'rgba(230,235,240,0.8)', 0.08, 0.08 + Math.abs(Math.sin(phase)) * 0.06, -0.02, 0.1);
  oval(ctx, '#2a2a2a', 0.1, 0.06);
}

/** Move to (x, y) and draw at twice life size from there. */
function big(ctx: Ctx, x: number, y: number) {
  ctx.translate(x, y);
  ctx.scale(2, 2);
}

function smallBird(ctx: Ctx, x: number, y: number, face: number, sand: boolean, flying = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * 1.8, 1.8);
  // Feet at y = 0: a sparrow in the bush, a sandpiper on the beach.
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 0.07;
  line(ctx, 0, 0.3, 0, 0);
  const body = sand ? '#9a8c78' : '#7a5f45';
  oval(ctx, sand ? '#f0ece4' : '#c9b89a', 0.55, 0.3, 0, 0.5);
  oval(ctx, body, 0.6, 0.22, -0.05, 0.62);
  disc(ctx, body, 0.22, 0.48, 0.82);
  line(ctx, 0.68, 0.82, sand ? 1 : 0.84, sand ? 0.74 : 0.8);
  if (flying) {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0.2, 0.7);
    ctx.lineTo(-0.35, 1.3);
    ctx.lineTo(-0.3, 0.65);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function acorn(ctx: Ctx, r: number) {
  oval(ctx, '#9a6a35', 0.24 * r, 0.32 * r);
  ctx.fillStyle = '#5e4630';
  ctx.beginPath();
  ctx.ellipse(0, 0.18 * r, 0.27 * r, 0.14 * r, 0, 0, TAU);
  ctx.fill();
}

/** A hanging cone: rows of scales, overlapping down it; with `open`, pried apart, the dark gaps showing. */
function cone(ctx: Ctx, x: number, y: number, open = false) {
  oval(ctx, open ? '#3d2717' : '#7a5532', 0.42, 0.85, x, y);
  const lift = open ? 0.32 : 0.12;
  for (let i = 0; i < 5; i++) {
    const up = y + 0.6 - i * 0.3, w = 0.42 * Math.sqrt(1 - (0.6 - i * 0.3) ** 2 / 0.8);
    ctx.fillStyle = open ? '#a87b4c' : i % 2 ? '#8a623b' : '#6d4a2b';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, up + 0.12);
      ctx.lineTo(x + side * (w + lift * 0.8), up - lift * 0.4);
      ctx.lineTo(x + side * w * 0.5, up - 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
