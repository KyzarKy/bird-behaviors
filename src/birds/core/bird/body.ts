import { needsAll, type FoodKind, type FoodSite, type FoodSpec } from '../food';
import { resolveTraits, variantsOf, type BirdClass } from '../reflect';
import type { DiveProfile, Ecology, FlightProfile, Item, Look, Script, Variant, Vec } from '../traits';
import { Flock, type Box } from '../Flock';
import { DEEP, peekSpot, SHELVE, STAGE, type World } from '../World';
import type { Bird } from '../Bird';
import { TAU, SPEED, clamp, rand, ease, endOn, drawLength, wingReach, type Pose, type NumericPose } from './measures';

/** What a bird is at one moment: its traits, where it is and how it is held, what it is doing it for (its food, its flock and the room it keeps to), where each part of it is drawn, and the small steps every script is made of. */
export abstract class BirdBody {
  // From the layers above.
  protected abstract reachDown(to: Partial<NumericPose>, seconds: number, low?: number | null, into?: number): Script;

  readonly flight: FlightProfile;
  readonly ecology: Ecology;
  readonly look: Look;

  /** How it dives and swims under water. */
  readonly diving: DiveProfile;

  /** The plumage shown (see Bird.variants). */
  readonly variant: Variant;

  /** Drawn length in stage units. A bird in a flock is drawn larger or smaller by plumage (see scale). */
  size: number;
  readonly pose: Pose;
  pos: Vec = { x: 50, y: 0 };
  vel: Vec = { x: 0, y: 0 };
  airborne = false;

  /** Key of the behavior in progress, or null when idling. */
  current: string | null = null;

  /** This bird, where a whole Bird is asked for: a layer is only ever part of one. */
  protected get me(): Bird {
    return this as unknown as Bird;
  }

  constructor(
    readonly world: World,
    variant: Variant,
  ) {
    const cls = this.constructor as BirdClass;
    this.flight = resolveTraits<FlightProfile>(cls, 'flight');
    this.ecology = resolveTraits<Ecology>(cls, 'ecology');
    this.floats = this.ecology.swims;
    this.diving = resolveTraits<DiveProfile>(cls, 'diving');
    this.variant = variantsOf(cls).includes(variant) ? variant : 'adult';
    this.look = { ...resolveTraits<Look>(cls, 'look'), ...(this.variant !== 'adult' && cls.variants?.[this.variant]) };
    this.size = drawLength(this.look.length);
    this.pose = {
      facing: 1,
      rotation: 0,
      wings: 'folded',
      carry: null,
      carryInFeet: false,
      carrySize: 1,
      underfoot: false,
      speech: null,
      stand: 1,
      ...this.restingPose(),
    };
  }

  /** Seconds since takeoff. Drives the flap cycle and endurance. */
  protected airTime = 0;

  /**
   * Flying in unison with its flock (see formationFlight): flap and glide go by the world's clock, which every bird
   * shares, instead of by this bird's own time aloft, so the wings of the whole flock rise and fall together.
   * ponytail: the one shared flock clock ENGINE.md M8 asks for, as far as a line of pelicans needs it; flock-wide
   * alarms and lift-offs are still to come.
   */
  protected unison = false;
  protected script: Script | null = null;
  protected speechTimer = 0;

  /** Seconds of idling left before an autonomous bird does something. */
  protected pause = 0;

  /** The food the running behavior is after, so the bird goes where it is and takes it there. */
  protected meal: { kind: FoodKind; site: FoodSite } | null = null;

  /** Every food the running behavior lists, the first being the one it started on unless a peek showed another. */
  protected foods: FoodKind[] = [];

  /**
   * The animal the bird picked out of a peek (see aimAt): every place-picking helper goes back to it
   * until the bird takes something or misses it.
   */
  protected lead: Vec | null = null;

  /** Where the bird would like to feed first: the animal it picked out, else one still held in a peek of the kind it eats. */
  protected takeLead(): Vec | null {
    const p = this.world.peek;
    return this.lead ?? (p?.held && p.kind === this.meal?.kind ? peekSpot(p, this.world.habitat) : null);
  }

  /** How many times this bird has taken food (see take()). */
  taken = 0;

  /** Seconds left before the bird lets go of what it holds. */
  protected holdTimer = 0;

  /** Runs every frame until the behavior ends: moves the other birds in its story (party), or keeps something going (fish leaping over a school). */
  protected others: ((dt: number) => void) | null = null;

