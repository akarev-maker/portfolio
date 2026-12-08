# Interactive 3D Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a static GitHub Pages portfolio where recruiters scroll four GPU particle sculptures in a dark gallery and open case studies plus a profile for Andrew Karev's applied AI and security work.

**Architecture:** Vite + React + TypeScript renders one persistent React Three Fiber canvas. A hash router (`#/work/<slug>` vs `#/work/<slug>/case` vs `#/profile`) drives which sculpture is focused and whether the case-study drawer or profile is open, without remounting WebGL. Verified copy lives in one typed module. Custom GLSL morphs precomputed point clouds on the GPU.

**Tech Stack:** Vite, React 18, TypeScript strict, `three`, `@react-three/fiber`, `@react-three/drei`, Tailwind CSS, Framer Motion, Vitest, Testing Library, GitHub Actions Pages deploy.

**Spec:** `docs/superpowers/specs/2026-12-08-portfolio-design.md`

## Global Constraints

- No resume PDF, no backend, no analytics, no contact-form API, no autoplay audio, no fifth exhibit.
- Hash routes only. Vite `base: './'`.
- Do not invent metrics, skills, dates, or contact info. Use the values pinned in this plan (copied from the approved spec and the source repos).
- Desktop particle count `28000`. Viewport width `< 768` uses `12000`. `devicePixelRatio` clamped to `[1, 2]`.
- `prefers-reduced-motion: reduce` disables morph turbulence and camera parallax; sculptures still appear.
- If WebGL context creation fails, keep the HUD, case studies, and profile on a static gallery backdrop. Never unmount the canvas when it did start, including when the drawer or profile opens.
- Top-right copy is exactly `APPLIED AI & SECURITY` and `UMASS '29`, plus a `LET'S TALK` control. Clock city is `BEDFORD, MA`. No "open to summer 2027" line.
- Email is `andrewkarev7@gmail.com`. No phone number on the site.
- Do not `git commit` unless Andrew asks. Checkbox commit steps are the intended messages if he does; otherwise leave the worktree dirty and continue.
- Palette is architectural dark, not neon-cyan/purple template: background `#07080a`, warm sconce `#c4a574`, particle silver `#d7dde6`, breach accent `#c45c4a` only on the Trust Boundary sculpture.

## Review Focus

These are the inputs most likely to break a real visit. Each has a test in the task that owns the code.

1. An unknown or empty hash must not blank the app. Expected: focus Morning Briefing, drawer closed. Test in Task 2.
2. Opening a case study, then pressing Back or Esc, must return to that sculpture, not dump the visitor off the site or onto Profile. Test in Task 2.
3. `prefers-reduced-motion: reduce` must turn off morph turbulence and pointer parallax. Test in Task 3 (`motionSettings`).
4. A failed WebGL context must still render all four titles, the profile, and the email. Test in Task 6.
5. Vertical scroll inside an open case study must not also step the exhibit. Test in Task 5 (`shouldStepExhibit`).

## File structure

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/index.css` — scaffold (Task 1).
- `src/data/portfolio.ts` — exhibits, profile, links, diagram steps (Task 1).
- `src/router/hash.ts` — `parseHash`, `routeToHash`, `stepExhibit` (Task 2).
- `src/scene/sculptures.ts` — `generateSculpture`, `particleCount` (Task 3).
- `src/scene/motion.ts` — `motionSettings` (Task 3).
- `src/scene/Gallery.tsx` — R3F room, plinth, canopy, particle shader (Task 4).
- `src/ui/Hud.tsx`, `src/ui/nav.ts` — chrome and `shouldStepExhibit` (Task 5).
- `src/ui/CaseStudy.tsx`, `src/ui/diagrams.tsx` — drawer and four inspectors (Task 5).
- `src/ui/Profile.tsx` — dossier (Task 6).
- `src/ui/Fallback.tsx` — non-WebGL backdrop (Task 6).
- `src/App.tsx` — wires hash, HUD, gallery, drawer, profile; canvas stays mounted (Task 6).
- `src/router/hash.test.ts`, `src/data/portfolio.test.ts`, `src/scene/sculptures.test.ts`, `src/scene/motion.test.ts`, `src/ui/nav.test.ts`, `src/App.test.tsx` — tests beside the tasks above.
- `README.md`, `.github/workflows/deploy.yml` — Task 7.

---

### Task 1: Scaffold and verified content

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `index.html`, `src/main.tsx`, `src/index.css`, `src/vite-env.d.ts`, `src/data/portfolio.ts`, `src/data/portfolio.test.ts`
- Test: `src/data/portfolio.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `export type ExhibitSlug = "morning-briefing" | "speakwell" | "repcounter" | "trust-boundary"`
  - `export type Exhibit = { slug: ExhibitSlug; index: number; title: string; kicker: string; year: string; summary: string; problem: string; architecture: string; security: string; metrics: { label: string; value: string }[]; links: { label: string; href: string }[]; diagram: Diagram }`
  - `export type Diagram = { kind: "pipeline" | "cost" | "hysteresis" | "exploit"; steps: { id: string; title: string; body: string }[] }`
  - `export const exhibits: readonly Exhibit[]` length 4, in the order Morning Briefing, SpeakWell, RepCounter AI, Trust Boundary
  - `export const profile: { name: string; email: string; headline: string; school: string; location: string; education: string; skills: { domain: string; items: string[] }[]; recognition: string[]; experience: { role: string; detail: string }[]; links: { label: string; href: string }[] }`
  - `export function exhibitBySlug(slug: ExhibitSlug): Exhibit`

