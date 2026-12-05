import "server-only";

import { neon } from "@neondatabase/serverless";

let sql: ReturnType<typeof neon> | undefined;

// Initialize the server-side query client on first use.
export function getSql() {
  if (sql) return sql;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to connect to the FixHome database.");
  }

  sql = neon(databaseUrl);
  return sql;
}
