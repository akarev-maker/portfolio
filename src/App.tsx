import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { exhibitBySlug, exhibits, type ExhibitSlug } from "./data/portfolio";
import { parseHash, routeToHash, stepExhibit, type Route } from "./router/hash";
import { createAnchorChannel } from "./scene/anchor";
import { Gallery } from "./scene/Gallery";
import { CaseStudy } from "./ui/CaseStudy";
import { Fallback } from "./ui/Fallback";
import { Hud } from "./ui/Hud";
import { shouldStepExhibit } from "./ui/nav";
import { Profile } from "./ui/Profile";
import { canUseWebGL } from "./webgl";

const Stage = memo(Gallery);

function prefersReducedMotion() {
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  // Lazy initializers: these run once. A plain useRef(canUseWebGL()) re-ran the probe on every render.
  const [webgl] = useState(canUseWebGL);
  const [anchor] = useState(createAnchorChannel);
  const aim = useRef({ x: 0, y: 0 });
  const lastSlug = useRef<ExhibitSlug>("morning-briefing");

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
      if (event.pointerType === "touch") return;
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      aim.current.x = (event.clientX / width) * 2 - 1;
      aim.current.y = -((event.clientY / height) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    let locked = false;
    let timer = 0;
    const onWheel = (event: WheelEvent) => {
      const caseOpen = route.view === "stage" && route.caseOpen;
      const profileOpen = route.view === "profile";
      if (!shouldStepExhibit({ caseOpen, profileOpen, target: event.target })) return;
      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 24 || locked) return;
      locked = true;
      timer = window.setTimeout(() => {
        locked = false;
      }, 900);
      const slug = route.view === "stage" ? route.slug : lastSlug.current;
      go({ view: "stage", slug: stepExhibit(slug, delta > 0 ? 1 : -1), caseOpen: false });
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
    };
  }, [route, go]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const caseOpen = route.view === "stage" && route.caseOpen;
      const profileOpen = route.view === "profile";
      const slug = route.view === "stage" ? route.slug : lastSlug.current;

      if (event.key === "Escape") {
        if (caseOpen) go({ view: "stage", slug, caseOpen: false });
        else if (profileOpen) go({ view: "stage", slug: lastSlug.current, caseOpen: false });
        return;
      }
      if (target instanceof HTMLElement && target.closest("input, textarea, select")) return;
      if (event.key === "Enter" && route.view === "stage" && !caseOpen) {
        // Let focused buttons and links do their own thing.
        if (target instanceof HTMLElement && target.closest("button, a")) return;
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
      if (caseOpen || profileOpen) return;
      const digit = Number(event.key);
      if (digit >= 1 && digit <= 4) {
        go({ view: "stage", slug: exhibits[digit - 1].slug, caseOpen: false });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [route, go]);

  const exhibit = exhibitBySlug(route.view === "stage" ? route.slug : lastSlug.current);
  const caseOpen = route.view === "stage" && route.caseOpen;
  const profileOpen = route.view === "profile";
  const closeToStage = useCallback(
    () => go({ view: "stage", slug: lastSlug.current, caseOpen: false }),
    [go],
  );

  return (
    <main className="relative h-full overflow-hidden bg-[#060708]">
      {webgl ? (
        <Stage
          slug={exhibit.slug}
          reducedMotion={reducedMotion}
          dimmed={caseOpen || profileOpen}
          pointer={aim}
          onAnchor={anchor.publish}
        />
      ) : (
        <Fallback />
      )}
      <Hud
        route={route}
        exhibit={exhibit}
        anchor={webgl ? anchor : null}
        reducedMotion={reducedMotion}
        onSelect={(slug) => go({ view: "stage", slug, caseOpen: false })}
        onOpenCase={() => go({ view: "stage", slug: exhibit.slug, caseOpen: true })}
        onProfile={() => go({ view: "profile" })}
        onProjects={closeToStage}
      />
      <AnimatePresence>
        {caseOpen && <CaseStudy key={`case-${exhibit.slug}`} exhibit={exhibit} onClose={closeToStage} />}
        {profileOpen && <Profile key="profile" onClose={closeToStage} />}
      </AnimatePresence>
    </main>
  );
}
