import "server-only";
import { hash, verify } from "@node-rs/argon2";

// argon2id with the library defaults (19 MiB memory, 2 passes), which match
// the OWASP minimum. Never log or return the hash.

export const MIN_PASSWORD = 8;
// argon2 accepts long inputs, but there is no reason to hash a megabyte.
export const MAX_PASSWORD = 256;

export function hashPassword(password: string) {
  return hash(password);
}

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await verify(passwordHash, password);
  } catch {
    // A malformed hash counts as a wrong password.
    return false;
  }
}

// Used when the email has no account (or no password), so that answer takes
// as long as a wrong password and the timing doesn't reveal which emails exist.
let dummyHash: Promise<string> | undefined;
export async function burnPasswordCheck(password: string) {
  dummyHash ??= hash("not-a-real-password");
  await verifyPassword(await dummyHash, password);
  return false;
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