  /** Other birds in the story of the running behavior, such as the tern a jaeger robs. Drawn, and moved by this bird. */
  party: Bird[] = [];

  /**
   * How much nearer the viewer than y 0 of the ground it is, in stage units: drawn that much lower and over the birds
   * behind it (see drawBirds), so a flock on a field has depth. On the water, below 0: farther out, higher on the open water in front of the far shore. Drawn only: `pos` and all the checks on it leave it out.
   */
  depth = 0;

  /** The depth it is making for: it gets there flying or walking, never standing. */
  protected depthTo = 0;

  /** Where it stands while its flock feeds spread over a patch (see spreadOver): x of the middle of its own stretch, and how far to either side. */
  protected stretch: { x: number; reach: number } | null = null;

  /** Behind the conifer (Habitat.boughs), which is drawn over it. Changes only where the bird is clear of the crown (see update), so it never jumps from one side to the other. */
  behind = false;

  /** Whether it is making for the far side of the conifer, or staying there (see intoCover). */
  protected hiding = false;

  /** Whether no part of the bird is across the conifer's crown. */
  protected get clearOfCrown(): boolean {
    return (this.world.habitat.boughs ?? []).every((o) => Math.abs(this.pos.x - o.x) > o.half + this.size * 0.9);
  }

  /** The rim of an opening the bird has gone into, such as a hollow tree's broken top: drawn only above it. Null outside. */
  rim: Vec | null = null;

  /** The flock this bird is in when the Flock setting is on, else null. */
  flock: Flock | null = null;

  /** The perch this bird last picked, so flockmates pick others. */
  claim: Vec | null = null;

  /** The piece of food this bird last picked to go for (see preySpot), so flockmates pick others. */
  protected aim: Vec | null = null;

  /** Where a bird is walking to in a flock that crosses its food (walkAcross) or keeps to rows. */
  protected walkingTo: number | null = null;

  /** The rear bob (see bobRear): its clock, how much of it shows now (`ease`, moving to `size`: 1, or less for a bird keeping low), and what it added to the pose last frame. */
  protected bobbing = { t: 0, ease: 0, size: 1, pitch: 0, crouch: 0, tailAngle: 0 };

  /** Out of the flock's room on its own, for a behavior that `roams`: its script sets this back to false when it turns for home. */
  roaming = false;

  /** The room this bird keeps to in a flock (see Flock.area), else null. */
  protected get box(): Box | null {
    return this.flock && !this.flock.away && !this.unison && !this.roaming ? this.flock.area : null;
  }

  /** The middle of the box across, or of the scene. */
  protected get mid(): number {
    const b = this.box;
    return b ? (b.x[0] + b.x[1]) / 2 : STAGE.width / 2;
  }

  /** Toward the middle of the box, or of the scene: the way to go for room to run, fly or display. */
  protected get inward(): 1 | -1 {
    return this.pos.x > this.mid ? -1 : 1;
  }

  /** Down at the very edge of the scene, its head out of it or within `margin` of the edge: it turns round. */
  protected headIn(margin = 0) {
    const head = this.headPoint().x;
    if (head < margin || head > STAGE.width - margin) this.pose.facing = this.inward;
  }

  /** x kept `margin` in from the edges of the scene, and in a flock inside the box too, as flyTo would hold a point it passes through. */
  protected within(x: number, margin = 8): number {
    const v = clamp(x, margin, STAGE.width - margin);
    const b = this.box;
    return b ? clamp(v, b.x[0], b.x[1]) : v;
  }

  /** The birds this one does a flock behavior with: its flock, or just itself. */
  protected get group(): this[] {
    return (this.flock?.birds as this[] | undefined) ?? [this];
  }

  /** Its place among `birds`, counted from the left. */
  protected placeIn(birds: readonly BirdBody[] = this.group): number {
    return [...birds].sort((a, b) => a.pos.x - b.pos.x).indexOf(this);
  }

  /** How near the viewer (see depth) the bird at `place` stands in a flock on the ground, three rows deep unless told: neighbors along x are never side by side, so each shows. */
  protected rowDepth(place: number, size = this.size, rows = 3): number {
    return (place % rows) * size * 0.3;
  }

  /** How many rows deep (see depth) its flock stands and feeds on the ground, each bird keeping to a row of its own. */
  protected rowsDeep = 1;

  /** Whether it walks on into the shallows after food that lies there, as deep as it stands (standMax), not only up to the end of the sand. */
  protected wades = false;

