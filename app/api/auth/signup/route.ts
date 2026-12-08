import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { parseSignUp } from "@/lib/auth/validation";

// POST /api/auth/signup: creates an email + password account with its company
// details. The form then signs in through Auth.js with the same credentials.
//
// The answer is the same whether or not the email already has an account, so
// this endpoint can't be used to find out who has signed up.
// TODO (mailer step): send the verification email to new users and a
// "you already have an account" email to existing ones.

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

  await db
    .insert(users)
    .values({ email, passwordHash, companyName, companyAddress, teamSize })
    .onConflictDoNothing({ target: users.email });

  return Response.json({ ok: true });
}
