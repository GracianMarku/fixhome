import { randomUUID } from "node:crypto";
import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { parseId } from "@/lib/customer-requests";
import { getSql } from "@/lib/db";

// Cancel an owned Pending request and record its notification atomically.
export async function POST(request: Request, context: RouteContext<"/api/requests/[id]/cancel">) {
  if (!isSameOrigin(request)) return accessError(403);
  const access = await authorize("Customer");
  if (!access.user) return accessError(access.status);
  const id = parseId((await context.params).id);
  if (!id) return apiError(404, "Kërkesa nuk u gjet.");

  try {
    const sql = getSql();
    const customerId = access.user.id;
    const [changed] = await sql`
      WITH cancelled AS (
        UPDATE service_requests SET status = 'Cancelled', updated_at = CURRENT_TIMESTAMP
        WHERE customer_id = ${customerId} AND id = ${id} AND status = 'Pending'
        RETURNING id, customer_id
      ), notified AS (
        INSERT INTO notifications (recipient_id, service_request_id, event_id, message)
        SELECT customer_id, id, ${randomUUID()}, 'Kërkesa juaj është anuluar.' FROM cancelled
      )
      SELECT id FROM cancelled
    `;
    if (changed) return Response.json({ id: changed.id }, { headers: privateHeaders });

    const [owned] = await sql`SELECT id FROM service_requests WHERE id = ${id} AND customer_id = ${customerId}`;
    if (!owned) return apiError(404, "Kërkesa nuk u gjet.");
    return apiError(409, "Mund të anulohen vetëm kërkesat që janë në pritje.");
  } catch {
    return apiError(500, "Kërkesa nuk u anulua. Provoni përsëri.");
  }
}
