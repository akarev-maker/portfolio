/**
 * Continuous position along the exhibits. Wheel and touch move `goal` as the
 * gesture happens, so the sculpture follows the visitor's hand instead of
 * waiting out a timer; `pos` eases toward `goal` every frame. A gesture moves
 * at most one exhibit, and when it ends the goal settles on a whole exhibit.
 */
export type StageMotion = {
  readonly state: { pos: number; goal: number; gestureStart: number | null };
  /** Moves the goal by a fraction of an exhibit. Returns the exhibit the visitor is now closest to. */
  drag: (deltaExhibits: number) => number;
  /** Commits a gesture to one exhibit forward, one back, or where it started. */
  release: () => number;
  /** Jump straight to an exhibit (keys, chevrons, index, deep links). Ignored mid-gesture. */
  goTo: (index: number) => void;
  /** Eases pos toward goal; call once per frame. */
  advance: (delta: number, reducedMotion: boolean) => void;
  readonly count: number;
};

/** Share of an exhibit a gesture must travel before it commits to the next one. */
export const COMMIT_THRESHOLD = 0.12;

export function createStageMotion(count: number, initial: number): StageMotion {
  const state = { pos: initial, goal: initial, gestureStart: null as number | null };
  const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

  const committed = () => {
    if (state.gestureStart === null) return Math.round(state.goal);
    const moved = state.goal - state.gestureStart;
    if (Math.abs(moved) < COMMIT_THRESHOLD) return state.gestureStart;
    return clamp(state.gestureStart + Math.sign(moved), 0, count - 1);
  };

  return {
    state,
    count,
    drag(deltaExhibits) {
      if (state.gestureStart === null) state.gestureStart = Math.round(state.goal);
      const lo = Math.max(0, state.gestureStart - 1);
      const hi = Math.min(count - 1, state.gestureStart + 1);
      state.goal = clamp(state.goal + deltaExhibits, lo, hi);
      return committed();
    },
    release() {
      const index = committed();
      state.goal = index;
      state.gestureStart = null;
      return index;
    },
    goTo(index) {
      if (state.gestureStart !== null) return;
      state.goal = clamp(index, 0, count - 1);
    },
    advance(delta, reducedMotion) {
      const rate = reducedMotion ? 22 : state.gestureStart !== null ? 9 : 4.2;
      const k = 1 - Math.exp(-delta * rate);
      state.pos += (state.goal - state.pos) * k;
      if (Math.abs(state.goal - state.pos) < 1e-4) state.pos = state.goal;
    },
  };
}
