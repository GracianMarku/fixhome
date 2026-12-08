import Link from "next/link";
import { getCategories, listCustomerRequests, requestFilters } from "@/lib/customer-requests";
import { categoryLabel, statusLabels } from "@/lib/request-labels";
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
        <form className="grid items-end gap-3 border-b border-stone-200 pb-4 sm:grid-cols-[1fr_1fr_auto]">
          <label className="block text-sm font-medium">
            Gjendja
            <select name="status" defaultValue={filters.status ?? ""} className="mt-1 block w-full rounded-lg border border-stone-300 bg-white p-2.5">
              <option value="">Të gjitha gjendjet</option>
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Kategoria
            <select name="category" defaultValue={filters.categoryId ?? ""} className="mt-1 block w-full rounded-lg border border-stone-300 bg-white p-2.5">
              <option value="">Të gjitha kategoritë</option>
              {categories.map(({ id, name }) => <option key={id} value={id}>{categoryLabel(name)}</option>)}
            </select>
          </label>
          <button type="submit" className="min-h-11 rounded-lg border border-teal-200 px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50">Filtro</button>
        </form>
        <RequestList requests={requests} emptyMessage={filters.status || filters.categoryId ? "Nuk u gjetën kërkesa me këta filtra." : "Nuk keni ende kërkesa."} />
      </section>
    </>
  );
}
