import { RequestView } from "../request-view";
import { notFound } from "next/navigation";
import { getCustomerRequest, parseId } from "@/lib/customer-requests";
import { CustomerForm } from "../../customer-form";
import { requireWorkspaceUser } from "../../workspace-access";

// Show a single owned request, including an authenticated image and pending-only cancellation.
export default async function RequestDetailsPage({ params }: PageProps<"/requests/[id]">) {
  const user = await requireWorkspaceUser("Customer");
  const id = parseId((await params).id);
  if (!id) notFound();
  const request = await getCustomerRequest(user.id, id);
  if (!request) notFound();

  return (
    <RequestView request={request}>
      {request.status === "Pending" && <CustomerForm endpoint={`/api/requests/${request.id}/cancel`} label="Anulo kërkesën" />}
    </RequestView>
  );
}
