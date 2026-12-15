import { deleteTeam, readTeamName, saveTeam } from "@/lib/admin-teams";
import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";
import { parseId } from "@/lib/customer-requests";

// Validate the target and translate database constraint violations for the administrator.
async function changeTeam(request: Request, context: RouteContext<"/api/admin/teams/[id]">) {
  const access = await authorize("Admin");
  if (!access.user) return accessError(access.status);
  if (!isSameOrigin(request)) return accessError(403);
  const id = parseId((await context.params).id);
  if (!id) return apiError(400, "Numri i ekipit nuk është i vlefshëm.");
  const removing = request.method === "DELETE";
  const name = removing ? null : await readTeamName(request);
  if (!removing && !name) return apiError(400, "Shkruani një emër të vlefshëm për ekipin (deri në 120 karaktere).");

  try {
    const team = name ? await saveTeam(name, id) : await deleteTeam(id);
    if (!team) return apiError(404, "Ekipi nuk u gjet.");
    const message = removing ? "Ekipi u fshi." : "Ekipi u përditësua.";
    return Response.json({ team, message }, { headers: privateHeaders });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "23505") return apiError(409, "Ky emër ekipi ekziston.");
    if (code === "23503" || code === "23001") {
      return apiError(409, "Ekipi nuk mund të fshihet sepse është caktuar në një kërkesë.");
    }
    return apiError(500, "Veprimi nuk u krye. Provoni përsëri.");
  }
}

export { changeTeam as PATCH, changeTeam as DELETE };
