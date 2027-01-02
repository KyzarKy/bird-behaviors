/**
 * Draws any Bird from its Look (proportions and colors) and Pose (what it is
 * doing this frame). There is no per-species drawing code.
 *
 * Expects a y-up context scaled to stage units.
 */
import { clamp, endOn, TAU, type Bird, wingReach } from '../birds/core/Bird';
import { drawBrush } from './brush';
import { conifer } from './conifer';
import { HELD_FISH, type Item, type Look } from '../birds/core/traits';

const OUTLINE = 'rgba(0,0,0,0.35)';

type Ctx = CanvasRenderingContext2D;

function shape(ctx: Ctx, fill: string, path: () => void, outline = true) {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) ctx.stroke();
}

/** Each thing a bird can hold, drawn at the bill (or feet), hanging down from there. Keyed by Item so none is missed. */
const ITEMS: Record<Item, (ctx: Ctx, s: number) => void> = {
  worm(ctx, s) {
    ctx.strokeStyle = '#c9788a';
    ctx.lineWidth = s * 0.035;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.05, -s * 0.12, -s * 0.02, -s * 0.24);
    ctx.stroke();
  },
  fish(ctx, s) {
    shape(ctx, '#aeb9c2', () => ctx.ellipse(0, -s * 0.09, s * 0.04, s * 0.12, 0, 0, TAU));
    shape(ctx, '#aeb9c2', () => {
      ctx.moveTo(0, -s * 0.2);
      ctx.lineTo(s * 0.05, -s * 0.27);
      ctx.lineTo(-s * 0.05, -s * 0.27);
      ctx.closePath();
    });
    shape(ctx, '#222', () => ctx.arc(s * 0.014, -s * 0.005, s * 0.009, 0, TAU), false);
  },
  bigFish: (ctx, s) => ITEMS.fish(ctx, s),
  // Six slim ones back from the tip of the bill, each gripped behind the head, the tails drooping.
  fishes(ctx, s) {
    for (let i = 5; i >= 0; i--) {
      ctx.save();
      ctx.translate(-s * 0.024 * i, 0);
      ctx.rotate((i % 3) * 0.12 - 0.12);
      shape(ctx, i % 2 ? '#9fabb6' : '#c3ccd3', () => ctx.ellipse(0, -s * 0.06, s * 0.014, s * 0.1, 0, 0, TAU));
      ctx.restore();
    }
  },
  meat(ctx, s) {
    shape(ctx, '#e3a26b', () => ctx.ellipse(0, -s * 0.02, s * 0.035, s * 0.025, 0, 0, TAU));
  },
  clam(ctx, s) {
    shape(ctx, '#d8d2c4', () => ctx.ellipse(0, 0, s * 0.07, s * 0.05, 0, 0, TAU));
  },
  mussel(ctx, s) {
    shape(ctx, '#2c3142', () => ctx.ellipse(0, -s * 0.02, s * 0.035, s * 0.08, 0.3, 0, TAU));
  },
  snail(ctx, s) {
    shape(ctx, '#8a7458', () => ctx.arc(0, -s * 0.015, s * 0.035, 0, TAU));
    shape(ctx, '#c9b48c', () => ctx.arc(s * 0.006, -s * 0.013, s * 0.016, 0, TAU), false);
  },
  crab(ctx, s) {
    ctx.strokeStyle = '#9a5a35';
    ctx.lineWidth = s * 0.012;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (const k of [0, 1]) {
        ctx.moveTo(side * s * 0.03, -s * (0.02 + k * 0.025));
        ctx.lineTo(side * s * 0.07, -s * (0.04 + k * 0.03));
      }
    }
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    shape(ctx, '#b86a3c', () => ctx.ellipse(0, -s * 0.03, s * 0.045, s * 0.03, 0, 0, TAU));
  },
  insect(ctx, s) {
    shape(ctx, 'rgba(235,240,245,0.8)', () => ctx.ellipse(-s * 0.012, s * 0.02, s * 0.022, s * 0.012, -0.6, 0, TAU), false);
    shape(ctx, '#2a2622', () => ctx.ellipse(0, 0, s * 0.025, s * 0.013, 0, 0, TAU), false);
  },
  caterpillar(ctx, s) {
    for (let i = 0; i < 4; i++) shape(ctx, '#7c9a3c', () => ctx.arc(Math.sin(i * 0.9) * s * 0.015, -i * s * 0.026, s * 0.016, 0, TAU), false);
  },
  grasshopper(ctx, s) {
    shape(ctx, '#8a8f3a', () => ctx.ellipse(0, -s * 0.05, s * 0.016, s * 0.055, 0, 0, TAU), false);
    ctx.strokeStyle = '#6e7230';
    ctx.lineWidth = s * 0.01;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.07);
    ctx.lineTo(s * 0.04, -s * 0.05);
    ctx.lineTo(s * 0.02, -s * 0.11);
    ctx.stroke();
  },
  seed(ctx, s) {
    shape(ctx, '#3a3530', () => ctx.ellipse(0, 0, s * 0.035, s * 0.02, 0, 0, TAU));
  },
  acorn(ctx, s) {
    shape(ctx, '#8a5a2b', () => ctx.arc(0, 0, s * 0.045, 0, TAU));
  },
  berry(ctx, s) {
    shape(ctx, '#8e1f35', () => ctx.arc(0, -s * 0.02, s * 0.03, 0, TAU));
  },
  cone(ctx, s) {
    shape(ctx, '#7a5534', () => ctx.ellipse(0, -s * 0.06, s * 0.03, s * 0.065, 0, 0, TAU));
  },
  grass(ctx, s) {
    ctx.strokeStyle = '#6f9a45';
    ctx.lineWidth = s * 0.012;
    ctx.beginPath();
    for (const lean of [-0.03, 0, 0.035]) {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(lean * s, -s * 0.06, lean * s * 1.6, -s * 0.13);
    }
    ctx.stroke();
  },
  fiber(ctx, s) {
    ctx.strokeStyle = '#d9cb9f';
    ctx.lineWidth = s * 0.02;
    ctx.beginPath();
    ctx.moveTo(-s * 0.03, -s * 0.55);
    ctx.quadraticCurveTo(-s * 0.09, -s * 0.2, 0, 0);
    ctx.quadraticCurveTo(s * 0.08, -s * 0.25, s * 0.03, -s * 0.75);
    ctx.stroke();
  },
  weed(ctx, s) {
    ctx.strokeStyle = '#3f6b3a';
    ctx.lineWidth = s * 0.018;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 0.04, -s * 0.07, -s * 0.04, -s * 0.13, s * 0.02, -s * 0.2);
    ctx.stroke();
  },
  vole(ctx, s) {
    // Kept plain: a small brown shape and a tail, nothing more.
    ctx.strokeStyle = '#6b5440';
    ctx.lineWidth = s * 0.01;
    ctx.beginPath();
    ctx.moveTo(-s * 0.07, -s * 0.045);
    ctx.lineTo(-s * 0.13, -s * 0.09);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    shape(ctx, '#7a634c', () => ctx.ellipse(0, -s * 0.045, s * 0.085, s * 0.045, 0, 0, TAU));
  },
  prey(ctx, s) {
    // A bird caught by a hawk is only a dark, shapeless bundle in the feet.
    shape(ctx, '#4a4038', () => {
      ctx.ellipse(0, -s * 0.07, s * 0.1, s * 0.065, 0.2, 0, TAU);
    });
    shape(ctx, '#5a4e44', () => ctx.ellipse(s * 0.05, -s * 0.1, s * 0.055, s * 0.04, -0.4, 0, TAU), false);
  },
};

/** An insect big enough to make out in the bill (Look.bigInsects): a beetle's body held crosswise, legs sticking out. */
export function drawBigInsect(ctx: Ctx, s: number) {
  ctx.save();
  ctx.strokeStyle = '#1d1712';
  ctx.lineWidth = s * 0.01;
  ctx.beginPath();
  for (const y of [-0.045, -0.01, 0.025])
    for (const side of [-1, 1]) {
      ctx.moveTo(0, s * y);
      ctx.lineTo(side * s * 0.06, s * (y + (y < 0 ? -0.015 : 0.015)));
    }
  ctx.stroke();
  shape(ctx, '#3a2418', () => ctx.ellipse(0, -s * 0.01, s * 0.032, s * 0.06, 0, 0, TAU));
  shape(ctx, '#1d1712', () => ctx.arc(0, s * 0.055, s * 0.02, 0, TAU), false);
  ctx.restore();
}

export function drawItem(ctx: Ctx, kind: Item | string, s: number) {
  ctx.save();
  ctx.lineWidth = s * 0.02;
  ctx.strokeStyle = OUTLINE;
  const draw = ITEMS[kind as Item];
  if (draw) draw(ctx, s);
  else shape(ctx, '#222', () => ctx.arc(0, 0, s * 0.02, 0, TAU), false);
  ctx.restore();
}

/**
 * A shoulder patch (Look.epaulet) with its edge (Look.epauletEdge) below it, centred on the shoulder at the origin:
 * at `show` 0 only a thin line of the edge, growing to the full patch, the edge a strip along its bottom, at 1.
 */
function drawEpaulet(ctx: Ctx, k: Look, a: number, b: number, show: number) {
  // Grows quickly at first, so a patch half shown reads as red over yellow, not a dot.
  const s = Math.sqrt(Math.min(1, Math.max(0, show)));
  if (k.epauletEdge) shape(ctx, k.epauletEdge, () => ctx.ellipse(0, b * (0.05 * s - 0.1), a * (0.18 + 0.22 * s), b * (0.05 + 0.27 * s), -0.15, 0, TAU), false);
  if (k.epaulet && s > 0.2) shape(ctx, k.epaulet, () => ctx.ellipse(a * 0.02, b * 0.05 * s, a * (0.1 + 0.28 * s), b * 0.3 * s, -0.15, 0, TAU), false);
}

