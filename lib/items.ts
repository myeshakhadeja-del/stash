import { sql } from "./db";
import type { VaultItem } from "./types";

export async function listItems(): Promise<VaultItem[]> {
  const rows = await sql`
    SELECT i.id, i.title, i.category, i.content, i.tags, i.is_pinned, i.bucket,
      to_char(i.due_on, 'YYYY-MM-DD') AS due_on, i.created_at, i.updated_at,
      COALESCE(
        (SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'mime', f.mime, 'size', f.size) ORDER BY f.created_at)
         FROM vault_files f WHERE f.item_id = i.id),
        '[]'::json
      ) AS files
    FROM vault_items i
    ORDER BY i.is_pinned DESC, i.updated_at DESC`;
  // The driver returns timestamptz as Date; the shared type wants ISO strings.
  return rows.map(
    (row) =>
      ({
        ...row,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
      }) as VaultItem,
  );
}
