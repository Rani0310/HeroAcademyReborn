// The emails the server sends, through Brevo's HTTP API: Render's free
// plan blocks the ports mail is normally sent on (25, 465 and 587), but not
// this. Brevo's free plan sends 300 a day.

export interface Email {
  to: string;
  subject: string;
  /** Plain text: there's nothing in our emails that needs more. */
  text: string;
}

/** Sends one email, throwing if it couldn't be handed over. */
export type SendEmail = (email: Email) => Promise<void>;

export interface BrevoSettings {
  apiKey: string;
  /**
   * The address emails come from, confirmed with Brevo as ours. From a
   * free one (gmail.com, say) Brevo swaps in an address of its own.
   */
  from: string;
}

export const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const SENDER_NAME = "Hero Academy";
/** How long Brevo has to answer. */
const SEND_LIMIT_MS = 15_000;

/** Sends emails through Brevo. */
export function brevoSender(
  { apiKey, from }: BrevoSettings,
  fetch: typeof globalThis.fetch = globalThis.fetch,
): SendEmail {
  return async ({ to, subject, text }) => {
    const response = await fetch(BREVO_URL, {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: SENDER_NAME, email: from },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
      signal: AbortSignal.timeout(SEND_LIMIT_MS),
    });
    // Its answer says why not: out of the day's emails, a bad key, ...
    const answer = await response.text();
    if (!response.ok) {
      throw new Error(`Brevo answered ${response.status}: ${answer}`);
    }
  };
}

/** Writes emails to the log instead of sending them, for running locally. */
export const logEmail: SendEmail = async ({ to, subject, text }) => {
  console.log(`Email to ${to}: ${subject}\n${text}`);
};
