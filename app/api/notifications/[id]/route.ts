import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { parseId } from "@/lib/customer-requests";
import { markNotificationRead } from "@/lib/notifications";

// Never accept a recipient ID from the browser.
export async function PATCH(request: Request, context: RouteContext<"/api/notifications/[id]">) {
  const access = await authorize();
  if (!access.user) return accessError(access.status);
  if (!isSameOrigin(request)) return accessError(403);
  const id = parseId((await context.params).id);
  const params = new URL(request.url).searchParams;
  const requestId = parseId(params.get("requestId"));
  if (!id || (params.has("requestId") && !requestId) || params.getAll("requestId").length > 1) {
    return apiError(400, "Numri i njoftimit ose i kërkesës nuk është i vlefshëm.");
  }

  try {
    const notification = await markNotificationRead(access.user, id, requestId);
    if (!notification) return apiError(404, "Njoftimi nuk u gjet.");
    return Response.json({ notification }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Njoftimi nuk u shënua si i lexuar.");
  }
}
