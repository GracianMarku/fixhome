import { listTeams } from "@/lib/admin-teams";
import { requireWorkspaceUser } from "../../workspace-access";
import { TeamManager } from "./team-manager";

// Load the team directory only after checking administrator access.
export default async function TeamsPage() {
  await requireWorkspaceUser("Admin");
  return (
    <section className="max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Ekipet</h1>
      <TeamManager teams={await listTeams()} />
    </section>
  );
}
