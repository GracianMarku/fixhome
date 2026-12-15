import "server-only";

import { getSql } from "@/lib/db";
import { requestFilters, type RequestDetails, type RequestSummary } from "./customer-requests";
import { statusLabels, type RequestStatus } from "./request-labels";

export type AdminSummary = RequestSummary & { customerName: string };
type AdminDetails = RequestDetails & {
  customerName: string;
  customerPhone: string | null;
  teamId: number | null;
  version: string;
};

// Reject malformed or repeated filters instead of silently widening the search.
export function adminFilters(status: unknown, category: unknown) {
  const filters = requestFilters(status, category);
  if ((status && !filters.status) || (category && !filters.categoryId)) return null;
  return filters;
}

// Include every customer and keep photos out of summaries.
export async function listAdminRequests(filters = requestFilters(null, null), limit?: number) {
  return (await getSql()`
    SELECT r.id, r.title, c.name AS category, r.status, r.created_at AS "createdAt",
           COALESCE(NULLIF(concat_ws(' ', p.first_name, p.last_name), ''), p.display_name, 'Klient') AS "customerName"
    FROM service_requests r
    JOIN profiles p ON p.id = r.customer_id
    JOIN categories c ON c.id = r.category_id
    WHERE (${filters.status}::text IS NULL OR r.status = ${filters.status})
      AND (${filters.categoryId}::int IS NULL OR r.category_id = ${filters.categoryId})
    ORDER BY r.created_at DESC, r.id DESC LIMIT ${limit ?? null}
  `) as AdminSummary[];
}

// Keep the full PostgreSQL timestamp precision for detecting stale edits.
export async function getAdminRequest(id: number) {
  const [request] = (await getSql()`
    SELECT r.id, r.title, r.status, r.created_at AS "createdAt", r.updated_at::text AS version,
           r.description, r.address, r.phone_number AS "phoneNumber", c.name AS category,
           r.image_content_type IS NOT NULL AS "hasImage", r.scheduled_at AS "scheduledAt",
           r.rejection_reason AS "rejectionReason", r.completion_note AS "completionNote",
           t.name AS team, r.team_id AS "teamId", p.phone_number AS "customerPhone",
           COALESCE(NULLIF(concat_ws(' ', p.first_name, p.last_name), ''), p.display_name, 'Klient') AS "customerName"
    FROM service_requests r
    JOIN profiles p ON p.id = r.customer_id
    JOIN categories c ON c.id = r.category_id
    LEFT JOIN teams t ON t.id = r.team_id
    WHERE r.id = ${id}
  `) as AdminDetails[];
  return request;
}

// Include zero counts for every status missing from the grouped result.
export async function getAdminRequestCounts() {
  const rows = await getSql()`SELECT status, count(*)::int AS total FROM service_requests GROUP BY status`;
  const totals = new Map(rows.map(row => [row.status, row.total]));
  return Object.keys(statusLabels).map(key => ({
    status: key as RequestStatus, count: totals.get(key) ?? 0,
  }));
}
