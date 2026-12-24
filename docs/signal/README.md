# Signal

The design of isma.page: content, direction and structure. The site is built from it; [chapter 7](#7-in-the-code) says where each piece lives.

The art is the name. The page opens on ISMAEL AISH GHALI, as wide as the screen, with one quiet line under it. The bay of Pollença at night, lit by its two lighthouses, comes out of the letters point by point and runs on through them. Then the screen stays, and seven short facts pass through it, one at a time; for each the same points take another form.

It is an introduction, not an offer. Nothing on the page sells, and nothing asks for anything.

- The study the field was built from: [`study/`](study/). Serve the folder and open `index.html` (`python3 -m http.server`). It is older than the first screen.
- The copy approved for the facts, in five languages: [`copy.json`](copy.json). The site reads its words from `src/i18n/`.
- The cove to sail in, one line away from this page: [`cove.md`](cove.md).
- What a computer, a tablet and a phone draw of it, how, and at what cost: [`rendering.md`](rendering.md).

---

## 1. Content

### Same in every language

| Where | Text |
| --- | --- |
| Name | ISMAEL AISH GHALI, drawn; read out as Ismael Aish Ghali. In Latin letters in every language |
| Under it | Palma, and its coordinates: 39°34′N 002°39′E |
| Position, after the first screen | 39°54′N 003°04′E |
| Place | Port de Pollença |
| On the two lights | Oc(2) 8s 29m · Fl(4) 20s 210m |
| Trace | 0.125 Hz · 0.050 Hz · the time in Mallorca |
| Contact | [WhatsApp](https://wa.me/34692577335) · +34 692 577 335 · ismaelaish11@gmail.com · [Instagram @isma.aish](https://www.instagram.com/isma.aish/) |
| Link | [Restaurante Rafa](https://rafarestaurante.com) |

The decimal mark follows the language: comma in Spanish, Catalan and French, point in English and Arabic. In the tables below, each row is one part, in the order of the scroll. The keys are also the names on the scale. Under the fact about sailing stands a third line: what the bay answers, and how to ask it.

### Spanish

| Key | Fact | Second line |
| --- | --- | --- |
| Nombre | Palma, Mallorca 39°34′N 002°39′E | Desliza |
| Idiomas | Castellano · Català · English · العربية · Français | |
| Vela | Regatista y monitor de vela ligera, RCN Puerto de Pollença | Primero se mira. Luego se corrige pronto, y poco.<br>Pasa el cursor por la bahía: demora y distancia a cada faro. *Or* Toca la bahía: demora y distancia a cada faro. |
| Código | Desde los 13 años | Esta página: TypeScript y Three.js. |
| Estudios | 2.º de Bachillerato, Ciencias | Con Física y Matemáticas. |
| Rumbo | Ingeniería Electrónica | Lo que hay debajo del software. |
| Webs | Restaurante Rafa, Palma, 2025 | Diseño y código, para negocios de la isla. |
| Contacto | WhatsApp · +34 692 577 335 · ismaelaish11@gmail.com · Instagram @isma.aish · Legal | |

Trace, when the land hides Formentor: oculto.

### Catalan

| Key | Fact | Second line |
| --- | --- | --- |
| Nom | Palma, Mallorca 39°34′N 002°39′E | Llisca |
| Idiomes | Castellano · Català · English · العربية · Français | |
| Vela | Regatista i monitor de vela lleugera, RCN Puerto de Pollença | Primer es mira. Després es corregeix aviat, i poc.<br>Passa el cursor per la badia: demora i distància a cada far. *Or* Toca la badia: demora i distància a cada far. |
| Codi | Des dels 13 anys | Aquesta pàgina: TypeScript i Three.js. |
| Estudis | 2n de Batxillerat, Ciències | Amb Física i Matemàtiques. |
| Rumb | Enginyeria Electrònica | El que hi ha sota el programari. |
| Webs | Restaurante Rafa, Palma, 2025 | Disseny i codi, per a negocis de l'illa. |
| Contacte | WhatsApp · +34 692 577 335 · ismaelaish11@gmail.com · Instagram @isma.aish · Legal | |

Trace, when the land hides Formentor: ocult.

### English

| Key | Fact | Second line |
| --- | --- | --- |
| Name | Palma, Mallorca 39°34′N 002°39′E | Scroll |
| Languages | Castellano · Català · English · العربية · Français | |
| Sailing | Dinghy racer and instructor, RCN Puerto de Pollença | Look first. Then correct early, and only a little.<br>Move over the bay: bearing and distance to each light. *Or* Touch the bay: bearing and distance to each light. |
| Code | Since the age of 13 | This page: TypeScript and Three.js. |
| Studies | Bachillerato, sciences, final year | With physics and mathematics. |
| Heading | Electronic engineering | What lies under the software. |
| Websites | Restaurante Rafa, Palma, 2025 | Design and code, for businesses on the island. |
| Contact | WhatsApp · +34 692 577 335 · ismaelaish11@gmail.com · Instagram @isma.aish · Legal | |

Trace, when the land hides Formentor: obscured.

### Arabic

| Key | Fact | Second line |
| --- | --- | --- |
| الاسم | بالما، مايوركا 39°34′N 002°39′E | مرّر للأسفل |
| اللغات | Castellano · Català · English · العربية · Français | |
| الإبحار | متسابق ومدرّب على القوارب الشراعية الصغيرة، RCN Puerto de Pollença | المراقبة أولًا. ثم تصحيح مبكر، وقليل.<br>مرّر المؤشر فوق الخليج: الاتجاه والمسافة إلى كل منارة. *Or* المس الخليج: الاتجاه والمسافة إلى كل منارة. |
| البرمجة | منذ سن 13 | هذه الصفحة: TypeScript وThree.js. |
| الدراسة | السنة الثانية من البكالوريا العلمية | مع الفيزياء والرياضيات. |
| الوجهة | هندسة الإلكترونيات | ما يوجد تحت البرمجيات. |
| المواقع | Restaurante Rafa، بالما، 2025 | تصميم وبرمجة، لأعمال تجارية في الجزيرة. |
| تواصل | WhatsApp · +34 692 577 335 · ismaelaish11@gmail.com · Instagram @isma.aish · قانوني | |

Trace, when the land hides Formentor: محجوب.

### French

| Key | Fact | Second line |
| --- | --- | --- |
| Nom | Palma, Majorque 39°34′N 002°39′E | Défiler |
| Langues | Castellano · Català · English · العربية · Français | |
| Voile | Régatier et moniteur de voile légère, RCN Puerto de Pollença | D'abord regarder. Ensuite corriger, tôt et peu.<br>Passez le curseur sur la baie : relèvement et distance de chaque phare. *Or* Touchez la baie : relèvement et distance de chaque phare. |
| Code | Depuis l'âge de 13 ans | Cette page : TypeScript et Three.js. |
| Études | Bachillerato scientifique, dernière année | Avec physique et mathématiques. |
| Cap | Ingénierie électronique | Ce qu'il y a sous le logiciel. |
| Sites | Restaurante Rafa, Palma, 2025 | Conception et code, pour des entreprises de l'île. |
| Contact | WhatsApp · +34 692 577 335 · ismaelaish11@gmail.com · Instagram @isma.aish · Légal | |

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

- **Spanish:** La bahía de Pollença de noche, dibujada con puntos de luz que salen del nombre y, al avanzar por la página, van a la deriva. La iluminan dos faros, cada uno a su ritmo: Punta de l'Avançada, dos ocultaciones cada 8 segundos; Formentor, cuatro destellos cada 20 segundos.
- **Catalan:** La badia de Pollença de nit, dibuixada amb punts de llum que surten del nom i, en avançar per la pàgina, van a la deriva. La il·luminen dos fars, cadascun al seu ritme: Punta de l'Avançada, dues ocultacions cada 8 segons; Formentor, quatre llampades cada 20 segons.
- **English:** The bay of Pollença at night, drawn in points of light that come out of the name and, further down the page, drift. Two lighthouses light it, each at its own rhythm: Punta de l'Avançada, two occultations every 8 seconds; Formentor, four flashes every 20 seconds.
- **Arabic:** خليج بولينسا ليلًا، مرسوم بنقاط من الضوء تخرج من الاسم، ثم تنجرف ببطء مع التقدّم في الصفحة. تضيئه منارتان، لكل منهما إيقاعها: Punta de l'Avançada، احتجابان كل 8 ثوانٍ؛ Formentor، أربع ومضات كل 20 ثانية.
- **French:** La baie de Pollença la nuit, dessinée en points de lumière qui sortent du nom puis, plus bas dans la page, partent à la dérive. Deux phares l'éclairent, chacun à son rythme : Punta de l'Avançada, deux occultations toutes les 8 secondes ; Formentor, quatre éclats toutes les 20 secondes.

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

Tone: a signature on a chart, and an instrument left running beside it. It drifts, answers with a number or a short line, and drifts again.

### The name

It is the largest thing on the page and the first: the art, not a heading over it.

| | |
| --- | --- |
| Letters | Six Caps, by Vernon Adams (SIL Open Font License). The page loads no font for it: [`letters.py`](letters.py) writes the outlines of the three words into `src/data/letters.ts`, and they are in the HTML |
| Width | The whole screen between the margins, always |
| Lying screens | One line. The spaces between the words are the typeface's own |
| Upright screens | Two lines, each as wide as the screen: ISMAEL, AISH GHALI |
| Height | As the typeface draws it, but at most 60% of the screen and never higher than the way out to the cove. Then the letters get lower, not narrower |
| Colour | `ink` on the void. Where the bay runs through them the points are dark on the letters: `mix-blend-mode: difference`, as ink on a paper chart |
| Under it | One line: Palma, and where that is. Nothing beside it but the way on and the way out to the cove |
| Later | In small at the top of the page, 26 px high, as a signature: the way back to the first screen, and home from the legal pages and the 404 |

On a small screen points lie so close together that a ridge would be as bright as the letters. There the bay keeps less of its light from the upper edge of the name down, 38% at 390 × 844. Along the letters, in fields of 20 px, light and dark are at least 3 : 1 apart in 93 to 98% of them, on every screen and every tier.

### Palette

| Token | Value | Use | On void |
| --- | --- | --- | --- |
| `void` | `#040506` | The whole page | |
| `ink` | `#e4e8ea` | Name, facts, position, readings, the current language, the block on the scale | 16.5 : 1 |
| `dim` | `#a9afb2` | Keys, second lines, contact, names on the scale, trace labels | 9 : 1 |
| `line` | `rgb(228 232 234 / .5)` | The line under what can be pressed, the scale | 4.5 : 1 |
| Points | `rgb(189 201 209)` × light received | The cloud and everything it forms | |
| Lamp | `rgb(255 251 242)` | The two lights, and the points Formentor flashes on | |

One theme. No accent colour. Measured on the drawn page, with the field behind them, no word is under 7 : 1.

### Typography

| | Face | Wide | Upright | Low | Use |
| --- | --- | --- | --- | --- | --- |
| Facts | IBM Plex Sans 400 | 28 / 36 px | 21 / 28 px | 20 / 26 px | The one thing on the screen. 18 / 24 px where it is both narrow and low |
| Links in a row | IBM Plex Sans 400 | 21 px | 18 px | 18 px | Languages, contact |
| Text | IBM Plex Sans 400 | 16 / 24 px | the same | the same | Keys, second lines, everything else in words |
| Scale | IBM Plex Sans 400 | 15 / 22 px | the same | the same | The names of the parts |
| Numbers | IBM Plex Mono 400, tabular | 15 px | 14 px | 15 px | Position, bearings, characters, frequencies, clock |
| Arabic | IBM Plex Sans Arabic 400 | the same sizes | | | Arabic text, inside both stacks |

Nothing is smaller than 14 px, on the canvas and in the cove too. One weight, sentence case. "Upright" is a screen narrower than 41 : 50, or under 560 px wide; "low" is under 480 px high.

### Space

- Margins: 26 px top, 32 px sides, 24 px bottom. Upright screens: 14 / 20 / 20.
- Nothing has a surface of its own: the field runs under everything, edge to edge.

---

## 3. Information architecture

One screen that stays. First the name, then seven facts that pass through it, one at a time, in one place. The page is seven and an eighth screens long.

| | Part | Words | The field |
| --- | --- | --- | --- |
| 0 | Nombre | Palma, its coordinates, the way on | The bay comes out of the letters, and stays behind them |
| 1 | Idiomas | The five languages | The cloud. Every 40 s, for a while, the bay |
| 2 | Vela | Fact, second line, what the bay answers | The bay, held |
| 3 | Código | Fact, second line | Raster |
| 4 | Estudios | Fact, second line | Waves |
| 5 | Rumbo | Fact, second line | Signal |
| 6 | Webs | Restaurante Rafa, second line | The island |
| 7 | Contacto | WhatsApp, phone, mail, Instagram, legal texts | The cloud, farther away and thinner |

Always there: the way out to the cove and the scale. From the first fact on also the name in small, the position and the trace.

### Scroll

- A part takes 87.5% of the height of the screen, about what the space bar moves: one press, one part.
- The scroll is free. No stops, no snapping, nothing takes over the wheel.
- The words of a part keep their place. Only their opacity changes, with the scroll itself: full round the middle of the part, gone at its border. The second line follows the first.
- Between two parts there are no words, only the cloud.
- The scale along the lower edge shows where the page is, as the scale round a chart does: one division for each part, a block of ink over the current one, and its name above it. From the first fact on a wide screen names them all; on the first screen, and up to 860 px, the others show their names to a pointer. A press goes there.
- **The way on:** "Desliza" and an arrow, at the end of the quiet line. Every 2.6 s a lead goes down along it. A press goes to the first fact.
- Changing the language or turning the phone keeps the place. Tab reaches the words of every part and brings that part into place.

| Address | Content |
| --- | --- |
| `/` | Spanish. `/?lang=ca`, `en`, `ar`, `fr` for the others; the last choice is remembered |
| `/#lang`, `#sail`, `#code`, `#study`, `#head`, `#web`, `#reach` | The same page, at that part. `#name` is the first screen |
| `/?mode=world` | The cove, over the same screen |
| `/legal/aviso-legal`, `/legal/privacidad`, `/legal/cookies` | Text on void, same margins and size, one column of 62 characters, the name in small as the way back |
| Any other | "Fuera de carta." and "Volver a la carta", in the five languages; the name in small, linked home |

Not on the site: menu, sections, footer, services, project page, form, photographs, theme switch, loading screen, notices. Sound only in the cove.

---

## 4. Hierarchy and placement

The first screen:

```
                                                                        Navegar la cala

                          the bay, with both lights over the letters


█ █▀▀ █▄ ▄█ ▄▀▄ █▀▀ █       ▄▀▄ █ █▀▀ █ █       █▀▀ █ █ ▄▀▄ █   █
█ ▀▀█ █ ▀ █ █▀█ █▀  █       █▀█ █ ▀▀█ █▀█       █ █ █▀█ █▀█ █   █
▀ ▀▀▀ ▀   ▀ ▀ ▀ ▀▀▀ ▀▀▀     ▀ ▀ ▀ ▀▀▀ ▀ ▀       ▀▀▀ ▀ ▀ ▀ ▀ ▀▀▀ ▀
Palma, Mallorca  39°34′N 002°39′E                                             Desliza ↓

Nombre
████████████▒▒▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒▒▒▒▒
```

Every other one:

```
ISMAEL AISH GHALI                                                       Navegar la cala
Palma, Mallorca                                                 39°54,3′N 003°05,2′E
                                                                       Port de Pollença

                                     the field

Vela       Regatista y monitor de vela ligera, RCN Puerto de Pollença
           Primero se mira. Luego se corrige pronto, y poco.
           ╬ Pasa el cursor por la bahía: demora y distancia a cada faro.

0,125 Hz   ▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔▔▔▔▁▔▁▔▔▔       12:41:07
0,050 Hz   ───────────────────────────────────────────────────────────────────     oculto

Nombre     Idiomas    Vela       Código     Estudios   Rumbo      Webs       Contacto
           ▒▒▒▒▒▒▒▒▒▒▒███████████▒▒▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒▒▒▒▒
```

| Order | Element | Place | Tone |
| --- | --- | --- | --- |
| 1 | Name (`h1`) | The first screen, margin to margin, 124 px above the edge | `ink` |
| 2 | Palma and its coordinates; the way on | Right under it, start and end | `ink` |
| 3 | From the first fact on: the name in small, the way back to it; Palma | Top, start | `ink`, `dim` |
| 4 | The way out to the cove, then position and place | Top, end. On the first screen the position comes only when the bay is asked | `ink`, `ink`, `dim` |
| 5 | The part: key, fact, second line | Bottom, start. Key in a 112 px column. All parts end on one line, 148 px above the edge | Key `dim`, fact `ink`, second line `dim`, what the bay answers `ink` |
| 6 | Trace of both lights, clock | 42 px strip over the scale | `dim`, lines at 50 to 100% |
| 7 | Scale: eight divisions, 9 px high, every second one filled; the block; the names | Margin to margin along the lower edge | `line`, block `ink`, current name `ink`, the others `dim` |
| | Light characters | Beside each light, while the field has a form | `ink` |

This is also the reading order; Tab comes to the way out to the cove first. The trace, the clock and the light characters are hidden from screen readers; the field carries a description.

- **Upright or under 560 px wide:** the name in two lines, 146 px above the edge; the way on under the quiet line. The key stands over its fact. Contact and languages take as many lines as they need, 44 px each.
- **Under 480 px high:** the name takes half the height. No trace. The field moves aside from the words, 6% of the width and 5% of the height. Position and place in one line.
- **Under 350 px wide:** no Palma under the name in small.
- **Both narrow and low** (560 × 480 px; a split screen, or a page enlarged three or four times): facts at 18 / 24 px, and their key only on the scale. No position, no place, no Palma at the top. The way on stands beside the quiet line. At 320 × 256 px, which is 400%, everything is still there.
- **Arabic:** the whole layout mirrors, the scale stands on the left. Position, phone, characters, trace and clock stay left to right. The field never mirrors.

---

## 5. The field

### Subject

Points, between 30,000 on a phone and 190,000 on a large, fine screen: [how many, and why](rendering.md). Loose, they are a cloud. Together, they are the bay of Pollença between Port de Pollença and Cap de Formentor: real relief, real coordinates, real lights. The boat, the helm and the marks are not here but in the [cove](cove.md); while one is on the screen, the other rests.

The name is made of the same points: they come out of it on opening, and it turns to points when the page moves on.

| | |
| --- | --- |
| Area | 16.2 × 11.2 nautical miles round 39°54.2′N 003°08.3′E |
| Drawing | Rows of points along parallels of latitude, 141 m apart on the sea and 70 m on land; on a phone 188 and 94 m. More of them on steep ground, and closest along the shoreline and the ridges, which a coast is known by |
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
| Points | Softer than in the forms: half of them under about 3 px, one in ten over 7. The larger, the fainter |
| Light | Both lights fall on the cloud too: eclipses and flashes cross it |
| One in seven | Never settles. While a form holds, it stays adrift round it at 45% of its light |

At the languages, the cloud gathers into the bay every 40 s, with every second group of Formentor's flashes: 5 s to form, outwards from l'Avançada, 9 s there, 9 s to let go, the farthest points first, 17 s of cloud.

### Light

| | Punta de l'Avançada | Cap de Formentor |
| --- | --- | --- |
| Position | 39.8997 N 3.1106 E, 29 m | 39.9610 N 3.2118 E, 210 m |
| Character | Oc(2) 8s: light 4.5, dark 1, light 1.5, dark 1 | Fl(4) 20s: flashes at 0, 3, 6 and 9 s, each with a short afterglow |

- Only what each light can see is lit, by line of sight over the relief. The rest stays at a faint base: 0.51, against 4.1 for light received; behind the name 0.8 and 6.3; at the languages and between two parts, where the cloud is loose and crowds as it folds, 0.38 and 3. On small screens, where points lie closer together, all of them drop by up to 28%.
- Light travels at 1 nautical mile per second. Eclipses and flashes cross the bay as rings.
- Gusts drift over the sea and break its brightness.
- No two points are alike: a few have several times the light of the others, and are wider for it.
- Glow: on a strong computer the brightest points give a faint light round them, about 14 px far. Elsewhere the points themselves are a little brighter instead.
- Depth of field: sharp at the distance the camera looks at. Towards the near and far edges points open by up to 2.5 px and dim to match.

### Forms

The scroll sets a form and breaks it again.

| Part | Form | Read on it |
| --- | --- | --- |
| Nombre | **The bay**, held, both lights over the letters | The point under the receiver |
| Idiomas | **The cloud**, and now and then the bay | The point under the receiver |
| Vela | **The bay**, held, the camera 2 miles closer | Bearings from the club: `104° 1.2 M` to l'Avançada; `060° 6.7 M` to Formentor, dotted, behind the land. A ring opens round the club until the receiver has been moved once |
| Código | **Raster.** The bay flat, one dot to a cell of 141 m, two on land, as bright as its height | A line reads it from north to south, with the latitude of its row |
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
| Nombre | 3° · 30° · 13.6 M | 44° · 42° · 38.4 M |
| Idiomas | 0° · 34° · 16.4 M | 42° · 43° · 32.0 M |
| Vela | 4° · 31° · 14.6 M | 46° · 41° · 27.5 M |
| Código | 0° · 60° · 19.6 M | 42° · 70° · 33.3 M |
| Estudios | −6° · 42° · 16.8 M | 42° · 52° · 32.0 M |
| Rumbo | −14° · 32° · 16.2 M | −10° · 38° · 30.1 M |
| Webs | 0° · 46° · 18.8 M | 0° · 58° · 58.6 M |
| Contacto | −8° · 30° · 27.0 M | 34° · 40° · 48.0 M |

- Behind the name the bay sits high: on a wide screen a third of the way up from the middle, on an upright one so that both lights stand over the letters. Its distance follows from that.
- Upright, the picture of a fact is centred between the name in small and the words, and the distance follows the space there.
- Between two parts the camera moves with the points, in the same 2.8 s.
- Drift: ±2.6° of heading in 214 s, ±1.1° of height in 295 s.
- It never follows the pointer or the tilt of a phone. The scroll only sends it from one view to the next.

### Arrival

**The name is there with the first paint.** It needs nothing but the page's own file: no font, no script, no style from elsewhere. The quiet line stands under it, and the arrow of the way on. The screen is never empty and never waits.

When the field is ready its points stand unseen inside the letters, each in the one nearest to its place in the bay. L'Avançada lights, and as its first light crosses the bay, this once at 2.3 miles a second, the points come out of the letters to meet it. The first arrive after a second, the last after five. Then Formentor flashes. Nothing announces it, and nothing waits for it.

Opened further down, at `/#web` for instance, the field is simply there.

### Leaving

As the page moves on, the type fades between 6 and 30% of the way to the first fact, and points take its place, half of them all, on a phone every one: they stand in the shape of the letters, let go from the top down, and drift off with the current. At two thirds of the way they are gone. Scrolled back, they come together again.

### Pointer: a receiver

Over the field the pointer is a crosshair, and the point under it is read. A finger does the same with a tap, or drawn sideways; up and down it scrolls.

- two bearings with their distances, `253° 5.8 M`, solid to a light that can be seen from there and dotted to one that cannot;
- its position and height above the sea, at the top, on the first screen too;
- the trace as that point receives it: both signals late by their distance, flat and marked `oculto` where the land is in the way;
- the points within about a mile of it: out of the cloud, they settle into the land and sea that are there.

It reads the cloud, the bay, the raster and the waves. On the signal and the island there is nothing to receive, and the pointer is an ordinary arrow.

It lets go when the page scrolls, when the pointer leaves the field, after 9 s without moving, or 6 s after a tap. A finger that scrolls asks nothing.

That this can be done is said once, in words, under the fact about sailing, with the same cross that stands in the bay. It says "cursor" to a mouse and "touch" to a finger.

### Behind the words

- The field drops to a tenth of its brightness behind the words at the top, the quiet line, the place of the parts, the trace and the scale, with a wide, soft edge. Not behind the large name: there the two are one picture.
- Lines and lamps die out before they reach a word.
- A reading takes the first free spot near its line. With none free, it is not printed.

### Without motion, without WebGL

- **Reduced motion:** one still frame for each part. On opening the bay, whole, behind the name; at the languages three quarters gathered. L'Avançada lit, Formentor at half. Nothing comes out of the letters, no lead goes down the arrow. Words and forms change at once, halfway between two parts. No drift, no gliding, no reading line. The pointer still answers and the clock runs. It follows the setting while the page is open.
- **No WebGL, or a browser that hides the map's pixels from the page:** `still-wide.webp` behind the name, on an upright screen `still-tall.webp` at 70% of its light; behind the facts at 28%. The words come and go with the scroll as before. No trace, no light characters, no hint of something to ask.
- **No JavaScript:** the same first screen in Spanish, over the still, and under it all the facts as one list.

### Budget

- A first visit downloads 468 kB in all. Before the first paint 198 kB: page 7, with the name drawn in it, style 8, fonts 62, script 121. After it 270 kB: Three.js 148, the field 19, the maps 103. The cove adds 36 kB, and only for those who go there.
- The points are made a little at a time, never more than about 9 ms in one go, so that the page moves meanwhile. Each finds its place in the letters once, 5 to 20 ms for all of them, and again when the screen changes its size.
- Pixel ratio 2 at most, and on every tier a limit to the pixels as well. Up to 100 pictures a second; left alone for 4 s, half of them, except on a strong computer; none in a hidden tab.
- What a device gets is guessed, checked over its first second, and then stays. After that two slow seconds take it a tier down, and nothing takes it up again. It is counted by how often the browser asks for a picture, so a screen of 40 or 48 Hz is not taken for a slow device.
- In the maps, under 3 of 255 is sea: private modes alter pixels slightly, and no coast may move.

### In Three.js

What follows is how the forms are made. Dots, light, tiers and pixels are in [Rendering](rendering.md).

- `Points` with a `ShaderMaterial` (`src/field/glsl.ts`), a soft dot out of a small texture, `depthWrite: false`. On a strong computer they add up in a half-float buffer; elsewhere each takes only what is left to white.
- 14 numbers per point: position, light from each lamp, base, seed, sea, rank, its place and brightness on the island, and how many points it stands for where they lie close. And two more, `aName`, its place in the letters: `src/field/letters.ts` draws the name as it stands on the screen, picks a place in the ink for every point, and gives each the one that lies nearest to it, column by column. It is done again when the name changes its size.
- The letters that let go are a third `Points`, over the first half of the list, on a phone over all of it, with `uGo` from 0 to 1.
- Six numbers from 0 to 1 carry every change: `uHold` for the bay, `uForm` for raster, waves, signal and island, `uThin` for the cloud at the end. With all of them at 0 there is only the cloud. Each point starts later the farther it is from l'Avançada.
- The relief of the bay and of the island as two `Mesh`es with `colorWrite: false`, drawn first, just below the points. They rise at the end of a change and sink at once when the points let go.
- The scroll reaches the field as one number, `parts.s`: 0 on opening, 7 at the end.
- Units are nautical miles, `z` up. `PerspectiveCamera(26)`; the off-centre framing with `setViewOffset`.
- Bearings, readings, lamps and trace on a 2D canvas above.
- When the graphics card drops the page, the still takes over until the field is back.

---

## 6. CSS, motion and interaction

### Rules

1. The name is the art. Nothing on its screen competes with it: one line under it, the way on, the way out.
2. The canvas is the page. No cards, borders, fills, shadows, blur, gradients, rounded corners, photographs or icons over it.
3. After the name one fact at a time is large; everything else is one size, one weight, three tones. Nothing is under 14 px, no word under 4.5 : 1.
4. The middle of the screen is never used for words. Nothing small hangs on the edge of a phone.
5. What can be pressed says so before it is touched: a line under it, always. A pointer makes the line stronger, and a press turns the word over, light on dark to dark on light. After a tap nothing stays lit. A word does not move, grow or slide.
6. The page says where it is, on the scale, and that it goes on, on the first screen.
7. No link looks like a button, and none asks for anything. The label is the name of the thing, or of what it does. Contact is four links in a row, at the end.
8. Every number is measured or published. Nothing blinks or counts for decoration.
9. On the page the scroll is the only control. Words fade where they stand; nothing slides in, snaps or takes over the wheel. No loading screen, no intro to sit through, no sound, no custom cursor beyond the crosshair. The helm, the clock and the sound belong to the cove.
10. Left alone, the points drift and the two lights keep their rhythm. The camera drifts too slowly to notice.
11. One thing at a time: one part, one form, one reading. The points are rearranged, never swapped.
12. Touch areas are 44 px high round every word for a finger, 48 px on the scale. Focus is a 2 px `ink` outline, 4 px away, and brings its part into place.
13. If something can be left out, it is.

### Motion

| What | Time | Curve |
| --- | --- | --- |
| Text colour, underline | 240 ms; a press, at once | `cubic-bezier(.22, .61, .2, 1)` |
| Names on the scale, position, trace | 420 ms | same |
| Points out of the letters, on opening | 5 s | smooth step per point, as l'Avançada's light comes near |
| Name, and the points it turns to | The scroll | smooth step |
| Lead on the arrow | 2.6 s | `cubic-bezier(.22, .61, .2, 1)` |
| Ring round the receiver | 2.6 s, until it has been moved | linear |
| Words of a part | No time of their own: the scroll | smooth step |
| Block on the scale | The scroll | linear |
| The cloud | 30 to 80 s for each wave of the current | sine |
| The bay, at the languages | 5 s in, 9 s there, 9 s out, every 40 s | smooth step per point, outwards from l'Avançada |
| Field, one form to another | The scroll, 2.8 s at the fastest | same |
| Readings | 0.42 s time constant | exponential |
| Receiver follows the pointer | 0.16 s time constant | exponential |
| Trace falls flat | 0.5 s time constant | exponential |

### Limits

| | On every screen |
| --- | --- |
| Text | 14 px or more |
| Text on what is behind it | 4.5 : 1 or more. Measured: 7.9 |
| The letters of the name against the bay | 3 : 1 or more along at least 90% of their edges |
| For a finger | 44 px or more in height; 48 on the scale, 58 on the buttons of the cove. In a window under 560 × 400 px, 34 |
| Parts at a time | 1 |
| Fields of points | 1 |
| Forms at a time | 1 |
| Accent colours, cards, sections, icons | 0 |

### Base styles

Complete in `src/app/globals.css`. The part everything rests on:

```css
@theme {
  --color-void: #040506; --color-ink: #e4e8ea; --color-dim: #a9afb2; --color-line: rgb(228 232 234 / .5);
  --ease-calm: cubic-bezier(.22, .61, .2, 1);
}
/* what stands on the lower edge, from the bottom: the scale (--rail), the trace (--strip), the words, --under above the
   edge; on the first screen the name, --base above it. svh and lvh: a phone's address bar moves nothing */
:root { --head: 26px; --side: 32px; --key: 112px; --rail: 68px; --strip: 42px; --under: 148px; --base: 124px;
        --size: 16px; --num: 15px; --fact: 28px; --lead: 36px; --press: 32px }

/* the field stays; everything else passes over it */
.field { position: fixed; inset: 0 0 auto; height: 100lvh; overflow: hidden }

/* the name lies over the field, and the points are dark on it. --n, 1 to 0, comes from the scroll */
.name { position: fixed; z-index: 1; inset: 0 var(--side) auto; height: calc(100svh - var(--base)); display: flex; flex-wrap: wrap;
        align-content: flex-end; justify-content: space-between; mix-blend-mode: difference; opacity: var(--n, 1) }

/* 87.5% of the screen is what the space bar scrolls: one press, one part. --own is the height of its words */
.part { height: 87.5svh; display: grid; grid-template-columns: var(--key) minmax(0, 1fr); align-items: start }
/* --a and --b, 0 to 1, come from the scroll */
.part > * { position: sticky; top: calc(100svh - var(--under) - var(--own, 40px)); opacity: var(--a, 1); font-size: var(--fact) }
.more { display: block; font-size: var(--size); color: var(--color-dim); opacity: var(--b, 1) }

/* what can be pressed */
.link, .line :is(a, button) { text-decoration: underline 1px var(--color-line); text-underline-offset: .34em }
:is(.link, .line a, .line button):active { color: var(--color-void); background: var(--color-ink) }

/* one division for each part. --s, 0 to 7, is where the page is */
.scale { position: fixed; top: calc(100svh - var(--rail)); inset-inline: var(--side); height: 48px; display: flex }
.scale i { position: absolute; bottom: 6px; inset-inline-start: calc(var(--s, 0) * 100% / 8); width: calc(100% / 8); height: 9px; background: var(--color-ink) }
```

---

## 7. In the code

| Piece | Where |
| --- | --- |
| Words | `src/i18n/`, one file for each language |
| Coordinates, contact, Restaurante Rafa, the order of the parts | `src/data/profile.ts` |
| The name: its outlines, the two sizes it is drawn in, the points in it | `src/data/letters.ts` (written by [`letters.py`](letters.py)), `src/components/Name.tsx`, `src/field/letters.ts` |
| Tokens, type, layout, the versions without WebGL and without JavaScript | `src/app/globals.css` |
| The page: words, scale, trace | `src/components/Signal.tsx`, `src/components/Words.tsx` |
| Language and direction, before the first paint | `src/components/Boot.tsx`, `src/state/` |
| Scroll, words in and out, scale | `src/field/parts.ts` |
| Forms, cameras, receiver, bearings, trace, clock | `src/field/Readings.ts` |
| Points, relief, dot, glow | `src/field/Field.ts`, `glsl.ts`, `points.ts`, `dot.ts`, `glow.ts` |
| What each device gets | `src/lib/tier.ts`, with `LEVELS` in `src/field/Field.ts` and `src/scene/quality.ts`: [Rendering](rendering.md) |
| Maps and stills | `src/field/`. After `study/bake.py`, copy `bay.png`, `island.png` and `bay.json` there |
| The cove | `src/components/Cove.tsx`, `src/scene/`, `src/three/`, `src/state/afloat.ts`: [all of it](cove.md#5-in-the-code) |
| Title, description, shared links, icon | `src/app/layout.tsx`, `public/preview.jpg`, `src/app/icon.svg` |
| Legal texts, and the page for a wrong address | `src/app/legal/[doc]/page.tsx`, `src/app/not-found.tsx` |

Where the site differs from the study:

- It opens on the name; the study opens on the cloud, with the name in small type.
- Larger type, lighter tones, the scale along the lower edge.
- Softer dots, more of them along the shoreline and the ridges, and an amount for each kind of device. The study draws the same 72,000 hard ones everywhere.
- The document itself scrolls, not a box inside it. Heights are in `svh` and the field is 100 `lvh` high.
- One language is in the page at a time. In any language but Spanish the words wait until the script has put their translation in, three seconds at most, so that no Spanish flashes by. The name does not wait.
- `?lang=` in an address wins over the remembered choice, and follows when another language is chosen.
- What the older version of the site kept in the browser is reduced to the language.
- A line at the top leads out to the cove.

What was checked, and what was not, is in the [README](../../README.md#checked).

### To confirm

- The interval between Formentor's four flashes. Drawn at 3 s; the published character gives only the 20 s period.
- Catalan, Arabic and French, read by a native speaker.
- The words added with the first screen: the key "Nombre", "Desliza", the two hints about the bay, and the description of the field.
