import type { Metadata } from "next";
import { homeHref, legalHref } from "@/lib/links";
import { notFound } from "next/navigation";
import es from "@/i18n/es";
import { profile } from "@/data/profile";

/**
 * Legal placeholders. Deliberately contain NO compliance claims (no "we comply with RGPD/LSSI",
 * no NIF, no registry data). Each section is a slot to be filled by a legal advisor. FORM_DATA
 * is the one exception.
 */
const DOCS = {
  "aviso-legal": {
    title: es.legal.notice,
    sections: ["Titular del sitio", "Objeto", "Condiciones de uso", "Propiedad intelectual", "Legislación aplicable"],
  },
  privacidad: {
    title: es.legal.privacy,
    sections: ["Responsable del tratamiento", "Datos tratados", "Finalidad y base jurídica", "Conservación", "Derechos de las personas usuarias"],
  },
  cookies: {
    title: es.legal.cookies,
    sections: ["Qué almacena este sitio", "Cookies de terceros", "Cómo gestionar el almacenamiento"],
  },
} as const;
type DocKey = keyof typeof DOCS;

/** What the contact form sends, and through whom. Keep in step with lib/inquiry.ts and config/contactForm.ts. */
const FORM_DATA = (
  <>
    Cuando envías el formulario de contacto, los datos que escribes (nombre, tipo de negocio, correo o teléfono,
    mensaje y, si lo eliges, tipo de proyecto) pasan por Web3Forms, un servicio externo que me los hace llegar por
    correo electrónico. Puedes consultar su{" "}
    <a href="https://web3forms.com/privacy" target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-4">
      política de privacidad
    </a>
    . Si prefieres no usar el formulario, puedes escribirme por WhatsApp o por correo.
  </>
);

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const { doc } = await params;
  const d = DOCS[doc as DocKey];
  return d ? { title: `${d.title} · ${profile.name}`, robots: { index: false } } : {};
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc as DocKey];
  if (!d) notFound();
  return (
    <main className="min-h-dvh bg-bg text-fg">
      <div className="mx-auto max-w-2xl px-6 py-20">
        <a href={homeHref()} className="hairline-link text-sm text-muted">← {profile.name}</a>
        <h1 className="mt-12 font-display text-[clamp(2.4rem,6vw,3.6rem)] font-normal leading-tight">{d.title}</h1>
        <p role="note" className="mt-8 border-s-2 border-accent ps-4 text-[15px] leading-relaxed text-muted">
          {es.legal.placeholder}
        </p>
        {doc === "cookies" && <p className="mt-4 text-sm text-muted">{es.legal.noCookies}</p>}
        <div className="mt-14 border-t border-line">
          {d.sections.map((s, i) => (
            <section key={s} className="border-b border-line py-6">
              <h2 className="flex items-baseline gap-4 font-display text-2xl font-normal"><span className="font-mono text-xs text-muted">0{i + 1}</span>{s}</h2>
              {s === "Datos tratados" ? (
                <p className="mt-3 ps-9 text-[15px] leading-relaxed text-muted">{FORM_DATA}</p>
              ) : (
                <p className="mt-2 ps-9 font-mono text-[11px] text-muted">[PENDIENTE: texto a redactar y validar por asesor legal]</p>
              )}
            </section>
          ))}
        </div>
        <nav className="mt-16 flex flex-wrap gap-6 text-sm">
          {(Object.keys(DOCS) as DocKey[]).map((k) => (
            <a key={k} href={legalHref(k, "legal")} className={k === doc ? "text-fg" : "hairline-link text-muted"}>{DOCS[k].title}</a>
          ))}
        </nav>
      </div>
    </main>
  );
}
