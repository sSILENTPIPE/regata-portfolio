import type { Dict } from "./es";

/** Català: diccionari complet. */
const ca: Dict = {
  meta: {
    title: "Ismael Aish Ghali · Regata: desenvolupament web i disseny gràfic a Palma",
    description:
      "Portfolio interactiu d'Ismael Aish Ghali, desenvolupador web independent i dissenyador gràfic a Palma. Navega una cala mediterrània en 3D o llegeix la carta editorial.",
  },
  common: {
    skip: "Salta al contingut",
    close: "Tanca",
    open: "Obre",
    pending: "Pendent de confirmar",
    visitSite: "Visita el web",
    back: "Torna",
    language: "Idioma",
  },
  preloader: {
    label: "Calibrant instruments",
    steps: ["Compàs", "Anemòmetre", "Corredora", "Carta nàutica", "A punt"],
    start: "Salpar",
    startHint: "Prem Enter o fes clic per salpar",
    editorial: "Prefereixo llegir: mode carta editorial",
  },
  hud: {
    kts: "KTS",
    hdg: "HDG",
    twa: "TWA",
    fps: "FPS",
    heel: "ESCORA",
    wind: "Vent",
    chart: "Carta",
    editorial: "Mode editorial",
    quality: "Qualitat",
    qualityLevels: { low: "Baixa", med: "Mitjana", high: "Alta" },
    audioOn: "Activa el so",
    mute: "Silencia",
    unmute: "Treu el silenci",
    arrive: "Prem E o fes clic a la boia per obrir",
    controls: "W/↑ cassar · A D/← → timó · S/↓ amollar · Clic o arrossega a l'aigua per governar · 1–5 pilot automàtic · C carta",
    inIrons: "Proa al vent! Cau a una banda per agafar velocitat",
    lowFps: "El rendiment és baix en aquest dispositiu. Vols canviar a qualitat baixa o al mode editorial?",
    switchLow: "Qualitat baixa",
    visited: "visitat",
    autopilot: "Pilot automàtic",
  },
  zones: {
    start: {
      kicker: "01 · Línia de sortida",
      title: "Ismael Aish Ghali",
      lead: "Desenvolupador web independent i dissenyador gràfic a Palma.",
      body: [
        "Programo des dels 13 anys. Avui dissenyo i construeixo webs per a negocis locals, cuidant cada detall, de la tipografia a l'últim mil·lisegon de càrrega.",
        "Estudio 2n de Batxillerat de Ciències i vull estudiar Enginyeria Electrònica.",
      ],
    },
    marina: { kicker: "02 · Amarrador a la marina", title: "Feina amb clients", lead: "Projectes reals, publicats i en ús.", body: [] },
    chart: { kicker: "03 · Taula de cartes", title: "Com treballo", lead: "Un rumb clar en quatre bordades, sense sorpreses.", body: [] },
    lab: { kicker: "04 · Banc d'electrònica", title: "Laboratori", lead: "Eines que faig servir avui i el rumb cap a l'enginyeria electrònica.", body: [] },
    signals: { kicker: "05 · Banderes de senyals", title: "Contacte", lead: "Hissa la bandera K: «vull comunicar-me amb tu».", body: [] },
  },
  case: {
    roles: { design: "Disseny", development: "Desenvolupament", publishing: "Publicació" },
    rafa: {
      summary:
        "Disseny i desenvolupament del web de Restaurante Rafa: una presència en línia clara per presentar el restaurant i facilitar que els clients el trobin.",
    },
    yearLabel: "Any",
    resultsLabel: "Resultats",
    testimonialLabel: "Testimoni",
    pendingNote: "Aquesta dada es publicarà quan la confirmi el client.",
  },
  workflow: {
    talk: "Una conversa per entendre el teu negoci, els teus clients i el que necessita el teu web.",
    proposal: "Proposta amb abast, terminis i preu tancats abans de començar.",
    first: "Primera versió navegable per revisar-la junts i ajustar-la.",
    publish: "Publicació, domini i lliurament, amb tot a punt per funcionar.",
  },
  lab: {
    webTitle: "Web",
    designTitle: "Disseny",
    studiesTitle: "Batxillerat de Ciències",
    goalTitle: "Següent rumb",
    goal: "Enginyeria Electrònica: entendre el maquinari que hi ha sota el programari.",
    projectsTitle: "Projectes d'electrònica",
    projectsPending: "Espai reservat: aquí apareixeran els projectes quan estiguin documentats.",
  },
  sailing: {
    title: "A l'aigua",
    body: "Regatista de vela lleugera en competició i monitor de vela al RCN Puerto de Pollença. La regata ensenya el mateix que un bon projecte: llegir el vent, decidir ràpid i ajustar sense aturar-se.",
  },
  contact: {
    phone: "Telèfon",
    email: "Correu",
    whatsapp: "WhatsApp",
    languagesTitle: "Parlo",
    cta: "Explica'm el teu projecte",
    copy: "Copia",
    copied: "Copiat",
  },
  editorial: {
    title: "Carta editorial",
    intro: "La mateixa travessia, en versió de lectura. Tot el contingut, sense 3D.",
    reasons: {
      user: "Has triat el mode editorial.",
      "reduced-motion": "El teu sistema prefereix reduir el moviment, així que mostrem la versió de lectura.",
      "no-webgl": "El teu navegador no admet WebGL, així que mostrem la versió de lectura.",
      "low-power": "Hem detectat un dispositiu de baix consum i mostrem la versió de lectura.",
      "low-fps": "El rendiment 3D era baix i hem canviat a la versió de lectura.",
    },
    toWorld: "Torna a la cala en 3D",
    toc: "Índex",
  },
  legal: {
    title: "Informació legal",
    notice: "Avís legal",
    privacy: "Política de privadesa",
    cookies: "Política de galetes",
    placeholder:
      "Text provisional. Aquest document està pendent de redacció i validació per un assessor legal. No constitueix informació legal vigent.",
    noCookies:
      "Esborrany tècnic (pendent de validació): aquest lloc desa el teu idioma i la qualitat gràfica a l'emmagatzematge local del navegador, i no carrega analítica ni publicitat de tercers.",
  },
  easter: {
    secret: "Has trobat la balisa amagada. La primera línia de codi la vaig escriure amb 13 anys; aquesta no serà l'última.",
    night: "Navegació nocturna activada",
  },
  footer: { rights: "Dissenyat i desenvolupat per Ismael Aish Ghali." },
};

export default ca;