  /** Where it goes on foot: the land, and on into the shallows if it `wades`. */
  get walkRange(): [number, number] {
    const [inland, shore] = this.world.habitat.land;
    return [inland, this.wades && this.world.habitat.water ? this.wadeMax() : shore];
  }

  /** Its own row in the flock (rowsDeep), as a depth: 0 alone. */
  protected get ownRow(): number {
    const f = this.flock;
    return this.rowsDeep > 1 && f?.on ? this.rowDepth(f.birds.indexOf(this.me) % this.rowsDeep) : 0;
  }

  /** Into its own row at once, as a flock is made or broken up. */
  takeRow() {
    this.depth = this.depthTo = this.ownRow;
  }

  /** How near the viewer it can stand at x: the rows of a flock on the ground run together at the water's edge, where the bottom falls away. */
  protected nearestAt(x: number): number {
    const water = this.world.habitat.water;
    return water && !this.ecology.swims ? Math.max(0, water.from - x) : Infinity;
  }

  /** The depth it is making for, where it stands at x. */
  protected depthAt(x: number): number {
    return Math.min(this.depthTo, this.nearestAt(x));
  }

  /** The part of the ground from `lo` to `hi` on the side of the shrub that x is on, `margin` body lengths clear of the brush under it. */
  protected clearOfBrush([lo, hi]: readonly [number, number], margin: number, x = this.pos.x): [number, number] {
    const brush = this.world.habitat.brush?.x;
    if (!brush || brush[1] <= lo || brush[0] >= hi) return [lo, hi];
    const off = margin * this.size;
    return x < (brush[0] + brush[1]) / 2 ? [lo, Math.min(hi, brush[0] - off)] : [Math.max(lo, brush[1] + off), hi];
  }

  /** x, or beside the brush under the shrub, `margin` body lengths clear of it, if that is where x is: on the bird's own side of it if it is going that way. */
  protected besideBrush(x: number, margin: number): number {
    const brush = this.world.habitat.brush?.x;
    const off = margin * this.size;
    if (!brush || x <= brush[0] - off || x >= brush[1] + off) return x;
    return this.inward > 0 && this.pos.x < brush[0] ? brush[0] - off : brush[1] + off;
  }

  /**
   * x moved into the box, if there is one: as far back in from the edge as it was past it, so birds all heading
   * past one edge spread out instead of stopping on the same spot.
   */
  protected inBoxX(x: number): number {
    const b = this.box;
    if (!b) return x;
    const [lo, hi] = b.x;
    return clamp(x > hi ? 2 * hi - x : x < lo ? 2 * lo - x : x, lo, hi);
  }

  /** Pieces of a food that must be in the flock's room for each of its birds, or it is no place to feed: with fewer they stood on one another there, and some found none left. 0: any will do. */
  protected piecesEach = 0;

  /**
   * The part of `site` in the box: what a bird in a flock feeds from. Null if too little of it is there, or it is
   * too high or low, or too narrow for a run through it (food taken on the wing), or the food is a hidden animal
   * that could show anywhere along the site (it has no places of its own) and the site is not all in the box. A place
   * (World.place) has to be all in it too, so there is room for several birds.
   */
  protected boxSite(site: FoodSite, spec: Partial<FoodSpec> = {}): FoodSite | null {
    const b = this.box;
    if (!b) return site;
    const lo = Math.max(site.x[0], b.x[0]);
    const hi = Math.min(site.x[1], b.x[1]);
    const y = site.onBottom ? -DEEP : site.y;
    // No slack above: the box's top already leaves just the room a bird's head takes in the frame.
    if (hi - lo < (spec.onWing ? 10 : 3) || y < b.y[0] - 3 || y > b.y[1] || (needsAll(site, spec) && (lo > site.x[0] || hi < site.x[1]))) return null;
    const stand: [number, number] | undefined = site.stand && [Math.max(lo, site.stand[0]), Math.min(hi, site.stand[1])];
    if (stand && stand[1] - stand[0] < 2) return null;
    const units = site.units?.filter((u) => u.x >= lo && u.x <= hi && u.y <= b.y[1]);
    if (units && units.length < Math.max(1, this.piecesEach * (this.flock?.birds.length ?? 1))) return null;
    return { ...site, x: [lo, hi], units, stand };
  }

  /** Steps toward the viewer or away until it is at the depth it is making for (depthTo), the legs going at `pace`. */
  protected *stepToDepth(pace = 14): Script {
    for (let t = 0; Math.abs(this.depthTo - this.depth) > 0.05; ) this.pose.stride = Math.sin((t += yield) * pace) || 0.01;
    this.pose.stride = 0;
  }

