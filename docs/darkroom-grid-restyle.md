# Darkroom & Grid restyle

> Describes an earlier version of the site. In December 2026 it gave way to [Signal](signal/README.md).

A visual pass on the editorial page only: tokens, static typography, grids, rules, the footer, metadata strips and a grain overlay. No handler, state transition, DOM id, `data-*` contract, `aria-controls` or form field changed. All the CSS is in `src/app/globals.css`, in the "DARKROOM & GRID" block and the token blocks at the top.

## 1. Change plan

### Tokens (`globals.css`)

| Token | Lights on (default, darkroom) | Lights off (red-light watch) |
| --- | --- | --- |
| `--bg-paper` / `--bg-chart` | `#070707` / `#101010` | `#0A0605` / `#140B09` |
| `--ink` / `--ink-muted` | `#F2F2ED` / `#8E8E88` | `#F0D8D2` / `#B48F88` |
| `--rule` / `--rule-strong` (new) | `rgb(242 242 237 / .2)` / `/ .42` | red `/ .26` / rose `/ .44` |
| `--signal-kilo` / `--signal-cobalt` (new) | `#D91E18` / `#1E5EFF` | `#FF3B2F` / `#FF8A7A` |
| `--kilo-ink` / `--cobalt-ink` (text-safe) | `#FF4136` / `#6B93FF` | `#FF5A4C` / `#FF8A7A` |

- `color-scheme: dark !important` on both, so native controls and scrollbars stay dark. It overrides the inline value the state bridge writes; the bridge logic is unchanged.
- `prefers-contrast: more` makes rules stronger, makes muted ink brighter, and turns off the grid and grain.
- Fonts: Newsreader becomes **Inter Tight** (display), and JetBrains Mono stays (mono). Noto Naskh Arabic is removed; IBM Plex Sans Arabic (already loaded, not preloaded) now covers Arabic display text and is the mono fallback in RTL.
- `.font-display` sets weight 500 and −0.012em tracking. RTL resets tracking to 0.

### New utility classes (all decorative, all `pointer-events: none` where they overlay)

| Class | What it does |
| --- | --- |
| `.ed-grain` | Fixed SVG-noise layer, opacity `var(--grain-opacity)` = 0.05, z 45 (below the top and bottom bars, above content). It is animated only under `[data-motion="on"]` and not under `prefers-reduced-motion`. Hidden in forced-colors. It is not rendered in Cala 3D. |
| `.ed-columns` | 4-column (≥768px) and 12-column (≥1024px) background guides on `<main>`. |
| `.ed-section` | Registration crosses on each section's bottom rule. |
| `.caps` | Uppercase mono label with 0.1em tracking. RTL and `:lang(ar)` reset it. |
| `.ed-token` | Boxed 1px mono token (BOM tags, deliverables). In RTL it gets the Arabic font, no caps and no tracking. |
| `.ed-plate` | Graduated neatline bands on the chart vignette. |
| `.ed-scanlines` | 1px/3px scanlines inside the vignette at 3.5%. |
| `.ed-frame` | 1px `--rule-strong` frame with red corner crosses around the contact form. |
| `.ed-live` | 5px red square before the live clock. It blinks only when motion is on. |

### Components (markup and classes only)

| File | Touched | Left as is |
| --- | --- | --- |
| `app/layout.tsx` | Font imports, `themeColor` `#070707` | BOOT script |
| `context/PortfolioStateContext.tsx` | **Two hex literals** in the theme-color meta (`#070707` / `#0A0605`) | All logic |
| `EditorialMode.tsx` | `.ed-grain`, `.ed-columns`, `.ed-section`, the ruled lead paragraph, the footer colophon (wordmark + 4-cell grid: ©, legal nav, live clock, coordinates) | Mode switch, legal `<nav>` and its links, `MallorcaClock` logic |
| `ZoneContent.tsx` | `ChapterHeader` (`[0N]` kicker, hairline, heading readout), hero type scale and ruled subtitle, Bitácora cells, Workflow 4-cell grid (big numerals, deliverable tokens), Lab BOM (`BomHead`/`BomRow`, A1–B4 designators, `.ed-token` strip, cobalt note), Contact row labels, language chips, `.ed-frame` wrapper | Hero CTAs, the copy, tel, mailto and WhatsApp actions, `ContactForm`, `data-chapter-heading` + `tabIndex` |
| `ChartArt.tsx` | Vignette frame, plate, scanlines, mono caption | Refs, parallax |
| `work/Showcase.tsx` | Square browser chrome, 1px frames, caps url caption | — |
| `work/ProjectIndex.tsx` | `caps` on the aria-hidden column header | Rows, `data-project`, drawer wiring |
| `chrome/TelemetryBar.tsx` | `ed-live` class on the clock | Everything else |
| `#chart-drawer canvas + svg text` (CSS) | Label fill `#070707` on the light 3D chart canvas | — |

