import { adminFilters, listAdminRequests } from "@/lib/admin-requests";
import { getCategories } from "@/lib/customer-requests";
import { RequestFilterForm } from "../../requests/request-filter-form";
import { RequestList } from "../../requests/request-list";
import { requireWorkspaceUser } from "../../workspace-access";

// Review requests across all customers, newest first.
export default async function AllRequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  await requireWorkspaceUser("Admin");
  const { status, category } = await searchParams;
  const filters = adminFilters(status, category);
  const [categories, requests] = await Promise.all([getCategories(), filters ? listAdminRequests(filters) : []]);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Të gjitha kërkesat</h1>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <RequestFilterForm categories={categories} filters={filters ?? { status: null, categoryId: null }} />
        {filters ? (
          <RequestList requests={requests} emptyMessage={status || category ? "Nuk u gjetën kërkesa me këta filtra." : "Nuk ka ende kërkesa."} />
        ) : <p role="alert" className="mt-4 text-red-800">Filtrat nuk janë të vlefshëm.</p>}
      </section>
    </>
  );
}
