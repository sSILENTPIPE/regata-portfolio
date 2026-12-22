"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { profile } from "@/data/profile";
import type { Dict } from "@/i18n";
import { canDeliver, isReachable, sendInquiry } from "@/lib/inquiry";

type Field = "name" | "business" | "reply" | "need";
const EMPTY: Record<Field, string> = { name: "", business: "", reply: "", need: "" };
type Status = { kind: "idle" | "sending" | "sent" | "failed" | "composed"; mailto?: string };

/**
 * Inline enquiry form. The site is static (GitHub Pages), so there is no server:
 * - once src/config/contactForm.ts is set it posts to the form service, which emails Ismael;
 * - until then it opens WhatsApp with the message composed and offers the same text by email.
 * It never claims a message was sent unless the service confirmed it. Any failure offers a
 * mailto: link with the message already written, and nothing typed is lost.
 */
export function ContactForm({ t }: { t: Dict }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [type, setType] = useState<string | null>(null);
  const trap = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  // the form can render twice (page + Contacts drawer): every id is scoped
  const uid = useId();
  const fid = (f: string) => `${uid}-${f}`;

  // Text typed while the page was still loading is in the DOM but not in React's state: adopt it,
  // or the first render after hydration would wipe it.
  useLayoutEffect(() => {
    const typed = new FormData(form.current!);
    const early = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, String(typed.get(k) ?? "")])) as typeof EMPTY;
    if (Object.values(early).some(Boolean)) setValues(early);
  }, []);

  const fields: { id: Field; label: string; hint?: string; multiline?: boolean; auto?: string }[] = [
    { id: "name", label: t.contact.name, auto: "name" },
    { id: "business", label: t.contact.business, hint: t.contact.businessHint, auto: "organization-title" },
    { id: "reply", label: t.contact.reply, hint: t.contact.replyHint, auto: "email" },
    { id: "need", label: t.contact.need, multiline: true },
  ];

  const sending = status.kind === "sending";
  const isValid = (id: Field, v: string) => (id === "reply" ? isReachable(v) : !!v.trim());

  const compose = () =>
    `${t.contact.greeting}.\n${t.contact.name}: ${values.name.trim()}\n${t.contact.business}: ${values.business.trim()}\n${t.contact.reply}: ${values.reply.trim()}` +
    (type ? `\n${t.contact.typeLabel}: ${type}` : "") +
    `\n\n${values.need.trim()}`;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    // a second click that lands just after the confirmation must not turn it into four errors
    if (status.kind === "sent" && !Object.values(values).some((v) => v.trim())) return;
    const invalid = Object.fromEntries(fields.map((f) => [f.id, !isValid(f.id, values[f.id])])) as Record<Field, boolean>;
    setErrors(invalid);
    const first = fields.find((f) => invalid[f.id]);
    if (first) {
      setStatus({ kind: "idle" }); // the last result is not about this message
      // by name, not by id: after hydration React's useId can differ from the id in the server HTML
      (form.current?.elements.namedItem(first.id) as HTMLElement | null)?.focus();
      return;
    }
    const text = compose();
    const subject = `${values.business.trim()} · ${values.name.trim()}`;
    const mailto = `mailto:${profile.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    if (canDeliver()) {
      // honeypot: only a bot fills a field nobody can see. Nothing is posted, and the state is
      // still "failed" with the email link, so a person whose browser autofilled it can get through.
      if (trap.current?.value) return setStatus({ kind: "failed", mailto });
      setStatus({ kind: "sending" });
      try {
        await sendInquiry({ name: values.name.trim(), business: values.business.trim(), reply: values.reply.trim(), need: values.need.trim(), type }, subject);
        setStatus({ kind: "sent" });
        setValues(EMPTY);
        setType(null);
      } catch {
        setStatus({ kind: "failed", mailto });
      }
      return;
    }
    window.open(`${profile.contact.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setStatus({ kind: "composed", mailto });
  };

  return (
    <form ref={form} onSubmit={submit} noValidate aria-busy={sending} className="space-y-7" aria-describedby={fid("status")}>
      <h3 className="font-display text-2xl text-ink">{t.contact.formTitle}</h3>
      <fieldset>
        <legend className="text-xs text-ink-muted">{t.contact.typeTitle}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {t.contact.types.map((ty) => {
            const on = type === ty;
            return (
              <button
                key={ty}
                type="button"
                aria-pressed={on}
                onClick={() => setType(on ? null : ty)}
                className={`h-9 rounded-full border px-4 text-[13px] transition-colors duration-500 ease-[var(--ease-sail)] ${
                  on ? "border-navy bg-navy text-paper" : "border-rule text-ink hover:border-ink/40"
                }`}
              >
                {ty}
              </button>
            );
          })}
        </div>
      </fieldset>
      {fields.map((f) => {
        const invalid = !!errors[f.id];
        const common = {
          id: fid(f.id),
          name: f.id,
          value: values[f.id],
          required: true,
          readOnly: sending,
          // an address or number always reads left to right; in Arabic "+34 600…" would come out reversed
          dir: f.id === "reply" && values.reply ? "ltr" : undefined,
          autoComplete: f.auto,
          placeholder: f.hint,
          "aria-invalid": invalid || undefined,
          "aria-describedby": invalid ? fid(`${f.id}-err`) : undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setValues((v) => ({ ...v, [f.id]: e.target.value }));
            if (invalid && isValid(f.id, e.target.value)) setErrors((er) => ({ ...er, [f.id]: false }));
          },
          className: `peer block w-full rounded-none rtl:text-right border-0 border-b bg-transparent px-0 py-2.5 text-base text-ink placeholder:text-ink-muted/70 transition-colors duration-500 focus:outline-none focus-visible:outline-none focus:ring-0 ${
            invalid ? "border-regatta" : "border-rule hover:border-ink/30 focus:border-navy"
          }`,
        };
        return (
          <div key={f.id}>
            <label htmlFor={fid(f.id)} className="block text-xs text-ink-muted">
              {f.label}
            </label>
            {f.multiline ? <textarea rows={3} {...common} className={`${common.className} resize-y`} /> : <input type="text" {...common} />}
            {invalid && (
              <p id={fid(`${f.id}-err`)} className="mt-1.5 text-xs text-regatta-ink">
                {f.id === "reply" && values.reply.trim() ? t.contact.replyInvalid : t.contact.required}
              </p>
            )}
          </div>
        );
      })}
      <input ref={trap} type="text" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden className="ed-trap" />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {/* aria-disabled, not disabled: the button keeps keyboard focus while it sends.
            formAction: with JS off (or not loaded yet) the browser hands the fields to the visitor's
            mail app. It sits on the button because Chrome warns about a mailto: action on the form. */}
        <button
          type="submit"
          formAction={`mailto:${profile.contact.email}`}
          formMethod="post"
          formEncType="text/plain"
          aria-disabled={sending}
          className="inline-flex h-11 items-center gap-2 border border-ink/80 px-6 text-sm text-ink transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-ink hover:text-paper aria-disabled:cursor-progress aria-disabled:opacity-60"
        >
          {sending ? t.contact.sending : t.contact.send}
          <span aria-hidden className="rtl:-scale-x-100">→</span>
        </button>
        <p id={fid("status")} role="status" aria-live="polite" className="min-h-5 text-sm text-ink-muted">
          {(status.kind === "sent" || status.kind === "failed") && (
            <span aria-hidden className={`me-2 inline-block size-[7px] ${status.kind === "sent" ? "bg-ink" : "bg-regatta"}`} />
          )}
          {sending && <span className="sr-only">{t.contact.sending}</span>}
          {status.kind === "sent" && t.contact.sent}
          {status.kind === "failed" && t.contact.failed}
          {status.kind === "composed" && t.contact.composed}
        </p>
      </div>
      {status.mailto && (
        <a href={status.mailto} className="hairline-link inline-block text-sm text-navy">
          {t.contact.viaEmail}
        </a>
      )}
    </form>
  );
}