- [ ] **Step 1: Write the failing test**

`src/data/portfolio.test.ts` asserts:

- `exhibits.map(e => e.slug)` equals `["morning-briefing", "speakwell", "repcounter", "trust-boundary"]`
- Morning Briefing metrics include `128/133` runs, `0.25` TF-IDF threshold, `92` offline tests, and link `https://github.com/akarev-maker/Morning-Briefing`
- Morning Briefing `diagram.steps` titles are `Fetch`, `Deduplicate`, `Tag CVEs`, `Edit`, `Render and send` (5 steps)
- SpeakWell metrics include `$1.60`, `$0.40–$0.70`, `4,000-token` cache, `$10` budget, and link `https://github.com/akarev-maker/SpeakWell`
- SpeakWell diagram has steps `Plan`, `Interview turn`, `Grade` and body text naming Argon, Flash, and Flash-Lite
- RepCounter metrics include `50/60` shoulder press, `43/56` lateral raise, `107` tests, links `https://repcounterai.com/` and `https://github.com/akarev-maker/RepCounter`
- RepCounter hysteresis steps include exercise lines: Curl `70°` / `150°`, Squat `15%` / `35%`, Lateral raise `35°` / `60°`, Shoulder press `100°` / `145°`, Pull-up `90°` / `140°`
- Trust Boundary metrics include `CVSS 8.2`, `18` primary sources, `$25 million`, link `https://medium.com/@akarev7/the-25-million-trust-boundary-a-technical-post-mortem-of-the-peraire-bueno-mev-boost-exploit-e3ee3e41fe95`, and `https://hackerone.com/akarevsec`
- Trust Boundary diagram step titles are `Commit-reveal promise`, `Sybil positioning`, `Malformed header fail-open`, `$25M reorder`
- Trust Boundary security copy includes these five takeaway titles: `Test trust assumptions`, `Fail-open is a disclosure risk`, `Positioning attacks`, `On-chain visibility is not identification`, `Exploitation and legal liability are separate`
- `profile.email` is `andrewkarev7@gmail.com`
- `profile.education` contains `3.88` and `May 2029`
- `profile.location` is `Bedford, MA`
- skills domains are exactly `Applied AI / LLM`, `Offensive & Defensive Security`, `Languages & Delivery`
- recognition mentions `Department of Defense`, `20 modules`, and `12 members`
- experience mentions `Cybersecurity Club` and `eight servers` (or `8 servers`)
- profile links include `https://github.com/akarev-maker`, `https://linkedin.com/in/andrew-karev1`, `https://hackerone.com/akarevsec`, `https://medium.com/@akarev7`
- no field in the serialized portfolio contains any phone number or the word `resume` as a download label
- `exhibitBySlug("repcounter").title` is `RepCounter AI`

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/data/portfolio.test.ts`  
Expected: FAIL because `src/data/portfolio.ts` does not exist. If Vitest itself is missing, scaffold first (Step 3) and rerun; the test must fail on the missing module before the module is filled in.

- [ ] **Step 3: Scaffold Vite React TypeScript and implement `src/data/portfolio.ts`**

Scaffold with `npm create vite@latest . -- --template react-ts` only if `package.json` is absent. Add Tailwind, Vitest, Testing Library, `jsdom`, `three`, `@react-three/fiber`, `@react-three/drei`, `framer-motion`. Set `vite.config.ts` `base: './'` and a `test` block with `environment: 'jsdom'`. TypeScript `strict: true`.

Fill `portfolio.ts` with the signatures above. Copy facts only from the assertions. Kicker strings:

- Morning Briefing: `APPLIED AI · PIPELINE`
- SpeakWell: `APPLIED AI · VOICE`
- RepCounter AI: `COMPUTER VISION · WEB`
- Trust Boundary: `OFFENSIVE SECURITY · RESEARCH`

Skills items, verbatim groups:

- Applied AI / LLM: Gemini API, GitHub Models, prompt design, structured JSON output, hybrid deterministic and LLM pipelines
- Offensive & Defensive Security: web application testing, Burp Suite, OWASP ZAP, SQL injection, XSS, SSRF, IDOR, Elastic SIEM, CVSS, NVD and CISA KEV
- Languages & Delivery: Python, TypeScript, JavaScript, SQL, Bash, FastAPI, React, GitHub Actions, pytest, Vitest

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/data/portfolio.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vite.config.ts tsconfig.json tsconfig.app.json index.html src
git commit -m "feat: add verified portfolio content"
```

