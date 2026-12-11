// Shared by the landing-page input and the dashboard audit form.
// Client-side checks are only a courtesy. The server must repeat the
// private-network check before fetching anything (SSRF guard).

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0|\[?::1\]?$)/i;

export function normalizeAuditUrl(raw: string): { url?: string; error?: string } {
  const value = raw.trim();
  if (!value) return { error: "Enter a website address to audit." };

  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { error: "That doesn't look like a website address." };
  }
  if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
    return { error: "That doesn't look like a website address." };
  }
  if (PRIVATE_HOST.test(parsed.hostname)) {
    return {
      error: "That address points to a private network, so we can't audit it.",
    };
  }
  return { url: parsed.toString() };
}
