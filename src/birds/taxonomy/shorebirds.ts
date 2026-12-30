/**
 * The rest of order Charadriiformes at Gardiner Beach: plovers, oystercatchers,
 * sandpipers, more gulls and terns, and the auks. Charadriiformes, Laridae and
 * Larus are defined in waterside.ts and extended here.
 */
import { clamp, rand, TAU, type Bird } from '../core/Bird';
import type { FoodKind, FoodSite } from '../core/food';
import { WAVE } from '../core/World';
import type { BehaviorTable, DiveProfile, Ecology, FlightProfile, Formation, Item, Look, Script, Taxon, Variants, Vec } from '../core/traits';
import { Charadriiformes, Laridae, Larus, PADDLE } from './waterside';

/** x where the water begins, or the end of the sand on a beach with no water. */
const edgeOf = (water?: { from: number }) => water?.from ?? 55;

// ============================================================== Charadriidae

export abstract class Charadriidae extends Charadriiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Charadriidae',
    common: 'Plovers',
    note: 'Big-eyed, short-billed birds that hunt by sight. They run, stop dead, look, and stab, rather than probing blindly.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.55, agility: 0.7, braking: 0.4, glide: 0.4, flapRate: 6 };
  static override ecology: Partial<Ecology> = { flockSize: 8, habitat: 'beach', perches: [], gait: 'run', groundSpeed: 8, posture: 0.3 };
  static override look: Partial<Look> = { build: 0.5, neckLength: 0.1, legLength: 0.3, tailLength: 0.3, wingSpan: 1.9, headSize: 0.95, beakShape: 'stout', beakLength: 0.45 };

  static override behaviors: BehaviorTable<Charadriidae> = {
    forage: {
      eats: { yard: 'grassBugs', beach: 'sandCritters' },
      label: 'Run, stop, peck',
      cue: 'Runs a few quick steps, stops dead with the head up to look, then stabs once at an insect in the grass or a worm or a small crab on the sand.',
    },
    roostTogether: {
      label: 'Roost together at high tide',
      cue: 'When the tide covers the flats, the flock settles close together high on the beach. Many birds squat with the breast on the sand, some stand, and a few stay awake and watch until the water drops again.',
      flock: true,
    },
  };

  // Plovers feed spread out (research/birds/charadriidae.md).
  protected override rowsDeep = 3;

  /** Metres-ish of stage between stops; the genus sets how far it runs each time. */
  protected runLength = 14;
  protected runCount = 4;

  override forage(): Script {
    return this.runStopPeck();
  }

  override *roostTogether(): Script {
    yield* super.roostTogether({ spacing: 0.8, sleep: true });
  }

  /** What it does to the prey it has spotted at stop `i` of a run. */
  protected *stab(_i: number): Script {
    yield* this.peck(1, 1.1);
  }

  /** Bobs at each stop: the head hitched up and brought down, the body tipping with it. */
  protected bobs = false;
  /** On one stop of a run, trembles a foot on the ground to stir up what is hidden there. */
  protected footStirs = false;

  /**
   * Runs, stops dead, looks, and stabs once at what it saw. A run is about a body length or more: with its food nearer
   * than that, it first runs out along the patch, stops there to look, and runs again (they "run, pause, eat, run, and
   * pause repeatedly", research/birds/charadriidae.md).
   */
  *runStopPeck(): Script {
    yield* this.toGround();
    const far = (x: number) => Math.abs(x - this.pos.x);
    const least = this.size * 0.9;
    for (let i = 0; i < this.runCount; i++) {
      // A place a run away, if there is one. Drawn once: each draw may settle on an animal it saw, so of several the
      // bird could run to one and have its eye on another.
      const spot = () => this.foodSpot(this.runLength, least).x;
      let x = spot();
      const m = this.mealRange(true);
      if (m && far(x) < least) {
        const [lo, hi] = this.world.habitat.land;
        const out = [Math.max(lo, m[0] - 4), Math.min(hi, m[1] + 4)].map((q) => clamp(q, this.pos.x - this.runLength, this.pos.x + this.runLength));
        const away = this.inBoxX(far(out[0]) > far(out[1]) ? out[0] : out[1]);
        if (far(away) > this.size) {
          yield* this.dash(away);
          yield* this.stopAndLook();
          x = spot();
        }
      }
      yield* this.dash(x);
      // Where the bill will come down, unless it already has its eye on one.
      const at = { x: this.pos.x + this.pose.facing * this.groundReach, y: this.restY(this.pos.x) };
      yield* this.stopAndLook(this.footStirs && i === 1, () => void (this.takeLead() ?? this.reveal(at)));
      yield* this.stab(i);
      this.nextFood();
    }
    yield* this.relax();
  }

  /** A quick run, tilted forward. */
  private *dash(x: number): Script {
    yield* this.poseTo({ ...this.restingPose(), pitch: this.restingPose().pitch - 0.25 }, 0.08);
    yield* this.moveOnGround(x, 1.8);
  }

  /** Stopped dead and drawn upright, looking; `seen` when it spots something. */
  private *stopAndLook(stir = false, seen?: () => void): Script {
    const rest = this.restingPose();
    const p = this.pose;
    const tall = { pitch: rest.pitch + 0.35, neck: rest.neck + 0.15, neckExt: 1, head: 0 };
    yield* this.poseTo(tall, 0.08);
    yield* this.wait(rand(0.3, 0.6));
    for (let k = 0; this.bobs && k < 2; k++) {
      yield* this.poseTo({ pitch: rest.pitch + 0.5, neck: rest.neck + 0.4, neckExt: 2.2 }, 0.1);
      yield* this.poseTo({ pitch: rest.pitch + 0.05, neck: rest.neck - 0.4, neckExt: 0.8 }, 0.1);
      yield* this.poseTo(tall, 0.1);
    }
    if (stir) {
      yield* this.poseTo({ pitch: rest.pitch - 0.1, neck: 0.5, head: -0.6 }, 0.15);
      for (let t = 0; t < 1.3; ) {
        t += yield;
        // Reached out in front of the other and quivering, up off the ground and down on it.
        p.kickNear = -0.75 + 0.1 * Math.sin(t * 50);
        p.legUp = 0.14 + 0.14 * Math.sin(t * 50);
      }
      p.kickNear = p.legUp = 0;
    }
    seen?.();
    // The prey is in view a moment before the stab.
    yield* this.wait(rand(0.5, 0.7));
  }
}

export abstract class Charadrius extends Charadriidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Charadrius',
    common: 'Ringed plovers',
    note: 'Banded plovers that nest in open gravel and sand. A bird with eggs or chicks nearby acts injured to lead a predator away.',
  };

  static override behaviors: BehaviorTable<Charadrius> = {
    brokenWing: {
      label: 'Broken-wing display',
      cue: 'Crouches with its tail toward the intruder, spreads its tail down against the ground, beats one wing on the ground and waves the other over its back, calling. It runs a few feet, crouches and does it again, always moving away from the nest. When the intruder has followed far enough the bird flies off, healthy.',
    },
  };

  // Short runs, a few steps each.
  protected override runLength = 12;
  // The Killdeer and the Semipalmated Plover both do it (BirdWeb).
  protected override footStirs = true;

  /**
   * From its nest: up off the eggs, and three times a short run and then the act, facing away: down on its shanks, tail
   * spread against the ground, the near wing reached out and beating on the ground and the far one waved over the back (Deane 1944).
   * Then up and away on two good wings.
   */
  *brokenWing(): Script {
    const away = this.inward;
    // Open ground on this side of any brush, with room for the three runs ahead of the nest.
    const { land } = this.world.habitat;
    let [lo, hi] = this.clearOfBrush(this.box?.x ?? land, 0.6);
    [lo, hi] = [Math.max(lo, land[0]), Math.min(hi, land[1])];
    const run = Math.min(this.size * 2, (hi - lo - 4) / 3);
    const nest = away > 0 ? clamp(this.pos.x, lo + 2, hi - 3 * run - 2) : clamp(this.pos.x, lo + 3 * run + 2, hi - 2);
    this.world.layEggs(nest, this);
    yield* this.travelTo({ x: nest, y: 0 });
    yield* this.moveOnGround(nest, 1, true);
    const p = this.pose;
    const rest = this.restingPose();
    p.facing = away;
    yield* this.poseTo({ crouch: 1, pitch: 0.05 }, 0.3);
    yield* this.wait(0.8);
    for (let i = 0; i < 3; i++) {
      // A few feet at a run, the wings hanging loose and the tail still spread after the first.
      yield* this.poseTo({ crouch: 0.15, pitch: rest.pitch - 0.2, flap: -0.3, wingTilt: 0, sweep: 0, tailAngle: -0.1 }, 0.12);
      yield* this.moveOnGround(this.pos.x + away * run, 1.6, true);
      p.facing = away;
      this.say(this.ecology.call, 1.6);
      p.wings = 'open';
      yield* this.poseTo({ tailFan: 1, tailAngle: -0.2, crouch: 0.75, pitch: 0.12, flap: 0.25, wingTilt: 0.5, sweep: 0.9 }, 0.15);
      let down = false;
      for (let t = 0; t < 1.6; ) {
        t += yield;
        const near = -0.5 + 0.35 * Math.sin(t * 32);
        const far = 1 + 0.35 * Math.sin(t * 17);
        p.flap = (near + far) / 2;
        p.wingTilt = (far - near) / 2;
        p.beakOpen = Math.max(0, Math.sin(t * 14));
        // Each time it strikes, a little dust.
        const tip = this.wingTip();
        if (!down && tip.y <= 0) this.world.burst('dust', tip.x, 0, 2);
        down = tip.y <= 0;
      }
      p.beakOpen = 0;
    }
    p.sweep = 0;
    p.wings = 'folded';
    yield* this.relax(0.15);
    // Nothing wrong with it: up and off, out ahead and down at the far end of the land, a long way from the nest.
    const x = this.pos.x;
    const end = this.within(away > 0 ? land[1] - 3 : land[0] + 3, 4);
    // Already near that end, it goes farther out first and comes back round to it.
    const out = Math.abs(end - x) > 25 ? 14 : 26;
    this.say(this.ecology.call, 2);
    yield* this.flyTo({ x: this.within(x + away * out, 4), y: 13 }, { land: false, speed: 1.2 });
    yield* this.flyOver({ x: end, y: 0 });
    yield* this.relax();
  }
}

export class Killdeer extends Charadrius {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Charadrius vociferus',
    common: 'Killdeer',
    note: 'Two black breast bands, an orange-red eyering and a rusty rump that flashes in flight. Nests on gravel above the beach at Gardiner and on the Miller Peninsula, and is loud about it. Outside the nesting season it gathers in flocks of 10 to 100 or more.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 5.5 };

  static override behaviors: BehaviorTable<Killdeer> = {
    forage: {
      eats: { yard: ['fieldBugs', 'worms'], beach: 'sandCritters' },
      label: 'Run, stop, peck',
      cue: 'Tilts forward and runs a few quick steps, stops dead with the head up and bobs, then stabs once at an insect or a worm in the grass, or a small crab on the sand. Sometimes it trembles one foot on the ground first, to stir up prey.',
    },
    roostTogether: {
      label: 'Sleep in a flock',
      cue: 'The flock rests close together on open ground, most of the birds crouched down asleep and some asleep standing on one foot. The sleepers open their eyes from time to time to look around, and one or two birds stay awake and watch.',
      flock: true,
    },
  };

  protected override bobs = true;

  static override ecology: Partial<Ecology> = {
    // Flocks of 10 to 100 or more outside the breeding season (Hinterland Who's Who).
    flockSize: 100, scenes: { yard: 1 },
    call: 'kill-DEE kill-DEE dee-dee-dee',
    presence: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.25,
    legLength: 0.35,
    tailLength: 0.45,
    tailShape: 'pointed',
    body: '#9c8468',
    belly: '#f6f4ee',
    head: '#9c8468',
    throat: '#f6f4ee',
    band: '#25211e',
    band2: '#25211e',
    wing: '#8a7456',
    wingBar: '#f6f4ee',
    wingStripe: '#f6f4ee',
    tail: '#c8742e',
    beak: '#2a2a2a',
    legs: '#d8b8a0',
    eye: '#1c1410',
    eyeRing: '#d9552e',
  };
}

export abstract class Pluvialis extends Charadriidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Pluvialis',
    common: 'Golden and gray plovers',
    note: 'Larger, round-headed plovers that breed on the tundra and winter on open mudflats and beaches.',
  };

  // Long runs and long stands: it scans a wide patch of flat from a distance.
  protected override runLength = 18;
  protected override runCount = 3;

  /** Now and then it probes for hidden prey instead (BirdWeb, Audubon): the second time of each run. */
  protected override *stab(i: number): Script {
    if (i !== 1) return yield* super.stab(i);
    yield* this.jabBurst(0.7, { ...this.peckPose(1), crouch: 0.7 }, [0.18, 0.26], 0.4, true, 0.5);
    yield* this.relax(0.15);
  }
}