function drawWing(ctx: Ctx, color: string, a: number, b: number, span: number, flap: number, sweep = 0, pointed = false, feathers?: string, stripe?: string, bend = 0, tip?: string, { wingEdge: edge, wingTipSpots: spots, wingPit: pit }: Partial<Look> = {}, under = false, broad = 0) {
  // A pointed wing narrows all the way to its tip: the trailing edge runs close under the leading edge instead of
  // bowing out toward the tail.
  let { lift, tipX } = wingReach(a, span, flap, sweep, pointed ? 'pointed' : undefined);
  // Edge-on, a set wing still has some visible thickness.
  if (Math.abs(lift) < span * 0.1) lift = span * 0.1 * (lift < 0 ? -1 : 1);
  const outline = () => {
    ctx.moveTo(a * 0.5, b * 0.25);
    // Bent at the wrist (Pose.wingBend): out and forward to the wrist, then the hand swept back from it to the tip.
    if (bend > 0) {
      const mix = (from: number, to: number) => from + (to - from) * bend;
      ctx.quadraticCurveTo(a * mix(0.4, 0.95), lift * mix(0.45, 0.2) + b * 0.25, a * mix(0.2, 0.75), lift * mix(0.75, 0.55) + b * 0.25);
      ctx.quadraticCurveTo(a * mix(0, 0.5), lift * mix(0.95, 0.85) + b * 0.25, tipX - span * 0.2 * bend, lift + b * 0.25);
      ctx.quadraticCurveTo(a * mix(-0.6, -0.1), lift * mix(0.4, 0.5) + b * 0.25, -a * 0.65, b * 0.25);
      ctx.closePath();
      return;
    }
    ctx.quadraticCurveTo(a * 0.35, lift * 0.9 + b * 0.25, tipX, lift + b * 0.25);
    if (pointed) ctx.quadraticCurveTo(-a * 0.15, lift * 0.62 + b * 0.25, -a * 0.45, b * 0.25);
    // `broad`: how far the rear edge of a level wing seen from below bows down, so it has the wing's width, not a spike's.
    else ctx.quadraticCurveTo(-a * 0.75 - PLANK * broad, lift * 0.4 + b * 0.25 - broad, -a * 0.65, b * 0.25);
    ctx.closePath();
  };
  if (stripe) {
    shape(ctx, color, outline);
    ctx.save();
    ctx.beginPath();
    outline();
    ctx.clip();
    ctx.beginPath();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = b * 0.22;
    ctx.moveTo(a * 0.05, b * 0.25);
    ctx.quadraticCurveTo(-a * 0.02, lift * 0.68 + b * 0.25, tipX * 0.8, lift * 0.86 + b * 0.25);
    ctx.stroke();
    ctx.restore();
  } else if (!feathers) shape(ctx, color, outline);
  else {
    // Two-toned: pale flight feathers along the whole trailing half and the tip, dark linings along the leading edge.
    shape(ctx, feathers, outline);
    ctx.save();
    ctx.beginPath();
    outline();
    ctx.clip();
    shape(ctx, color, () => {
      // Out past the leading edge (the clip trims it), in to the wing's middle and back along it to the body.
      ctx.moveTo(a * 0.6, b * 0.25);
      ctx.lineTo(a * 0.6, lift * 1.5 + b * 0.25);
      ctx.lineTo(tipX * 0.75, lift * 1.5 + b * 0.25);
      ctx.lineTo(tipX * 0.7, lift * 0.8 + b * 0.25);
      ctx.quadraticCurveTo(-a * 0.25, lift * 0.55 + b * 0.25, -a * 0.2, b * 0.25);
      ctx.closePath();
    }, false);
    ctx.restore();
    shape(ctx, 'transparent', outline);
  }
  if (edge && !bend) {
    ctx.save();
    ctx.beginPath();
    outline();
    ctx.clip();
    ctx.beginPath();
    ctx.strokeStyle = edge;
    ctx.lineWidth = b * 0.34;
    // Along the rear of the wing, from the tip in to the body.
    ctx.moveTo(tipX, lift + b * 0.25);
    if (pointed) ctx.quadraticCurveTo(-a * 0.15, lift * 0.62 + b * 0.25, -a * 0.45, b * 0.25);
    else ctx.quadraticCurveTo(-a * 0.75, lift * 0.4 + b * 0.25, -a * 0.65, b * 0.25);
    ctx.stroke();
    ctx.restore();
    if (!tip) shape(ctx, 'transparent', outline);
  }
  if (pit && under) {
    ctx.save();
    ctx.beginPath();
    outline();
    ctx.clip();
    shape(ctx, pit, () => ctx.ellipse(-a * 0.15, lift * 0.12 + b * 0.25, a * 0.34, Math.abs(lift) * 0.28 + b * 0.1, 0, 0, TAU), false);
    ctx.restore();
  }
  if (!tip) return;
  // The primaries (Look.wingTip): all past a line across the wing, two thirds of the way out from its root.
  const [dx, dy] = [tipX - span * 0.2 * bend, lift];
  ctx.save();
  ctx.beginPath();
  outline();
  ctx.clip();
  ctx.translate(dx * 0.64, dy * 0.64 + b * 0.25);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = tip;
  ctx.fillRect(0, -span, span, 2 * span);
  ctx.restore();
  // Halfway between the pointed wing's two edges, near the tip.
  if (spots && pointed && !bend) for (const t of [0.9, 0.77]) {
    const on = (p0: number, c: number, p1: number) => (1 - t) ** 2 * p0 + 2 * t * (1 - t) * c + t * t * p1;
    shape(ctx, spots, () => ctx.arc((on(a * 0.5, a * 0.35, tipX) + on(-a * 0.45, -a * 0.15, tipX)) / 2, (on(0, lift * 0.9, lift) + on(0, lift * 0.62, lift)) / 2 + b * 0.25, b * 0.14, 0, TAU), false);
  }
  shape(ctx, 'transparent', outline);
}

/**
 * A long wing bent at the wrist (Look.wingShape 'angled'): out and forward to the bend, then swept back to a sharp tip,
 * with a pale bar across the outer part.
 */
function drawAngledWing(ctx: Ctx, color: string, a: number, b: number, span: number, flap: number, sweep: number, bar?: string, blunt = false) {
  let { lift, tipX } = wingReach(a, span, flap, sweep, 'angled');
  if (Math.abs(lift) < span * 0.1) lift = span * 0.1 * (lift < 0 ? -1 : 1);
  const y0 = b * 0.25;
  const outline = () => {
    ctx.moveTo(a * 0.5, y0);
    ctx.quadraticCurveTo(a * 0.6, y0 + lift * 0.3, a * 0.4, y0 + lift * 0.55);
    ctx.quadraticCurveTo(a * 0.1, y0 + lift * 0.78, tipX, y0 + lift);
    // Blunt: the primaries end in a few spread fingers, along a wider hand.
    if (blunt) for (const [x, y] of [[0.05, 0.9], [-0.05, 0.93], [0.1, 0.82], [0, 0.84], [0.17, 0.73]]) ctx.lineTo(tipX + span * x, y0 + lift * y);
    ctx.quadraticCurveTo(-a * 0.3, y0 + lift * 0.6, -a * 0.4, y0 + lift * 0.42);
    ctx.lineTo(-a * 0.5, y0);
    ctx.closePath();
  };
  shape(ctx, color, outline);
  if (!bar) return;
  ctx.save();
  ctx.beginPath();
  outline();
  ctx.clip();
  // Across the outer part, half way from the bend to the tip.
  const mx = (a * 0.4 + tipX) / 2, my = y0 + lift * 0.76;
  ctx.strokeStyle = bar;
  ctx.lineWidth = a * 0.16;
  ctx.beginPath();
  ctx.moveTo(mx + a * 0.25, my + lift * 0.3);
  ctx.lineTo(mx - a * 0.25, my - lift * 0.3);
  ctx.stroke();
  ctx.restore();
}

/**
 * A wing let down off the body onto the ground beside it (Pose.drape): out from the shoulder, the flight feathers fanned
 * back along the ground at `floor`. The back above the shoulder stays bare.
 */
function drawDrapedWing(ctx: Ctx, color: string, a: number, b: number, floor: number, t: number) {
  const y = (v: number) => b * 0.1 + (v - b * 0.1) * t;
  const tips = [[-1.5, 0.1], [-1.2, 0.02], [-0.85, 0], [-0.5, 0], [-0.1, 0]].map(([x, up]) => [a * (-0.6 + (x + 0.6) * t), y(floor + b * up)]);
  shape(ctx, color, () => {
    ctx.moveTo(a * 0.55, b * 0.15);
    ctx.quadraticCurveTo(a * (0.6 + 0.25 * t), y(floor * 0.5), a * 0.45, y(floor));
    for (const [x, ty] of [...tips].reverse()) ctx.quadraticCurveTo(x + a * 0.16, ty - b * 0.02 * t, x, ty);
    ctx.quadraticCurveTo(-a * 0.7, y(-b * 0.3), -a * 0.35, b * 0.1);
    ctx.quadraticCurveTo(a * 0.1, b * 0.3, a * 0.55, b * 0.15);
    ctx.closePath();
  });
  // The flight feathers, from the wrist out to each tip.
  ctx.beginPath();
  for (const [x, ty] of tips) {
    ctx.moveTo(a * 0.3, y(-b * 0.3));
    ctx.lineTo(x, ty);
  }
  ctx.stroke();
}

