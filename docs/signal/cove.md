# The cove

A small cove at night, with a boat to sail in it. It was part of this site until December 2026, left with the longer page, and is back on the same screen: the same black, the same points, the same few words round the picture.

The page is described in the [direction document](README.md). This one says what the cove is, how it is sailed and where it lives.

---

## 1. What came back, what is new

The engine is the original's, from the git history (`06f7e90`).

| Recovered | Changed | New |
| --- | --- | --- |
| The ILCA 7, one to one: hull, foils, spars, lines, the sail with its camber, twist and flutter | Her colours are the page's. She lies on the waves that are really there | |
| How she sails: a speed for each angle to the wind, the sheet, the no-go zone, the slow loss of way, the helm that holds a course, automatic tacking | Gusts used to come everywhere at once; now they drift over the water and can be seen coming. Heel used to be for the eye; now too much of it costs speed | Leeway, a turn that carries on for a moment, collisions with marks and boats |
| The place: horseshoe of hills, headland, lighthouse, marina, chart hut, electronics lab, signal mast, committee boat, five marks, one beacon on no chart | Drawn in points and fine lines, not in solid shapes. The coast wanders more | |
| Four views, five keys for the automatic helm, a click on the water to steer there | The chart view shows the whole cove. The second chart, in a drawer, is gone | Four buttons for two thumbs, and a helm for one finger |
| Each mark opens a part of the page | The words are the page's own | A round: start line, clock, best time, pause, once more, finish |
| Wind, water and a chime, made in the browser | Heard only while she sails | |
| `/?mode=world` | The way in is a line at the top of the page, where a button was | The browser's back button leads out |

Left behind: the instrument panel with its dials, the quality switch, day and night (the page is always at night), the loading screen, the notices.

---

## 2. Sailing

### The round

Across the line at mark 1, round the other four in any order, and back across the line. The clock starts at the line and stops there.

The page suggests counting down, 5 4 3 2 1: a run, a beam reach, a beat, a close reach and a run home. The automatic helm needs 79 to 92 seconds for it, depending on the wind; the other way round 81 to 98.

- A mark counts within 14 m of it. Its words stay for seven seconds: the same as on the page.
- Every round has another wind.
- The best time lasts as long as the page is open. Nothing is stored.
- The beacon on no chart lies to the south, outside the mouth of the cove.

### Controls

| | Keys | Mouse | Finger |
| --- | --- | --- | --- |
| Set sail | Enter, space, or any key of the helm | "Zarpar" or a click on the water | "Zarpar", any of the four buttons, or a tap on the water |
| Helm | A D or ← → | Click or draw on the water: she steers there | The two buttons on the left, `babor` and `estribor`. Or draw sideways on the water. A tap on it: she steers there |
| Haul in, let out | W S or ↑ ↓ | | The two buttons on the right, `amollar` and `cazar`. Or draw up or down |
| To a mark by herself | 1 to 5 | Click on the mark, or on the scale | Tap on the mark, or on the scale |
| Pause, go on | P or Esc for both, Enter to go on | "Pausa", then "Seguir" or a click on the water | The same |
| Once more | R | "Otra vez", at a pause and at the finish | The same |
| View, chart | V, C | The name of the view | The same |
| Sound | M | "Sonido" | The same |

The four buttons stand under the thumbs, 58 px high, on every touch screen. Each of them is one of the keys: it holds as long as it is held, also when the thumb slips off, and two can be held at once. Pressed by a screen reader it is a short pull.

Another window in front, or a hidden tab, is a pause. She does not go on by herself.

Before the start nothing counts, so the automatic helm takes her across the line first, whatever mark it was given.

### How she sails

| | |
| --- | --- |
| Wind | From 300°, ±11°, 9 to 12 kt. In a gust up to 18, and from a little farther right |
| Gusts | They drift down the wind at 80% of its speed. The sea is brighter under them, from the same noise the boat feels them by: what can be seen is what arrives |
| Speed | 6% of the best closer than 32° to the wind, 66% at 45°, all of it at 100°, 68% on a run |
| Way | She gathers it over about two seconds and loses it over about three. Turning costs a little |
| Helm | It needs water over the blade: under a third of its effect standing still |
| Sheet | Untouched it is played at just over two thirds. Hauled in she is faster, and heels more |
| Heel | With the square of the wind. Beyond what one sailor holds she loses speed and turns into the wind, until the sheet is let go |
| Leeway | Up to 5% of her speed close-hauled, 1 to 2% on a reach |
| Beach, marks, boats | She stops, and her bow falls off to the side that is nearer. She never gets stuck |
| Off the chart | Beyond 225 m she is brought back |

One thing is simpler than on the water: hauling in always adds speed, as in the original, until she heels too much. On a real run one would let the sheet out.

### Views

Stern, deck, profile, chart. The chart shows the whole cove with north at the top and her track, one dot every two metres. It comes by itself at the finish.

---

## 3. On the screen

The frame of the page stays: the name in small, the position, the margins, the scale along the lower edge. What changes:

