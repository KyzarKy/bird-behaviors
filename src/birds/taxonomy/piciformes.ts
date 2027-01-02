import { Bird, rand, type NumericPose } from '../core/Bird';
import type { BehaviorTable, Ecology, FlightProfile, Look, Script, Taxon, Variants } from '../core/traits';

export abstract class Piciformes extends Bird {
  static override taxon: Taxon = {
    rank: 'order',
    name: 'Piciformes',
    common: 'Woodpeckers and allies',
    note: 'Two toes forward and two back: a foot built for gripping vertical bark rather than wrapping a twig.',
  };
}

export abstract class Picidae extends Piciformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Picidae',
    common: 'Woodpeckers',
    note: 'Stiff tail feathers act as a third leg against the trunk, propping the bird as it climbs. In flight they are the most deeply undulating birds in the woods.',
  };

  // Three or four flaps, then wings clamped shut for longer than they were open.
  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 10,
    power: 0.6,
    braking: 0.5,
    glide: 0.1,
    flapRate: 9,
    flapDuty: 0.45,
    cyclePeriod: 0.9,
    restPose: 'folded',
  };

  static override ecology: Partial<Ecology> = { perches: ['branch'], posture: 0.25 };
  static override look: Partial<Look> = { beakShape: 'chisel', beakLength: 0.9, tailShape: 'pointed', tailLength: 0.45, legLength: 0.1 };

  static override behaviors: BehaviorTable<Picidae> = {
    forage: {
      eats: 'barkBugs',
      label: 'Hitch up the trunk',
      needs: 'bark',
      cue: 'Hitches up the trunk in jerks, springing with both feet at once, tail pressed to the bark as a prop, stopping to tap and probe for beetle grubs and ants.',
    },
    drum: {
      label: 'Drum',
      needs: 'bark',
      cue: 'A loud roll on whatever rings loudest: a dead limb, sometimes metal. Drumming is the woodpecker’s song: it claims territory, and it is far louder than the quiet taps of feeding.',
    },
  };

  protected override spawn() {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return super.spawn();
    this.pos = { x: trunk.x + trunk.width / 2, y: (trunk.climb[0] + trunk.climb[1]) / 2 };
    this.cling(1, true);
  }

  override forage(): Script {
    return this.hitchUp();
  }

  /**
   * Chance that a hitch turns into a detour: round the trunk, or a stretch of two or three hitches back down it, tail
   * first. A bird with any `roam` backs down at least once per climb (a Downy does both readily;
   * research/birds/picidae.md).
   */
  protected roam = 0;

  /** Taps at each stop on the way up, from and to, and the flakes of bark they send off. */
  protected taps: [number, number] = [2, 4];
  protected flakes = 2;

  *hitchUp(): Script {
    const trunk = this.findTrunk();
    if (!trunk?.climb) return;
    const [bottom, top] = trunk.climb;
    yield* this.flyToTrunk(trunk, bottom + 1, true);
    const step = this.size * 0.4;
    let backedDown = false;
    for (let n = 0; this.pos.y < top - 2; n++) {
      this.pose.tailAngle = -0.5;
      const room = Math.floor((this.pos.y - bottom - 1) / step);
      const r = Math.random();
      // The last hitch stops at the end of the climb, not past it (into the fir's crown).
      const up = Math.min(step, top - 2 - this.pos.y);
      const atTop = this.pos.y + up >= top - 2;
      if (this.roam && room >= 2 && (r < this.roam / 4 || (atTop && !backedDown))) {
        // Back down a stretch, tail first, pausing between hitches as on the way up.
        for (let k = Math.min(room, 2 + Math.floor(Math.random() * 2)); k > 0; k--) {
          yield* this.hitch(-step);
          yield* this.wait(0.16);
        }
        backedDown = true;
        continue;
      }
      if (r < this.roam * 0.75) yield* this.hitch(0, trunk);
      else yield* this.hitch(up);
      yield* this.wait(0.16);
      // Every third hitch, and the last one, so a short climb (under the fir's crown) feeds too.
      if (n % 3 === 2 || this.pos.y >= top - 2) {
        yield* this.wait(rand(0.2, 0.5));
        yield* this.peck(Math.ceil(rand(...this.taps)), 0.8);
        this.world.burst('chip', this.pos.x, this.pos.y + this.size * 0.5, this.flakes, this.pose.rotation < 0 ? 1 : -1);
      }
    }
  }

  /**
   * One blow at the bark while clinging: the neck pulls back from the trunk (`back` 1 is a Pileated's full pull, its
   * long neck "far back from the tree"), the body staying upright, then the bill is driven in to `strike`, the body
   * rocking in behind it as the feet pull (research/birds/picidae.md: AAB Pileated life history, ML 547384101).
   */
  protected *blow(strike: Partial<NumericPose>, back = 1, windup = 0.25, hit = 0.07): Script {
    const rest = this.restingPose();
    yield* this.poseTo({ neck: rest.neck + 0.55 * back, neckExt: 1 + 0.45 * back, head: rest.head + 1.1 * back, pitch: rest.pitch }, windup);
    yield* this.poseTo({ neckExt: 1, pitch: rest.pitch, ...strike }, hit);
  }

  *drum(): Script {
    const trunks = this.world.habitat.trunks.filter((t) => t.climb);
    // The tallest bare trunk is the loudest sounding board.
    const snag = trunks.sort((a, b) => b.climb![1] - a.climb![1])[0];
    if (!snag?.climb) return;
    yield* this.flyToTrunk(snag, snag.climb[1] - 3, true);
    this.pose.tailAngle = -0.5;
    for (let roll = 0; roll < 2; roll++) {
      yield* this.wait(0.6);
      this.say('drrrrrrrrrrrrt', 1.2);
      for (let t = 0; t < 1; ) {
        t += yield;
        const hit = Math.abs(Math.sin(t * Math.PI * 18));
        this.pose.neck = 0.95 - 1.1 * hit;
        this.pose.head = -0.9 * hit;
      }
      yield* this.relax(0.1);
      this.pose.tailAngle = -0.5;
      yield* this.lookAround(1.5);
    }
  }
}