/** The same wing folded: long, its tip lying back over the tail, flecked like bark (`spots`). */
function drawLongFoldedWing(ctx: Ctx, k: Look, a: number, b: number) {
  const tip = -a * (0.8 + 1.9 * k.tailLength);
  const outline = () => {
    ctx.moveTo(a * 0.6, b * 0.1);
    ctx.quadraticCurveTo(a * 0.2, b * 0.85, -a * 0.6, b * 0.55);
    ctx.lineTo(tip, b * 0.12);
    ctx.quadraticCurveTo(-a * 0.7, -b * 0.35, a * 0.05, -b * 0.45);
    ctx.quadraticCurveTo(a * 0.5, -b * 0.35, a * 0.6, b * 0.1);
    ctx.closePath();
  };
  shape(ctx, k.wing, outline);
  ctx.save();
  ctx.beginPath();
  outline();
  ctx.clip();
  if (k.spots) for (let i = 0; i < 12; i++) shape(ctx, i % 2 ? k.belly : k.body, () => ctx.ellipse(a * (0.45 - i * 0.13), b * (0.3 - 0.3 * (i % 3)), a * 0.07, b * 0.06, 0.4, 0, TAU), false);
  ctx.restore();
}

function drawHead(ctx: Ctx, bird: Bird, hr: number) {
  const k = bird.look;
  const p = bird.pose;
  const crestColor = k.cap ?? k.head;

  if (k.crest === 'pointed') {
    shape(ctx, crestColor, () => {
      ctx.moveTo(hr * 0.6, hr * 0.7);
      ctx.lineTo(-hr * (1.3 - 1.1 * p.crest), hr * (1.2 + 0.9 * p.crest));
      ctx.lineTo(-hr * 0.7, hr * 0.5);
      ctx.closePath();
    });
  } else if (k.crest === 'shaggy') {
    for (let i = 0; i < 4; i++) {
      const at = 1.3 + i * 0.45;
      shape(ctx, crestColor, () => {
        ctx.moveTo(Math.cos(at - 0.25) * hr, Math.sin(at - 0.25) * hr);
        ctx.lineTo(Math.cos(at + 0.25) * hr * (1.5 + 0.3 * p.crest), Math.sin(at + 0.25) * hr * (1.5 + 0.3 * p.crest));
        ctx.lineTo(Math.cos(at + 0.3) * hr, Math.sin(at + 0.3) * hr);
        ctx.closePath();
      });
    }
  } else if (k.crest === 'peak' && p.crest > 0) {
    // Crown feathers raised into a small peak at the back of the head; flat (not drawn) at rest.
    shape(ctx, crestColor, () => {
      ctx.moveTo(hr * 0.3, hr * 0.92);
      ctx.lineTo(-hr * (0.5 + 0.2 * p.crest), hr * (0.95 + 0.3 * p.crest));
      ctx.lineTo(-hr * 0.75, hr * 0.55);
      ctx.closePath();
    });
  } else if (k.crest === 'comb') {
    for (const [x, y] of [[-0.25, 0.95], [0.2, 1.1], [0.62, 0.9]]) shape(ctx, '#c8202a', () => ctx.arc(x * hr, y * hr, hr * 0.36, 0, TAU));
    shape(ctx, '#c8202a', () => ctx.ellipse(hr * 0.75, -hr * 0.85, hr * 0.3, hr * 0.48, 0, 0, TAU));
  }

  // Beak, behind the head circle so the gape meets the face cleanly.
  const depth = { cone: 0.75, stout: 0.95, thin: 0.32, needle: 0.2, dagger: 0.55, hook: 0.9, chisel: 0.45, crossed: 0.8, spoon: 1.25, flat: 1.3 }[k.beakShape] * hr;
  const len = k.beakLength * 2 * hr;
  // The middle of the bill off the line from its base to its tip, which stays where it is (Bird.billTip).
  const bow = 2 * (k.beakBend ?? 0) * len;
  const gape = p.beakOpen * (k.gape ?? 0.3);
  ctx.save();
  ctx.translate(hr * 0.75, 0);
  if (k.mouth && gape > 0.03) {
    // The mouth lining in the wedge between the open bill halves.
    shape(ctx, k.mouth, () => {
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(gape) * len * 0.85, Math.sin(gape) * len * 0.85);
      ctx.lineTo(Math.cos(gape) * len * 0.85, -Math.sin(gape) * len * 0.85);
      ctx.closePath();
    }, false);
  }
  // One half of the bill, and the bands across it.
  const half = (outline: () => void) => {
    shape(ctx, k.beak, outline);
    if (!k.beakBands) return;
    ctx.save();
    ctx.beginPath();
    outline();
    ctx.clip();
    for (const { color, from, to } of k.beakBands) {
      ctx.fillStyle = color;
      ctx.fillRect(len * from, -depth, len * (to - from), depth * 2);
    }
    ctx.restore();
    shape(ctx, 'transparent', outline);
  };
  ctx.save();
  ctx.rotate(gape);
  half(() => {
    ctx.moveTo(0, depth / 2);
    if (k.beakShape === 'hook') {
      ctx.quadraticCurveTo(len * 0.9, depth / 2, len, -depth * 0.4);
      ctx.lineTo(len * 0.72, -depth * 0.02);
    } else if (k.beakShape === 'crossed') {
      ctx.quadraticCurveTo(len * 0.8, depth * 0.5, len, -depth * 0.5);
      ctx.quadraticCurveTo(len * 0.7, depth * 0.05, len * 0.45, -depth * 0.05);
    } else if (k.beakShape === 'spoon') {
      // Dished along the top, then deeper again toward a broad, rounded tip.
      ctx.quadraticCurveTo(len * 0.3, depth * 0.26, len * 0.6, depth * 0.36);
      ctx.bezierCurveTo(len * 0.8, depth * 0.56, len, depth * 0.5, len, 0);
    } else if (k.beakShape === 'flat') {
      ctx.quadraticCurveTo(len * 0.35, depth * 0.22, len * 0.75, depth * 0.21);
      ctx.quadraticCurveTo(len, depth * 0.21, len, 0);
    } else if (bow) {
      ctx.quadraticCurveTo(len * 0.55, bow + depth * 0.3, len, 0);
      ctx.quadraticCurveTo(len * 0.55, bow, 0, 0);
    } else {
      ctx.lineTo(len, 0);
    }
    ctx.lineTo(0, 0);
    ctx.closePath();
  });
  ctx.restore();
  if (p.tongue > 0 && k.tongueReach) {
    // Out along the half-open bill, past its tip by the species' sourced reach at full stretch (to scale with the
    // drawn body: units per meter of real length). A swing to the side shows as the tip bending off the bill line.
    const out = p.tongue * k.tongueReach * (bird.size / k.length);
    const tip = len + out;
    ctx.save();
    ctx.rotate(gape / 2);
    ctx.strokeStyle = '#d9707a';
    ctx.lineWidth = depth * 0.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(len * 0.3, 0);
    ctx.quadraticCurveTo(len + out * 0.5, 0, tip - Math.abs(p.tongueSide) * out * 0.25, p.tongueSide * out * 0.6);
    ctx.stroke();
    ctx.restore();
  }
  ctx.rotate(-gape);
  if (k.pouch) {
    // A throat pouch slung under the lower bill, bulging when it holds fish.
    const sag = depth * (p.carry ? 2.2 : 0.9) + depth * 2.5 * p.throat;
    shape(ctx, k.pouch, () => {
      ctx.moveTo(-hr * 0.4, -depth * 0.2);
      ctx.quadraticCurveTo(len * 0.35, -depth / 2 - sag * 2, len * 0.85, -depth * 0.3);
      ctx.lineTo(0, -depth / 2);
      ctx.closePath();
    });
  }
  // Pushed sideways, a crossed bill's lower half slides across the upper one, the way its tip points: a shift, not a gape.
  if (k.beakShape === 'crossed') {
    ctx.translate(0, p.jaw * depth * 0.6);
    ctx.rotate(p.jaw * 0.2);
  }
  half(() => {
    if (k.beakShape === 'crossed') {
      // Its tip curves up past the upper one's, on the side nearer us.
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.55, 0, len * 0.93, depth * 0.45);
      ctx.quadraticCurveTo(len * 0.75, -depth * 0.45, 0, -depth / 2);
      ctx.closePath();
      return;
    }
    ctx.moveTo(0, 0);
    if (k.beakShape === 'spoon') {
      ctx.lineTo(len * 0.97, 0);
      ctx.bezierCurveTo(len * 0.97, -depth * 0.42, len * 0.8, -depth * 0.45, len * 0.6, -depth * 0.28);
      ctx.quadraticCurveTo(len * 0.3, -depth * 0.25, 0, -depth / 2);
      ctx.closePath();
      return;
    }
    if (bow) {
      ctx.quadraticCurveTo(len * 0.55, bow, len * 0.98, 0);
      ctx.quadraticCurveTo(len * 0.55, bow - depth * 0.3, 0, -depth / 2);
      ctx.closePath();
      return;
    }
    ctx.lineTo(len * (k.beakShape === 'hook' ? 0.75 : 0.96), 0);
    if (k.beakShape === 'flat') ctx.quadraticCurveTo(len * 0.96, -depth * 0.18, len * 0.72, -depth * 0.18);
    ctx.lineTo(0, -depth / 2);
    ctx.closePath();
  });
  ctx.restore();

  // Cocked (headTilt), the back of the crown stands out.
  // With a `puff` crest (a Bufflehead's), the raised feathers make the whole back of the head bigger.
  const crown = (0.14 * Math.abs(p.headTilt) + (k.crest === 'puff' ? 0.35 * p.crest : 0)) * hr;
  shape(ctx, k.head, () => ctx.ellipse(-crown * 0.6, crown * 0.8, hr + crown, hr, 2.2, 0, TAU));
  if (k.crest === 'fan') {
    // A crest that grows from a thin stripe trailing behind the head (lowered) to a round disc larger than the rest of
    // the head (raised): the white (cap) is the crest itself, edged in the head colour, and widens with it. Its front
    // edge stays behind the eye.
    const c = p.crest;
    const cx = -hr * (1.25 - 0.65 * c), cy = hr * (0.35 + 0.35 * c);
    const rx = hr * (1.3 + 0.15 * c), ry = hr * (0.45 + 1.1 * c);
    shape(ctx, k.head, () => ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU));
    if (k.cap) shape(ctx, k.cap, () => ctx.ellipse(cx - hr * (0.15 + 0.1 * c), cy, rx * (0.8 - 0.08 * c), ry * (0.62 + 0.02 * c), 0, 0, TAU), false);
  } else if (k.cap && (!k.capHides || p.crest > 0)) {
    shape(ctx, k.cap, () => {
      // A Bufflehead's white is a wedge at the back of the head, behind the eye.
      const puff = k.crest === 'puff';
      if (puff) ctx.ellipse(-crown * 0.6, crown * 0.8, hr + crown, hr, 2.2, 1.25 - 2.2, Math.PI + 0.35 - 2.2);
      else ctx.arc(0, 0, hr, k.capHides ? 0.9 : 0.35, k.capHides ? 2.7 : Math.PI);
      ctx.closePath();
    }, false);
    if (k.capParted) shape(ctx, k.head, () => {
      ctx.moveTo(hr * 0.5, 0);
      ctx.arc(0, 0, hr, 1, 2.3);
      ctx.lineTo(-hr * 0.6, -hr * 0.1);
      ctx.closePath();
    }, false);
  }
  if (k.throat && !k.pouch && p.throat > 0) {
    // A gorget flared: its feathers stand out from the chin in a bib below the head, longest at the back corner.
    const f = p.throat;
    shape(ctx, k.throat, () => {
      ctx.moveTo(hr * 0.95, -hr * 0.1);
      ctx.quadraticCurveTo(hr * 0.75, -hr * (0.8 + 0.5 * f), hr * 0.1, -hr * (0.95 + 0.6 * f));
      ctx.lineTo(-hr * (0.4 + 0.65 * f), -hr * (0.9 + 0.65 * f));
      ctx.lineTo(-hr * 0.6, -hr * 0.4);
      ctx.closePath();
    });
  }
  // Rolled over (headTilt), the face slides down or up the head: the eye with it, the throat out of sight or into view.
  const slide = hr * 0.95 * (Math.sin(0.21 - p.headTilt) - Math.sin(0.21));
  if (k.throat) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, TAU);
    ctx.clip();
    shape(ctx, k.throat, () => {
      const up = slide > 0 ? 0.6 * slide : slide;
      ctx.moveTo(hr * 0.99, up - hr * 0.15);
      ctx.lineTo(-hr * 0.5, up - hr * 0.86);
      ctx.lineTo(-hr * 0.5, -hr);
      ctx.lineTo(hr, -hr);
      ctx.closePath();
    }, false);
    ctx.restore();
  }
  if (k.forehead) shape(ctx, k.forehead, () => {
    ctx.moveTo(hr * 0.98, hr * 0.18);
    ctx.arc(0, 0, hr, 0.18, 1.25);
    ctx.lineTo(hr * 0.05, hr * 0.28);
    ctx.closePath();
  }, false);
  if (k.nape) shape(ctx, k.nape, () => {
    ctx.arc(0, 0, hr, 2.05, 2.85);
    ctx.arc(0, 0, hr * 0.55, 2.85, 2.05, true);
    ctx.closePath();
  }, false);
  if (k.mustache) shape(ctx, k.mustache, () => {
    ctx.moveTo(hr * 0.9, -hr * 0.12);
    ctx.lineTo(-hr * 0.25, -hr * 0.3);
    ctx.lineTo(-hr * 0.2, -hr * 0.62);
    ctx.lineTo(hr * 0.84, -hr * 0.34);
    ctx.closePath();
  }, false);
  if (k.eyeLine) {
    ctx.save();
    ctx.strokeStyle = k.eyeLine;
    ctx.lineWidth = hr * 0.24;
    ctx.beginPath();
    ctx.moveTo(hr * 0.85, hr * 0.12);
    ctx.lineTo(-hr * 0.8, hr * 0.38);
    ctx.stroke();
    ctx.restore();
  }
  if (k.headStreaks) {
    ctx.save();
    ctx.strokeStyle = k.headStreaks;
    ctx.lineWidth = hr * 0.09;
    ctx.beginPath();
    // Short strokes along the crown, the nape and behind the eye, each inside the outline.
    for (const [x, y] of [[0.3, 0.72], [-0.02, 0.8], [-0.35, 0.68], [0.05, 0.5], [-0.3, 0.36], [-0.66, 0.42], [-0.1, 0.12], [-0.5, 0.06], [-0.8, 0.08], [-0.24, -0.2], [-0.62, -0.3], [-0.3, -0.52]]) {
      ctx.moveTo(hr * (x + 0.08), hr * (y + 0.05));
      ctx.lineTo(hr * (x - 0.12), hr * (y - 0.08));
    }
    ctx.stroke();
    ctx.restore();
  }
  if (k.cheek) shape(ctx, k.cheek, () => ctx.ellipse(-hr * 0.35, -hr * 0.2, hr * 0.36, hr * 0.46, 0, 0, TAU), false);
  if (k.faceSpot) shape(ctx, k.faceSpot, () => ctx.arc(hr * 0.66, -hr * 0.16, hr * 0.22, 0, TAU), false);
  if (k.cheekPatch) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, TAU);
    ctx.clip();
    shape(ctx, k.cheekPatch, () => ctx.ellipse(hr * 0.05, -hr * 0.36, hr * 0.92, hr * 0.44, -0.05, 0, TAU), false);
    if (k.cheekLine) {
      ctx.strokeStyle = k.cheekLine;
      ctx.lineWidth = hr * 0.2;
      ctx.beginPath();
      ctx.moveTo(hr * 0.95, -hr * 0.22);
      ctx.lineTo(-hr * 0.85, -hr * 0.38);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (k.faceBars) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, TAU);
    ctx.clip();
    const { color, at, width } = k.faceBars;
    // Down from the eye, drawing in a little.
    for (const x of at) shape(ctx, color, () => {
      ctx.moveTo(hr * (x - width / 2), hr * 0.25);
      ctx.lineTo(hr * (x + width / 2), hr * 0.25);
      ctx.lineTo(hr * (x + width * 0.3), -hr * 0.8);
      ctx.lineTo(hr * (x - width * 0.3), -hr * 0.8);
      ctx.closePath();
    }, false);
    ctx.restore();
  }
  if (k.mask) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, TAU);
    ctx.clip();
    // The same shape twice, the pale one higher, so it shows as a border along the top.
    for (const [color, up] of [[k.maskEdge, 0.24], [k.mask, 0]] as const) {
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(hr * 1.1, hr * (0.42 + up));
      ctx.quadraticCurveTo(0, hr * (0.62 + up), -hr * 0.75, hr * (0.25 + up));
      ctx.quadraticCurveTo(-hr * 0.85, -hr * 0.35, -hr * 0.2, -hr * 0.42);
      ctx.lineTo(hr * 1.1, -hr * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  if (k.crest === 'plume') {
    ctx.save();
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = hr * 0.22;
    ctx.beginPath();
    ctx.moveTo(hr * 0.2, hr * 0.9);
    ctx.quadraticCurveTo(hr * 0.3, hr * 1.7, hr * 1.0, hr * 1.6);
    ctx.stroke();
    ctx.restore();
    shape(ctx, '#1c1c1c', () => ctx.arc(hr * 1.05, hr * 1.55, hr * 0.26, 0, TAU), false);
  }
  if (k.gape && p.beakOpen > 0.05) {
    // The mouth split back into the face to under the eye, the small bill's halves at its corners (drawn above).
    shape(ctx, k.mouth ?? '#222', () => {
      ctx.moveTo(-hr * 0.1, -hr * 0.25);
      ctx.arc(0, 0, hr * 1.04, -k.gape! * p.beakOpen, k.gape! * p.beakOpen * 0.35);
      ctx.closePath();
    });
  }
  const eye = Math.max(hr * 0.17, 0.07);
  // Inside the outline, its ring too.
  const eyeY = Math.min(hr * 0.2 + slide, hr * 0.6);
  if (k.eyeMark) shape(ctx, k.eyeMark, () => ctx.ellipse(hr * 0.06, eyeY - hr * 0.12, hr * 0.36, hr * 0.13, -0.45, 0, TAU), false);
  if (k.eyeRing) shape(ctx, k.eyeRing, () => ctx.arc(hr * 0.3, eyeY, eye * 1.6, 0, TAU), false);
  // Squinting, the lids close over the eye to a slit.
  if (p.eyeShut) shape(ctx, k.eye, () => ctx.ellipse(hr * 0.3, eyeY, eye * (1 + 0.5 * p.eyeShut), eye * (1 - 0.8 * p.eyeShut), 0, 0, TAU), false);
  else shape(ctx, k.eye, () => ctx.arc(hr * 0.3, eyeY, eye, 0, TAU), false);
  if (k.eye !== '#111111' && !p.eyeShut) shape(ctx, '#111', () => ctx.arc(hr * 0.3, eyeY, eye * 0.5, 0, TAU), false);

  if (p.carry && !p.carryInFeet && !p.underfoot && !p.headTurn) {
    ctx.translate(hr * 0.75 + len * 0.9, 0);
    if (p.swallow > 0) {
      // Lengthwise, head in, the part already down the bill out of sight.
      const down = p.swallow * bird.size * 0.3;
      ctx.beginPath();
      ctx.rect(-len * 0.45, -bird.size, bird.size, bird.size * 2);
      ctx.clip();
      ctx.translate(-down - len * 0.45 * p.swallow, 0);
      ctx.rotate(Math.PI / 2);
    }
    drawHeld(ctx, bird, p.carry, len);
  }
}

/** What the bill, `len` long, holds: the context is at its tip and turned as the head is. */
function drawHeld(ctx: Ctx, bird: Bird, item: Item, len: number) {
  const { pose: p, look: k } = bird;
  // Held by the middle, a little in from the tip of the bill, instead of by the end.
  if (p.carryGrip) ctx.translate(-len * 0.2 * p.carryGrip, 0);
  if (p.carryTurn) ctx.rotate(p.carryTurn);
  if (p.carryGrip) ctx.translate(0, bird.size * 0.135 * p.carryGrip);
  if (k.bigInsects && item === 'insect') drawBigInsect(ctx, bird.size);
  else drawItem(ctx, item, bird.size * (k.itemScale ?? 1) * (item === 'fish' ? k.catchSize ?? 1 : 1));
}

/**
 * An owl's head turned away from profile (Look.frontEyes, Pose.headTurn): both eyes, the bill and the ear tufts carried
 * round the ball of the head, those on the far side out of sight. Meets drawHead's profile at 0.
 */
function drawTurnedOwlHead(ctx: Ctx, bird: Bird, hr: number) {
  const k = bird.look, p = bird.pose;
  // Where the bill points: c forward or back along the scene, s at us or away.
  const c = Math.cos(p.headTurn), s = Math.sin(p.headTurn), front = Math.abs(s);
  const up = hr * Math.sin(p.head);
  const depth = 0.9 * hr, tip = c * (hr * 0.75 + k.beakLength * 2 * hr);
  const bill = () => shape(ctx, k.beak, () => {
    // Its root is out at the edge of the head from the side, so only as much of it shows as in profile.
    const x = c * hr * (0.92 - 0.2 * front), w = hr * 0.2 * front * (c < 0 ? -1 : 1);
    const top = up + depth * (0.32 - 0.17 * front), low = up - depth * 0.3 * Math.abs(c);
    ctx.moveTo(x, top);
    // From the side the ridge curves over to the hooked tip; from the front it widens to both sides first.
    ctx.quadraticCurveTo(x + (tip - x) * 0.9 + w, top - (top - low) * 0.5 * front, tip, up - depth * (0.4 + 0.2 * front));
    ctx.quadraticCurveTo(x + (tip - x) * 0.6, low, x - w, low);
    ctx.closePath();
  });
  if (k.crest === 'pointed') {
    for (const side of [-1, 1]) {
      const x = side * s * hr * 0.6, w = hr * 0.28 * front;
      shape(ctx, k.cap ?? k.head, () => {
        ctx.moveTo(x + c * hr * 0.6 + w, hr * 0.7);
        ctx.lineTo(x * 1.35 - c * hr * (1.3 - 1.1 * p.crest), hr * (1.2 + 0.9 * p.crest) + hr * 0.2 * front);
        ctx.lineTo(x - c * hr * 0.7 - w, hr * 0.5);
        ctx.closePath();
      });
    }
  }
  if (s <= 0) bill();
  shape(ctx, k.head, () => ctx.arc(0, 0, hr, 0, TAU));
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, hr, 0, TAU);
  ctx.clip();
  if (k.cap && (!k.capHides || p.crest > 0)) shape(ctx, k.cap, () => {
    ctx.arc(0, 0, hr, 0.35 * Math.min(1, 1 + c), Math.PI - 0.35 * Math.min(1, 1 - c));
    ctx.closePath();
  }, false);
  if (k.throat && s > -0.7) shape(ctx, k.throat, () => ctx.ellipse(c * hr * 0.55, -hr * 0.85, hr * 0.75, hr * 0.45, 0, 0, TAU), false);
  // From the side the near eye sits well back on the head; from the front the two look out side by side, in a wider ring.
  const apart = 1.266 - 0.75 * front;
  const r = Math.max(hr * 0.17, 0.07) * (1 + 0.2 * front);
  const y = hr * 0.2 + up;
  const eyes = [-apart, apart].map((e) => ({ x: hr * Math.cos(p.headTurn + e), z: Math.sin(p.headTurn + e) })).filter((e) => e.z > 0.1);
  const disc = (color: string, size: number) => {
    for (const { x, z } of eyes) shape(ctx, color, () => ctx.ellipse(x, y, size * Math.min(1, z + 0.05), size, 0, 0, TAU), false);
  };
  if (k.eyeRing) disc(k.eyeRing, r * (1.6 + 0.5 * front));
  disc(k.eye, r);
  disc('#111', r * 0.5);
  ctx.restore();
  if (s > 0) bill();
}

