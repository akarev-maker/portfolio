# Andrew Karev — Interactive 3D Portfolio Design Spec

**Date:** 2026-12-08  
**Owner:** Andrew Karev  
**Status:** Approved 2026-12-08

---

## 1. Intent & Why

Build a personal portfolio web application for **Andrew Karev** (B.S. Computer Engineering, University of Massachusetts Amherst, Expected May 2029, GPA 3.88 / 4.00) centered on **Applied AI & Cybersecurity**.

- **Primary audience:** Recruiters, hiring managers, and coffee-chat contacts.
- **Core goal:** Create an immediate, memorable *"wow, this person actually builds cool things"* first impression—allowing visitors to explore Andrew's flagship projects, security research, and background interactively rather than reading a flat wall of resume text.
- **Visual inspiration:** User-provided reference (`/Users/andrewkarev/.cursor/projects/Users-andrewkarev-Portfolio/assets/IMG_6531-3a915377-7774-4b91-87f6-a30daf57006a.jpg`) — a moody, architectural dark gallery space where a monolithic black plinth stands beneath a recessed luminous light canopy with descending optical filaments. Floating above the plinth is a high-density 3D particle sculpture anchored by a crisp geometric HUD callout line (`CATEGORY | YEAR`, uppercase title, `→ READ THE CASE STUDY`), minimal top-left `[ SITE ]` / `[ WORK ]` navigation, top-right positioning + contact CTA, and bottom telemetry (`U / V` coordinates + local clock).

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Continuous 3D Architectural Gallery:** A single persistent WebGL scene with a dark gallery room, subtle architectural framing and warm accent wall grazing, a monolithic dark plinth with subtle floor reflection, an overhead luminous ceiling grid with vertical optical filaments, and a custom GPU particle system (~30,000 particles on desktop, scaled smoothly on mobile) that morphs fluidly between four bespoke 3D sculptures as the visitor navigates.
2. **Four Centerpiece Exhibits on the Podium:**
   - **01 — Morning Briefing** (`APPLIED AI · PIPELINE · 2026`)
     - *Sculpture:* 19 converging orbital/filament signal streams collapsing into a dense, ranked crystalline core.
     - *Substance:* Daily GitHub Actions newsletter aggregating 19 sources across AI/ML, Hugging Face Daily Papers, cybersecurity, MLH/Devpost hackathons, and CTFtime. TF-IDF cosine similarity (0.25 threshold) + union-find deduplication, coverage-based ranking, CISA KEV & PoC-in-GitHub CVE enrichment, 128/133 scheduled runs delivered (5 misses traced to stalled model calls → 90s timeouts, 3-model Gemini fallback chain, deterministic coverage fallback, silent-zero source reporting), strict security hardening (ID-only Gemini selection, double-cleaned untrusted input, `http`/`https` allowlist catching `java\tscript:`, HTML escaping), 92 offline mocked `pytest` tests.
     - *Links:* `https://github.com/akarev-maker/Morning-Briefing`
   - **02 — SpeakWell** (`APPLIED AI · VOICE · 2025–2026`)
     - *Sculpture:* Resonant 3D harmonic voice orb encircled by gently modulated acoustic wave rings.
     - *Substance:* Local voice-based mock interview simulator (FastAPI, SQLite, JavaScript, Gemini API) supporting Coding (45m), System Design (45m), Behavioral (30m), and Resume Deep Dive (30m) across SWE, AI/ML, and Cybersecurity tracks. Server-owned interview director enforces phases, timing, English-only validation, and forward-only transitions. Multi-model routing (Argon for planning/grading, Flash for turns, Flash-Lite for small talk) + 4,000-token prompt cache reduced estimated 45-min cost from ~$1.60 to ~$0.40–$0.70 with a hard $10/month budget cap. Grading verifies every feedback quote against the verbatim transcript with clickable timestamp playback; audio privacy via `store=false`, in-memory server handling, and `127.0.0.1` cross-site rejection.
     - *Links:* `https://github.com/akarev-maker/SpeakWell`
   - **03 — RepCounter AI** (`COMPUTER VISION · WEB · 2026`)
     - *Sculpture:* Articulated 3D upper-body pose skeleton & volumetric joint lattice animated through a smooth, rhythmic rep cycle with highlighted landmark nodes.
     - *Substance:* Privacy-first in-browser exercise rep counter (TypeScript, React, MediaPipe Pose Landmarker at 15 fps, Vitest) keeping all video 100% on-device. Median-smoothed joint angles + 3-state machine with hysteresis and confidence filtering across 5 exercises (curls w/ per-arm uneven-set detection, squats w/ camera-invariant hip-drop % & standing-height lock, lateral raise, shoulder press, pull-up). Exact rep-count match on 50/60 shoulder press sets and 43/56 lateral raise sets in MM-Fit, plus RepCount-A evaluation. 107 unit tests, lint, and build gate GitHub Pages deployments with least-privilege publishing permissions.
     - *Links:* Live demo `https://repcounterai.com/`, Repo `https://github.com/akarev-maker/RepCounter`
   - **04 — Trust Boundary** (`OFFENSIVE SECURITY · RESEARCH · 2026`)
     - *Sculpture:* A precision geodesic relay/vault lattice with a fractured trust-boundary seam pierced by directional attack vectors (contrasting cool-silver defensive structure with restrained crimson/amber breach particles).
     - *Substance:* Highlights both flagship security credentials:
       - **U.S. Department of Defense Vulnerability Disclosure Program (HackerOne, 2026):** Public recognition from the DoD for responsibly reporting a security vulnerability (`https://hackerone.com/akarevsec`).
       - **"The $25 Million Trust Boundary" (Medium, July 2026):** Technical postmortem of the Peraire-Bueno MEV-Boost relay exploit reconstructed from 18 primary sources (federal indictment + vendor relay postmortem). Identified commit-reveal ordering violation, fail-open payload disclosure on malformed input, and Sybil validator positioning; scored the relay flaw at CVSS 8.2, analyzed why standard severity metrics mis-price business-logic bugs, and published 5 practitioner takeaways on trust-boundary & input-handling testing.
     - *Links:* Medium post `https://medium.com/@akarev7/the-25-million-trust-boundary-a-technical-post-mortem-of-the-peraire-bueno-mev-boost-exploit-e3ee3e41fe95`, HackerOne `https://hackerone.com/akarevsec`
