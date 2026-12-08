import type { ExhibitSlug } from "../data/portfolio";

export type Route =
  | { view: "stage"; slug: ExhibitSlug; caseOpen: boolean }
  | { view: "profile" };

const ORDER: readonly ExhibitSlug[] = [
  "morning-briefing",
  "speakwell",
  "repcounter",
  "trust-boundary",
];

const SLUGS = new Set<string>(ORDER);

function isSlug(value: string): value is ExhibitSlug {
  return SLUGS.has(value);
}

const fallback: Route = { view: "stage", slug: "morning-briefing", caseOpen: false };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "") || "/";
  if (path === "/" || path === "") return fallback;
  if (path === "/profile") return { view: "profile" };

  const match = path.match(/^\/work\/([^/]+)(\/case)?$/);
  if (!match || !isSlug(match[1])) return fallback;
  return { view: "stage", slug: match[1], caseOpen: Boolean(match[2]) };
}

export function routeToHash(route: Route): string {
  if (route.view === "profile") return "#/profile";
  const suffix = route.caseOpen ? "/case" : "";
  return `#/work/${route.slug}${suffix}`;
}

export function stepExhibit(slug: ExhibitSlug, direction: 1 | -1): ExhibitSlug {
  const index = ORDER.indexOf(slug);
  const next = (index + direction + ORDER.length) % ORDER.length;
  return ORDER[next];
}
