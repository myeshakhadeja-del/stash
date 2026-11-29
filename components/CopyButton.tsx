"use client";

import { useState } from "react";

// `name` is read out after "Copy" so screen readers can tell one card's button from another's.
export default function CopyButton({ text, name }: { text: string; name?: string }) {
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied!");
    } catch {
      setStatus("Copy failed");
    }
    setTimeout(() => setStatus(""), 1500);
  }

  return (
    <>
      <button type="button" className="btn min-w-22" onClick={copy}>
        {status || (
          <>
            Copy
            {name && <span className="sr-only"> {name}</span>}
          </>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
    </>
  );
}
