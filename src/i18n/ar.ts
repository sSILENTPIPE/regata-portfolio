import type { DeepPartial } from "./index";
import type { Dict } from "./es";

/**
 * العربية: STRUCTURED STUB (RTL).
 * Only core navigation keys are translated; everything else falls back to English.
 * ⚠ Needs native review by Ismael before launch.
 */
const ar: DeepPartial<Dict> = {
  common: { skip: "انتقل إلى المحتوى", close: "إغلاق", back: "رجوع", language: "اللغة", visitSite: "زيارة الموقع" },
  preloader: { label: "معايرة الأجهزة", start: "أبحِر" },
  hud: { chart: "الخريطة", editorial: "وضع القراءة", quality: "الجودة", wind: "الريح" },
  zones: {
    start: { kicker: "01 · خط الانطلاق", lead: "مطوّر ويب مستقل ومصمّم غرافيك في بالما دي مايوركا." },
    marina: { title: "أعمال العملاء" },
    chart: { title: "طريقة عملي" },
    lab: { title: "المختبر" },
    signals: { title: "تواصل" },
  },
  contact: { phone: "الهاتف", email: "البريد الإلكتروني", languagesTitle: "أتحدث" },
  editorial: { title: "الخريطة التحريرية", toWorld: "العودة إلى الخليج ثلاثي الأبعاد" },
};

export default ar;
