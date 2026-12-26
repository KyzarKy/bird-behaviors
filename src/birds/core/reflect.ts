/**
 * Introspection over the real class hierarchy.
 *
 * Nothing here is a hand-maintained description of the taxonomy. Trait values
 * are resolved by walking the constructor chain, and "where is this behavior
 * implemented" is answered by asking each prototype whether it owns the
 * method. The hierarchy explorer in the UI is drawn entirely from this file.
 */
import type { Bird } from './Bird';
import type { BehaviorSpec, TaxonStatics, Variant, Variants } from './traits';
import type { World } from './World';

/** Any class in the hierarchy, abstract or concrete. */
export type BirdClass = (abstract new (world: World) => Bird) & TaxonStatics;
/** A leaf class that can be instantiated. */
export type SpeciesClass = (new (world: World, stock?: boolean, variant?: Variant) => Bird) & TaxonStatics;

export type TraitKey = 'flight' | 'ecology' | 'diving' | 'look';

/** Bird first, the class itself last. The layers Bird is built of (core/bird/) are not taxa, so they are left out. */
export function lineage(cls: BirdClass): BirdClass[] {
  const chain: BirdClass[] = [];
  for (let c: unknown = cls; typeof c === 'function' && c !== Function.prototype; c = Object.getPrototypeOf(c)) {
    if ('taxon' in (c as object)) chain.unshift(c as BirdClass);
  }
  return chain;
}

/** The table a class declares itself, ignoring anything inherited. */
export function own<K extends TraitKey | 'behaviors'>(cls: BirdClass, key: K): Partial<TaxonStatics[K]> {
  return Object.hasOwn(cls, key) ? cls[key] : {};
}

/** The plumages a species can be shown in, 'adult' first. Only the species' own `variants` count. */
export function variantsOf(cls: BirdClass): Variant[] {
  const v: Variants = Object.hasOwn(cls, 'variants') ? (cls.variants ?? {}) : {};
  return ['adult', ...(Object.keys(v) as (keyof Variants)[]).filter((k) => v[k])];
}

/** Merge a trait table down the lineage; more specific classes win. */
export function resolveTraits<T>(cls: BirdClass, key: TraitKey): T {
  return Object.assign({}, ...lineage(cls).map((c) => own(c, key))) as T;
}

export interface TraitSource {
  field: string;
  value: unknown;
  /** The most specific class that sets this field. */
  from: BirdClass;
  /** The value it replaced, if an ancestor also set it. */
  replaced?: { value: unknown; from: BirdClass };
}

/** Every resolved field of a trait table, with the class that had the last word. */
export function traitSources(cls: BirdClass, key: TraitKey): TraitSource[] {
  const out = new Map<string, TraitSource>();
  for (const c of lineage(cls)) {
    for (const [field, value] of Object.entries(own(c, key))) {
      const prev = out.get(field);
      out.set(field, { field, value, from: c, replaced: prev && { value: prev.value, from: prev.from } });
    }
  }
  return [...out.values()];
}

export interface BehaviorInfo {
  /** Method name on the instance. */
  key: string;
  spec: BehaviorSpec;
  /** The class that introduced the behavior. */
  declaredIn: BirdClass;
  /** The most specific class whose prototype implements it. */
  implementedIn: BirdClass;
  /** Classes below `declaredIn` that override the method. */
  overriddenIn: BirdClass[];
}

/** The tables never change, and a flock asks for its species' many times a frame. */
const tables = new WeakMap<BirdClass, BehaviorInfo[]>();

/** Every behavior available to a class, most general first. */
export function behaviorsOf(cls: BirdClass): BehaviorInfo[] {
  let table = tables.get(cls);
  if (!table) tables.set(cls, (table = readBehaviors(cls)));
  return [...table];
}

function readBehaviors(cls: BirdClass): BehaviorInfo[] {
  const chain = lineage(cls);
  const out = new Map<string, BehaviorInfo>();
  for (const c of chain) {
    for (const [key, spec] of Object.entries(own(c, 'behaviors') as Record<string, BehaviorSpec | null>)) {
      const known = out.get(key);
      // null: this class does not do what its parents do.
      if (spec === null) {
        out.delete(key);
        continue;
      }
      // A lower class relabels a behavior and keeps its odds, its food, its place, whether it is feeding, whether the
      // whole flock does it and whether that takes it off the scene, unless it sets its own. What the scene must have is not carried down: a
      // relabel is often a different way of doing it.
      if (known) known.spec = { weight: known.spec.weight, feeding: known.spec.feeding, eats: known.spec.eats, at: known.spec.at, flock: known.spec.flock, leaves: known.spec.leaves, ...spec };
      else out.set(key, { key, spec, declaredIn: c, implementedIn: c, overriddenIn: [] });
    }
    for (const info of out.values()) {
      if (c !== info.declaredIn && Object.hasOwn(c.prototype, info.key)) {
        info.implementedIn = c;
        info.overriddenIn.push(c);
      }
    }
  }
  return [...out.values()];
}

/** Behaviors a class introduces or overrides itself. */
export function ownBehaviors(cls: BirdClass): BehaviorInfo[] {
  return behaviorsOf(cls).filter((b) => b.declaredIn === cls || b.overriddenIn.includes(cls));
}

export interface TreeNode {
  cls: BirdClass;
  children: TreeNode[];
}

/** Rebuild the taxonomy tree from nothing but the list of species classes. */
export function buildTree(species: readonly BirdClass[]): TreeNode {
  const nodes = new Map<BirdClass, TreeNode>();
  let root: TreeNode | undefined;
  for (const s of species) {
    let parent: TreeNode | undefined;
    for (const c of lineage(s)) {
      let node = nodes.get(c);
      if (!node) {
        node = { cls: c, children: [] };
        nodes.set(c, node);
        if (parent) parent.children.push(node);
        else root = node;
      }
      parent = node;
    }
  }
  if (!root) throw new Error('buildTree needs at least one species');
  return root;
}
