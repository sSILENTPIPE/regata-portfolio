import type { Dict } from "./es";

/** English: full dictionary, and the fallback for the ar/fr stubs. */
const en: Dict = {
  meta: {
    title: "Ismael Aish Ghali · Regatta: web development & graphic design in Palma",
    description:
      "Interactive portfolio of Ismael Aish Ghali, independent web developer and graphic designer in Palma de Mallorca. Sail a 3D Mediterranean cove or read the editorial chart.",
  },
  common: {
    skip: "Skip to content",
    close: "Close",
    open: "Open",
    pending: "Pending confirmation",
    visitSite: "Visit site",
    back: "Back",
    language: "Language",
  },
  preloader: {
    label: "Calibrating instruments",
    steps: ["Compass", "Anemometer", "Log", "Nautical chart", "Ready"],
    start: "Set sail",
    startHint: "Press Enter or click to set sail",
    editorial: "I'd rather read: editorial chart mode",
  },
  hud: {
    kts: "KTS",
    hdg: "HDG",
    twa: "TWA",
    fps: "FPS",
    heel: "HEEL",
    wind: "Wind",
    chart: "Chart",
    editorial: "Editorial mode",
    quality: "Quality",
    qualityLevels: { low: "Low", med: "Med", high: "High" },
    audioOn: "Enable sound",
    mute: "Mute",
    unmute: "Unmute",
    arrive: "Press E or click the buoy to open",
    controls: "W/↑ trim · A D/← → helm · S/↓ ease sheet · Click or drag on the water to steer · 1–5 autopilot · C chart",
    inIrons: "In irons! Bear away to pick up speed",
    lowFps: "Performance is low on this device. Switch to low quality or editorial mode?",
    switchLow: "Low quality",
    visited: "visited",
    autopilot: "Autopilot",
  },
  zones: {
    start: {
      kicker: "01 · Start line",
      title: "Ismael Aish Ghali",
      lead: "Independent web developer and graphic designer in Palma de Mallorca.",
      body: [
        "I've been coding since I was 13. Today I design and build websites for local businesses, caring about every detail, from typography to the last millisecond of load time.",
        "I'm in my second year of Bachillerato (Sciences) and I'm aiming to study Electronic Engineering.",
      ],
    },
    marina: { kicker: "02 · Marina slip", title: "Client work", lead: "Real projects, live and in use.", body: [] },
    chart: { kicker: "03 · Chart table", title: "How I work", lead: "A clear course in four tacks, no surprises.", body: [] },
    lab: { kicker: "04 · Electronics bench", title: "Lab", lead: "The tools I use today, and the course toward electronic engineering.", body: [] },
    signals: { kicker: "05 · Signal flags", title: "Contact", lead: "Hoist flag K: “I wish to communicate with you.”", body: [] },
  },
  case: {
    roles: { design: "Design", development: "Development", publishing: "Publishing" },
    rafa: {
      summary:
        "Design and development of the Restaurante Rafa website: a clear online presence that presents the restaurant and helps guests find it.",
    },
    yearLabel: "Year",
    resultsLabel: "Results",
    testimonialLabel: "Testimonial",
    pendingNote: "This will be published once confirmed by the client.",
  },
  workflow: {
    talk: "A conversation to understand your business, your customers and what your site needs.",
    proposal: "A proposal with scope, timeline and a fixed price before any work starts.",
    first: "A first clickable version we review together and refine.",
    publish: "Launch, domain and handover, with everything ready to run.",
  },
  lab: {
    webTitle: "Web",
    designTitle: "Design",
    studiesTitle: "Sciences Bachillerato",
    goalTitle: "Next heading",
    goal: "Electronic Engineering: understanding the hardware under the software.",
    projectsTitle: "Electronics projects",
    projectsPending: "Reserved slot: projects will appear here once documented.",
  },
  sailing: {
    title: "On the water",
    body: "Competitive dinghy sailor and sailing instructor at RCN Puerto de Pollença. Racing teaches what a good project does: read the wind, decide fast, keep trimming.",
  },
  contact: {
    phone: "Phone",
    email: "Email",
    whatsapp: "WhatsApp",
    languagesTitle: "I speak",
    cta: "Tell me about your project",
    copy: "Copy",
    copied: "Copied",
  },
  editorial: {
    title: "Editorial chart",
    intro: "The same passage, as a read. All the content, no 3D.",
    reasons: {
      user: "You chose editorial mode.",
      "reduced-motion": "Your system prefers reduced motion, so you're seeing the reading version.",
      "no-webgl": "Your browser doesn't support WebGL, so you're seeing the reading version.",
      "low-power": "We detected a low-power device, so you're seeing the reading version.",
      "low-fps": "3D performance was low, so we switched to the reading version.",
    },
    toWorld: "Back to the 3D cove",
    toc: "Contents",
  },
  legal: {
    title: "Legal information",
    notice: "Legal notice",
    privacy: "Privacy policy",
    cookies: "Cookie policy",
    placeholder:
      "Placeholder text. This document is pending drafting and validation by a legal advisor. It is not current legal information.",
    noCookies:
      "Technical draft (pending validation): this site stores your language and graphics quality in the browser's local storage and loads no third-party analytics or advertising.",
  },
  easter: {
    secret: "You found the hidden beacon. I wrote my first line of code at 13; this won't be the last.",
    night: "Night sailing enabled",
  },
  footer: { rights: "Designed and built by Ismael Aish Ghali." },
};

export default en;
