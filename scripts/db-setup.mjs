import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set (expected in .env.local).");
  process.exit(1);
}

const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");

try {
  // Neon's HTTP query runs one statement per call, so run them one by one.
  const sql = neon(process.env.DATABASE_URL);
  for (const statement of schema.split(/;\s*$/m)) {
    if (statement.trim()) await sql.query(statement);
  }
  console.log("Database ready: vault_items and vault_files tables exist.");
} catch (err) {
  // Print the message only: the full error object can carry connection details.
  console.error(`Database setup failed: ${err.message}`);
  process.exit(1);
}
