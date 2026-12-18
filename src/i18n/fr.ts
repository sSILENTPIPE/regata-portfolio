import type { DeepPartial } from "./index";
import type { Dict } from "./es";

/**
 * Français: STRUCTURED STUB.
 * Core keys translated; the rest falls back to English. Complete before launch.
 */
const fr: DeepPartial<Dict> = {
  common: { skip: "Aller au contenu", close: "Fermer", back: "Retour", language: "Langue", visitSite: "Voir le site", pending: "En attente de confirmation" },
  preloader: { label: "Étalonnage des instruments", start: "Larguer les amarres" },
  hud: { chart: "Carte", editorial: "Mode éditorial", quality: "Qualité", wind: "Vent" },
  zones: {
    start: { kicker: "01 · Ligne de départ", lead: "Développeur web indépendant et graphiste à Palma de Majorque." },
    marina: { title: "Projets clients" },
    chart: { title: "Ma méthode" },
    lab: { title: "Laboratoire" },
    signals: { title: "Contact" },
  },
  contact: { phone: "Téléphone", email: "E-mail", languagesTitle: "Je parle" },
  editorial: { title: "Carte éditoriale", toWorld: "Retour à la crique en 3D" },
};

export default fr;
