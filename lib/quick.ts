import type { ItemInput } from "./types";

/** Turns a raw Quick Dump into an item, so saving never asks for a title, folder or tag. */
export function quickItem(text: string, fallbackTitle: string): ItemInput {
  const body = text.trim();
  const rest = { tags: [] as string[], bucket: "Unsorted" as const, due_on: null };

  if (/^https?:\/\/\S+$/i.test(body)) {
    let title = body;
    try {
      title = new URL(body).hostname.replace(/^www\./, "");
    } catch {
      // not parseable as a URL: keep the text itself as the title
    }
    return { ...rest, title: title.slice(0, 200), category: "Links", content: body };
  }

  const title = (body.split("\n")[0].trim() || fallbackTitle).slice(0, 80);
  // A one-line note is all title; repeating it as content would show it twice.
  return { ...rest, title, category: "Notes", content: body === title ? "" : body };
}
