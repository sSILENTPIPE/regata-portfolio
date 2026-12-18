import type { Metadata } from "next";
import { homeHref, legalHref } from "@/lib/links";
import { notFound } from "next/navigation";
import es from "@/i18n/es";
import { profile } from "@/data/profile";

/**
 * Legal placeholders. Deliberately contain NO compliance claims (no "we comply with RGPD/LSSI",
 * no NIF, no registry data). Each section is a slot to be filled by a legal advisor.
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
    <main className="bg-chart min-h-dvh text-ink">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <a href={homeHref()} className="font-mono text-xs uppercase tracking-widest underline">← {profile.name}</a>
        <h1 className="mt-8 font-display text-5xl">{d.title}</h1>
        <p role="note" className="mt-6 rounded-xl border-2 border-dashed border-flare/60 bg-flare/10 p-4 text-sm">
          {es.legal.placeholder}
        </p>
        {doc === "cookies" && <p className="mt-4 text-sm text-ink/70">{es.legal.noCookies}</p>}
        <div className="mt-10 space-y-8">
          {d.sections.map((s, i) => (
            <section key={s}>
              <h2 className="font-display text-2xl">{i + 1}. {s}</h2>
              <p className="mt-2 rounded bg-ink/5 p-3 font-mono text-xs text-ink/60">[PENDIENTE: texto a redactar y validar por asesor legal]</p>
            </section>
          ))}
        </div>
        <nav className="mt-16 flex gap-4 font-mono text-xs">
          {(Object.keys(DOCS) as DocKey[]).map((k) => (
            <a key={k} href={legalHref(k, "legal")} className={k === doc ? "font-bold" : "underline"}>{DOCS[k].title}</a>
          ))}
        </nav>
      </div>
    </main>
  );
}
