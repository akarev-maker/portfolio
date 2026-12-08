# Andrew Karev

A portfolio for applied AI and security work. Four exhibits sit in a dark gallery. Each one is a particle sculpture you can move through, then open as a case study. Profile is the dossier and the way to get in touch.

The exhibits are Morning Briefing, SpeakWell, RepCounter AI, and Trust Boundary.

Stack: React, TypeScript, Vite, React Three Fiber, Three.js, Tailwind CSS, and Framer Motion. The site is static. Routes live in the URL hash, so GitHub Pages can host it without a server rewrite.

## Scripts

```sh
npm install
npm run dev
npm test
npm run build
```

`npm run dev` serves the gallery locally. `npm run build` writes `dist/`. Pushing `main` runs the GitHub Actions workflow, which builds that folder and deploys it to GitHub Pages.
