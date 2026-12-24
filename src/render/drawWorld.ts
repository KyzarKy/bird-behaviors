/**
 * Draws a Habitat from its data. Expects a y-up context scaled to stage units.
 * drawBackdrop goes under the bird, drawForeground over it.
 */
import { STAGE, WAVE, type HangingNest, type World } from '../birds/core/World';
import { reefTop } from '../birds/core/food';
import { drawItem } from './drawBird';

const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

/** Height the open water shows in front of the far shore: room for the lanes of a flock on it (LANE in Bird.ts). */
const OPEN_WATER = 3;

export function drawBackdrop(ctx: Ctx, world: World) {
  const h = world.habitat;
  const { width, top, bottom } = STAGE;

  const sky = ctx.createLinearGradient(0, top, 0, 0);
  sky.addColorStop(0, '#9cc4e4');
  sky.addColorStop(1, '#e6f1f7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, top);

  if (h.water) {
    // Far shore across the bay.
    ctx.fillStyle = '#7f9aa6';
    ctx.beginPath();
    ctx.moveTo(h.water.from, 2);
    ctx.quadraticCurveTo(75, 7, 100, 4);
    ctx.lineTo(100, 0);
    ctx.lineTo(h.water.from, 0);
    ctx.fill();
    // The open water in front of it.
    ctx.fillStyle = '#7fb0c6';
    ctx.fillRect(h.water.from, 0, width - h.water.from, OPEN_WATER);
  } else {
    // Distant tree line.
    ctx.fillStyle = '#a9c4b0';
    for (let x = -2; x < width + 6; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x - 4, 0);
      ctx.lineTo(x, 9 + ((x * 7) % 5));
      ctx.lineTo(x + 4, 0);
      ctx.fill();
    }
  }

  for (const f of h.foliage) if (!f.front) blob(ctx, f);

  ctx.lineCap = 'round';
  for (const t of h.trunks) {
    ctx.fillStyle = t.color;
    ctx.fillRect(t.x - t.width / 2, 0, t.width, t.top - 0.6);
    ctx.beginPath();
    ctx.moveTo(t.x - t.width / 2, t.top - 0.7);
    ctx.lineTo(t.x - t.width * 0.1, t.top);
    ctx.lineTo(t.x + t.width / 2, t.top - 0.7);
    ctx.fill();
  }
  // Holes cut in the bark: fresh pale wood round a dark opening.
  for (const o of world.holes) {
    if (o.ground !== undefined) continue;
    const rim = Math.min(0.12, o.w * 0.2, o.h * 0.2);
    ctx.fillStyle = '#c9a46a';
    ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
    ctx.fillStyle = '#21160f';
    ctx.fillRect(o.x - o.w / 2 + rim, o.y - o.h / 2 + rim, o.w - 2 * rim, o.h - 2 * rim);
  }
  ctx.strokeStyle = '#5f4a3a';
  for (const [x1, y1, x2, y2, w] of h.limbs) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  for (const n of world.nests) hangingNest(ctx, n, world.time);
  for (const f of h.foliage) if (f.front) blob(ctx, f);
  for (const [x1, y1, x2, y2, w] of h.twigs ?? []) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  if (h.thorn) {
    // A bare twig up out of the shrub, its longest thorn pointing back over the leaves.
    const { x, y } = h.thorn;
    ctx.strokeStyle = '#5a4a30';
    const stroke = (w: number, x1: number, y1: number, x2: number, y2: number) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    stroke(0.28, x + 1.4, y - 6, x + 1, y + 0.5);
    stroke(0.16, x + 1, y - 0.3, x, y);
    // The back prong of each fork, and the side twig the low one is on; the front prong goes over what is wedged there (drawForeground).
    for (const f of h.forks ?? []) stroke(0.2, f.x, f.y, f.x + 0.9, f.y + 1.3);
    const low = h.forks?.[1];
    if (low) stroke(0.22, x + 1.3, low.y - 1.2, low.x, low.y);
    for (const [up, side] of [[-0.4, 1], [-1.4, -1], [-2.2, 1]]) stroke(0.12, x + 1.1, y + up, x + 1.1 + side * 0.6, y + up + 0.3);
  }

  // Flower stems and blossoms.
  for (const q of h.perches) {
    if (q.kind !== 'flower') continue;
    ctx.strokeStyle = '#3f6f3c';
    ctx.lineWidth = 0.18;
    ctx.beginPath();
    ctx.moveTo(q.x + 0.6, q.y - 3.5);
    ctx.quadraticCurveTo(q.x + 0.5, q.y - 1, q.x, q.y);
    ctx.stroke();
    ctx.fillStyle = '#d6336c';
    for (const [dx, dy] of [[0, 0], [-0.5, -0.55], [0.5, -0.5], [0, -1.05]]) {
      ctx.beginPath();
      ctx.arc(q.x + dx, q.y + dy, 0.42, 0, TAU);
      ctx.fill();
    }
  }

  // Open water down to the seabed. Left unpainted, it kept what was drawn there last frame under the water's tint.
  if (h.water) {
    ctx.fillStyle = '#4682a5';
    ctx.fillRect(h.water.from, bottom, width - h.water.from, -bottom);
  }

  // Ground. Under water it slopes away as the seabed.
  ctx.fillStyle = h.ground === 'grass' ? '#6f9a54' : '#d9c8a0';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= width; x += 2) ctx.lineTo(x, world.floorY(x));
  ctx.lineTo(width, bottom);
  ctx.lineTo(0, bottom);
  ctx.fill();
  ctx.fillStyle = h.ground === 'grass' ? '#5e8747' : '#c9b78d';
  // The soil below the surface, on land only: under the water it would hide the seabed.
  ctx.fillRect(0, bottom, h.water ? h.water.from : width, -bottom - 3.5);

  for (const o of h.soil ?? []) bareSoil(ctx, o);

  // Holes pried open in the soil: dark, widest at the surface.
  ctx.fillStyle = '#21160f';
  for (const o of world.holes) {
    if (o.ground === undefined) continue;
    const top = o.y + o.h / 2 - o.ground;
    ctx.beginPath();
    ctx.ellipse(o.x, top, o.w / 2, 0.14, 0, 0, Math.PI);
    ctx.quadraticCurveTo(o.x - o.w * 0.4, top - o.h * 1.1, o.x, top - o.h * 1.15);
    ctx.quadraticCurveTo(o.x + o.w * 0.4, top - o.h * 1.1, o.x + o.w / 2, top);
    ctx.fill();
  }

  if (h.litter) {
    const [from, to] = h.litter;
    for (let i = 0, x = from; x < to; x += 0.55, i++) {
      ctx.fillStyle = ['#a8763e', '#8c5a2b', '#c08a4a'][i % 3];
      ctx.beginPath();
      ctx.ellipse(x, 0.12 + ((i * 3) % 4) * 0.07, 0.5, 0.16, (i % 5) * 0.4, 0, TAU);
      ctx.fill();
    }
  }

  // Hollows dug in the soil: a pale rim of loose earth round a dark dish.
  for (const s of world.scrapes) {
    ctx.globalAlpha = Math.min(1, (s.until - world.time) / 3);
    oval(ctx, '#d8c19a', s.x, -s.depth - 0.1, s.w * 0.62 * s.deep, s.w * 0.15 * s.deep);
    oval(ctx, '#8a6c48', s.x, -s.depth - 0.1, s.w * 0.47 * s.deep, s.w * 0.095 * s.deep);
    ctx.globalAlpha = 1;
  }

  for (const o of h.props) {
    if (o.kind === 'rock') {
      ctx.fillStyle = '#8b8d8f';
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, o.w / 2, o.h, 0, Math.PI, 0, true);
      ctx.fill();
    } else if (o.kind === 'log') driftwood(ctx, o);
    else {
      ctx.fillStyle = '#7a6652';
      ctx.fillRect(o.x - o.w / 2, o.y, o.w, o.h);
    }
  }
  drawEggs(ctx, world);
}

