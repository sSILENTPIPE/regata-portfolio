# Regata: portfolio of Ismael Aish Ghali

An interactive regatta portfolio. You sail a dinghy through a stylized Mediterranean cove, and five buoys open five chapters. A scroll-driven **Editorial Chart Mode** carries the same content without WebGL.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

### Deploy (GitHub Pages)

Every push to `main` runs `.github/workflows/pages.yml`. It runs `npm run build:artifact` (a static export with relative paths, so it works under `/<repo>/`) and publishes `out/` to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**. On a free plan, Pages needs the repository to be public.

URL switches: `?mode=editorial` forces the reading mode. `?mode=world` forces 3D, even with reduced motion on, when WebGL is available.

---

## 1. Architecture

```
src/
├─ data/profile.ts        ← single source of truth: facts, contact, zones, case studies (NO prose)
├─ i18n/
│  ├─ es.ts               ← reference dictionary; its shape is the `Dict` type
│  ├─ ca.ts, en.ts        ← full, type-checked against Dict
│  ├─ ar.ts, fr.ts        ← DeepPartial stubs, deep-merged over `en` at runtime (ar = RTL)
│  └─ index.ts            ← getDict / useT / locales / dirOf
├─ state/machine.ts       ← reducer state machine + tiny store + per-frame telemetry channel
├─ scene/                 ← direct Three.js (no R3F): full control of loop, DPR, disposal
│  ├─ Engine.ts           ← renderer, loop, input, camera, zones, store bridge, dispose()
│  ├─ height.ts           ← pure height field (shared by terrain mesh, collisions, 2D chart)
│  ├─ terrain.ts          ← cove mesh (vertex colours, flat shaded), height texture, instanced pines
│  ├─ shaders.ts          ← water (Gerstner + shallows + shore foam + V-wake), sky, wind streaks, cloth
│  ├─ boat.ts             ← procedural dinghy + polar-based sailing physics + auto-tacking
│  ├─ world.ts            ← buoys, committee boat, marina, chart hut, lab, signal mast, lighthouse, secret mark
│  ├─ audio.ts            ← procedural Web Audio ambience (no files)
│  └─ quality.ts          ← Low/Med/High presets, device detection, editorial triggers
├─ components/
│  ├─ Experience.tsx      ← root: boot detection, engine lifecycle, global shortcuts, <html lang/dir>
│  ├─ Preloader.tsx       ← compass-bezel instrument preloader
│  ├─ HUD.tsx             ← telemetry (DOM-written, 0 React renders/frame), quality, audio, hints, perf guard
│  ├─ Inspector.tsx       ← zone / case-study panel
│  ├─ ChartDrawer.tsx     ← nautical chart: live boat, zones, logbook ticks, autopilot
│  ├─ EditorialMode.tsx   ← scroll-driven fallback (also kept sr-only in 3D mode for SR + crawlers)
│  ├─ ZoneContent.tsx     ← THE content, rendered by both Inspector and Editorial mode
│  ├─ Toasts.tsx, ui.tsx  ← easter-egg toasts, spring HudButton, LocaleSwitcher
└─ app/
   ├─ layout.tsx, page.tsx, globals.css, icon.svg
   └─ legal/[doc]/page.tsx ← aviso-legal / privacidad / cookies placeholders (SSG)
```

### State machine (`src/state/machine.ts`)

```
loading ──LOADED──▶ intro ──START──▶ explore ⇄ inspecting(zone)
   └──────── FORCE_EDITORIAL (any phase) ────────▶ editorial ──EXIT_EDITORIAL──▶ loading
```

The rest of the state sits alongside the phase and is valid in any phase: `locale`, `quality`, `audio{enabled,muted}`, `chartOpen`, `activeZone`, `visited[]`, `night`, `secretFound`, and `autopilot`.

Every control is an action. The HUD buttons, the chart entries, the keyboard (`1–5`, `C`, `E`, `M`, `Esc`, Konami), and the 3D picks (buoy, lighthouse) all dispatch to the same reducer. The engine subscribes and reacts to quality, autopilot, audio, and night. It dispatches `ENTER_ZONE`, `OPEN_INSPECTOR`, and `SECRET_FOUND` back.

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
| `C` | chart drawer · `M` sound · `Esc` close |
| click the lighthouse / Konami code | night sailing (bioluminescent wake) |
| hidden purple mark south-west of the cove | secret beacon |

### Performance

