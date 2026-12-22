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
      <dd>
        <p className="line">
          <a href={profile.contact.whatsapp}>WhatsApp</a>
          <a href={`tel:${profile.contact.phone.dialled}`} className="num" dir="ltr">{profile.contact.phone.shown}</a>
          <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
          <a href={profile.contact.instagram.url} rel="me">Instagram <bdi>{profile.contact.instagram.shown}</bdi></a>
        </p>
        <p className="more law"><a href={legalHref("aviso-legal")} className="link">{t.legal}</a></p>
      </dd>
    );
  const { fact = "", more } = t.parts[part];
  return (
    <dd>
      {/* the website he built, and a name that never breaks across two lines */}
      {fact.split(/(\{rafa\}|RCN Puerto de Pollença)/).map((bit, i) =>
        bit === "{rafa}" ? <a key={i} href={profile.rafa.url} className="link"><bdi>{profile.rafa.name}</bdi></a>
        : bit === profile.club ? <bdi key={i} className="whole">{bit}</bdi>
        : bit,
      )}
      <span className="more">{more}</span>
      {part === "sail" && <span className="more ask"><svg viewBox="-8 -8 16 16" aria-hidden><path d="M2.5 0H7M-2.5 0H-7M0 2.5V7M0-2.5V-7" /></svg><span className="mouse">{t.ask.mouse}</span><span className="touch">{t.ask.touch}</span></span>}
    </dd>
  );
}
