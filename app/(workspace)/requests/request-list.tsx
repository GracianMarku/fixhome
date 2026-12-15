import type { AdminSummary } from "@/lib/admin-requests";
import Link from "next/link";
import type { RequestSummary } from "@/lib/customer-requests";
import { categoryLabel, requestDate, statusLabels } from "@/lib/request-labels";

// Share the request summary display between the dashboard and the list page.
export function RequestList({ requests, emptyMessage }: { requests: (RequestSummary | AdminSummary)[]; emptyMessage: string }) {
  if (!requests.length) return <p className="py-4 text-sm text-stone-600">{emptyMessage}</p>;

  return (
    <ul className="divide-y divide-stone-200">
      {requests.map((request) => (
        <li key={request.id}>
          <Link href={`${'customerName' in request ? '/admin' : ''}/requests/${request.id}`} prefetch={false} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md py-4 focus-visible:outline-2 focus-visible:outline-teal-800">
            <span className="min-w-0">
              {"customerName" in request && <span className="block wrap-anywhere text-sm">#{request.id} · {request.customerName}</span>}
              <span className="block wrap-break-word font-semibold text-teal-900 underline-offset-4 hover:underline">{request.title}</span>
              <span className="mt-1 block text-sm text-stone-600">{categoryLabel(request.category)} · {requestDate(request.createdAt)}</span>
            </span>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">{statusLabels[request.status]}</span>
            {"customerName" in request && <span className="text-sm font-semibold text-teal-800">Shiko detajet</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
