/**
 * Where the contact form delivers. This is the only place to configure it.
 *
 * Web3Forms: `accessKey` belongs to the inbox that receives the enquiries. To change the inbox,
 * create another key at https://web3forms.com and paste it here. The key is public by design:
 * it can only send to that inbox, and it is not a password. Never put an
 * SMTP password or a private API key here; everything in this file ships to the browser.
 *
 * Formspree instead: set `endpoint` to your form URL ("https://formspree.io/f/…") and leave
 * `accessKey` empty.
 *
 * With neither set, the form composes the message in WhatsApp instead, with an email link.
 */
export const CONTACT_FORM = {
  endpoint: "https://api.web3forms.com/submit",
  accessKey: "9cc20424-3490-4bba-9582-9124fd17a6ca",
};
