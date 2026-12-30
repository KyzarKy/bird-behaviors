import type { Habitat } from '../birds/core/World';

type Ctx = CanvasRenderingContext2D;

/** The brush under the shrub (Habitat.brush), rooted along y 0: over a bird in it, under one standing nearer the viewer (see drawBirds). */
export function drawBrush(ctx: Ctx, { brush }: Habitat) {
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
}
