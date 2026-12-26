import { useEffect, useRef } from 'react';
import { Flock, FLOCK_ZOOM } from '../birds/core/Flock';
import { STAGE } from '../birds/core/World';
import { drawBirds } from '../render/drawBird';
import { drawFoodBack, drawFoodFront } from '../render/drawFood';
import { drawBackdrop, drawForeground } from '../render/drawWorld';
import { withRandom } from '../birds/core/seed';
import { clock, getDev, setDev, STEP } from './dev';
import type { Playback } from './playback';

const HEIGHT = STAGE.top - STAGE.bottom;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** How quickly the camera pans after a flock (the share of the way it closes per second): slowly, so it doesn't jerk. */
export const FLOCK_PAN = 1.5;

interface Props {
  /** One bird, or a flock. */
  flock: Flock;
  /** Zoom in on a single bird. A flock is always framed whole. */
  closeUp: boolean;
  onBehaviorChange: (key: string | null) => void;
  /** A dev mode replay: the simulation draws from this and takes the tests' fixed steps (see dev.ts). */
  rand?: () => number;
  /** A dev mode recording: played back frame by frame, with nothing simulated (see playback.ts). */
  playback?: Playback;
}

/** Owns the animation loop: steps the simulation and paints it. */
export function Stage({ flock, closeUp, onBehaviorChange, rand, playback }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Read through a ref so changing controls does not restart the loop.
  const live = useRef({ closeUp, onBehaviorChange });
  live.current = { closeUp, onBehaviorChange };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const cam = { x: STAGE.width / 2, y: STAGE.bottom + HEIGHT / 2, zoom: 1 };
    let last = performance.now();
    let shown: string | null | undefined;
    let raf = 0;
    let owed = 0;
    let steps = 0;
    clock.t = playback?.t ?? 0;
    const step = () => {
      withRandom(rand!, () => flock.update(STEP));
      clock.t = ++steps * STEP;
    };
    // In dev mode the flock is in the console as `flock`, to look into.
    if (getDev().on) Object.assign(globalThis, { flock });

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const real = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playback) {
        const dev = getDev();
        if (dev.skip !== null) {
          playback.seek(dev.skip);
          setDev({ skip: null });
        } else if (!dev.paused) playback.advance(real * dev.speed);
        clock.t = playback.t;
      } else if (rand) {
        const dev = getDev();
        if (dev.skip !== null) {
          while (clock.t < dev.skip - 1e-9) step();
          setDev({ skip: null });
        } else if (!dev.paused) {
          for (owed += real * dev.speed; owed >= STEP; owed -= STEP) step();
        }
      } else if (real > 0) flock.update(real);
      const bird = flock.lead;
      const world = bird.world;
      // A flock shows what it is doing together, not what each bird does on its own.
      const doing = flock.on ? flock.current : bird.current;
      if (doing !== shown) live.current.onBehaviorChange((shown = doing));

      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round((canvas.clientWidth * dpr * HEIGHT) / STAGE.width);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (!w) return;

      // Camera: ease toward the bird, or toward the flock, never showing past the edge of the stage. On a flock it
      // holds one zoom and pans slowly: zooming in and out as birds come and go is hard to watch.
      const aim = flock.on ? frameFlock(flock) : { x: bird.pos.x, y: bird.pos.y + bird.size * 0.5, zoom: live.current.closeUp ? 2.4 : 1 };
      cam.zoom += (aim.zoom - cam.zoom) * Math.min(1, real * 4);
      const halfW = STAGE.width / 2 / cam.zoom;
      const halfH = HEIGHT / 2 / cam.zoom;
      const follow = Math.min(1, real * (flock.on ? FLOCK_PAN : 5));
      cam.x += (aim.x - cam.x) * follow;
      cam.y += (aim.y - cam.y) * follow;
      cam.x = clamp(cam.x, halfW, STAGE.width - halfW);
      cam.y = clamp(cam.y, STAGE.bottom + halfH, STAGE.top - halfH);

      const k = (w / STAGE.width) * cam.zoom;
      ctx.setTransform(k, 0, 0, -k, w / 2 - cam.x * k, h / 2 + cam.y * k);
      drawBackdrop(ctx, world);
      drawFoodBack(ctx, world);
      drawBirds(ctx, flock.birds);
      drawFoodFront(ctx, world);
      drawForeground(ctx, world);

      // In a flock several may call at once: a bubble that would cover one already drawn is left out.
      const bubbles: [number, number, number][] = [];
      for (const bird of flock.birds.flatMap((b) => [b, ...b.party])) {
        if (!bird.pose.speech) continue;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cssW = w / dpr;
        ctx.font = '600 14px system-ui, sans-serif';
        const at = (w / 2 + (bird.pos.x - cam.x) * k) / dpr;
        const wide = (bird.size * k) / dpr / 2;
        // A bird out of the frame has no bubble: it would point at nothing.
        if (at < -wide || at > cssW + wide) continue;
        const tw = ctx.measureText(bird.pose.speech).width + 16;
        const sx = clamp(at - tw / 2, 4, cssW - tw - 4);
        const sy = Math.max(4, (h / 2 - (bird.pos.y + bird.size * 1.25 - cam.y) * k) / dpr - 26);
        if (bubbles.some(([x, y, wd]) => sx < x + wd && x < sx + tw && Math.abs(sy - y) < 24)) continue;
        bubbles.push([sx, sy, tw]);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(sx, sy, tw, 24, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#222';
        ctx.textBaseline = 'middle';
        ctx.fillText(bird.pose.speech, sx + 8, sy + 12.5);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [flock, rand, playback]);

  return <canvas ref={canvasRef} className="block aspect-[100/62] w-full rounded-2xl border border-border bg-muted" aria-label={`Animated ${flock.lead.world.habitat.name}`} />;
}

/**
 * Where the camera looks on a flock, at FLOCK_ZOOM: the middle of the room the birds keep to while each goes about
 * its own business (see Flock.area), so it stays put while they move about in it, else the middle of the flock.
 */
export function frameFlock(flock: Flock) {
  const a = flock.current ? null : flock.area;
  if (a) {
    const pad = Flock.pad(Math.max(...flock.birds.map((b) => b.size)));
    return { x: (a.x[0] + a.x[1]) / 2, y: (a.y[0] - pad.below + a.y[1] + pad.above) / 2, zoom: FLOCK_ZOOM };
  }
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const b of flock.birds) {
    const pad = Flock.pad(b.size);
    x0 = Math.min(x0, b.pos.x - pad.x);
    x1 = Math.max(x1, b.pos.x + pad.x);
    y0 = Math.min(y0, b.pos.y - pad.below);
    y1 = Math.max(y1, b.pos.y + pad.above);
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, zoom: FLOCK_ZOOM };
}
