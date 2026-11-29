import { lockAction } from "@/app/unlock/actions";
import Dashboard from "@/components/Dashboard";
import { listItems } from "@/lib/items";
import { requireSession } from "@/lib/session";

// No `dynamic = "force-dynamic"`: reading cookies in requireSession already makes this route dynamic.
export default async function Home() {
  await requireSession();
  const items = await listItems();

  return (
    <>
      {/* z-20 keeps the header above the cards' z-10 action buttons while scrolling */}
      <header className="sticky top-0 z-20 border-b border-line bg-base">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <span className="text-lg font-bold tracking-tight">Stash</span>
          <form action={lockAction}>
            <button type="submit" className="btn">
              Lock Vault
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-12 pb-24 sm:px-6 sm:pt-16">
        <h1 className="text-5xl font-black tracking-tight sm:text-7xl">BE LAZY BE MESSY</h1>
        <Dashboard items={items} />
      </main>
    </>
  );
}