export class BlackBelliedPlover extends Pluvialis {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Pluvialis squatarola',
    common: 'Black-bellied Plover',
    note: 'Fall and winter birds are gray, spangled with white, with a heavy black bill and black armpits that show in flight. Small numbers on Gardiner Beach and the Discovery Bay flats from fall to spring.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, flapRate: 4 };

  static override behaviors: BehaviorTable<BlackBelliedPlover> = {
    forage: {
      eats: 'sandCritters',
      label: 'Run, stop, peck',
      cue: 'Runs a few steps, stops with its head high and looks, then pecks at a worm, a small clam or a crab. Sometimes it probes the sand for hidden prey.',
    },
  };

  static override ecology: Partial<Ecology> = {
    // Usually up to 30 (Bent 1929); 150 is the most counted at one roost. Spread out to feed (BirdWeb).
    flockSize: 30, flockSpacing: 2,
    posture: 0.4,
    call: 'plee-oo-ee (three plaintive notes)',
    presence: [1, 1, 1, 2, 2, 0, 1, 2, 2, 2, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.29,
    build: 0.6,
    wingSpan: 2,
    headSize: 1,
    tailLength: 0.3,
    body: '#8d8e8a',
    belly: '#e8e6df',
    head: '#8d8e8a',
    breast: '#b5b4ae',
    spots: '#f0f0ea',
    wing: '#7c7d79',
    underwing: '#eceae4',
    wingPit: '#111111',
    rump: '#f6f5f0',
    tail: '#6d6e6a',
    beak: '#1a1a1a',
    legs: '#3a3a3a',
    eye: '#0e0e0e',
  };
}

// ========================================================== Haematopodidae

export abstract class Haematopodidae extends Charadriiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Haematopodidae',
    common: 'Oystercatchers',
    note: 'A blade-tipped bill that cuts the muscle of a mussel or chisels a limpet off its rock.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, power: 0.5, agility: 0.5, braking: 0.3, glide: 0.4, flapRate: 5 };
  static override ecology: Partial<Ecology> = { flockSize: 4, habitat: 'beach', perches: ['rock'], gait: 'walk', groundSpeed: 4, posture: 0.3 };
  static override look: Partial<Look> = { build: 0.7, neckLength: 0.1, legLength: 0.3, tailLength: 0.25, wingSpan: 1.9, headSize: 0.85, beakShape: 'chisel', beakLength: 1.8 };

  static override behaviors: BehaviorTable<Haematopodidae> = {
    forage: {
      eats: 'mussels',
      label: 'Open a mussel',
      cue: 'Walks over the mussel bed at low tide looking for a shell that gapes, stabs the bill in with one sharp blow and a run of fast jabs, then levers the valves apart by twisting its head or walking round the shell, and snips out the meat, leaving the shell behind. Some birds hammer a shell until it breaks instead. A gull drops the same shellfish from the air instead.',
    },
    roostTogether: {
      label: 'Roost together at high tide',
      cue: 'When the tide covers the feeding rocks, the flock crowds together on a rock or point, the pairs keeping together, to sleep and preen, then spreads out to feed again as the tide falls.',
      flock: true,
    },
  };

  override forage(): Script {
    return this.pryShellfish();
  }

  // Crowded onto the rocks in pairs, some asleep and some preening, then out over the shore (research/birds/haematopodidae.md).
  override *roostTogether(): Script {
    // Loose enough that no bird stands on another: the rocks hold the middle of the row, the rest stand on the ground
    // either side (owner decision 6: no added rocks).
    yield* super.roostTogether({ spacing: 1, mates: 0.35, loaf: true, onRocks: true, spread: true });
  }

  /**
   * How this bird opens a mussel. Most find one that gapes and stab it; some hammer a shell until it breaks instead,
   * and each keeps to its own way ("Some individuals specialize in one or the other technique", research/birds/haematopodidae.md).
   * No source gives the share of hammerers, so it is half and half (owner decision 5, notes/anim-audit/HANDOFF.md).
   */
  protected opener: 'stab' | 'hammer' = Math.random() < 0.5 ? 'hammer' : 'stab';

  /**
   * Over the mussel bed with the head forward and the bill ready, looking at each shell; then one sharp blow into a
   * gaping one, the bill driven in by quick hard jerks, and the valves levered apart by twisting the head or by
   * stepping round the shell with the bill in it (Webster 1941). A stab often fails and the bird walks on to another.
   * A hammerer strikes the shell again and again until it breaks. The meat is snipped out and the empty shell is left
   * lying where it was. Two mussels a run, so everything the cue says shows every time (owner decision 10): a stabber's
   * first stab is at a shell that stays shut, and it levers one open by twisting its head and the other by walking round it.
   */
  *pryShellfish(): Script {
    // Down beside the bed (the mussels sit on the rocks, so the bed is not at ground level: no mealRange(true)).
    if (!this.mealRange()) return yield* this.relax();
    yield* this.travelTo(this.foodSpot(6));
    // In a flock, where many forage at once, one each, every other bird levering the other way, so the flock shows it all.
    const f = this.flock?.on ? this.flock : null;
    if (f) yield* this.openMussel(f.birds.indexOf(this) % 2);
    else for (let n = 0; n < 2; n++) yield* this.openMussel(n);
    yield* this.relax();
  }

  /** The `n`th mussel of a run (see pryShellfish): the first after a failed stab and levered by twisting, the second by walking round. */
  private *openMussel(n: number): Script {
    const rest = this.restingPose();
    const p = this.pose;
    const SEARCH = { pitch: rest.pitch - 0.15, neck: 0.6, head: -0.75, crouch: 0 };
    const strike = this.peckPose(1, 0);
    let low = 0;
    // A look at a shell that stays shut, and on to the next.
    yield* this.poseTo(SEARCH, 0.2);
    yield* this.moveOnGround(this.foodSpot(4).x, 0.45);
    yield* this.wait(rand(0.4, 0.7));
    for (let tries = 0; ; tries++) {
      yield* this.poseTo(SEARCH, 0.2);
      // Slowly up to the next shell, looking, and a moment's look at it.
      yield* this.moveOnGround(this.foodSpot(4).x, 0.45);
      this.turnToFood(() => this.pos.x + p.facing * this.groundReach);
      yield* this.wait(rand(0.4, 0.7));
      low = this.peckHeight() ?? 0;
      // One sharp blow at the edge of the shell.
      yield* this.reachDown(strike, 0.06, low);
      if (this.opener === 'hammer' || tries > 0 || n > 0) break;
      // Shut tight: it gives up on this one.
      yield* this.wait(0.15);
    }
    const down = { pitch: p.pitch, neck: p.neck, head: p.head };
    if (this.opener === 'hammer') {
      yield* this.hammerShell(down, low);
    } else {
      // The bill driven in by quick, hard jerks, a little deeper each time.
      for (let k = 1; k <= 4; k++) {
        yield* this.poseTo({ neck: down.neck + 0.35, head: down.head + 0.3 }, 0.05);
        yield* this.reachDown({ neck: down.neck - 0.08 * k, head: down.head - 0.08 * k }, 0.04, low - 0.06 * k);
      }
      const deep = { ...this.billTip() };
      const held = { neck: p.neck, head: p.head };
      // Then the lever: the head twisted to and fro, or the bird steps round the shell, turning its head, bill still in.
      if (n === 0) yield* this.twistShell();
      else
        yield* this.tween(1.2, (t) => {
          p.head = held.head - 0.45 * t;
          p.stride = 0.6 * Math.sin(t * Math.PI * 6);
          this.pinBill(deep);
        });
      p.stride = 0;
    }
    if (this.atFood()) {
      this.take(Infinity);
    }
    // The meat snipped out of the open shell, the bill working like scissors, and jerked back into reach with a toss.
    for (let k = 0; k < 5; k++) {
      yield* this.poseTo({ beakOpen: 0.35 }, 0.06);
      yield* this.poseTo({ beakOpen: 0 }, 0.06);
      if (k === 2) {
        yield* this.poseTo({ neck: p.neck + 0.5, head: p.head + 0.4 }, 0.07);
        yield* this.reachDown({ neck: down.neck, head: down.head }, 0.07, low);
      }
    }
    this.hold(null);
    // Off, leaving the empty shell where it lay. After the first mussel it stays at the food to look for the next: if
    // stepping back would take it off the bed, it walks on past the shell instead.
    yield* this.relax(0.2);
    const bed = this.mealRange();
    const back = this.pos.x - p.facing * this.size * 0.8;
    const offBed = n === 0 && !!bed && (back < bed[0] - 3 || back > bed[1] + 3);
    yield* this.moveOnGround(this.world.clampLand(offBed ? this.pos.x + p.facing * this.size * 1.6 : back), 0.6);
    yield* this.wait(0.8);
  }
}

export abstract class Haematopus extends Haematopodidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Haematopus',
    common: 'Oystercatchers',
    note: 'The only genus in the family. Pairs defend a stretch of rocky shore and settle disputes with a ritual walk.',
  };

  static override behaviors: BehaviorTable<Haematopus> = {
    piping: {
      label: 'Piping display',
      cue: 'Two or more birds walk slowly and stiffly side by side, necks stretched, shoulders hunched and bills pointed straight down, bobbing as they call: loud, sharp notes that come faster and faster and run into a trill that fades away. An intruder is more often bowed off this way than fought.',
    },
  };

  /**
   * How open the bill is `t` seconds into a piping call: a little open throughout, wider on each note, the notes
   * coming closer together, then a trill that fades. Each run of notes lasts `RUN` seconds and then starts again.
   */
  private static pipeBill(t: number): number {
    const RUN = 2.8;
    const s = ((t % RUN) + RUN) % RUN;
    let at = 0.15;
    for (let gap = 0.34; gap > 0.09; gap *= 0.8) {
      if (s >= at && s < at + 0.06) return 0.5;
      at += gap;
    }
    if (s < at || s > RUN - 0.2) return 0.15;
    const fade = 1 - (s - at) / (RUN - 0.2 - at);
    return 0.15 + 0.3 * fade * (0.5 + 0.5 * Math.sin(s * Math.PI * 24));
  }

  /**
   * Piping with its mate, and as often a third bird (most often a pair edging an intruder away, Webster 1941): side by
   * side, necks stretched, shoulders hunched, bills straight down and a little open, walking slowly and stiffly,
   * the whole body bobbing, the birds in turn, all calling together. Then they go back to what they were doing.
   */
  *piping(): Script {
    yield* this.toGround();
    const land = this.world.habitat.land;
    const dir: 1 | -1 = this.pos.x - land[0] > land[1] - this.pos.x ? -1 : 1;
    const party = this.company(Math.random() < 0.5 ? 1 : 2);
    const birds: Bird[] = [this, ...party];
    // Side by side, so a little ahead of one another along the way they walk, as seen from the side.
    party.forEach((b, i) => {
      b.pos = { x: this.world.clampLand(this.pos.x + dir * (i + 1) * this.size * 0.5), y: 0 };
    });
    for (const b of birds) b.pose.facing = dir;
    const rest = this.restingPose();
    const PIPE = { pitch: rest.pitch - 0.15, neck: 0.55, neckExt: 1.4, head: -1.45, beakOpen: 0.15 };
    const keys = Object.keys(PIPE) as (keyof typeof PIPE)[];
    const from = birds.map((b) => ({ ...b.pose }));
    const toward = (to: (k: keyof typeof PIPE) => number, t: number) =>
      birds.forEach((b, i) => keys.forEach((k) => (b.pose[k] = from[i][k] + (to(k) - from[i][k]) * t)));
    yield* this.tween(0.3, (t) => toward((k) => PIPE[k], t));
    this.say('kewik, kewik, kwik-kwik-kwik-kwirrr', 5);
    const speed = this.ecology.groundSpeed * 0.3;
    for (let t = 0, dt = 0; t < 5.6; t += dt) {
      dt = yield;
      birds.forEach((b, i) => {
        b.pos.x = clamp(b.pos.x + dir * speed * dt, land[0], land[1]);
        // Stiff: short strides.
        b.pose.stride = 0.45 * Math.sin((t * speed * Math.PI) / (this.size * 0.5) + i);
        // The body bobbed up and down, each bird in turn.
        b.pose.crouch = 0.16 + 0.14 * Math.sin(t * Math.PI * 2.8 + i * Math.PI);
        b.pose.beakOpen = Haematopus.pipeBill(t - i * 0.04);
      });
    }
    const stop = birds.map((b) => ({ ...b.pose }));
    yield* this.tween(0.3, (t) =>
      birds.forEach((b, i) => {
        for (const k of [...keys, 'crouch', 'stride'] as const) b.pose[k] = stop[i][k] + ((k === 'beakOpen' || k === 'stride' ? 0 : rest[k]) - stop[i][k]) * t;
      }),
    );
  }
}