  /** How the neck bends to bring the bill to the breast (nibble). */
  protected get preenNeck(): Partial<NumericPose> {
    return { neck: 0.1 };
  }

  /** The bill down into the breast feathers, and nibbling there. */
  protected *nibble(): Script {
    yield* this.poseTo({ ...this.preenNeck, head: -1.9, pitch: this.restingPose().pitch + 0.1 }, 0.25);
    for (let i = 0; i < 4; i++) {
      yield* this.poseTo({ head: -2.2 }, 0.08);
      yield* this.poseTo({ head: -1.8 }, 0.08);
    }
  }

  /** The pose the bird returns to between actions. */
  protected restingPose(): Omit<NumericPose, 'rotation' | 'carrySize' | 'stand'> {
    return {
      shake: 0,
      roll: 0,
      yaw: 0,
      near: 0,
      pitch: this.ecology.posture,
      neck: 0.95,
      neckExt: 1,
      neckCurve: 0,
      // On bark or a stem the body leans out from it (posture), so the head tips back in: the bill toward what it climbs.
      head: this.clinging ? -(this.ecology.posture + 0.25) : 0,
      headThrust: 0,
      headTurn: 0,
      swallow: 0,
      carryTurn: 0,
      carryGrip: 0,
      wingBend: 0,
      tailAngle: this.look.tailCock,
      tailFan: 0,
      tailSway: 0,
      crouch: 0,
      crest: 0,
      beakOpen: 0,
      jaw: 0,
      tongue: 0,
      tongueSide: 0,
      headTilt: 0,
      sweep: 0,
      feet: 0,
      throat: 0,
      murk: 0,
      stride: 0,
      patter: 0,
      kickNear: 0,
      kickFar: 0,
      flap: 0,
      wingTilt: 0,
      epaulet: 0,
      bank: 0,
      puff: 0,
      wingAcross: 0,
      drape: 0,
      hunch: 0,
      heave: 0,
      eyeShut: 0,
      cover: this.pose?.cover ?? 0,
      legUp: 0,
    };
  }

  /** A wingbeat of its own for the running behavior, in place of the species' (a display's stiff, choppy beats). */
  protected stroke: Partial<Pick<FlightProfile, 'flapRate' | 'flapDepth' | 'flapDuty'>> = {};

  /** Its cruising speed in flight, in world units a second. */
  get cruise(): number {
    return this.flight.cruiseSpeed * SPEED;
  }

  /** Where the feet rest at x: the ground, the bottom for a wader, the surface for a swimmer. */
  protected restY(x: number): number {
    const water = this.world.habitat.water;
    // Up on the log the food is on.
    const site = this.meal?.site;
    if (site?.stand && x >= site.stand[0] && x <= site.stand[1]) return site.y;
    return this.floats && water && x > water.from ? 0 : this.world.floorY(x);
  }

  /** Off the ground in a hop on foot, not on something it could stand on. */
  protected hopping = false;

  /** A hop cut off in the middle: it comes down where it is. */
  protected landHop() {
    if (this.hopping && !this.airborne) this.pos.y = this.restY(this.pos.x);
    this.hopping = false;
  }

  /** Sitting on the water. The renderer hides the legs and lowers the body. */
  get afloat(): boolean {
    const water = this.world.habitat.water;
    return this.floats && !this.airborne && !!water && this.pos.x > water.from && Math.abs(this.pos.y) < 0.05;
  }

  /**
   * Whether it sits on the water, not on the bottom, where there is water: a swimmer does, but not while it stands in the
   * shallows (see wadeTo), and an eagle does while it rows a heavy fish ashore (see haulAshore).
   */
  floats: boolean;

  /** How far down it reaches when it upends (tipUp): 0.5 is a teal, 2 is a swan. */
  protected reach = 1;

  /** Whether it digs in the shallows (see digInShallows), so that its flock moves there now and then (see Flock.stops). */
  protected digs = false;

  /** Swimming under the surface: no legs showing, body level with where it swims. */
  /** A point under the water's surface. */
  protected submergedAt(at: Vec): boolean {
    const water = this.world.habitat.water;
    return !!water && at.x > water.from && at.y < -0.05;
  }

  get submerged(): boolean {
    const water = this.world.habitat.water;
    return this.ecology.swims && this.floats && !this.airborne && !!water && this.pos.x > water.from && this.pos.y < -0.05;
  }

