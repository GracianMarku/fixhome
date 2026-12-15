import "server-only";

import { getSql } from "./db";

export type Team = { id: number; name: string };

// Return the same ordered options for management and scheduling.
export async function listTeams() {
  return (await getSql()`SELECT id, name FROM teams ORDER BY name, id`) as Team[];
}

// Keep names printable and reject values consisting solely of punctuation or spaces.
export async function readTeamName(request: Request) {
  const data = await request.formData().catch(() => null);
  const name = data?.get("name");
  if (typeof name !== "string" || /\p{Cc}/u.test(name)) return null;
  const trimmed = name.trim();
  return trimmed.length <= 120 && /[\p{L}\p{N}]/u.test(trimmed) ? trimmed : null;
}

// Let PostgreSQL enforce uniqueness even during concurrent edits.
export async function saveTeam(name: string, id?: number) {
  const sql = getSql();
  const [team] = id === undefined
    ? await sql`INSERT INTO teams (name) VALUES (${name}) RETURNING id, name`
    : await sql`UPDATE teams SET name = ${name}, updated_at = CURRENT_TIMESTAMP WHERE id = ${id} RETURNING id, name`;
  return team;
}

// ON DELETE RESTRICT protects all assignments, including historical requests.
export async function deleteTeam(id: number) {
  const [team] = await getSql()`DELETE FROM teams WHERE id = ${id} RETURNING id`;
  return team;
}