export class BlackOystercatcher extends Haematopus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Haematopus bachmani',
    common: 'Black Oystercatcher',
    note: 'All black with a long orange-red bill, yellow eye and pink legs. Resident on rocky shore; look on the rocks and pilings around Gardiner and the bluffs of Protection Island rather than on open sand. Outside the nesting season they gather in loose flocks on rocky shores, roosting together at high tide.',
  };

  static override ecology: Partial<Ecology> = {
    // Winter flocks of dozens or even a few hundred (All About Birds); 30 is the most a flock draws (FLOCK_CAP).
    flockSize: 30,
    call: 'wheep! wheep! wheep-wheep (piercing)',
    presence: [1, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.43,
    body: '#2b2824',
    belly: '#2f2b27',
    head: '#141414',
    wing: '#2b2824',
    tail: '#1e1c1a',
    beak: '#f0481f',
    legs: '#e7b7b0',
    eye: '#f2d12a',
    eyeRing: '#e8451c',
  };
}

// ============================================================== Scolopacidae

export abstract class Scolopacidae extends Charadriiformes {
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Scolopacidae',
    common: 'Sandpipers',
    note: 'Long, sensitive bills that find prey by touch in wet sand and mud. Species sort themselves by bill length and by how far into the water they will go.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 14, power: 0.6, agility: 0.75, braking: 0.4, glide: 0.3, flapRate: 9 };
  static override ecology: Partial<Ecology> = { flockSize: 20, habitat: 'beach', perches: [], gait: 'run', groundSpeed: 7, posture: 0.2 };
  static override look: Partial<Look> = { build: 0.45, neckLength: 0.1, legLength: 0.3, tailLength: 0.3, wingSpan: 2, headSize: 0.9, beakShape: 'thin', beakLength: 1.1 };

  static override behaviors: BehaviorTable<Scolopacidae> = {
    forage: {
      eats: 'sandCritters',
      label: 'Probe the sand',
      cue: 'Walks over the wet mud and pushes the bill in again and again, like a sewing machine, feeling for worms and tiny crustaceans.',
    },
    roostTogether: {
      label: 'Roost together at high tide',
      cue: 'When the tide covers the feeding flats, the flock gathers close together above the water to rest. Some birds stand on one leg, many tuck the bill into the back feathers, and a few stay awake and watch.',
      flock: true,
    },
  };

  // A flock feeds and stands three deep, so neighbors don't run together.
  protected override rowsDeep = 3;
  protected override sleepsDown = false;
  protected override tucksBill = true;

  /** The part of the flats it feeds over: how far from the water's edge its bill goes down, from and to (up the beach is negative). */
  protected feeds: [number, number] = [-12, 6];
  /** How often it stops to probe in a run. */
  protected probeBouts = 3;
  /**
   * At each stop it works the bill up and down in the mud for `seconds`, one thrust every `gap` seconds and `into` units
   * into it, before it finds something. `run` is its pace between stops.
   */
  protected stitch = { seconds: 0.6, gap: [0.16, 0.22] as [number, number], lift: 0.5, into: 0.4, run: 1 };

  /** Its food only where it feeds, and as far as an animal it has seen there. */
  protected override mealOf(kind: FoodKind | undefined): { kind: FoodKind; site: FoodSite } | null {
    const meal = super.mealOf(kind);
    const water = this.world.habitat.water;
    if (!meal || !water || meal.kind !== 'sandCritters') return meal;
    const seen = this.world.peek?.kind === kind ? [this.world.peek!.x] : [];
    const x: [number, number] = [Math.max(meal.site.x[0], Math.min(water.from + this.feeds[0], ...seen)), Math.min(meal.site.x[1], Math.max(water.from + this.feeds[1], ...seen))];
    return x[1] - x[0] > 1 ? { ...meal, site: { ...meal.site, x } } : meal;
  }

  override forage(): Script {
    return this.probe();
  }

  override *roostTogether(opts: Parameters<Bird['roostTogether']>[0] = {}): Script {
    yield* super.roostTogether({ spacing: 0.6, sleep: true, ...opts });
  }

  *probe(): Script {
    yield* this.travelTo(this.foodSpot(6));
    for (let i = 0; i < this.probeBouts; i++) {
      let to = this.foodSpot(8).x;
      // A run, not a shuffle of a step.
      for (let k = 0; k < 6 && Math.abs(to - this.pos.x) < this.size * 0.6; k++) to = this.foodSpot(8).x;
      yield* this.moveOnGround(to, this.stitch.run);
      yield* this.stitchHere(i === this.probeBouts - 1);
    }
    yield* this.relax();
  }

  /**
   * Where it stands for its next bite, the food `range` or less from here and at least `min`: of a dozen such places, the best for room
   * round it and for the way there. An animal it has seen decides it instead.
   */
  protected stopSpot(range: number, min = 0): number {
    let { x } = this.foodSpot(range, min);
    // A body length is room enough, and `min` far enough: one with both will do. Room counts for more.
    const good = (q: number) => 3 * Math.min(1, this.elbowRoom(q)) + (min ? Math.min(1, Math.abs(q - this.pos.x) / min) : 1);
    for (let k = 0; k < 11 && !this.takeLead() && good(x) < 3.99; k++) {
      const q = this.foodSpot(range, min).x;
      if (good(q) > good(x)) x = q;
    }
    return x;
  }

  /**
   * Sees an animal on the food some way off (`range`) and runs after it at `fast` times its pace, while it makes off `flee` units ahead of
   * the bird. It ends up beside it, the animal `off` ahead of its feet (by default where a peck comes down), with `dry` up on the sand if it can.
   */
  protected *chaseOnFoot(range: number, { fast = 2.4, flee = 3, off = this.groundReach, dry = false }: { fast?: number; flee?: number; off?: number; dry?: boolean } = {}): Script {
    const seen = this.takeLead();
    let x: number;
    if (seen) {
      // Beside the one it saw, or as near as it can go.
      const [lo, hi] = this.walkRange;
      x = clamp(this.inBoxX(seen.x + (seen.x > this.pos.x ? -off : off)), lo, hi);
    } else x = this.stopSpot(range, this.size * 0.7);
    if (!seen && dry && x > this.pos.x) x = Math.min(x, (this.world.habitat.water?.from ?? Infinity) - 1.2 - off);
    const far = Math.abs(x - this.pos.x);
    const dir = far > 0.05 ? (x > this.pos.x ? 1 : -1) : this.pose.facing;
    const side = seen ? (seen.x > x ? 1 : -1) : dir;
    const at = x + side * off;
    const from = seen?.x ?? at - dir * Math.min(flee, far * 0.6);
    // On the ground, or a little way up from the bottom, at the depth its kind swims.
    const show = (k: number) => {
      const q = from + (at - from) * k;
      const floor = this.world.floorY(q);
      this.reveal({ x: q, y: floor < 0 ? Math.min(-0.15, Math.max(this.meal!.site.y, floor + 0.3)) : 0 });
    };
    show(0);
    this.pose.facing = dir;
    yield* this.poseTo({ neck: 0.8, head: -0.35 }, 0.15);
    yield* this.wait(rand(0.15, 0.35));
    // One it saw before sits tight till the bird is there.
    yield* this.alongside(this.moveOnGround(x, fast, true), () => show(seen || far <= 0.05 ? 0 : 1 - Math.min(1, Math.abs(x - this.pos.x) / far)));
    this.pose.facing = side;
    if (seen || far <= 0.05) yield* this.tween(0.3, show);
    show(1);
  }

  /** One stop of a probing run (see stitch), the last of it or not. */
  protected *stitchHere(_last = false): Script {
    const { seconds, gap, lift, into } = this.stitch;
    yield* this.jabBurst(seconds, this.peckPose(0.7), gap, lift, false, into);
    this.takeOrHide(yield* this.glimpse(), 0.35);
    yield* this.relax(0.12);
  }

  /** Head down and the bill clear of the mud, between two thrusts of it (see bore). */
  protected get over() {
    const at = (k: number) => ({ pitch: -0.45 + 0.4 * k, neck: -0.7 + 1.6 * k, neckExt: 1, head: -1.3, crouch: 0 });
    let k = 0;
    // Higher where the mud rises ahead of it: standing in the water, facing the shore.
    for (let tip = this.billWith(at(0)); k < 1 && tip.y < this.world.floorY(tip.x) + 0.15; tip = this.billWith(at(k))) k += 0.1;
    return at(k);
  }

  /**
   * One thrust of the bill straight down, `deep` of its length into the mud, and clear of it again. Held in for `hold`
   * seconds it quivers fast up and down; with none it is a quick jab. With `eat` it comes up with something.
   */
  protected *bore(deep: number, hold = 0, eat = false): Script {
    const p = this.pose;
    // On the bottom, where the bill goes in, not up on the water over it.
    const { x } = this.billTip();
    const found = eat && (yield* this.glimpse({ x, y: this.world.floorY(x) }));
    yield* this.reachDown({ ...this.over, neck: -1.4, neckExt: 2, crouch: 0.85 }, hold ? 0.25 : 0.12, undefined, deep * this.look.beakLength * 2 * this.frame.hr);
    const down = p.crouch;
    for (let t = 0; t < hold; ) {
      t += yield;
      p.crouch = down - 0.05 * (1 - Math.cos(t * TAU * 9)) * Math.min(1, (hold - t) / 0.1);
    }
    yield* this.poseTo(this.over, hold ? 0.2 : 0.12);
    if (found) this.aimAt(this.billTip());
    if (eat) this.takeOrHide(found, 0.35);
  }

  /** Flushed alone: up and away one way along the shore in sharp, low zigzags, and down again a good way off, with room after the last one to come down ahead of it. */
  protected *zigzagAway(): Script {
    const x0 = this.pos.x;
    const dir = x0 > 30 ? -1 : 1;
    for (let i = 0; i < 5; i++) yield* this.flyTo({ x: this.within(x0 + dir * 4.4 * (i + 1), 2), y: i % 2 ? 2.5 : 5 }, { land: false, speed: 1.4 });
    yield* this.flyTo(this.groundSpot(x0 + dir * 28, 3));
    yield* this.relax();
  }
}

export abstract class Arenaria extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Arenaria',
    common: 'Turnstones',
    note: 'Short, wedge-shaped, slightly upturned bills and strong necks, used to shove aside whatever is lying on the shore.',
  };

  static override look: Partial<Look> = { build: 0.6, legLength: 0.22, neckLength: 0.07, beakShape: 'stout', beakLength: 0.7 };

  static override behaviors: BehaviorTable<Arenaria> = {
    forage: {
      eats: ['wrack', 'mussels'],
      label: 'Flip weed, pry shells',
      cue: 'Pushes its short bill under a stone or a mat of seaweed and flips it with a jerk of the neck, then picks up the fly larvae and small animals underneath. On the rocks it pries off limpets and hammers barnacles open.',
    },
    roostTogether: {
      label: 'Rest on the rocks at high tide',
      cue: 'At high tide the flock rests on rocks and jetties above the water, often with other shorebirds of the rocks. Some birds stand on one leg, many tuck the bill into the back feathers, and a few stay awake and watch.',
      flock: true,
    },
  };

  /** The weed and the rocks, whichever it is nearer first. */
  override *forage(): Script {
    const rocksFirst = this.meal?.kind === 'mussels';
    if (rocksFirst) yield* this.workRocks();
    if (this.canReach('wrack')) {
      if (rocksFirst) this.feedOn('wrack');
      yield* this.flipStones();
    }
    if (rocksFirst || !this.canReach('mussels')) return;
    this.feedOn('mussels');
    yield* this.workRocks();
  }

  override *roostTogether(): Script {
    yield* super.roostTogether({ onRocks: true, twoRows: true });
  }

  /** Slowly along the rocks: one shell pried off with the bill under its edge, one hammered open. */
  private *workRocks(): Script {
    const hammersFirst = Math.random() < 0.5;
    for (const hammers of [hammersFirst, !hammersFirst]) {
      const x = this.stopSpot(6);
      yield* this.travelTo({ x, y: this.restY(x) });
      this.turnToFood(() => this.pos.x + this.pose.facing * this.groundReach);
      yield* this.poseTo({ neck: 0.6, head: -0.7 }, 0.2);
      yield* this.wait(rand(0.3, 0.6));
      const low = this.peckHeight() ?? 0;
      yield* this.reachDown(this.peckPose(1, 0), 0.08, low);
      const { pitch, neck, head } = this.pose;
      if (hammers) yield* this.hammerShell({ pitch, neck, head }, low);
      else yield* this.twistShell(1.3);
      if (this.atFood()) this.take(0.8);
      yield* this.poseTo({ neck: neck + 0.5, head: head + 0.4 }, 0.08);
      yield* this.wait(0.15);
      yield* this.relax();
      yield* this.wait(rand(0.4, 0.7));
    }
  }

  *flipStones(): Script {
    const x = this.stopSpot(8);
    yield* this.travelTo({ x, y: 0 });
    for (let i = 0; i < 3; i++) {
      yield* this.poseTo({ pitch: -0.3, neck: -0.2, head: -1.1 }, 0.12);
      yield* this.poseTo({ pitch: 0.1, head: -0.2 }, 0.1);
      this.world.burst('dust', this.pos.x + this.pose.facing * this.size * 0.5, 0.3, 4, this.pose.facing);
      yield* this.peck(Math.ceil(rand(2, 3)), 0.8);
      yield* this.moveOnGround(this.stopSpot(2));
    }
    yield* this.relax();
  }
}

