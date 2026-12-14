import { it } from 'vitest';
import { World, HABITATS } from './core/World';
import { GoldenCrownedKinglet } from './taxonomy/forestbirds';
it('trace', () => {
  let shown = 0;
  for (let i = 0; i < 1500 && shown < 1; i++) {
    const bird = new GoldenCrownedKinglet(new World(HABITATS.yard));
    bird.update(1 / 60); bird.perform('forage');
    const log: string[] = []; let f = 0;
    const hp = (bird as any).hoverPoint.bind(bird); (bird as any).hoverPoint = (l: any, d: any) => { const r = hp(l, d); log.push(`hoverPoint leaf=${l.x.toFixed(2)},${l.y.toFixed(2)} dir=${d} -> ${r.x.toFixed(2)} at ${(f/60).toFixed(2)} pos=${bird.pos.x.toFixed(2)} size=${bird.size.toFixed(2)}`); return r; };
    while (bird.current !== null && f++ < 5400) {
      bird.world.step(1 / 60); bird.update(1 / 60);
      const b = bird as any;
      log.push(`${(f/60).toFixed(2)} x=${bird.pos.x.toFixed(2)} y=${bird.pos.y.toFixed(2)} vx=${bird.vel.x.toFixed(2)} fac=${bird.pose.facing} roll=${bird.pose.roll.toFixed(2)} turn=${b.turn ? b.turn.elapsed.toFixed(2) : '-'} air=${bird.airborne}`);
      if (bird.pos.x > 100) { console.log(log.filter((l) => l.startsWith('hoverPoint')).slice(-12).join('\n')); const j = log.map((l) => l.startsWith('hoverPoint')).lastIndexOf(true); console.log(log.slice(j, j + 400).filter((l, k) => k % 6 === 0 || /turn=0/.test(l)).join('\n')); shown++; break; }
    }
  }
}, 600000);
