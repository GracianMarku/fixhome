import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { authorize } from "@/lib/auth";
import type { UserRole } from "@/types/next-auth";

const checkAccess = cache(authorize);

// Resolve the current profile and redirect visitors who cannot open the page.
export async function requireWorkspaceUser(role?: UserRole) {
  const result = await checkAccess(role);

  if (result.status === 401) redirect("/login");
  if (result.status === 428) redirect("/complete-profile");
  if (result.status === 403) redirect(role === "Admin" ? "/" : "/dashboard");

  return result.user;
}
