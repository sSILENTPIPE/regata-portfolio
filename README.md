# Regata: portfolio of Ismael Aish Ghali

An editorial portfolio for local businesses in Mallorca, with quiet nautical details: a liquid compass in the top bar that turns to each chapter's heading (000° / 090° / 180° / 270° / 315°), a course line with waypoints 01–05, faint bathymetric contours, and Flag K by the contact form. The editorial page is the **default**. The 3D cove (sail a dinghy, five buoys, five chapters) is optional and opens from **Cala 3D** in the top bar.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

### Deploy (GitHub Pages)

Every push to `main` runs `.github/workflows/pages.yml`. It runs `npm run build:artifact` (a static export with relative paths, so it works under `/<repo>/`) and publishes `out/` to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**. On a free plan, Pages needs the repository to be public.

URL switch: `?mode=world` opens the 3D cove directly when WebGL is available and reduced motion is off. `#zone-marina` (etc.) glides to a chapter.

---

## 1. Architecture

```
src/
├─ data/profile.ts        ← single source of truth: facts, contact, zones, case studies (NO prose)
├─ config/contactForm.ts  ← where the contact form delivers (public key only, never a secret)
├─ i18n/
│  ├─ es.ts               ← reference dictionary; its shape is the `Dict` type
│  ├─ ca.ts, en.ts        ← full, type-checked against Dict
│  ├─ ar.ts, fr.ts        ← DeepPartial stubs, deep-merged over `en` at runtime (ar = RTL)
│  └─ index.ts            ← getDict / useT / locales / dirOf
├─ lib/motion.ts          ← the one easing curve (0.22, 1, 0.36, 1) and durations, shared with CSS --ease-sail
├─ lib/useReveal.ts       ← IntersectionObserver reveals (.reveal / .reveal-fade), page only
├─ lib/inquiry.ts         ← form validation helpers + the POST to the form service
├─ state/machine.ts       ← reducer state machine + tiny store + per-frame telemetry channel
├─ context/PortfolioStateContext.tsx ← typed selectors + actions: lights, soundAndMotion, drawers, project, section, camera
├─ three/                 ← ILCA / Laser model kit
│  ├─ ilcaGeometry.ts     ← lofted hull, deck with cockpit, lip, NACA foils, rods, gaskets
│  ├─ ilcaTextures.ts     ← procedural PBR CanvasTextures (gelcoat, non-skid, brushed spars, Dacron + decals)
│  └─ ilcaSail.ts         ← sail mesh + camber/twist/flutter/translucency shader, CPU twin, tell-tales
├─ scene/                 ← direct Three.js (no R3F): full control of loop, DPR, disposal
│  ├─ Engine.ts           ← renderer, loop, input, camera, zones, store bridge, dispose()
│  ├─ height.ts           ← pure height field (shared by terrain mesh, collisions, 2D chart)
│  ├─ terrain.ts          ← cove mesh (vertex colours, flat shaded), height texture, instanced pines
│  ├─ shaders.ts          ← water (Gerstner + shallows + shore foam + V-wake), sky, wind streaks, cloth
│  ├─ boat.ts             ← ILCA 7 at 1:1 (spars, foils, rigging, no crew) + autopilot helm + polar-based physics + auto-tacking
│  ├─ world.ts            ← buoys, committee boat, marina, chart hut, lab, signal mast, lighthouse, secret mark
│  ├─ audio.ts            ← procedural Web Audio ambience (no files)
│  └─ quality.ts          ← Low/Med/High presets, device detection, editorial triggers
├─ components/
│  ├─ Experience.tsx      ← root: boot detection, engine lifecycle, global shortcuts, <html lang/dir>
│  ├─ Preloader.tsx       ← compass-bezel instrument preloader
│  ├─ HUD.tsx             ← telemetry (DOM-written, 0 React renders/frame), quality, audio, hints, perf guard
│  ├─ Inspector.tsx       ← zone / case-study panel
│  ├─ ChartDrawer.tsx     ← nautical chart: live boat, zones, logbook ticks, autopilot
│  ├─ EditorialMode.tsx   ← the default page (also kept sr-only in 3D mode for SR + crawlers)
│  ├─ Chapter.tsx         ← chapter strip, bio entry, sailing band, progress line
│  ├─ Instruments.tsx     ← ambient compass, course line, glideTo
│  ├─ ChartArt.tsx        ← contour + compass-rose SVG symbols, backdrops, hero vignette
│  ├─ FlagK.tsx / ContactForm.tsx
│  ├─ ZoneContent.tsx     ← THE content, rendered by both Inspector and Editorial mode
│  ├─ Toasts.tsx, ui.tsx  ← easter-egg toasts, spring HudButton, LocaleSwitcher
│  ├─ chrome/             ← TelemetryBar (top/bottom bars), MallorcaClock, Drawer, Drawers (project/approach/contacts)
│  ├─ work/               ← Marquee, ProjectIndex, ProjectDetail, Showcase (desktop + phone frames)
│  ├─ motion/primitives.tsx ← Roll (dual-layer hover text), Odometer (section counter)
└─ app/
   ├─ layout.tsx, page.tsx, globals.css, icon.svg
   └─ legal/[doc]/page.tsx ← aviso-legal / privacidad / cookies placeholders (SSG)
```