3. **Interactive Case Studies (Not Walls of Text):** Clicking `→ READ THE CASE STUDY` (or pressing `Enter`) smoothly opens a slide-over / full-height case study drawer while the 3D scene stays mounted and gently dims/recedes behind it. Each case study includes:
   - Verified metrics strip (real numbers only)
   - Concise engineering narrative (Problem, Architecture, Security & Reliability)
   - One bespoke, lightweight interactive visual diagram/stepper tailored to the exhibit:
     - *Morning Briefing:* Clickable 5-stage pipeline inspector showing failure isolation & hardening gates.
     - *SpeakWell:* Interactive interview-turn & multi-model cost-routing inspector comparing baseline vs. turn-based cached architecture.
     - *RepCounter AI:* Interactive 3-state hysteresis diagram (Extension → Flexion → Rep Counted) with exercise threshold selector (Curl, Squat, Lateral Raise, Shoulder Press, Pull-up).
     - *Trust Boundary:* Interactive 4-stage MEV-Boost exploit chain breakdown (Commit-Reveal Promise → Sybil Positioning → Malformed Header Fail-Open → $25M Reorder) + DoD VDP recognition callout.
   - Direct outbound links (GitHub, Live Demo, Medium, HackerOne).
4. **Interactive Profile & Contact View (`PROFILE`):** Toggled from the top-left `[ SITE ]` nav (or hash `#/profile`). Presents a scannable, recruiter-friendly dossier over the ambient gallery:
   - Positioning summary & Education (UMass Amherst, B.S. Computer Engineering, Expected May 2029, GPA 3.88 / 4.00)
   - Security Recognition & Training (U.S. DoD VDP, MEV-Boost write-up, HTB Academy CWES 20-module path & CJCA track, UMass Cybersecurity Club SQLi workshop for 12 members & 5+ CTFs)
   - Technical Skills grouped by domain (Applied AI / LLM, Offensive & Defensive Security, Languages & Delivery)
   - Leadership & Work Experience (UMass Cybersecurity Club, Carleton-Willard Village Lead Server leading 8 servers)
   - Direct Contact & Links: `andrewkarev7@gmail.com` (one-click copy + `mailto:`), GitHub, LinkedIn (`https://linkedin.com/in/andrew-karev1`), HackerOne, Medium. No resume PDF on the public site.
