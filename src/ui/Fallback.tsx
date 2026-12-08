/**
 * Shown when WebGL is unavailable. A still drawing of the room (canopy,
 * filaments, plinth) so the HUD keeps its context, plus the email.
 */
export function Fallback() {
  const filaments = Array.from({ length: 34 }, (_, i) => {
    const x = 22 + ((i * 37) % 56);
    const length = 8 + ((i * 53) % 22);
    return { x, length };
  });
  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--void)]">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="fallback-light" cx="50%" cy="30%" r="45%">
            <stop offset="0%" stopColor="#c8d0db" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#c8d0db" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill="url(#fallback-light)" />
        <polygon points="24,4 76,4 70,12 30,12" fill="#0d0f12" stroke="#4a5059" strokeWidth="0.1" />
        {filaments.map(({ x, length }) => (
          <line key={x * 100 + length} x1={x} y1={12} x2={x} y2={12 + length} stroke="#d9dde3" strokeOpacity="0.28" strokeWidth="0.08" />
        ))}
        <polygon points="34,74 66,74 72,82 28,82" fill="#0c0d10" stroke="#23262b" strokeWidth="0.12" />
        <rect x="28" y="82" width="44" height="6" fill="#08090b" />
      </svg>
      <div className="absolute inset-x-0 top-[42%] px-5 md:bottom-24 md:left-7 md:top-auto md:px-0">
        <p className="max-w-sm text-[15px] leading-[1.6] text-[var(--ink)]">
          This browser can&rsquo;t draw the 3D gallery. Every project is still one click away in the index above.
        </p>
        <a className="telemetry mt-3 inline-block text-[13px] normal-case text-[var(--ink-bright)] underline" href="mailto:andrewkarev7@gmail.com">
          andrewkarev7@gmail.com
        </a>
      </div>
    </div>
  );
}
