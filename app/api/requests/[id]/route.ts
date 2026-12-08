import { authorize } from "@/lib/auth";
import { accessError, apiError, privateHeaders } from "@/lib/customer-api";
import { getCustomerRequest, parseId } from "@/lib/customer-requests";

// Return details only to the customer who owns the request.
export async function GET(_request: Request, context: RouteContext<"/api/requests/[id]">) {
  const access = await authorize("Customer");
  if (!access.user) return accessError(access.status);
  const id = parseId((await context.params).id);
  if (!id) return apiError(404, "Kërkesa nuk u gjet.");

  try {
    const request = await getCustomerRequest(access.user.id, id);
    if (!request) return apiError(404, "Kërkesa nuk u gjet.");
    return Response.json({ request }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Kërkesa nuk u ngarkua. Provoni përsëri.");
  }
}
