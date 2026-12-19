"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { setDue } from "@/app/actions";
import { addDays, formatDay, localDate } from "@/lib/dates";
import type { VaultItem } from "@/lib/types";

const LIMIT = 5;

// "Today" is the device's date, so it must not be read on the server (other time zone) or while hydrating.
// It is re-read when the tab comes back, so a page left open overnight moves on to the new day.
function subscribe(onChange: () => void) {
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}
const serverToday = () => null;

export default function DontForget({ items, onOpen }: { items: VaultItem[]; onOpen: (id: string) => void }) {
  const today = useSyncExternalStore<string | null>(subscribe, localDate, serverToday);
  if (!today) return null;

  const weekEnd = addDays(today, 7);
  const dated = items
    .filter((i) => i.due_on !== null && i.due_on <= weekEnd)
    .sort((a, b) => a.due_on!.localeCompare(b.due_on!));
  const groups = [
    { id: "today", label: "Today", rows: dated.filter((i) => i.due_on! <= today) },
    { id: "week", label: "Next 7 days", rows: dated.filter((i) => i.due_on! > today) },
  ].filter((g) => g.rows.length > 0);
  if (groups.length === 0) return null;

  return (
    <section aria-labelledby="dont-forget-heading" className="rounded-xl border border-line bg-surface px-4 py-3">
      <h2 id="dont-forget-heading" className="text-xs font-bold tracking-widest text-accent uppercase">
        Don&rsquo;t forget
      </h2>
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:gap-8">
        {groups.map((group) => (
          <div key={group.id} className="min-w-0 flex-1">
            <h3 id={`dont-forget-${group.id}`} className="text-xs font-semibold tracking-wide text-muted uppercase">
              {group.label}
            </h3>
            <ul aria-labelledby={`dont-forget-${group.id}`}>
              {group.rows.slice(0, LIMIT).map((item) => (
                <Row key={item.id} item={item} today={today} onOpen={onOpen} />
              ))}
            </ul>
            {group.rows.length > LIMIT && <p className="text-xs text-muted">+{group.rows.length - LIMIT} more</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

// Each row has its own transition, so only the row being changed is disabled.
function Row({ item, today, onOpen }: { item: VaultItem; today: string; onOpen: (id: string) => void }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const due = item.due_on!;

  function move(to: string | null) {
    setFailed(false);
    startTransition(async () => {
      try {
        await setDue(item.id, to);
      } catch (e) {
        unstable_rethrow(e); // lets a redirect to /unlock (expired session) through
        setFailed(true);
      }
    });
  }

  return (
    <li>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpen(item.id)}
          className="flex min-h-10 min-w-0 flex-1 cursor-pointer flex-col justify-center text-left hover:text-accent"
        >
          <span className="truncate font-semibold">{item.title}</span>
          {due < today ? (
            <span className="truncate text-xs text-danger">overdue &middot; {formatDay(due)}</span>
          ) : (
            due > today && <span className="truncate text-xs text-muted">{formatDay(due)}</span>
          )}
        </button>
        {due <= today && (
          <button
            type="button"
            className="btn shrink-0 px-3"
            disabled={pending}
            aria-label={`Snooze ${item.title} to tomorrow`}
            onClick={() => move(addDays(today, 1))}
          >
            Snooze
          </button>
        )}
        <button
          type="button"
          className="btn shrink-0 px-3"
          disabled={pending}
          aria-label={`Done: ${item.title}`}
          onClick={() => move(null)}
        >
          Done
        </button>
      </div>
      {failed && (
        <p role="alert" className="text-xs text-danger">
          Couldn&rsquo;t update &ldquo;{item.title}&rdquo;. Try again.
        </p>
      )}
    </li>
  );
}
