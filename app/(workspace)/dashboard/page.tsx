import { getAdminRequestCounts, listAdminRequests } from "@/lib/admin-requests";
import Link from "next/link";
import { StatusCards } from "./status-cards";
import { RequestList } from "../requests/request-list";
import { requireWorkspaceUser } from "../workspace-access";

const shortcut = "block rounded-xl border border-teal-200 bg-white px-4 py-3 text-sm font-semibold text-teal-950 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800";

// Give administrators a service overview and team assignment shortcuts.
export default async function DashboardPage() {
  await requireWorkspaceUser("Admin");
  const [counts, recent] = await Promise.all([getAdminRequestCounts(), listAdminRequests(undefined, 5)]);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Paneli</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">Shqyrtoni kërkesat për shërbim dhe koordinoni ekipet e mirëmbajtjes.</p>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Pasqyra e kërkesave për shërbim</h2>
          <StatusCards counts={counts} />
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
