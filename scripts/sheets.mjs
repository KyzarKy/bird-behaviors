// Contact sheets: how every feeding behavior looks, one PNG per bird, scene and behavior.
//   npm run sheets -- <outdir> [regex] [--peek]
// The regex is matched against "Common name scene key", e.g. "Pewee" or "Creeper yard|Kingfisher beach hoverHunt".
// Each sheet starts with a map of the whole scene: the bird's path (blue), the food's site (dashed orange box), every take (red X),
// and where the hunted animal was drawn (green dots). The path turns magenta where the bird moves backward, against the way it
// faces, on foot, on the water or under it, or in the air for longer than a turn. The map's caption names what else no bird does (a
// jump from one place to another, a stop in midair: src/birds/core/motion.ts), and meta.json lists it as `odd`.
// --peek starts each behavior with the food showing in a peek (green ring on the map), to check that the bird goes for that one
// and the animal doesn't jump somewhere else before it is taken.
// After the map come up to 29 frames following the bird, always including the frame at each take. Each frame has the same overlays.
// meta.json in <outdir> has the label, description, length and takes of every sheet, plus `backward` (seconds moving backward)
// and, with --peek, `peek`: "taken" (the one that showed), "ignored" (it hid and the bird went for another) or "jumped".
// --all adds every other behavior (displays, flight, songs, flock behaviors). A flock behavior is run by a grown flock and
// framed on the whole flock (with --close, on the first bird); the trace has every bird.
// --seed=N picks the run (default 1): the same seed gives the same run, so a burst can be aimed from an earlier sheet.
// Close-up, burst and seed runs get their own file names (-close, -burst, -s<N>) and don't overwrite the plain sheet.
// --flock has a whole flock do a behavior that one bird or a flock can do (`flock: 'either'`); one bird does it otherwise.
// --female shows the species' female plumage, where it has one (-female in the file name).
// --close zooms in on the bird, about a third of the frame across, to judge its stance or pose.
// --burst=t0:t1 fills the sheet with frames 0.1 s apart from t0 to t1 seconds, for rhythm (probing, drumming, wingbeats);
// it implies --all. --burst=t0:t1:0.05 sets another gap, for what is over in a moment (a landing).
// Every sheet also gets <sheet>.trace.json, recorded by src/birds/core/trace.ts (the claim checks in
// src/birds/claims.test.ts read the same trace): `rows`, the bird every 1/30 s (position, `alt` above the ground or
// water, the pose, speed along the path, `state`: air, under, afloat, wading, ground or perch, and the bill tip, in stage
// units); `events`, each change of state with the pose then and `peakAlt` (a dive's entry angle and the height it fell
// from); `pecks`, every peck() with its count and depth. `size` is the drawn body length, so heights read in body
// lengths. `rows`, `events` and `pecks` are the first bird's; `birds` has the same for every bird of a flock.
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const bad = args.find((a) => a.startsWith('--') && !/^--(peek|all|close|female|flock|seed=\d+|burst=[\d.]+:[\d.]+(:[\d.]+)?)$/.test(a));
if (bad) throw new Error(`unknown option ${bad}: use --peek, --all, --close, --female, --flock, --seed=N, --burst=t0:t1[:gap]`);
const withPeek = args.includes('--peek');
const close = args.includes('--close');
const female = args.includes('--female');
const together = args.includes('--flock');
const seed = Number(args.find((a) => a.startsWith('--seed='))?.slice(7) ?? 1);
const burst = args.find((a) => a.startsWith('--burst='))?.slice(8).split(':').map(Number) ?? null;
const all = args.includes('--all') || !!burst;
const [out, filter = ''] = args.filter((a) => !a.startsWith('--'));
if (!out) throw new Error('usage: npm run sheets -- <outdir> [regex]');
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(server.resolvedUrls.local[0]);
const list = await page.evaluate(async (all) => {
  const { SPECIES } = await import('/src/birds/taxonomy/index.ts');
  const { behaviorsOf } = await import('/src/birds/core/reflect.ts');
  const { HABITATS } = await import('/src/birds/core/World.ts');
  const { inScene } = await import('/src/ui/season.ts');
  const rows = [];
  for (const cls of SPECIES)
    for (const scene of Object.keys(HABITATS).filter((h) => inScene(cls, h)))
      for (const b of behaviorsOf(cls).filter((b) => all || b.spec.feeding)) rows.push([cls.taxon.common, scene, b.key]);
  return rows;
}, all);
const todo = list.filter((r) => new RegExp(filter, 'i').test(r.join(' ')));
console.log(todo.length, 'sheets');
const meta = [];
try {
for (const [name, scene, key] of todo) {
  const res = await page.evaluate(
    async ([name, scene, key, withPeek, burst, close, seed, female, together]) => {
      const { SPECIES } = await import('/src/birds/taxonomy/index.ts');
      const { behaviorsOf } = await import('/src/birds/core/reflect.ts');
      const { HABITATS, World, STAGE, peekSpot } = await import('/src/birds/core/World.ts');
      const { foodsIn, FOODS } = await import('/src/birds/core/food.ts');
      const { drawBirds } = await import('/src/render/drawBird.ts');
      const { Flock } = await import('/src/birds/core/Flock.ts');
      const { seededRandom } = await import('/src/birds/core/seed.ts');
      const { runTraced } = await import('/src/birds/core/trace.ts');
      const { MotionWatch } = await import('/src/birds/core/motion.ts');
      const { drawFoodBack, drawFoodFront } = await import('/src/render/drawFood.ts');
      const { drawBackdrop, drawForeground } = await import('/src/render/drawWorld.ts');
      // The same run every time for the same seed, so a burst window picked from one sheet catches the same moment in the
      // next. Seeded after every import, so it doesn't matter which sheet loaded a module first.
      const realRandom = Math.random;
      Math.random = seededRandom(seed);
      const cls = SPECIES.find((c) => c.taxon.common === name);
      const spec = behaviorsOf(cls).find((b) => b.key === key).spec;
      const kinds = foodsIn(spec, scene);
      const kind = kinds[0] ?? null;
      const bird = new cls(new World(HABITATS[scene]), true, female ? 'female' : 'adult');
      if (bird.missing(key)) return (Math.random = realRandom), null;
      const flock = spec.flock === true || (spec.flock && together) ? new Flock(bird) : null;
      if (flock) flock.grow();
      const birds = flock ? flock.birds : [bird];
      // --close zooms in until the bird is about a third of the frame across, to judge a stance or a pose.
      const W = 330, H = 205, ZOOM = close ? Math.max(2.6, Math.min(10, 28 / bird.size)) : flock ? 1.2 : 2.6;
      // A flock is framed whole, except in a close-up, which follows the first bird.
      const wide = flock && !close;
      const HEIGHT = STAGE.top - STAGE.bottom;
      const path = [];
      const takes = [];
      // Where the hunted animal was drawn each frame, and where a peek showed it at the start.
      const preyPath = [];
      let peekAt = null;
      let t = 0;
      const eat = bird.world.eat.bind(bird.world);
      bird.world.eat = (k, at, by) => (takes.push([+t.toFixed(2), +at.x.toFixed(1), +(at.y - (by?.depth ?? 0)).toFixed(1)]), eat(k, at, by)); // where it is drawn: a bird nearer the viewer is lower

      // The food's site, the path so far and the takes so far, in world units (`px` is one screen pixel).
      const overlay = (ctx, px, upTo) => {
        // Every food it lists: the one it is on now, and the others where the scene has them.
        const sites = [bird.meal?.site, ...kinds.filter((k) => k !== bird.meal?.kind).map((k) => bird.world.site(k))];
        ctx.lineWidth = 1.5 * px;
        if (spec.at) sites.push(bird.world.place(spec.at));
        for (const site of sites.filter(Boolean)) {
          const s = site.spread ?? 0;
          ctx.strokeStyle = '#e8870e';
          ctx.setLineDash([4 * px, 3 * px]);
          ctx.strokeRect(site.x[0], site.y - s - 0.3, site.x[1] - site.x[0], 2 * s + 0.6);
          ctx.setLineDash([]);
        }
        const shown = path.filter((p) => p.t <= upTo);
        for (let i = 1; i < shown.length; i++) {
          ctx.strokeStyle = shown[i].back ? 'rgba(220,0,200,0.9)' : 'rgba(30,90,220,0.7)';
          ctx.beginPath();
          ctx.moveTo(shown[i - 1].x, shown[i - 1].y);
          ctx.lineTo(shown[i].x, shown[i].y);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(20,150,40,0.8)';
        for (const p of preyPath.filter((p) => p.t <= upTo)) ctx.fillRect(p.x - px, p.y - px, 2 * px, 2 * px);
        if (peekAt) {
          ctx.strokeStyle = 'rgba(20,150,40,0.9)';
          ctx.beginPath();
          ctx.arc(peekAt.x, peekAt.y, 5 * px, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = '#e01010';
        ctx.lineWidth = 2 * px;
        for (const [tt, x, y] of takes.filter(([tt]) => tt <= upTo)) {
          const r = 4 * px;
          ctx.beginPath();
          ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x - r, y + r); ctx.lineTo(x + r, y - r);
          ctx.stroke();
        }
      };
      const scene_ = (ctx) => {
        drawBackdrop(ctx, bird.world);
        drawFoodBack(ctx, bird.world);
        drawBirds(ctx, birds);
        drawFoodFront(ctx, bird.world);
        drawForeground(ctx, bird.world);
      };
      const caption = (ctx, text) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(0, 0, W, 16);
        ctx.fillStyle = '#000';
        ctx.font = '11px sans-serif';
        ctx.fillText(text, 4, 12);
      };
      const frames = [];
      // Drawing takes no numbers from the run's seed (something drawn may call Math.random), so the trace matches the
      // claim checks' run of the same seed, which draws nothing.
      const drawRandom = seededRandom(seed + 7919);
      const snap = (take = false) => {
        const runRandom = Math.random;
        Math.random = drawRandom;
        try { draw(take); } finally { Math.random = runRandom; }
      };
      const draw = (take) => {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');
        const halfW = STAGE.width / 2 / ZOOM, halfH = HEIGHT / 2 / ZOOM;
        const at = wide ? flock.center() : bird.pos;
        const cx = Math.max(halfW, Math.min(STAGE.width - halfW, at.x));
        // Centered on the bird, or between its back and its bill when the bill reaches down past its feet (an upend, a dive).
        const low = Math.min(bird.pos.y, bird.billTip().y);
        const cy = Math.max(STAGE.bottom + halfH, Math.min(STAGE.top - halfH, wide ? at.y + bird.size : (bird.pos.y + bird.size + low) / 2));
        const k = (W / STAGE.width) * ZOOM;
        ctx.setTransform(k, 0, 0, -k, W / 2 - cx * k, H / 2 + cy * k);
        scene_(ctx);
        overlay(ctx, 1 / k, t);
        // A bubble over each bird calling or singing (the app draws the words; here a note for a song, the call's
        // first word otherwise), so a flock's calling shows on the sheet. Only while its bill is open: the app keeps
        // the words up a while after, and a flock's would pile up, so the birds calling at that moment can't be told.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.font = '600 9px sans-serif';
        for (const b of birds.flatMap((o) => [o, ...o.party])) {
          // A call shows while the bill is open, or the crop swollen (a pigeon coos with its bill shut); a sound that is not its voice (a nighthawk's wing boom) for as long as it lasts.
          const voice = [b.ecology.call, b.ecology.song].includes(b.pose.speech) || b.pose.speech?.startsWith('\u266a');
          if (!b.pose.speech || (voice && b.pose.beakOpen < 0.2 && !(b.look.crop && b.pose.throat >= 0.5))) continue;
          const sung = b.pose.speech.startsWith('\u266a') || b.pose.speech === b.ecology.song;
          const word = sung ? (b.pose.speech.match(/^\u266a+/)?.[0] ?? '\u266a') : b.pose.speech.replace(/^an? /, '').split(/[ ,(!]/)[0];
          const bw = ctx.measureText(word).width + 6;
          const mid = W / 2 + (b.pos.x - cx) * k;
          // Kept whole at the edge of the frame while the bird is in it.
          const sx = mid > 0 && mid < W ? Math.max(2, Math.min(W - bw - 2, mid - bw / 2)) : mid - bw / 2, sy = H / 2 - (b.pos.y + b.size * 0.9 - cy) * k - 12;
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.strokeStyle = 'rgba(0,0,0,0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(sx, sy, bw, 11, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#222';
          ctx.fillText(word, sx + 3, sy + 8.5);
        }
        const q = bird.world.prey;
        caption(ctx, `${t.toFixed(burst?.[2] < 0.1 ? 2 : 1)}s ${bird.pose.carry ? 'holds ' + bird.pose.carry : ''} ${q ? 'prey ' + q.x.toFixed(0) + ',' + q.y.toFixed(1) : ''} x=${bird.pos.x.toFixed(0)}`);
        frames.push({ c, t, take });
      };

      bird.update(1 / 60);
      if (withPeek && FOODS[kind]?.hidden) {
        bird.world.stock(bird.diet());
        const f = bird.world.food.find((f) => f.kind === kind);
        const u = f?.units[Math.floor(Math.random() * f.units.length)];
        if (f) {
          bird.world.peek = { kind, x: u ? u.x : f.site.x[0] + Math.random() * (f.site.x[1] - f.site.x[0]), y: u ? u.y : f.site.y, t: 0.6, seconds: 2 };
          peekAt = peekSpot(bird.world.peek, bird.world.habitat);
        }
      }
      let peek = peekAt ? 'pending' : undefined;
      let backward = 0;
      const watch = new MotionWatch(bird);
      let taken = 0;
      let x0 = bird.pos.x, before = 0;
      const { traces } = runTraced(bird, key, {
        flock,
        onStep: (now, frame) => {
          t = now;
          if (frame > 0) watch.step(1 / 60);
          if (frame === 0) return void (burst || snap());
          // Backward: against the way it faces, while walking, swimming or diving. In the air a turn does it for a moment: see below.
          const back = !bird.airborne && (bird.pos.x - x0) * bird.pose.facing < -0.01;
          if (back) backward += 1 / 60;
          x0 = bird.pos.x;
          path.push({ t, x: bird.pos.x, y: bird.pos.y + bird.size * 0.3, back });
          const q = bird.world.prey;
          const last = preyPath[preyPath.length - 1];
          if (peek === 'pending' && takes.length > before) peek = 'taken';
          else if (peek === 'pending' && q) peek = Math.hypot(q.x - peekAt.x, q.y - peekAt.y) < 2 ? 'seen' : 'ignored';
          else if (peek === 'seen' && takes.length > before) peek = 'taken';
          else if (peek === 'seen' && (!q || (last && Math.hypot(q.x - last.x, q.y - last.y) > 2))) peek = 'jumped';
          before = takes.length;
          if (q) preyPath.push({ t, x: q.x, y: q.y });
          // Every 0.2 s, and always the frame of a take; with --burst, every 0.1 s (or its third number) from t0 to t1 and nothing else.
          if (burst) frame % Math.max(1, Math.round((burst[2] ?? 0.1) * 60)) === 0 && t >= burst[0] && t <= burst[1] && snap();
          else if (frame % 12 === 0 || takes.length > taken) snap(takes.length > taken);
          taken = takes.length;
        },
      });
      if (!burst) snap();
      watch.end();
      for (const f of watch.faults.filter((f) => f.kind === 'backward')) {
        const during = path.filter((p) => p.t >= f.at - 1 / 60 && p.t <= f.at + f.seconds && !p.back);
        for (const p of during) p.back = true;
        backward += during.length / 60;
      }
      const odd = watch.faults.filter((f) => f.kind !== 'backward').map((f) => `${f.kind} at ${f.at.toFixed(1)}s`);

      // The whole scene, with the full path and every take.
      const map = document.createElement('canvas');
      map.width = W;
      map.height = H;
      const mctx = map.getContext('2d');
      const mk = Math.min(W / STAGE.width, H / HEIGHT);
      mctx.fillStyle = '#fff';
      mctx.fillRect(0, 0, W, H);
      mctx.setTransform(mk, 0, 0, -mk, (W - STAGE.width * mk) / 2, H / 2 + ((STAGE.bottom + STAGE.top) / 2) * mk);
      scene_(mctx);
      overlay(mctx, 1 / mk, Infinity);
      caption(mctx, `map: ${takes.length} take(s)${backward > 0.1 ? `, BACKWARD ${backward.toFixed(1)}s` : ''}${odd.length ? `, ${odd.join(', ').toUpperCase()}` : ''}${peek ? `, peek ${peek}` : ''}`);

      // 29 frames at most: take frames (up to 14), then evenly spaced fill.
      const takeFrames = frames.filter((f) => f.take);
      const keep = new Set(takeFrames.filter((_, i) => i % Math.ceil(takeFrames.length / 14) === 0));
      const fill = 29 - keep.size;
      for (let i = 0; i < fill; i++) keep.add(frames[Math.round((i * (frames.length - 1)) / (fill - 1))]);
      const pick = [{ c: map }, ...frames.filter((f) => keep.has(f)).slice(0, 29)];
      const cols = 6, gridRows = Math.ceil(pick.length / cols);
      const sheet = document.createElement('canvas');
      sheet.width = cols * W;
      const s = sheet.getContext('2d');
      s.font = '12px sans-serif';
      const lines = [''];
      for (const w of spec.cue.split(' ')) {
        const l = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w;
        if (s.measureText(l).width > sheet.width - 12) lines.push(w);
        else lines[lines.length - 1] = l;
      }
      const top = 26 + 14 * lines.length;
      sheet.height = gridRows * H + top;
      s.fillStyle = '#fff';
      s.fillRect(0, 0, sheet.width, sheet.height);
      s.fillStyle = '#000';
      s.font = 'bold 16px sans-serif';
      s.fillText(`${name} (${scene}): ${spec.label} [${key}]${kinds.length ? ` eats ${kinds.map((k) => `${k} -> ${FOODS[k].item}`).join(', ')}` : ''}${flock ? ` flock of ${birds.length}` : ''}   ${t.toFixed(1)}s${burst ? `  burst ${burst[0]}-${burst[1]}s` : ''}`, 6, 18);
      s.font = '12px sans-serif';
      lines.forEach((l, i) => s.fillText(l, 6, 34 + 14 * i));
      pick.forEach(({ c }, i) => s.drawImage(c, (i % cols) * W, top + Math.floor(i / cols) * H));
      Math.random = realRandom;
      // The trace as text: a long run of a big flock is too much to pass over as objects.
      return { url: sheet.toDataURL('image/png'), trace: JSON.stringify({ size: +bird.size.toFixed(2), length: bird.look.length, ...traces[0], birds: flock ? traces : undefined }), takes, secs: +t.toFixed(1), label: spec.label, kind, cue: spec.cue, odd, backward: +backward.toFixed(1), peek };
    },
    [name, scene, key, withPeek, burst, close, seed, female, together],
  );
  if (!res) continue;
  const file = `${name.replace(/[^A-Za-z]+/g, '')}-${scene}-${key}${female ? '-female' : ''}${close ? '-close' : ''}${burst ? '-burst' : ''}${seed !== 1 ? `-s${seed}` : ''}.png`;
  writeFileSync(`${out}/${file}`, Buffer.from(res.url.split(',')[1], 'base64'));
  writeFileSync(`${out}/${file.replace(/png$/, 'trace.json')}`, res.trace);
  meta.push({ file, name, scene, key, label: res.label, kind: res.kind, cue: res.cue, secs: res.secs, takes: res.takes, backward: res.backward, odd: res.odd, peek: res.peek });
  process.stdout.write('.');
}
// Merged with earlier runs into the same folder: a sheet's entry is replaced, the others kept.
const metaFile = `${out}/meta.json`;
const earlier = existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')).filter((m) => !meta.some((n) => n.file === m.file)) : [];
writeFileSync(metaFile, JSON.stringify([...earlier, ...meta], null, 1));
} finally {
  await browser.close();
  await server.close();
}
console.log('\ndone');
