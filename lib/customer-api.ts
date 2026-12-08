import "server-only";

export const privateHeaders = { "Cache-Control": "private, no-store" };

// Return an Albanian error without exposing database or session details.
export function apiError(status: number, error: string) {
  return Response.json({ error }, { status, headers: privateHeaders });
}

// Convert session checks into a consistent API response.
export function accessError(status: 401 | 403 | 428) {
  if (status === 401) return apiError(status, "Kyçuni për të vazhduar.");
  if (status === 428) return apiError(status, "Plotësoni profilin për të vazhduar.");
  return apiError(status, "Nuk keni leje për këtë veprim.");
}

// Reject mutations initiated from another site.
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return request.headers.get("sec-fetch-site") !== "cross-site" && (!origin || origin === new URL(request.url).origin);
}
