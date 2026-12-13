import "server-only";
import { db } from "@/lib/db";
import { authAttempts } from "@/lib/db/schema";
import { EMAIL } from "@/components/AuthControls";
import { normalizeEmail } from "@/lib/auth/password";
import { attemptsSince } from "@/lib/auth/rate-limit";
import type { Email } from "@/lib/email/mailer";
import { LEGAL } from "@/lib/legal";

// The /contact form: checks, rate limits and the email it sends to
// LEGAL.contactEmail through Brevo (lib/email/mailer.ts). Reply-To is the
// sender, so answering is a plain reply.

export const CONTACT_TOPICS = [
  { value: "general", label: "General question" },
  { value: "sales", label: "Pro, agencies and pricing" },
  { value: "support", label: "Help with an audit or report" },
  { value: "billing", label: "Billing and payments" },
  { value: "privacy", label: "Privacy or deleting my data" },
  { value: "other", label: "Something else" },
] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];

export const MAX_CONTACT_NAME = 100;
export const MIN_CONTACT_MESSAGE = 10;
export const MAX_CONTACT_MESSAGE = 5000;

// Per hour. Brevo's free tier sends about 300 emails a day for the whole app.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_PER_EMAIL = 3;

export type ContactInput = { name: string; email: string; topic: ContactTopic; message: string };
type ContactField = keyof ContactInput;

export function parseContact(
  body: unknown,
): { ok: true; data: ContactInput } | { ok: false; errors: Partial<Record<ContactField, string>> } {
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const text = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : "");
  // Collapse whitespace in the name: it goes into the subject line.
  const name = text("name").replace(/\s+/g, " ");
  const email = normalizeEmail(text("email"));
  const topic = text("topic");
  const message = text("message");

  const errors: Partial<Record<ContactField, string>> = {};
  if (!name) errors.name = "Enter your name";
  else if (name.length > MAX_CONTACT_NAME) errors.name = `Use at most ${MAX_CONTACT_NAME} characters`;
  if (!EMAIL.test(email) || email.length > 254) errors.email = "Enter a valid email address";
  const known = CONTACT_TOPICS.find((t) => t.value === topic);
  if (!known) errors.topic = "Choose a topic";
  if (message.length < MIN_CONTACT_MESSAGE) errors.message = `Write at least ${MIN_CONTACT_MESSAGE} characters`;
  else if (message.length > MAX_CONTACT_MESSAGE) errors.message = `Use at most ${MAX_CONTACT_MESSAGE} characters`;

  if (Object.keys(errors).length || !known) return { ok: false, errors };
  return { ok: true, data: { name, email, topic: known.value, message } };
}

export async function isContactLimited(email: string, ip: string | null) {
  const [byEmail, byIp] = await Promise.all([
    attemptsSince("contact", email, WINDOW_MS),
    ip ? attemptsSince("contact", `ip:${ip}`, WINDOW_MS) : 0,
  ]);
  return byEmail >= MAX_PER_EMAIL || byIp >= MAX_PER_IP;
}

export async function recordContact(email: string, ip: string | null) {
  const rows: (typeof authAttempts.$inferInsert)[] = [{ kind: "contact", key: email }];
  if (ip) rows.push({ kind: "contact", key: `ip:${ip}` });
  await db.insert(authAttempts).values(rows);
}

function escape(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function contactEmail(input: ContactInput, meta: { userId: string | null; ip: string | null }): Email {
  const topic = CONTACT_TOPICS.find((t) => t.value === input.topic)?.label ?? input.topic;
  const account = meta.userId ? `Signed in (user ${meta.userId})` : "Not signed in";
  const details: [string, string][] = [
    ["From", `${input.name} <${input.email}>`],
    ["Topic", topic],
    ["Account", account],
    ["IP", meta.ip ?? "unknown"],
  ];

  return {
    to: LEGAL.contactEmail,
    replyTo: `"${input.name.replace(/["\\]/g, "")}" <${input.email}>`,
    subject: `[${LEGAL.product} contact] ${topic}: ${input.name}`,
    text: [...details.map(([k, v]) => `${k}: ${v}`), "", input.message].join("\n"),
    html: `<!doctype html><html><body style="font:15px/1.6 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#1d1b15;">
<table cellpadding="4" cellspacing="0" style="margin-bottom:16px;">${details
      .map(([k, v]) => `<tr><td style="color:#5c574d;padding-right:12px;">${k}</td><td>${escape(v)}</td></tr>`)
      .join("")}</table>
<div style="white-space:pre-wrap;border-top:1px solid #d5cdc0;padding-top:16px;">${escape(input.message)}</div>
</body></html>`,
  };
}
