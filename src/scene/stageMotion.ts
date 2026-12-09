/**
 * Continuous position along the exhibits. Wheel and touch move `goal` 1:1 with
 * the visitor's hand, so a sculpture comes apart as you scroll and the next one
 * gathers as you keep going. `pos` eases toward `goal` every frame. When the
 * hand stops, the goal glides to a whole exhibit: forward once the visitor has
 * gone 30% of the way in the direction they were moving, otherwise back.
 */
export type StageMotion = {
  readonly state: { pos: number; goal: number; scrubbing: boolean };
  /** Moves the goal by a fraction of an exhibit. Returns the exhibit the goal is closest to. */
  scrub: (deltaExhibits: number) => number;
  /** Ends a scrub. `direction` is the sign of the last movement; 0 rounds to the nearest exhibit. */
  release: (direction: number) => number;
  /** Jump straight to an exhibit (keys, chevrons, index, deep links). Ignored mid-scrub. */
  goTo: (index: number) => void;
  /** Eases pos toward goal; call once per frame. */
  advance: (delta: number, reducedMotion: boolean) => void;
  readonly count: number;
};

/** Share of the way to the next exhibit after which letting go completes the move. */
export const COMMIT_SHARE = 0.3;
/** The goal never runs more than this far ahead of what is on screen, so one exhibit morphs at a time. */
const MAX_LEAD = 0.95;

export function createStageMotion(count: number, initial: number): StageMotion {
  const state = { pos: initial, goal: initial, scrubbing: false };
  const last = count - 1;
  const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

  return {
    state,
    count,
    scrub(deltaExhibits) {
      state.scrubbing = true;
      const next = clamp(state.goal + deltaExhibits, state.pos - MAX_LEAD, state.pos + MAX_LEAD);
      state.goal = clamp(next, 0, last);
      return Math.round(state.goal);
    },
    release(direction) {
      state.scrubbing = false;
      const base = Math.floor(state.goal);
      const share = state.goal - base;
      let index: number;
      if (direction > 0) index = share > COMMIT_SHARE ? base + 1 : base;
      else if (direction < 0) index = share < 1 - COMMIT_SHARE ? base : base + 1;
      else index = Math.round(state.goal);
      state.goal = clamp(index, 0, last);
      return state.goal;
    },
    goTo(index) {
      if (state.scrubbing) return;
      state.goal = clamp(index, 0, last);
    },
    advance(delta, reducedMotion) {
      // Follow the hand closely while scrubbing; glide when settling on its own.
      const rate = reducedMotion ? 22 : state.scrubbing ? 10 : 2.8;
      const k = 1 - Math.exp(-delta * rate);
      state.pos += (state.goal - state.pos) * k;
      if (Math.abs(state.goal - state.pos) < 1e-4) state.pos = state.goal;
    },
  };
}
