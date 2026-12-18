/** Castellano: reference dictionary. Its shape defines the `Dict` type. */
const es = {
  meta: {
    title: "Ismael Aish Ghali · Regata: desarrollo web y diseño gráfico en Palma",
    description:
      "Portfolio interactivo de Ismael Aish Ghali, desarrollador web independiente y diseñador gráfico en Palma de Mallorca. Navega una cala mediterránea en 3D o lee la carta editorial.",
  },
  common: {
    skip: "Saltar al contenido",
    close: "Cerrar",
    open: "Abrir",
    pending: "Pendiente de confirmar",
    visitSite: "Ver la web",
    back: "Volver",
    language: "Idioma",
  },
  preloader: {
    label: "Calibrando instrumentos",
    steps: ["Compás", "Anemómetro", "Corredera", "Carta náutica", "Listo"],
    start: "Zarpar",
    startHint: "Pulsa Enter o haz clic para zarpar",
    editorial: "Prefiero leer: modo carta editorial",
  },
  hud: {
    kts: "KTS",
    hdg: "HDG",
    twa: "TWA",
    fps: "FPS",
    heel: "ESCORA",
    wind: "Viento",
    chart: "Carta",
    editorial: "Modo editorial",
    quality: "Calidad",
    qualityLevels: { low: "Baja", med: "Media", high: "Alta" },
    audioOn: "Activar sonido",
    mute: "Silenciar",
    unmute: "Quitar silencio",
    arrive: "Pulsa E o haz clic en la boya para abrir",
    controls: "W/↑ trimar · A D/← → timón · S/↓ soltar escota · Clic o arrastra en el agua para gobernar · 1–5 piloto automático · C carta",
    inIrons: "¡Proa al viento! Cae a una banda para coger velocidad",
    lowFps:
      "El rendimiento es bajo en este dispositivo. ¿Cambiar a calidad baja o al modo editorial?",
    switchLow: "Calidad baja",
    visited: "visitado",
    autopilot: "Piloto automático",
  },
  zones: {
    start: {
      kicker: "01 · Línea de salida",
      title: "Ismael Aish Ghali",
      lead: "Desarrollador web independiente y diseñador gráfico en Palma de Mallorca.",
      body: [
        "Programo desde los 13 años. Hoy diseño y construyo webs para negocios locales, cuidando cada detalle, de la tipografía al último milisegundo de carga.",
        "Estudio 2º de Bachillerato de Ciencias y quiero estudiar Ingeniería Electrónica.",
      ],
    },
    marina: {
      kicker: "02 · Amarre en la marina",
      title: "Trabajo con clientes",
      lead: "Proyectos reales, publicados y en uso.",
      body: [],
    },
    chart: {
      kicker: "03 · Mesa de cartas",
      title: "Cómo trabajo",
      lead: "Un rumbo claro en cuatro bordos, sin sorpresas.",
      body: [],
    },
    lab: {
      kicker: "04 · Banco de electrónica",
      title: "Laboratorio",
      lead: "Herramientas que uso hoy y el rumbo hacia la ingeniería electrónica.",
      body: [],
    },
    signals: {
      kicker: "05 · Banderas de señales",
      title: "Contacto",
      lead: "Iza la bandera K: «quiero comunicarme contigo».",
      body: [],
    },
  },
  case: {
    roles: { design: "Diseño", development: "Desarrollo", publishing: "Publicación" },
    rafa: {
      summary:
        "Diseño y desarrollo de la web de Restaurante Rafa: una presencia online clara para presentar el restaurante y facilitar que los clientes lo encuentren.",
    },
    yearLabel: "Año",
    resultsLabel: "Resultados",
    testimonialLabel: "Testimonio",
    pendingNote: "Este dato se publicará cuando lo confirme el cliente.",
  },
  workflow: {
    talk: "Una conversación para entender tu negocio, tus clientes y lo que necesita tu web.",
    proposal: "Propuesta con alcance, plazos y precio cerrados antes de empezar.",
    first: "Primera versión navegable para revisar juntos y ajustar.",
    publish: "Publicación, dominio y entrega, con todo listo para funcionar.",
  },
  lab: {
    webTitle: "Web",
    designTitle: "Diseño",
    studiesTitle: "Bachillerato de Ciencias",
    goalTitle: "Siguiente rumbo",
    goal: "Ingeniería Electrónica: entender el hardware que hay debajo del software.",
    projectsTitle: "Proyectos de electrónica",
    projectsPending: "Espacio reservado: aquí aparecerán los proyectos cuando estén documentados.",
  },
  sailing: {
    title: "En el agua",
    body: "Regatista de vela ligera en competición y monitor de vela en el RCN Puerto de Pollença. La regata enseña lo mismo que un buen proyecto: leer el viento, decidir rápido y ajustar sin parar.",
  },
  contact: {
    phone: "Teléfono",
    email: "Correo",
    whatsapp: "WhatsApp",
    languagesTitle: "Hablo",
    cta: "Cuéntame tu proyecto",
    copy: "Copiar",
    copied: "Copiado",
  },
  editorial: {
    title: "Carta editorial",
    intro: "La misma travesía, en versión de lectura. Todo el contenido, sin 3D.",
    reasons: {
      user: "Has elegido el modo editorial.",
      "reduced-motion": "Tu sistema prefiere reducir el movimiento, así que mostramos la versión de lectura.",
      "no-webgl": "Tu navegador no admite WebGL, así que mostramos la versión de lectura.",
      "low-power": "Hemos detectado un dispositivo de bajo consumo y mostramos la versión de lectura.",
      "low-fps": "El rendimiento 3D era bajo y cambiamos a la versión de lectura.",
    },
    toWorld: "Volver a la cala en 3D",
    toc: "Índice",
  },
  legal: {
    title: "Información legal",
    notice: "Aviso legal",
    privacy: "Política de privacidad",
    cookies: "Política de cookies",
    placeholder:
      "Texto provisional. Este documento está pendiente de redacción y validación por un asesor legal. No constituye información legal vigente.",
    noCookies:
      "Borrador técnico (pendiente de validación): este sitio guarda tu idioma y calidad gráfica en el almacenamiento local del navegador, y no carga analítica ni publicidad de terceros.",
  },
  easter: {
    secret: "Has encontrado la baliza oculta. La primera línea de código la escribí con 13 años; esta no será la última.",
    night: "Navegación nocturna activada",
  },
  footer: {
    rights: "Diseñado y desarrollado por Ismael Aish Ghali.",
  },
};

export default es;
export type Dict = typeof es;