export class BlackTurnstone extends Arenaria {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Arenaria melanocephala',
    common: 'Black Turnstone',
    note: 'Blackish above and on the breast with a white belly and a white spot in front of the eye; it flashes a bold black-and-white pattern in flight. Winters on the rocks, logs and weed at Gardiner from fall to spring. Flocks are usually small but can number 100 or more.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8 };

  static override ecology: Partial<Ecology> = { flockSize: 15,
    call: 'skirr-r-r-r-r (a rattle)',
    presence: [2, 2, 2, 2, 1, 0, 0, 1, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.23,
    body: '#2d2b2a',
    belly: '#f4f3ef',
    head: '#2a2927',
    breast: '#2d2b2a',
    spots: '#f3f1ec',
    wing: '#3b3836',
    wingStripe: '#f4f3ef',
    underwing: '#f4f3ef',
    rump: '#f4f3ef',
    tail: '#1f1e1d',
    beak: '#1b1b1b',
    legs: '#9a5f3c',
    eye: '#1c1310',
  };
}

export abstract class Calidris extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Calidris',
    common: 'Calidrid sandpipers',
    note: 'The small “peeps” and their larger relatives. They feed and travel in tight flocks that lift together and turn as one.',
  };

  /** Alone: out over the water in one level swing, and down on another stretch of the shore. */
  *wheel(): Script {
    const edge = edgeOf(this.world.habitat.water);
    // Down a good way from where it was, on whichever side there is more beach.
    const land = this.groundSpot(this.pos.x > edge - 18 ? edge - 27 : edge - 9, 3);
    this.say(this.ecology.call, 2);
    // In a flock, out only as far as the flock's room goes.
    const out = Math.min(edge + 18, this.box?.x[1] ?? Infinity);
    yield* this.wheelThrough([{ x: out, y: 6 }, { x: land.x, y: 4 }]);
    yield* this.flyTo(land);
    yield* this.relax();
  }

  /** The flock's flight: out over the water, level turns back and forth there, all together, and back to the shore. */
  *wheelTogether(): Script {
    const f = this.flock;
    if (!f) return yield* this.wheel();
    const edge = edgeOf(this.world.habitat.water);
    const { turns, home } = this.wheelCourse(edge);
    f.moveTo(home + 1);
    // Spread along the shore, a little unevenly; birds that ran ahead of a wave stop above where it reaches.
    const row = this.rowSpot(edge - 40, edge - (this.landingRun ? WAVE.reach + 1 : 5), 0.6, undefined, home, 1).x;
    if (f.station(this).rank === 0) this.say(this.ecology.call, 2);
    const through = yield* this.wheelThrough(turns, { speed: 0.95, spread: { x: 13, y: 5.5 }, ripple: 0.3 });
    // Landing on the run: down a few steps short of its place, and on up the beach. Or all in a bunch, and then out to its place.
    const x = this.landsBunched ? this.rowSpot(edge - 40, edge - 5, 0.3, undefined, home).x : row + this.landingRun;
    // Down within a moment of each other, the ones going farthest up the beach first, so none runs through birds already standing.
    const speed = Math.hypot(x - this.pos.x, this.pos.y) / (this.cruise * (through + 0.75 + (0.6 * (row - edge + 40)) / 35 - this.world.time));
    yield* this.flyTo({ x, y: 0 }, { speed: clamp(speed, 0.4, 1.6) });
    yield* this.moveOnGround(row, 2, true);
    yield* this.relax();
  }
  /** The turns of the flock's flight, and the middle of the stretch of shore it comes down on. */
  protected wheelCourse(edge: number): { turns: Vec[]; home: number } {
    const h = this.wheelHeight;
    return { turns: [{ x: edge + 24, y: h }, { x: edge + 10, y: h - 1 }, { x: edge + 25, y: h + 1 }, { x: edge + 11, y: h - 1 }, { x: edge + 23, y: h }, { x: edge - 23, y: h - 1 }], home: edge - 23 };
  }
  /** Whether the flock comes down in a tight bunch and scatters from there. */
  protected landsBunched = false;
  /** How high over the water the middle of the flock wheels. */
  protected wheelHeight = 9;
  /** How far it runs on as the flock lands (wheelTogether). */
  protected landingRun = 0;
}

export class Sanderling extends Calidris {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Calidris alba',
    common: 'Sanderling',
    note: 'The palest sandpiper: nearly white below and pale gray above, with a black bill and legs and no hind toe. Runs the wave edge on Gardiner Beach and the Miller Peninsula sand from fall to spring.',
  };

  static override ecology: Partial<Ecology> = {
    groundSpeed: 9,
    call: 'kwit kwit (short and sharp)',
    presence: [2, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 2],
  };

  static override behaviors: BehaviorTable<Sanderling> = {
    forage: {
      eats: 'sandCritters',
      label: 'Chase the wave edge',
      cue: 'Races down the wet sand after a wave slides back, probes and picks for the sand crabs it uncovered, and sprints back up the beach ahead of the next one, over and over, like a clockwork toy. Dunlin and Western Sandpipers do it too.',
    },
    wheel: {
      label: 'Flush and wheel',
      cue: 'Disturbed, it takes off and flies fast and low over the waves to another stretch of shore nearby, showing a bold white stripe down each wing.',
    },
    wheelTogether: {
      label: 'Wheel as a flock',
      cue: 'The flock takes off and swoops low over the waves, turning in tight coordination, the bold white wing stripes flashing, and comes down on the run in front of the surf.',
      flock: true,
      weight: 2,
    },
    roostTogether: {
      label: 'Roost together at high tide',
      cue: 'At high tide the flock roosts on the beach, closely packed and all facing into the wind, some birds standing and others squatting. They jostle for the places least exposed to it.',
      flock: true,
    },
  };

  protected override landingRun = 6;
  protected override wheelHeight = 7.5;

  // Its flights are over the surf, so the waves run for them too.
  override *wheel(): Script {
    this.world.surfers.set(this, 1);
    yield* super.wheel();
  }

  override *wheelTogether(): Script {
    this.world.surfers.set(this, 1);
    yield* super.wheelTogether();
  }

  /** Packed, all facing the wind off the water; one after another the bird at that edge gives up its place and trots past the rest to the sheltered end. */
  override *roostTogether(): Script {
    const n = this.group.length;
    const GAP = 0.35 * this.size, EVERY = 1.6, trips = Math.min(4, n - 1);
    // Its place in the row (rowSpot), taken before anyone moves.
    const place = this.placeIn();
    const start = this.world.time + 5;
    yield* super.roostTogether({
      sleep: false,
      spacing: 0.35,
      // Room behind them for the ones that move there.
      around: edgeOf(this.world.habitat.water) - 20,
      then: function* (this: Sanderling): Script {
        const settle = () => this.poseTo({ crouch: place % 2 ? 0.95 : 0.15, neck: this.restingPose().neck - 0.35, neckExt: 0.6, head: 0.1, puff: 0.4 }, 0.4);
        yield* settle();
        const turn = n - 1 - place;
        if (turn < trips) {
          yield* this.waitUntil(start + turn * EVERY);
          yield* this.relax(0.2);
          const x = this.pos.x - n * GAP;
          // In front of the others, and into its own row again beside the last of them.
          this.depthTo = 0.95 * this.size;
          yield* this.moveOnGround(x + 2 * GAP, 1.3, true);
          this.depthTo = this.ownRow;
          yield* this.moveOnGround(x, 1.3, true);
          this.pose.facing = 1;
          yield* settle();
        }
        yield* this.waitUntil(start + trips * EVERY + rand(3, 5));
      }.bind(this),
    });
  }

  override forage(): Script {
    return this.chaseWaves();
  }

  *chaseWaves(): Script {
    const edge = edgeOf(this.world.habitat.water);
    const w = this.world;
    w.surfers.set(this, 1);
    // Just above the highest the waves reach. A step or two down the beach from the wash when it follows it.
    const top = edge - WAVE.reach - rand(2.5, 5);
    yield* this.travelTo({ x: w.clampLand(top), y: 0 });
    const down = WAVE.up + WAVE.back * 0.5;
    for (let i = 0; i < 4; i++) {
      // It turns to follow as the wave turns back.
      while (w.waveTime < down || w.waveTime > down + 0.3) {
        if (w.waveTime > WAVE.up && w.waveTime < down) this.pose.facing = 1;
        yield;
      }
      yield* this.moveOnGround(edge - rand(3, 5), 2.4);
      yield* this.peck(1, 0.8);
      while (w.waveTime > down && w.waveTime < WAVE.every - 0.55) yield* this.peck(1, 0.7, false);
      while (w.waveTime > down) yield;
      yield* this.moveOnGround(top, 2.6);
    }
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.2,
    build: 0.55,
    headSize: 0.9,
    beakShape: 'stout',
    beakLength: 0.7,
    body: '#c2c6c8',
    belly: '#fcfcfa',
    head: '#e8eaea',
    wing: '#9ea3a6',
    wingBar: '#f6f6f4',
    wingStripe: '#ffffff',
    tail: '#8a8d8f',
    beak: '#171717',
    legs: '#171717',
    eye: '#111111',
  };
}

export class Dunlin extends Calidris {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Calidris alpina',
    common: 'Dunlin',
    note: 'A hunched, dull gray-brown sandpiper in winter, with a long bill that droops at the tip. The winter sandpiper flocks at Gardiner Beach and on the Discovery Bay flats, October to April. Winter flocks can be large and tight, flashing dark and white as they wheel over the water together. The main wintering sites hold flocks of 5,000 or more; the Grays Harbor flock averages about 30,000.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 9 };

  static override behaviors: BehaviorTable<Dunlin> = {
    forage: {
      eats: 'sandCritters',
      label: 'Probe the sand',
      cue: 'Makes short runs over the wet sand, stopping to push the bill in several times a second in a rapid stitch, like a sewing machine, mostly less than a quarter inch deep, feeling for small clams, worms and tiny crustaceans. Compare where each species feeds: Western in the shallows, Dunlin at the edge, Least on the dry mud above.',
    },
    wheel: {
      label: 'Flush and wheel',
      cue: 'Flies off on rapid wingbeats, out over the water and round to the shore again, showing a white line down the middle of each upperwing and bright white underwings.',
    },
    wheelTogether: {
      label: 'Wheel as a flock',
      cue: 'The whole flock lifts and flies out over the water, twisting and banking in unison. Each turn ripples through the birds, so the flock flashes dark backs, then white underwings, before it swings back in to the shore.',
      flock: true,
      weight: 2,
    },
  };

  static override ecology: Partial<Ecology> = { flockSize: 30,
    posture: 0.05,
    call: 'treeep (rough and reedy)',
    presence: [2, 2, 2, 1, 1, 0, 0, 0, 1, 2, 3, 3],
  };

  protected override probeBouts = 4;
  protected override stitch = { seconds: 1, gap: [0.16, 0.22] as [number, number], lift: 0.5, into: 0.17, run: 1.8 };

  /** Mostly under a quarter inch deep (`into`, in its own size), at one stop in four half the bill (scolopacidae.md, AAB-LH). */
  protected override *stitchHere(): Script {
    this.stitch.into = Math.random() < 0.25 ? 0.6 : 0.17;
    yield* super.stitchHere();
  }

  static override look: Partial<Look> = {
    length: 0.2,
    underwing: '#fbfaf6',
    wingStripe: '#f4f2ec',
    beakLength: 1.2,
    body: '#7d7a74',
    belly: '#f0eee8',
    head: '#7d7a74',
    breast: '#8c8a85',
    throat: '#e6e3dc',
    wing: '#6c6963',
    tail: '#5e5b57',
    beak: '#1e1e1e',
    legs: '#262626',
    eye: '#111111',
  };
}

export class WesternSandpiper extends Calidris {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Calidris mauri',
    common: 'Western Sandpiper',
    note: 'A small peep with a long, drooping bill and black legs; rusty scapulars show on fall juveniles. Migrates through Discovery Bay in late April and May and again from July to September. Migrant flocks can be huge. Hundreds of thousands pass through Grays Harbor in April.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 10 };

  static override ecology: Partial<Ecology> = { flockSize: 30,
    call: 'jeet, jeet (thin and sharp)',
    presence: [0, 0, 0, 2, 3, 1, 2, 3, 2, 0, 0, 0],
  };

  static override behaviors: BehaviorTable<WesternSandpiper> = {
    forage: {
      eats: 'sandCritters',
      label: 'Probe at the water’s edge',
      cue: 'Walks steadily along the edge of the water and through the shallows, probing the mud again and again for worms and tiny crustaceans, often with its head in the water. Its longer bill lets it feed in deeper water than the other small sandpipers.',
    },
    wheel: {
      label: 'Flush and circle back',
      cue: 'Calls as it takes wing, circles and comes down again farther along the shore, showing a white stripe along each wing and white on both sides of the tail.',
    },
    wheelTogether: {
      label: 'Wheel as a flock',
      cue: 'The whole flock springs up at once and bunches tight, wheeling, rising and falling together. The white bellies flash at each turn. Then it lands as suddenly, and the birds scatter to feed.',
      flock: true,
      weight: 2,
    },
  };

