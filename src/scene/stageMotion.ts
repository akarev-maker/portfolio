/**
 * Continuous position along the exhibits. Wheel and touch move `goal` 1:1 with
 * the visitor's hand, so a sculpture comes apart as you scroll and the next one
 * gathers as you keep going.
 *
 * One gesture moves at most one exhibit. Once the hand has carried the goal all
 * the way to the neighbour, the rest of that gesture (a hard flick, or a
 * trackpad's momentum tail) is absorbed and the stage finishes the transition
 * at its own pace instead of racing past several exhibits.
 *
 * `pos` follows `goal` on a critically damped spring, so it never jerks when
 * the hand lets go: the speed of the flick carries into the glide. When the
 * hand stops short, the goal settles on a whole exhibit: forward once the
 * visitor has gone 30% of the way in the direction they were moving, otherwise back.
 */
export type StageMotion = {
  readonly state: {
    pos: number;
    goal: number;
    /** Exhibits per second. */
    vel: number;
    scrubbing: boolean;
    /** True once the current gesture has reached the neighbouring exhibit; further input in it is ignored. */
    spent: boolean;
  };
  /** Moves the goal by a fraction of an exhibit. Returns the exhibit the goal is closest to. */
  scrub: (deltaExhibits: number) => number;
  /** Ends a gesture. `direction` is the sign of the last movement; 0 rounds to the nearest exhibit. */
  release: (direction: number) => number;
  /** Jump straight to an exhibit (keys, chevrons, index, deep links). Ignored mid-scrub. */
  goTo: (index: number) => void;
  /** Moves pos toward goal; call once per frame. */
  advance: (delta: number, reducedMotion: boolean) => void;
  /** True when the stage has come to rest on its goal. */
  settled: () => boolean;
  readonly count: number;
};

/** Share of the way to the next exhibit after which letting go completes the move. */
export const COMMIT_SHARE = 0.3;
/** The goal never runs more than this far ahead of what is on screen, so one exhibit morphs at a time. */
const MAX_LEAD = 0.95;
/** Spring stiffness (rad/s) while the hand is driving: close behind the hand. */
const FOLLOW = 16;
/** Spring stiffness when the stage moves on its own: about a second for a full transition. */
const GLIDE = 4.6;

export function createStageMotion(count: number, initial: number): StageMotion {
  const state = { pos: initial, goal: initial, vel: 0, scrubbing: false, spent: false };
  const last = count - 1;
  let origin = initial;
  const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

  return {
    state,
    count,
    scrub(deltaExhibits) {
      if (!state.scrubbing) {
        // A new gesture starts from the exhibit the stage is on, or heading to.
        state.scrubbing = true;
        state.spent = false;
        origin = Math.round(state.goal);
      }
      if (state.spent) return Math.round(state.goal);
      let next = state.goal + deltaExhibits;
      next = clamp(next, origin - 1, origin + 1);
      next = clamp(next, state.pos - MAX_LEAD, state.pos + MAX_LEAD);
      state.goal = clamp(next, 0, last);
      if (Math.abs(state.goal - origin) > 1 - 1e-6) {
        state.goal = Math.round(state.goal);
        state.spent = true;
      }
      return Math.round(state.goal);
    },
    release(direction) {
      state.scrubbing = false;
      if (state.spent) {
        state.spent = false;
        return state.goal;
      }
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
      const dt = Math.min(delta, 0.1);
      if (reducedMotion) {
        state.pos += (state.goal - state.pos) * (1 - Math.exp(-dt * 22));
        state.vel = 0;
      } else {
        // Exact step of a critically damped spring toward the goal.
        const w = state.scrubbing && !state.spent ? FOLLOW : GLIDE;
        const x = state.pos - state.goal;
        const c = state.vel + w * x;
        const e = Math.exp(-w * dt);
        let nextX = (x + c * dt) * e;
        let nextV = (state.vel - w * c * dt) * e;
        // A strong flick could carry the spring past its exhibit; stop there instead of spilling into the next one.
        if (x !== 0 && Math.sign(nextX) !== Math.sign(x)) {
          nextX = 0;
          nextV = 0;
        }
        state.pos = state.goal + nextX;
        state.vel = nextV;
      }
      if (Math.abs(state.goal - state.pos) < 1e-4 && Math.abs(state.vel) < 1e-3) {
        state.pos = state.goal;
        state.vel = 0;
      }
    },
    settled() {
      return state.pos === state.goal && !state.scrubbing;
    },
  };
}