Skip this commit unless Andrew asked.

---

### Task 2: Hash router

**Files:**
- Create: `src/router/hash.ts`, `src/router/hash.test.ts`
- Test: `src/router/hash.test.ts`

**Interfaces:**
- Consumes: `ExhibitSlug` from `src/data/portfolio.ts`
- Produces:
  - `export type Route = { view: "stage"; slug: ExhibitSlug; caseOpen: boolean } | { view: "profile" }`
  - `export function parseHash(hash: string): Route`
  - `export function routeToHash(route: Route): string`
  - `export function stepExhibit(slug: ExhibitSlug, direction: 1 | -1): ExhibitSlug` wraps at the ends

- [ ] **Step 1: Write the failing test**

Assert:

- `parseHash("")` and `parseHash("#/")` and `parseHash("#/nope")` and `parseHash("#/work/not-a-project")` all equal `{ view: "stage", slug: "morning-briefing", caseOpen: false }`
- `parseHash("#/work/speakwell")` equals `{ view: "stage", slug: "speakwell", caseOpen: false }`
- `parseHash("#/work/trust-boundary/case")` equals `{ view: "stage", slug: "trust-boundary", caseOpen: true }`
- `parseHash("#/profile")` equals `{ view: "profile" }`
- `routeToHash` round-trips each of those stage and profile routes, and `routeToHash({ view: "stage", slug: "morning-briefing", caseOpen: false })` is `#/work/morning-briefing`
- `stepExhibit("morning-briefing", -1)` is `trust-boundary`
- `stepExhibit("trust-boundary", 1)` is `morning-briefing`
- `stepExhibit("speakwell", 1)` is `repcounter`

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/router/hash.test.ts`  
Expected: FAIL, module missing

- [ ] **Step 3: Implement the three functions in `src/router/hash.ts`**

Normalize by stripping a leading `#`. Unknown input falls back as the test says. Do not throw.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/router/hash.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/router
git commit -m "feat: add hash routes for exhibits and profile"
```

Skip unless Andrew asked.

---

### Task 3: Sculpture point clouds and motion flags

**Files:**
- Create: `src/scene/sculptures.ts`, `src/scene/sculptures.test.ts`, `src/scene/motion.ts`, `src/scene/motion.test.ts`
- Test: both test files

**Interfaces:**
- Consumes: `ExhibitSlug`
- Produces:
  - `export const DESKTOP_PARTICLES = 28000`
  - `export const MOBILE_PARTICLES = 12000`
  - `export function particleCount(viewportWidth: number): number` — `< 768` returns `12000`, otherwise `28000`
  - `export function generateSculpture(slug: ExhibitSlug, count: number): Float32Array` length `count * 3`, finite numbers, each point inside a bounding radius of `1.6`
  - `export function motionSettings(reducedMotion: boolean): { turbulence: number; parallax: number }` — `false` returns `{ turbulence: 1, parallax: 1 }`, `true` returns `{ turbulence: 0, parallax: 0 }`

- [ ] **Step 1: Write the failing tests**

`sculptures.test.ts`:

- `particleCount(375)` is `12000`, `particleCount(767)` is `12000`, `particleCount(768)` is `28000`, `particleCount(1440)` is `28000`
- For each slug, `generateSculpture(slug, 3000)` has length `9000`, every value finite, and max distance from origin `<= 1.6`
- Morning Briefing is not the same cloud as Trust Boundary: mean absolute difference of the first 90 floats `> 0.05`
- Morning Briefing uses 19 streams: partition the 3000 points into 19 index bands and assert each band's centroid radius from origin is `> 0.15` (streams, not a single filled blob). Trust Boundary has at least 8% of points with a red-channel companion — implement `generateSculptureColors(slug, count): Float32Array` length `count * 3` only if needed for this assertion. Prefer a separate `breachFraction(slug, count): number` that returns `0` for the first three slugs and `>= 0.08` for `trust-boundary`, derived from the same generator, so the test does not depend on color layout.

Add `export function breachFraction(positions: Float32Array): number` counting points whose `x > 0.35` and `y > 0` divided by `count`. Trust Boundary generator must place attack-vector points in that octant so the fraction is `>= 0.08`. Other sculptures must stay `< 0.08`.

`motion.test.ts`:

- `motionSettings(false)` deep-equals `{ turbulence: 1, parallax: 1 }`
- `motionSettings(true)` deep-equals `{ turbulence: 0, parallax: 0 }`

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/scene/sculptures.test.ts src/scene/motion.test.ts`  
Expected: FAIL, modules missing

