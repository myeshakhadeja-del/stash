"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { isDate } from "@/lib/dates";
import { BUCKETS, MAX_FILE_BYTES, type Bucket, type ItemInput } from "@/lib/types";
import { parseItemInput } from "@/lib/validate";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function checkId(id: unknown) {
  if (typeof id !== "string" || !UUID.test(id)) throw new Error("Invalid item id.");
}

/** Returns the new item's id so files can be attached to it. */
export async function createItem(input: ItemInput): Promise<string> {
  await requireSession();
  const { title, category, content, tags, bucket, due_on } = parseItemInput(input);
  const [row] = await sql`
    INSERT INTO vault_items (title, category, content, tags, bucket, due_on)
    VALUES (${title}, ${category}, ${content}, ${tags}, ${bucket}, ${due_on}::date)
    RETURNING id`;
  revalidatePath("/");
  return row.id;
}

export async function updateItem(id: string, input: ItemInput): Promise<void> {
  await requireSession();
  checkId(id);
  const { title, category, content, tags, bucket, due_on } = parseItemInput(input);
  const updated = await sql`
    UPDATE vault_items
    SET title = ${title}, category = ${category}, content = ${content}, tags = ${tags},
        bucket = ${bucket}, due_on = ${due_on}::date, updated_at = now()
    WHERE id = ${id}
    RETURNING id`;
  // Fail loudly so an edit to an item deleted elsewhere is not silently lost.
  if (updated.length === 0) throw new Error("Item not found.");
  revalidatePath("/");
}

// Moving, dating and pinning are filing, not editing, so they leave updated_at alone.
export async function moveItem(id: string, bucket: Bucket): Promise<void> {
  await requireSession();
  checkId(id);
  if (!BUCKETS.includes(bucket)) throw new Error("Choose a valid bucket.");
  await sql`UPDATE vault_items SET bucket = ${bucket} WHERE id = ${id}`;
  revalidatePath("/");
}

/** `due` is YYYY-MM-DD, or null to take the item off the Don't Forget strip. */
export async function setDue(id: string, due: string | null): Promise<void> {
  await requireSession();
  checkId(id);
  if (due !== null && !isDate(due)) throw new Error("Choose a valid date.");
  await sql`UPDATE vault_items SET due_on = ${due}::date WHERE id = ${id}`;
  revalidatePath("/");
}

export async function setPinned(id: string, pinned: boolean): Promise<void> {
  await requireSession();
  checkId(id);
  if (typeof pinned !== "boolean") throw new Error("Invalid pin value.");
  await sql`UPDATE vault_items SET is_pinned = ${pinned} WHERE id = ${id}`;
  revalidatePath("/");
}

export async function deleteItem(id: string): Promise<void> {
  await requireSession();
  checkId(id);
  await sql`DELETE FROM vault_items WHERE id = ${id}`;
  revalidatePath("/");
}

/** Expects one file under the "file" key. One file per call keeps each request under the body limit. */
export async function addFile(itemId: string, formData: FormData): Promise<void> {
  await requireSession();
  checkId(itemId);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("Choose a file.");
  if (file.size > MAX_FILE_BYTES) throw new Error("File is over 4 MB.");
  // Keep only the last path segment; some browsers send a full path.
  const name = file.name.split(/[\\/]/).pop()!.trim().slice(0, 200) || "file";
  const mime = (file.type || "application/octet-stream").slice(0, 100);
  const data = Buffer.from(await file.arrayBuffer());
  await sql`
    INSERT INTO vault_files (item_id, name, mime, size, data)
    VALUES (${itemId}, ${name}, ${mime}, ${data.length}, ${data})`;
  revalidatePath("/");
}

export async function deleteFile(id: string): Promise<void> {
  await requireSession();
  checkId(id);
  await sql`DELETE FROM vault_files WHERE id = ${id}`;
  revalidatePath("/");
}