export abstract class Colaptes extends Picidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Colaptes',
    common: 'Flickers',
    note: 'The woodpeckers that came down out of the trees. Flickers eat ants, and they get them by hopping around on the ground like a robin.',
  };

  static override ecology: Partial<Ecology> = { perches: ['branch', 'post'] };

  static override behaviors: BehaviorTable<Colaptes> = {
    forage: {
      eats: 'ants',
      label: 'Probe for ants',
      cue: 'A woodpecker on the ground, on a lawn or the open sand above the beach. Hops, then crouches low and flat and hammers its bill into the soil in one spot, lifting its head now and then to look around. Laps up the ants with a barbed tongue that reaches two inches past the bill tip.',
    },
  };

  // Still a woodpecker (it inherits hitchUp and drum) but its default feeding is on the ground.
  override forage(): Script {
    return this.antProbe();
  }

  /**
   * Hops to a spot, crouches flat with its belly near the grass and hammers in bouts of rapid jabs (1-3 s, rhythm
   * changing), lifting its head level for 0.5-1 s between them; then hops on. ML 615680919 and the owner's video
   * (research/birds/picidae.md). Now and then, between spots and only while hopping, a tongue flick: the owner saw
   * about 5 in 15 minutes. One run shows two, on the way to the second spot and to the third, so the second comes
   * late in the run (owner, HANDOFF decision 11).
   */
  *antProbe(): Script {
    yield* this.toGround(10);
    const rest = this.restingPose();
    const crouch = { pitch: 0, crouch: 0.75 };
    const stance = { ...crouch, neck: -1.3, head: -1.45 };
    const spots = 3;
    for (let i = 0; i < spots; i++) {
      // Hops on to a new spot rather than staying put, if the food has one.
      let to = this.foodSpot(5).x;
      for (let k = 0; k < 4 && i > 0 && Math.abs(to - this.pos.x) < 0.7; k++) to = this.foodSpot(5).x;
      // On the way to each spot after the first, a pause between hops for the flick: half way there, or a hop
      // back first if the next spot is right here.
      if (i > 0) {
        const near = Math.abs(to - this.pos.x) < 0.7;
        yield* this.moveOnGround(near ? this.pos.x - this.pose.facing * this.size * 0.4 : (this.pos.x + to) / 2);
        yield* this.poseTo({ pitch: rest.pitch, crouch: rest.crouch, neck: rest.neck, head: 0 }, 0.12);
        yield* this.tongueFlick();
      }
      yield* this.moveOnGround(to);
      for (let bout = Math.ceil(rand(1, 3)); bout >= 0; bout--) {
        yield* this.jabBurst(rand(0.8, 2.4), stance);
        if (bout === 0) break;
        // A look-up: head level, body still low.
        yield* this.poseTo({ ...crouch, neck: rest.neck - 0.3, head: 0 }, 0.12);
        yield* this.wait(rand(0.15, 0.45));
      }
      yield* this.relax(0.15);
    }
  }
}

export class NorthernFlicker extends Colaptes {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Colaptes auratus',
    common: 'Northern Flicker',
    note: 'Brown and barred with a spotted belly and a black crescent on the chest. When it flies, look for the white rump and the salmon-red flash under the wings of our western “red-shafted” birds. The male has a red mustache stripe, the female a pale brown one.',
  };

  static override ecology: Partial<Ecology> = { scenes: { beach: 1 }, call: 'kleeer!   …wicka-wicka-wicka', presence: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] };

  static override look: Partial<Look> = {
    length: 0.31,
    build: 0.55,
    body: '#8a6a48',
    belly: '#e6d5b8',
    spots: '#222222',
    band: '#1b1b1d',
    head: '#9a8f86',
    cap: '#96785a',
    wing: '#7a5c3e',
    wingBar: '#3a2a1c',
    underwing: '#e8683a',
    tail: '#2a2420',
    beak: '#333333',
    legs: '#555555',
    mustache: '#c4161c',
    // "can dart out 2 inches beyond the end of the bill" (All About Birds life history; ABC agrees).
    tongueReach: 0.0508,
  };
  static override variants: Variants = { female: { mustache: '#b08c66' } };
}
