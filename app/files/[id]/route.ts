import type { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { isUnlocked } from "@/lib/session";
import { INLINE_TYPES } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_req: NextRequest, ctx: RouteContext<"/files/[id]">) {
  if (!(await isUnlocked())) return new Response("Locked", { status: 401 });
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });

  const [file] = await sql`SELECT name, mime, data FROM vault_files WHERE id = ${id}`;
  if (!file) return new Response("Not found", { status: 404 });

  // Only known-safe types render in the browser. Anything else (HTML, SVG, ...) is forced
  // to download so an uploaded file can never run as a page on this origin.
  const inline = INLINE_TYPES.includes(file.mime);
  return new Response(file.data, {
    headers: {
      "Content-Type": inline ? file.mime : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
