import "server-only";

import { randomUUID } from "node:crypto";
import { parseId } from "./customer-requests";
import { getSql } from "./db";

type Change = {
  from: "Pending" | "Accepted" | "Scheduled" | "InProgress" | null;
  to: "Accepted" | "Rejected" | "Scheduled" | "InProgress" | "Completed" | null;
  message: string;
  reason?: string;
  note?: string;
  teamId?: number | null;
  appointment?: string;
  version?: string;
};

const localFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Belgrade", dateStyle: "short", timeStyle: "short",
});

// Use the business clock even if the browser and server run in different zones.
export function localAppointment(date: Date) {
  return localFormat.format(date).replace(" ", "T");
}

// Round-trip both Belgrade offsets to exclude invalid dates, DST gaps and repeated hours.
function parseAppointment(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const matches = ["+01:00", "+02:00"].map(offset => new Date(value + offset))
    .filter(date => Number.isFinite(date.getTime()) && localAppointment(date) === value);
  return matches.length === 1 && matches[0].getTime() > Date.now() ? matches[0].toISOString() : null;
}

// Reject empty, oversized or invalid PostgreSQL text.
function requiredText(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.includes("\0") || value.length > 2000) return null;
  return value.trim() || null;
}

// Derive both states on the server. Clients can only select a supported action.
export function requestChange(data: FormData): Change | null {
  const action = data.get("action");
  if (action === "accept") {
    return { from: "Pending", to: "Accepted", message: "Kërkesa juaj u pranua." };
  }
  if (action === "reject") {
    const reason = requiredText(data.get("reason"));
    if (!reason) return null;
    return { from: "Pending", to: "Rejected", reason, message: "Kërkesa juaj u refuzua." };
  }
  if (action === "schedule" || action === "reschedule" || action === "assign") {
    // An omitted field keeps the existing team. An explicit empty option clears it.
    const rawTeam = data.get("teamId");
    const teamId = rawTeam === null ? undefined : parseId(rawTeam);
    if (data.getAll("teamId").length > 1 || (rawTeam !== null && rawTeam !== "" && !teamId)) return null;
    const version = requiredText(data.get("version"));
    if (action === "assign") {
      if (!version || teamId === undefined) return null;
      return {
        from: null, to: null, teamId, version,
        message: teamId ? "Ekipi për kërkesën tuaj u caktua." : "Kërkesa juaj tani është pa ekip të caktuar.",
      };
    }
    const appointment = parseAppointment(data.get("scheduledAt"));
    if (!appointment) return null;
    if (action === "schedule") {
      return { from: "Accepted", to: "Scheduled", teamId, appointment, version: version ?? undefined, message: "Vizita juaj u planifikua." };
    }
    if (!version) return null;
    return {
      from: "Scheduled", to: "Scheduled", teamId, appointment, version,
      message: "Orari ose ekipi i vizitës suaj u ndryshua.",
    };
  }
  if (action === "start") {
    return { from: "Scheduled", to: "InProgress", message: "Puna për kërkesën tuaj filloi." };
  }
  if (action === "complete") {
    const note = requiredText(data.get("note"));
    if (!note) return null;
    return { from: "InProgress", to: "Completed", note, message: "Puna për kërkesën tuaj përfundoi." };
  }
  return null;
}

// Only a successful conditional update can produce a notification in this statement.
export async function applyRequestChange(id: number, change: Change) {
  const team = change.teamId ?? null;
  const updateTeam = change.teamId !== undefined;
  const teamOnly = change.from === null;
  const date = change.appointment ?? null;
  const version = change.version ?? null;
  const [result] = await getSql()`
    WITH valid_team AS (
      SELECT id FROM teams WHERE id = ${team} FOR KEY SHARE
    ), changed AS (
      UPDATE service_requests
      SET status = COALESCE(${change.to}::text, status), updated_at = CURRENT_TIMESTAMP,
          rejection_reason = ${change.reason ?? null}, completion_note = ${change.note ?? null},
          team_id = CASE WHEN ${updateTeam} THEN ${team}::int ELSE team_id END,
          scheduled_at = COALESCE(${date}::timestamptz, scheduled_at)
      WHERE id = ${id}
        AND (status = ${change.from} OR (
          ${teamOnly} AND status IN ('Accepted', 'Scheduled', 'InProgress')
          AND team_id IS DISTINCT FROM ${team}::int
        ))
        AND (${version}::text IS NULL OR updated_at::text = ${version})
        AND (${team}::int IS NULL OR EXISTS (SELECT FROM valid_team))
        AND (${date}::timestamptz IS NULL OR ${date}::timestamptz > CURRENT_TIMESTAMP)
        AND (${change.to}::text IS DISTINCT FROM 'Scheduled' OR status <> 'Scheduled'
             OR (${updateTeam} AND team_id IS DISTINCT FROM ${team}::int)
             OR scheduled_at IS DISTINCT FROM ${date}::timestamptz)
      RETURNING id, customer_id
    ), notified AS (
      INSERT INTO notifications (recipient_id, service_request_id, event_id, message)
      SELECT customer_id, id, ${randomUUID()}, ${change.message} FROM changed
    )
    SELECT EXISTS (SELECT FROM changed) AS changed,
           EXISTS (SELECT FROM service_requests WHERE id = ${id}) AS found,
           EXISTS (SELECT FROM valid_team) AS "teamFound"
  `;
  return result;
}
