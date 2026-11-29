"use client";

import type { VaultItem } from "@/lib/types";
import CopyButton from "./CopyButton";

export default function ItemCard({
  item,
  pending,
  onOpen,
  onPin,
}: {
  item: VaultItem;
  pending: boolean;
  onOpen: () => void;
  onPin: () => void;
}) {
  return (
    <li className="relative flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface p-5 transition-colors hover:bg-raised">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 font-semibold wrap-anywhere">
          {/* The ::after stretches this button over the whole card, so the card is clickable without nesting buttons. */}
          <button
            type="button"
            onClick={onOpen}
            className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-xl"
          >
            {item.title}
          </button>
        </h3>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
          {item.category}
        </span>
      </div>
      <p className="line-clamp-3 text-sm leading-relaxed whitespace-pre-line text-muted wrap-anywhere">
        {item.content}
      </p>
      {item.tags.length > 0 && (
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-accent">
          {item.tags.map((tag) => (
            <li key={tag} className="wrap-anywhere">
              #{tag}
            </li>
          ))}
        </ul>
      )}
      {item.files.length > 0 && (
        <p className="text-xs text-muted">
          {item.files.length} {item.files.length === 1 ? "file" : "files"} attached
        </p>
      )}
      <div className="relative z-10 mt-auto flex gap-2 pt-1">
        <CopyButton text={item.content} name={item.title} />
        <button type="button" className="btn" disabled={pending} onClick={onPin}>
          {item.is_pinned ? "Unpin" : "Pin"}
          <span className="sr-only"> {item.title}</span>
        </button>
      </div>
    </li>
  );
}
