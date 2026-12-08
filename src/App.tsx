import { memo, useCallback, useEffect, useRef, useState } from "react";
import { exhibitBySlug, exhibits, type ExhibitSlug } from "./data/portfolio";
import { Gallery } from "./scene/Gallery";
import { parseHash, routeToHash, stepExhibit, type Route } from "./router/hash";
import { canUseWebGL } from "./webgl";
import { CaseStudy } from "./ui/CaseStudy";
import { Fallback } from "./ui/Fallback";
import { Hud } from "./ui/Hud";
import { shouldStepExhibit } from "./ui/nav";
import { Profile } from "./ui/Profile";

const Stage = memo(Gallery);

function prefersReducedMotion() {
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [readout, setReadout] = useState({ u: 0.5, v: 0.5 });
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());
  const aim = useRef({ x: 0, y: 0 });
  const lastSlug = useRef<ExhibitSlug>("morning-briefing");
  const webgl = useRef(canUseWebGL());

  if (route.view === "stage") lastSlug.current = route.slug;

  const go = useCallback((next: Route) => {
    const hash = routeToHash(next);
    if (window.location.hash !== hash) {
      const url = `${window.location.pathname}${window.location.search}${hash}`;
      window.history.pushState(null, "", url);
    }
    setRoute(next);
  }, []);

  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      aim.current.x = (event.clientX / width) * 2 - 1;
      aim.current.y = -((event.clientY / height) * 2 - 1);
      setReadout({ u: event.clientX / width, v: event.clientY / height });
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    let locked = false;
    const onWheel = (event: WheelEvent) => {
      const caseOpen = route.view === "stage" && route.caseOpen;
      const profileOpen = route.view === "profile";
      if (!shouldStepExhibit({ caseOpen, profileOpen, target: event.target })) return;
      if (Math.abs(event.deltaY) < 24 || locked) return;
      locked = true;
      window.setTimeout(() => {
        locked = false;
      }, 650);
      const slug = route.view === "stage" ? route.slug : lastSlug.current;
      go({ view: "stage", slug: stepExhibit(slug, event.deltaY > 0 ? 1 : -1), caseOpen: false });
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [route, go]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select")) return;
      const caseOpen = route.view === "stage" && route.caseOpen;
      const profileOpen = route.view === "profile";
      const slug = route.view === "stage" ? route.slug : lastSlug.current;

      if (event.key === "Escape") {
        if (caseOpen) go({ view: "stage", slug, caseOpen: false });
        else if (profileOpen) go({ view: "stage", slug: lastSlug.current, caseOpen: false });
        return;
      }
      if (event.key === "Enter" && route.view === "stage" && !caseOpen) {
        go({ view: "stage", slug, caseOpen: true });
        return;
      }
      if (["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(event.key)) {
        if (!shouldStepExhibit({ caseOpen, profileOpen, target })) return;
        event.preventDefault();
        const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
        go({ view: "stage", slug: stepExhibit(slug, direction), caseOpen: false });
        return;
      }
      const digit = Number(event.key);
      if (digit >= 1 && digit <= 4) {
        go({ view: "stage", slug: exhibits[digit - 1].slug, caseOpen: false });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [route, go]);

  const exhibit = exhibitBySlug(route.view === "stage" ? route.slug : lastSlug.current);
  const dimmed = route.view === "profile" || (route.view === "stage" && route.caseOpen);
  const onAnchor = useCallback((point: { x: number; y: number }) => {
    setAnchor((current) => {
      if (current && Math.abs(current.x - point.x) < 0.5 && Math.abs(current.y - point.y) < 0.5) return current;
      return point;
    });
  }, []);

  return (
    <main className="relative h-full overflow-hidden bg-[#07080a]">
      {webgl.current ? (
        <Stage
          slug={exhibit.slug}
          reducedMotion={reducedMotion}
          dimmed={dimmed}
          pointer={aim.current}
          onAnchor={onAnchor}
        />
      ) : (
        <Fallback />
      )}
      <Hud
        route={route}
        exhibit={exhibit}
        pointer={readout}
        anchor={anchor}
        onSelect={(slug) => go({ view: "stage", slug, caseOpen: false })}
        onOpenCase={() => go({ view: "stage", slug: exhibit.slug, caseOpen: true })}
        onProfile={() => go({ view: "profile" })}
      />
      {route.view === "stage" && route.caseOpen && (
        <CaseStudy exhibit={exhibit} onClose={() => go({ view: "stage", slug: exhibit.slug, caseOpen: false })} />
      )}
      {route.view === "profile" && (
        <Profile onClose={() => go({ view: "stage", slug: lastSlug.current, caseOpen: false })} />
      )}
    </main>
  );
}
