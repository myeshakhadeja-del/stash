"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { addFile, createItem, deleteFile, deleteItem, setPinned, updateItem } from "@/app/actions";
import {
  CATEGORIES,
  MAX_FILE_BYTES,
  type Category,
  type ItemInput,
  type VaultFile,
  type VaultItem,
} from "@/lib/types";
import { parseItemInput } from "@/lib/validate";
import ItemCard from "./ItemCard";
import ItemDialog from "./ItemDialog";

type DialogState = { mode: "create" } | { mode: "view" | "edit"; id: string } | null;

const grid = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";
const sectionHeading = "mb-4 text-sm font-semibold tracking-wide text-muted uppercase";

export default function Dashboard({ items }: { items: VaultItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  // The dialog keeps only the id, so it always shows the freshly revalidated item (and closes if the item is gone).
  const item = dialog && dialog.mode !== "create" ? items.find((i) => i.id === dialog.id) : undefined;
  const mode = !dialog ? null : dialog.mode === "create" ? "create" : item ? dialog.mode : null;

  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (i) =>
      (category === "All" || i.category === category) &&
      (!q || [i.title, i.content, ...i.tags, ...i.files.map((f) => f.name)].some((text) => text.toLowerCase().includes(q))),
  );
  const pinned = visible.filter((i) => i.is_pinned);
  const rest = visible.filter((i) => !i.is_pinned);

  function open(next: DialogState) {
    setError("");
    setDialog(next);
  }

  function run(action: () => Promise<void>, onDone?: () => void) {
    setError("");
    startTransition(async () => {
      try {
        await action();
        onDone?.();
      } catch (e) {
        unstable_rethrow(e); // lets a redirect to /unlock (expired session) through
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  const togglePin = (i: VaultItem) => run(() => setPinned(i.id, !i.is_pinned));

  function save(raw: ItemInput, files: File[]) {
    // Validate here too: production builds hide messages thrown by server actions.
    let input: ItemInput;
    try {
      input = parseItemInput(raw);
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Invalid item.");
    }
    const tooBig = files.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) return setError(`"${tooBig.name}" is over 8 MB.`);

    setError("");
    startTransition(async () => {
      let savedId: string | undefined;
      try {
        if (item) await updateItem(item.id, input);
        savedId = item?.id ?? (await createItem(input));
        for (const file of files) {
          const data = new FormData();
          data.set("file", file);
          await addFile(savedId, data);
        }
        setDialog(item ? { mode: "view", id: savedId } : null);
      } catch (e) {
        unstable_rethrow(e);
        // If the item itself was saved, leave the form: saving again would create a duplicate.
        if (savedId) setDialog(item ? { mode: "view", id: savedId } : null);
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  function removeFile(file: VaultFile) {
    if (window.confirm(`Remove "${file.name}"? This cannot be undone.`)) run(() => deleteFile(file.id));
  }

  function remove(i: VaultItem) {
    if (window.confirm(`Delete "${i.title}"? This cannot be undone.`)) {
      run(() => deleteItem(i.id), () => setDialog(null));
    }
  }

  const cards = (list: VaultItem[]) => (
    <ul className={grid}>
      {list.map((i) => (
        <ItemCard
          key={i.id}
          item={i}
          pending={pending}
          onOpen={() => open({ mode: "view", id: i.id })}
          onPin={() => togglePin(i)}
        />
      ))}
    </ul>
  );

  return (
    <>
      <div className="mt-10 flex flex-col gap-4">
        <div className="flex gap-3">
          <label htmlFor="search" className="sr-only">
            Search items
          </label>
          <input
            id="search"
            type="search"
            className="field"
            placeholder="Search title, content, tags"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn btn-primary shrink-0" onClick={() => open({ mode: "create" })}>
            + New Item
          </button>
        </div>
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className="btn rounded-full aria-pressed:border-accent aria-pressed:bg-raised aria-pressed:text-accent"
            >
              {c}
            </button>
          ))}
        </div>
        <p role="status" className="text-sm text-muted">
          {visible.length} of {items.length} {items.length === 1 ? "item" : "items"}
        </p>
      </div>

      {error && !mode && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-10">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
            <p className="text-lg font-semibold">Nothing stashed yet</p>
            <p className="mt-2 text-muted">Use “+ New Item” to save your first note, link, credential or code.</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
            <p className="text-lg font-semibold">No matches</p>
            <p className="mt-2 text-muted">Nothing fits the current search and filter.</p>
            <button
              type="button"
              className="btn mt-6"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Clear search and filter
            </button>
          </div>
        ) : (
          <>
            {pinned.length > 0 && (
              <section aria-labelledby="pinned-heading">
                <h2 id="pinned-heading" className={sectionHeading}>
                  Pinned
                </h2>
                {cards(pinned)}
              </section>
            )}
            {rest.length > 0 && (
              <section aria-labelledby="items-heading">
                <h2 id="items-heading" className={sectionHeading}>
                  {pinned.length > 0 ? "Other items" : "Items"}
                </h2>
                {cards(rest)}
              </section>
            )}
          </>
        )}
      </div>

      <ItemDialog
        mode={mode}
        item={item}
        error={error}
        pending={pending}
        onClose={() => setDialog(null)}
        onEdit={() => item && open({ mode: "edit", id: item.id })}
        onSave={save}
        onPin={() => item && togglePin(item)}
        onDelete={() => item && remove(item)}
        onDeleteFile={removeFile}
      />
    </>
  );
}
