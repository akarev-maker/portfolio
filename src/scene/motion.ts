export function motionSettings(reducedMotion: boolean): { turbulence: number; parallax: number } {
  return reducedMotion ? { turbulence: 0, parallax: 0 } : { turbulence: 1, parallax: 1 };
}
