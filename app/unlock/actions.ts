"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, tokenForPasscode } from "@/lib/session";

// shortcut: in-memory, so it resets on restart and is per-process; move to a shared store if this ever runs on more than one instance.
let failures = 0;
let lockedUntil = 0;

export async function unlockAction(
  _prevState: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const wait = Math.ceil((lockedUntil - Date.now()) / 1000);
  if (wait > 0) {
    return { error: `Too many attempts. Try again in ${wait} seconds.` };
  }

  const passcode = formData.get("passcode");
  const token = typeof passcode === "string" ? tokenForPasscode(passcode) : null;
  if (!token) {
    if (++failures < 5) return { error: "Wrong passcode." };
    failures = 0;
    lockedUntil = Date.now() + 30_000;
    return { error: "Too many attempts. Try again in 30 seconds." };
  }

  failures = 0;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  redirect("/");
}

export async function lockAction(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/unlock");
}
