# isma.page

The personal page of Ismael Aish Ghali. One dark screen: a cloud of 72,423 points that, now and then, gathers into the bay of Pollença at night, lit by its two lighthouses. Scrolling brings one fact at a time, and for each the same points take another form. One line at the top leads out to a cove with a boat in it, to be sailed round five marks.

The design, the approved words and the reasons are in [docs/signal/README.md](docs/signal/README.md); the cove is described in [docs/signal/cove.md](docs/signal/cove.md).

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
```

## Publish

Every push to `main` builds the site and publishes it on GitHub Pages (`.github/workflows/pages.yml`), at https://isma.page. The same build by hand, into `out/`:

```bash
npm run build:artifact
```

The pages link to each other and to their files with relative addresses, so the build works from any folder. `404.html` is the exception: it answers at any depth, so its addresses start at the root of the site. `NEXT_PUBLIC_SITE_URL` says where that is; the workflow sets it, and without it the build assumes `https://isma.page`.

Visitors get the pages through Cloudflare, which changes them on the way: it hides the mail address in the HTML and adds a script that puts it back. If that script does not load, or a browser extension changes the page first, React draws the whole page again. `dress` in `src/state/language.ts` then restores the language and what else was set on `<html>`.

## Change something

| What | Where |
| --- | --- |
| The words | `src/i18n/es.ts`, `ca.ts`, `en.ts`, `ar.ts`, `fr.ts`. A missing line is a type error |
| Name, coordinates, contact, the link to Restaurante Rafa | `src/data/profile.ts` |
| Legal texts | `src/app/legal/[doc]/page.tsx` |
| Colours, sizes, margins | The first lines of `src/app/globals.css` |
| The form and the camera of each part | `src/field/Readings.ts`: `FORM`, then `level` for wide screens and `upright` for tall ones |
| The round: marks, line, what each mark opens | `src/scene/round.ts` |
| How the boat sails; the wind | `src/scene/sailing.ts`; `src/scene/wind.ts` |
| The keys | `src/scene/controls.ts`, `key` in `src/scene/Engine.ts`, and the words for them under `cove` in `src/i18n/` |
| The picture for shared links | `public/preview.jpg`, 1200 × 630 |

## How it is put together

```
src/
├─ app/              the pages: /, /legal/[doc], 404; styles and icon
├─ components/
│  ├─ Boot.tsx       before the first paint: language and direction
│  ├─ Signal.tsx     the page: words, scale, trace, the field behind them, and the way out to the cove
│  ├─ Words.tsx      what a part says; the marks of the cove say the same
│  └─ Cove.tsx       the cove: words, scale, numbers, trace, and the picture behind them
├─ field/            loaded after the first paint, except parts.ts
│  ├─ Field.ts       the points, in Three.js; the shader is in glsl.ts
│  ├─ Readings.ts    what the field shows: form, camera, receiver, bearings, trace, clock
│  ├─ parts.ts       how far the page has been scrolled; lets the words in and out
│  ├─ points.ts      makes the points from the maps
│  ├─ map.ts         reads the maps: bay.png, island.png, bay.json
│  └─ chart.ts       places, distances and bearings; lights.ts has the two light characters
├─ scene/            the cove, loaded when someone wants to sail
│  ├─ Engine.ts      loop, camera, light, what the page is told, and letting everything go
│  ├─ sailing.ts     how the boat sails; wind.ts the gusts, round.ts the marks and the clock
│  ├─ controls.ts    keys, mouse, finger
│  ├─ sea.ts         the water; swell.ts has its waves, for the sea and for the boat
│  ├─ land.ts        the hills, from height.ts; world.ts what stands on them and floats
│  └─ boat.ts        the ILCA 7, on the waves; wake.ts, audio.ts, quality.ts, shaders.ts
├─ three/            the ILCA 7 itself: hull, foils, sail, surfaces
├─ i18n/             the words, in five languages
├─ data/profile.ts   the facts
├─ lib/webgl.ts      can this browser draw?
└─ state/            the chosen language; on the page or out in the cove (afloat.ts)
```

- **The words are plain HTML.** The stylesheet holds them in place, and the scroll only changes their opacity. Without JavaScript they are a list over a still picture. Without WebGL they come and go as usual, over the same still.
- **The language** comes from the address (`/?lang=ca`), then from the last choice, then from the browser. Otherwise it is Spanish. The choice is the only thing the site keeps in the browser.
- **The cove** is `/?mode=world`: the same document, no new page. While it is open the field rests; when it closes, everything it held is let go. Without WebGL there is no way in and nothing is said about it.
- **The maps** are real heights (Copernicus, EU-DEM). `docs/signal/study/bake.py` makes them; copy `bay.png`, `island.png` and `bay.json` to `src/field/` afterwards. The credit is in the legal notice and has to stay.

## Rules for the content

- Only what Ismael has confirmed. What is unconfirmed is left out, without a "pending" label.
- The legal pages claim nothing: every section reads `[PENDIENTE: texto a redactar y validar por asesor legal]` until an adviser has written it. The one exception is what the site stores, given as a technical draft.

## Checked

December 2026, on the built site, in headless Chromium with software rendering:

- The page, with the way out to the cove, against the page before it, at the same moment and pixel by pixel: but for the new line, no farther apart than two pictures of the old page are from each other. On a phone the field sits 10 px lower to make room for the line.
- 97 checks of behaviour on the page: scroll, space bar, scale, keyboard, touch, turning the phone, languages, back button, reduced motion, no WebGL, a lost graphics context, a slow device, maps the browser hides.
- 160 checks of the cove in use: in and out by the link, by its address, with back and forward, and in a hurry; keys, mouse and finger; every mark, hint and view; pauses, another window in front, a hidden tab; sound; reduced motion, no WebGL, no JavaScript, an engine that cannot be loaded, a lost graphics context; ten times out and back with nothing piling up in memory.
- A whole round in real time, steered with the arrow keys from the start to the finish.
- How she sails, by numbers: 120 rounds of the automatic helm in 40 winds, 72 landings on the beach, collisions, gusts.
- The page as Cloudflare hands it out, in three languages: its script at once, late, and missing, and a page changed by an extension.
- Every part in 15 screen sizes and five languages, from 320 × 256 (which is 400% zoom) to 1920 × 1080, and the cove in 13 sizes, from 320 × 568 to 2560 × 1440: no word is cut off or lies on another.
- No violations in axe-core on 20 pages and in 35 moments of the cove. Lighthouse: accessibility, best practices and SEO 100, layout shift 0.
- A first visit downloads 453 kB in all, 189 kB of it before the field. The cove adds 31 kB, for those who go there.

Not checked: Safari, Firefox, a real phone, a real graphics card.

## Still open

- The legal texts, from an adviser.
- Arabic, Catalan and French, read by a native speaker.
- The words of the cove. Most are the original game's, but they are not part of the approved copy.
- The interval between Formentor's four flashes. The field draws 3 s; the published character gives only the 20 s period.

## Earlier versions

Until December 2026 this was a longer page with a contact form, and the cove had solid shapes, day and night. That version is described in [docs/darkroom-grid-restyle.md](docs/darkroom-grid-restyle.md) and [docs/pacing-and-contact-form.md](docs/pacing-and-contact-form.md); its code is in the git history, up to commit `06f7e90`. The boat, her sailing and the place in `src/scene/` and `src/three/` were recovered from there.