5. **Effortless Navigation & Telemetry:**
   - Scroll wheel (debounced/inertial exhibit stepping), left `[ WORK ]` rail click, stage chevrons (`«` / `»`), keyboard (`←`/`→`, `↑`/`↓`, `1`–`4`, `Enter` to open case study, `Esc` to close), and horizontal touch swipe on mobile.
   - 3D-projected geometric elbow callout line anchored dynamically to the active sculpture's world bounding region, keeping the HUD synced during camera parallax.
   - Bottom telemetry bar with real-time normalized cursor coordinates (`U 0.xxx · V 0.xxx`), exhibit counter (`01 / 04`), and live Eastern Time clock (`HH:MM:SS EST · BEDFORD, MA`).
   - Top-right HUD: `APPLIED AI & SECURITY · UMASS '29`, a contact line such as `LET'S TALK` / `CONTACT ME` that opens the Profile contact block (or `mailto:andrewkarev7@gmail.com`), and no resume download.
   - Hash-based URL state (`#/`, `#/work/morning-briefing`, `#/work/speakwell`, `#/work/repcounter`, `#/work/trust-boundary`, `#/profile`) so coffee-chat or recruiter deep links work directly on GitHub Pages with zero 404s.

### Non-Goals
- No backend server, database, analytics SaaS, or contact form submission API.
- No blog/CMS engine or additional placeholder projects beyond the four exhibits.
- No auto-playing background music or sound effects.

### Anti-Goals (Failure Conditions)
- Generic neon-cyan/purple "AI startup template" aesthetics or noisy floating dots without architectural lighting, depth, or restraint.
- Dropping WebGL context or re-mounting the canvas when opening case studies or switching to Profile.
- Unreadable HUD typography over bright particles, or hiding recruiter essentials (links, email, real project outcomes) behind frustrating interactions.
- Sluggish performance on laptops/mobile or broken experience when WebGL is unavailable or `prefers-reduced-motion` is set.

---

## 3. Constraints

- **Hosting:** Static build deployed to **GitHub Pages** via GitHub Actions (`.github/workflows/deploy.yml`). Must use `base: './'` (or env-driven base) and hash URL state so it works identically whether hosted at `akarev-maker.github.io/<repo>/` or a custom domain.
- **Data Integrity:** Strictly verified metrics, technologies, and URLs from Andrew's Dec 2026 Security resume, Sep 2026 SWE resume, and local repos. No fabricated stats or contact info.
- **Performance:** Target 60fps on desktop with ~25,000–30,000 GPU-morphed particles; scale down smoothly to ~10,000–14,000 on mobile/low-power viewports; clamp DPR to `[1, 2]`; code-split Three.js / R3F cleanly.
- **Accessibility & Fallbacks:** Respect `prefers-reduced-motion` (calm idle drift, instantaneous/fade transitions), provide full keyboard accessibility and ARIA labels for all HUD controls and drawers, and render a graceful non-WebGL architectural fallback if WebGL context creation fails.
- **Craft & Verification:** Use the Impeccable design workflow for visual system & craft quality, and run real headless browser verification (desktop + mobile screenshots across all 4 exhibits, case studies, and profile) before marking complete.

---

## 4. Approaches Considered

### Approach 1 — React + TypeScript + Vite + React Three Fiber (Three.js + Custom GLSL Shaders) + Tailwind CSS + Framer Motion *(Chosen)*
- **How it works:** Persistent WebGL 3D gallery stage powered by `@react-three/fiber` + Three.js, custom vertex/fragment GLSL morph shaders interpolating particle positions/colors/sizes smoothly between 4 procedural 3D point-cloud geometries on the GPU, physical-feeling dark room + plinth + overhead light canopy, and a crisp React/Tailwind/Framer Motion HUD + interactive case study drawer + Profile view.
- **Tradeoffs:** Higher upfront graphics/shader engineering and careful mobile/fallback tuning, slightly larger bundle due to Three.js—in exchange for authentic 3D gallery depth, smooth cursor parallax, lighting atmosphere, and genuine "wow" factor matching the reference image.
- **Why chosen:** Only approach that authentically delivers the physical 3D gallery aesthetic of the reference while staying pure static HTML/JS/CSS for effortless GitHub Pages hosting.