| Place | Page, after the first screen | Cove |
| --- | --- | --- |
| Top, start | The name in small, Palma | The same, and under it: sound, view, pause |
| Top, end | "Navegar la cala", position, place | "Volver a la carta", and the same |
| Bottom, start | The part | What to do, the next mark, or the part a mark has opened |
| Strip | Both lights, clock | Wind and boat: direction and knots, one minute of both as a line; the clock of the round, bearing and distance to the next mark |
| Over the scale | | On a touch screen, the four buttons |
| Lower edge | Eight parts, the block of ink over the current one | Five marks, counted down, the block over the next one; those behind her are full. Each has its number, and on a screen over 960 px wide its name |

- Sizes and tones are those of the page: nothing under 14 px, nothing under 4.5 : 1.
- The sea steps back behind the words, as the field does on the page. The boat, a mast or a building cannot, so every word keeps a rim of void, as lettering on a chart keeps a rim of paper.
- A phone keeps its height for the water: no Palma, no position. Held sideways, it has the numbers between the thumbs.
- In a window both narrow and low only the words that are needed stay; the list of keys is still read out.
- Everything is points, as on the page, light on black; where many meet, each adds only a share of what is left to white. Buildings, marks and the lighthouse are fine lines, dark inside. Only the boat is solid.
- The hills are rows of points round the bay. The shoreline and the ridges are drawn once more, closer.
- Hills, waves and hull are also written to depth only, so that near ones hide far ones.
- The sea is five grids of points, each twice as coarse as the one inside it, laid down round the boat and turned to the crests of the waves. The boat rides on the same four waves.
- Light: a moon from behind the boat, its glitter ahead, a lantern in the cockpit, and the lighthouse, once round in ten seconds. Each mark flashes its own number every eight seconds.
- On the water: the start line, a ring round each mark, a dotted way to the next one, and beside the boat the sector the wind comes from, where no boat can sail. It brightens as she comes near it.
- The hint "Aproado" comes when she stands into the wind, "Demasiada escora" after a second of too much heel, "Fuera de carta" when she has gone too far.
- On a low screen the boat sails beside the words, not behind them.
- **Reduced motion:** no gathering cloud, no drifting eye, no small movements of the boat; the chart comes at once. She still sails.

---

## 4. In and out

- The way in is one line at the top of the page, "Navegar la cala", on the first screen too. It is a real link to `/?mode=world`. The browser's back button and the line in its place, "Volver a la carta", lead out, to the same part of the page.
- The engine is asked for when the pointer is on the link, or on the press: 34 kB, once. Until it is ready the page's points stay.
- In the cove the words of the page are out of sight and out of reach of the keyboard, and its field stops drawing. On the way out everything is let go: shapes, textures, the drawing context, the sound, every listener.
- Opened by its address, the cove comes first and the field waits.
- **No WebGL, no JavaScript:** no line, nothing said about it. The address shows the page.
- **The engine cannot be loaded:** back on the page, and "Fuera de carta." where the line was.
- **The graphics card drops the picture:** back on the page.

### What is drawn

- 200,000 points on a strong computer, 138,000 on a tablet, 77,000 on a phone, in 37 calls. With fewer points there are fewer rows, and each point is wider, so that hills and waves stay what they are.
- The device has the same tier here as on the page: [Rendering](rendering.md#2-who-decides). Pixel ratio 2 at most, 1.75 on a phone.
- Two slow seconds take it a tier down, for the rest of the visit.
- At a pause nothing is drawn, once the camera has arrived.

---

## 5. In the code

| Piece | Where |
| --- | --- |
| In or out, from the address | `src/state/afloat.ts` |
| The link, and what rests meanwhile | `src/components/Signal.tsx` |
| Words, scale, numbers, trace of the cove | `src/components/Cove.tsx`, `src/components/Words.tsx`, the block `the cove` in `src/app/globals.css` |
| The words themselves | `cove` in `src/i18n/` |
| Loop, camera, light, state, letting go | `src/scene/Engine.ts` |
| How she sails | `src/scene/sailing.ts` |
| Wind and gusts | `src/scene/wind.ts` |
| Marks, line, clock | `src/scene/round.ts` |
| Keys, mouse, finger, thumbs | `src/scene/controls.ts`; the four buttons are `HANDS` in `src/components/Cove.tsx` |
| Waves, for the boat and for the sea | `src/scene/swell.ts` |
| Sea, hills, buildings, wake | `src/scene/sea.ts`, `land.ts`, `world.ts`, `wake.ts`, with `height.ts` and `shaders.ts`. The dot itself is the page's, `src/field/dot.ts` |
| Boat | `src/scene/boat.ts`, `src/three/` |
| Sound | `src/scene/audio.ts` |
| Amount of points | `src/scene/quality.ts`, by the tier from `src/lib/tier.ts` |

Units are metres, x east, z south, y up. Heading 0 is north and grows clockwise.

What was checked, and what was not, is in the [README](../../README.md#checked).

### To confirm

- The words of the cove. Most are the original game's; they are not part of the approved copy in `copy.json`. New with the buttons: "babor", "estribor", "cazar", "amollar", and what a finger is told at a pause.
- Catalan, Arabic and French, read by a native speaker, and best by one who sails.
