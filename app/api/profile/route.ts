import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { readCustomerProfile } from "@/lib/customer-input";
import { getSql } from "@/lib/db";

// Update only the signed-in customer's editable profile fields.
export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return accessError(403);
  const access = await authorize("Customer");
  if (!access.user) return accessError(access.status);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return apiError(400, "Formulari i profilit nuk u lexua.");
  }
  const profile = readCustomerProfile(form);
  if ("error" in profile) return apiError(400, profile.error);

  try {
    const { firstName, lastName, phoneNumber } = profile;
    const [updated] = (await getSql()`
      UPDATE profiles SET first_name = ${firstName}, last_name = ${lastName}, phone_number = ${phoneNumber},
                          display_name = ${`${firstName} ${lastName}`}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${access.user.id} AND role = 'Customer' RETURNING id
    `) as { id: number }[];
    if (!updated) return accessError(403);
    return Response.json({ updated: true }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Të dhënat nuk u ruajtën. Provoni përsëri.");
  }
}
