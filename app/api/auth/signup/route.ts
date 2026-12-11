import { after } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { parseSignUp } from "@/lib/auth/validation";
import { sendVerificationEmail } from "@/lib/auth/verification";
import { appUrl, sendEmail } from "@/lib/email/mailer";
import { accountExistsEmail } from "@/lib/email/templates";

// POST /api/auth/signup: creates an email + password account with its company
// details. The form then signs in through Auth.js with the same credentials.
//
// The answer is the same whether or not the email already has an account, so
// this endpoint can't be used to find out who has signed up. New users get a
// verification link; existing ones get a "you already have an account" email.
// Both are sent after the response, so the timing doesn't differ either.

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = parseSignUp(body);
  if (!parsed.ok) {
    return Response.json({ errors: parsed.errors }, { status: 400 });
  }

  const { email, password, companyName, companyAddress, teamSize } = parsed.data;
  // Hash before the insert either way, so both outcomes take the same time.
  const passwordHash = await hashPassword(password);

  const [created] = await db
    .insert(users)
    .values({ email, passwordHash, companyName, companyAddress, teamSize })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });

  after(async () => {
    try {
      if (created) {
        await sendVerificationEmail({ id: created.id, email });
        return;
      }
      // No insert means the email already has an account (password or Google).
      await sendEmail(accountExistsEmail(email, appUrl("/signin"), appUrl("/forgot-password")));
    } catch (error) {
      // The user can still ask for the link again from the next screen.
      console.error("[signup] email failed", error);
    }
  });

  return Response.json({ ok: true });
}
