import { randomUUID } from "node:crypto";
import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { normalizePhone, phoneError, readText } from "@/lib/customer-input";
import { listCustomerRequests, parseId, requestFilters } from "@/lib/customer-requests";
import { getSql } from "@/lib/db";
import { imageContentType, maxImageBytes } from "@/lib/request-image";

const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const requestLimit = maxImageBytes + 64 * 1024;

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

// Validate one upload and create a Pending request at most once per submission ID.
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
      if (size > requestLimit) return apiError(413, "Fotografia nuk mund të jetë më e madhe se 2 MB.");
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
  if (!title || title.length > 120 || title.includes("\0")) return apiError(400, "Shkruani një titull me 1 deri në 120 karaktere.");
  if (!description || description.length > 2000 || description.includes("\0")) return apiError(400, "Shkruani një përshkrim me 1 deri në 2000 karaktere.");
  if (!address || address.length > 240 || address.includes("\0")) return apiError(400, "Shkruani një adresë me 1 deri në 240 karaktere.");
  if (!phone) return apiError(400, phoneError);

  const files = form.getAll("image");
  const [upload] = files;
  if (files.length > 1 || (typeof upload === "string" && upload !== "")) return apiError(400, "Zgjidhni vetëm një fotografi.");
  const file = typeof upload === "string" ? undefined : upload;
  if (file && file.size > maxImageBytes) return apiError(413, "Fotografia nuk mund të jetë më e madhe se 2 MB.");

  try {
    const bytes = file && (file.size > 0 || file.name) ? Buffer.from(await file.arrayBuffer()) : null;
    const contentType = bytes ? imageContentType(bytes) : null;
    if (bytes && !contentType) return apiError(400, "Fotografia duhet të jetë JPEG, PNG ose WebP e vlefshme.");

    const sql = getSql();
    const customerId = access.user.id;
    const [created] = await sql`
      WITH created AS (
        INSERT INTO service_requests (customer_id, category_id, submission_id, title, description, address,
                                      phone_number, status, image_data, image_content_type)
        VALUES (${customerId}, ${categoryId}, ${submissionId}, ${title}, ${description}, ${address}, ${phone},
                'Pending', decode(${bytes?.toString("base64") ?? null}, 'base64'), ${contentType})
        ON CONFLICT (submission_id) DO NOTHING RETURNING id
      ), notified AS (
        INSERT INTO notifications (recipient_id, service_request_id, event_id, message)
        SELECT profiles.id, created.id, ${randomUUID()}, 'Është dërguar një kërkesë e re për shërbim.'
        FROM profiles CROSS JOIN created WHERE profiles.role = 'Admin'
      )
      SELECT id FROM created
    `;
    if (created) return Response.json({ id: created.id }, { status: 201, headers: privateHeaders });

    // A separate statement sees the committed row when a concurrent submission won.
    const [existing] = await sql`
      SELECT id FROM service_requests WHERE submission_id = ${submissionId} AND customer_id = ${customerId}
    `;
    if (existing) return Response.json({ id: existing.id }, { headers: privateHeaders });
    return apiError(409, "Hapni një formular të ri dhe provoni përsëri.");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "23503") {
      return apiError(400, "Kategoria nuk është e disponueshme. Zgjidhni një kategori tjetër.");
    }
    return apiError(500, "Kërkesa nuk u ruajt. Provoni përsëri.");
  }
}
