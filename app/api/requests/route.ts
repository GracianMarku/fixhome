import { randomUUID } from "node:crypto";
import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { normalizePhone, phoneError, readText } from "@/lib/customer-input";
import { availableServices, listCustomerRequests, parseId, requestFilters } from "@/lib/customer-requests";
import { getSql } from "@/lib/db";
import { imageContentType, maxImageBytes } from "@/lib/request-image";
import { maxPhotos, maxPhotoBytesTotal, requestLimit } from "@/lib/photo-limits";
import { categoryLabels } from "@/lib/request-labels";

const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// List the signed-in customer's requests with optional filters.
export async function GET(request: Request) {
  const access = await authorize("Customer");
  if (!access.user) return accessError(access.status);
  const params = new URL(request.url).searchParams;

  try {
    const requests = await listCustomerRequests(access.user.id, requestFilters(params.get("status"), params.get("category")));
    return Response.json({ requests }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Kërkesat nuk u ngarkuan. Provoni përsëri.");
  }
}

// Insert the request, its photos and admin notifications together, once per submission ID.
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return accessError(403);
  const access = await authorize("Customer");
  if (!access.user) return accessError(access.status);
  if (!request.body) return apiError(400, "Formulari i kërkesës nuk u lexua.");

  let form: FormData;
  const reader = request.body.getReader();
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > requestLimit) return apiError(413, "Kërkesa është shumë e madhe. Zgjidhni fotografi më të vogla.");
      chunks.push(chunk.value);
    }
    const body = Uint8Array.from(Buffer.concat(chunks, size));
    form = await new Response(body, { headers: { "Content-Type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return apiError(400, "Formulari i kërkesës nuk u lexua.");
  } finally {
    reader.releaseLock();
  }

  const submissionId = readText(form, "submissionId");
  const categoryId = parseId(readText(form, "categoryId"));
  const title = readText(form, "title");
  const description = readText(form, "description");
  const address = readText(form, "address");
  const phone = normalizePhone(readText(form, "phoneNumber"));
  if (!submissionIdPattern.test(submissionId)) return apiError(400, "Rifreskoni faqen dhe provoni përsëri.");
  if (!categoryId) return apiError(400, "Zgjidhni një kategori të vlefshme.");
  if (title.length > 120 || title.includes("\0")) return apiError(400, "Titulli mund të ketë deri në 120 karaktere.");
  if (!description || description.length > 2000 || description.includes("\0")) return apiError(400, "Shkruani një përshkrim me 1 deri në 2000 karaktere.");
  if (!address || address.length > 240 || address.includes("\0")) return apiError(400, "Shkruani një adresë me 1 deri në 240 karaktere.");
  if (!phone) return apiError(400, phoneError);

  const files = form.getAll("image");
  if (files.length > maxPhotos) return apiError(400, "Mund të bashkëngjitni deri në 3 fotografi.");
  for (const [key, value] of form) {
    if (key !== "image" && typeof value !== "string") return apiError(400, "Skedari nuk është i vlefshëm.");
  }

  try {
    const photos = [];
    let total = 0;
    for (const file of files) {
      if (typeof file === "string") return apiError(400, "Fotografia nuk është e vlefshme.");
      if (!file.name && !file.size) continue;
      total += file.size;
      if (file.size > maxImageBytes || total > maxPhotoBytesTotal) {
        return apiError(413, "Lejohen deri në 2 MB për fotografi dhe 3 MB gjithsej.");
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = imageContentType(bytes);
      if (!type || (file.type && file.type !== type)) {
        return apiError(400, "Çdo fotografi duhet të jetë JPEG, PNG ose WebP e vlefshme.");
      }
      photos.push({ type, data: bytes.toString("base64") });
    }

    const sql = getSql();
    const customerId = access.user.id;
    const [result] = await sql`
      WITH selected AS (
        SELECT id, name FROM (${availableServices()}) services WHERE id = ${categoryId}
      ), created AS (
        INSERT INTO service_requests (customer_id, category_id, submission_id, title, description, address, phone_number)
        SELECT ${customerId}, selected.id, ${submissionId},
               COALESCE(${title || null}::text, ${JSON.stringify(categoryLabels)}::jsonb ->> selected.name, selected.name),
               ${description}, ${address}, ${phone}
        FROM selected
        ON CONFLICT (submission_id) DO NOTHING RETURNING id
      ), attached AS (
        INSERT INTO service_request_photos (service_request_id, position, image_data, image_content_type)
        SELECT created.id, photo.ordinality, decode(photo.value ->> 'data', 'base64'), photo.value ->> 'type'
        FROM created CROSS JOIN jsonb_array_elements(${JSON.stringify(photos)}::jsonb) WITH ORDINALITY AS photo
      ), notified AS (
        INSERT INTO notifications (recipient_id, service_request_id, event_id, message)
        SELECT profiles.id, created.id, ${randomUUID()}, 'Është dërguar një kërkesë e re për shërbim.'
        FROM profiles CROSS JOIN created WHERE profiles.role = 'Admin'
      )
      SELECT created.id FROM selected LEFT JOIN created ON true
    `;
    if (!result) return apiError(400, "Kategoria nuk është e disponueshme. Zgjidhni një kategori tjetër.");
    if (result.id) return Response.json({ id: result.id }, { status: 201, headers: privateHeaders });

    // A separate statement sees the committed row when a concurrent submission won.
    const [existing] = await sql`
      SELECT id FROM service_requests WHERE submission_id = ${submissionId} AND customer_id = ${customerId}
    `;
    if (existing) return Response.json({ id: existing.id }, { headers: privateHeaders });
    return apiError(409, "Hapni një formular të ri dhe provoni përsëri.");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "42P01"
        && error.message.includes("service_request_photos")) {
      console.error("POST /api/requests: missing service_request_photos (42P01). Apply migrations/002_request_photos_optional_teams.sql.");
      return apiError(503, "Shërbimi për dërgimin e kërkesave nuk është i disponueshëm për momentin. Provoni më vonë.");
    }
    if (error instanceof Error && "code" in error && error.code === "23503") {
      return apiError(400, "Kategoria nuk është e disponueshme. Zgjidhni një kategori tjetër.");
    }
    return apiError(500, "Kërkesa nuk u ruajt. Provoni përsëri.");
  }
}