  get onGround(): boolean {
    return !this.airborne && this.pose.rotation === 0 && Math.abs(this.pos.y - this.restY(this.pos.x)) < 0.05;
  }

  /** How far out it can go on foot or afloat: where it doesn't float, as far as it can stand (see standMax). */
  wadeMax(): number {
    return this.floats ? 100 : this.standMax;
  }

  /** How far out it can stand on the bottom: until the water is most of the way up its legs. */
  protected get standMax(): number {
    const water = this.world.habitat.water;
    return water ? water.from + (this.look.legLength * this.size * 0.6) / SHELVE : 100;
  }

  /** Somewhere along the food at x range m: where the animal it saw is, if it is there. */
  protected mealX(m: [number, number]): number {
    const lead = this.takeLead();
    return lead && lead.x >= m[0] && lead.x <= m[1] ? lead.x : rand(m[0], m[1]);
  }

  protected reachCache: number | null = null;

  /** How far ahead of its feet the bill comes down when it pecks at the ground, measured on the bird's own drawing. */
  protected get groundReach(): number {
    if (this.reachCache !== null) return this.reachCache;
    const saved = { pos: { ...this.pos }, airborne: this.airborne, pose: { ...this.pose } };
    this.pos = { x: 30, y: 0 };
    this.airborne = false;
    Object.assign(this.pose, this.restingPose(), { facing: 1, rotation: 0, stand: 1 });
    const rest = this.restingPose();
    const down = this.reachDown({ pitch: rest.pitch - 0.9, neck: -1.4, head: -1.5, crouch: 0.45 }, 0.09, 0);
    while (!down.next(0.02).done);
    this.reachCache = Math.max(0.3, this.billTip().x - this.pos.x);
    Object.assign(this, { pos: saved.pos, airborne: saved.airborne });
    Object.assign(this.pose, saved.pose);
    return this.reachCache;
  }

  protected *lookAround(seconds: number): Script {
    while (seconds > 0) {
      const pause = rand(0.25, 0.9);
      yield* this.poseTo({ head: rand(-0.35, 0.35) }, 0.08);
      yield* this.wait(pause);
      seconds -= pause + 0.08;
    }
  }

  /** Waits for the world's clock to get to `time`, if it hasn't. */
  protected *waitUntil(time: number): Script {
    yield* this.wait(Math.max(0, time - this.world.time));
  }

  protected *wait(seconds: number): Script {
    while (seconds > 0) seconds -= yield;
  }

  protected *tween(seconds: number, apply: (t: number) => void): Script {
    for (let t = 0; t < seconds; ) {
      t += yield;
      apply(ease(Math.min(1, t / seconds)));
    }
    apply(1);
  }

  /** Ease the listed pose values from wherever they are now. */
  protected *poseTo(to: Partial<NumericPose>, seconds: number): Script {
    const p = this.pose as unknown as Record<string, number>;
    const keys = Object.keys(to) as (keyof NumericPose)[];
    const from = keys.map((k) => p[k]);
    yield* this.tween(seconds, (t) => keys.forEach((k, i) => (p[k] = from[i] + (to[k]! - from[i]) * t)));
  }

  protected *relax(seconds = 0.2): Script {
    if (!this.airborne) this.pose.wings = 'folded';
    yield* this.poseTo(this.restingPose(), seconds);
  }

  protected say(text: string, seconds = 2) {
    this.pose.speech = text;
    this.speechTimer = seconds;
  }

  /** Took hold of bark or a stem (see cling) since it last flew: tells a bird that clings from one halfway round to hang, at the same angle. */
  protected clung = false;

  /** Turned onto its side against bark or a stem (see cling). */
  get clinging(): boolean {
    return !!this.pose && Math.abs(Math.abs(this.pose.rotation) - Math.PI / 2) < 0.05;
  }