**Not touched:** `state/machine.ts`, the i18n dictionaries, `profile.ts`, the 3D scene, HUD, Inspector, Preloader, drawers, toasts, `ContactForm`, `Marquee`, `ProjectDetail`, and Instruments (course line, compass). Interactive pills (mode switch, form chips, HUD) keep their radius, as scoped.

## 2. Verification checklist

Run against `next build` + `next start` with headless Chromium and SwiftShader.

### Build
- [x] `tsc --noEmit` and `next build` pass. `/` is 94.5 kB, first load 197 kB (was 93.7 / 197).

### Contrast (WCAG, computed)
| Pair | Lights on | Lights off |
| --- | --- | --- |
| Ink on ground | 17.94 | 14.85 |
| Muted on ground / chart | 6.12 / 5.78 | 6.94 / 6.68 |
| Red text (`--kilo-ink`) | 5.81 | 6.55 (6.30 on chart) |
| Cobalt text (`--cobalt-ink`) | 6.95 | 8.81 |
| Form borders (`--rule-strong`, needs ≥ 3:1) | 3.72 | 3.45 |
| `--signal-kilo` / `--signal-cobalt` (marks and large text only) | 3.98 / 3.93 | — |
| `--rule` hairlines (decorative) | 1.67 | 1.41 |

### Motion
- [x] The grain and the live-clock blink animate only with `data-motion="on"`.
- [x] Motion toggle off: `.ed-grain` animation is `none`.
- [x] `prefers-reduced-motion: reduce`: `data-motion="off"`, grain static.

### RTL / Arabic
- [x] `عربي` sets `<html lang="ar" dir="rtl">`. Layout mirrors via logical properties.
- [x] Arabic is never letter-spaced or uppercased. Tokens join correctly in the Arabic font.
- [x] Masked headings use 1.22 leading in RTL, so nothing clips.
- [x] Numerals, coordinates and tokens keep `dir="ltr"` islands.

### Overflow (0px horizontal)
- [x] 1440 ES, 1440 night, 1440 AR, 390 ES, 900 FR, iPhone 13.

### Interactive smoke (33/33 pass)
- [x] Grain has `pointer-events: none`; the hero CTA is the top hit target.
- [x] Mallorca clocks tick in the header and footer.
- [x] Hero CTAs glide to 05 and 02. A course-line waypoint glides to 03 and the counter updates.
- [x] Project row opens the drawer, which links to `https://rafarestaurante.com`. Esc closes it and focus returns to the row.
- [x] Marquee holds on hover.
- [x] Top bar Enfoque and Contacto open their drawers; Esc closes them.
- [x] Copy email shows "Copiado" and fills the clipboard. WhatsApp, tel and mailto hrefs are intact.
- [x] Form: an empty submit marks 3 fields invalid and focuses the first. The type chip toggles `aria-pressed`. A valid submit opens `wa.me/34692577335?text=…` with the composed text.
- [x] Lights toggle sets `data-lights="off"`, the night ground and theme-color `#0A0605`. Motion toggle sets `data-motion="off"`.
- [x] Languages ES, CA, EN, FR, AR set `lang` and `dir` correctly.
- [x] Cala 3D mounts one `<canvas>` with no grain over it. "Volver a la carta" disposes it and restores the editorial page.
- [x] No console or page errors.

### Still to check on real hardware
- [ ] Safari and iOS: grain repaint cost with motion on, and the drawer `backdrop-blur` over the grain.
- [ ] VoiceOver and NVDA pass of the new chapter kicker and the colophon. The decorative parts are `aria-hidden`.
