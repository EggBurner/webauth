import type { Email } from "@/lib/email/mailer";
import { FREE_AUDITS } from "@/lib/pricing";

// Plain transactional emails in the WebAuth palette: cream paper, ink text,
// one orchid button. Table layout and inline styles because email clients
// ignore most CSS.

const INK = "#1d1b15";
const MUTED = "#5c574d";
const PAPER = "#ece6dc";
const LINE = "#d5cdc0";
const ACCENT = "#e65bc4";
const FONT = "'IBM Plex Sans', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

function escape(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout({
  preheader,
  heading,
  paragraphs,
  button,
  footnote,
}: {
  preheader: string;
  heading: string;
  paragraphs: string[];
  button?: { label: string; href: string };
  footnote: string;
}) {
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font:16px/1.6 ${FONT};color:${INK};">${escape(text)}</p>`;

  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:${PAPER};">
<span style="display:none;max-height:0;overflow:hidden;">${escape(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding-bottom:24px;font:600 20px/1.3 ${FONT};color:${INK};">WebAuth</td></tr>
<tr><td style="border-top:1px solid ${LINE};padding-top:24px;">
<h1 style="margin:0 0 16px;font:600 28px/1.1 ${FONT};color:${INK};">${escape(heading)}</h1>
${paragraphs.map(p).join("\n")}
${
  button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr>
<td style="background:${ACCENT};border-radius:4px;">
<a href="${escape(button.href)}" style="display:inline-block;padding:14px 24px;font:600 16px/1 ${FONT};color:${INK};text-decoration:none;">${escape(button.label)}</a>
</td></tr></table>
<p style="margin:0 0 16px;font:14px/1.5 ${FONT};color:${MUTED};">Or paste this link into your browser:<br><a href="${escape(button.href)}" style="color:${MUTED};word-break:break-all;">${escape(button.href)}</a></p>`
    : ""
}
</td></tr>
<tr><td style="border-top:1px solid ${LINE};padding-top:16px;font:14px/1.5 ${FONT};color:${MUTED};">${escape(footnote)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function verificationEmail(to: string, link: string): Email {
  return {
    to,
    subject: "Verify your email for WebAuth",
    text: [
      "Verify your email",
      "",
      `Open this link to verify your address and get your ${FREE_AUDITS} free audits:`,
      link,
      "",
      "The link works once and expires in 24 hours.",
      "If you didn't sign up for WebAuth, ignore this email.",
    ].join("\n"),
    html: layout({
      preheader: `Verify your address to get your ${FREE_AUDITS} free audits.`,
      heading: "Verify your email",
      paragraphs: [`Confirm this is your address and your ${FREE_AUDITS} free audits are added to your account.`],
      button: { label: "Verify my email", href: link },
      footnote: "The link works once and expires in 24 hours. If you didn't sign up for WebAuth, ignore this email.",
    }),
  };
}

// Sent instead of a verification link when someone signs up with an email
// that already has an account, so the sign-up form never says which emails exist.
export function accountExistsEmail(to: string, signInLink: string, resetLink: string): Email {
  return {
    to,
    subject: "You already have a WebAuth account",
    text: [
      "You already have an account",
      "",
      `Someone tried to sign up for WebAuth with ${to}, which already has an account.`,
      `Sign in: ${signInLink}`,
      `Forgot your password? Reset it here: ${resetLink}`,
      "",
      "If this wasn't you, ignore this email. Nothing has changed.",
    ].join("\n"),
    html: layout({
      preheader: "Sign in instead of signing up.",
      heading: "You already have an account",
      paragraphs: [
        `Someone tried to sign up for WebAuth with ${to}, which already has an account. Sign in instead.`,
        "If you signed up with Google, use Continue with Google on the sign-in page.",
      ],
      button: { label: "Sign in", href: signInLink },
      footnote: `Forgot your password? Reset it at ${resetLink}. If this wasn't you, ignore this email. Nothing has changed.`,
    }),
  };
}

export function passwordResetEmail(to: string, link: string): Email {
  return {
    to,
    subject: "Reset your WebAuth password",
    text: [
      "Reset your password",
      "",
      "Open this link to choose a new password:",
      link,
      "",
      "The link works once and expires in 1 hour. Changing your password signs you out everywhere else.",
      "If you didn't ask for this, ignore this email. Your password stays the same.",
    ].join("\n"),
    html: layout({
      preheader: "Choose a new password. The link expires in 1 hour.",
      heading: "Reset your password",
      paragraphs: [
        "Someone asked to reset the password for this WebAuth account. If that was you, choose a new one below.",
        "Changing it signs you out on every other device.",
      ],
      button: { label: "Choose a new password", href: link },
      footnote: "The link works once and expires in 1 hour. If you didn't ask for this, ignore this email. Your password stays the same.",
    }),
  };
}
