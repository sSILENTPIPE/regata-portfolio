import type { Metadata } from "next";
import { Boot } from "@/components/Boot";
import { Sign } from "@/components/Name";
import { profile } from "@/data/profile";
import { dictionaries } from "@/i18n";
import { HOME } from "@/lib/links";

export const metadata: Metadata = { title: profile.name, robots: { index: false } };

/** An address that does not exist. All five languages are here, and the stylesheet shows the one Boot has settled on: no other script runs. */
export default function NotFound() {
  return (
    <>
      <Boot />
      <main className="sheet">
        <h1><a href={HOME}><Sign /></a></h1>
        <p className="lost">
          {profile.languages.map(({ code }) => <span key={code} lang={code}>{dictionaries[code].lost} <a href={HOME}>{dictionaries[code].cove.leave}</a></span>)}
        </p>
      </main>
    </>
  );
}