  protected override landsBunched = true;
  protected override wades = true;
  // In deeper water than the other peeps, and on the mud the water has just left (BirdWeb, Bent 1927).
  protected override feeds: [number, number] = [-7, 6];
  protected override probeBouts = 5;

  /** A few quick thrusts straight down, deep enough in the shallows to put its head under, and on. */
  protected override *stitchHere(): Script {
    yield* this.poseTo(this.over, 0.12);
    this.turnToFood(() => this.pos.x + this.pose.facing * this.groundReach);
    for (let k = 0; k < 4; k++) yield* this.bore(rand(0.5, 0.95), 0, k === 3);
    yield* this.relax(0.12);
  }

  static override look: Partial<Look> = {
    length: 0.16,
    beakLength: 1.1,
    body: '#9a8e80',
    belly: '#f6f4ef',
    head: '#8c8478',
    spots: '#b86f3a',
    wing: '#7a6e60',
    wingBar: '#f1ede4',
    wingStripe: '#f6f3ec',
    tailEdge: '#f6f3ec',
    tail: '#6a5f52',
    beak: '#1e1e1e',
    legs: '#2a2a2a',
    eye: '#111111',
  };
}

export class LeastSandpiper extends Calidris {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Calidris minutilla',
    common: 'Least Sandpiper',
    note: 'The smallest sandpiper: brown and streaked, with yellowish legs. Passes through in small numbers in spring and from July to September, on the drier mud and weed at the top of the Discovery Bay flats. Usually alone or in small groups, but five to ten thousand gather at Grays Harbor in late April.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 12 };

  static override behaviors: BehaviorTable<LeastSandpiper> = {
    forage: {
      eats: 'sandCritters',
      label: 'Pick over the mud',
      cue: 'Walks slowly with its head down along the upper edge of the flats, picking tiny crustaceans and insects off the surface. It only sometimes probes.',
    },
    roostTogether: {
      label: 'Roost in a small group',
      cue: 'At high tide it rests above the water alone or in a small group, not in the packed flocks of other sandpipers. Some birds stand on one leg, many tuck the bill into the back feathers, and one or two stay awake and watch.',
      flock: true,
    },
    wheel: {
      label: 'Flush in zigzags',
      cue: 'A bird flushed alone darts away in irregular zigzags like a snipe, calling, and shows a white stripe down each wing.',
    },
    wheelTogether: {
      label: 'Flush and circle as a flock',
      cue: 'The little flock flies up with thin, reedy cries, circles the area, turning this way and that together, and drops down again close to where it started.',
      flock: true,
      weight: 2,
    },
  };

  static override ecology: Partial<Ecology> = {
    // Alone or in small groups (BirdWeb, Audubon); no source gives a number for a small group.
    flockSize: 8,
    posture: 0.1,
    call: 'kreep (thin and rising)',
    presence: [0, 0, 0, 2, 2, 0, 1, 2, 2, 1, 0, 0],
  };

  // Higher up on the flats than the others.
  protected override feeds: [number, number] = [-12, -4];
  protected override probeBouts = 1;

  /** A picker, not a prober: head down, a step or two, a peck or two, and now and then one probe (BirdWeb, Audubon). */
  override *forage(): Script {
    yield* this.travelTo(this.foodSpot(6));
    yield* this.peck(1, 0.9);
    yield* this.crop(5, { pace: 0.5 });
    if (Math.random() < 0.25) yield* this.stitchHere();
    yield* this.relax();
  }

  override *roostTogether(): Script {
    yield* super.roostTogether({ spacing: 0.9 });
  }

  override *wheel(): Script {
    yield* this.toGround();
    this.say(this.ecology.call, 1.5);
    yield* this.zigzagAway();
  }

  /** Round over where it was, and down there again. */
  protected override wheelCourse(edge: number): { turns: Vec[]; home: number } {
    const home = clamp(this.flock?.center().x ?? this.pos.x, 24, edge - 14);
    return { turns: [[13, 8], [-13, 10], [12, 8], [-11, 9], [8, 7]].map(([x, y]) => ({ x: home + x, y })), home };
  }

  static override look: Partial<Look> = {
    length: 0.14,
    legLength: 0.28,
    beakLength: 0.75,
    body: '#8a7458',
    belly: '#f7f5f0',
    head: '#8a7458',
    cap: '#6a563c',
    breast: '#a79078',
    eyeLine: '#efe8d8',
    wing: '#74604a',
    wingStripe: '#f2ede2',
    tail: '#5f4e3a',
    tailEdge: '#f2ede2',
    beak: '#1c1c1c',
    legs: '#c9c05a',
    eye: '#111111',
  };
}

export abstract class Tringa extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Tringa',
    common: 'Shanks and yellowlegs',
    note: 'Tall, long-legged, long-necked sandpipers that wade and are the first to sound an alarm.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 15, flapRate: 6 };
  static override ecology: Partial<Ecology> = { flockSize: 4, groundSpeed: 6, posture: 0.3 };
  static override look: Partial<Look> = { build: 0.35, neckLength: 0.22, legLength: 0.6, wingSpan: 2.2, headSize: 0.65, beakShape: 'dagger', beakLength: 2 };

  static override behaviors: BehaviorTable<Tringa> = {
    bob: {
      label: 'Bob and call',
      cue: 'Dips the whole front of the body in quick bobs while calling. A wary yellowlegs on a mudflat sounds an alarm for every bird in earshot.',
    },
    roostTogether: {
      label: 'Rest on the rocks at high tide',
      cue: 'Where the tide covers its feeding places, it rests on rocks and reefs above the water until they are clear again, often standing on one foot.',
      flock: true,
    },
  };

  protected override wades = true;

  override *roostTogether(): Script {
    yield* super.roostTogether({ onRocks: true });
  }

  /** Works a fish in the bill round till it lies head first along it, sometimes at the second try, and swallows it. */
  protected *swallowHeadFirst(): Script {
    const item = this.pose.carry;
    if (!item) return;
    this.hold(item);
    const rest = this.restingPose();
    yield* this.poseTo({ pitch: rest.pitch, neck: rest.neck, head: 0.15, crouch: 0 }, 0.2);
    if (Math.random() < 0.5) {
      yield* this.poseTo({ carryTurn: 0.8, beakOpen: 0.35, head: 0.3 }, 0.14);
      yield* this.poseTo({ carryTurn: 0.15, beakOpen: 0.05, head: 0.1 }, 0.12);
      yield* this.wait(0.2);
    }
    yield* this.poseTo({ carryTurn: 0.9, beakOpen: 0.35, head: 0.3 }, 0.14);
    yield* this.poseTo({ beakOpen: 0.1 }, 0.1);
    yield* this.poseTo({ carryTurn: Math.PI / 2, beakOpen: 0.35, head: 0.6, neck: 1.1 }, 0.16);
    this.pose.carryTurn = 0;
    this.pose.swallow = 0.01;
    yield* this.gulpDown();
    yield* this.relax();
  }

  *bob(): Script {
    yield* this.toGround();
    this.say(this.ecology.call, 2.5);
    for (let i = 0; i < 6; i++) {
      yield* this.poseTo({ crouch: 0.35, neck: 1.1, pitch: 0.4 }, 0.12);
      yield* this.poseTo({ crouch: 0, neck: 0.95, pitch: 0.25 }, 0.12);
    }
    yield* this.relax();
  }
}

export class GreaterYellowlegs extends Tringa {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Tringa melanoleuca',
    common: 'Greater Yellowlegs',
    note: 'Tall and gray, spangled with white, with bright yellow legs and a long, slightly upturned bill. A few at the Discovery Bay shallows year-round, most in spring and fall.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'tew-tew-tew (loud and descending)',
    presence: [1, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 1],
  };

  static override behaviors: BehaviorTable<GreaterYellowlegs> = {
    forage: {
      eats: 'minnows',
      label: 'Chase minnows',
      cue: 'Wades slowly, then dashes through the shallows after a small fish, lunging and stabbing with its long bill. It turns the fish head first to swallow it. Sometimes it walks along swinging the bill tip from side to side through the water.',
    },
  };

  override forage(): Script {
    return this.chaseMinnows();
  }

  /** Wades and looks, runs a fish down, twice; now and then a walk along swinging the bill first (Audubon, BirdWeb, Bent 1927). */
  *chaseMinnows(): Script {
    if (!this.world.habitat.water) return;
    const wade = this.stopSpot(6);
    yield* this.travelTo({ x: wade, y: this.world.floorY(wade) });
    if (!this.takeLead() && Math.random() < 0.4) yield* this.swingBill();
    for (let i = 0; i < 2; i++) {
      if (!this.takeLead()) {
        yield* this.poseTo({ pitch: 0.15, neck: 0.75, head: -0.4 }, 0.25);
        yield* this.moveOnGround(this.stopSpot(4, this.size * 0.3), 0.3);
        yield* this.wait(rand(0.3, 0.6));
      }
      yield* this.chaseOnFoot(8);
      this.world.burst('splash', this.pos.x, 0, 3, this.pose.facing);
      yield* this.seize();
      yield* this.swallowHeadFirst();
    }
    yield* this.relax();
  }

  /** Walks on through the shallows with the tip of the bill in the water, swinging it from side to side. */
  private *swingBill(): Script {
    const [lo, hi] = [this.world.habitat.water!.from + 1, this.wadeMax()];
    const pace = 0.35 * this.ecology.groundSpeed;
    const x0 = this.pos.x;
    const dir = hi - x0 > x0 - lo ? 1 : -1;
    const far = Math.min(6, dir > 0 ? hi - x0 : x0 - lo);
    yield* this.strainAlong((t) => ({ x: x0 + dir * pace * t }), far / pace, { pitch: -0.5, crouch: 0.15, head: -1.2 }, { sweep: 1 });
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.34,
    body: '#8d8a82',
    belly: '#f8f7f3',
    head: '#9a968d',
    breast: '#bdb9b0',
    spots: '#f3f1eb',
    wing: '#7c786f',
    tail: '#e8e6df',
    tailBand: '#8d8a82',
    beak: '#26262a',
    beakBend: -0.03,
    legs: '#e8c53a',
    eye: '#111111',
    eyeRing: '#f1efe8',
  };
}

export abstract class Actitis extends Scolopacidae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Actitis',
    common: 'Spotted sandpipers',
    note: 'Two species of solitary shoreline sandpipers that never stop bobbing the rear end and fly with stiff, flickering wings.',
  };

  // Short glides on bowed wings between bursts of shallow, stiff beats, low over the water.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 11, glide: 0.35, flapRate: 11, flapDuty: 0.7, cyclePeriod: 0.5, ceiling: 6 };
  static override ecology: Partial<Ecology> = { flockSize: 1, perches: ['log', 'rock'], gait: 'walk', groundSpeed: 5, posture: 0.15, headBob: true, rearBob: 0.17 };
  static override look: Partial<Look> = { legLength: 0.22, tailLength: 0.35, wingSpan: 1.9, beakLength: 0.9 };

  static override behaviors: BehaviorTable<Actitis> = {
    forage: {
      eats: ['wrack', 'swarm', 'sandCritters'],
      label: 'Pick, stalk and dash',
      cue: 'Teeters along the shore, picking insects and small crabs off the ground and out of the shallows. On open flats it crouches low, stalks slowly, then dashes forward to grab one, and it snaps flying insects out of the air.',
    },
    teeter: {
      label: 'Teeter',
      cue: 'Bobs the rear half of its body and its tail up and down constantly as it walks along the water’s edge, nodding as it goes. The teetering is a good way to identify it.',
    },
  };

  protected override adjustFlightPose() {
    // Wings flicker through a narrow arc below the horizontal.
    this.pose.flap *= 0.35;
  }

  /** Up and down the water's edge with short stops. The rear bobs all along (ecology.rearBob). */
  *teeter(): Script {
    const edge = edgeOf(this.world.habitat.water);
    for (let i = 0; i < 6; i++) {
      // Between the wet sand and the shallows.
      const x = i % 2 ? this.wadeMax() - rand(0, 0.5) : edge - rand(1.5, 2.5);
      yield* this.travelTo({ x, y: this.restY(x) });
      // The head held still, so that only the rear is seen to move.
      yield* this.wait(rand(0.5, 0.9));
    }
    yield* this.relax();
  }

  /** Insects around the wrack and crabs on the flat, starting with whichever it is nearer (or saw). */
  override *forage(): Script {
    const flatFirst = this.meal?.kind === 'sandCritters';
    if (flatFirst) yield* this.huntFlat();
    yield* this.huntWrack(flatFirst);
    if (!flatFirst) {
      this.feedOn('sandCritters');
      yield* this.huntFlat();
    }
  }

  /** Picks insects off the wrack, then snaps one out of the air. */
  private *huntWrack(goTo: boolean): Script {
    if (goTo || this.meal?.kind !== 'wrack') this.feedOn('wrack');
    yield* this.toGround();
    for (let i = 0; i < 2; i++) {
      yield* this.moveOnGround(this.foodSpot(6).x);
      yield* this.peck();
      // The insect goes down before the next.
      yield* this.lookAround(0.7);
    }
    this.feedOn('swarm');
    // Under the swarm, facing the middle of it.
    const { x } = this.meal!.site;
    const mid = (x[0] + x[1]) / 2;
    yield* this.moveOnGround(clamp(this.pos.x, x[0], x[1]));
    this.pose.facing = this.pos.x < mid ? 1 : -1;
    yield* this.snapUp();
  }

  /** Stalks and dashes at a crab on the flat, picks another, and plucks one from the shallows. */
  private *huntFlat(): Script {
    yield* this.toGround();
    // Too near for a stalk: off to the far end of the flat first.
    const crab = this.foodSpot(20).x;
    // One it saw too near the water to stand on that side of it is stalked from inland.
    const seen = this.takeLead();
    const inland = !!seen && seen.x + this.groundReach > this.world.habitat.land[1];
    if (Math.abs(crab - this.pos.x) < 9 || (inland && this.pos.x > seen.x)) yield* this.moveOnGround(crab < 51 && !inland ? 57.5 : 42);
    yield* this.stalkAndDash(20);
    yield* this.lookAround(0.7);
    yield* this.moveOnGround(this.foodSpot(5).x);
    yield* this.peck();
    yield* this.lookAround(0.5);
    // One on the bottom of the shallows: it sees it, wades out to it and plucks it.
    const x = this.wadeMax();
    const at = x + this.groundReach;
    this.reveal({ x: at, y: this.world.floorY(at) });
    this.pose.facing = 1;
    yield* this.wait(0.3);
    yield* this.moveOnGround(x);
    yield* this.seize(this.world.floorY(at));
  }
}