- [ ] **Step 3: Implement generators**

Shapes, all centered near the origin, y up, fitting in radius `1.6`:

- `morning-briefing`: 19 helices leaning inward, tighter near y = 0 (converging core)
- `speakwell`: spherical shell plus two horizontal rings
- `repcounter`: 15 joint loci (shoulders, elbows, wrists, hips, knees, ankles, head, chest, pelvis) with points clustered on those loci and short chains between them
- `trust-boundary`: Fibonacci sphere shell, plus a gap (no points) in a vertical seam, plus the breach points required by `breachFraction`

`motion.ts` is the two-number map above. No DOM access.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/scene/sculptures.test.ts src/scene/motion.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/scene/sculptures.ts src/scene/sculptures.test.ts src/scene/motion.ts src/scene/motion.test.ts
git commit -m "feat: generate exhibit particle sculptures"
```

Skip unless Andrew asked.

---

### Task 4: Gallery scene

**Files:**
- Create: `src/scene/Gallery.tsx`, `src/scene/particles.ts`
- Modify: none
- Test: none in this task (GPU canvas is checked in the browser in Task 7). Unit contracts stay in Task 3.

**Interfaces:**
- Consumes: `generateSculpture`, `breachFraction` is not required here, `particleCount`, `motionSettings`, `ExhibitSlug`
- Produces:
  - `export function Gallery(props: { slug: ExhibitSlug; reducedMotion: boolean; dimmed: boolean; pointer: { x: number; y: number }; onAnchor: (point: { x: number; y: number }) => void }): JSX.Element`
  - `onAnchor` reports the on-screen pixel position of a fixed point on the sculpture each frame, so the HUD can draw the elbow callout. The canvas element is created once and is not remounted when `slug` or `dimmed` changes.
  - The component renders `<Canvas>` with `dpr={[1, 2]}`, a room, plinth, canopy, and one `THREE.Points` object whose shader uniform `uMorph` animates from 0 to 1 when `slug` changes
  - `export function createParticleMaterial(): THREE.ShaderMaterial` in `src/scene/particles.ts` with uniforms `uMorph`, `uTime`, `uTurbulence`, `uPixelRatio`

- [ ] **Step 1: Implement `createParticleMaterial` and `Gallery`**

One `BufferGeometry` holds `position` (current target being morphed from) and `aTarget` (next sculpture). On slug change, copy the previous target into `position`, write the new sculpture into `aTarget`, and tween `uMorph` 0 → 1 over ~900ms. Vertex shader mixes `position` and `aTarget` by smoothstep `uMorph`. When `uTurbulence` is 0, add no noise. Fragment shader draws a soft silver point; Trust Boundary breach points (the same `x > 0.35 && y > 0` set) use `#c45c4a`.

