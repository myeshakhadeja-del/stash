"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import {
  addFile,
  createItem,
  deleteFile,
  deleteItem,
  moveItem,
  setDue,
  setPinned,
  updateItem,
} from "@/app/actions";
import {
  BUCKETS,
  MAX_FILE_BYTES,
  bucketLabel,
  type Bucket,
  type ItemInput,
  type VaultFile,
  type VaultItem,
} from "@/lib/types";
import { parseItemInput } from "@/lib/validate";
import DontForget from "./DontForget";
import ItemCard from "./ItemCard";
import ItemDialog from "./ItemDialog";
import QuickDump from "./QuickDump";

type DialogState = { mode: "create" } | { mode: "view" | "edit"; id: string } | null;

const grid = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";
const sectionHeading = "mb-4 text-sm font-semibold tracking-wide text-muted uppercase";
// A private drag type, so text, links and files dragged over a bucket are not mistaken for a card.
const DRAG_TYPE = "application/x-stash-item";

export default function Dashboard({ items }: { items: VaultItem[] }) {
  const [query, setQuery] = useState("");
  const [bucket, setBucket] = useState<Bucket | "All">("All");
  const [dropTarget, setDropTarget] = useState<Bucket | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  // The dialog keeps only the id, so it always shows the freshly revalidated item (and closes if the item is gone).
  const item = dialog && dialog.mode !== "create" ? items.find((i) => i.id === dialog.id) : undefined;
  const mode = !dialog ? null : dialog.mode === "create" ? "create" : item ? dialog.mode : null;

  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (i) =>
      (bucket === "All" || i.bucket === bucket) &&
      (!q ||
        [i.title, i.content, i.bucket, bucketLabel(i.bucket), ...i.tags, ...i.files.map((f) => f.name)].some((text) =>
          text.toLowerCase().includes(q),
        )),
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

  function move(id: string, to: Bucket) {
    const moved = items.find((i) => i.id === id);
    if (moved && moved.bucket !== to) run(() => moveItem(id, to));
  }

  const dropOn = (b: Bucket) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
      e.preventDefault(); // marks the pill as a valid drop target
      e.dataTransfer.dropEffect = "move";
      setDropTarget(b);
    },
    onDragLeave: () => setDropTarget(null),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDropTarget(null);
      move(e.dataTransfer.getData(DRAG_TYPE), b);
    },
  });

  function save(raw: ItemInput, files: File[]) {
    // Validate here too: production builds hide messages thrown by server actions.
    let input: ItemInput;
    try {
      input = parseItemInput(raw);
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Invalid item.");
    }
    const tooBig = files.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) return setError(`"${tooBig.name}" is over 4 MB.`);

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
          showBucket={bucket === "All"}
          onOpen={() => open({ mode: "view", id: i.id })}
          onPin={() => togglePin(i)}
          onDragStart={(e) => {
            e.dataTransfer.setData(DRAG_TYPE, i.id);
            e.dataTransfer.effectAllowed = "move";
          }}
        />
      ))}
    </ul>
  );

  return (
    <>
      {/* The strip renders nothing when nothing is due; empty:hidden then drops its margin as well. */}
      <div className="mt-8 empty:hidden">
        <DontForget items={items} onOpen={(id) => open({ mode: "view", id })} />
      </div>
      <QuickDump />

      <div className="mt-10 flex flex-col gap-4">
        <div className="flex gap-3">
          <label htmlFor="search" className="sr-only">
            Search items
          </label>
          <input
            id="search"
            type="search"
            className="field"
            placeholder="Search notes, links, tags, buckets"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn shrink-0" onClick={() => open({ mode: "create" })}>
            + New Item
          </button>
        </div>
        <div role="group" aria-label="Filter by bucket" className="flex flex-wrap gap-2">
          {(["All", ...BUCKETS] as const).map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={bucket === b}
              onClick={() => setBucket(b)}
              {...(b !== "All" && dropOn(b))}
              className={`btn rounded-full aria-pressed:border-accent aria-pressed:bg-raised aria-pressed:text-accent ${
                dropTarget === b ? "border-accent bg-raised text-accent ring-2 ring-accent" : ""
              }`}
            >
              {b === "All" ? "All" : bucketLabel(b)}
              {/* pointer-events-none: a child that could be hovered would fire dragleave on the pill mid-drag */}
              <span className="pointer-events-none ml-2 text-xs text-muted">
                {b === "All" ? items.length : items.filter((i) => i.bucket === b).length}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted">
          <p role="status">
            {visible.length} of {items.length} {items.length === 1 ? "item" : "items"}
          </p>
          {/* Native drag and drop needs a mouse; touch and keyboard use "Move to" in the item dialog. */}
          <p className="hidden pointer-fine:block">Drag a card onto a bucket to move it</p>
        </div>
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
            <p className="mt-2 text-muted">
              Dump a thought, a link or a screenshot in the box above. Sort it later, or never.
            </p>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-16 text-center">
            <p className="text-lg font-semibold">{q ? "No matches" : "Nothing in here yet"}</p>
            <p className="mt-2 text-muted">
              {q ? "Nothing fits the current search and bucket." : "Dump something above, then move it into this bucket."}
            </p>
            <button
              type="button"
              className="btn mt-6"
              onClick={() => {
                setQuery("");
                setBucket("All");
              }}
            >
              {q ? "Clear search and bucket" : "Show everything"}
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
        onMove={(to) => item && move(item.id, to)}
        onDue={(due) => item && run(() => setDue(item.id, due))}
        onDelete={() => item && remove(item)}
        onDeleteFile={removeFile}
      />
    </>
  );
}
