import { redirect } from "next/navigation";
import UnlockForm from "@/components/UnlockForm";
import { isUnlocked } from "@/lib/session";

export default async function UnlockPage() {
  if (await isUnlocked()) redirect("/");

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-ink">
          Stash
        </h1>
        <p className="mt-2 text-center text-sm text-muted">
          Enter your passcode to unlock the vault.
        </p>
        <UnlockForm />
      </div>
    </main>
  );
}
