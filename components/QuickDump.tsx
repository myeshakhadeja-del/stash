"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { addFile, createItem } from "@/app/actions";
import { formatDay, localDate } from "@/lib/dates";
import { namePastedFiles } from "@/lib/paste";
import { quickItem } from "@/lib/quick";
import { MAX_FILE_BYTES, type ItemInput } from "@/lib/types";
import { parseItemInput } from "@/lib/validate";

type Queued = {
  id: number;
  file: File;
  url: string | null; // object URL for the thumbnail; images only
  shot: boolean; // pasted clipboard image: its generated name makes a poor title
};

function release(list: Queued[]) {
  for (const q of list) if (q.url) URL.revokeObjectURL(q.url);
}

export default function QuickDump() {
  const [text, setText] = useState("");
  const [queue, setQueue] = useState<Queued[]>([]);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);

  // Grow with the text. Runs on every change so it also shrinks back after a save.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    // scrollHeight leaves out the border, which border-box sizing counts.
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [text]);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(timer);
  }, [done]);

  // Thumbnails still queued when the page goes away would otherwise leak.
  const latest = useRef(queue);
  useEffect(() => {
    latest.current = queue;
  }, [queue]);
  useEffect(() => () => release(latest.current), []);

  function add(files: File[], fromClipboard: boolean) {
    if (pending) return;
    const added = files
      .filter((file) => file.size > 0) // the server rejects empty files
      .map((file) => {
        const image = file.type.startsWith("image/");
        return {
          id: nextId.current++,
          file,
          url: image ? URL.createObjectURL(file) : null,
          shot: image && fromClipboard,
        };
      });
    setQueue((q) => [...q, ...added]);
  }

  function remove(item: Queued) {
    release([item]);
    setQueue((q) => q.filter((other) => other !== item));
    setError("");
    inputRef.current?.focus();
  }

  function paste(e: React.ClipboardEvent) {
    const files = Array.from(e.clipboardData.files);
    // Text copied from Word or Excel also carries a picture of itself; the text is what was meant.
    if (files.length === 0 || e.clipboardData.getData("text/plain")) return;
    e.preventDefault();
    add(namePastedFiles(files), true);
  }

  function keyDown(e: React.KeyboardEvent) {
    // While an IME is composing, Enter picks a candidate. Safari reports that Enter as keyCode 229.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    save();
  }

  function save() {
    if (pending || (!text.trim() && queue.length === 0)) return;

    const [only] = queue;
    const fallbackTitle =
      queue.length === 1 && !only.shot
        ? only.file.name
        : `${queue.every((q) => q.url) ? "Screenshot" : "Files"} ${formatDay(localDate())}`;

    // Validate here too: production builds hide messages thrown by server actions.
    let input: ItemInput;
    try {
      input = parseItemInput(quickItem(text, fallbackTitle));
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Invalid item.");
    }
    const tooBig = queue.find((q) => q.file.size > MAX_FILE_BYTES);
    if (tooBig) return setError(`"${tooBig.file.name}" is over 4 MB.`);

    setError("");
    setDone(false);
    startTransition(async () => {
      let id: string | undefined;
      let sent = 0;
      try {
        id = await createItem(input);
        for (const { file } of queue) {
          const data = new FormData();
          data.set("file", file);
          await addFile(id, data);
          sent++;
        }
        setDone(true);
      } catch (e) {
        unstable_rethrow(e); // lets a redirect to /unlock (expired session) through
        setError(
          id
            ? `Stashed, but "${queue[sent].file.name}" did not upload. It is still queued: dump again to save it on its own.`
            : e instanceof Error
              ? e.message
              : "Something went wrong.",
        );
      }
      if (id) {
        // The item exists now, so the text goes even if a file failed: saving it again would duplicate it.
        setText("");
        release(queue.slice(0, sent));
        setQueue(queue.slice(sent));
      }
      inputRef.current?.focus();
    });
  }

  return (
    <section aria-label="Quick dump" className="mt-8">
      <label htmlFor="quick-dump" className="sr-only">
        Quick dump
      </label>
      <textarea
        ref={inputRef}
        id="quick-dump"
        rows={1}
        enterKeyHint="send"
        aria-describedby="quick-dump-hint"
        placeholder="Dump anything…"
        className="block max-h-64 w-full resize-none rounded-2xl border-2 border-line bg-surface px-5 py-4 text-xl font-semibold text-ink placeholder:text-muted focus:border-accent sm:px-6 sm:py-5 sm:text-2xl"
        value={text}
        // readOnly rather than disabled: a disabled field would drop the focus the next dump needs.
        readOnly={pending}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={keyDown}
        onPaste={paste}
      />

      {queue.length > 0 && (
        <ul aria-label="Queued files" className="mt-3 flex flex-wrap gap-2">
          {queue.map((q) => (
            <li key={q.id} className="flex items-center gap-1 rounded-lg border border-line bg-raised p-1">
              {q.url ? (
                // Plain <img>: the source is a local object URL, which the image optimizer cannot fetch.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={q.url} alt={q.file.name} className="size-12 rounded-md object-cover" />
              ) : (
                <span className="max-w-40 truncate px-2 text-sm">{q.file.name}</span>
              )}
              <button
                type="button"
                aria-label={`Remove ${q.file.name}`}
                className="btn min-w-10 border-transparent px-0 text-muted hover:text-ink"
                disabled={pending}
                onClick={() => remove(q)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <p id="quick-dump-hint" className="mr-auto text-sm text-muted">
          A note, a link, or a pasted screenshot. Enter saves, Shift+Enter adds a line.
        </p>
        <p aria-live="polite" className="text-sm font-semibold text-accent">
          {done && "Stashed."}
        </p>
        <input
          ref={filesRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            add(Array.from(e.target.files ?? []), false);
            e.target.value = ""; // so picking the same file again still fires onChange
            inputRef.current?.focus();
          }}
        />
        <button type="button" className="btn" disabled={pending} onClick={() => filesRef.current?.click()}>
          Attach
        </button>
        <button
          type="button"
          className="btn btn-primary px-6 font-bold"
          disabled={pending || (!text.trim() && queue.length === 0)}
          onClick={save}
        >
          {pending ? "Dumping…" : "Dump"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