/** How far level set wings slant along the body for each unit they stand off it. */
const PLANK = 3.5;

/** A catch in the feet: a fish head first, centered on them, the rest a bundle, `size` times the usual (Pose.carrySize); `pinned` lies flat under a standing bird. */
function drawInFeet(ctx: Ctx, item: Item, s: number, x: number, y: number, pinned = false, size = 1) {
  ctx.save();
  // A fish is drawn hanging by the head, 0.27 long; the rest lying level with their tops at 0.
  const fish = item === 'fish' || item === 'bigFish' ? HELD_FISH[item] : 0;
  if (fish) {
    ctx.translate(x + s * (fish * 0.135 + (pinned ? 0.06 : 0)), y);
    ctx.rotate(-Math.PI / 2);
    s *= fish;
  } else if (pinned) ctx.translate(x + s * 0.06, y + s * (0.06 + 0.12 * (size - 1)));
  else {
    // A big one is carried lengthwise under the feet, gripped by its back.
    ctx.translate(x, y + (size > 1 ? s * 0.05 : 0));
    if (size <= 1) ctx.rotate(Math.PI / 2);
  }
  drawItem(ctx, item, s * size);
  ctx.restore();
}

/**
 * A flying bird's two legs let down (Pose.feet) from the hip to the talons, one a little ahead of the other: feathered
 * thighs, bare shanks and spread toes with claws.
 */
