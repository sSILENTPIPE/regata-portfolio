"use client";
import { useState } from "react";
import { profile } from "@/data/profile";
import type { Dict } from "@/i18n";

type Field = "name" | "business" | "need";
type Status = { kind: "idle" | "sending" | "sent" | "failed" | "composed"; mailto?: string };

/**
 * Three-field inline form. The site is static (GitHub Pages), so there is no server:
 * - with `profile.contact.formEndpoint` (e.g. Formspree) it POSTs JSON and reports the result;
 * - without it, it opens WhatsApp with the message composed and offers the same text by email.
 * It never claims a message was sent unless the endpoint confirmed it.
 */
export function ContactForm({ t }: { t: Dict }) {
  const [values, setValues] = useState<Record<Field, string>>({ name: "", business: "", need: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const fields: { id: Field; label: string; hint?: string; multiline?: boolean; auto?: string }[] = [
    { id: "name", label: t.contact.name, auto: "name" },
    { id: "business", label: t.contact.business, hint: t.contact.businessHint, auto: "organization-title" },
    { id: "need", label: t.contact.need, multiline: true },
  ];

  const compose = () =>
    `${t.contact.greeting}.\n${t.contact.name}: ${values.name.trim()}\n${t.contact.business}: ${values.business.trim()}\n\n${values.need.trim()}`;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const missing = Object.fromEntries(fields.map((f) => [f.id, !values[f.id].trim()])) as Record<Field, boolean>;
    setErrors(missing);
    const first = fields.find((f) => missing[f.id]);
    if (first) {
      document.getElementById(`cf-${first.id}`)?.focus();
      return;
    }
    const text = compose();
    const mailto = `mailto:${profile.contact.email}?subject=${encodeURIComponent(`${values.business.trim()} · ${values.name.trim()}`)}&body=${encodeURIComponent(text)}`;
    if (profile.contact.formEndpoint) {
      setStatus({ kind: "sending" });
      try {
        const res = await fetch(profile.contact.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ ...values, message: text }),
        });
        if (!res.ok) throw new Error(String(res.status));
        setStatus({ kind: "sent" });
        setValues({ name: "", business: "", need: "" });
      } catch {
        setStatus({ kind: "failed", mailto });
      }
      return;
    }
    window.open(`${profile.contact.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setStatus({ kind: "composed", mailto });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-7" aria-describedby="cf-status">
      <h3 className="font-display text-2xl text-fg">{t.contact.formTitle}</h3>
      {fields.map((f) => {
        const invalid = !!errors[f.id];
        const common = {
          id: `cf-${f.id}`,
          name: f.id,
          value: values[f.id],
          required: true,
          autoComplete: f.auto,
          placeholder: f.hint,
          "aria-invalid": invalid || undefined,
          "aria-describedby": invalid ? `cf-${f.id}-err` : undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setValues((v) => ({ ...v, [f.id]: e.target.value }));
            if (invalid && e.target.value.trim()) setErrors((er) => ({ ...er, [f.id]: false }));
          },
          className: `peer block w-full rounded-none border-0 border-b bg-transparent px-0 py-2.5 text-base text-fg placeholder:text-muted/70 transition-colors duration-500 focus:outline-none focus:ring-0 ${
            invalid ? "border-flare" : "border-line hover:border-fg/30 focus:border-accent"
          }`,
        };
        return (
          <div key={f.id}>
            <label htmlFor={`cf-${f.id}`} className="block text-xs text-muted">
              {f.label}
            </label>
            {f.multiline ? <textarea rows={3} {...common} className={`${common.className} resize-y`} /> : <input type="text" {...common} />}
            {invalid && (
              <p id={`cf-${f.id}-err`} className="mt-1.5 text-xs text-[#a3361b]">
                {t.contact.required}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="inline-flex h-11 items-center gap-2 border border-fg/80 px-6 text-sm text-fg transition-colors duration-500 ease-[var(--ease-sail)] hover:bg-fg hover:text-bg focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:opacity-60"
        >
          {status.kind === "sending" ? t.contact.sending : t.contact.send}
          <span aria-hidden className="rtl:-scale-x-100">→</span>
        </button>
        <p id="cf-status" role="status" aria-live="polite" className="min-h-5 text-sm text-muted">
          {status.kind === "sent" && t.contact.sent}
          {status.kind === "failed" && t.contact.failed}
          {status.kind === "composed" && t.contact.composed}
        </p>
      </div>
      {status.mailto && (
        <a href={status.mailto} className="hairline-link inline-block text-sm text-accent">
          {t.contact.viaEmail}
        </a>
      )}
    </form>
  );
}
