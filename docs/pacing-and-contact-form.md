# Pacing, chapters and the contact form

> Describes an earlier version of the site. In December 2026 it gave way to [Signal](signal/README.md).

A refinement pass on the editorial page after [the Darkroom & Grid restyle](darkroom-grid-restyle.md): clear separation between chapters, slower motion, longer copy, and a contact form that can deliver by email.

## 1. Where the form delivers

The form sends enquiries through [Web3Forms](https://web3forms.com) to the inbox its access key was created with. The key is `accessKey` in `src/config/contactForm.ts`. It is meant to be public: it can only send to that inbox. Never put an SMTP password or a private API key in this file, because all of it ships to the browser.

- **After each deploy that touches the form,** send one test enquiry from the live page and check the inbox **and the spam folder**.
- **To change the inbox,** create another key at web3forms.com with the new address and replace the old one.
- **To use Formspree instead,** set `endpoint` to your form URL (`https://formspree.io/f/…`) and leave `accessKey` empty.
- **With no key and no Formspree URL,** the form opens WhatsApp with the message written, plus an email link with the same text.

**Privacy:** visitors' names and contact details pass through Web3Forms. `/legal/privacidad` says so under "Datos tratados"; update that text if the fields or the service change. The rest of the page is still a placeholder for the legal adviser.

### How it behaves

| Situation | What the visitor sees | What happens |
| --- | --- | --- |
| Empty field, or an email/phone that isn't one | A message under each field; focus on the first | Nothing is sent |
| Sending | "Enviando…", `aria-busy`, fields read-only | One POST; repeated clicks are ignored |
| The service answers `success: true` | "Mensaje enviado" and an empty form | An email with Reply-To set to the visitor, if they left an email address |
| Any other answer, no network, or 15 s without one | "No se pudo enviar" and a `mailto:` link with the message written | Nothing typed is lost |
| Honeypot filled | The same failed state with the `mailto:` link | Nothing is posted |
| JavaScript off | The form opens the visitor's mail app | `formaction="mailto:…"` on the button |

There is one new required field, **Correo o teléfono**. Without it an enquiry could arrive by email with no way to answer it.

## 2. Chapters and transitions

| Piece | Where | What it does |
| --- | --- | --- |
| Chapter strip | `Chapter.tsx › ChapterStrip`, `.ed-strip` | `[0N]` + name + heading, sticky under the top bar, 1px rules |
| Tone shift | `.ed-section[data-tone]`, `.ed-surface` | `#070707` ↔ `#0E0E0D`; each surface crossfades (opacity only, 1.1 s) as its chapter becomes active |
| Contrast band | `Chapter.tsx › SailingBand`, `.ed-band` | One inverted strip that closes chapter 03, about sailing |
| Reveals | `useReveal.ts`, `.reveal`, `.reveal-fade` | IntersectionObserver; opacity 0.9 s and `translateY(16px → 0)` 1.1 s, 110 ms stagger, once |
| Progress line | `Chapter.tsx › ChapterProgress` | Hair-thin line under the top bar with a tick per chapter; the counter stays `01/05` → `05/05` |
| Spacing | `.ed-body`, `MEASURE` | `clamp(5rem, 12vh, 10rem)` padding, 62ch line length |
| Marquee | `Marquee.tsx` | 38 → 22 px/s; still holds on hover |

One curve everywhere: `cubic-bezier(0.22, 1, 0.36, 1)`. With **Motion** off or `prefers-reduced-motion: reduce`, everything is visible at once and nothing animates. Without JavaScript nothing is hidden: the hiding rule needs the `.js` class.

## 3. Copy

New text lives in the five dictionaries (`src/i18n`): `zones.<id>.entry`, `workflow.<step>.detail`, `sailing`, `contact.reply*`. It only uses facts already in `profile.ts` and the earlier copy. **Arabic, Catalan and French need a native review.**

## 4. QA checklist

Run on the static export (`npm run build:artifact`) in headless Chromium.

### Sections and transitions
- [x] Every chapter has its strip, 1px rules and its own tone.
- [x] The strip lands flush under the bar after a glide; the counter and course line follow.
- [x] Surfaces crossfade 1 ↔ 0.35; reveals run in order; 36 of 36 are visible after a full scroll.
- [x] Layout shift (CLS) while scrolling: 0.
- [x] Reduced motion: every reveal visible at load, no delays.

### Form (the service is mocked)
- [x] Validation, loading, success, HTTP 200 refusal, no network, honeypot, repeated clicks while sending and right after success.
- [x] Payload fields and Reply-To; the `mailto:` fallback carries the whole message.
- [x] Text typed before the scripts load is kept.
- [ ] **A real delivery to the inbox,** sent from the live page.

### Arabic and overflow
- [x] `عربي` sets `dir="rtl"`; strips, bio, form and progress line mirror. No reveal stays hidden after switching language.
- [x] Phone numbers and emails typed in Arabic read left to right.
- [x] 0px horizontal overflow: 1440 ES, 1440 night, 1440 AR, 900 FR, 390 ES.

### No regressions
- [x] 35/35 smoke checks: CTAs, course line, project drawer and `rafarestaurante.com`, copy buttons, Enfoque and Contacto drawers, lights, motion, five languages, Cala 3D mount and disposal, no console errors.
- [x] The 3D inspector and the drawers show the shared content with nothing hidden.

### Contrast (WCAG)
| Pair | Lights on | Lights off |
| --- | --- | --- |
| Muted text on the charcoal tone | 5.86 | 6.74 |
| Red text on the charcoal tone | 5.57 | 6.36 |
| Ink on the contrast band | 17.94 | 13.30 |
| Muted text on the contrast band | 7.11 | 8.44 |

### Still to check on real devices
- [ ] Safari and iOS: sticky strips under the bar, and the crossfade while scrolling.
- [ ] VoiceOver / NVDA on the form's status messages.