Room: background `#07080a`, dark floor, low plinth, a square canopy of point lights with vertical filament lines. A warm `#c4a574` fill grazes the right wall. `dimmed` lowers scene intensity when the drawer or profile is open. Pointer offsets the camera only when `motionSettings(reducedMotion).parallax` is 1, and only by a few degrees. Project the world point `(0.55, 0.45, 0)` to screen pixels and pass it to `onAnchor`. Match the reference composition: dark room, plinth, overhead canopy with vertical filaments, warm right-wall graze, silver particles.

Do not create a second `<Canvas>` anywhere else in the app.

- [ ] **Step 2: Typecheck**

Run: `npx tsc -b --pretty false`  
Expected: exit 0

- [ ] **Step 3: Commit**

```bash
git add src/scene/Gallery.tsx src/scene/particles.ts
git commit -m "feat: add the gallery particle stage"
```

Skip unless Andrew asked.

---

### Task 5: HUD, case studies, and scroll locking

**Files:**
- Create: `src/ui/nav.ts`, `src/ui/nav.test.ts`, `src/ui/Hud.tsx`, `src/ui/CaseStudy.tsx`, `src/ui/diagrams.tsx`
- Test: `src/ui/nav.test.ts`

**Interfaces:**
- Consumes: `Exhibit`, `Route`, `stepExhibit`
- Produces:
  - `export function shouldStepExhibit(args: { caseOpen: boolean; profileOpen: boolean; target: EventTarget | null }): boolean` — returns false when `caseOpen` or `profileOpen` is true, or when `target` is an Element inside `[data-scroll-lock]`
  - `Hud` props: `{ route: Route; exhibit: Exhibit; onSelect: (slug: ExhibitSlug) => void; onOpenCase: () => void; onProfile: () => void; pointer: { u: number; v: number }; anchor: { x: number; y: number } | null }`. `Hud` draws an SVG elbow from `anchor` to the callout card. The case-study drawer slides in with Framer Motion. A horizontal touch swipe with `|dx| > 48` and `|dx| > |dy|` calls `onSelect(stepExhibit(...))` only when `shouldStepExhibit` returns true.
  - `CaseStudy` props: `{ exhibit: Exhibit; onClose: () => void }`

- [ ] **Step 1: Write the failing test**

- `shouldStepExhibit({ caseOpen: false, profileOpen: false, target: null })` is `true`
- `shouldStepExhibit({ caseOpen: true, profileOpen: false, target: null })` is `false`
- `shouldStepExhibit({ caseOpen: false, profileOpen: true, target: null })` is `false`
- Build a detached element `<div data-scroll-lock><p id="inner"></p></div>`, pass the inner `p`, expect `false`

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/ui/nav.test.ts`  
Expected: FAIL, module missing

- [ ] **Step 3: Implement nav, Hud, CaseStudy, diagrams**

`Hud` shows left rail labels `SITE` and `WORK`, exhibit names, chevrons, top-right `APPLIED AI & SECURITY`, `UMASS '29`, and `LET'S TALK` (calls `onProfile`). Callout shows `kicker`, `year`, uppercase `title`, and a button `READ THE CASE STUDY`. Bottom bar formats `U ${u.toFixed(3)} · V ${v.toFixed(3)}`, `01 / 04` style index from `exhibit.index`, and a clock `HH:MM:SS EST · BEDFORD, MA` using `America/New_York`.

`CaseStudy` root has `data-scroll-lock`. It renders metrics, problem, architecture, security, links with `target="_blank"` and `rel="noreferrer"`, and the diagram for `exhibit.diagram.kind`:

- `pipeline` and `exploit`: buttons for each step; the selected step's body is visible
- `cost`: two columns, baseline `$1.60` and routed `$0.40–$0.70`, steps selectable
- `hysteresis`: a `<select>` of the five exercises; changing it shows that exercise's degree line from `diagram.steps`

Selected step state stays inside the diagram components.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/ui/nav.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/ui
git commit -m "feat: add gallery HUD and case studies"
```

Skip unless Andrew asked.

---

### Task 6: App shell, profile, and WebGL fallback

**Files:**
- Create: `src/App.tsx`, `src/App.test.tsx`, `src/ui/Profile.tsx`, `src/ui/Fallback.tsx`, `src/webgl.ts`
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: `parseHash`, `routeToHash`, `exhibits`, `profile`, `exhibitBySlug`, `Gallery`, `Hud`, `CaseStudy`, `shouldStepExhibit`
- Produces:
  - `export function canUseWebGL(): boolean` in `src/webgl.ts` — returns false when `document.createElement("canvas").getContext("webgl2")` and `getContext("webgl")` are both null; tests may stub this module
  - `App` reads `window.location.hash`, writes it with `history.pushState` when the visitor picks an exhibit, opens a case, or opens profile, and listens to `hashchange` and `popstate`

