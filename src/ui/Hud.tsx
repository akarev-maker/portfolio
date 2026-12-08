import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { exhibits, type Exhibit, type ExhibitSlug } from "../data/portfolio";
import type { Route } from "../router/hash";
import { stepExhibit } from "../router/hash";
import type { AnchorChannel } from "../scene/anchor";
import { ArrowRight, DoubleChevron } from "./icons";
import { shouldStepExhibit } from "./nav";

export type HudProps = {
  route: Route;
  exhibit: Exhibit;
  /** Null when WebGL is unavailable: the callout then has no sculpture to point at. */
  anchor: AnchorChannel | null;
  reducedMotion: boolean;
  onSelect: (slug: ExhibitSlug) => void;
  onOpenCase: () => void;
  onProfile: () => void;
  onProjects: () => void;
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function Hud({ route, exhibit, anchor, reducedMotion, onSelect, onOpenCase, onProfile, onProjects }: HudProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const stage = route.view === "stage";
  const caseOpen = stage && route.caseOpen;
  const profileOpen = route.view === "profile";
  const showCallout = stage && !caseOpen;
  const covered = caseOpen || profileOpen;

  useSwipe({ caseOpen, profileOpen, slug: exhibit.slug, onSelect });

  return (
    <div className="pointer-events-none absolute inset-0 z-10 text-[var(--ink)]">
      {anchor && showCallout && <CalloutLine anchor={anchor} titleRef={titleRef} slug={exhibit.slug} />}

      {/* Top left: site and work index */}
      <nav
        aria-label="Site"
        className="pointer-events-auto absolute left-4 top-4 flex gap-6 sm:gap-10 md:left-7 md:top-6"
      >
        <div>
          <p className="hud-label text-[var(--ink-faint)]" aria-hidden="true">
            [&nbsp;Site&nbsp;]
          </p>
          <ul className="mt-2.5 space-y-1.5">
            <li>
              <HudLink active={stage} onClick={onProjects}>
                Projects
              </HudLink>
            </li>
            <li>
              <HudLink active={profileOpen} onClick={onProfile}>
                Profile
              </HudLink>
            </li>
          </ul>
        </div>
        <div>
          <p className="hud-label text-[var(--ink-faint)]" aria-hidden="true">
            [&nbsp;Work&nbsp;]
          </p>
          <ul className="mt-2.5 space-y-1.5" aria-label="Exhibits">
            {exhibits.map((item) => {
              const active = item.slug === exhibit.slug && !profileOpen;
              return (
                <li key={item.slug}>
                  <HudLink active={active} marker onClick={() => onSelect(item.slug)}>
                    {item.title}
                  </HudLink>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Left edge: position in the sequence */}
      <div className="absolute left-2.5 top-1/2 hidden h-44 w-px -translate-y-1/2 bg-[var(--rule)] md:block" aria-hidden="true">
        <div
          className="absolute left-0 h-1/4 w-px bg-[var(--ink)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `translateY(${(exhibit.index - 1) * 100}%)` }}
        />
      </div>

      {/* Top right: positioning and contact */}
      <div className="pointer-events-auto absolute right-4 top-4 flex items-start gap-6 md:right-7 md:top-6">
        <p className="hud-label hidden text-left leading-[1.7] text-[var(--ink-dim)] lg:block">
          Applied AI &amp; Security
          <br />
          UMass Amherst &rsquo;29
        </p>
        <button
          type="button"
          onClick={onProfile}
          className="hud-label group flex items-center gap-2.5 border border-[var(--rule-strong)] px-3.5 py-2.5 text-[var(--ink)] transition-colors duration-300 hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--void)]"
        >
          Let&rsquo;s talk
          <ArrowRight className="transition-transform duration-300 group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Stage chevrons */}
      {!covered && (
        <>
          <ChevronButton direction="left" onClick={() => onSelect(stepExhibit(exhibit.slug, -1))} />
          <ChevronButton direction="right" onClick={() => onSelect(stepExhibit(exhibit.slug, 1))} />
        </>
      )}

      {/* Exhibit callout */}
      <AnimatePresence mode="wait">
        {showCallout && (
          <motion.article
            key={exhibit.slug}
            aria-live="polite"
            className="pointer-events-auto absolute bottom-20 left-5 right-5 md:bottom-auto md:left-[67%] md:right-auto md:top-[21%] md:w-[min(20rem,30vw)] xl:left-[70%]"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -8, filter: "blur(4px)" }}
            transition={{ duration: reducedMotion ? 0.15 : 0.55, ease: EASE_OUT, delay: reducedMotion ? 0 : 0.05 }}
          >
            <ul className="flex flex-wrap gap-1.5" aria-label="Category and year">
              <li className="hud-chip">{exhibit.kicker}</li>
              <li className="hud-chip">{exhibit.year}</li>
            </ul>
            <h1
              ref={titleRef}
              className="font-display mt-3 text-[clamp(2.25rem,3.3vw,3.4rem)] font-light uppercase leading-[0.94] tracking-[0.01em] text-balance text-[var(--ink-bright)]"
            >
              {exhibit.title}
            </h1>
            <button
              type="button"
              className="hud-label group mt-4 flex items-center gap-2.5 py-1 text-[var(--ink)] transition-colors duration-300 hover:text-[var(--accent)]"
              onClick={onOpenCase}
            >
              <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
              Read the case study
            </button>
          </motion.article>
        )}
      </AnimatePresence>

      <Telemetry index={exhibit.index} />
    </div>
  );
}

function HudLink({
  active,
  marker = false,
  onClick,
  children,
}: {
  active: boolean;
  marker?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      className={`hud-label flex items-center gap-2 py-0.5 text-left transition-colors duration-300 hover:text-[var(--ink-bright)] ${
        active ? "text-[var(--ink-bright)]" : "text-[var(--ink-dim)]"
      }`}
    >
      {marker && (
        <span
          aria-hidden="true"
          className={`block h-[5px] w-[5px] transition-all duration-500 ${
            active ? "scale-100 bg-[var(--accent)]" : "scale-0 bg-transparent"
          }`}
        />
      )}
      {children}
    </button>
  );
}

function ChevronButton({ direction, onClick }: { direction: "left" | "right"; onClick: () => void }) {
  const left = direction === "left";
  return (
    <button
      type="button"
      aria-label={left ? "Previous exhibit" : "Next exhibit"}
      onClick={onClick}
      className={`pointer-events-auto absolute flex h-11 w-11 items-center justify-center text-[var(--ink-dim)] transition-colors duration-300 hover:text-[var(--ink-bright)] bottom-[4.4rem] md:bottom-auto md:top-[44%] ${
        left ? "right-14 md:right-auto md:left-[29%]" : "right-3 md:right-[29%]"
      }`}
    >
      <DoubleChevron direction={direction} />
    </button>
  );
}

/**
 * The elbow line from the sculpture to the title. The gallery publishes the
 * projected anchor every frame; this writes SVG attributes directly so React
 * does not re-render on each frame.
 */
function CalloutLine({
  anchor,
  titleRef,
  slug,
}: {
  anchor: AnchorChannel;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
  slug: ExhibitSlug;
}) {
  const lineRef = useRef<SVGPolylineElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const groupRef = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    let shown: { x: number; y: number } | null = null;
    const group = groupRef.current;
    if (group) group.style.opacity = "0";
    const reveal = window.setTimeout(() => {
      if (group) group.style.opacity = "1";
    }, 450);

    let frame = 0;
    // Runs every frame (not only when the anchor moves) so the easing always finishes.
    const tick = () => {
      frame = window.requestAnimationFrame(tick);
      const point = anchor.latest();
      const title = titleRef.current;
      const line = lineRef.current;
      if (!point || !title || !line || !dotRef.current || !ringRef.current || !group) return;
      // Ease toward the new anchor so a change of exhibit glides instead of jumping.
      shown = shown ? { x: shown.x + (point.x - shown.x) * 0.18, y: shown.y + (point.y - shown.y) * 0.18 } : point;
      const box = title.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight) || box.height;
      const y = box.top + Math.min(lineHeight, box.height) / 2;
      const end = box.left - 14;
      const elbow = end - 64;
      if (box.width === 0 || shown.x > elbow - 12) {
        group.style.visibility = "hidden";
        return;
      }
      group.style.visibility = "visible";
      line.setAttribute("points", `${shown.x},${shown.y} ${elbow},${y} ${end},${y}`);
      for (const circle of [dotRef.current, ringRef.current]) {
        circle.setAttribute("cx", String(shown.x));
        circle.setAttribute("cy", String(shown.y));
      }
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(reveal);
    };
  }, [anchor, titleRef, slug]);

  return (
    <svg className="absolute inset-0 hidden h-full w-full md:block" aria-hidden="true">
      <g ref={groupRef} style={{ transition: "opacity 600ms cubic-bezier(0.16,1,0.3,1)", opacity: 0 }}>
        <polyline ref={lineRef} fill="none" stroke="rgba(226,230,236,0.62)" strokeWidth="1" />
        <circle ref={ringRef} r="5.5" fill="none" stroke="rgba(226,230,236,0.35)" strokeWidth="1" />
        <circle ref={dotRef} r="2" fill="#eef1f5" />
      </g>
    </svg>
  );
}

