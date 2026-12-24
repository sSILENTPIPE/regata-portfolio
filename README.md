# isma.page

The personal page of Ismael Aish Ghali: an introduction, not an offer. It opens on the name, as wide as the screen. Points come out of its letters, 30,000 on a phone and up to 190,000 on a large screen, and form the bay of Pollença at night, lit by its two lighthouses. Scrolling brings one fact at a time, and for each the same points take another form. One line at the top leads out to a cove with a boat in it, to be sailed round five marks.

The design, the approved words and the reasons are in [docs/signal/README.md](docs/signal/README.md); the cove is described in [docs/signal/cove.md](docs/signal/cove.md). How the points are drawn, how many of them on which device, and what that costs is in [docs/signal/rendering.md](docs/signal/rendering.md).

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
| The name as it is drawn | `docs/signal/letters.py`, which writes `src/data/letters.ts` |
| Legal texts | `src/app/legal/[doc]/page.tsx` |
| Colours, sizes, margins | The first lines of `src/app/globals.css` |
| The form and the camera of each part | `src/field/Readings.ts`: `FORM`, then `level` for wide screens and `upright` for tall ones |
| How much each kind of device draws | `LEVELS` in `src/field/Field.ts` for the page, `src/scene/quality.ts` for the cove; which device gets what, and its limits for pixels and speed, in `src/lib/tier.ts` |
| The round: marks, line, what each mark opens | `src/scene/round.ts` |
| How the boat sails; the wind | `src/scene/sailing.ts`; `src/scene/wind.ts` |
| The keys | `src/scene/controls.ts`, `key` in `src/scene/Engine.ts`, and the words for them under `cove` in `src/i18n/` |
| The four buttons for two thumbs | `HANDS` in `src/components/Cove.tsx`, `hold` under `cove` in `src/i18n/` |
| The pictures of the first screen: for shared links, and for browsers that cannot draw the field | `public/preview.jpg`, 1200 × 630; `still-wide.webp` and `still-tall.webp` in `src/field/`. They are pictures, so a new name or view needs new ones |

## How it is put together

```
src/
├─ app/              the pages: /, /legal/[doc], 404; styles and icon
├─ components/
│  ├─ Boot.tsx       before the first paint: language and direction
│  ├─ Signal.tsx     the page: words, scale, trace, the field behind them, and the way out to the cove
│  ├─ Name.tsx       the name, drawn: across the first screen, and in small as the way back to it
│  ├─ Words.tsx      what a part says; the marks of the cove say the same
│  └─ Cove.tsx       the cove: words, scale, numbers, trace, and the picture behind them
├─ field/            loaded after the first paint, except parts.ts
│  ├─ Field.ts       the points, in Three.js; the shader is in glsl.ts, the dot in dot.ts, the glow in glow.ts
│  ├─ Readings.ts    what the field shows: form, camera, receiver, bearings, trace, clock
│  ├─ parts.ts       how far the page has been scrolled; lets the words in and out
│  ├─ points.ts      makes the points from the maps; letters.ts gives each a place in the name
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
├─ data/             profile.ts, the facts; letters.ts, the outlines of the name
├─ lib/              tier.ts: can this browser draw, and how much; rest.ts: long work, a little at a time
└─ state/            the chosen language; on the page or out in the cove (afloat.ts)
```

- **The name is a drawing in the HTML**, three outlines and no font. It is on the screen with the first paint, before any script, and stays if nothing else loads. The field reads its shape off the page and lets the points out of it.
- **Three tiers.** A strong computer, a tablet and a phone draw the same picture with different means. The device is guessed, checked over its first second, and then left alone. `?tier=high`, `medium` or `low` in the address shows the others.
- **The words are plain HTML.** The stylesheet holds them in place, and the scroll only changes their opacity. Without JavaScript they are a list over a still picture. Without WebGL they come and go as usual, over the same still.
- **What can be pressed** has a line under it, is at least 44 px high under a finger (34 in the smallest windows), and answers: to a pointer with a stronger line, to a press by turning dark on light. No text is smaller than 14 px or fainter than 4.5 : 1, on the page or in the cove. The first lines of `src/app/globals.css` hold the sizes and tones this rests on.
- **The language** comes from the address (`/?lang=ca`), then from the last choice, then from the browser. Otherwise it is Spanish. The choice is the only thing the site keeps in the browser.
- **The cove** is `/?mode=world`: the same document, no new page. While it is open the field rests; when it closes, everything it held is let go. Without WebGL there is no way in and nothing is said about it.
- **The maps** are real heights (Copernicus, EU-DEM). `docs/signal/study/bake.py` makes them; copy `bay.png`, `island.png` and `bay.json` to `src/field/` afterwards. The credit is in the legal notice and has to stay.

