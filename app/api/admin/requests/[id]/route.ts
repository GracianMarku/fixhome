import { applyRequestChange, requestChange } from "@/lib/admin-workflow";
import { getAdminRequest } from "@/lib/admin-requests";
import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { parseId } from "@/lib/customer-requests";

// Load the selected request without exposing image bytes.
export async function GET(_request: Request, context: RouteContext<"/api/admin/requests/[id]">) {
  const access = await authorize("Admin");
  if (!access.user) return accessError(access.status);
  const id = parseId((await context.params).id);
  if (!id) return apiError(400, "Numri i kërkesës nuk është i vlefshëm.");

  try {
    const request = await getAdminRequest(id);
    if (!request) return apiError(404, "Kërkesa nuk u gjet.");
    return Response.json({ request }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Kërkesa nuk u ngarkua.");
  }
}

// Process one administrator action against the current database state.
export async function PATCH(request: Request, context: RouteContext<"/api/admin/requests/[id]">) {
  const access = await authorize("Admin");
  if (!access.user) return accessError(access.status);
  if (!isSameOrigin(request)) return accessError(403);
  const id = parseId((await context.params).id);
  if (!id) return apiError(400, "Numri i kërkesës nuk është i vlefshëm.");
  const data = await request.formData().catch(() => null);
  const change = data && requestChange(data);
  if (!change) {
    const action = data?.get("action");
    if (action === "schedule" || action === "reschedule") {
      return apiError(400, "Zgjidhni një orar të vlefshëm në të ardhmen. Kontrolloni ekipin nëse e keni zgjedhur.");
    }
    if (action === "assign") return apiError(400, "Kontrolloni ekipin dhe rifreskoni kërkesën.");
    if (action === "reject") return apiError(400, "Shkruani arsyen e refuzimit (deri në 2000 karaktere).");
    if (action === "complete") return apiError(400, "Shkruani shënimin e përfundimit (deri në 2000 karaktere).");
    return apiError(400, "Veprimi nuk është i vlefshëm.");
  }

  try {
    const result = await applyRequestChange(id, change);
    if (!result.found) return apiError(404, "Kërkesa nuk u gjet.");
    if (change.teamId && !result.teamFound) return apiError(404, "Ekipi nuk u gjet.");
    if (!result.changed) return apiError(409, "Kërkesa ka ndryshuar ose nuk ka ndryshime për t’u ruajtur.");
    return Response.json({ message: "Kërkesa u përditësua." }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Kërkesa nuk u përditësua. Provoni përsëri.");
  }
}
