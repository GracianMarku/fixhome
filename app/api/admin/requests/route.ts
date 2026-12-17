import { adminFilters, listAdminRequests } from "@/lib/admin-requests";
import { authorize } from "@/lib/auth";
import { accessError, apiError, privateHeaders } from "@/lib/customer-api";

// Return filtered summaries across customers only to administrators.
export async function GET(request: Request) {
  const access = await authorize("Admin");
  if (!access.user) return accessError(access.status);
  const params = new URL(request.url).searchParams;
  const filters = adminFilters(params.get("status"), params.get("category"));
  if (!filters || params.getAll("status").length > 1 || params.getAll("category").length > 1) {
    return apiError(400, "Filtrat nuk janë të vlefshëm.");
  }

  const preview = params.has("preview");
  if (preview && (!filters.status || params.get("preview") !== "1" || params.getAll("preview").length !== 1)) {
    return apiError(400, "Zgjidhni një gjendje të vlefshme.");
  }

  try {
    const requests = await listAdminRequests(filters, preview ? "preview" : undefined);
    return Response.json({ requests }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Kërkesat nuk u ngarkuan.");
  }
}
