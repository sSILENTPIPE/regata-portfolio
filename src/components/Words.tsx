import { profile, type Part } from "@/data/profile";
import type { Dict } from "@/i18n";
import { legalHref } from "@/lib/links";
import { setLanguage } from "@/state/language";

/** What a part of the page says. */
export function Words({ part, t, language }: { part: Part; t: Dict; language: string }) {
  if (part === "lang")
    return (
      <dd className="line">
        {profile.languages.map(({ code, native }) => (
          <button key={code} type="button" lang={code} aria-pressed={code === language} onClick={() => setLanguage(code)}>{native}</button>
        ))}
      </dd>
    );
  if (part === "reach")
    return (
      <dd className="line">
        <a href={profile.contact.whatsapp}>WhatsApp</a>
        <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
        <a href={`tel:${profile.contact.phone.dialled}`} className="num" dir="ltr">{profile.contact.phone.shown}</a>
        <a href={legalHref("aviso-legal")}>{t.legal}</a>
      </dd>
    );
  const { fact = "", more } = t.parts[part];
  return (
    <dd>
      {/* the one link on the page, and a name that never breaks across two lines */}
      {fact.split(/(\{rafa\}|RCN Puerto de Pollença)/).map((bit, i) =>
        bit === "{rafa}" ? <a key={i} href={profile.rafa.url} className="link"><bdi>{profile.rafa.name}</bdi></a>
        : bit === profile.club ? <bdi key={i} className="whole">{bit}</bdi>
        : bit,
      )}
      <span className="more">{more}</span>
    </dd>
  );
}
