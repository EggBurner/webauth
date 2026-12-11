import "server-only";
import { cookies } from "next/headers";

// Auth.js session cookie names: the __Secure- one on https, and .0/.1/...
// chunks when the JWT is too big for one cookie.
const BASES = ["authjs.session-token", "__Secure-authjs.session-token"];

// Deletes the session cookie. Needed when a session is ended in the
// database (password reset bumps session_version): the proxy only reads the
// cookie, so a stale one would keep sending the user between /signin and
// /dashboard. Only works where cookies can be set (route handlers, actions).
export async function clearSessionCookie() {
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (BASES.some((base) => name === base || name.startsWith(`${base}.`))) store.delete(name);
  }
}

// Where server components send a user whose cookie no longer has a valid
// session: clears it, then goes on to /signin.
export const SESSION_ENDED = "/api/session-ended";