/** Bare earth round the foot of a tree: the near half of a ring on the ground, its edge ragged with grass. */
function bareSoil(ctx: Ctx, { x, from, to, depth }: { x: number; from: number; to: number; depth: number }) {
  const spread = (i: number, step: number) => (i * step) % 1;
  /** How far toward the viewer the earth reaches at `at`. */
  const reach = (at: number) => depth * Math.sqrt(Math.max(0, 1 - ((at - x) / (at < x ? x - from : to - x)) ** 2));
  const wide = to - from;
  ctx.fillStyle = '#c2a57c';
  ctx.beginPath();
  ctx.moveTo(from, 0.05);
  for (let at = from, i = 0; at < to; at += 0.6, i++) ctx.lineTo(at, -reach(at) * (0.94 + 0.1 * spread(i, 0.618)));
  ctx.lineTo(to, 0.05);
  ctx.fill();
  // Uneven ground: darker and paler patches, crumbs of earth and a few small stones, scattered by a fixed sequence.
  const scatter = (n: number, step: number, draw: (i: number, x: number, y: number) => void) => {
    for (let i = 1; i <= n * wide; i++) {
      const at = from + wide * spread(i, step);
      const y = -0.2 - (reach(at) - 0.5) * spread(i, 0.4142);
      if (reach(at) > 0.8) draw(i, at, y);
    }
  };
  scatter(1.6, 0.618, (i, at, y) => oval(ctx, i % 2 ? '#b6976c' : '#ccb18a', at, y, 0.6 + 0.5 * spread(i, 0.732), 0.1 + 0.08 * spread(i, 0.236)));
  scatter(8, 0.7549, (i, at, y) => oval(ctx, ['#a08258', '#8f7350', '#d6bf9a'][i % 3], at, y, 0.05 + 0.07 * spread(i, 0.732), 0.04 + 0.03 * spread(i, 0.236)));
  scatter(0.6, 0.382, (i, at, y) => oval(ctx, i % 2 ? '#9a948a' : '#85796a', at, y, 0.16 + 0.08 * spread(i, 0.236), 0.1));
  // Grass creeping back in along the edge.
  ctx.lineWidth = 0.08;
  ctx.lineCap = 'round';
  for (let i = 1; i <= wide * 2.2; i++) {
    const at = from + wide * spread(i, 0.618);
    const y = -reach(at) * (1.03 - 0.14 * spread(i, 0.732) ** 2);
    ctx.strokeStyle = i % 3 ? '#5e8747' : '#7d9a58';
    ctx.beginPath();
    for (const lean of [-0.22, 0.02, 0.25]) {
      ctx.moveTo(at + lean * 0.4, y);
      ctx.quadraticCurveTo(at + lean * 0.5, y + 0.2, at + lean, y + 0.32 + 0.12 * spread(i, 0.236));
    }
    ctx.stroke();
  }
}

