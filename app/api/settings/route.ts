import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { parseProfile } from "@/lib/auth/validation";
import { getAccountSettings } from "@/lib/settings";

// GET /api/settings: the signed-in user's account details.
// PATCH /api/settings { name?, companyName, companyAddress, teamSize }:
// updates them. Company details are required, as at sign-up; the name is
// optional (empty clears it). Email and password are changed elsewhere.

async function userId() {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function GET() {
  const id = await userId();
  if (!id) return Response.json({ error: "Sign in first." }, { status: 401 });
  const settings = await getAccountSettings(id);
  if (!settings) return Response.json({ error: "Sign in first." }, { status: 401 });
  return Response.json(settings, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const id = await userId();
  if (!id) return Response.json({ error: "Sign in first." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const profile = parseProfile(body);
  if (!profile.ok) return Response.json({ errors: profile.errors }, { status: 400 });

  const { name, companyName, companyAddress, teamSize } = profile.data;
  await db.update(users).set({ name, companyName, companyAddress, teamSize }).where(eq(users.id, id));

  return Response.json({ settings: await getAccountSettings(id) });
}
