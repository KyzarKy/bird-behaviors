/** The yard's conifer: drawn with the scene, and again over a bird behind it (Bird.behind). */
import { BOUGH_BEND, type Bough, type Habitat } from '../birds/core/World';

type Ctx = CanvasRenderingContext2D;

export function trunk(ctx: Ctx, t: Habitat['trunks'][number]) {
  ctx.fillStyle = t.color;
  ctx.fillRect(t.x - t.width / 2, 0, t.width, t.top - 0.6);
  ctx.beginPath();
  ctx.moveTo(t.x - t.width / 2, t.top - 0.7);
  ctx.lineTo(t.x - t.width * 0.1, t.top);
  ctx.lineTo(t.x + t.width / 2, t.top - 0.7);
  ctx.fill();
}

/** The tree again, just as the scene has it, to hide what is behind it: its twigs are all inside the boughs. */
export function conifer(ctx: Ctx, { trunks, boughs = [] }: Habitat) {
  for (const t of trunks) if (t.x === boughs[0]?.x) trunk(ctx, t);
  for (const b of boughs) bough(ctx, b);
}

/** One layer of a conifer's crown (Habitat.boughs): sides sweeping out to its tips, and a lower edge of tips hanging in a shallow curve. */
export function bough(ctx: Ctx, { x, top, shoulder, y, half, tips, color }: Bough) {
  const tip = (k: number) => ({ x: x + half * k, y: y - 1.3 * (1 - k * k) });
  const out = shoulder + (half - shoulder) * BOUGH_BEND.out, up = y + (top - y) * BOUGH_BEND.up;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - shoulder, top);
  ctx.quadraticCurveTo(x - out, up, x - half, y);
  for (let i = 1; i < tips; i++) {
    const a = tip(-1 + (2 * (i - 1)) / (tips - 1)), b = tip(-1 + (2 * i) / (tips - 1));
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 1.1 };
    ctx.quadraticCurveTo((a.x + mid.x) / 2, a.y + 0.2, mid.x, mid.y);
    ctx.quadraticCurveTo((b.x + mid.x) / 2, b.y + 0.2, b.x, b.y);
  }
  ctx.quadraticCurveTo(x + out, up, x + shoulder, top);
  ctx.fill();
}
