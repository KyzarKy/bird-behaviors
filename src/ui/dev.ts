import { useSyncExternalStore } from 'react';
import type { Recording } from '../birds/core/record';

/**
 * Dev mode: `devMode()` in the browser console shows a panel under the stage that replays a sweep failure, with the
 * random numbers and fixed steps the failing test ran on, or plays a recording of any failing test (see
 * core/record.ts). `devMode(false)` hides it. It stays on across reloads.
 */
export interface Replay {
  /** The SEED the sweep printed. */
  seed: number;
  /** The test's own seed (see TESTS). */
  base: number;
  /** Bumped to start the same replay over. */
  run: number;
}

export interface Dev {
  on: boolean;
  replay: Replay | null;
  /** A failing test's recording, playing on the stage in place of the bird. */
  recording: Recording | null;
  speed: number;
  paused: boolean;
  /** Run the replay forward to this second at once, then clear. */
  skip: number | null;
}

/** The flock tests that build the flock as the app does, so a replay shows the same run: name and seed. */
export const TESTS = [
  { base: 13, name: 'flock auto mode … the flock stays in the camera’s frame (any scene)' },
  { base: 17, name: 'flocks … birds on the ground are seldom right on top of each other (home scene)' },
  { base: 11, name: 'flocks … nothing is cut off partway through (home scene)' },
] as const;

/** The step the tests take, and the replay too, so it matches them exactly. */
export const STEP = 1 / 30;

let state: Dev = { on: globalThis.localStorage?.getItem('devMode') === '1', replay: null, recording: null, speed: 1, paused: false, skip: null };
const listeners = new Set<() => void>();

export function setDev(change: Partial<Dev>) {
  state = { ...state, ...change };
  globalThis.localStorage?.setItem('devMode', state.on ? '1' : '0');
  for (const l of listeners) l();
}

export const getDev = () => state;

export function useDev(): Dev {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );
}

/** Seconds of simulated time the replay has run, written by Stage each step. */
export const clock = { t: 0 };

(globalThis as unknown as { devMode: (on?: boolean) => string }).devMode = (on = true) => {
  setDev({ on, replay: on ? state.replay : null, recording: on ? state.recording : null });
  return on ? 'Dev mode on: the replay panel is under the stage.' : 'Dev mode off.';
};
