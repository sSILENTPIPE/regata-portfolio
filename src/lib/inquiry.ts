import { CONTACT_FORM } from "@/config/contactForm";

export interface Inquiry {
  name: string;
  business: string;
  /** Email address or phone number to answer to. */
  reply: string;
  need: string;
  /** Project type chip, if one was chosen. */
  type: string | null;
}

const TIMEOUT = 15_000;

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
/** 9–15 digits (E.164 allows 15), written with the usual separators. */
const isPhone = (v: string) => /^\+?[\d\s().-]+$/.test(v.trim()) && /^\d{9,15}$/.test(v.replace(/\D/g, ""));
export const isReachable = (v: string) => isEmail(v) || isPhone(v);

/** True once an endpoint can deliver: a Web3Forms key, or any other form service URL. */
export const canDeliver = () => !!CONTACT_FORM.accessKey || !CONTACT_FORM.endpoint.includes("web3forms.com");

/**
 * Posts the enquiry as JSON. Resolves only when the service confirms the delivery
 * (Web3Forms answers `success: true`, Formspree `ok: true`); anything else rejects.
 */
export async function sendInquiry(q: Inquiry, subject: string): Promise<void> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const res = await fetch(CONTACT_FORM.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      signal: abort.signal,
      body: JSON.stringify({
        ...(CONTACT_FORM.accessKey && { access_key: CONTACT_FORM.accessKey }),
        subject,
        from_name: q.name,
        name: q.name,
        // `email` is what the service uses as Reply-To, so it is only sent when it is one
        ...(isEmail(q.reply) ? { email: q.reply } : { phone: q.reply }),
        business: q.business,
        project_type: q.type ?? "-",
        message: q.need,
      }),
    });
    const body: { success?: unknown; ok?: unknown } = await res.json();
    if (!res.ok || (body.success ?? body.ok) !== true) throw new Error(`form service answered ${res.status}`);
  } finally {
    clearTimeout(timer);
  }
}
