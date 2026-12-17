import { authorize } from "@/lib/auth";
import { accessError, apiError, privateHeaders } from "@/lib/customer-api";
import { parseId } from "@/lib/customer-requests";
import { getSql } from "@/lib/db";
import { imageTypes } from "@/lib/request-image";
import { maxPhotos } from "@/lib/photo-limits";

// Serve private image bytes to the owner or an authenticated administrator.
export async function GET(request: Request, context: RouteContext<"/api/requests/[id]/image">) {
  const access = await authorize();
  if (!access.user) return accessError(access.status);
  const id = parseId((await context.params).id);
  const positions = new URL(request.url).searchParams.getAll("photo");
  const position = parseId(positions[0] ?? "1");
  if (!id || !position || position > maxPhotos || positions.length > 1) return apiError(404, "Fotografia nuk u gjet.");

  try {
    const [image] = await getSql()`
      SELECT encode(COALESCE(p.image_data, r.image_data), 'base64') AS data,
             COALESCE(p.image_content_type, r.image_content_type) AS type
      FROM service_requests r
      LEFT JOIN service_request_photos p ON p.service_request_id = r.id AND p.position = ${position}
      WHERE r.id = ${id} AND (p.position IS NOT NULL OR (${position}::int = 1 AND r.image_data IS NOT NULL))
        AND (r.customer_id = ${access.user.id} OR ${access.user.role === "Admin"})
    `;
    if (!image || !imageTypes.some((type) => type === image.type)) return apiError(404, "Fotografia nuk u gjet.");

    return new Response(Uint8Array.from(Buffer.from(image.data, "base64")), {
      headers: { ...privateHeaders, "Content-Type": image.type, "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return apiError(500, "Fotografia nuk u ngarkua.");
  }
}