### Approach 2 — React + TypeScript + Vite + 2D HTML5 Canvas + CSS Backdrop *(Rejected)*
- **Tradeoffs:** Tiny bundle and zero WebGL risk, but loses genuine 3D camera parallax, plinth reflection, and light canopy depth; risks feeling like a flat particle demo rather than an architectural exhibition.

### Approach 3 — Next.js App Router + React Three Fiber + MDX *(Rejected)*
- **Tradeoffs:** Better suited for a multi-page content blog/CMS, but adds SSR/routing overhead unnecessary for a focused 4-exhibit static GitHub Pages showcase and complicates keeping the WebGL canvas mounted across route transitions.

---

## 4.1 Decisions locked with Andrew (2026-12-08)

- **Resume:** No resume PDF on the public site.
- **Top-right HUD:** `APPLIED AI & SECURITY · UMASS '29`, plus a contact CTA (`LET'S TALK` / `CONTACT ME`). No availability window (no "open to summer 2027" line).
- **Clock city:** `BEDFORD, MA`.
- **Medium:** Direct post URL  
  `https://medium.com/@akarev7/the-25-million-trust-boundary-a-technical-post-mortem-of-the-peraire-bueno-mev-boost-exploit-e3ee3e41fe95`
- **Deep links:** `#/work/<slug>` focuses that sculpture on the stage. Opening the case study pushes `#/work/<slug>/case`. Browser Back closes the case study and returns to the focused exhibit. `#/` is the first exhibit focused, drawer closed. `#/profile` is the profile view.
- **Builder-filled facts** (from local repos and resumes, not invented): RepCounter joint thresholds, SpeakWell model routing and cost figures, Morning Briefing pipeline stages, MEV-Boost four-stage chain and five practitioner takeaways, and the Profile skills/experience lists already captured in Section 2.

---

## 5. Architecture & Decided Parts

### Tech Stack
- **Build & Core:** Vite, React 18+, TypeScript (strict mode)
- **3D & Shaders:** `three`, `@react-three/fiber`, `@react-three/drei` (minimal cherry-picked helpers such as `MeshReflectorMaterial` or custom subtle floor reflection, camera rig, and `useFrame`), custom GLSL `ShaderMaterial` for GPU particle morphing + subtle glow falloff
- **UI & Motion:** Tailwind CSS, Framer Motion (HUD transitions, case study drawer, interactive steppers, Profile view), `lucide-react` (minimal technical icons)
- **Testing & CI:** Vitest + Testing Library (unit tests for sculpture geometry generators, navigation state machine, URL hash routing, and case-study data integrity), ESLint, TypeScript typecheck, GitHub Actions Pages deploy workflow

### Scene Composition (Gallery World)
- **Room:** Dark matte architectural gallery backdrop (`#07080a` to `#111317`) with vertical ribbed/mullion window silhouette on the left, subtle warm architectural sconce glow on the back-right wall (referencing the warm tungsten contrast against cool silver-white particles in the reference image), and a dark reflective floor plane.
- **Plinth:** Wide low monolithic charcoal/obsidian pedestal centered at floor level, subtly catching rim light from above.
- **Overhead Canopy:** Recessed dark square light fixture suspended above the sculpture with a matrix of pinpoint light emitters and slender vertical luminous filaments descending toward the sculpture.
- **Particle Sculpture:** Single GPU `BufferGeometry` containing precomputed target position & color attribute buffers (or paired current/target buffers swapped on transition) for all 4 exhibits, interpolated smoothly in the vertex shader via a cubic-eased `uMorph` uniform + curl/simplex micro-turbulence during transition so particles scatter slightly and coalesce into the next sculpture.
- **Camera Rig:** Subtle pointer-driven orbital parallax (`lerp` smoothed), slightly shifting lateral framing when a case study drawer opens so the sculpture remains artistically visible on the left half of the viewport on desktop.

### Content & Data Layer
- Centralized typed content module (`src/data/portfolio.ts`) holding all verified facts, metrics, interactive diagram steps, links, and Profile information so content updates require editing one clean TypeScript file.

### Parts Left to the Builder
- Exact procedural math for generating the 4 point-cloud sculptures (while honoring the visual concepts specified in Section 2).
- Final color palette tokens, font pairing, spacing scale, and HUD hairline details (guided by the Impeccable design workflow and reference image).
- Exact GLSL shader blending curves, bloom/glow tuning, and floor reflection implementation for optimal 60fps performance.
- Internal component directory layout and modularization.