export class SpottedSandpiper extends Actitis {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Actitis macularius',
    common: 'Spotted Sandpiper',
    note: 'Olive-brown above with bold dark spots below in summer and an orange bill; plain white below in fall. Nests along streams on the Miller Peninsula and feeds on the logs and wrack at Gardiner from April to September.',
  };

  static override ecology: Partial<Ecology> = {
    call: 'peet-weet! (clear and whistled)',
    presence: [0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.19,
    body: '#8a7b62',
    belly: '#fbfaf6',
    head: '#8a7b62',
    spots: '#2b2724',
    eyeLine: '#2a2622',
    wing: '#7a6c54',
    wingBar: '#f3f0e8',
    tail: '#6f6350',
    beak: '#e49a4a',
    legs: '#e0b88f',
    eye: '#111111',
  };
}

// =================================================================== Laridae

export class ShortBilledGull extends Larus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Larus brachyrhynchus',
    common: 'Short-billed (Mew) Gull',
    note: 'A small, round-headed gull with a short, unmarked greenish-yellow bill and a dark eye; the back is medium gray and the black wingtips have large white spots. In winter the white head is flecked with brown. The common winter gull at Gardiner and Discovery Bay, October to April, with a few through summer. Winter flocks can be large, resting together on beaches and fields.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, flapRate: 3.6 };

  static override ecology: Partial<Ecology> = { flockSize: 20,
    call: 'keeow, mew-mew-mew (high and nasal)',
    presence: [3, 3, 3, 2, 1, 1, 1, 2, 2, 3, 3, 3],
  };

  // research/birds/laridae-2.md (Audubon, BirdWeb, Bent 1921, Williams 1933).
  static override behaviors: BehaviorTable<ShortBilledGull> = {
    soar: {
      label: 'Soar',
      cue: 'Glides on long, pointed wings, much like the larger gulls.',
    },
    forage: {
      label: 'Pick along the tideline',
      cue: 'Walks and wades along the tideline, picking up small crustaceans, insects and shellfish. In wet fields it walks and picks up worms.',
    },
    dipFeed: {
      eats: 'plankton',
      label: 'Dip-feed',
      feeding: true,
      cue: 'Flies low over the water and dips to the surface to pick up small fish and tiny shrimp without landing.',
    },
  };

  *dipFeed(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const x = this.preySpot({ x: water.from + rand(6, 16), y: 0 }).x;
    // It hangs a little short of the food, and goes on down to it.
    yield* this.flyTo({ x: x - 4, y: 2.5 }, { land: false });
    yield* this.hoverFor(1.5, { aim: -0.9 });
    yield* this.dipTo(x, 0.6);
    this.take(0.5);
    // Up off the water before heading back to the beach.
    yield* this.flyTo({ x: this.pos.x + 2, y: 4 }, { land: false });
    yield* this.flyTo(this.groundSpot(water.from - 8, 6));
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.43,
    wingSpan: 2.5,
    headSize: 0.72,
    beakLength: 0.55,
    body: '#f6f6f3',
    belly: '#fbfbf9',
    head: '#f4f3f0',
    wing: '#8a96a3',
    tail: '#f6f6f3',
    beak: '#d8cf5a',
    legs: '#d8cf6a',
    eye: '#2a2018',
    wingTip: '#1c1c1e',
    wingTipSpots: '#ffffff',
    // Drawn as it looks in winter, when it is here.
    headStreaks: '#a08e78',
  };
  static override variants: Variants = {
    // First year: brownish gray, mottled, with a dark-tipped pinkish bill.
    juvenile: { body: '#b8b0a6', belly: '#c8c2b8', head: '#c4beb4', wing: '#9a9288', wingTip: '#4a423a', wingTipSpots: undefined, headStreaks: undefined, tail: '#6a645c', spots: '#8a8278', beak: '#a88a7a', beakBands: [{ color: '#2a2624', from: 0.65, to: 1 }], legs: '#c8a8a0' },
  };
}

export class CaliforniaGull extends Larus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Larus californicus',
    common: 'California Gull',
    note: 'Medium-large, with a darker gray back than a Glaucous-winged Gull, black wingtips with white spots, a dark eye and greenish legs; the bill has both a red and a black spot. Mostly late summer through winter on Gardiner Beach and the Discovery Bay bluffs, with some moving through in spring. Young birds are mottled brown for their first year.',
  };

  // Set wings are drawn a little raised, so their length shows from the side as it hangs in the wind.
  static override flight: Partial<FlightProfile> = { flapRate: 3, setWing: 0.45 };

  static override ecology: Partial<Ecology> = {
    call: 'kyow, kyow, kuh-kuh-kuh',
    presence: [1, 1, 1, 1, 1, 1, 2, 3, 3, 2, 1, 1],
  };

  static override behaviors: BehaviorTable<CaliforniaGull> = {
    soar: {
      label: 'Soar',
      cue: 'Hangs in the wind on long, pointed wings, moving slowly forward into it with hardly a flap, wings and tail always trimming a little.',
    },
    forage: {
      eats: 'wrack',
      label: 'Work the wrack line',
      cue: 'Walks and wades along the beach, picking through what the tide left for insects, small marine animals and scraps. On the coast in winter it lives largely by scavenging.',
    },
  };

  // "Hangs in the wind on outstretched wings and moves forward into it without a flap; wings and tail constantly adjusted" (Bent 1921).
  override *soar(): Script {
    const dir = this.pos.x < this.mid ? 1 : -1;
    const y = rand(20, 26);
    yield* this.flyTo({ x: this.within(this.mid - dir * 14), y }, { land: false });
    let t = 0;
    const trim = { after: true };
    for (const leg of [0, 1])
      yield* this.alongside(this.flyTo({ x: this.within(this.mid + dir * 16 * leg), y: y - 1.5 * leg }, { land: false, glide: true, speed: 0.13 }), (dt) => {
        t += dt;
        this.pose.wingTilt = 0.07 * Math.sin(t * 2.3) + 0.04 * Math.sin(t * 5.1 + 1);
        this.pose.tailFan = 0.35 + 0.3 * Math.sin(t * 1.7);
        this.pose.tailAngle = 0.12 * Math.sin(t * 2.9);
      }, trim);
    Object.assign(this.pose, { tailFan: 0, tailAngle: this.look.tailCock });
    yield* this.fly();
  }

  override forage(): Script {
    return this.wrackLine();
  }

  *wrackLine(): Script {
    const edge = edgeOf(this.world.habitat.water);
    yield* this.travelTo(this.mealRange(true) ? this.foodSpot(4) : { x: this.world.clampLand(edge - rand(4, 8)), y: 0 });
    for (let i = 0; i < 4; i++) {
      yield* this.moveOnGround(this.foodSpot(6).x);
      yield* this.peck(Math.ceil(rand(1, 2)), 1);
      if (this.pose.carry) {
        // Head up to swallow a sand-hopper.
        yield* this.poseTo({ head: 0.6, neck: 1.2 }, 0.15);
        yield* this.relax(0.15);
      }
    }
    yield* this.relax();
  }

  static override look: Partial<Look> = {
    length: 0.53,
    wingSpan: 2.4,
    body: '#f5f5f2',
    belly: '#fbfbf9',
    head: '#f5f5f2',
    headStreaks: '#a08e78',
    wing: '#6f7a86',
    wingTip: '#1c1c1e',
    wingTipSpots: '#ffffff',
    tail: '#f5f5f2',
    beak: '#e6c93a',
    beakBands: [{ color: '#c8301f', from: 0.6, to: 0.74 }, { color: '#1c1c1e', from: 0.74, to: 0.86 }],
    legs: '#a7b58a',
    eye: '#1a1410',
  };
  static override variants: Variants = {
    // First year: mottled brown with a dark-tipped pink bill.
    juvenile: { body: '#9a8c7c', belly: '#a89c8c', head: '#a8a090', wing: '#7e7062', wingTip: '#3a322c', wingTipSpots: undefined, headStreaks: undefined, tail: '#4e463e', spots: '#5e5246', beak: '#c49a98', beakBands: [{ color: '#2a2624', from: 0.65, to: 1 }], legs: '#c8a0a0' },
  };
}

export abstract class Chroicocephalus extends Laridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Chroicocephalus',
    common: 'Hooded gulls',
    note: 'Small, light gulls with slim bills that fly like terns. In breeding plumage the head is dark.',
  };

  // Lighter than a Larus: quick, buoyant wingbeats and good hovering.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 10, agility: 0.8, hover: 0.45, glide: 0.5, flapRate: 4.5, flapDuty: 0.9 };
  static override look: Partial<Look> = { build: 0.45, headSize: 0.65, beakShape: 'thin', beakLength: 0.55, wingShape: 'pointed' };

  static override behaviors: BehaviorTable<Chroicocephalus> = {
    forage: {
      label: 'Pick along the tideline',
      cue: 'Walks and wades along the tideline, picking flies and their larvae from the drift of seaweed and shrimp from the shallows.',
    },
    footPaddle: PADDLE,
    skimDips: {
      eats: 'plankton',
      label: 'Skim and dip',
      feeding: true,
      cue: 'Flies light and buoyant low over the water, like a tern, and drops again and again to pick small fish, krill and other crustaceans from the surface, its feet sometimes touching the water.',
    },
  };

  *skimDips(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    const [lo, hi] = this.mealRange() ?? [water.from + 15, water.from + 30];
    yield* this.flyTo({ x: lo - 4, y: 3 }, { land: false });
    // The climb out of a dip goes on the way it flies but stops short of the next dip, so it never has to turn back.
    const step = (hi - lo) / 3;
    for (let i = 0; i < 3; i++) {
      const x = lo + step * (i + 0.5);
      yield* this.dipTo(x);
      this.take(0.4);
      yield* this.flyTo({ x: x + Math.min(2, step / 2), y: 3 }, { land: false });
      // It flutters there a moment before the next dip, which it starts from that, not from a fast swing past.
      yield* this.hoverFor(rand(0.2, 0.5));
    }
    yield* this.flyTo(this.groundSpot(water.from - 8, 6));
    yield* this.relax();
  }
}

export class BonapartesGull extends Chroicocephalus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Chroicocephalus philadelphia',
    common: 'Bonaparte’s Gull',
    note: 'A small, pale gull with a thin black bill, pink legs, a dark ear spot in winter and a white wedge on the outer wing, edged with black behind. Passes through Discovery Bay in flocks in April and May and from October to November, often over tide rips. Flocks often gather over tide rips, dipping to the surface to pick up small prey.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 30,
    call: 'geeer (nasal, tern-like rasp)',
    presence: [1, 1, 1, 2, 2, 0, 0, 1, 2, 3, 3, 1],
  };

  static override look: Partial<Look> = {
    length: 0.33,
    wingSpan: 2.6,
    body: '#f7f7f5',
    belly: '#fcfcfa',
    head: '#f4f4f2',
    cheek: '#3a3a3a',
    wing: '#a4adb5',
    wingTip: '#fdfdfd',
    wingEdge: '#1c1c1e',
    tail: '#f7f7f5',
    beak: '#1c1c1c',
    legs: '#e58a90',
    eye: '#1a1410',
  };
  static override variants: Variants = {
    // First winter: like the adult, with a dark bar across the back of the wing and paler legs.
    juvenile: { spots: '#4a4440', legs: '#e0a090' },
  };
}

