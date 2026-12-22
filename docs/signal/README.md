# Signal

The design of isma.page: content, direction and structure. The site is built from it; [chapter 7](#7-in-the-code) says where each piece lives.

One screen that stays, and seven short parts that pass through it. A cloud of points drifts in the dark. Now and then it gathers into the bay of Pollença at night, lit by its two lighthouses, and lets go again. Scrolling brings one fact at a time about Ismael Aish Ghali, and for each the same points take another form.

- The study the site was built from: [`study/`](study/). Serve the folder and open `index.html` (`python3 -m http.server`).
- The approved copy in five languages: [`copy.json`](copy.json). The site reads its words from `src/i18n/`.
- The cove to sail in, one line away from this page: [`cove.md`](cove.md).

---

## 1. Content

### Same in every language

| Where | Text |
| --- | --- |
| Name | Ismael Aish Ghali |
| Position | 39°54′N 003°04′E |
| Place | Port de Pollença |
| On the two lights | Oc(2) 8s 29m · Fl(4) 20s 210m |
| Trace | 0.125 Hz · 0.050 Hz · the time in Mallorca |
| Contact | [WhatsApp](https://wa.me/34692577335) · ismaelaish11@gmail.com · +34 692 577 335 |
| Link | [Restaurante Rafa](https://rafarestaurante.com) |

The decimal mark follows the language: comma in Spanish, Catalan and French, point in English and Arabic. In the tables below, each row is one part, in the order of the scroll. The keys are also the names on the scale.

### Spanish

Under the name: Palma, Mallorca

| Key | Fact | Second line |
| --- | --- | --- |
| Idiomas | Castellano · Català · English · العربية · Français | |
| Vela | Regatista y monitor de vela ligera, RCN Puerto de Pollença | Primero se mira. Luego se corrige pronto, y poco. |
| Código | Desde los 13 años | Esta página: TypeScript y Three.js. |
| Estudios | 2.º de Bachillerato, Ciencias | Con Física y Matemáticas. |
| Rumbo | Ingeniería Electrónica | Lo que hay debajo del software. |
| Webs | Restaurante Rafa, Palma, 2025 | Diseño y código, para negocios de la isla. |
| Contacto | WhatsApp · ismaelaish11@gmail.com · +34 692 577 335 · Legal | |

Trace, when the land hides Formentor: oculto.

### Catalan

Under the name: Palma, Mallorca

| Key | Fact | Second line |
| --- | --- | --- |
| Idiomes | Castellano · Català · English · العربية · Français | |
| Vela | Regatista i monitor de vela lleugera, RCN Puerto de Pollença | Primer es mira. Després es corregeix aviat, i poc. |
| Codi | Des dels 13 anys | Aquesta pàgina: TypeScript i Three.js. |
| Estudis | 2n de Batxillerat, Ciències | Amb Física i Matemàtiques. |
| Rumb | Enginyeria Electrònica | El que hi ha sota el programari. |
| Webs | Restaurante Rafa, Palma, 2025 | Disseny i codi, per a negocis de l'illa. |
| Contacte | WhatsApp · ismaelaish11@gmail.com · +34 692 577 335 · Legal | |

Trace, when the land hides Formentor: ocult.

### English

Under the name: Palma, Mallorca

| Key | Fact | Second line |
| --- | --- | --- |
| Languages | Castellano · Català · English · العربية · Français | |
| Sailing | Dinghy racer and instructor, RCN Puerto de Pollença | Look first. Then correct early, and only a little. |
| Code | Since the age of 13 | This page: TypeScript and Three.js. |
| Studies | Bachillerato, sciences, final year | With physics and mathematics. |
| Heading | Electronic engineering | What lies under the software. |
| Websites | Restaurante Rafa, Palma, 2025 | Design and code, for businesses on the island. |
| Contact | WhatsApp · ismaelaish11@gmail.com · +34 692 577 335 · Legal | |

Trace, when the land hides Formentor: obscured.

### Arabic

Under the name: بالما، مايوركا

| Key | Fact | Second line |
| --- | --- | --- |
| اللغات | Castellano · Català · English · العربية · Français | |
| الإبحار | متسابق ومدرّب على القوارب الشراعية الصغيرة، RCN Puerto de Pollença | المراقبة أولًا. ثم تصحيح مبكر، وقليل. |
| البرمجة | منذ سن 13 | هذه الصفحة: TypeScript وThree.js. |
| الدراسة | السنة الثانية من البكالوريا العلمية | مع الفيزياء والرياضيات. |
| الوجهة | هندسة الإلكترونيات | ما يوجد تحت البرمجيات. |
| المواقع | Restaurante Rafa، بالما، 2025 | تصميم وبرمجة، لأعمال تجارية في الجزيرة. |
| تواصل | WhatsApp · ismaelaish11@gmail.com · +34 692 577 335 · قانوني | |

Trace, when the land hides Formentor: محجوب.

### French

Under the name: Palma, Majorque

| Key | Fact | Second line |
| --- | --- | --- |
| Langues | Castellano · Català · English · العربية · Français | |
| Voile | Régatier et moniteur de voile légère, RCN Puerto de Pollença | D'abord regarder. Ensuite corriger, tôt et peu. |
| Code | Depuis l'âge de 13 ans | Cette page : TypeScript et Three.js. |
| Études | Bachillerato scientifique, dernière année | Avec physique et mathématiques. |
| Cap | Ingénierie électronique | Ce qu'il y a sous le logiciel. |
| Sites | Restaurante Rafa, Palma, 2025 | Conception et code, pour des entreprises de l'île. |
| Contact | WhatsApp · ismaelaish11@gmail.com · +34 692 577 335 · Légal | |

Trace, when the land hides Formentor: masqué.

### Not visible

| | Page title | Description | 404 |
| --- | --- | --- | --- |
| Spanish | Ismael Aish Ghali | Palma, Mallorca. Regatista y monitor de vela ligera en el RCN Puerto de Pollença. Programa desde los 13 años, estudia Ciencias y va camino de Ingeniería Electrónica. También hace webs. | Fuera de carta. |
| Catalan | Ismael Aish Ghali | Palma, Mallorca. Regatista i monitor de vela lleugera al RCN Puerto de Pollença. Programa des dels 13 anys, estudia Ciències i va cap a Enginyeria Electrònica. També fa webs. | Fora de carta. |
| English | Ismael Aish Ghali | Palma, Mallorca. Dinghy racer and sailing instructor at the RCN Puerto de Pollença. Writing code since the age of 13, studying sciences, heading for electronic engineering. Also builds websites. | Off the chart. |
| Arabic | Ismael Aish Ghali | بالما، مايوركا. متسابق ومدرّب إبحار على القوارب الشراعية الصغيرة في نادي RCN Puerto de Pollença. يبرمج منذ سن 13، ويدرس العلوم، ووجهته هندسة الإلكترونيات. ويبني مواقع ويب أيضًا. | خارج الخريطة. |
| French | Ismael Aish Ghali | Palma, Majorque. Régatier et moniteur de voile légère au RCN Puerto de Pollença. Écrit du code depuis l'âge de 13 ans, étudie les sciences, cap sur l'ingénierie électronique. Fait aussi des sites web. | Hors carte. |

Description of the field, for screen readers:

- **Spanish:** Una nube de puntos a la deriva que, de vez en cuando, toma la forma de la bahía de Pollença de noche. La iluminan dos faros, cada uno a su ritmo: Punta de l'Avançada, dos ocultaciones cada 8 segundos; Formentor, cuatro destellos cada 20 segundos.
- **Catalan:** Un núvol de punts a la deriva que, de tant en tant, pren la forma de la badia de Pollença de nit. L'il·luminen dos fars, cadascun al seu ritme: Punta de l'Avançada, dues ocultacions cada 8 segons; Formentor, quatre llampades cada 20 segons.
- **English:** A drifting cloud of points that, now and then, takes the shape of the bay of Pollença at night. Two lighthouses light it, each at its own rhythm: Punta de l'Avançada, two occultations every 8 seconds; Formentor, four flashes every 20 seconds.
- **Arabic:** سحابة من النقاط تنجرف ببطء، وتتخذ من حين إلى آخر شكل خليج بولينسا ليلًا. تضيئه منارتان، لكل منهما إيقاعها: Punta de l'Avançada، احتجابان كل 8 ثوانٍ؛ Formentor، أربع ومضات كل 20 ثانية.
- **French:** Un nuage de points à la dérive qui, de temps en temps, prend la forme de la baie de Pollença la nuit. Deux phares l'éclairent, chacun à son rythme : Punta de l'Avançada, deux occultations toutes les 8 secondes ; Formentor, quatre éclats toutes les 20 secondes.

### Left the site

- "Webs a medida para negocios" in the title, the description and the headline, and every version of it.
- "Cuéntame tu proyecto", "Ver proyectos", "Hablemos de tu proyecto", "Valor para clientes".
- The four steps (Hablamos, Propuesta, Primera versión, Publicación) and their "Entregable" labels.
- The project page: summary, roles, scope, screenshots.
- The enquiry form, its fields and messages, and the Web3Forms paragraph on the privacy page.
- The long biography under each chapter title.

The drivable cove left with them, and came back in December 2026 in the dress of this page: [The cove](cove.md).

---

## 2. Visual direction

Tone: an instrument left running. It drifts, answers with a number or a short line, and drifts again.

### Palette

| Token | Value | Use | On void |
| --- | --- | --- | --- |
| `void` | `#040506` | The whole page | |
| `ink` | `#d9dddf` | Facts, name, position, the current language, the mark on the scale | 14.9 : 1 |
| `dim` | `#8d9396` | Keys, second lines, contact, names on the scale, light characters, trace labels | 6.6 : 1 |
| `hair` | `rgb(217 221 223 / .32)` | The one underline, the scale | |
| Points | `rgb(189 201 209)` × light received | The cloud and everything it forms | |
| Lamp | `rgb(255 251 242)` | The two lights, and the points Formentor flashes on | |

One theme. No accent colour.

### Typography

| | Face | Wide | Upright | Use |
| --- | --- | --- | --- | --- |
| Text | IBM Plex Sans 400 | 12 / 20 px, spaced .01 em | 13 / 20 px, spaced .005 em | Everything in words |
| Numbers | IBM Plex Mono 400, tabular | 11.5 / 20 px | 12.5 / 20 px | Position, phone, characters, frequencies, clock |
| Arabic | IBM Plex Sans Arabic 400 | 12 / 20 px, not spaced | 13 / 20 px, not spaced | Arabic text, inside both stacks |

One size on each screen, one weight, sentence case. Hierarchy is place and tone.

### Space

- Margins: 28 px top, 32 px sides, 24 px bottom. Upright screens: 20 / 20 / 18.
- Words, trace and scale together cover 6% of a 1440 × 900 screen and at most 14% of a 390 × 844 one. The rest belongs to the field.
- Nothing has a surface of its own: the field runs under everything, edge to edge.

---

## 3. Information architecture

One screen that stays. Seven parts pass through it, one at a time, in one place. The page is six and a quarter screens long.

| | Part | Words | The field |
| --- | --- | --- | --- |
| 0 | Idiomas | The five languages | The cloud. Every 40 s, for a while, the bay |
| 1 | Vela | Fact, second line | The bay, held |
| 2 | Código | Fact, second line | Raster |
| 3 | Estudios | Fact, second line | Waves |
| 4 | Rumbo | Fact, second line | Signal |
| 5 | Webs | Restaurante Rafa, second line | The island |
| 6 | Contacto | WhatsApp, mail, phone, legal texts | The cloud, farther away and thinner |

Always there: name, position, trace, scale.

### Scroll

- A part takes 87.5% of the height of the screen, about what the space bar moves: one press, one part.
- The scroll is free. No stops, no snapping, nothing takes over the wheel.
- The words of a part keep their place. Only their opacity changes, with the scroll itself: full round the middle of the part, gone at its border. The second line follows the first.
- Between two parts there are no words, only the cloud.
- The scale shows where the page is, one division for each part. The name of the next part stands beside its division. Pointing at any other shows its name, a click goes there.
- Changing the language or turning the phone keeps the part. Tab reaches the words of every part and brings that part into place.

| Address | Content |
| --- | --- |
| `/` | Spanish. `/?lang=ca`, `en`, `ar`, `fr` for the others; the last choice is remembered |
| `/#sail`, `#code`, `#study`, `#head`, `#web`, `#reach` | The same page, at that part |
| `/?mode=world` | The cove, over the same screen |
| `/legal/aviso-legal`, `/legal/privacidad`, `/legal/cookies` | Text on void, same margins and size, one column of 60 characters, the name as the way back |
| Any other | "Fuera de carta." and the name, linked home |

Not on the site: menu, sections, footer, project page, form, theme switch, loading screen, notices. Sound only in the cove.

---

## 4. Hierarchy and placement

```
Ismael Aish Ghali                                                  39°54,3′N 003°05,2′E
Palma, Mallorca                                                        Port de Pollença
                                                                        Navegar la cala

                                                                                      ▯
                                                                                     ╶▮
                                     the field                                 Código ▯
                                                                                      ▮
                                                                                      ▯
                                                                                      ▮
                                                                                      ▯

Vela       Regatista y monitor de vela ligera, RCN Puerto de Pollença
           Primero se mira. Luego se corrige pronto, y poco.

0,125 Hz   ▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔       12:41:07
0,050 Hz   ───────────────────────────────────────────────────────────────────   oculto
```

| Order | Element | Place | Tone |
| --- | --- | --- | --- |
| 1 | Name (`h1`), then Palma | Top, start | `ink`, `dim` |
| 2 | Position, then place, then the way out to the cove | Top, end | `ink`, `dim`, `ink` with the underline |
| 3 | Scale: seven divisions of 24 px, 4 px wide, every second one filled; a mark of 9 px; the next name | End edge, at half height | `hair`, mark `ink`, names `dim` |
| 4 | The part: key, fact, second line | Bottom, start. Key in a 76 px column. All parts begin at one height; the longest ends 88 px above the edge | Key `dim`, fact `ink`, second line `dim` |
| 5 | Trace of both lights, clock | 40 px strip along the bottom edge | `dim`, lines at 26–60% |
| | Light characters | Beside each light, while the field has a form | `dim` |

This is also the reading and Tab order. The trace, the clock and the light characters are hidden from screen readers; the field carries a description.

- **Upright or under 560 px wide:** same places. Key in 74 px, the longest part ends 78 px above the edge. Contact and languages may take two lines.
- **Under 560 px high:** the field moves aside from the words, 6% of the width and 5% of the height.
- **Under 330 px high, or 490 px when narrow** (a page enlarged three or four times): no scale.
- **Arabic:** the whole layout mirrors, the scale stands on the left. Position, phone, characters, trace and clock stay left to right. The field never mirrors.

---

## 5. The field

### Subject

About 72,000 points. Loose, they are a cloud. Together, they are the bay of Pollença between Port de Pollença and Cap de Formentor: real relief, real coordinates, real lights. The boat, the helm and the marks are not here but in the [cove](cove.md); while one is on the screen, the other rests.

| | |
| --- | --- |
| Area | 16.2 × 11.2 nautical miles round 39°54.2′N 003°08.3′E |
| Drawing | Rows of points along parallels of latitude, 141 m between rows, 25 m between points, half as many on the sea |
| Relief | Heights × 2.2. The land is also written to depth only, so near ridges hide far ones |
| Edge | Fades to void in an ellipse. No horizon, no sky, no frame |
| Data | `study/bay.png`: height in red, light from l'Avançada in green, from Formentor in blue. `study/island.png`: the height of all of Mallorca. Rebuilt with `study/bake.py` |
| Credit | "Produced using Copernicus data and information funded by the European Union – EU-DEM layers", on the legal notice |

### Cloud

| | |
| --- | --- |
| Current | One slow current carries every point. Neighbours move together, so the cloud folds, and is brightest where it folds. Its waves take 30 to 80 s |
| Size | The bay at half its size, carried up to 2.3 miles by the current |
| Haze | Each point strays from its neighbours: half of them by less than 0.3 mile, one in a hundred by more than 3 |
| Points | Softer than in the forms: half of them under 2.5 px, one in ten over 5. The larger, the fainter |
| Light | Both lights fall on the cloud too: eclipses and flashes cross it |
| One in seven | Never settles. While a form holds, it stays adrift round it at 45% of its light |

On opening, the cloud gathers into the bay every 40 s, with every second group of Formentor's flashes: 5 s to form, outwards from l'Avançada, 9 s there, 9 s to let go, the farthest points first, 17 s of cloud.

### Light

| | Punta de l'Avançada | Cap de Formentor |
| --- | --- | --- |
| Position | 39.8997 N 3.1106 E, 29 m | 39.9610 N 3.2118 E, 210 m |
| Character | Oc(2) 8s: light 4.5, dark 1, light 1.5, dark 1 | Fl(4) 20s: flashes at 0, 3, 6 and 9 s, each with a short afterglow |

- Only what each light can see is lit, by line of sight over the relief. The rest stays at a faint base: 0.38, against 3 for light received. On small screens, where points lie closer together, both drop by up to 28%.
- Light travels at 1 nautical mile per second. Eclipses and flashes cross the bay as rings.
- Gusts drift over the sea and break its brightness.
- Glow: one bright point in eight is drawn again, 30 px wide, at 5%.
- Depth of field: sharp at the distance the camera looks at. Towards the near and far edges points grow by up to 1.7 px and dim to match.

### Forms

The scroll sets a form and breaks it again.

| Part | Form | Read on it |
| --- | --- | --- |
| Idiomas | **The cloud**, and now and then the bay | The point under the receiver |
| Vela | **The bay**, held, the camera 2 miles closer | Bearings from the club: `104° 1.2 M` to l'Avançada; `060° 6.7 M` to Formentor, dotted, behind the land |
| Código | **Raster.** The bay flat, one dot per 141 m, as bright as its height | A line reads it from north to south, with the latitude of its row |
| Estudios | **Waves.** Both lights as sources of one wavelength, adding and cancelling | `λ = 1 M` between two crests, carried outwards by the wave |
| Rumbo | **Signal.** Both characters against time, 26 rows each. Every row is a receiver a little farther away, so the edges lean | Each light beside its own signal. The trace brightens |
| Webs | **The island.** All of Mallorca in the same lines, Palma lit | A line from the club to Palma, `225° 28.5 M` |
| Contacto | **The cloud** again, from 27 miles, spread wider, at 45% of its light | The point under the receiver |

Changing form:

- A form holds while the page is within 28% of the middle of its part, and is gone halfway to the next.
- However fast the page scrolls, the points take 2.8 s: outwards from l'Avançada, and on the way back the farthest first.
- On the way each point is loose, large and soft; the farther it has to go, the looser.
- Scrolled on before it is done, the points turn from where they are.
- The lamps travel with them. The light characters go out in the cloud and come back with the next form.
- Readings appear in the last third.

### Camera

26° lens. Heading, height above the water, distance:

| | Wide | Upright, at 390 × 844 |
| --- | --- | --- |
| Idiomas | 0° · 34° · 16.4 M | 42° · 43° · 25.4 M |
| Vela | 4° · 31° · 14.6 M | 46° · 41° · 21.8 M |
| Código | 0° · 60° · 19.6 M | 42° · 70° · 26.4 M |
| Estudios | −6° · 42° · 16.8 M | 42° · 52° · 25.4 M |
| Rumbo | −14° · 32° · 16.2 M | −10° · 38° · 23.8 M |
| Webs | 0° · 46° · 18.8 M | 0° · 58° · 58.6 M |
| Contacto | −8° · 30° · 27.0 M | 34° · 40° · 38.1 M |

- Upright, the picture is centred between the name and the words, and the distance follows the space there.
- Between two parts the camera moves with the points, in the same 2.8 s.
- Drift: ±2.6° of heading in 214 s, ±1.1° of height in 295 s.
- It never follows the pointer or the tilt of a phone. The scroll only sends it from one view to the next.

### Arrival

The words are there from the first frame, and behind them the cloud, at a third of its light. After a quarter of a second l'Avançada lights; its first light crosses the cloud at the same mile per second and wakes it. After 4 s Formentor flashes, and the bay gathers for the first time. Nothing announces it, and nothing waits for it.

### Pointer: a receiver

Over the field the pointer is a crosshair, and the point under it is read:

- two bearings with their distances, `253° 5.8 M`, solid to a light that can be seen from there and dotted to one that cannot;
- its position and height above the sea, in place of the coordinates at the top;
- the trace as that point receives it: both signals late by their distance, flat and marked `oculto` where the land is in the way;
- the points within about a mile of it: out of the cloud, they settle into the land and sea that are there.

It reads the cloud, the bay, the raster and the waves. On the signal and the island there is nothing to receive, and the pointer is an ordinary arrow.

It lets go when the page scrolls, when the pointer leaves the field, after 9 s without moving, or 6 s after a tap. A finger that scrolls asks nothing.

### Behind the words

- The field drops to a tenth of its brightness behind the name, the position, the place of the parts and the trace, with a wide, soft edge.
- Lines and lamps die out before they reach a word.
- A reading takes the first free spot near its line. With none free, it is not printed.

### Without motion, without WebGL

- **Reduced motion:** one still frame for each part. On opening, the bay, three quarters gathered; l'Avançada lit, Formentor at half. Words and forms change at once, halfway between two parts. No drift, no gliding, no reading line. The pointer still answers and the clock runs. It follows the setting while the page is open.
- **No WebGL, or a browser that hides the map's pixels from the page:** `still-wide.webp` or `still-tall.webp` behind the words, which come and go with the scroll as before. No trace, no light characters.
- **No JavaScript:** the Spanish page as one list over the still.

### Budget

- A first visit downloads 453 kB in all. Before the first paint 189 kB: page 4, style 6, fonts 62, script 117. After it 264 kB: Three.js 148, the field 12, the maps 103. The cove adds 31 kB, and only for those who go there.
- Pixel ratio 2 at most. 60 frames a second for 4 s after any input, 30 when left alone, none in a hidden tab.
- Under 24 frames a second for two seconds, the glow goes. If that is not enough, the pixel ratio drops to 1. It is counted by how often the browser asks for a picture, so a screen of 40 or 48 Hz is not taken for a slow device.
- In the maps, under 3 of 255 is sea: private modes alter pixels slightly, and no coast may move.

### In Three.js

- `Points` with a `ShaderMaterial` (`src/field/glsl.ts`), `CustomBlending` one + one, `depthWrite: false`. Drawn twice: every point, then one in eight with `uHalo` 30 and `uSoft` 1.
- 13 numbers per point: position, light from each lamp, base, seed, sea, rank, and its place and brightness on the island.
- Six numbers from 0 to 1 carry every change: `uHold` for the bay, `uForm` for raster, waves, signal and island, `uThin` for the cloud at the end. With all of them at 0 there is only the cloud. Each point starts later the farther it is from l'Avançada.
- The relief of the bay and of the island as two `Mesh`es with `colorWrite: false`, drawn first, just below the points. They rise at the end of a change and sink at once when the points let go.
- The scroll reaches the field as one number, `parts.s`: 0 on opening, 6 at the end.
- Units are nautical miles, `z` up. `PerspectiveCamera(26)`; the off-centre framing with `setViewOffset`.
- Bearings, readings, lamps and trace on a 2D canvas above.
- When the graphics card drops the page, the still takes over until the field is back.

---

## 6. CSS, motion and interaction

### Rules

1. The canvas is the page. No boxes, borders, fills, shadows, blur, gradients, rounded corners or icons over it.
2. One type size on each screen, one weight, three tones.
3. Text stays at the edges. The middle of the screen is never used for words.
4. Colour is the only hover state, and only for a real pointer: on touch a tap leaves nothing lit. A word does not move, grow, slide or underline itself.
5. Two underlines on the page, for the two words that lead somewhere to look at: Restaurante Rafa, and the way out to the cove.
6. No link looks like a button, and none asks for anything. The label is the name of the thing, or of what it does.
7. Every number is measured or published. Nothing blinks or counts for decoration.
8. On the page the scroll is the only control. Words fade where they stand; nothing slides in, snaps or takes over the wheel. No loading screen, no intro, no sound, no custom cursor beyond the crosshair. The helm, the clock and the sound belong to the cove.
9. Left alone, the cloud drifts and the two lights keep their rhythm. The camera drifts too slowly to notice.
10. One thing at a time: one part, one form, one reading. The points are rearranged, never swapped, and always fall back into the cloud.
11. Touch areas are 28 px high round every small word, 24 px on the scale. Focus is a 1 px `ink` outline, 4 px away, and brings its part into place.
12. If something can be left out, it is.

### Motion

| What | Time | Curve |
| --- | --- | --- |
| Text colour, underline | 420 ms | `cubic-bezier(.22, .61, .2, 1)` |
| Names on the scale | 800 ms | same |
| Words of a part | No time of their own: the scroll | smooth step |
| Mark on the scale | The scroll | linear |
| The cloud | 30 to 80 s for each wave of the current | sine |
| The bay, on opening | 5 s in, 9 s there, 9 s out, every 40 s | smooth step per point, outwards from l'Avançada |
| Field, one form to another | The scroll, 2.8 s at the fastest | same |
| Readings | 0.42 s time constant | exponential |
| Receiver follows the pointer | 0.16 s time constant | exponential |
| Trace falls flat | 0.5 s time constant | exponential |
| Arriving | 10 s, outwards from l'Avançada | 1 mile per second |

### Limits

| | On every screen |
| --- | --- |
| Mean brightness, 0 to 255 | 7 to 16. uixmat.dev measures 7 to 19 |
| Text | 11.5 to 13 px. uixmat.dev uses 11 to 22 px |
| Covered by words | Under 7% at 1440 × 900, under 15% at 390 × 844 |
| Parts at a time | 1 |
| Fields of points | 1 |
| Forms at a time | 1 |
| Accent colours, cards, sections, icons | 0 |

### Base styles

Complete in `src/app/globals.css`. The part everything rests on:

```css
@theme {
  --color-void: #040506; --color-ink: #d9dddf; --color-dim: #8d9396; --color-hair: rgb(217 221 223 / .32);
  --ease-calm: cubic-bezier(.22, .61, .2, 1);
}
/* svh and lvh: a phone's address bar moves nothing */
:root { --head: 28px; --side: 32px; --key: 76px; --under: 88px; --strip: 64px; --foot: 24px; --size: 12px; --num: 11.5px }

/* the field stays; everything else passes over it */
.field { position: fixed; inset: 0 0 auto; height: 100lvh; overflow: hidden }
.text { position: relative; z-index: 1; padding: 0 var(--side); pointer-events: none }
.top { position: fixed; inset: 0 0 auto; display: flex; justify-content: space-between; padding: var(--head) var(--side) 0 }

/* 87.5% of the screen is what the space bar scrolls: one press, one part. --rows is the height of the longest one */
.part { height: 87.5svh; display: grid; grid-template-columns: var(--key) minmax(0, 1fr); align-items: start }
/* --a and --b, 0 to 1, come from the scroll */
.part > * { position: sticky; top: calc(100svh - var(--under) - var(--rows, 40px)); opacity: var(--a, 1) }
.part.on > * { pointer-events: auto }
.more { display: block; color: var(--color-dim); text-wrap: balance; opacity: var(--b, 1) }

/* --s, 0 to 6, is where the page is */
.scale { position: fixed; top: calc(50svh - 84px); inset-inline-end: var(--side); display: grid; justify-items: end }
.scale :is(a, button) { position: relative; width: 24px; height: 24px; pointer-events: auto }
.scale i { transform: translateY(calc(var(--s, 0) * 24px)) }
.trace { position: fixed; top: calc(100svh - var(--strip)); inset-inline: var(--side) }
```

---

## 7. In the code

| Piece | Where |
| --- | --- |
| Words | `src/i18n/`, one file for each language |
| Name, coordinates, contact, Restaurante Rafa | `src/data/profile.ts` |
| Tokens, type, layout, the versions without WebGL and without JavaScript | `src/app/globals.css` |
| The page: words, scale, trace | `src/components/Signal.tsx` |
| Language and direction, before the first paint | `src/components/Boot.tsx`, `src/state/` |
| Scroll, words in and out, scale | `src/field/parts.ts` |
| Forms, cameras, receiver, bearings, trace, clock | `src/field/Readings.ts` |
| Points, relief, glow | `src/field/Field.ts`, `glsl.ts`, `points.ts` |
| Maps and stills | `src/field/`. After `study/bake.py`, copy `bay.png`, `island.png` and `bay.json` there |
| The cove | `src/components/Cove.tsx`, `src/scene/`, `src/three/`, `src/state/afloat.ts`: [all of it](cove.md#5-in-the-code) |
| Title, description, shared links, icon | `src/app/layout.tsx`, `public/preview.jpg`, `src/app/icon.svg` |
| Legal texts, and the page for a wrong address | `src/app/legal/[doc]/page.tsx`, `src/app/not-found.tsx` |

Where the site differs from the study:

- The document itself scrolls, not a box inside it. Heights are in `svh` and the field is 100 `lvh` high.
- One language is in the page at a time. In any language but Spanish the words wait until the script has put their translation in, three seconds at most, so that no Spanish flashes by.
- `?lang=` in an address wins over the remembered choice, and follows when another language is chosen.
- What the older version of the site kept in the browser is reduced to the language.
- A third line under the position leads out to the cove. On a phone the field makes room for it and sits 10 px lower.

What was checked, and what was not, is in the [README](../../README.md#checked).

### To confirm

- The interval between Formentor's four flashes. Drawn at 3 s; the published character gives only the 20 s period.
- Catalan, Arabic and French, read by a native speaker.
