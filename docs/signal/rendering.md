# Rendering

How the points get to the screen: what a strong computer draws, what a phone draws, who decides it, and what a picture costs. What the points show is in the [direction document](README.md#5-the-field) and in [the cove](cove.md).

It is the same world on every tier: the same bay, forms, lights, words, bearings and marks, and the same boat. A lighter tier has fewer points and fewer pixels. Only High makes a second picture for its glow; on a tablet and a phone everything goes straight to the screen.

---

## 1. Three tiers

### The page

| | High | Medium | Low |
| --- | --- | --- | --- |
| For | Computers | Tablets, older computers | Phones, and computers without a graphics card |
| Points | 127,000 to 193,000: the more pixels the screen has, the more | 75,000 | 30,000 to 39,000, by the size of the page |
| Pixel ratio, at most | 2, and 9 million pixels | 2, and 4 million | 2, and 1.4 million |
| Between two rows, on the sea and on land | 141 m, 70 m | 141 m, 70 m | 188 m, 94 m |
| Shoreline and ridges | A point every 32 m | Every 44 m | Every 53 m |
| Width of a dot, in the bay | 1.5 to 2.5 px | 1.6 to 3 px | 2 to 3.5 px |
| In the cloud | Half of them under 2.7 px, one in ten over 7 | Under 3.2 px, over 7 | Under 3.4 px, over 6.5 |
| How unequal they are | One point in a hundred has 4 times the light of the middle one | 3 times | Twice |
| Where many lie on one another | They add up in a buffer with room above white, and are brought back softly | Each takes only what is left to white | The same as Medium |
| Glow | One point in four, in a small picture of its own | None. The points give a little more light instead | The same as Medium |
| Land that hides what is behind it | A corner every 117 m | Every 176 m | Every 234 m |
| Left alone for 4 s | Goes on at full speed | Half the pictures | Half the pictures |

### The cove

| | High | Medium | Low |
| --- | --- | --- | --- |
| Points on the water, on land, in the wake | 96,000 · 100,000 · 4,000 | 62,000 · 72,000 · 2,800 | 34,000 · 40,000 · 1,800 |
| Pixel ratio, at most | 2 | 2 | 1.75 |
| Edges of boat, masts and buildings | Smoothed | Smoothed | Smoothed, but not on a computer with an ordinary screen |

Below Low there is one more level, `least`: 17,000 to 22,000 points on the page, 42,000 in the cove, at a pixel ratio of 1.25. No device is taken for it from the start. It is where the brake ends.

The numbers are `LEVELS` in `src/field/Field.ts`, `QUALITY` in `src/scene/quality.ts`, and `FINE` and `SLOW` in `src/lib/tier.ts`.

---

## 2. Who decides

`src/lib/tier.ts`, once for the page and the cove together.

1. **A guess**, before anything is loaded.

   | Tier | When |
   | --- | --- |
   | Low | The browser has no graphics card to draw with. Or a phone: a finger, and a short side under 600 px or a pixel ratio over 2.5. Or 2 GB of memory or less. Or, without a finger, two cores or fewer |
   | Medium | Any other touch screen. Or no buffers with room above white, textures under 8,192, 4 GB or less, four cores or fewer |
   | High | Everything else |

2. **A check**, over the first 0.8 s of real pictures at full speed, while the points come out of the name. More than 20 ms for a picture: one tier down. More than 44: two. The slowest few do not count, and it never ends below Low.
3. **Then it stays.** Nothing ever goes up again, so nothing goes back and forth.
4. **A brake**, for a device that turns slow later, because it is hot or has other work: two seconds of pictures slower than 36 a second on High, 28 on Medium or 24 on Low, and it is one tier down, for good. Left alone, when only every other picture is drawn, each may take twice as long.

- What the page has found out holds for the cove, and the other way round. Nothing is stored: the next visit guesses again.
- Most browsers say little. Safari does not tell the memory and [rounds the cores](https://bugs.webkit.org/show_bug.cgi?id=233381), so there the finger and the screen decide, and the check corrects it.
- A screen that shows only 40 or 50 pictures a second is not taken for a slow device: its pictures come evenly. Thirty a second is one tier down, however evenly they come. A phone that [saves its battery](https://bugs.webkit.org/show_bug.cgi?id=215745) shows that many; it is on Low anyway, and stays there.
- `?tier=high`, `medium` or `low` in the address fixes a tier, without check and brake, to compare them: `https://isma.page/?tier=low`. It is linked from nowhere.

---

## 3. The points: geometry

`src/field/points.ts`. One `InterleavedBuffer`, written once and never again.

| | |
| --- | --- |
| Numbers per point | 14: position 3, light from each lamp 2, base, seed, sea, rank, place and brightness on the island 4, share. And 2 more, `aName`, its place in the letters |
| Memory | 64 bytes a point: 12 MB on High, 5 on Medium, 2 on Low |
| Used | Three times over, by three `BufferGeometry`: the points, the glow, and the letters when they let go. Each draws its own first part of the list |
| Order | Any first part of the list is the whole bay, evenly. A tier down is a shorter `setDrawRange`, and no buffer is made again. The first points are the dots of the raster on land, so that it is always whole |

**Where they lie.** Before, they lay evenly in their rows. Now they go where there is something to see:

- Every cell of the raster keeps one dot, on land two. That is what the raster and the rows need.
- **Shoreline and ridges** get points of their own. A ridge is where the smoothed heights bend down sharply across a line and hardly along it; the shore is where land and sea meet. The points sit on the line itself, not in the middle of a cell, and at even distances along it.
- The rest go by what a place is worth: a steep slope 1.35, flat land 0.75, the sea 0.3. Less towards the edge, and on an upright screen less where it never looks.
- **Not a brighter mesh.** Every point knows how many it stands for (`aShare`): where they lie close, each gives less light. In the cloud that is made up for in full, so that it is even, as before. In the bay only by half. Lines stand out because they are lines, not because they burn.
- One point in seven still never settles, but none of those that draw a line, or the raster on land.
- The land that hides what lies behind is laid half-way down to the lowest neighbour of each corner. Before, 6.3% of the points of the ridges sank into their own ground; now 0.1% do.

They are made in slices of 9 ms (`src/lib/rest.ts`), so that the page can be scrolled meanwhile.

### How many

| | |
| --- | --- |
| Under 15,000 | The raster alone needs 14,000. There is nothing left for slopes and cloud |
| 30,000 to 40,000 | Right for a phone. More would lie on one another: the bay is 390 px wide there |
| 72,000 | What the page had until now, on every device |
| 130,000 to 190,000 | Right for a large or fine screen. The rows close into slopes |
| Over 200,000 | Nothing to gain. At a ratio of 2, half of the dots in the bay are already as narrow as they can be without flickering |

---

## 4. The dot: texture, material, shader

### Texture

`src/field/dot.ts`: 64 × 64, two channels, made by the page itself; nothing is downloaded. One look at it is all a pixel costs.

- **In focus** (red): a small bright middle in a faint skirt, `0.88 · exp(−4.4 r²) + 0.12 · (1 − r²)²`, brought down to exactly 0 at the rim.
- **Out of focus** (green): an even disc that melts away over the outer three quarters.
- Neither has an edge. The shader mixes the two by how far out of focus a dot is.
- `LinearFilter`, no mipmaps: there is nothing in it that a coarse look could miss.

### Size and light

`DOT` and `POINTS_VERT` in `src/field/glsl.ts`. The rule that holds it all together: **a dot has a given amount of light, however wide it is drawn.** Brightness is light divided by area.

- **With distance:** `near = clamp(uFocus / w, 0.5, 2.2)`. Width goes with it, light with its square.
- **With focus:** sharp at the distance the camera looks at. Nearer and farther dots open by up to 2.5 px and grow fainter to match. Loose points are softer than settled ones; dust, softest of all.
- **From point to point:** a few have much more light than the rest and are wider for it. The dots of the raster are all alike.
- **Never narrower than 3 pixels of the screen.** Below that it does not shrink, it fades. A narrower dot flickers as it drifts from pixel to pixel: on an ordinary screen its light changed by 21%, now by 1%.
- **Too faint to be seen:** not drawn at all.
- **With fewer points** each is wider and has more light, by `72,000 / points`. Medium and Low add 15 and 20% for the glow they do without. So all tiers are about as bright as the page was before, and so is a device that has gone down one.

### Material

`Points` with a `ShaderMaterial`; `transparent`, `depthWrite: false`, depth test on, `CustomBlending`:

| | Blending | |
| --- | --- | --- |
| High, on the page | `OneFactor`, `OneFactor` | Adds up in a half-float buffer. At the end everything over 0.6 is bent towards white and never reaches it |
| Medium and Low, and the cove | `OneMinusDstColorFactor`, `OneFactor` | "Screen": each dot takes a share of what is left to white. As soft where many meet, and no buffer |

### Glow

`src/field/glow.ts`, on High alone. The brightest points once more, in a picture with one pixel for 2 × 2 of the page: a sixteenth of the pixels of a fine screen. It is smeared once along and once across, nine looks each, and added at the end. It reaches about 14 px and is hardly seen as such; ridges and flashes seem to give light rather than to be white. Before, one point in eight was drawn 30 px wide at 5%, on every device, which alone filled a phone more than twice over for every picture.

Medium does without. It was tried there: on a tablet the glow took about half the time of a picture when the processor draws it, and fewer than one pixel in twenty showed it, by more than 4 levels of 255.

No other effect runs over the whole picture.

---

## 5. Renderer

```ts
new WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: tier === "high" ? "default" : "low-power" })
renderer.outputColorSpace = LinearSRGBColorSpace; // numbers go to the screen as they are
renderer.sortObjects = false; // the land first, then the points
```

- **Pixel ratio:** `min(devicePixelRatio, max(1, min(2, √(millions / (width × height)))))`. A phone with three pixels to one draws 44% of them; since no dot has an edge, that is hard to see. A 5K screen, which has 14.7 million, gets 9.
- **No smoothing of edges** on the page: there are none. In the cove there are masts and a hull, so there it is on.
- **The land** is two `Mesh`es with `colorWrite: false`, drawn first. They only hide.
- **Half-float buffers** only where the card can draw into them. Without them there is no glow, and High blends like Medium.
- **Draw calls:** 2 on Low and Medium, 7 on High. In the cove 37, as before.
- `compileAsync` before the first picture. If a shader does not compile, the still picture takes over.

## 6. What happens in each picture

- **No buffer is written.** Some fifteen uniforms change: the time, the forms, the focus, the receiver, the light, the words to stay dark behind. The shader works out everything else from the seed and the place of a point. The scripts take less than a millisecond.
- **How many:** one for each beat of the screen, up to 100 a second. On a faster screen every second or third beat, evenly: 120 Hz gives 60, 144 gives 72.
- After 4 s without a hand on it, Medium and Low draw every other one.
- **None** in a hidden tab, behind the open cove, or at a pause in the cove. With reduced motion, one for each part.
- **Lines, readings and lamps** are on a 2D canvas above. What fades them out before a word is worked out once for each size of the screen and laid only where something was drawn: 0.4 to 1.5 ms, before 5 to 13.

## 7. On a phone

What keeps it steady, in the order of what it saves:

1. No glow, no second picture: everything goes straight to the screen in 2 calls.
2. Small dots. What fills a phone is never the number of points but the few wide, soft ones; they open to 70% there.
3. 1.4 million pixels at most, whatever the screen has.
4. 31,000 points instead of 72,000.
5. Half the pictures when left alone, none when hidden.
6. A coarser land: 22,000 triangles instead of 90,000.
7. The points are made in slices of 9 ms and the shaders compiled on the side, so that a finger is answered while the field gets ready.
8. The brake, down to 17,000 points at a pixel ratio of 1.25.

What it keeps: the shoreline and the ridges, which have one point in ten there and one in thirty on High, and the raster on land. They are what the bay is recognised by.

---

## 8. Measured

In headless Chromium, on the same machine, before and after, at a pixel ratio of 2. "Filled" is the area of everything that is drawn for one picture, in screens; it does not depend on the machine.

| On the page | Phone, 390 × 844: before, Low | Tablet, 820 × 1180: before, Medium | Computer, 1440 × 900: before, High |
| --- | --- | --- | --- |
| Points | 72,423 → 31,656 | 72,423 → 75,344 | 72,423 → 187,240 |
| Filled: the name | 2.8 → 0.4 | 1.7 → 0.4 | 1.5 → 1.7 |
| Filled: the loose cloud | 2.5 → 1.2 | 1.5 → 1.2 | 1.3 → 3.0 |
| Filled: sailing | 1.5 → 0.3 | 1.0 → 0.3 | 0.8 → 1.5 |
| Filled: the island | 1.3 → 0.4 | 0.6 → 0.3 | 0.4 → 1.5 |
| Filled: the end | 2.1 → 1.1 | 1.2 → 1.2 | 1.1 → 2.9 |
| Lines and lamps | 5 → 0.5 ms | 9 → 1 ms | 12 → 1.3 ms |
| A picture without a graphics card | 41 to 60 → 19 to 27 ms | 51 to 95 → 48 to 82 ms | 61 to 114 → 242 to 362 ms |
| One dot as it drifts: change of its light | ±7 → 1% | ±6 → 1% | ±5 → 1%; at a ratio of 1, ±21 → 1% |
| The cloud: pixels burnt out to white, at worst | 0.15 → 0.01% | 0.02% → 0 | 0.08 → 0.03% |
| Lighthouse, on its own simulated phone: performance | 68 → 86 | | |
| The same: how long the page cannot answer while it loads | 4.3 → 0.5 s | | |

A phone has about half as much to do as before, or less. A tablet fills no more than it did in any part, and a quarter of it where the bay stands. High has more, on purpose: its light goes over the whole screen once more, and the dots of the cloud are more, and softer. For a graphics card that is little, for a processor much. Hence the guess, the check and the brake.

| In the cove | Before | Now |
| --- | --- | --- |
| Points | 124,000 on every device | High 200,000, Medium 138,000, Low 77,000 |
| A picture on a phone, drawn by the processor | 46 ms | 45 ms at Low, 29 ms at `least` |
| Opens on a phone after | 4.0 s | 2.0 s |

What it costs elsewhere:

- The page is 6 kB more to download, the cove 2 kB.
- On High the first picture comes about a quarter of a second later, as there are more points to make. The name is on the screen all the while.
- In the cove, High draws half as many points again at a finer pixel ratio, and takes 163 ms instead of 94 without a graphics card. Medium takes 111 instead of 80. The scripts behind its opening take as long as before, 0.7 s.

Not measured: a real graphics card, a real phone, Safari, Firefox. The check and the brake are there for what could not be tried; they were tested with 19 simulated devices and screens of 40 to 240 Hz.
