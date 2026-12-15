import Link from "next/link";
import { getCategories, listCustomerRequests, requestFilters } from "@/lib/customer-requests";
import { RequestFilterForm } from "./request-filter-form";
import { requireWorkspaceUser } from "../workspace-access";
import { RequestList } from "./request-list";

// Show only the current customer's requests and retain selected filters in the URL.
export default async function MyRequestsPage({ searchParams }: PageProps<"/requests">) {
  const user = await requireWorkspaceUser("Customer");
  const { status, category } = await searchParams;
  const filters = requestFilters(status, category);
  const [categories, requests] = await Promise.all([getCategories(), listCustomerRequests(user.id, filters)]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Kërkesat e mia</h1>
        <Link href="/requests/new" prefetch={false} className="rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900">Kërkesë e re</Link>
      </div>
      <section aria-label="Lista e kërkesave" className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <RequestFilterForm categories={categories} filters={filters} />
        <RequestList requests={requests} emptyMessage={filters.status || filters.categoryId ? "Nuk u gjetën kërkesa me këta filtra." : "Nuk keni ende kërkesa."} />
      </section>
    </>
  );
}