### State machine (`src/state/machine.ts`)

```
loading ──LOADED──▶ intro ──START──▶ explore ⇄ inspecting(zone)
   └──────── FORCE_EDITORIAL (any phase) ────────▶ editorial ──EXIT_EDITORIAL──▶ loading
```

The rest of the state sits alongside the phase and is valid in any phase: `locale`, `quality`, `lights` (`on`/`off`, persisted), `soundAndMotion` (`on`/`off`, defaults to `off` under reduced motion, persisted only once chosen), `activeDrawer` (`none`/`project`/`approach`/`contacts`), `activeProjectId`, `activeSection` (`01`–`05`), `cameraPreset` (`profile`/`deck`/`stern`/`chart`), `chartOpen`, `activeZone`, `visited[]`, `secretFound`, and `autopilot`.

Components read it through `usePortfolio(selector)`, so each one re-renders only when its own slice changes. The Mallorca clock writes its own text node once a second and never re-renders anything else.

Every control is an action. The HUD buttons, the chart entries, the keyboard (`1–5`, `C`, `E`, `M`, `Esc`, Konami), and the 3D picks (buoy, lighthouse) all dispatch to the same reducer. The engine subscribes and reacts to quality, autopilot, audio, and night. It dispatches `ENTER_ZONE`, `OPEN_INSPECTOR`, `SECRET_FOUND` and `TOGGLE_LIGHTS` (lighthouse) back. While a drawer is open the engine ignores helm keys and pointer input.

Per-frame values (KTS, HDG, TWA, FPS, position) go through a separate telemetry channel at 10 Hz. The HUD writes them into DOM nodes directly, so React never re-renders at frame rate.

### Controls

| Input | Action |
|---|---|
| `W`/`↑` · `S`/`↓` | trim / ease the sheet |
| `A D`/`← →` | helm (authority scales with boat speed) |
| click / drag on water | steer to point (touch works the same) |
| click buoy | open if near, else autopilot there |
| `1–5` | autopilot to zone (auto-tacks if the mark is upwind) |
| `E` / `Enter` | open the zone you're in |
| `C` | chart drawer · `M` sound & motion · `Esc` close (drawers restore focus to their trigger; ignored while typing in a field) |
| `← →` or drag / swipe in the project drawer | previous / next project (mirrored in Arabic) |
| `↑ ↓` on the page | scroll within a section; at its edge, glide to the previous / next section |
| no keys held in Cala 3D | the autopilot holds the course (never closer than 48° to the wind), with small helm and sheet corrections |
| Perfil · Cubierta · Popa · Carta pills | camera presets: broadside, over the windward quarter, stern chase, overhead |
| Lights toggle / lighthouse / Konami code | lights off: twilight, moon rim light, deck lantern, bioluminescent wake |
| hidden purple mark south-west of the cove | secret beacon |

