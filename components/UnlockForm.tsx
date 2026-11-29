"use client";

import { useActionState } from "react";
import { unlockAction } from "@/app/unlock/actions";

export default function UnlockForm() {
  const [state, action, pending] = useActionState(unlockAction, {});

  return (
    <form action={action} className="mt-8 flex flex-col gap-2">
      <label htmlFor="passcode" className="text-sm text-muted">
        Passcode
      </label>
      <input
        id="passcode"
        name="passcode"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        aria-invalid={!!state.error}
        aria-describedby="passcode-error"
        className="h-11 rounded-lg border border-line bg-raised px-3 text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      {/* Always rendered so screen readers announce the text when it appears. */}
      <p id="passcode-error" role="alert" className="min-h-5 text-sm text-danger">
        {state.error}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="h-11 rounded-lg bg-accent font-medium text-base outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-60"
      >
        {pending ? "Unlocking…" : "Unlock"}
      </button>
    </form>
  );
}
