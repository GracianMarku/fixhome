"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { requestDestination } from "@/lib/customer-requests";
import { readCustomerProfile } from "@/lib/customer-input";
import { getSql } from "@/lib/db";

// Complete the signed-in customer's profile using only the editable fields.
export async function completeProfile(_previousError: string | null, formData: FormData): Promise<string | null> {
  const user = await getCurrentUser();
  const destination = requestDestination(formData.get("next"));
  if (!user) redirect(destination === "/" ? "/login" : destination);
  if (user.role === "Admin") redirect("/dashboard");
  if (user.profileComplete) redirect(destination);

  const profile = readCustomerProfile(formData);
  if ("error" in profile) return profile.error;

  const { firstName, lastName, phoneNumber } = profile;
  const displayName = `${firstName} ${lastName}`;
  try {
    await getSql()`
      UPDATE profiles
      SET first_name = ${firstName}, last_name = ${lastName}, phone_number = ${phoneNumber},
          display_name = ${displayName}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${user.id} AND role = 'Customer'
        AND (first_name IS NULL OR last_name IS NULL OR phone_number IS NULL)
    `;
  } catch {
    return "Të dhënat nuk u ruajtën. Provoni përsëri.";
  }

  revalidatePath("/", "layout");
  redirect(destination);
}
