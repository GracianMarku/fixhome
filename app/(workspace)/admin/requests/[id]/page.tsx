import { listTeams } from "@/lib/admin-teams";
import { localAppointment } from "@/lib/admin-workflow";
import { RequestActions } from "./request-actions";
import { notFound } from "next/navigation";
import { getAdminRequest } from "@/lib/admin-requests";
import { parseId } from "@/lib/customer-requests";
import { RequestView } from "../../../requests/request-view";
import { requireWorkspaceUser } from "../../../workspace-access";

// Show the request and its customer's contact details after checking the role.
export default async function AdminRequestPage({ params }: PageProps<"/admin/requests/[id]">) {
  await requireWorkspaceUser("Admin");
  const id = parseId((await params).id);
  if (!id) notFound();
  const request = await getAdminRequest(id);
  if (!request) notFound();

  const teams = ["Accepted", "Scheduled", "InProgress"].includes(request.status) ? await listTeams() : [];
  return (
    <RequestView request={request} customer={request}>
      <RequestActions
        id={id} status={request.status} teams={teams} teamId={request.teamId} version={request.version}
        scheduledAt={request.scheduledAt ? localAppointment(request.scheduledAt) : ""}
      />
    </RequestView>
  );
}
