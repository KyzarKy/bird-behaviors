/**
 * The random numbers a seeded test draws in place of Math.random: from the test's own `base` seed, shifted by the
 * SEED a sweep ran it under (0 for the fixed seeds of a plain `npm test`). The app's dev mode replays a sweep failure
 * with the same numbers.
 */
export function seededRandom(base: number, sweep = 0): () => number {
  let s = sweep ? ((base + sweep * 48271) % 2147483646) + 1 : base;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Runs `fn` with Math.random drawing from `rand`. */
export function withRandom<T>(rand: () => number, fn: () => T): T {
  const real = Math.random;
  Math.random = rand;
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}
