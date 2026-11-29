import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "stash_session";

// Hashing first gives timingSafeEqual the equal-length buffers it requires.
function safeEqual(a: string, b: string): boolean {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

// Derived from the passcode, so changing the passcode invalidates old sessions.
function sessionToken(passcode: string): string {
  return createHmac("sha256", passcode).update("stash-session-v1").digest("hex");
}

/** The session token when `input` is the vault passcode, otherwise null. */
export function tokenForPasscode(input: string): string | null {
  const passcode = process.env.VAULT_PASSCODE;
  if (!passcode) return null; // fail closed when unset or empty
  return safeEqual(input, passcode) ? sessionToken(passcode) : null;
}

export function isValidToken(token: string | undefined): boolean {
  const passcode = process.env.VAULT_PASSCODE;
  return !!passcode && !!token && safeEqual(token, sessionToken(passcode));
}

export async function isUnlocked(): Promise<boolean> {
  return isValidToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireSession(): Promise<void> {
  if (!(await isUnlocked())) redirect("/unlock");
}
