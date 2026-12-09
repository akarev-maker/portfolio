import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { exhibitBySlug, exhibits, type ExhibitSlug } from "./data/portfolio";
import { parseHash, routeToHash, stepExhibit, type Route } from "./router/hash";
import { createAnchorChannel } from "./scene/anchor";
import { createStageMotion } from "./scene/stageMotion";
import { Gallery } from "./scene/Gallery";
import { CaseStudy } from "./ui/CaseStudy";
import { Fallback } from "./ui/Fallback";
import { Hud } from "./ui/Hud";
import { shouldStepExhibit } from "./ui/nav";
import { Profile } from "./ui/Profile";
import { canUseWebGL } from "./webgl";

const Stage = memo(Gallery);

/** Wheel distance, in pixels, that carries the stage from one exhibit to the next. */
const WHEEL_PER_EXHIBIT = 800;

function initialSlug(route: Route): ExhibitSlug {
  return route.view === "stage" ? route.slug : "morning-briefing";
}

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
  const [motion] = useState(() =>
    createStageMotion(exhibits.length, exhibits.findIndex((item) => item.slug === initialSlug(route))),
  );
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

  // Keys, chevrons, the index and deep links all arrive as a route; the stage glides there.
  const routeIndex = exhibits.findIndex((item) => item.slug === lastSlug.current);
  useEffect(() => {
    motion.goTo(routeIndex);
  }, [motion, routeIndex]);

  // Wheel and touch scrub the stage directly: the sculpture comes apart as you scroll and
  // the next one gathers as you keep going. Letting go glides to a whole exhibit.
  // The handlers read the route through a ref: re-subscribing on every route change
  // (which happens mid-scroll) would drop the pending settle timer and leave the stage stuck between exhibits.
  const routeRef = useRef(route);
  routeRef.current = route;
  useEffect(() => {
    let idle = 0;
    let direction = 0;
    const blocked = (target: EventTarget | null) => {
      const route = routeRef.current;
      return !shouldStepExhibit({
        caseOpen: route.view === "stage" && route.caseOpen,
        profileOpen: route.view === "profile",
        target,
      });
    };
    const show = (index: number) => {
      const route = routeRef.current;
      const slug = exhibits[index].slug;
      if (route.view !== "stage" || route.slug !== slug) go({ view: "stage", slug, caseOpen: false });
    };
    let lastMagnitude = 0;
    const settle = () => {
      lastMagnitude = 0;
      show(motion.release(direction));
    };

    const onWheel = (event: WheelEvent) => {
      if (blocked(event.target)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      const delta = raw * unit;
      if (delta === 0) return;
      const sign = Math.sign(delta);
      const magnitude = Math.abs(delta);
      // A gesture moves one exhibit; a trackpad's momentum tail after a hard flick is absorbed.
      // A new swipe can start inside that tail once the stage has arrived: momentum only
      // ever fades, so a clear rise in strength means a fresh push. Reversing always starts one.
      const { spent, pos, goal } = motion.state;
      const arrived = Math.abs(goal - pos) < 0.04;
      const reversed = direction !== 0 && sign !== direction;
      const fresh = arrived && magnitude > 12 && magnitude > lastMagnitude * 1.6;
      if (spent && (reversed || fresh)) motion.release(direction);
      lastMagnitude = magnitude;
      direction = sign;
      // About one full trackpad swipe, or eight mouse-wheel notches, per exhibit.
      show(motion.scrub(delta / WHEEL_PER_EXHIBIT));
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 240);
    };

    let lastX: number | null = null;
    let startY = 0;
    let startX = 0;
    let horizontal: boolean | null = null;
    const onTouchStart = (event: TouchEvent) => {
      if (blocked(event.target) || event.touches.length !== 1) {
        lastX = null;
        return;
      }
      lastX = startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      horizontal = null;
      direction = 0;
      window.clearTimeout(idle);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (lastX === null) return;
      const touch = event.touches[0];
      if (horizontal === null) {
        const dx = Math.abs(touch.clientX - startX);
        const dy = Math.abs(touch.clientY - startY);
        if (dx < 8 && dy < 8) return;
        horizontal = dx > dy;
      }
      if (!horizontal) return;
      const dx = touch.clientX - lastX;
      lastX = touch.clientX;
      if (dx === 0) return;
      direction = -Math.sign(dx);
      show(motion.scrub(-dx / Math.max(320, window.innerWidth * 0.85)));
    };
    const onTouchEnd = () => {
      if (lastX === null) return;
      lastX = null;
      if (horizontal) settle();
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.clearTimeout(idle);
    };
  }, [go, motion]);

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
          motion={motion}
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