  /**
   * Whether no flockmate stands at `p`, or is on its way there, within `gap` body lengths: a spot this bird can
   * take without being drawn on top of one. With `depth`, in that lane (see depth). `except` is one that will make room. Always true for a bird on its own.
   */
  protected clearOf(p: Vec, gap = 0.5, depth?: number, except?: Bird): boolean {
    const near = (q: Vec | null, r: number, lane: number) => !!q && Math.hypot(q.x - p.x, q.y - p.y, depth === undefined ? 0 : lane - depth) < r;
    const by = (b: Bird, r: number) => b !== this.me && b !== except && (near(b.pos, r, b.depth) || near(b.claim, r, (b as unknown as BirdBody).depthTo));
    // Birds of other species along with the flock (its first bird's party, see treeToTree) count too, with room for the
    // sway of one hovering.
    const f = this.flock;
    // Among birds of another species (it is a guest), clear of the bigger of the two.
    const size = (b: Bird) => (b.constructor === this.constructor ? this.size : Math.max(this.size, b.size));
    return !f || !(f.birds.some((b) => by(b, size(b) * gap)) || f.lead.party.some((b) => by(b, this.size * (gap + 0.25))));
  }

  /** Hold an item in the bill or feet for `seconds`, or let go with null. With `underfoot`, down on the perch between the feet. */
  protected hold(item: Item | null, seconds = Infinity, underfoot = false) {
    this.pose.carry = item;
    this.pose.carrySize = 1;
    this.pose.carryTurn = 0;
    this.pose.carryGrip = item && this.holdsCrosswise ? 1 : 0;
    this.pose.underfoot = !!item && underfoot;
    this.pose.carryInFeet = !!item && this.takesInFeet;
    this.holdTimer = item ? seconds : 0;
  }

  /** Whether it holds a catch in the bill by the middle, crosswise, rather than by the end. */
  protected holdsCrosswise = false;

  /** Raptors and owls take prey in their feet; other birds use the bill. */
  protected get takesInFeet(): boolean {
    return false;
  }

  /**
   * The body's proportions and where the head sits this frame, in the body's own frame: x forward
   * along the body, y up, origin at the body's center. drawBird draws from these numbers, so
   * billTip() and headPoint() are exactly where the drawing puts the bill and head.
   */
  get frame() {
    const k = this.look;
    const p = this.pose;
    const L = this.size;
    const a0 = L * 0.27;
    const tight = Math.max(0, -p.puff);
    const a = a0 * (1 - 0.3 * (p.hunch || 0)) * (1 + 0.35 * tight);
    // Fluffed out, only the body looks bigger: the head, and the eye and bill sized by it, stay as they are.
    const slim = a0 * (0.5 + 0.35 * k.build);
    const deep = slim * (1 + 0.2 * Math.max(0, p.puff));
    const b = deep * (1 - 0.35 * tight);
    const hr = slim * (1 - 0.15 * tight) * 0.62 * k.headSize;
    const legFull = k.legLength * L;
    const legLen = this.afloat || this.submerged ? 0 : legFull * p.stand * (1 - p.crouch);
    // A swimming bird rides with the lower third of its body under the surface.
    // Going under it settles from there to where it swims over its own depth, not in one frame.
    const float = b * (0.45 - k.draft);
    const down = this.submerged ? Math.min(1, -this.pos.y / b) : 0;
    // Lifted by a wave passing under it (World.swell), less and less as it goes under.
    const lift = this.afloat || this.submerged ? (p.heave + this.world.swell(this.pos.x)) * (1 - down) : 0;
    const cy = this.afloat || this.submerged ? float + (b * 0.85 - float) * down + lift : legLen + deep * 0.85;
    const neckLen = k.neckLength * 2 * a0 * p.neckExt + hr * 0.5;
    const neckAngle = p.neck - p.pitch;
    const hx = a * 0.7 + Math.cos(neckAngle) * neckLen + p.headThrust * L * 0.12;
    const hy = b * 0.3 + Math.sin(neckAngle) * neckLen;
    // The feet in flight (Pose.feet): tucked against the belly, let down to hang straight below, or swung out ahead.
    const out = Math.min(1, p.feet);
    const swing = Math.max(0, p.feet - 1);
    const hang = -Math.PI / 2 - p.pitch * out;
    const legAngle = hang + (-0.6 - hang) * swing;
    const leg = b * 0.4 + (L * 0.34 - b * 0.4) * out + L * 0.08 * swing;
    const hip = { x: -a * 0.05 + a * 0.4 * swing, y: -b * 0.6 };
    // Coming in to land they reach for the ground instead, at `pos`, as far as they are down (Pose.stand).
    const landing = this.airborne ? p.stand : 0;
    const foot = {
      x: (hip.x + leg * Math.cos(legAngle)) * (1 - landing) - cy * Math.sin(p.pitch) * landing,
      y: (hip.y + leg * Math.sin(legAngle)) * (1 - landing) - cy * Math.cos(p.pitch) * landing,
    };
    return { a, b, hr, legFull, legLen, cy, neckLen, hx, hy, hip, foot, beakLen: k.beakLength * 2 * hr };
  }

