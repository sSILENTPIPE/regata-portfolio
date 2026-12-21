/**
 * Where the contact form delivers. This is the only place to configure it.
 *
 * Web3Forms (default): create an access key at https://web3forms.com with the inbox that should
 * receive the enquiries (ismaelaish11@gmail.com) and paste it into `accessKey`. The key is
 * public by design: it can only send to that inbox, and it is not a password. Never put an
 * SMTP password or a private API key here; everything in this file ships to the browser.
 *
 * Formspree instead: set `endpoint` to your form URL ("https://formspree.io/f/…") and leave
 * `accessKey` empty.
 *
 * While neither is set, the form keeps composing the message in WhatsApp, with an email link.
 */
export const CONTACT_FORM = {
  endpoint: "https://api.web3forms.com/submit",
  accessKey: "",
};
