import { STAGE } from '../birds/core/World';

type Ctx = CanvasRenderingContext2D;
interface Box { x: [number, number]; y: [number, number] }

const pictures = new Map<string, { canvas: HTMLCanvasElement; scale: number }>();

/**
 * Scenery that never changes, drawn once into a picture and that picture put on the stage from then on: for art of so many
 * small shapes that drawing them all in every frame is slow on a phone. `key` names it, and `box` is all the room it takes,
 * in stage units. `draw` gets the same y-up context in stage units as everything else.
 */
export function still(ctx: Ctx, key: string, box: Box, draw: (ctx: Ctx) => void) {
  // Outside a browser (the tests) there is nothing to draw the picture on.
  if (typeof document === 'undefined') return draw(ctx);
  const { a } = ctx.getTransform();
  // Drawn a little larger than it shows, in steps of half a doubling, so a zooming camera only now and then redraws it.
  const scale = 2 ** (Math.ceil(Math.log2(Math.abs(a)) * 2) / 2);
  const [x0, x1] = [Math.max(0, box.x[0]), Math.min(STAGE.width, box.x[1])];
  const [y0, y1] = box.y;
  let picture = pictures.get(key);
  if (picture?.scale !== scale) {
    const canvas = picture?.canvas ?? document.createElement('canvas');
    canvas.width = Math.ceil((x1 - x0) * scale);
    canvas.height = Math.ceil((y1 - y0) * scale);
    const own = canvas.getContext('2d');
    if (!own) return draw(ctx);
    own.setTransform(scale, 0, 0, -scale, -x0 * scale, y1 * scale);
    draw(own);
    pictures.set(key, (picture = { canvas, scale }));
  }
  ctx.save();
  // The picture's rows run down, the stage's up.
  ctx.translate(x0, y1);
  ctx.scale(1, -1);
  ctx.drawImage(picture.canvas, 0, 0, picture.canvas.width / scale, picture.canvas.height / scale);
  ctx.restore();
}