/**
 * A bleached drift log lying on its side: the stubs of its roots at the left end, sawn rings at the right, and grain that
 * bends round its knots. Birds stand anywhere along the top, so that stays flat at its full height.
 */
function driftwood(ctx: Ctx, o: { x: number; y: number; w: number; h: number }) {
  const { w, h } = o;
  const [wood, dark, pale] = ['#b3a897', '#7d7264', '#d3cabb'];
  ctx.save();
  ctx.translate(o.x - w / 2, o.y);
  ctx.lineCap = 'round';

  // Roots, worn to blunt stubs, fanning out from the butt: from, to, width at the tip.
  for (const [x1, y1, x2, y2, tip, color] of [
    [0.9, 1.1, -0.2, 2.9, 0.4, dark],
    [0.9, 0.7, -1.7, 0.3, 0.45, dark],
    [0.9, 0.9, -1.5, 1.9, 0.5, wood],
  ] as const) {
    const [nx, ny] = [-(y2 - y1), x2 - x1].map((n) => n / Math.hypot(x2 - x1, y2 - y1));
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = tip;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * 0.7, y1 + ny * 0.7);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x1 - nx * 0.7, y1 - ny * 0.7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo((x1 + x2) / 2, (y1 + y2) / 2);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // The trunk, swelling into the butt, its underside settled unevenly into the sand.
  ctx.beginPath();
  ctx.moveTo(0.5, h);
  ctx.lineTo(w - 0.4, h);
  ctx.lineTo(w - 0.4, 0);
  ctx.quadraticCurveTo(w * 0.8, -0.3, w * 0.6, -0.1);
  ctx.quadraticCurveTo(w * 0.35, 0.05, w * 0.2, -0.2);
  ctx.quadraticCurveTo(0.4, -0.4, -0.5, 0.1);
  ctx.quadraticCurveTo(-0.7, 1.2, 0.5, h);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Sun on the top, shade underneath.
  ctx.fillStyle = pale;
  ctx.fillRect(-1, h - 0.22, w + 1, 0.22);
  ctx.fillStyle = 'rgba(80, 68, 54, 0.3)';
  ctx.fillRect(-1, -0.5, w + 1, 0.75);

  // Knots: x, y, half width, half height.
  const knots = [[3.1, 0.85, 0.5, 0.36], [7.4, 0.6, 0.32, 0.24], [10.2, 0.95, 0.42, 0.3]];
  // Grain, each line pushed clear of the knots it passes.
  ctx.lineWidth = 0.1;
  for (const [i, y] of [0.35, 0.65, 0.95, 1.22].entries()) {
    ctx.strokeStyle = i % 2 ? pale : dark;
    ctx.beginPath();
    for (let x = -0.6; x <= w; x += 0.2) {
      let at = y + 0.05 * Math.sin(x * 1.1 + i * 2);
      for (const [kx, ky, rx, ry] of knots) at += (y < ky ? -1 : 1) * ry * 1.1 * Math.exp(-(((x - kx) / (rx * 1.5)) ** 2)) * Math.exp(-Math.abs(y - ky) * 1.5);
      ctx.lineTo(x, at);
    }
    ctx.stroke();
  }
  for (const [x, y, rx, ry] of knots) {
    oval(ctx, dark, x, y, rx, ry);
    oval(ctx, wood, x, y, rx * 0.68, ry * 0.68);
    oval(ctx, '#5b5045', x, y, rx * 0.36, ry * 0.36);
  }
  ctx.restore();

  // The sawn end, with its rings.
  for (const [color, r] of [[dark, 1], [pale, 0.84], [dark, 0.56], [pale, 0.42], [dark, 0.16]] as const) oval(ctx, color, w - 0.4, h / 2, 0.5 * r, (h / 2) * r);
  ctx.restore();
}

