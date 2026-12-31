# Garv — 3D Portfolio

A personal portfolio with a full-screen interactive 3D desk scene, built with
**Vite + React**, **React Three Fiber** (three.js), **drei**, **GSAP** and **Tailwind CSS**.

**Live site:** https://garv-portfolio-3d.vercel.app

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install      # download the libraries (only needed once)
npm run dev      # start the dev server → open http://localhost:5173
```

Other commands:

```bash
npm run build    # make the production version in /dist
npm run preview  # test the production version locally
```

## Deploy to Vercel

**Option A: through GitHub (recommended)**
1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel detects Vite automatically (build command `npm run build`, output folder `dist`). Click **Deploy**.
4. Every time you push to GitHub, Vercel redeploys the site.

**Option B: from the terminal**
```bash
npm i -g vercel
vercel           # follow the prompts; use `vercel --prod` for the live URL
```

## Folder structure

```
src/
  App.jsx              page layout: loader, 3D background, navbar, sections
  components/          reusable UI (Navbar, Loader, Footer, Cursor, Icon,
                       ProjectCard = tilt card, ProjectModal = detail view)
  sections/            page sections: Hero, About, Projects, Services, Contact
  three/               everything 3D
    Scene.jsx          the <Canvas>, puts all 3D parts together
    DeskSetup.jsx      desk, monitor, laptop, keyboard, controller, mug, plant
    FloatingSymbols.jsx glowing </> { } symbols
    Starfield.jsx      stars + glowing dust
    CameraRig.jsx      mouse parallax + scroll-driven camera path
    Effects.jsx        bloom glow (desktop only)
    Lights.jsx, colors.js, textures.js
  data/
    site.js            your name, links, section list  ← edit this
    projects.js        your projects as an array      ← add projects here
    skills.js          skills grid + "currently learning"
    services.js        the three service cards
  hooks/               useQuality (phone vs desktop), usePrefersReducedMotion, useReveal (scroll animations)
  lib/                 small helpers (loading progress, WebGL check)
```

## Things to fill in

- `src/data/site.js`: email, GitHub, LinkedIn, Instagram and YouTube URLs (marked `TODO`).
- `src/data/projects.js`: code links and screenshots (put images in `public/projects/`).

## Make the contact form send emails (Formspree, free)

1. Sign up at [formspree.io](https://formspree.io) and create a new form.
2. Copy the form ID: the last part of the form URL, e.g. `https://formspree.io/f/xayzabcd` → `xayzabcd`.
3. Paste it into `formspreeId` in `src/data/site.js`.

Until you do this, the Send button opens the visitor's email app with the message filled in,
so the form never silently fails.

## Adding a project

Open `src/data/projects.js`, copy one of the `{ ... }` blocks, and change the text.
To add a screenshot, put the image in `public/projects/` and set `image: '/projects/your-file.png'`.

## Changing the look

- **Dark / light theme**: the sun/moon button in the navbar switches theme, and the
  visitor's choice is remembered. Dark is the default.
- **Page colours (both themes)**: the `--c-...` variables at the top of `src/index.css`.
  Use classes like `text-fg`, `text-fg-muted`, `bg-surface`, `text-accent` in components;
  never hard-code `text-white` etc., or that element won't change with the theme.
- **3D scene colours per theme**: `SCENE_THEMES` in `src/three/colors.js`
  (sky, floor, stars, floating symbols). `ACCENT` there is the glowing cyan of the desk.
- **Camera stops per section**: `DESKTOP_STOPS` in `src/three/CameraRig.jsx`.

## Performance notes

- The 3D code is lazy-loaded in its own file, so the page text appears first.
- Phones and weaker devices (`src/hooks/useQuality.js`) get fewer stars and particles,
  lower resolution and **no** bloom. If the frame rate drops, the scene switches to low quality by itself.
- With "reduce motion" turned on in the OS, floating, parallax and intro animations are switched off.
- All 3D objects are built from code (no model files to download).
- A plain-HTML loading screen in `index.html` paints instantly, before any JavaScript runs.
- Fonts are self-hosted with `@fontsource` (no Google Fonts request).
- GSAP is loaded on demand, and the 3D code starts downloading only after the page text has painted.
- Shaders are compiled in the background (`compileAsync` in `src/three/Scene.jsx`), so the page
  doesn't freeze while the 3D scene starts.

Last Lighthouse run (production build, local): **mobile 87–97, desktop 91–99**,
accessibility / best practices / SEO 100. To check it yourself: `npm run build`,
`npm run preview`, then run Lighthouse in Chrome DevTools on http://localhost:4173.
