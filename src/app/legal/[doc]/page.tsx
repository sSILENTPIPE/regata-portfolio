import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Sign } from "@/components/Name";
import { profile } from "@/data/profile";
import { homeHref, legalHref } from "@/lib/links";

/**
 * Legal placeholders, in Spanish. Deliberately no claims of compliance (no "we comply with RGPD/LSSI", no NIF, no registry
 * data): each section waits for a legal adviser. Two say something already: where the relief comes from, and what is stored.
 */
const NOTE = "Texto provisional. Este documento está pendiente de redacción y validación por un asesor legal. No constituye información legal vigente.";
const PENDING = "[PENDIENTE: texto a redactar y validar por asesor legal]";

const DOCS: Record<string, { title: string; sections: [title: string, text?: ReactNode][] }> = {
  "aviso-legal": {
    title: "Aviso legal",
    sections: [
      ["Titular del sitio"],
      ["Objeto"],
      ["Condiciones de uso"],
      [
        "Propiedad intelectual",
        <>
          Relieve de la página de inicio: <span lang="en">“Produced using Copernicus data and information funded by the European Union – EU-DEM layers”.</span>
          <br />
          {PENDING}
        </>,
      ],
      ["Legislación aplicable"],
    ],
  },
  privacidad: {
    title: "Privacidad",
    sections: [["Responsable del tratamiento"], ["Datos tratados"], ["Finalidad y base jurídica"], ["Conservación"], ["Derechos de las personas usuarias"]],
  },
  cookies: {
    title: "Cookies",
    sections: [
      ["Qué almacena este sitio", "Borrador técnico (pendiente de validación): si eliges un idioma en la página, este sitio lo guarda en el almacenamiento local de tu navegador. No guarda nada más."],
      ["Cookies de terceros"],
      ["Cómo gestionar el almacenamiento"],
    ],
  },
};

type Props = { params: Promise<{ doc: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(DOCS).map((doc) => ({ doc }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params;
  return { title: `${DOCS[doc]?.title} · ${profile.name}`, robots: { index: false } };
}

export default async function Legal({ params }: Props) {
  const { doc } = await params, found = DOCS[doc];
  if (!found) notFound();
  return (
    <main className="sheet">
      <p><a href={homeHref()}><Sign /></a></p>
      <h1 className="dim">{found.title}</h1>
      <p role="note">{NOTE}</p>
      <dl>
        {found.sections.map(([title, text = PENDING]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd className="dim">{text}</dd>
          </div>
        ))}
      </dl>
      <nav className="line" aria-label="Textos legales">
        {Object.entries(DOCS).map(([key, { title }]) => (
          <a key={key} href={legalHref(key, "legal")} aria-current={key === doc ? "page" : undefined}>{title}</a>
        ))}
      </nav>
    </main>
  );
}
