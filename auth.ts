import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq, sql } from "drizzle-orm";
import { authConfig } from "@/auth.config";
import { db } from "@/lib/db";
import { accounts, sessions, users, verificationTokens } from "@/lib/db/schema";
import {
  burnPasswordCheck,
  MAX_PASSWORD,
  normalizeEmail,
  verifyPassword,
} from "@/lib/auth/password";
import { clientIp, isSignInLimited, recordFailedSignIn } from "@/lib/auth/rate-limit";
import { grantSignupBonus } from "@/lib/credits";

// Its code reaches the browser as ?code=rate_limited, so SignInForm can show
// "Too many attempts". Every other failure is the plain CredentialsSignin.
class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [
    ...authConfig.providers,
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const email = typeof credentials.email === "string" ? normalizeEmail(credentials.email) : "";
        const password = typeof credentials.password === "string" ? credentials.password : "";
        if (!email || !password || password.length > MAX_PASSWORD) return null;

        const ip = clientIp(request.headers);
        if (await isSignInLimited(email, ip)) throw new RateLimited();

        const [user] = await db
          .select({ id: users.id, email: users.email, name: users.name, image: users.image, passwordHash: users.passwordHash })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        // Unknown email, Google-only account and wrong password all get the
        // same answer, and take about the same time.
        const valid = user?.passwordHash
          ? await verifyPassword(user.passwordHash, password)
          : await burnPasswordCheck(password);

        if (!user || !valid) {
          await recordFailedSignIn(email, ip);
          return null;
        }
        return { id: user.id, email: user.email, name: user.name, image: user.image };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    // Runs at sign-in (user is set) and on every later auth() call. Reading
    // the row each time is what makes a password reset end old sessions,
    // and it keeps `onboarded` current once /onboarding is finished.
    // Returning null deletes the session cookie.
    async jwt({ token, user }) {
      const id = user?.id ?? token.sub;
      if (!id) return null;

      const [row] = await db
        .select({ sessionVersion: users.sessionVersion, onboardedAt: users.onboardedAt })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      if (!row) return null;

      if (user) token.sessionVersion = row.sessionVersion;
      else if (token.sessionVersion !== row.sessionVersion) return null;

      token.sub = id;
      token.onboarded = row.onboardedAt !== null;
      return token;
    },
  },
  events: {
    // Fires when a Google account is attached to a user, new or existing.
    async linkAccount({ user, account }) {
      if (account.provider !== "google" || !user.id) return;

      const [row] = await db
        .select({ emailVerified: users.emailVerified, passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);
      if (!row) return;

      // Google only returns verified addresses, so this account has earned
      // its free audits (a no-op if it already has them).
      await grantSignupBonus(user.id);
      if (row.emailVerified) return;

      // Google proved this person owns the email, so it now counts as verified.
      // If a password was set while the email was still unverified, anyone
      // could have set it, so remove it and end the sessions it opened.
      // The owner can set a new one with "Forgot password?".
      await db
        .update(users)
        .set({
          emailVerified: new Date(),
          ...(row.passwordHash && {
            passwordHash: null,
            sessionVersion: sql`${users.sessionVersion} + 1`,
          }),
        })
        .where(eq(users.id, user.id));
    },
  },
});