/** The eggs of a nest on open ground: buff, blotched with brown, in a shallow scrape. */
function drawEggs(ctx: Ctx, world: World) {
  const eggs = world.particles.filter((p) => p.kind === 'egg');
  if (!eggs.length) return;
  const mid = eggs.reduce((s, p) => s + p.x, 0) / eggs.length;
  ctx.fillStyle = '#8f7a55';
  ctx.beginPath();
  ctx.ellipse(mid, 0, eggs.length * 0.55, 0.3, 0, 0, TAU);
  ctx.fill();
  for (const p of eggs) {
    ctx.fillStyle = '#d9c9a3';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 0.5, 0.38, 0, 0, TAU);
    ctx.fill();
    for (const [x, y] of [[-0.25, 0.1], [0.05, -0.12], [0.22, 0.12], [-0.05, 0.2]]) dot(ctx, '#4a3524', 0.08, p.x + x, p.y + y);
  }
}

export function drawForeground(ctx: Ctx, world: World) {
  const brush = world.habitat.brush;
  if (brush) {
    // Stems and grass under the shrub, in front of the birds: a bird under it shows between them.
    const [from, to] = brush.x;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.13;
    for (let i = 0, x = from; x <= to; x += 0.3, i++) {
      const tall = brush.h * (0.7 + ((i * 7) % 5) * 0.08);
      ctx.strokeStyle = ['#3f6b35', '#4f7d3c', '#6b5a3a'][i % 3];
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + (((i * 5) % 3) - 1) * 0.3, tall * 0.6, x + (((i * 3) % 5) - 2) * 0.25, tall);
      ctx.stroke();
    }
    // A stiffer stem at each edge, up to the brush's full height, with a short side twig at the top: where a skulker peeks out.
    ctx.strokeStyle = '#5a4a30';
    ctx.lineWidth = 0.2;
    for (const [x, side] of [[from + 0.4, -1], [to - 0.4, 1]]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, brush.h);
      ctx.moveTo(x - side * 0.5, brush.h - 0.05);
      ctx.lineTo(x + side * 0.6, brush.h + 0.1);
      ctx.stroke();
    }
  }

  const water = world.habitat.water;
  if (water) {
    ctx.fillStyle = 'rgba(70, 130, 165, 0.55)';
    ctx.fillRect(water.from, STAGE.bottom, STAGE.width - water.from, -STAGE.bottom);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 0.15;
    ctx.beginPath();
    ctx.moveTo(water.from, 0);
    ctx.lineTo(STAGE.width, 0);
    ctx.stroke();
  }

  if (water && world.surf > 0 && world.site('reef')) {
    // The wave coming in over the reef, white along its front and where it washes the rocks.
    const at = world.crest;
    ctx.fillStyle = 'rgba(70, 130, 165, 0.6)';
    ctx.beginPath();
    ctx.moveTo(water.from, 0);
    for (let x = water.from; x <= STAGE.width; x += 0.5) ctx.lineTo(x, world.swell(x));
    ctx.lineTo(STAGE.width, 0);
    ctx.fill();
    const high = world.swell(at + 0.01);
    const big = world.seas;
    if (high > 0.1) for (let i = 0; i < 9; i++) dot(ctx, '#ffffff', (0.36 - i * 0.02) * big * Math.min(1, high), at - 1 + i * 0.35 * big, world.swell(at - 1 + i * 0.35 * big) + (i % 2) * 0.12);
    // Up the rock as far as the wave is high, a band of foam from the waterline to there.
    for (let x = 70; x < 94; x += 0.6) {
      const rock = reefTop(x);
      const wash = world.swell(x) * 1.3;
      if (rock > -0.3 && wash > 0.25)
        for (let y = Math.min(rock, wash) + 0.1; y > 0; y -= 0.55) dot(ctx, 'rgba(255,255,255,0.8)', (0.3 + 0.15 * Math.sin(x * 9 + y * 5)) * big, x, y);
    }
  }

  if (water && world.surf > 0) {
    // The sand the waves reach is dark and wet, and a thin sheet of water runs up it with foam at its front.
    const { wash, surf } = world;
    ctx.fillStyle = `rgba(110, 95, 70, ${0.45 * surf})`;
    ctx.fillRect(water.from - WAVE.reach, -0.7, WAVE.reach, 0.7);
    if (water.from - wash > 0.3) {
      ctx.fillStyle = 'rgba(90, 150, 185, 0.8)';
      ctx.beginPath();
      ctx.moveTo(wash, -0.35);
      ctx.lineTo(wash, 0.15);
      ctx.lineTo(water.from, 0.55);
      ctx.lineTo(water.from + 5, 0);
      ctx.lineTo(water.from, -0.35);
      ctx.fill();
      for (let i = 0; i < 6; i++) dot(ctx, '#ffffff', 0.42 - i * 0.045, wash + i * 0.5, 0.2 + (i % 2) * 0.08);
    }
  }

  for (const p of world.particles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = Math.min(1, p.life * 3);
    switch (p.kind) {
      case 'dust':
        dot(ctx, '#b79f7a', p.r ?? 0.3);
        break;
      case 'egg':
        // Behind the birds (drawEggs).
        break;
      case 'splash':
        dot(ctx, '#eaf6fb', p.r ?? 0.25);
        break;
      case 'chip':
        dot(ctx, '#a08060', p.r ?? 0.18);
        break;
      case 'leaf':
        ctx.fillStyle = '#a8763e';
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.45, 0.18, p.life * 9, 0, TAU);
        ctx.fill();
        break;
      case 'insect':
        // Jitter in place so it reads as something alive.
        ctx.translate(Math.sin(p.life * 31) * 0.3, Math.cos(p.life * 23) * 0.3);
        dot(ctx, '#222', 0.16);
        break;
      default:
        ctx.rotate(p.turn ?? 0);
        drawItem(ctx, p.kind, p.r ?? 6);
    }
    ctx.restore();
  }

  // The front prong of each fork and a couple of leaves, over what is wedged in it.
  for (const f of world.habitat.forks ?? []) {
    ctx.strokeStyle = '#5a4a30';
    ctx.lineWidth = 0.2;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x - 0.75, f.y + 1.3);
    ctx.stroke();
    for (const [dx, dy, turn] of [[0.35, 0.35, 0.5], [-0.75, 0.35, 2.4]]) {
      ctx.fillStyle = '#4f8a4a';
      ctx.beginPath();
      ctx.ellipse(f.x + dx, f.y + dy, 0.5, 0.24, turn, 0, TAU);
      ctx.fill();
    }
  }
}

