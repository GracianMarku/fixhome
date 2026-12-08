import { authorize } from "@/lib/auth";
import { accessError, apiError, privateHeaders } from "@/lib/customer-api";
import { parseId } from "@/lib/customer-requests";
import { getSql } from "@/lib/db";
import { imageTypes } from "@/lib/request-image";

// Serve private image bytes to the owner or an authenticated administrator.
export async function GET(_request: Request, context: RouteContext<"/api/requests/[id]/image">) {
  const access = await authorize();
  if (!access.user) return accessError(access.status);
  const id = parseId((await context.params).id);
  if (!id) return apiError(404, "Fotografia nuk u gjet.");

  try {
    const [image] = await getSql()`
      SELECT encode(image_data, 'base64') AS data, image_content_type AS type
      FROM service_requests WHERE id = ${id} AND image_data IS NOT NULL
        AND (customer_id = ${access.user.id} OR ${access.user.role === "Admin"})
    `;
    if (!image || !imageTypes.some((type) => type === image.type)) return apiError(404, "Fotografia nuk u gjet.");

    return new Response(Uint8Array.from(Buffer.from(image.data, "base64")), {
      headers: { ...privateHeaders, "Content-Type": image.type, "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return apiError(500, "Fotografia nuk u ngarkua.");
  }
}
