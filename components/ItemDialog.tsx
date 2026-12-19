"use client";

import { useEffect, useRef } from "react";
import { isDate } from "@/lib/dates";
import { namePastedFiles } from "@/lib/paste";
import {
  BUCKETS,
  CATEGORIES,
  bucketLabel,
  type Bucket,
  type Category,
  type ItemInput,
  type VaultFile,
  type VaultItem,
} from "@/lib/types";
import CopyButton from "./CopyButton";

const label = "text-sm font-medium";

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function ItemDialog({
  mode,
  item,
  error,
  pending,
  onClose,
  onEdit,
  onSave,
  onPin,
  onMove,
  onDue,
  onDelete,
  onDeleteFile,
}: {
  mode: "create" | "view" | "edit" | null; // null = closed
  item?: VaultItem; // set for view and edit
  error: string;
  pending: boolean;
  onClose: () => void;
  onEdit: () => void;
  onSave: (input: ItemInput, files: File[]) => void;
  onPin: () => void;
  onMove: (bucket: Bucket) => void;
  onDue: (due: string | null) => void;
  onDelete: () => void;
  onDeleteFile: (file: VaultFile) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (mode && !dialog.open) dialog.showModal();
    if (!mode && dialog.open) dialog.close();
  }, [mode]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    onSave(
      {
        title: String(data.get("title")).trim(),
        category: data.get("category") as Category, // the server action validates it
        content: String(data.get("content")),
        tags: String(data.get("tags"))
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        bucket: data.get("bucket") as Bucket,
        due_on: String(data.get("due_on")) || null,
      },
      // An empty file input still yields one zero-byte File.
      data.getAll("files").filter((f): f is File => f instanceof File && f.size > 0),
    );
  }

  const filesRef = useRef<HTMLInputElement>(null);

  // Pasted screenshots join whatever is already picked in the file input, so they save with the form.
  function paste(e: React.ClipboardEvent) {
    const input = filesRef.current;
    const pasted = Array.from(e.clipboardData.files);
    if (!input || pasted.length === 0) return; // plain text pastes into the fields as usual
    e.preventDefault();
    const all = new DataTransfer();
    for (const file of Array.from(input.files ?? [])) all.items.add(file);
    for (const file of namePastedFiles(pasted)) all.items.add(file);
    input.files = all.files;
  }

  // Typing a year passes through "0002", "0020", ...: wait for a real date instead of saving (and failing on) each.
  function changeDue(e: React.ChangeEvent<HTMLInputElement>) {
    const { value } = e.target;
    if (!value || isDate(value)) onDue(value || null);
  }

  const isLink =item?.category === "Links" && /^https?:\/\/\S+$/i.test(item.content.trim());

  return (
    // onClose also fires for Esc, which keeps the parent's state in sync. m-auto restores the centring Tailwind's reset removes.
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="item-dialog-title"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-xl border border-line bg-surface p-0 text-ink"
    >
      {mode === "view" && item && (
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="item-dialog-title" className="text-xl font-semibold wrap-anywhere">
                {item.title}
              </h2>
              <p className="mt-1 text-sm text-muted">{item.category}</p>
            </div>
            <button type="button" className="btn shrink-0" onClick={onClose}>
              Close
            </button>
          </div>
          <p className="leading-relaxed whitespace-pre-wrap wrap-anywhere">{item.content}</p>
          {isLink && (
            <a
              href={item.content.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center self-start text-accent underline underline-offset-4"
            >
              Open link in new tab
            </a>
          )}
          {item.tags.length > 0 && (
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-accent">
              {item.tags.map((tag) => (
                <li key={tag} className="wrap-anywhere">
                  #{tag}
                </li>
              ))}
            </ul>
          )}
          {item.files.length > 0 && (
            <ul aria-label="Attached files" className="flex flex-col gap-2">
              {item.files.map((file) => (
                <li key={file.id} className="flex items-center gap-3 rounded-lg border border-line bg-raised p-2">
                  {file.mime.startsWith("image/") && (
                    // Plain <img>: the image optimizer would fetch without the session cookie.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/files/${file.id}`}
                      alt=""
                      loading="lazy"
                      className="size-12 shrink-0 rounded-md object-cover"
                    />
                  )}
                  <a
                    href={`/files/${file.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 py-2 text-sm text-accent underline underline-offset-4 wrap-anywhere"
                  >
                    {file.name}
                  </a>
                  <span className="shrink-0 text-xs text-muted">{formatSize(file.size)}</span>
                  <button
                    type="button"
                    className="btn shrink-0 text-danger"
                    disabled={pending}
                    onClick={() => onDeleteFile(file)}
                  >
                    Remove<span className="sr-only"> {file.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {/* Uncontrolled on purpose: a controlled field would snap back to the old value until the save returns. */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-move" className={label}>
                Move to
              </label>
              <select
                id="item-move"
                className="field"
                defaultValue={item.bucket}
                onChange={(e) => onMove(e.target.value as Bucket)}
              >
                {BUCKETS.map((bucket) => (
                  <option key={bucket} value={bucket}>
                    {bucketLabel(bucket)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-remind" className={label}>
                Don&rsquo;t forget on
              </label>
              <input
                id="item-remind"
                type="date"
                className="field"
                defaultValue={item.due_on ?? ""}
                onChange={changeDue}
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2 border-t border-line pt-5">
            {/* A one-line Quick Dump is all title, with no content to copy. */}
            <CopyButton text={item.content || item.title} />
            <button type="button" className="btn" onClick={onEdit}>
              Edit
            </button>
            <button type="button" className="btn" disabled={pending} onClick={onPin}>
              {item.is_pinned ? "Unpin" : "Pin"}
            </button>
            <button type="button" className="btn text-danger sm:ml-auto" disabled={pending} onClick={onDelete}>
              Delete
            </button>
          </div>
        </div>
      )}

      {(mode === "create" || (mode === "edit" && item)) && (
        <form onSubmit={submit} onPaste={paste} className="flex flex-col gap-4 p-6">
          <h2 id="item-dialog-title" className="text-xl font-semibold">
            {mode === "edit" ? "Edit item" : "New item"}
          </h2>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-title" className={label}>
              Title
            </label>
            {/* maxLength values mirror lib/validate.ts */}
            <input
              id="item-title"
              name="title"
              className="field"
              defaultValue={item?.title}
              maxLength={200}
              required
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-category" className={label}>
              Category
            </label>
            <select id="item-category" name="category" className="field" defaultValue={item?.category}>
              {CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-bucket" className={label}>
                Bucket
              </label>
              <select id="item-bucket" name="bucket" className="field" defaultValue={item?.bucket ?? "Unsorted"}>
                {BUCKETS.map((bucket) => (
                  <option key={bucket} value={bucket}>
                    {bucketLabel(bucket)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-due" className={label}>
                Don&rsquo;t forget on <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id="item-due" name="due_on" type="date" className="field" defaultValue={item?.due_on ?? ""} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-content" className={label}>
              Content
            </label>
            <textarea
              id="item-content"
              name="content"
              rows={6}
              className="field"
              defaultValue={item?.content}
              maxLength={20000}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-tags" className={label}>
              Tags (comma-separated)
            </label>
            <input id="item-tags" name="tags" className="field" defaultValue={item?.tags.join(", ")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="item-files" className={label}>
              {mode === "edit" ? "Add files" : "Attach files"}{" "}
              <span className="font-normal text-muted">
                (images, PDFs, documents; up to 4 MB each. Ctrl+V pastes a screenshot)
              </span>
            </label>
            <input
              ref={filesRef}
              id="item-files"
              name="files"
              type="file"
              multiple
              className="field file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:text-ink"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
