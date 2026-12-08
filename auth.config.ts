import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

// The part of the Auth.js setup that proxy.ts can load: no database, no
// password hashing. It only reads the JWT cookie. auth.ts adds the adapter,
// the Credentials provider and the database checks on top of this.

export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/signin",
    // Google errors (for example a cancelled consent screen) come back here
    // as ?error=..., and SignInForm shows a message for them.
    error: "/signin",
  },
  providers: [
    // Reads AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from the environment.
    // Linking by email is allowed because Google only returns verified
    // addresses. events.linkAccount in auth.ts removes any password that
    // was set on that email before it was verified.
    Google({ allowDangerousEmailAccountLinking: true }),
  ],
  callbacks: {
    // Copies what the jwt callback (auth.ts) stored in the token onto the
    // session that auth() and useSession() return.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.onboarded = token.onboarded === true;
      return session;
    },
  },
} satisfies NextAuthConfig;
