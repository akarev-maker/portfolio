let cached: boolean | null = null;

/**
 * Probes for WebGL once per page load and releases the probe context right away.
 * Browsers cap live WebGL contexts (about 16); probing on every render used to
 * evict the gallery's own context and made the stage flash black and white.
 */
export function canUseWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    cached = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
