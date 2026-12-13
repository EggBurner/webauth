import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

// Sends email through Brevo SMTP (docs/WebAuth-Architecture.md, section 10).
// Env: EMAIL_SERVER_HOST, EMAIL_SERVER_PORT, EMAIL_SERVER_USER,
// EMAIL_SERVER_PASSWORD, EMAIL_FROM (must be Brevo's verified sender).
//
// In development without SMTP settings, emails are printed to the terminal
// instead, so the sign-up flow still works locally.

export type Email = {
  to: string;
  subject: string;
  text: string;
  html: string;
  // Where replies go, e.g. the sender of a contact-form message.
  replyTo?: string;
};

export class EmailNotConfigured extends Error {
  constructor() {
    super("Email is not configured. Set EMAIL_SERVER_* and EMAIL_FROM.");
  }
}

const globalForMail = globalThis as unknown as { mailer?: Transporter };

function transport(): Transporter | null {
  const { EMAIL_SERVER_HOST, EMAIL_SERVER_PORT, EMAIL_SERVER_USER, EMAIL_SERVER_PASSWORD } = process.env;
  if (!EMAIL_SERVER_HOST || !EMAIL_SERVER_USER || !EMAIL_SERVER_PASSWORD) return null;

  if (!globalForMail.mailer) {
    const port = Number(EMAIL_SERVER_PORT ?? 587);
    globalForMail.mailer = nodemailer.createTransport({
      host: EMAIL_SERVER_HOST,
      port,
      // 465 is TLS from the start; 587 upgrades with STARTTLS.
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user: EMAIL_SERVER_USER, pass: EMAIL_SERVER_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return globalForMail.mailer;
}

export async function sendEmail(email: Email): Promise<void> {
  const mailer = transport();
  const from = process.env.EMAIL_FROM;

  if (!mailer || !from) {
    if (process.env.NODE_ENV === "production") throw new EmailNotConfigured();
    console.info(
      `\n[mailer] SMTP not configured, printing instead.\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`,
    );
    return;
  }

  await mailer.sendMail({ from, ...email });
}

// Base for links in emails. Never built from the request's Host header:
// a forged header would send people a token on someone else's domain.
export function appUrl(path: string): string {
  const base = process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000";
  return new URL(path, base).toString();
}
