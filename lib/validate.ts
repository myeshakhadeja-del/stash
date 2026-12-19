import { isDate } from "./dates";
import { BUCKETS, CATEGORIES } from "./types";
import type { Bucket, Category, ItemInput } from "./types";

export function parseItemInput(raw: unknown): ItemInput {
  if (typeof raw !== "object" || raw === null) throw new Error("Invalid item.");
  const { title, category, content, tags, bucket, due_on } = raw as Record<string, unknown>;

  if (typeof title !== "string" || !title.trim()) throw new Error("Title is required.");
  if (title.trim().length > 200) throw new Error("Title must be 200 characters or fewer.");

  if (!CATEGORIES.includes(category as Category)) throw new Error("Choose a valid category.");

  // Content is stored exactly as typed: whitespace can matter in codes and notes.
  if (typeof content !== "string") throw new Error("Content must be text.");
  if (content.length > 20000) throw new Error("Content must be 20,000 characters or fewer.");

  if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string")) {
    throw new Error("Tags must be a list of text.");
  }
  const cleanTags = [...new Set((tags as string[]).map((t) => t.trim()).filter(Boolean))];
  if (cleanTags.length > 20) throw new Error("Use 20 tags or fewer.");
  if (cleanTags.some((t) => t.length > 40)) throw new Error("Each tag must be 40 characters or fewer.");

  if (!BUCKETS.includes(bucket as Bucket)) throw new Error("Choose a valid bucket.");
  if (due_on !== null && !isDate(due_on)) throw new Error("Choose a valid date.");

  return {
    title: title.trim(),
    category: category as Category,
    content,
    tags: cleanTags,
    bucket: bucket as Bucket,
    due_on: due_on as string | null,
  };
}
