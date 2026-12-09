export type ScreenPoint = {
  x: number;
  y: number;
  /** 1 while the sculpture is whole, falling to 0 while it is apart between exhibits. */
  presence?: number;
};

export type AnchorChannel = {
  publish: (point: ScreenPoint) => void;
  latest: () => ScreenPoint | null;
};

/**
 * The gallery projects the sculpture's anchor every frame. Routing that through
 * React state re-rendered the whole app 60 times a second, so the gallery
 * writes here and the HUD reads it from its own animation frame.
 */
export function createAnchorChannel(): AnchorChannel {
  let last: ScreenPoint | null = null;
  return {
    publish(point) {
      last = point;
    },
    latest: () => last,
  };
}
