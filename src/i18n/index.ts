import type { LocaleCode } from "@/data/profile";
import type { Dict } from "./dict";
import es from "./es";
import ca from "./ca";
import en from "./en";
import ar from "./ar";
import fr from "./fr";

export type { Dict };

export const dictionaries: Record<LocaleCode, Dict> = { es, ca, en, ar, fr };