## Rules for the content

- Only what Ismael has confirmed. What is unconfirmed is left out, without a "pending" label.
- The legal pages claim nothing: every section reads `[PENDIENTE: texto a redactar y validar por asesor legal]` until an adviser has written it. The one exception is what the site stores, given as a technical draft.

## Checked

December 2026, on the built site, in headless Chromium with software rendering:

- 133 checks of behaviour on the page: the name before any script, the points out of it and back into it, the way on, scroll, space bar, scale, keyboard, touch, turning the phone, languages, back button, reduced motion, no WebGL, no JavaScript, a lost graphics context, a slow device, maps the browser hides. Those that hang on the drawing once more on the lightest and the heaviest tier.
- 129 checks of who gets which tier and keeps it, with 19 simulated devices and screens of 40 to 240 Hz. What each tier draws and what a picture costs, before and now: [rendering.md](docs/signal/rendering.md#8-measured).
- 204 checks of the cove in use: in and out by the link, by its address, with back and forward, and in a hurry; keys, mouse, finger, and the four buttons, one or two at a time, with a thumb that slips off; every mark, hint and view; pauses, another window in front, a hidden tab; sound; reduced motion, no WebGL, no JavaScript, an engine that cannot be loaded, a lost graphics context; ten times out and back with nothing piling up in memory.
- Two whole rounds in real time, one with the arrow keys, one with a single thumb on the buttons.
- How she sails, by numbers: 120 rounds of the automatic helm in 40 winds, 72 landings on the beach, collisions, gusts.
- Contrast, measured on the drawn pixels with the picture behind the words: none under 7.9 : 1 on the page, in 10 screen sizes over the three tiers; none under 5.2 over the still picture; none under 5 in the cove, in nine sizes, except for the second in which the lighthouse lights up the thin yard of the signal mast right behind a word. No text under 14 px. Along the letters of the large name, light and dark are at least 3 : 1 apart in 93 to 98% of the places looked at, in 17 screen sizes over the three tiers.
- The page as Cloudflare hands it out, in three languages: its script at once, late, and missing, and a page changed by an extension.
- Every part in 28 window sizes and five languages, from 320 × 256 (which is 400% zoom) to 2560 × 1440, and the cove in 14 sizes with a mouse and 16 with fingers, from 320 × 256 to 1920 × 1080: no word is cut off or lies on another.
- No violations in axe-core in 37 states of the pages and 35 moments of the cove. Lighthouse: accessibility, best practices and SEO 100, layout shift 0, the name on the screen after 0.8 s on its simulated phone. Its mark for performance is 86 to 88, on a machine without a graphics card, where the processor draws every frame.
- A first visit downloads 468 kB in all, 198 kB of it before the field. The cove adds 36 kB, for those who go there.

Not checked: Safari, Firefox, a real phone, a real graphics card.

## Still open

- The legal texts, from an adviser.
- Arabic, Catalan and French, read by a native speaker.
- The words added since the approved copy: "Nombre", "Desliza", the hint about what the bay answers, and the words of the cove, most of them the original game's.
- The Instagram address, `instagram.com/isma.aish`: as given, not opened from here.
- The interval between Formentor's four flashes. The field draws 3 s; the published character gives only the 20 s period.

## Earlier versions

Until December 2026 this was a longer page with a contact form, and the cove had solid shapes, day and night. That version is described in [docs/darkroom-grid-restyle.md](docs/darkroom-grid-restyle.md) and [docs/pacing-and-contact-form.md](docs/pacing-and-contact-form.md); its code is in the git history, up to commit `06f7e90`. The boat, her sailing and the place in `src/scene/` and `src/three/` were recovered from there.