- **DPR clamp** per preset: 1 / 1.5 / 2. The preset also controls the water tessellation, Gerstner wave count, tree instances (`InstancedMesh.count`), and wind-streak draw range. Quality changes apply live.
- **Frustum culling:** it's on by default. Instanced meshes get a computed bounding sphere. GPU-animated objects (wind, sky) opt out on purpose.
- **Shader warm-up:** `renderer.compileAsync` runs before the first frame, and the preloader follows real progress.
- **Disposal on unmount:** `Engine.dispose()` traverses the scene and frees every geometry, material, and texture, including those in uniforms. It also disposes the renderer, calls `forceContextLoss()`, closes the AudioContext, and removes all listeners. An async-init guard makes it safe under React StrictMode.
- **Perf guard:** if FPS stays under 26 for 5 s, the HUD offers Low quality, then Editorial mode.
- **Context loss:** the app falls back to Editorial mode.
- **Code-splitting:** `three` and the engine are loaded with `import()`. First-load JS for `/` is ~185 kB, without Three.js.

---

## 2. Placeholder assets: `.glb` vs procedural

**The whole world is procedural today. There are zero binary assets.** It renders immediately, costs no network, and is fully themeable (night mode, quality). The table shows where real assets would make the biggest difference:

| Slot | Now | Upgrade path |
|---|---|---|
| Dinghy hull | lofted `BufferGeometry` in `boat.ts` | A ~30 kB Draco `.glb` (one ILCA/Optimist-style hull, ≤3k tris). Load with `GLTFLoader` + `DRACOLoader` in `Engine.init()` and keep the `Dinghy` group API. Sail stays procedural (flutter shader). |
| Restaurante Rafa visual | gradient placeholder card in `ZoneContent.tsx` | Real screenshot → `public/cases/rafa.webp` (1600×900, ~120 kB) via `next/image`. **Get client permission first.** |
| Zone landmarks | primitive groups in `world.ts` | Optional low-poly `.glb` kit, one file per landmark. Only worth it if a 3D artist is involved. |
| Terrain | analytic height field | Keep procedural. Collisions, chart drawer and water shallows all read `height.ts`. |
| Audio | procedural Web Audio | Optional 20–30 s looped `.ogg` ambience, still opt-in and muted by default. |
| OG image | none | `app/opengraph-image.tsx` (1200×630), rendered from the editorial hero. |

## 3. Content honesty: still pending

- `profile.ts › caseStudies[0].pending`: year, results, and testimonial for Restaurante Rafa render as **"Pendiente de confirmar"** until confirmed.
- `labBench.electronicsProjects` is empty, so the Lab shows a reserved slot. Add real projects only.
- `labBench.web/design/studies`: **review this list**. The web list is the stack this site uses.
- `ar.ts` and `fr.ts` are **stubs**. The Arabic stub needs native review. Untranslated keys fall back to English, and `dir="auto"` keeps punctuation correct inside RTL.
- Legal pages contain **no compliance claims**: no RGPD/LSSI statements, NIF, or registry data. Each section says `[PENDIENTE: texto a redactar y validar por asesor legal]`.
- `layout.tsx › metadataBase` comes from `NEXT_PUBLIC_SITE_URL` (the Pages workflow sets it) and falls back to `https://example.com`.

---

## 4. Verification checklist

Checked in this build (headless Chromium, SwiftShader):

- [x] `npm run build` passes (type-check + lint + SSG of `/` and the 3 legal pages)
- [x] 3D flow: preloader → intro → sail (WASD) → `C` chart → `2` autopilot arrives and opens the Marina inspector. No page errors.
- [x] Touch drag-steering on a Pixel 7 viewport
- [x] `prefers-reduced-motion: reduce` → Editorial mode, no `<canvas>` mounted
- [x] WebGL disabled (`--disable-webgl --disable-3d-apis`) → Editorial mode. The "back to 3D" button is hidden.
- [x] `ar` → `<html dir="rtl" lang="ar">`, inspector mirrors to the left, camera framing mirrors
- [x] `?mode=editorial` on iPhone 13 viewport, Catalan
- [x] Lighthouse 12 on `/?mode=editorial`: **Perf 93 · A11y 100 · Best practices 100 · SEO 100**

Still to do on real hardware:

- [ ] Lighthouse on `/` (3D) on a real mid-range phone. Headless software GL makes Performance numbers meaningless for WebGL.
- [ ] FPS on a real iPhone/Android at Low and Med. Confirm the perf guard triggers sensibly.
- [ ] Memory: toggle Editorial ⇄ 3D 10× and check that the heap and GPU memory return to baseline (DevTools → Memory) to confirm disposal.
- [ ] VoiceOver / NVDA pass. The sr-only editorial copy should be read in 3D mode.
- [ ] Safari: `backdrop-filter`, Web Audio unlock on first tap
- [ ] Native review of the Arabic and French stubs
- [ ] Legal texts from the advisor; custom domain if wanted
