import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { SESSION_ENDED } from "@/lib/auth/session-cookie";
import { firstParam } from "@/components/AuthShell";
import { Logo } from "@/components/Logo";
import { OnboardingForm } from "@/components/OnboardingForm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { AFTER_SIGN_IN } from "@/lib/auth/routes";

export const metadata: Metadata = {
  title: "Set up your account: WebAuth",
  robots: { index: false },
};

export default function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center px-5 md:px-6">
          <Link href="/" aria-label="WebAuth home" className="rounded-sm">
            <Logo height={26} priority />
          </Link>
        </div>
      </header>

      <main className="flex-1 px-5 py-10 md:py-16">
        <div className="mx-auto w-full max-w-[560px]">
          {/* Reads the session, so it streams in; everything above is prerendered. */}
          <Suspense fallback={null}>
            <Onboarding searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function Onboarding({ searchParams }: Pick<PageProps<"/onboarding">, "searchParams">) {
  // The proxy already redirects on the cookie; this checks the database,
  // which is the real answer.
  const session = await auth();
  if (!session?.user?.id) redirect(SESSION_ENDED);

  const [user] = await db
    .select({
      email: users.email,
      companyName: users.companyName,
      emailVerified: users.emailVerified,
      onboardedAt: users.onboardedAt,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  if (!user) redirect(SESSION_ENDED);
  if (user.onboardedAt) redirect(AFTER_SIGN_IN);

  return (
    <OnboardingForm
      email={user.email}
      needsCompany={user.companyName === null}
      emailVerified={user.emailVerified !== null}
      auditUrl={firstParam((await searchParams).url)}
    />
  );
}
