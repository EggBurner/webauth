import { auth } from "@/auth";
import { clientIp } from "@/lib/auth/rate-limit";
import { contactEmail, isContactLimited, parseContact, recordContact } from "@/lib/contact";
import { sendEmail } from "@/lib/email/mailer";

// POST /api/contact { name, email, topic, message, website }: emails the
// message to the site owner (lib/contact.ts).
//
// Spam: `website` is a field hidden from people; bots that fill it get a
// normal-looking success and nothing is sent. Real senders are limited to
// 3 messages an hour per email and 5 per IP.

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const honeypot = (body as { website?: unknown })?.website;
  if (typeof honeypot === "string" && honeypot.trim()) return Response.json({ ok: true });

  const parsed = parseContact(body);
  if (!parsed.ok) return Response.json({ errors: parsed.errors }, { status: 400 });

  const ip = clientIp(request.headers);
  if (await isContactLimited(parsed.data.email, ip)) {
    return Response.json(
      { error: "You've sent several messages already. Try again in an hour, or email us directly." },
      { status: 429 },
    );
  }
  await recordContact(parsed.data.email, ip);

  const session = await auth();
  try {
    await sendEmail(contactEmail(parsed.data, { userId: session?.user?.id ?? null, ip }));
  } catch (err) {
    console.error("contact: send failed:", err);
    return Response.json(
      { error: "Your message couldn't be sent. Try again in a few minutes, or email us directly." },
      { status: 502 },
    );
  }
  return Response.json({ ok: true });
}
