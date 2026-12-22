import { Boot } from "@/components/Boot";
import { Signal } from "@/components/Signal";
import { profile } from "@/data/profile";
import { SITE } from "@/lib/links";

export default function Home() {
  return (
    <>
      <Boot />
      {/* written out here: Next's `alternates` drops the query from an address at the root */}
      <link rel="alternate" hrefLang="x-default" href={`${SITE}/`} />
      {profile.languages.map(({ code }) => (
        <link key={code} rel="alternate" hrefLang={code} href={`${SITE}/${code === "es" ? "" : `?lang=${code}`}`} />
      ))}
      <Signal />
    </>
  );
}
