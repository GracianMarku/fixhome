import { listTeams, readTeamName, saveTeam } from "@/lib/admin-teams";
import { authorize } from "@/lib/auth";
import { accessError, apiError, isSameOrigin, privateHeaders } from "@/lib/customer-api";

// List the available maintenance teams.
export async function GET() {
  const access = await authorize("Admin");
  if (!access.user) return accessError(access.status);
  try {
    return Response.json({ teams: await listTeams() }, { headers: privateHeaders });
  } catch {
    return apiError(500, "Ekipet nuk u ngarkuan.");
  }
}

// Create a team without provisioning an account.
export async function POST(request: Request) {
  const access = await authorize("Admin");
  if (!access.user) return accessError(access.status);
  if (!isSameOrigin(request)) return accessError(403);
  const name = await readTeamName(request);
  if (!name) return apiError(400, "Shkruani një emër të vlefshëm për ekipin (deri në 120 karaktere).");

  try {
    const team = await saveTeam(name);
    return Response.json({ team, message: "Ekipi u shtua." }, { status: 201, headers: privateHeaders });
  } catch (error) {
    if ((error as { code?: string })?.code === "23505") return apiError(409, "Ky emër ekipi ekziston.");
    return apiError(500, "Ekipi nuk u shtua.");
  }
}
