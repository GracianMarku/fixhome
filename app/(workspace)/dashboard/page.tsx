import { getAdminRequestCounts, listAdminRequests } from "@/lib/admin-requests";
import Link from "next/link";
import { getRequestCounts, listCustomerRequests } from "@/lib/customer-requests";
import { statusLabels } from "@/lib/request-labels";
import { RequestList } from "../requests/request-list";
import { requireWorkspaceUser } from "../workspace-access";

const primaryAction = "inline-flex min-h-11 w-fit items-center rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800";
const shortcut = "block rounded-xl border border-teal-200 bg-white px-4 py-3 text-sm font-semibold text-teal-950 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800";

// Choose the dashboard using the current database role.
export default async function DashboardPage() {
  const user = await requireWorkspaceUser();

  return user.role === "Admin" ? <AdminDashboard /> : <CustomerDashboard customerId={user.id} />;
}

// Give customers a direct way to start or review a request.
async function CustomerDashboard({ customerId }: { customerId: number }) {
  const [counts, recent] = await Promise.all([getRequestCounts(customerId), listCustomerRequests(customerId, undefined, 5)]);
  const statistics = [
    ["Gjithsej", counts.total], ["Në pritje", counts.pending],
    ["Aktive", counts.active], ["Të përfunduara", counts.completed],
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Paneli</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">Ndiqni kërkesat tuaja për mirëmbajtjen e shtëpisë.</p>
        </div>
        <Link href="/requests/new" prefetch={false} className={primaryAction}>Kërkesë e re</Link>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statistics.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-stone-200 bg-white p-4">
            <dt className="text-sm font-medium text-stone-600">{label}</dt>
            <dd className="mt-2 text-2xl font-semibold text-teal-900">{value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="recent-requests" className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="recent-requests" className="text-lg font-semibold">Kërkesat e fundit</h2>
          <Link href="/requests" prefetch={false} className="text-sm font-semibold text-teal-800 underline underline-offset-4">Shiko të gjitha</Link>
        </div>
        <RequestList requests={recent} emptyMessage="Nuk keni ende kërkesa." />
      </section>
    </>
  );
}

// Give administrators a service overview and team assignment shortcuts.
async function AdminDashboard() {
  await requireWorkspaceUser("Admin");
  const [counts, recent] = await Promise.all([getAdminRequestCounts(), listAdminRequests(undefined, 5)]);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Paneli</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">Shqyrtoni kërkesat për shërbim dhe koordinoni ekipet e mirëmbajtjes.</p>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Pasqyra e kërkesave për shërbim</h2>
          <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {counts.map(({ status, count }) => (
              <div key={status} className="rounded-xl border border-stone-200 p-3">
                <dt className="text-sm font-medium text-stone-700">{statusLabels[status]}</dt>
                <dd className="mt-1 text-xl font-semibold text-teal-900">{count}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="admin-shortcuts" className="rounded-2xl border border-teal-100 bg-teal-50 p-5 sm:p-6">
          <h2 id="admin-shortcuts" className="text-lg font-semibold text-teal-950">Menaxhimi i ekipeve</h2>
          <ul className="mt-4 space-y-2">
            <li><Link href="/admin/teams" prefetch={false} className={shortcut}>Menaxho ekipet</Link></li>
            <li><Link href="/admin/requests" prefetch={false} className={shortcut}>Shqyrto kërkesat për caktimin e ekipit</Link></li>
          </ul>
        </section>
      </div>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Kërkesat e fundit</h2>
          <Link href="/admin/requests" prefetch={false} className={shortcut}>Shiko të gjitha</Link>
        </div>
        <RequestList requests={recent} emptyMessage="Nuk ka ende kërkesa." />
      </section>
    </>
  );
}