- [ ] **Step 1: Write the failing test**

Render `App` with Testing Library. Stub `canUseWebGL` to `false` and mock `Gallery` as a div `data-testid="gallery"` so jsdom does not need WebGL.

Assert the fallback render (stub returns false) shows text `Morning Briefing`, `SpeakWell`, `RepCounter AI`, `Trust Boundary`, and `andrewkarev7@gmail.com`.

A second test stubs `canUseWebGL` to `true`. Set `window.location.hash` to `#/work/repcounter/case`. Render `App`. Assert `RepCounter AI` and `50/60` are on screen, and `data-testid="gallery"` is present. Fire `Escape`. Assert the hash is `#/work/repcounter` (case closed, same exhibit). Click `LET'S TALK`. Assert the hash is `#/profile` and the email is shown. Assert `data-testid="gallery"` is still present (canvas host not unmounted).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/App.test.tsx`  
Expected: FAIL, `App` missing

- [ ] **Step 3: Implement `canUseWebGL`, `Fallback`, `Profile`, and `App`**

`Fallback` is a static dark full-viewport backdrop plus the same `Hud`. `Profile` lists education, three skill groups, recognition, experience, and links. Email is a `mailto:andrewkarev7@gmail.com` link and a button that copies it with `navigator.clipboard.writeText`. Profile panel uses `data-scroll-lock`.

`App` keyboard: ArrowLeft/ArrowUp step `-1`, ArrowRight/ArrowDown step `+1`, Digit1–4 select exhibits, Enter calls open-case only when `route.view === "stage"` and `caseOpen` is false, Escape closes the case if open, otherwise leaves profile if open (hash back to the last stage slug, default `morning-briefing`). Wheel and horizontal touch-swipe listeners call `shouldStepExhibit` before `stepExhibit`. Ignore the event when it returns false. Pass `Gallery`'s `onAnchor` point through to `Hud`.

When `canUseWebGL()` is true, render one `Gallery`. When false, render `Fallback` instead. Both branches still render `Hud`, and the drawer or profile on top.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run`  
Expected: all tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/App.test.tsx src/ui/Profile.tsx src/ui/Fallback.tsx src/webgl.ts
git commit -m "feat: wire portfolio navigation and fallback"
```

Skip unless Andrew asked.

---

### Task 7: README, Pages workflow, and browser check

**Files:**
- Create: `README.md`, `.github/workflows/deploy.yml`
- Modify: HUD/scene files only to fix defects the browser pass finds

**Interfaces:**
- Consumes: the running Vite app
- Produces: a README that states what the site is, the stack, and `npm install`, `npm run dev`, `npm test`, `npm run build`. The workflow builds with `npm ci && npm run build` and deploys `dist` to GitHub Pages on push to `main`.

- [ ] **Step 1: Write README and workflow**

README sections: what it is (one paragraph), the four exhibits by name, stack line, scripts, and a note that hosting is GitHub Pages with hash routes. Do not mention the phone number.

Workflow uses `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`, permissions `contents: read`, `pages: write`, `id-token: write`.

- [ ] **Step 2: Run the automated checks**

Run: `npx vitest run && npx tsc -b --pretty false && npm run build`  
Expected: tests pass, typecheck exits 0, `dist/index.html` exists

- [ ] **Step 3: Browser verification**

Start `npm run dev`. In the browser, at desktop width and again at 390px wide:

- Load `/#/work/morning-briefing`, `/#/work/speakwell`, `/#/work/repcounter`, `/#/work/trust-boundary`, and `/#/profile`
- Open each case study, switch the RepCounter exercise select, switch one Morning Briefing pipeline step, close with Escape
- Confirm the gallery canvas node is the same element before and after opening a case study
- Confirm `LET'S TALK` opens the profile and the email is visible
- Confirm no phone number and no resume download control

Fix any broken interaction or unreadable HUD before finishing. One follow-up pass after fixes, then stop.

- [ ] **Step 4: Commit**

```bash
git add README.md .github/workflows/deploy.yml
git commit -m "docs: describe the portfolio and add Pages deploy"
```

Skip unless Andrew asked. Do not push.