export abstract class Hydroprogne extends Laridae {
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Hydroprogne',
    common: 'Caspian tern',
    note: 'A genus of one: the largest tern, with a heavy, bright red bill.',
  };

  static override flight: Partial<FlightProfile> = { cruiseSpeed: 13, power: 0.5, agility: 0.5, hover: 0.4, glide: 0.5, flapRate: 3.5, flapDuty: 1 };
  static override look: Partial<Look> = { build: 0.55, headSize: 0.85, legLength: 0.12, tailLength: 0.22, tailShape: 'forked', wingSpan: 2.6, beakShape: 'dagger', beakLength: 1.3, crest: 'shaggy' };

  static override behaviors: BehaviorTable<Hydroprogne> = {
    soar: {
      label: 'Soar',
      cue: 'Soars like a gull on broad wings, and between glides flies on with strong, slow wingbeats.',
    },
    forage: {
      eats: 'baitfish',
      label: 'Hover and plunge',
      needs: 'water',
      roams: true,
      cue: 'Patrols high over the water with its bill angled down, stops to hover for a moment over a fish, then flexes its wings and drops headfirst, usually going right under. It swallows most fish in flight, soon after the catch.',
    },
  };

  protected override holdsCrosswise = true;
  /** It meets the fish head down, on the line of its dive. */
  protected override sunkPose = { pitch: -1.3, head: -1.3 };

  override forage(): Script {
    return this.plungeDive();
  }

  *plungeDive(): Script {
    const water = this.world.habitat.water;
    if (!water) return;
    // Out along the water and back [ADW: usually along a shoreline], 3 to 30 m up (heights in the scene are relative),
    // the bill down all the way [BOW, BW, AAB].
    const f = -1;
    const x = this.pickFish(f, water.from + 25, water.from + 30);
    this.showAsHeld('fish', f);
    const y = 18;
    yield* this.flyTo({ x: water.from + 2, y: y - 2 }, { land: false });
    yield* this.billDown(this.flyTo({ x: 93, y }, { land: false, speed: 0.5 }), -0.8);
    yield* this.billDown(this.swingRound(3.5, false, 0.5), -0.8);
    yield* this.billDown(this.flyTo({ x: x + 3.4, y }, { land: false, speed: 0.4 }), -0.8);
    yield* this.watchFish(x, f, this.hoverFor(1.5, { aim: -1.1, settle: { x, y } }));
    // "Flexes its wings and plunge-dives, usually submerging completely" [BOW]: bent and partly drawn in, not shut.
    yield* this.plungeAt(x, { fold: { sweep: 0.6, raise: 0.5, pitch: -1.3, twist: 0, bend: 1 }, under: true });
    yield* this.swallowInFlight(this.flyTo({ x: water.from + 6, y: 14 }, { land: false, speed: 0.45 }));
    // On to the beach ahead of it to rest.
    this.roaming = false;
    yield* this.flareDown(this.clearSpot(water.from - 13, 4));
    yield* this.relax();
  }
}

export class CaspianTern extends Hydroprogne {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Hydroprogne caspia',
    common: 'Caspian Tern',
    note: 'The largest tern, as big as many gulls: white with a black cap, a thick coral-red bill, sometimes dark at the tip, and dark undersides to the wingtips. Fishes over Discovery Bay and the Gardiner shallows from April to September. Often rests in small groups on beaches and spits.',
  };

  static override ecology: Partial<Ecology> = { flockSize: 8,
    call: 'rrraah! (deep and raspy)',
    presence: [0, 0, 0, 1, 2, 2, 3, 3, 1, 0, 0, 0],
  };

  static override look: Partial<Look> = {
    length: 0.53,
    body: '#f7f7f5',
    belly: '#fcfcfa',
    head: '#f4f4f2',
    cap: '#1b1b1b',
    wing: '#a3abb4',
    underwing: '#43474b',
    tail: '#f2f2ef',
    beak: '#d8381f',
    legs: '#1a1a1a',
    eye: '#1a1410',
  };
  static override variants: Variants = {
    // Juvenile: duskier cap, scaly back and a paler orange bill.
    juvenile: { cap: '#3a3a3a', spots: '#8a7a6a', beak: '#e07a3a' },
  };
}

// ================================================================== Alcidae

/** How a flock of auks that have to run to get up flies off together (Bird.travelInFormation): one behind another, with no signal and no calls. */
const OFF_IN_TURN: Formation = { height: 4.5, signal: [{}, {}], wave: 0.08, silent: true };

export abstract class Alcidae extends Charadriiformes {
  static override diving: Partial<DiveProfile> = { depth: 8, stroke: 'wings', surfaceReach: 8 };
  static override taxon: Taxon = {
    rank: 'family',
    name: 'Alcidae',
    common: 'Auks',
    note: 'Cold-water diving birds that use short wings to fly under water. In the air the same wings must beat very fast, so the flight is direct and whirring, low over the water.',
  };

  static override flight: Partial<FlightProfile> = {
    cruiseSpeed: 18,
    power: 0.3,
    agility: 0.25,
    braking: 0.1,
    glide: 0.05,
    flapRate: 8,
    flapDuty: 1,
    ceiling: 6,
  };

  static override ecology: Partial<Ecology> = { flockSize: 6, habitat: 'beach', perches: [], gait: 'walk', groundSpeed: 3, swims: true, posture: 0.35 };
  static override look: Partial<Look> = { build: 0.75, neckLength: 0.08, legLength: 0.06, tailLength: 0.12, wingSpan: 1.4, headSize: 0.8, beakShape: 'dagger', beakLength: 1.2, legsTrail: true };

  static override behaviors: BehaviorTable<Alcidae> = {
    forage: {
      eats: 'baitfish',
      label: 'Dive for fish',
      cue: 'Slips under and flies through the water with its wings. It stays down for many seconds and comes up some way off. Loons and grebes swim down mostly with their feet.',
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Fast, low and direct over the water on small wings that beat very rapidly.',
    },
    raftTogether: {
      label: 'Raft together',
      needs: 'water',
      cue: 'Flocks rest together in loose rafts on open water.',
      flock: true,
    },
  };

  protected diveTime = 2.5;
  protected diveReach = 8;
  protected dives = 3;

  override forage(): Script {
    return this.dive();
  }

  /** None: an auk that needs a run to get up (murre, auklet) sets its own. */
  protected override runUp = 0;

  /** Whether it swings round wide in the air to go back the way it came from, instead of turning round on the water before it goes. */
  protected swingsWide = false;

  // Low and direct over the water to a new spot, toward the side with more water, after a run that way for one that
  // needs it. In a flock, to a clear place at least two body lengths off, or with none it stays on the water; one already up comes down where there is room.
  override *fly(): Script {
    const spot = this.waterSpot();
    const range = this.world.swimRange();
    if (!spot || !range) return yield* super.fly();
    const room = (d: number) => (d === 1 ? range[1] - this.pos.x : this.pos.x - range[0]);
    if (this.flock?.on) {
      const [lo, hi] = [Math.max(range[0], this.box?.x[0] ?? 0), Math.min(range[1], this.box?.x[1] ?? 100)];
      const clear = Array.from({ length: Math.max(0, Math.floor((hi - lo) / 0.5)) }, (_, i) => lo + i * 0.5).filter((x) => Math.abs(x - this.pos.x) >= this.size * 2 && this.clearWater(x) === x);
      if (!clear.length && this.afloat) return yield* this.lookAround(rand(2, 4));
      spot.x = clear.length ? clear[Math.floor(Math.random() * clear.length)] : this.clearWater(spot.x);
    } else {
      const to = room(1) >= room(-1) ? 1 : -1;
      const far = to === 1 ? range[1] - 1 : range[0] + 1;
      const near = this.pos.x + to * this.size * 3;
      spot.x = to === 1 ? clamp(spot.x, Math.min(near, far), far) : clamp(spot.x, far, Math.max(near, far));
    }
    this.claim = spot;
    const dir = spot.x >= this.pos.x ? 1 : -1;
    const f = this.pose.facing;
    if (this.runUp && this.afloat) yield* this.runOffLow(spot.x);
    else if (this.swingsWide && dir !== f) {
      const ahead = room(f);
      const out = Math.min(this.size, ahead / 3);
      yield* this.flyTo({ x: this.pos.x + f * out, y: this.size * 0.8 }, { land: false });
      const width = Math.min(ahead - out - 1, this.size * 1.8);
      if (width > 0.3) yield* this.swingRound(width);
    }
    yield* this.flyTo(spot);
    yield* this.relax();
  }

  protected formation = OFF_IN_TURN;

  override *flyTogether(): Script {
    if (!this.runUp || !this.flock?.away) return yield* super.flyTogether();
    yield* this.travelInFormation(['up', 'back'], this.formation);
  }

  /** Off the water toward x with a run of `runUp`, or half the way if that is less, then level and low most of the way there. */
  protected *runOffLow(x: number): Script {
    const go = x - this.pos.x;
    const run = Math.min(this.runUp, Math.abs(go) / 2);
    if (run < 1) return;
    yield* this.runOff(this.pos.x + Math.sign(go) * run, 0.3 + 0.08 * run, { pitch: 0.2 });
    // Barely up, it levels off at once.
    this.vel.y = 2;
    yield* this.flyTo({ x: x - Math.sign(go) * Math.min(9, (Math.abs(go) - run) / 2), y: this.size * 0.3 }, { land: false });
  }

  /** Off out of the scene to `out`, past its edge, gone a moment, and back in from there to the water with an empty bill. */
  protected *offAndHome(out: Vec): Script {
    // The whole flock, or one bird on its own.
    const f = this.flock?.away ? this.flock : null;
    yield* this.flyTo(out, { land: false, exit: true, speed: 1.2 });
    this.hold(null);
    this.vel = { x: 0, y: 0 };
    this.pose.facing = out.x > 50 ? -1 : 1;
    if (f) yield* this.untilAllOff(f);
    yield* this.wait(1.5 + 2 * (f?.delay(this) ?? 0));
    if (f) {
      f.depart();
      f.away = false;
    }
    const spot = f?.destination(this) ?? this.waterSpot();
    if (!spot) return;
    if (!f && this.flock?.on) spot.x = this.clearWater(spot.x);
    this.claim = spot;
    yield* this.flyTo(spot);
    yield* this.relax();
  }

  override *raftTogether(splash = false, opts: Parameters<Bird['raftTogether']>[1] = { loose: true, doze: true }): Script {
    yield* super.raftTogether(splash, opts);
  }

  /** Before each dive it swims a little way with its head under, looking. */
  protected peerSwim = false;

  *dive(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    for (let i = 0; i < this.dives; i++) {
      const m = this.mealRange();
      const dir = (m ? (m[0] + m[1]) / 2 > this.pos.x : this.pos.x <= 78) ? 1 : -1;
      if (this.peerSwim) yield* this.swimPeering(dir);
      else yield* this.wait(rand(0.3, 0.8));
      yield* this.diveUnder(this.diveTime, dir * this.diveReach);
      if (this.pose.carry) yield* this.wait(0.9);
    }
    yield* this.relax();
  }

}

export abstract class Cepphus extends Alcidae {
  static override diving: Partial<DiveProfile> = { depth: 9, stroke: 'both', surfaceReach: 10 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Cepphus',
    common: 'Guillemots',
    note: 'Black alcids with white wing patches and bright red feet. They hunt close to the bottom near shore and nest in crevices and burrows.',
  };

  // Bottom feeders that fly under water with their wings and paddle with their feet too, stay down long (means of
  // 67 and 87 s in the field, here shortened like every dive in the app) and come up well away (research/birds/alcidae.md).
  protected override diveTime = 6;
  protected override diveReach = 12;
  protected override dives = 2;
  protected override peerSwim = true;
  // "Slide sideways for a while before completing its direction change" (UPS in research/birds/alcidae.md).
  protected override swingsWide = true;

  static override behaviors: BehaviorTable<Cepphus> = {
    forage: {
      label: 'Dive for fish',
      cue: 'Swims with its head under to look, then slips under and flies with its wings, steering and paddling with its red feet too. It hunts along the bottom, stays down about a minute, and comes up well away from where it went under. Loons and grebes dive with their feet alone.',
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Fast, low and direct over the water on short wings that beat very rapidly, its red feet trailing behind. Like other auks it swings wide when it turns. It lands on the water, or on a rock near the shore.',
    },
    raftTogether: {
      label: 'Raft together',
      cue: 'Rests in loose groups on sheltered water near shore, spaced apart except for mates, which sit close together. Birds doze on the water.',
    },
    whistleDisplay: {
      label: 'Whistle display',
      cue: 'On the water near the nest cliffs in spring, hunches with the tail a little raised and the wings slightly out, throws the head back and whistles with the bill open, showing the scarlet mouth. Mates whistle in duets, and a male chases or circles his mate on the water, sometimes after her underwater.',
    },
  };

  override *raftTogether(): Script {
    yield* super.raftTogether(false, { spacing: 1.6, mates: 0.3, doze: true });
  }