  /**
   * The feet of a swimmer tipped tail-up, or null: out behind the belly at the surface, kicking in turn (Pose.stride)
   * just in and out of the water. From its place on the surface, x the way it faces.
   */
  get tippedFeet(): Vec[] | null {
    if (!this.afloat || this.pose.pitch > -0.35) return null;
    const { b } = this.frame;
    return [-1, 1].map((side) => ({ x: -b * 0.6 - this.size * (0.17 - 0.02 * side), y: side * this.pose.stride * this.size * 0.09 }));
  }

  /**
   * A leg that trails in flight (Look.legsTrail), let down for a landing or drawn up after takeoff (Pose.stand): from
   * the hip, by the joint, to the foot, x the way it faces, from its place. It swings down through the air at full length
   * from behind the tail to under the body, then reaches a little ahead, and bends only where the ground is in its way.
   * `fx`: how far ahead of its place the foot will stand.
   */
  trailingLeg(fx = 0): { hip: Vec; joint: Vec; foot: Vec; under: number } {
    const { a, b, cy, legFull } = this.frame;
    const { pitch, stand } = this.pose;
    const cos = Math.cos(pitch), sin = Math.sin(pitch);
    const hip = { x: b * 0.55 * sin - a * 0.05 * cos, y: cy - a * 0.05 * sin - b * 0.55 * cos };
    // Behind the tail, and standing: which way from the hip, and how far.
    const tip = { x: -a - legFull * 0.95, y: -b * 0.25 };
    const back = { x: tip.x * cos - tip.y * sin - hip.x, y: cy + tip.x * sin + tip.y * cos - hip.y };
    const down = { x: fx - hip.x, y: -hip.y - legFull * (1 - stand) };
    const under = Math.min(1, stand / 0.5);
    const from = Math.atan2(-back.y, -back.x) + Math.PI, to = Math.atan2(down.y, down.x) + TAU;
    const angle = from + (to - from) * under + 0.25 * Math.sin(Math.PI * clamp(stand * 2 - 1, 0, 1));
    const length = Math.hypot(back.x, back.y) * (1 - under) + Math.hypot(down.x, down.y) * under;
    const foot = { x: hip.x + length * Math.cos(angle), y: hip.y + length * Math.sin(angle) };
    foot.y = Math.max(foot.y, Math.min(0, this.restY(this.pos.x) - this.pos.y));
    const dx = foot.x - hip.x, dy = foot.y - hip.y;
    const out = Math.sqrt(Math.max(0, length ** 2 / (dx * dx + dy * dy) - 1)) / 2;
    return { hip, joint: { x: hip.x + dx / 2 + dy * out, y: hip.y + dy / 2 - dx * out }, foot, under };
  }

  /** A point in the body's frame (see frame), in stage coordinates. */
  protected toStage(x: number, y: number): Vec {
    const p = this.pose;
    const cos = Math.cos(p.pitch);
    const sin = Math.sin(p.pitch);
    const bx = (x * cos - y * sin) * p.facing * endOn(p.yaw);
    const by = (x * sin + y * cos) * Math.cos(p.roll) + this.frame.cy;
    const rc = Math.cos(p.rotation + p.shake);
    const rs = Math.sin(p.rotation + p.shake);
    return { x: this.pos.x + bx * rc - by * rs, y: this.pos.y + bx * rs + by * rc };
  }

  /** A point `along` the head's axis from its center: 0 is the center of the head. */
  private alongHead(along: number): Vec {
    const f = this.frame;
    const { head, headTurn, pitch } = this.pose;
    // In the scene's frame, a turned head is foreshortened along x only; then into the body's frame (see drawBird).
    const u = along * Math.cos(head) * Math.cos(headTurn), v = along * Math.sin(head);
    return this.toStage(f.hx + u * Math.cos(pitch) + v * Math.sin(pitch), f.hy + v * Math.cos(pitch) - u * Math.sin(pitch));
  }

  /** Where the tip of the open near wing is drawn. */
  wingTip(): Vec {
    const p = this.pose;
    const { a, b } = this.frame;
    const { lift, tipX } = wingReach(a, this.wingLength, p.flap - p.wingTilt, p.sweep, this.look.wingShape);
    return this.toStage(tipX, lift + b * 0.25);
  }

  /** One wing's length as drawn. */
  get wingLength() {
    return this.look.wingSpan * this.size * 0.42;
  }