### Performance

- **DPR clamp** per preset: 1 / 1.5 / 2. The preset also controls the water tessellation, Gerstner wave count, tree instances (`InstancedMesh.count`), and wind-streak draw range. Quality changes apply live.
- **Frustum culling:** it's on by default. Instanced meshes get a computed bounding sphere. GPU-animated objects (wind, sky) opt out on purpose.
- **Shader warm-up:** `renderer.compileAsync` runs before the first frame, and the preloader follows real progress.
- **Disposal on unmount:** `Engine.dispose()` traverses the scene and frees every geometry, material, and texture, including those in uniforms. It also disposes the renderer, calls `forceContextLoss()`, closes the AudioContext, and removes all listeners. An async-init guard makes it safe under React StrictMode.
- **Perf guard:** if FPS stays under 26 for 5 s, the HUD offers Low quality, then Editorial mode.
- **Context loss:** the app falls back to Editorial mode.
- **Shadows:** one sun shadow map that follows the boat; 512 / 1024 / 2048 by preset, halved on touch devices. The water gets a contact-shadow ellipse instead (its shader doesn't sample shadow maps).
- **Sound & motion off:** sail flutter, tell-tales, flags, the autopilot's course wander and swell yaw, the intro orbit and camera drift ease to a stop over ~1 s; ambience is muted; the marquee, line reveals, hover rolls, odometer, preview wipe, drawer stagger, hero parallax and compass needle all stop.
- **Page motion:** only `transform`, `opacity` and `clip-path` animate, on one curve (`src/lib/motion.ts` = `--ease-sail`): 0.45–0.85 s for controls, 0.9–1.1 s for page reveals and chapter crossfades. The hero's line reveal is a CSS animation that starts at first paint (no wait for hydration); the lights crossfade uses the View Transitions API, or a 0.45 s class-scoped colour transition where it's missing.
- **Code-splitting:** `three` and the engine are loaded with `import()`. First-load JS for `/` is ~204 kB, without Three.js.

---

## 2. Placeholder assets: `.glb` vs procedural

**The whole world is procedural today. There are zero binary assets.** It renders immediately, costs no network, and is fully themeable (night mode, quality). The table shows where real assets would make the biggest difference:

| Slot | Now | Upgrade path |
|---|---|---|
| Dinghy | procedural ILCA 7 at 1:1 in `src/three/` + `boat.ts`: LOA 4.23, LWL 3.81, beam 1.39, draft 0.79, mast 6.46 (lower 2.86, Ø 64 mm), boom 2.74, sail 5.13 / 2.74 / 5.57 m, 7.06 m²; sail number `ESP-219028` on both sides | A measured hull scan as a Draco `.glb` could replace `buildHull()` only (normalise it to these dimensions and the same origin); keep the sail shader, rigging and `Dinghy` API. The sunburst emblem is a generic stand-in, not the class logo. |
| Portrait | chart vignette in the hero | Add `public/portrait.webp` (4:5, about 1000×1250), then set `profile.portrait = { src: "portrait.webp", width, height }`. |
| Restaurante Rafa screenshots | the live home page at 1200×750 and 402×871, in `public/cases/` (taken December 2026) | Retake them when that site changes: `rafa-desktop.webp` (16:10) and `rafa-mobile.webp` (9:19.5). Without `shots`, a case study shows a typographic cover. **Get client permission first.** To add more case studies, extend `caseStudies` and `case.<id>` in each dictionary. |
| Contact form | emails each enquiry through Web3Forms, with a `mailto:` fallback | To change the inbox or use Formspree, edit `src/config/contactForm.ts`. With no key set it composes the message in WhatsApp. Details: [docs/pacing-and-contact-form.md](docs/pacing-and-contact-form.md). |
| Zone landmarks | primitive groups in `world.ts` | Optional low-poly `.glb` kit, one file per landmark. Only worth it if a 3D artist is involved. |
| Terrain | analytic height field | Keep procedural. Collisions, chart drawer and water shallows all read `height.ts`. |
| Audio | procedural Web Audio | Optional 20–30 s looped `.ogg` ambience, still opt-in and muted by default. |
| OG image | none | `app/opengraph-image.tsx` (1200×630), rendered from the editorial hero. |

## 3. Content honesty: to confirm

- No "pending" labels are shown anywhere. Unconfirmed facts are left out of `profile.ts` and the dictionaries.
- Restaurante Rafa scope points ("Diseño y maquetación a medida", "Adaptada a móvil", "Publicada y en uso"): **confirm with Ismael**.
- `labBench.web` and `lab.design / lab.studies` in each dictionary: review the lists.
- Restaurante Rafa year `2025` (`projects` in `profile.ts`): **confirm with Ismael**.
- All five dictionaries are complete. **Arabic (`ar.ts`) needs a native speaker's review; so does the new Catalan and French copy.**
- Legal pages contain **no compliance claims**: no RGPD/LSSI statements, NIF, or registry data. Each section says `[PENDIENTE: texto a redactar y validar por asesor legal]`, except "Datos tratados" on the privacy page, which states what the contact form sends and that it goes through Web3Forms.
- `layout.tsx › metadataBase` comes from `NEXT_PUBLIC_SITE_URL` (the Pages workflow sets it) and falls back to `https://example.com`.

---

## 4. Verification checklist

Checked in this build (headless Chromium, SwiftShader):

- [x] `npm run build` passes (type-check + lint + SSG of `/` and the 3 legal pages)
- [x] 3D flow: preloader → intro → sail (WASD) → `C` chart → `2` autopilot arrives and opens the Marina inspector. No page errors.
- [x] Touch drag-steering on a Pixel 7 viewport
- [x] Editorial page by default; no `<canvas>` mounted until **Cala 3D** is chosen
- [x] WebGL disabled (`--disable-webgl --disable-3d-apis`) → Editorial mode. The "back to 3D" button is hidden.
- [x] `ar` → `<html dir="rtl" lang="ar">`, inspector mirrors to the left, camera framing mirrors
- [x] `?mode=editorial` on iPhone 13 viewport, Catalan
- [x] Redesign: compass headings, course-line glide + focus, form validation, copy buttons, Arabic RTL, 390px with no overflow, 3D from the top bar; zero console errors
- [x] Lighthouse 12 (mobile, simulated slow 4G): **Perf 87 · A11y 100 · Best practices 100 · SEO 100**
- [x] Darkroom & Grid restyle: 33/33 interactive smoke checks, 0px overflow from 390 to 1440px, contrast table and RTL checks. See [docs/darkroom-grid-restyle.md](docs/darkroom-grid-restyle.md). Lighthouse was not re-run after it.
- [x] Pacing and contact form: 35/35 smoke checks, 20/20 form checks against a mocked service, CLS 0, 0px overflow. See [docs/pacing-and-contact-form.md](docs/pacing-and-contact-form.md).

Still to do on real hardware:

- [ ] One real enquiry delivered to the inbox, sent from the live page
- [ ] Lighthouse on `/` (3D) on a real mid-range phone. Headless software GL makes Performance numbers meaningless for WebGL.
- [ ] FPS on a real iPhone/Android at Low and Med. Confirm the perf guard triggers sensibly.
- [ ] Memory: toggle Editorial ⇄ 3D 10× and check that the heap and GPU memory return to baseline (DevTools → Memory) to confirm disposal.
- [ ] VoiceOver / NVDA pass. The sr-only editorial copy should be read in 3D mode.
- [ ] Safari: `backdrop-filter`, Web Audio unlock on first tap
- [ ] Native review of the Arabic and French stubs
- [ ] Legal texts from the advisor; custom domain if wanted