  /**
   * The hunch-whistle with its mate: both on the water, each hunched with the tail cocked and the wings a little
   * out, head thrown back and bill open on the scarlet mouth, in turn; then he chases her across the water.
   */
  *whistleDisplay(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    const range = this.world.swimRange()!;
    const [mate] = this.company(1, [range[0] + 2, range[1] - 2]);
    const HUNCH = { neck: 1.5, neckExt: 0.55, head: 1.2, pitch: 0.05, tailAngle: 0.55, beakOpen: 1, flap: -0.35 };
    const rest = this.restingPose();
    const whistle = function* (this: Cepphus, bird: Bird): Script {
      const from = { ...bird.pose };
      bird.pose.wings = 'open';
      yield* this.tween(0.2, (t) => {
        for (const [k, v] of Object.entries(HUNCH) as [keyof typeof HUNCH, number][]) bird.pose[k] = from[k] + (v - from[k]) * t;
      });
      yield* this.wait(0.6);
      yield* this.tween(0.2, (t) => {
        for (const k of Object.keys(HUNCH) as (keyof typeof HUNCH)[]) bird.pose[k] = HUNCH[k] + ((k === 'flap' ? 0 : rest[k]) - HUNCH[k]) * t;
      });
      bird.pose.wings = 'folded';
    }.bind(this);
    if (mate) {
      mate.pose.facing = mate.pos.x > this.pos.x ? -1 : 1;
      this.pose.facing = mate.pos.x > this.pos.x ? 1 : -1;
    }
    this.say(this.ecology.call, 3);
    for (let i = 0; i < 3; i++) {
      yield* whistle(this);
      if (mate) yield* whistle(mate);
    }
    if (!mate) return yield* this.relax();
    // The chase: she makes off across the water and he follows close behind.
    const away: 1 | -1 = mate.pos.x - range[0] > range[1] - mate.pos.x ? -1 : 1;
    const m0 = mate.pos.x;
    const b0 = this.pos.x;
    const run = this.size * 4;
    mate.pose.facing = away;
    this.pose.facing = away;
    yield* this.tween(2.4, (t) => {
      mate.pos.x = clamp(m0 + away * run * t, range[0], range[1]);
      this.pos.x = clamp(b0 + (mate.pos.x - away * this.size * 1.2 - b0) * Math.min(1, t * 1.6), range[0], range[1]);
      mate.pose.stride = this.pose.stride = Math.sin(t * 40);
    });
    mate.pose.stride = this.pose.stride = 0;
    yield* this.relax();
  }
}

export class PigeonGuillemot extends Cepphus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Cepphus columba',
    common: 'Pigeon Guillemot',
    note: 'Black with a large white wing patch and bright red feet and mouth. Nests in the bluffs and on Protection Island; seen near shore off Gardiner Beach all year, most often April to August.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 9 };

  static override ecology: Partial<Ecology> = {
    // Up to 100 together on the water (Race Rocks Ecological Reserve), resting spaced apart (research/birds/alcidae.md):
    // wide spacing, so the flock that fits the camera's frame is a few loose pairs, not a packed raft.
    flockSize: 100,
    flockSpacing: 3,
    call: 'a thin, high seeeee whistle',
    presence: [1, 1, 1, 2, 3, 3, 3, 3, 2, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.33,
    beakLength: 1.1,
    body: '#1e1b1a',
    belly: '#1e1b1a',
    head: '#1e1b1a',
    wing: '#1e1b1a',
    wingBar: '#fbfbf9',
    tail: '#1e1b1a',
    beak: '#161616',
    legs: '#e8402a',
    mouth: '#e8402a',
    eye: '#111111',
  };
}

export abstract class Cerorhinca extends Alcidae {
  static override diving: Partial<DiveProfile> = { depth: 10 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Cerorhinca',
    common: 'Rhinoceros Auklet',
    note: 'A genus of one: a burrow-nesting alcid, in the puffin lineage, that fishes by day and brings food to the colony after dark.',
  };

  // Long dives to deeper water for schooling fish.
  protected override diveTime = 3;
  protected override diveReach = 9;
  protected override dives = 2;

  // Takeoff "clumsy and laborious" (AU in research/birds/alcidae.md).
  protected override runUp = 9;
  protected override formation: Formation = { ...OFF_IN_TURN, shapes: ['bunch', 'bunch'] };

  static override behaviors: BehaviorTable<Cerorhinca> = {
    flyTogether: {
      label: 'Fly off together',
      cue: 'One after another they run along the surface to get up, and the flock flies off fast.',
      leaves: true,
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Takeoff looks clumsy and laborious, with a run along the surface. Once up it is fast, low and direct over the water on small wings that beat very rapidly.',
    },
    carryFishHome: {
      eats: 'baitfish',
      label: 'Carry fish to the colony',
      feeding: true,
      cue: 'Comes up with several small fish, often five or six, held crosswise in the bill. It does not eat them: they are for the chick on Protection Island. It waits on the water until dark, away from the gulls, then flies in fast.',
      leaves: true,
    },
    raftTogether: {
      label: 'Raft together',
      needs: 'water',
      cue: 'In winter, flocks may rest through the night on coastal bays, and fly out to feed by day.',
    },
  };

  *carryFishHome(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    yield* this.diveUnder(3, this.diveDx(9));
    if (!this.pose.carry) return yield* this.relax();
    // A bill full of fish, carried home to the burrow. It sits on the water with them, waiting for dark (SEAQ), drifting
    // in from the end of the bay, which leaves room for its run.
    this.hold(this.pose.carry);
    yield* this.lookAround(rand(2, 3));
    const x = Math.min(this.pos.x, this.world.swimRange()![1] - this.runUp - 12);
    yield* this.moveOnGround(this.flock?.on ? this.clearWater(x) : x, 0.6, true);
    yield* this.lookAround(rand(2, 3));
    // Off fast toward the colony, out past the end of the bay.
    yield* this.runOffLow(this.pos.x + this.runUp * 2);
    yield* this.offAndHome({ x: 114, y: 4 });
  }

  /** What it carries home is a whole load, not one fish. */
  protected override hold(item: Item | null, seconds?: number, underfoot?: boolean) {
    super.hold(item === 'fish' && this.current === 'carryFishHome' ? 'fishes' : item, seconds, underfoot);
  }
}

export class RhinocerosAuklet extends Cerorhinca {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Cerorhinca monocerata',
    common: 'Rhinoceros Auklet',
    note: 'Dusky gray with a stout orange bill, a small horn at its base, and white plumes on the face in summer. Protection Island at the mouth of Discovery Bay holds one of the largest colonies in the world; the birds come in after dark with fish, March to September.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8 };

  static override ecology: Partial<Ecology> = { flockSize: 10,
    call: 'a low, growling moan, mostly at the colony',
    presence: [1, 1, 1, 2, 3, 3, 3, 3, 2, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.38,
    beakShape: 'stout',
    beakLength: 1.1,
    body: '#4b4a4c',
    belly: '#a8a7a6',
    head: '#3f3d3f',
    eyeLine: '#f2f0ea',
    wing: '#3a383a',
    tail: '#3a383a',
    beak: '#e8a23a',
    legs: '#e1a64a',
    eye: '#f0ece0',
  };
}

export abstract class Brachyramphus extends Alcidae {
  // Dives too quickly to see how (BENT in research/birds/alcidae.md).
  static override diving: Partial<DiveProfile> = { depth: 7, quickUnder: 2.5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Brachyramphus',
    common: 'Brachyramphus murrelets',
    note: 'Small, secretive alcids that feed at sea and nest alone on the high limbs of old-growth conifers, up to many miles inland.',
  };

  // Commutes to the forest, so unlike the other auks it climbs well above the water.
  static override flight: Partial<FlightProfile> = { cruiseSpeed: 20, power: 0.4, flapRate: 10, ceiling: 30 };

  // A mean of 44 s in the field (TH89), shortened like every dive.
  protected override diveTime = 3.5;
  protected override diveReach = 6;

  static override behaviors: BehaviorTable<Brachyramphus> = {
    dawnFlight: {
      label: 'Dawn flight inland',
      cue: 'Before sunrise it leaves the water, often in a pair, climbs high and flies fast over the land, calling keer, keer. It is on its way to the old forest, where it nests high in a tree, as no other auk does. It returns to the bay later.',
      flock: 'either',
      leaves: true,
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Rises quickly and easily off the water, then flies very fast, low and straight on small wings that beat very rapidly.',
    },
    raftTogether: {
      label: 'Rest in pairs',
      needs: 'water',
      cue: 'Rests on calm water near shore in pairs, sometimes several pairs scattered near each other.',
    },
  };

  *dawnFlight(): Script {
    if (!this.world.habitat.water) return;
    yield* this.wait(this.stagger);
    this.say(this.ecology.call, 2.5);
    // Off high over the beach, out of sight inland.
    yield* this.offAndHome({ x: -14, y: 27 });
  }
}

export class MarbledMurrelet extends Brachyramphus {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Brachyramphus marmoratus',
    common: 'Marbled Murrelet',
    note: 'A small, dumpy alcid, black above and white below in winter and mottled brown in summer, with a thin bill. Scarce but regular on Discovery Bay and the strait; look for singles and pairs off Gardiner Beach, especially in summer. At times a few pairs gather, up to 17 birds.',
  };

  static override ecology: Partial<Ecology> = {
    // In pairs, not in large flocks (AU, BW, TH89 in research/birds/alcidae.md); at times groups of 3 to 17 (Evans Mack
    // et al. 2004, Northwestern Naturalist).
    flockSize: 2,
    call: 'keer! keer! (fast and gull-like, given in flight)',
    presence: [1, 1, 1, 2, 2, 2, 2, 2, 1, 1, 1, 1],
  };

  static override look: Partial<Look> = {
    length: 0.25,
    beakLength: 0.7,
    body: '#2a2b2e',
    belly: '#f4f3ef',
    head: '#2a2b2e',
    throat: '#f4f3ef',
    wingBar: '#f4f3ef',
    wing: '#2a2b2e',
    tail: '#2a2b2e',
    beak: '#1c1c1c',
    legs: '#3a3a3a',
    eye: '#111111',
  };
}

export abstract class Uria extends Alcidae {
  // Goes under with its wings half spread, and flies with them partly extended (BENT, BN in research/birds/alcidae.md).
  static override diving: Partial<DiveProfile> = { depth: 11, fold: 0.5, quickUnder: 2.5 };
  static override taxon: Taxon = {
    rank: 'genus',
    name: 'Uria',
    common: 'Murres',
    note: 'Large, upright alcids that nest shoulder to shoulder on bare cliff ledges and dive deeper than any other bird here.',
  };

  protected override diveTime = 3.5;
  protected override diveReach = 12;
  protected override dives = 2;
  // "Patters along the surface to rise" (BENT, ADW).
  protected override runUp = 11;
  // Files (Loomis, in BENT).
  protected override formation: Formation = { ...OFF_IN_TURN, shapes: ['line', 'line'] };

  static override behaviors: BehaviorTable<Uria> = {
    flyTogether: {
      label: 'Fly off together',
      cue: 'One after another they patter along the surface to get up, and string out in a line low over the water.',
      leaves: true,
    },
    forage: {
      label: 'Dive for fish',
      cue: 'Opens its wings halfway as it goes under, then flies through the water after small fish. It stays down for many seconds and comes up some way off.',
    },
    fly: {
      label: 'Fly to a new spot',
      cue: 'Patters along the surface to get up, then flies fast and straight on quick, steady wingbeats, the head held a little low.',
    },
    wingFlap: {
      label: 'Stand up and flap',
      cue: 'Rises up on the water, flaps its wings to shake the water off, and settles back down.',
    },
  };

  /** Head and neck carried a little below the level of the body (BENT). */
  protected override adjustFlightPose() {
    this.pose.neck = -0.25;
  }

  *wingFlap(): Script {
    if (!this.world.habitat.water) return;
    yield* this.toWater();
    yield* this.poseTo({ pitch: 1, neck: 1.3 }, 0.35);
    this.pose.wings = 'open';
    for (let t = 0; t < 2.2; ) {
      t += yield;
      this.pose.flap = Math.sin(t * 20);
    }
    this.pose.wings = 'folded';
    yield* this.relax(0.4);
  }
}

export class CommonMurre extends Uria {
  static override taxon: Taxon = {
    rank: 'species',
    name: 'Uria aalge',
    common: 'Common Murre',
    note: 'Chocolate-brown above and white below, with a long, thin, pointed bill and an upright stance. A small colony on Protection Island, and regular in the strait and off Gardiner Beach year-round, most often fall to spring. Outer-coast colonies hold as many as 10,000 birds.',
  };

  static override flight: Partial<FlightProfile> = { flapRate: 8 };

  static override ecology: Partial<Ecology> = { flockSize: 20,
    call: 'a low, growling arrr',
    posture: 0.5,
    presence: [2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  };

  static override look: Partial<Look> = {
    length: 0.43,
    beakLength: 1.4,
    wingSpan: 1.5,
    tailLength: 0.1,
    body: '#3d3430',
    belly: '#fbfbf9',
    head: '#3b312d',
    wing: '#3a312d',
    tail: '#3a312d',
    beak: '#222222',
    legs: '#2a2a2a',
    eye: '#111111',
  };
}
