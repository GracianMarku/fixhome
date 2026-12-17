import "server-only";

import { getSql } from "@/lib/db";
import { statusLabels, type RequestStatus } from "@/lib/request-labels";

export type Category = { id: number; name: string };
export type RequestSummary = { id: number; title: string; category: string; status: RequestStatus; createdAt: Date };
export type RequestDetails = RequestSummary & {
  description: string; address: string; phoneNumber: string; hasImage: boolean; photoCount: number;
  scheduledAt: Date | null; rejectionReason: string | null; completionNote: string | null; team: string | null;
};
type Profile = { loginPhone: string | null; firstName: string; lastName: string; phoneNumber: string };

// Parse positive identifiers within PostgreSQL's integer range.
export function parseId(value: unknown) {
  if (typeof value !== "string" || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= 2147483647 ? id : null;
}

// Rebuild only internal request URLs, including when a hidden onboarding field is edited.
export function requestDestination(value: unknown) {
  if (value === "/requests/new") return value;
  const match = typeof value === "string" && /^\/requests\/new\?category=(\d+)$/.exec(value);
  const category = match && parseId(match[1]);
  return category ? `/requests/new?category=${category}` : "/";
}

// Ignore unknown filter values and bind only valid values in request queries.
export function requestFilters(status: unknown, category: unknown) {
  return {
    status: typeof status === "string" && Object.hasOwn(statusLabels, status) ? status as RequestStatus : null,
    categoryId: parseId(category),
  };
}

// Keep historical categories available to the administrator's list filter.
export async function getCategories() {
  return (await getSql()`SELECT id, name FROM categories ORDER BY id`) as Category[];
}

// Share the same service selection between the homepage, form and atomic insert.
export function availableServices() {
  return getSql()`
    SELECT id, name FROM categories
    WHERE name IN ('Electrical', 'Plumbing', 'Sanitary', 'Heating and Air Conditioning',
                   'Household Appliances', 'General Maintenance')
  `;
}

// Use database IDs for the services customers can request today.
export async function getAvailableCategories() {
  return (await getSql()`${availableServices()} ORDER BY id`) as Category[];
}

// Read only the editable profile fields for the signed-in customer.
export async function getCustomerProfile(customerId: number) {
  const [profile] = (await getSql()`
    SELECT login_phone AS "loginPhone", first_name AS "firstName", last_name AS "lastName", phone_number AS "phoneNumber"
    FROM profiles WHERE id = ${customerId} AND role = 'Customer'
  `) as Profile[];
  return profile;
}

// List the customer's requests without fetching private image bytes.
export async function listCustomerRequests(customerId: number, filters = requestFilters(null, null)) {
  return (await getSql()`
    SELECT r.id, r.title, c.name AS category, r.status, r.created_at AS "createdAt",
           r.scheduled_at AS "scheduledAt"
    FROM service_requests r JOIN categories c ON c.id = r.category_id
    WHERE r.customer_id = ${customerId}
      AND (${filters.status}::text IS NULL OR r.status = ${filters.status})
      AND (${filters.categoryId}::integer IS NULL OR r.category_id = ${filters.categoryId})
    ORDER BY r.created_at DESC, r.id DESC
  `) as (RequestSummary & { scheduledAt: Date | null })[];
}

// Include a legacy photo even if the old deployment uploaded it after the backfill.
export function requestPhotoCount() {
  return getSql()`GREATEST((r.image_content_type IS NOT NULL)::int,
    (SELECT count(*)::int FROM service_request_photos WHERE service_request_id = r.id))`;
}

// Read a request only if it belongs to the current customer.
export async function getCustomerRequest(customerId: number, requestId: number) {
  const [request] = (await getSql()`
    SELECT r.id, r.title, c.name AS category, r.status, r.created_at AS "createdAt", r.description, r.address,
           r.phone_number AS "phoneNumber", ${requestPhotoCount()} AS "photoCount",
           r.scheduled_at AS "scheduledAt", r.rejection_reason AS "rejectionReason",
           r.completion_note AS "completionNote", t.name AS team
    FROM service_requests r JOIN categories c ON c.id = r.category_id LEFT JOIN teams t ON t.id = r.team_id
    WHERE r.customer_id = ${customerId} AND r.id = ${requestId}
  `) as RequestDetails[];
  return request && { ...request, hasImage: request.photoCount > 0 };
}