  /** The tip of the bill, where it is drawn. */
  billTip(): Vec {
    const f = this.frame;
    return this.alongHead(f.hr * 0.75 + f.beakLen);
  }

  /** The talons of a bird in the air, where they are drawn. */
  footTip(): Vec {
    const { x, y } = this.frame.foot;
    return this.toStage(x, y);
  }

  /** The center of the head, and its radius. */
  headPoint(): Vec & { r: number } {
    return { ...this.alongHead(0), r: this.frame.hr };
  }

  /** Where the bill tip (or, with `feet`, the talons) would be with the pose changed by `to` and the feet at `at`. The bird is left as it was. */
  protected billWith(to: Partial<Pose>, at: Vec = this.pos, perched = !this.airborne, feet = false): Vec {
    const saved = { pos: this.pos, airborne: this.airborne, pose: { ...this.pose } };
    this.pos = { ...at };
    // On its feet it stands at its full height, whatever its legs are doing in a landing now.
    if (perched || !this.airborne) this.pose.stand = perched ? 1 : 0;
    this.airborne = !perched;
    Object.assign(this.pose, to);
    const tip = feet ? this.footTip() : this.billTip();
    Object.assign(this, { pos: saved.pos, airborne: saved.airborne });
    Object.assign(this.pose, saved.pose);
    return tip;
  }

  /** Where the talons are from the bird flying toward `dir` in the pose `strike`. */
  protected feetIn(strike: Partial<NumericPose>, dir: 1 | -1): Vec {
    return this.billWith({ ...strike, roll: 0, rotation: 0, facing: dir }, { x: 0, y: 0 }, false, true);
  }

  /**
   * Run `main` to the end, calling `side` every frame alongside it. With `after`, `side` runs once `main` has set the
   * frame's pose, so it can hold something flyTo would set (a display's stretched neck, quivering wingtips).
   */
  protected *alongside(main: Script<unknown>, side: (dt: number) => void, { after = false } = {}): Script {
    for (;;) {
      const dt = yield;
      if (!after) side(dt);
      const done = main.next(dt).done;
      if (after) side(dt);
      if (done) return;
    }
  }

  /** Perched: how far toward the pose `to` it bends for the bill to come `into` below the wood, whose top is at `top(x)` (a sloping limb). */
  protected bentTo(to: Partial<NumericPose>, top: (x: number) => number, into = 0): Partial<NumericPose> {
    const rest = this.restingPose() as Record<string, number>;
    const at = (k: number) => Object.fromEntries(Object.entries(to).map(([key, v]) => [key, rest[key] + (v - rest[key]) * k])) as Partial<NumericPose>;
    let k = 0;
    // The turn of the head is part of the pose at every step, not something it bends into.
    const pose = () => (to.headTurn === undefined ? at(k) : { ...at(k), headTurn: to.headTurn });
    for (let tip = this.billWith(pose()); k < 1 && tip.y > top(tip.x) - into; tip = this.billWith(pose())) k += 0.02;
    return pose();
  }

  /** Where to stand for the bill to come down on the ground at x = b: a head and bill to one side of it, the side nearer the bird. */
  protected beside(b: number, lo: number, hi: number): number {
    const sides = [b - this.groundReach, b + this.groundReach].filter((x) => x >= lo && x <= Math.min(hi, this.wadeMax()));
    if (!sides.length) return clamp(b, lo, hi);
    return sides.reduce((a, c) => (Math.abs(c - this.pos.x) < Math.abs(a - this.pos.x) ? c : a));
  }

  /** The x range of the food the running behavior is after, optionally only if it lies on dry ground. */
  protected mealRange(onLand = false): [number, number] | null {
    const site = this.meal?.site;
    if (!site) return null;
    const [lo, hi] = this.world.habitat.land;
    if (onLand && ((site.y !== 0 && !site.stand) || site.x[1] < lo || site.x[0] > hi)) return null;
    return onLand ? [Math.max(lo, site.x[0]), Math.min(hi, site.x[1])] : site.x;
  }

  protected groundSpot(near: number, range: number): Vec {
    return { x: this.world.clampLand(this.inBoxX(near + rand(-range, range))), y: 0 };
  }

  /** Whether a point is in the box, or there is none. */
  protected inBox(q: Vec): boolean {
    const b = this.box;
    return !b || (q.x >= b.x[0] && q.x <= b.x[1] && q.y >= b.y[0] && q.y <= b.y[1]);
  }
}