function drawFlyingLegs(ctx: Ctx, bird: Bird) {
  const { hip, foot } = bird.frame;
  const { carry, carryInFeet, pitch, feet } = bird.pose;
  const L = bird.size;
  const grip = carry && carryInFeet;
  // What it holds hangs closer to level than the body does.
  const level = -pitch * 0.6;
  if (grip) {
    ctx.save();
    ctx.translate(foot.x, foot.y);
    ctx.rotate(level);
    drawInFeet(ctx, carry, L, 0, 0, false, bird.pose.carrySize);
    ctx.restore();
  }
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (color: string, width: number, pts: [number, number][]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = L * width;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  for (const far of [1, 0]) {
    // One foot ahead of the other along the fish, or the two spread a little apart.
    const apart = (far - 0.5) * L * (grip ? 0.13 : 0.08);
    const across = grip ? level : Math.max(0, feet - 1);
    const tx = foot.x + apart * Math.cos(across), ty = foot.y + apart * Math.sin(across);
    const hx = hip.x + (far - 0.5) * L * 0.05;
    const angle = Math.atan2(ty - hip.y, tx - hx);
    const len = Math.hypot(tx - hx, ty - hip.y);
    ctx.save();
    ctx.translate(hx, hip.y);
    ctx.rotate(angle);
    line(OUTLINE, 0.075, [[0, 0], [len * 0.5, 0]]);
    line(bird.look.belly, 0.06, [[0, 0], [len * 0.5, 0]]);
    // Shank, foot and toes in one piece, outlined together; closed round a catch, spread without one.
    const ankle = grip ? len : len * 0.8;
    const toes = [-0.05, 0, 0.05].map((y) => [ankle + (grip ? L * 0.035 : len * 0.16), (grip ? 0.8 : 1) * y * L] as [number, number]);
    for (const [color, w] of [[OUTLINE, 0.014], [bird.look.legs, 0]] as const) {
      line(color, 0.036 + w, [[len * 0.45, 0], [ankle, 0]]);
      for (const toe of toes) line(color, 0.026 + w, [[ankle, 0], toe]);
    }
    for (const [x, y] of toes) line('#1c1c1c', 0.015, [[x, y], [x + L * 0.022, y * 0.85]]);
    ctx.restore();
  }
  ctx.restore();
}

function drawTail(ctx: Ctx, k: Look, a: number, b: number, angle: number, fan: number, hunch = 0, sway = 0) {
  // Cocked up by a hunched bird, the coverts lift with it and it stands clear of the back.
  const len = k.tailLength * 2 * a * (1 + 1.6 * hunch);
  const spread = Math.max(fan, k.tailShape === 'fan' ? 0.6 : 0);
  const w0 = b * 0.3;
  const w1 = b * (0.35 + 1.1 * spread);
  ctx.save();
  // Swung toward us it lies lower and forward over the flank, a little larger; swung away, higher behind the back and smaller.
  const s = Math.sin(sway);
  ctx.translate(-a * (0.8 - 0.3 * Math.abs(s)), b * (0.1 + 0.4 * hunch - (s > 0 ? 0.45 : 0.65) * s));
  ctx.rotate(-angle);
  ctx.scale(1 + 0.12 * s, 1 + 0.12 * s);
  const outline = () => {
    ctx.moveTo(0, w0);
    if (k.tailShape === 'pointed') {
      ctx.lineTo(-len * 0.8, w1);
      ctx.lineTo(-len * 1.1, 0);
      ctx.lineTo(-len * 0.8, -w1);
    } else if (k.tailShape === 'plumes') {
      ctx.lineTo(-len * 0.3, w1 * 0.7);
      ctx.lineTo(-len * 0.42, w0 * 0.5);
      ctx.quadraticCurveTo(-len * 0.8, w0 * 0.35, -len * 1.1, w0 * 0.7);
      ctx.quadraticCurveTo(-len * 0.8, -w0 * 0.1, -len * 0.42, -w0 * 0.3);
      ctx.lineTo(-len * 0.3, -w1 * 0.7);
    } else if (k.tailShape === 'forked') {
      ctx.lineTo(-len, w1);
      ctx.lineTo(-len * (1 - (k.tailFork ?? 0.2)), 0);
      ctx.lineTo(-len, -w1);
    } else {
      ctx.lineTo(-len, w1);
      // Spread, a tail with pale corners is drawn rounded, as a fan of feathers.
      if (k.tailCorners) ctx.quadraticCurveTo(-len * (1 + 0.45 * spread), 0, -len, -w1);
      else ctx.lineTo(-len, -w1);
    }
    ctx.lineTo(0, -w0);
    // Its root rounded into the rump where a swing toward us shows it.
    if (s > 0) ctx.quadraticCurveTo(w0 * 1.6, 0, 0, w0);
    ctx.closePath();
  };
  shape(ctx, k.tail, outline);
  if (k.tailEdge) {
    // A pointed tail is widest short of its tip.
    const end = k.tailShape === 'pointed' ? len * 0.8 : len;
    // Shut, most of them are under the darker feathers of the middle, if it hides them.
    const most = k.tailEdgeWidth ?? 0.4;
    const wide = k.tailEdgeHides ? 0.05 + (most - 0.05) * Math.min(1, spread / 0.3) : most;
    for (const s of [1, -1])
      shape(ctx, k.tailEdge, () => {
        ctx.moveTo(0, s * w0);
        ctx.lineTo(-end, s * w1);
        ctx.lineTo(-end, s * w1 * (1 - wide));
        ctx.lineTo(0, s * w0 * (1 - wide * 0.625));
        ctx.closePath();
      }, false);
    shape(ctx, 'transparent', outline);
  }
  if (k.tailCorners) {
    // The tips of the outer feathers, all but covered while the tail is closed.
    const in_ = 1 - 0.55 * spread, up = 1 - 0.05 - 0.17 * spread;
    for (const side of [1, -1])
      shape(ctx, k.tailCorners, () => {
        ctx.moveTo(-len, side * w1);
        ctx.quadraticCurveTo(-len * (1 + 0.12 * spread), side * w1 * (1 + in_) / 2, -len * (1 + 0.16 * spread), side * w1 * in_);
        ctx.lineTo(-len * up, side * (w0 + (w1 - w0) * up));
        ctx.closePath();
      }, false);
    // The feathers of the fan.
    if (spread > 0.3)
      for (const f of [-0.6, -0.2, 0.2, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(-len * 0.25, f * w0);
        ctx.lineTo(-len * (1 + 0.2 * spread * (1 - f * f)), f * w1);
        ctx.stroke();
      }
    shape(ctx, 'transparent', outline);
    // In the bird's own shade on the far side.
    if (s < 0) shape(ctx, `rgba(0,0,0,${-0.3 * s})`, outline, false);
  }
  if (k.tailBand) {
    // The last quarter of the tail, clipped to its outline, or bars with the tail's own color between them.
    const bars = k.tailBars ?? 1;
    ctx.save();
    ctx.beginPath();
    outline();
    ctx.clip();
    shape(ctx, k.tailBand, () => {
      ctx.rect(-len * 1.2, -w1 * 1.2, len * (bars > 1 ? 0.3 : 0.45), w1 * 2.4);
      for (let i = 1; i < bars; i++) ctx.rect(-len * (0.9 - 0.13 * i), -w1 * 1.2, len * 0.05, w1 * 2.4);
    }, false);
    ctx.restore();
    shape(ctx, 'transparent', outline);
  }
  ctx.restore();
}

/** Past this depth (Bird.depth) a bird's feet are clear in front of what is rooted along y 0. */
const IN_FRONT = 0.2;

/** Every bird of a flock and the others in its story, those farther off first: any behind the conifer, then the tree over them, then the rest, with the shrub's brush over those in it. */
export function drawBirds(ctx: Ctx, birds: Bird[]) {
  const behind = birds.filter((b) => b.behind);
  for (const b of behind) drawBird(ctx, b);
  if (behind.length) conifer(ctx, behind[0].world.habitat);
  for (const b of behind) for (const other of b.party) drawBird(ctx, other);
  const draw = (b: Bird) => {
    if ((b.afloat || b.submerged) && b.depth < 0) {
      // Farther out on the water than the edge of it we look in at: what is above its own waterline, then the rest dim
      // under the surface. Tipped up out there, its head is under a surface we look at from above.
      const part = (from: number, to: number, alpha: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(b.pos.x - 50, from, 100, to - from);
        ctx.clip();
        ctx.globalAlpha = alpha;
        drawBird(ctx, b);
        ctx.restore();
      };
      // One going under is already below the edge of the water we look in at.
      if (b.submerged) part(-50, 0, 1);
      part(b.submerged || b.pose.pitch < -0.35 ? 0 : -50, -b.depth, 0.45);
      part(-b.depth, 100, 1);
    } else drawBird(ctx, b);
  };
  // The brush under the shrub, once: after the birds in it or beyond it, before those with their feet in front of its roots.
  let brush = false;
  const brushOnce = () => {
    if (!brush && birds.length) drawBrush(ctx, birds[0].world.habitat);
    brush = true;
  };
  for (const b of birds.filter((b) => !b.behind).sort((p, q) => p.depth - q.depth)) {
    if (b.depth > IN_FRONT) brushOnce();
    // Another that swims by farther out goes behind it.
    const beyond = (o: Bird) => o.afloat && o.depth < b.depth;
    b.party.filter(beyond).forEach(draw);
    draw(b);
    for (const other of b.party) if (!beyond(other)) drawBird(ctx, other);
  }
  brushOnce();
}

/** Look.backStripes: two lines from the shoulder back along the body. */
function stripeBack(ctx: Ctx, color: string, a: number, b: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = b * 0.11;
  ctx.beginPath();
  for (const y of [0.52, 0.2]) {
    ctx.moveTo(a * 0.42, b * y);
    ctx.quadraticCurveTo(-a * 0.15, b * (y + 0.12), -a * 0.66, b * (y - 0.16));
  }
  ctx.stroke();
  ctx.restore();
}

export function drawBird(ctx: Ctx, bird: Bird) {
  const p = bird.pose;
  const k = bird.look;
  const L = bird.size;
  // a, b: body half-length and half-depth. Shared with Bird so it knows where its own bill is.
  const { a, b, hr, legFull, cy, hx, hy } = bird.frame;
  const flying = bird.airborne;
  const afloat = bird.afloat;
  const cos = Math.cos(p.pitch);
  const sin = Math.sin(p.pitch);

  // Running on the water (a coot's patter): the body rides up out of it and the feet slap the surface below.
  const lift = afloat ? (p.patter || 0) * b * 1.1 : 0;

  ctx.save();
  // Gone into an opening (a swift into a hollow tree): only what is above its rim shows.
  if (bird.rim) {
    ctx.beginPath();
    ctx.rect(bird.pos.x - 50, bird.rim.y, 100, 100);
    ctx.clip();
  }
  // In among leaves (Pose.cover): it shows only through one gap in them, round its head and breast, closed at 1.
  if (p.cover) {
    const head = bird.headPoint();
    ctx.beginPath();
    ctx.arc(head.x - p.facing * L * 0.07, head.y - L * 0.06 - bird.depth, L * (1 - p.cover), 0, TAU);
    ctx.clip();
  }
  if (p.murk) ctx.globalAlpha *= 1 - 0.9 * p.murk;
  ctx.translate(bird.pos.x, bird.pos.y + lift - bird.depth);
  ctx.rotate(p.rotation + p.shake);
  const s = 1 + 0.2 * p.near;
  ctx.scale(p.facing * s * endOn(p.yaw), s);
  ctx.lineCap = ctx.lineJoin = 'round';

  if (lift > 0) {
    // From under the belly, or the more upright the body, from its lower end.
    const back = a * (0.05 + 0.65 * clamp((p.pitch - 0.4) / 0.5, 0, 1));
    const hipX = -back * cos + b * 0.55 * sin;
    const hipY = cy - back * sin - b * 0.55 * cos;
    ctx.strokeStyle = k.legs;
    ctx.lineWidth = Math.max(0.15, L * 0.03);
    // One foot down on the water, the other swung up behind or ahead, in turn; a lobed foot is drawn broad.
    for (const side of [-1, 1]) {
      const s = side * p.stride;
      const fx = s * L * 0.2 - L * 0.05;
      const fy = -lift + Math.max(0, s) * L * 0.08;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(fx, fy);
      ctx.moveTo(fx - L * 0.05, fy);
      ctx.lineTo(fx + L * 0.11, fy);
      ctx.stroke();
    }
  }

  // Tipped up, its feet kick at the surface to hold its place.
  for (const foot of bird.tippedFeet ?? []) {
    ctx.strokeStyle = k.legs;
    ctx.lineWidth = Math.max(0.15, L * 0.035);
    ctx.beginPath();
    ctx.moveTo(b * 0.55 * sin, cy);
    ctx.lineTo(foot.x, foot.y);
    ctx.lineTo(foot.x - L * 0.05, foot.y + L * 0.05);
    ctx.stroke();
  }

  // Legs stay planted while the body pitches above them.
  const standing = !flying && !afloat && !bird.submerged;
  // A catch in the feet of a standing bird is pinned under them, where the bill comes down to it: on legs too short to
  // show it under the belly, out at the toes on the ground, and against the edge of a perch.
  const pinned = standing && p.carry && p.carryInFeet;
  const short = pinned ? Math.max(0, 0.12 - k.legLength) : 0;
  if (pinned) drawInFeet(ctx, p.carry!, L, bird.onGround ? L * 9 * short : 0, L * (0.05 - (bird.onGround ? 0 : 3 * short)), true, p.carrySize);
  // Let down for a landing, or not yet drawn up after takeoff (Pose.stand).
  const letDown = flying && p.stand > 0 && p.feet <= 0.05;
  if (standing || letDown) {
    const hipX = -a * 0.05 * cos + b * 0.55 * sin;
    const hipY = cy - a * 0.05 * sin - b * 0.55 * cos;
    ctx.strokeStyle = k.legs;
    ctx.lineWidth = Math.max(0.12, L * 0.022);
    for (const [side, kick] of [[-1, p.kickFar], [1, p.kickNear]]) {
      // One leg drawn up into the belly: the knee just shows, and the other foot stands under the body.
      const up = side === 1 ? p.legUp || 0 : 0;
      if (up === 1) continue;
      // Feet apart to either side of what it holds down.
      let fx = side * (p.stride * L * 0.16 + L * (p.underfoot || (pinned && (p.carry === 'fish' || p.carry === 'bigFish')) ? 0.075 : 0.03)) * (1 - (p.legUp || 0)) - kick * L * 0.4;
      let fy = Math.max(0, side * p.stride) * L * 0.05 + Math.abs(kick) * L * 0.06 + (pinned ? L * 0.1 : 0) + up * hipY * 0.9;
      // Trailing, the foot points on back along the leg.
      let bend: [number, number] | null = null, toe = 1;
      if (letDown && k.legsTrail) {
        const { joint, foot, under } = bird.trailingLeg(fx);
        bend = [joint.x, joint.y];
        [fx, fy, toe] = [foot.x, foot.y, under];
      }
      // Tucked-up legs come out of the belly, and reach a little ahead at the last.
      else if (letDown) fx += legFull * 0.25 * Math.sin(Math.PI * clamp((p.stand - 0.6) / 0.4, 0, 1));
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      if (bend) ctx.lineTo(...bend);
      ctx.lineTo(fx, fy);
      ctx.moveTo(fx - L * 0.03 * toe, fy);
      ctx.lineTo(fx + L * 0.09 * toe, fy);
      ctx.stroke();
    }
    // Held down between the feet, on the perch.
    if (p.carry && p.underfoot) {
      ctx.save();
      ctx.translate(L * 0.01, L * 0.03);
      drawItem(ctx, p.carry, L * 1.4);
      ctx.restore();
    }
  }

  ctx.translate(0, cy);
  ctx.rotate(p.pitch);
  // Rolled about its long axis, the bird shows edge-on: thinner across the body, in the body's own frame, so a
  // head-down diver's twist doesn't shorten it.
  if (p.roll) ctx.scale(1, Math.cos(p.roll));
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = L * 0.012;

  const span = bird.wingLength;
  const open = p.wings === 'open';
  // Each wing at its own height when the bird tips or holds them out to either side (see Pose.wingTilt).
  const tilt = p.wingTilt || 0;
  // Level set wings (FlightProfile.fromBelow) show their length as if seen from a quarter ahead too: the near one slants
  // back and the far one forward, one long straight plank through the shoulders. Gone as the wings leave level or beat.
  const plank = bird.flight.fromBelow && bird.airborne ? PLANK * clamp(-tilt / bird.flight.fromBelow, 0, 1) * clamp(1 - Math.abs(p.flap) / 0.4, 0, 1) : 0;
  const slant = () => ctx.transform(1, 0, -plank, 1, plank * b * 0.25, 0);

  // Past straight up (a pigeon's clap) the wings lean together over the back, one from either side, and their tips strike.
  const meet = clamp((p.flap - 1) / 0.3, 0, 1) * a * 0.65;
  const lean = (side: 1 | -1) => ctx.transform(1, 0, (-side * meet) / span, 1, side * meet * (1 + (b * 0.25) / span), 0);

  // Feet kick behind the body as it swims under water (held still by a bird that only flies there).
  if (bird.submerged) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      // Together, one foot just shows past the other.
      const swing = (bird.diving.kicksTogether ? 1 : side) * p.stride * 0.6 - 0.55 + (bird.diving.kicksTogether ? 0.12 * side : 0);
      const hx0 = -a * 0.7;
      const hy0 = -b * 0.45;
      const fx = hx0 - Math.cos(swing) * L * 0.23;
      const fy = hy0 + Math.sin(swing) * L * 0.23;
      // The shank and the spread foot, broad side to the stroke, over a dark edge: gray feet were lost against the water.
      for (const [color, edge] of [['#16242e', L * 0.022], [k.legs, 0]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = L * 0.03 + edge;
        ctx.beginPath();
        ctx.moveTo(hx0, hy0);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.lineWidth = L * 0.045 + edge;
        ctx.beginPath();
        ctx.moveTo(fx - Math.sin(swing) * L * 0.06, fy - Math.cos(swing) * L * 0.06);
        ctx.lineTo(fx + Math.sin(swing) * L * 0.06, fy + Math.cos(swing) * L * 0.06);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (flying && k.feetTrail && !letDown) {
    // Two broad webbed feet side by side on their shanks, clear below the tail and out past its tip.
    const web = -a * (0.8 + 2 * k.tailLength) - L * 0.01;
    for (const far of [1, 0]) {
      const y = -b * (0.62 - 0.26 * far);
      const x = web - far * L * 0.035;
      ctx.save();
      ctx.strokeStyle = k.legs;
      ctx.lineWidth = L * 0.03;
      ctx.beginPath();
      ctx.moveTo(-a * 0.6, -b * 0.45);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
      const len = k.feetTrail * L;
      shape(ctx, k.legs, () => {
        ctx.moveTo(x + L * 0.02, y);
        ctx.lineTo(x - len, y + len * 0.42);
        // The webs' edge scalloped between three toes.
        ctx.quadraticCurveTo(x - len * 0.82, y + len * 0.2, x - len * 1.1, y);
        ctx.quadraticCurveTo(x - len * 0.82, y - len * 0.2, x - len, y - len * 0.42);
        ctx.closePath();
      });
    }
  } else if (flying && k.legsTrail && !letDown) {
    ctx.save();
    ctx.strokeStyle = k.legs;
    ctx.lineWidth = Math.max(0.12, L * 0.022);
    ctx.beginPath();
    ctx.moveTo(-a * 0.3, -b * 0.5);
    ctx.lineTo(-a - legFull * 0.95, -b * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  if (open) {
    ctx.save();
    ctx.translate(a * 0.12, 0);
    slant();
    if (meet) lean(1);
    // Seen through the air a far wing is paler; set level it is as dark as the near one, so the two read as one plank.
    ctx.globalAlpha = plank ? 1 : 0.8;
    if (k.wingShape === 'angled' || k.wingShape === 'kinked') drawAngledWing(ctx, p.bank < 0 ? k.wing : (k.underwing ?? k.wing), a, b, span, p.flap + tilt, p.sweep, k.wingBar, k.wingShape === 'kinked');
    // The far wing shows its underside, unless the bird banks its back toward us.
    // Part way (a bird rocking on its wings) the one fades into the other.
    else {
      const alpha = ctx.globalAlpha;
      if (p.bank > -1) drawWing(ctx, k.underwing ?? k.wing, a, b, span, p.flap + tilt, p.sweep, k.wingShape === 'pointed', k.flightFeathers, undefined, p.wingBend, k.wingTip, k, true);
      ctx.globalAlpha = alpha * Math.min(1, -p.bank);
      if (p.bank < 0) drawWing(ctx, k.wing, a, b, span, p.flap + tilt, p.sweep, k.wingShape === 'pointed', undefined, k.wingStripe, 0, k.wingTip, k);
    }
    ctx.restore();
  }

  // Swung toward us, the tail is in front of the rump and wing: drawn after them, below.
  const tail = () => drawTail(ctx, k, a, b, p.tailAngle, p.tailFan, p.hunch, p.tailSway);
  if (p.tailSway <= 0) tail();
  if (flying && p.feet > 0.05) drawFlyingLegs(ctx, bird);

  // Lying on its belly, the ground is this far below the body's middle.
  const floor = -cy;
  if (p.drape > 0) {
    ctx.save();
    ctx.translate(a * 0.45, 0);
    drawDrapedWing(ctx, k.wing, a, b, floor + b * 0.12, p.drape);
    ctx.restore();
  }

  // Fluffed out, the feather tips stand clear of the back and rump, shorter if only a little.
  if (p.puff > 0)
    for (let i = 0; i < 9; i++) {
      const at = 0.75 + i * 0.27;
      const [x, y] = [Math.cos(at) * a, Math.sin(at) * b];
      shape(ctx, k.body, () => ctx.ellipse(x, y, b * 0.24 * Math.min(1, 2 * p.puff), b * 0.13 * p.puff, at + 0.9, 0, TAU));
    }

  // Body, with belly and markings clipped to its outline.
  shape(ctx, k.body, () => ctx.ellipse(0, 0, a, b, 0, 0, TAU));
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, a, b, 0, 0, TAU);
  ctx.clip();
  if (k.rump) shape(ctx, k.rump, () => ctx.ellipse(-a * 0.85, b * 0.4, a * 0.32, b * 0.55, 0, 0, TAU), false);
  shape(ctx, k.belly, () => ctx.ellipse(a * 0.05, b * 0.7 * (p.bank - 1), a, b * (0.7 + 0.35 * p.bank), 0, 0, TAU), false);
  if (k.sides) shape(ctx, k.sides, () => ctx.ellipse(-a * 0.15, -b * 0.3, a * 0.75, b * 0.36, 0.12, 0, TAU), false);
  if (k.breast) shape(ctx, k.breast, () => ctx.arc(a * 0.62, -b * 0.2, b * 0.85, 0, TAU), false);
  if (k.band) shape(ctx, k.band, () => ctx.rect(a * 0.3, -b, a * (k.band2 ? 0.16 : 0.22), b * 2), false);
  if (k.band2) shape(ctx, k.band2, () => ctx.rect(a * 0.66, -b, a * 0.15, b * 2), false);
  // Under the root of the wing: covered by it, except as it is raised.
  if (k.wingPit && open) shape(ctx, k.wingPit, () => ctx.ellipse(-a * 0.08, b * 0.02, a * 0.42, b * 0.34, 0, 0, TAU), false);
  if (k.spots) {
    const step = k.spotBars ? 0.08 : 0.2;
    for (let i = 0; i * step < 1.25; i++) {
      const [x, y] = [-a * 0.55 + i * a * step, -b * (0.3 + 0.28 * (i % 2))];
      shape(ctx, k.spots, () => (k.spotBars ? ctx.ellipse(x, y, b * 0.025, b * 0.2, 0, 0, TAU) : ctx.arc(x, y, b * 0.08, 0, TAU)), false);
    }
  }
  if (k.backStripes && open) stripeBack(ctx, k.backStripes, a, b);
  ctx.restore();

  if (p.carry && p.carryInFeet && !pinned && !(flying && p.feet > 0.05)) drawInFeet(ctx, p.carry, L, bird.frame.foot.x, bird.frame.foot.y, false, p.carrySize);

  // Neck and head. The neck angle is in the bird's frame, so the head stays level when the body tips.
  const nx = a * 0.7;
  const ny = b * 0.3;
  // Neck and breast swollen in a display, bulging forward over the water.
  const swollen = k.pouch || k.throat || k.crop || k.airSac ? 0 : p.throat || 0;
  if (swollen > 0) shape(ctx, k.breast ?? k.body, () => ctx.ellipse(a * (0.62 + 0.3 * swollen), b * (0.2 + 0.2 * swollen), b * (0.5 + 0.3 * swollen), b * (0.55 + 0.4 * swollen), 0, 0, TAU));
  ctx.save();
  // An owl's is the color of its back: in the head's, its round end shows as a second head when the first bobs down.
  ctx.strokeStyle = k.neck ?? (k.neckLength > 0.25 || k.frontEyes ? k.body : k.head);
  ctx.lineWidth = hr * (1.5 + swollen);
  ctx.beginPath();
  ctx.moveTo(nx, ny);
  const [dx, dy, bow] = [hx - nx, hy - ny, 0.6 * p.neckCurve];
  if (bow) ctx.bezierCurveTo(nx + dx * 0.3 + dy * bow, ny + dy * 0.3 - dx * bow, nx + dx * 0.7 - dy * bow, ny + dy * 0.7 + dx * bow, hx, hy);
  else ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.restore();
  // The throat puffed out: a round bulge from the breast to the chin, in the neck's color.
  if (p.throat && k.crop) {
    // Out in front of the neck, not behind it, whichever way the neck points.
    const up = Math.atan2(hy - ny, hx - nx);
    const [out, down] = [hr * 0.8 * p.throat, hr * 0.25 * p.throat];
    shape(ctx, k.neck ?? k.head, () => ctx.ellipse((nx + hx) / 2 + out * Math.sin(up) - down * Math.cos(up), (ny + hy) / 2 - out * Math.cos(up) - down * Math.sin(up), hr * (0.75 + 0.4 * p.throat), Math.hypot(hx - nx, hy - ny) * 0.5 + hr * 0.6 * p.throat, up - Math.PI / 2, 0, TAU));
  }

  if (p.throat && k.airSac) {
    // Out in front of the neck, below the chin, where the head doesn't cover it.
    const up = Math.atan2(hy - ny, hx - nx);
    const [x, y] = [(nx + hx) / 2 + hr * 0.45 * Math.sin(up), (ny + hy) / 2 - hr * 0.45 * Math.cos(up)];
    for (const [size, color] of [[0.95, '#f4f1e8'], [0.62, k.airSac]] as const) shape(ctx, color, () => ctx.arc(x, y - hr * 0.5, hr * size * p.throat, 0, TAU), false);
  }

  ctx.save();
  ctx.translate(hx, hy);
  // Turned, the head is foreshortened along the scene's x (see Bird.alongHead).
  ctx.rotate(-p.pitch);
  // The head itself stays round however far it turns; only the face and the bill narrow.
  if (p.headTurn && k.frontEyes) drawTurnedOwlHead(ctx, bird, hr);
  else {
    if (p.headTurn) shape(ctx, k.head, () => ctx.arc(0, 0, hr, 0, TAU));
    ctx.scale(Math.cos(p.headTurn) || 0.01, 1);
    ctx.rotate(p.head);
    drawHead(ctx, bird, hr);
  }
  ctx.restore();
  if (p.headTurn && p.carry && !p.carryInFeet && !p.underfoot) {
    // Swung round with a turned head, the catch goes over with the bill but isn't foreshortened with it.
    const len = k.beakLength * hr * 2;
    const [tip, turned] = [hr * 0.75 + len * 0.9, Math.cos(p.headTurn)];
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-p.pitch);
    ctx.translate(tip * Math.cos(p.head) * turned, tip * Math.sin(p.head));
    ctx.rotate(p.head);
    drawHeld(ctx, bird, p.carry, len);
    ctx.restore();
  }

  if (open && (k.wingShape === 'angled' || k.wingShape === 'kinked')) drawAngledWing(ctx, p.bank > 0 ? (k.underwing ?? k.wing) : k.wing, a, b, span, p.flap - tilt, p.sweep, k.wingBar, k.wingShape === 'kinked');
  else if (k.wingShape === 'angled') drawLongFoldedWing(ctx, k, a, b);
  else if (open) {
    // Banked to show its underside, the near wing does too.
    ctx.save();
    slant();
    if (meet) lean(-1);
    if (p.bank < 1) drawWing(ctx, k.wing, a, b, span, p.flap - tilt, p.sweep, k.wingShape === 'pointed', k.flightFeathers, k.wingStripe, p.wingBend, k.wingTip, k, false, (plank / PLANK) * span * 0.2);
    ctx.globalAlpha *= Math.min(1, p.bank);
    if (p.bank > 0) drawWing(ctx, k.underwing ?? k.belly, a, b, span, p.flap - tilt, p.sweep, k.wingShape === 'pointed', k.flightFeathers, undefined, 0, k.wingTip, k, true);
    ctx.restore();
  } else if (p.drape > 0) drawDrapedWing(ctx, k.wing, a, b, floor, p.drape);
  else {
    // Drawn across the front, it slides round to the breast and up toward the bill.
    const across = p.wingAcross;
    ctx.save();
    ctx.translate(a * 0.42 * across, -b * 0.62 * across);
    const folded = () => ctx.ellipse(-a * 0.12, b * 0.12, a * 0.72, b * 0.55, -0.12, 0, TAU);
    shape(ctx, k.wing, folded);
    if (k.wingTip) {
      ctx.save();
      ctx.beginPath();
      folded();
      ctx.clip();
      shape(ctx, k.wingTip, () => ctx.rect(-a, -b, a * 0.42, 2 * b), false);
      if (k.wingTipSpots) for (const x of [-0.76, -0.64]) shape(ctx, k.wingTipSpots, () => ctx.arc(a * x, b * 0.14, b * 0.07, 0, TAU), false);
      ctx.restore();
      shape(ctx, 'transparent', folded);
    }
    if (k.wingSpots) for (const [x, y] of [[-0.62, 0.2], [-0.45, -0.02], [-0.38, 0.3], [-0.2, 0.08], [-0.05, 0.32]]) shape(ctx, k.wingSpots, () => ctx.arc(x * a, y * b, b * 0.08, 0, TAU), false);
    if (k.backStripes) stripeBack(ctx, k.backStripes, a, b);
    if (k.wingBar) {
      ctx.save();
      ctx.strokeStyle = k.wingBar;
      ctx.lineWidth = b * 0.12;
      ctx.beginPath();
      ctx.moveTo(a * 0.1, b * 0.35);
      ctx.lineTo(a * 0.02, -b * 0.15);
      ctx.moveTo(-a * 0.2, b * 0.4);
      ctx.lineTo(-a * 0.28, -b * 0.12);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  if (p.tailSway > 0) tail();
  // A shoulder patch at the front top of the wing, where it joins the body, open or folded.
  if (k.epaulet || k.epauletEdge) {
    ctx.save();
    ctx.translate(a * 0.28, b * 0.3);
    drawEpaulet(ctx, k, a, b, p.epaulet);
    ctx.restore();
  }

  ctx.restore();
  if (p.cover > 0.4 && p.cover < 1) drawLeavesAround(ctx, bird);
}

/** The leaves round the gap a bird in a shrub shows through (Pose.cover): over the edge of the gap, and across its breast. None outside the shrub. */
function drawLeavesAround(ctx: Ctx, bird: Bird) {
  const L = bird.size;
  const head = bird.headPoint();
  const x = head.x - bird.pose.facing * L * 0.07;
  const y = head.y - L * 0.06 - bird.depth;
  const r = L * (1 - bird.pose.cover);
  for (let i = 0; i < 26; i++) {
    // The first 18 round the edge, the rest over the lower part.
    const turn = i < 18 ? (i / 18) * TAU : Math.PI * (1.12 + (i - 18) * 0.1);
    const out = i < 18 ? r * (1 + 0.12 * Math.sin(i * 5)) : r * 0.72;
    const [lx, ly] = [x + Math.cos(turn) * out, y + Math.sin(turn) * out];
    if (!bird.world.habitat.foliage.some((c) => Math.hypot(lx - c.x, ly - c.y) < c.r)) continue;
    ctx.fillStyle = ['#4f8a4a', '#3b7139', '#5b9a54'][i % 3];
    ctx.beginPath();
    ctx.ellipse(lx, ly, L * 0.1, L * 0.055, turn + i * 1.7, 0, TAU);
    ctx.fill();
  }
}