function blob(ctx: Ctx, f: { x: number; y: number; r: number; color: string }) {
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.r, 0, TAU);
  ctx.fill();
}

function oval(ctx: Ctx, color: string, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function dot(ctx: Ctx, color: string, r: number, x = 0, y = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** An oriole's nest: a gourd-shaped, grayish pouch of crossing fibers with its rim round the twig (see HangingNest). */
function hangingNest(ctx: CanvasRenderingContext2D, n: HangingNest, time: number) {
  const { w, h, grown, slope } = n;
  // Fading over its last seconds.
  const alpha = Math.min(1, (n.until - time) / 3);
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.rotate(n.swing * Math.sin(time * 2.4));
  const deep = h * (0.12 + 0.88 * grown);
  const pouch = () => {
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -w * 0.3 * slope);
    ctx.bezierCurveTo(-w * 0.35, -deep * 0.4, -w * 0.75, -deep, 0, -deep);
    ctx.bezierCurveTo(w * 0.75, -deep, w * 0.35, -deep * 0.4, w * 0.3, w * 0.3 * slope);
  };
  if (grown > 0.02) {
    ctx.globalAlpha = alpha * Math.min(1, 0.35 + 1.5 * grown);
    ctx.fillStyle = '#a39c8c';
    pouch();
    ctx.fill();
    // Fibers crossing both ways, more of them as it fills in.
    ctx.save();
    ctx.clip();
    ctx.lineWidth = 0.07;
    const count = Math.round(8 + 22 * grown);
    for (let i = 0; i < count; i++) {
      ctx.strokeStyle = ['#d2cbb8', '#7d7565', '#bdb49c'][i % 3];
      const x = (((i * 7) % 31) / 30 - 0.5) * w * 1.3;
      const lean = (i % 2 ? 1 : -1) * w * (0.3 + 0.08 * (i % 5));
      ctx.beginPath();
      ctx.moveTo(x, w * 0.3 * Math.abs(slope));
      ctx.quadraticCurveTo(x + lean, -deep * 0.5, x - lean * 0.3, -deep);
      ctx.stroke();
    }
    ctx.restore();
    if (grown > 0.5) {
      ctx.fillStyle = '#4a4238';
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.14, w * 0.2, h * 0.07, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = alpha;
  // Fibers wound round the twig, turn by turn.
  ctx.strokeStyle = '#d9cb9f';
  ctx.lineWidth = 0.13;
  for (let i = 0; i < n.loops; i++) {
    const turn = Math.min(1, n.loops - i);
    ctx.beginPath();
    ctx.ellipse(n.tip.x + n.pitch * i, n.tip.y + n.pitch * i * slope, 0.13, 0.36, 0.3, Math.PI / 2, Math.PI / 2 - turn * TAU, true);
    ctx.stroke();
  }
  if (n.strand) {
    const { from, to, left } = n.strand;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    // Taut from the nest to the bill; what is left of it trails from there.
    ctx.lineTo(to.x, to.y);
    ctx.quadraticCurveTo(to.x + 0.35, to.y - left * 0.4, to.x + 0.1, to.y - left);
    ctx.stroke();
  }
  ctx.restore();
}
