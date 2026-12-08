import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { exhibits, type Exhibit, type ExhibitSlug } from "../data/portfolio";
import type { Route } from "../router/hash";
import { stepExhibit } from "../router/hash";
import { shouldStepExhibit } from "./nav";

export type HudProps = {
  route: Route;
  exhibit: Exhibit;
  onSelect: (slug: ExhibitSlug) => void;
  onOpenCase: () => void;
  onProfile: () => void;
  pointer: { u: number; v: number };
  anchor: { x: number; y: number } | null;
};

export function Hud({ route, exhibit, onSelect, onOpenCase, onProfile, pointer, anchor }: HudProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [card, setCard] = useState<{ x: number; y: number } | null>(null);
  const clock = useBedfordClock();
  const stage = route.view === "stage";
  const caseOpen = stage && route.caseOpen;
  const profileOpen = route.view === "profile";
  const showCallout = stage && !caseOpen;

  useLayoutEffect(() => {
    const node = cardRef.current;
    if (!node || !showCallout) {
      setCard(null);
      return;
    }
    const measure = () => {
      const box = node.getBoundingClientRect();
      setCard({ x: box.left, y: box.top + 28 });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [showCallout, exhibit.slug]);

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
      if (
        !shouldStepExhibit({
          caseOpen,
          profileOpen,
          target: event.target,
        })
      ) {
        return;
      }
      onSelect(stepExhibit(exhibit.slug, dx < 0 ? 1 : -1));
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end);
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [caseOpen, profileOpen, exhibit.slug, onSelect]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 text-[#e7e1d6]">
      {showCallout && anchor && card && (
        <svg className="absolute inset-0 hidden h-full w-full md:block" aria-hidden="true">
          <circle cx={anchor.x} cy={anchor.y} r="2.5" fill="#d7dde6" />
          <polyline
            points={`${anchor.x},${anchor.y} ${card.x - 36},${anchor.y} ${card.x},${card.y}`}
            fill="none"
            stroke="rgba(215,221,230,0.75)"
            strokeWidth="1"
          />
        </svg>
      )}

      <div className="pointer-events-auto absolute left-4 top-4 flex gap-5 text-[11px] uppercase tracking-[0.2em] md:left-7 md:top-6">
        <button type="button" onClick={onProfile}>
          Site
        </button>
        <button type="button" onClick={() => onSelect(exhibit.slug)}>
          Work
        </button>
      </div>

      <div className="pointer-events-auto absolute right-4 top-4 text-right md:right-7 md:top-6">
        <p className="text-[11px] uppercase tracking-[0.18em]">Applied AI & Security</p>
        <p className="mt-1 font-mono text-[11px] tracking-[0.14em] text-[#c4a574]">UMass '29</p>
        <button
          type="button"
          className="mt-3 border border-[#d7dde6]/70 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em]"
          onClick={onProfile}
        >
          Let's talk
        </button>
      </div>

      <nav className="pointer-events-auto absolute left-4 top-16 flex gap-4 overflow-x-auto text-[11px] uppercase tracking-[0.16em] md:left-7 md:top-1/2 md:w-40 md:-translate-y-1/2 md:flex-col md:gap-3">
        {exhibits.map((item) => {
          const active = stage && item.slug === exhibit.slug;
          return (
            <button
              key={item.slug}
              type="button"
              className={`flex items-center gap-2 text-left ${active ? "text-[#e7e1d6]" : "text-[#8d887e]"}`}
              onClick={() => onSelect(item.slug)}
            >
              <span className={`h-1.5 w-1.5 ${active ? "bg-[#c4a574]" : "bg-transparent"}`} />
              {item.title}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        aria-label="Previous exhibit"
        className="pointer-events-auto absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center md:left-48 md:flex"
        onClick={() => onSelect(stepExhibit(exhibit.slug, -1))}
      >
        <Chevron direction="left" />
      </button>
      <button
        type="button"
        aria-label="Next exhibit"
        className="pointer-events-auto absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center md:flex"
        onClick={() => onSelect(stepExhibit(exhibit.slug, 1))}
      >
        <Chevron direction="right" />
      </button>

      {showCallout && (
        <article
          ref={cardRef}
          className="pointer-events-auto absolute bottom-20 left-4 right-4 md:bottom-auto md:left-auto md:right-10 md:top-[32%] md:w-60"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">
            {exhibit.kicker}
            <span className="text-[#8d887e]"> · {exhibit.year}</span>
          </p>
          <h1 className="mt-3 text-[2.5rem] font-medium leading-[0.95] tracking-[-0.04em]">{exhibit.title}</h1>
          <button
            type="button"
            className="mt-5 text-[11px] uppercase tracking-[0.18em]"
            onClick={onOpenCase}
          >
            Read the case study
          </button>
        </article>
      )}

      <footer className="absolute bottom-4 left-4 right-4 flex items-end justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#b7b1a6] md:left-7 md:right-7">
        <p>
          U {pointer.u.toFixed(3)} · V {pointer.v.toFixed(3)}
        </p>
        <p>
          {String(exhibit.index).padStart(2, "0")} / 04
        </p>
        <p>{clock}</p>
      </footer>
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  const path = direction === "left" ? "M10 2 L4 8 L10 14" : "M4 2 L10 8 L4 14";
  return (
    <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
      <path d={path} fill="none" stroke="#d7dde6" strokeWidth="1" />
    </svg>
  );
}

function useBedfordClock() {
  const [label, setLabel] = useState(() => bedfordClock(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setLabel(bedfordClock(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);
  return label;
}

function bedfordClock(date: Date) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return `${time} EST · BEDFORD, MA`;
}
