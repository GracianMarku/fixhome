import Link from "next/link";
import { listCustomerRequests, requestFilters } from "@/lib/customer-requests";
import { appointmentFormat, categoryLabel, requestDate, statusLabels } from "@/lib/request-labels";
import { requireWorkspaceUser } from "../workspace-access";

const filters = [
  ["", "Të gjitha"],
  ["Pending", "Në pritje"],
  ["Completed", "Të përfunduara"],
  ["Rejected", "Të refuzuara"],
  ["Cancelled", "Të anuluara"],
];

// Keep older status and category bookmarks scoped to the current customer's requests.
export default async function MyRequestsPage({ searchParams }: PageProps<"/requests">) {
  const user = await requireWorkspaceUser("Customer");
  const { status, category } = await searchParams;
  const selection = requestFilters(status, category);
  const selected = selection.status ?? "";
  const requests = await listCustomerRequests(user.id, selection);

  return (
    <section className="list-page max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Kërkesat e mia</h1>
        <Link href="/requests/new" prefetch={false} className="rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900">
          Kërkesë e re
        </Link>
      </div>
      <nav aria-label="Filtro kërkesat" className="my-6 flex flex-wrap gap-2">
        {filters.map(([value, label]) => (
          <Link key={value} href={value ? `/requests?status=${value}` : "/requests"} prefetch={false}
            aria-current={selected === value && !selection.categoryId ? "page" : undefined}
            className="rounded-full border border-teal-200 bg-white px-4 py-3 text-sm font-medium text-teal-900 hover:bg-teal-50 aria-[current=page]:bg-teal-900 aria-[current=page]:text-white">
            {label}
          </Link>
        ))}
      </nav>
      {!requests.length && (
        <p className="rounded-2xl border border-stone-200 bg-white p-6 text-stone-600">
          {selected || selection.categoryId ? "Nuk ka kërkesa për këtë filtër." : "Nuk keni ende kërkesa. Zgjidhni një shërbim për të filluar."}
        </p>
      )}
      <ul key={`${selected}:${selection.categoryId}`} aria-label="Kërkesat e mia"
        className="list-scroll grid content-start gap-4 md:grid-cols-2">
        {requests.map(request => (
          <li key={request.id} className="flex min-w-0 flex-col rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-stone-600">#{request.id} · {categoryLabel(request.category)}</span>
              <span className="rounded-full bg-teal-50 px-3 py-1 font-semibold text-teal-900">{statusLabels[request.status]}</span>
            </div>
            <h2 className="mt-4 text-xl font-semibold wrap-anywhere">{request.title}</h2>
            <p className="mt-2 text-sm text-stone-600">Dërguar më {requestDate(request.createdAt)}</p>
            {request.scheduledAt && (
              <p className="mt-2 text-sm font-medium text-teal-900">Vizita e planifikuar · {appointmentFormat.format(request.scheduledAt)}</p>
            )}
            <div className="mt-auto pt-5">
              <Link href={`/requests/${request.id}`} prefetch={false}
                className="inline-block rounded-xl border border-teal-200 px-4 py-3 text-sm font-semibold text-teal-900 hover:bg-teal-50">
                Shiko kërkesën <span className="sr-only">#{request.id}</span> →
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