function Telemetry({ index }: { index: number }) {
  const [uv, setUv] = useState({ u: 0.5, v: 0.5 });
  const clock = useBedfordClock();

  useEffect(() => {
    let frame = 0;
    let next = { u: 0.5, v: 0.5 };
    const onMove = (event: PointerEvent) => {
      next = { u: event.clientX / (window.innerWidth || 1), v: event.clientY / (window.innerHeight || 1) };
      if (!frame) {
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          setUv(next);
        });
      }
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <footer className="telemetry absolute bottom-4 left-4 right-4 flex items-end justify-between text-[var(--ink-dim)] md:bottom-6 md:left-7 md:right-7">
      <p>
        <span className="text-[var(--ink)]">{String(index).padStart(2, "0")}</span> / 04
      </p>
      <p className="ml-auto mr-12 hidden md:block" aria-label="Cursor position">
        U {uv.u.toFixed(3)} · V {uv.v.toFixed(3)}
      </p>
      <p>
        <time>{clock}</time>
      </p>
    </footer>
  );
}

function useSwipe({
  caseOpen,
  profileOpen,
  slug,
  onSelect,
}: {
  caseOpen: boolean;
  profileOpen: boolean;
  slug: ExhibitSlug;
  onSelect: (slug: ExhibitSlug) => void;
}) {
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    const start = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      startX = touch.clientX;
      startY = touch.clientY;
    };
    const end = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) <= 48 || Math.abs(dx) <= Math.abs(dy)) return;
      if (!shouldStepExhibit({ caseOpen, profileOpen, target: event.target })) return;
      onSelect(stepExhibit(slug, dx < 0 ? 1 : -1));
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end);
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [caseOpen, profileOpen, slug, onSelect]);
}

function useBedfordClock() {
  const [label, setLabel] = useState(() => bedfordClock(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setLabel(bedfordClock(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);
  return label;
}

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});

/** HH:MM:SS plus EST or EDT, whichever is in effect in Bedford today. */
export function bedfordClock(date: Date) {
  const parts = timeFormat.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("hour")}:${get("minute")}:${get("second")} ${get("timeZoneName")} · Bedford, MA`;
}
