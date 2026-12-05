import Link from "next/link";
import { requireWorkspaceUser } from "../workspace-access";

const requestStatuses = [
  "Në pritje",
  "E pranuar",
  "E planifikuar",
  "Në proces",
  "E përfunduar",
  "E refuzuar",
  "E anuluar",
];

const primaryAction = "inline-flex min-h-11 w-fit items-center rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800";
const shortcut = "block rounded-xl border border-teal-200 bg-white px-4 py-3 text-sm font-semibold text-teal-950 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800";

// Choose the dashboard using the current database role.
export default async function DashboardPage() {
  const user = await requireWorkspaceUser();

  return user.role === "Admin" ? <AdminDashboard /> : <CustomerDashboard />;
}

// Give customers a direct way to start or review a request.
function CustomerDashboard() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Paneli</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">Ndiqni kërkesat tuaja për mirëmbajtjen e shtëpisë.</p>
        </div>
        <Link href="/requests/new" prefetch={false} className={primaryAction}>Kërkesë e re</Link>
      </div>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <RequestOverview title="Gjendja e kërkesave" message="Numri i kërkesave sipas gjendjes do të shfaqet këtu kur të mund t’i ndiqni kërkesat." />
        <section aria-labelledby="customer-shortcuts" className="rounded-2xl border border-teal-100 bg-teal-50 p-5 sm:p-6">
          <h2 id="customer-shortcuts" className="text-lg font-semibold text-teal-950">Kërkesat tuaja</h2>
          <Link href="/requests" prefetch={false} className={`mt-4 ${shortcut}`}>Shiko kërkesat e mia</Link>
        </section>
      </div>
    </>
  );
}

// Give administrators a service overview and team assignment shortcuts.
function AdminDashboard() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Paneli</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">Shqyrtoni kërkesat për shërbim dhe koordinoni ekipet e mirëmbajtjes.</p>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <RequestOverview title="Pasqyra e kërkesave për shërbim" message="Numri i kërkesave sipas gjendjes do të shfaqet këtu kur të mund t’i menaxhoni kërkesat." />
        <section aria-labelledby="admin-shortcuts" className="rounded-2xl border border-teal-100 bg-teal-50 p-5 sm:p-6">
          <h2 id="admin-shortcuts" className="text-lg font-semibold text-teal-950">Menaxhimi i ekipeve</h2>
          <ul className="mt-4 space-y-2">
            <li><Link href="/admin/teams" prefetch={false} className={shortcut}>Menaxho ekipet</Link></li>
            <li><Link href="/admin/requests" prefetch={false} className={shortcut}>Shqyrto kërkesat për caktimin e ekipit</Link></li>
          </ul>
        </section>
      </div>
    </>
  );
}

// List lifecycle states with an explicit unavailable value until data is connected.
function RequestOverview({ title, message }: { title: string; message: string }) {
  return (
    <section aria-labelledby="request-overview" className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <h2 id="request-overview" className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-stone-600">{message}</p>
      <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {requestStatuses.map((status) => (
          <div key={status} className="rounded-xl border border-stone-200 px-3 py-3 sm:px-4">
            <dt className="text-sm font-medium text-stone-700">{status}</dt>
            <dd className="mt-1 text-xl leading-none text-stone-500">
              <span aria-hidden="true">—</span>
              <span className="sr-only">Numri nuk është ende i disponueshëm</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
