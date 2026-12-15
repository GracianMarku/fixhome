import { NotificationReceipt } from "../notifications/notification-center";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { RequestDetails } from "@/lib/customer-requests";
import { categoryLabel, requestDate, statusLabels } from "@/lib/request-labels";

const appointmentFormat = new Intl.DateTimeFormat("sq", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Belgrade" });

type Props = {
  request: RequestDetails;
  customer?: { customerName: string; customerPhone: string | null };
  children?: ReactNode;
};

// Share the read-only request information while keeping actions role-specific.
export function RequestView({ request, customer, children }: Props) {
  return (
    <section data-request-id={request.id} className="max-w-3xl">
      <NotificationReceipt requestId={request.id} />
      <Link href={customer ? "/admin/requests" : "/requests"} prefetch={false} className="text-sm font-semibold text-teal-800 underline underline-offset-4">Kthehu te kërkesat</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <h1 className="min-w-0 wrap-break-word text-3xl font-semibold tracking-tight sm:text-4xl">{customer && `#${request.id} · `}{request.title}</h1>
        <p className="rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-900">{statusLabels[request.status]}</p>
      </div>
      <p className="mt-2 text-sm text-stone-600">{categoryLabel(request.category)} · {requestDate(request.createdAt)}</p>

      <div className="mt-6 space-y-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <dl className="grid gap-4 sm:grid-cols-2">
          {customer && <div className="sm:col-span-2 wrap-anywhere"><dt className="font-semibold">Klienti</dt><dd>{customer.customerName} · {customer.customerPhone ?? request.phoneNumber}</dd></div>}
          <div className="min-w-0 sm:col-span-2"><dt className="font-semibold">Përshkrimi</dt><dd className="mt-1 wrap-break-word whitespace-pre-wrap text-stone-700">{request.description}</dd></div>
          <div className="min-w-0"><dt className="font-semibold">Adresa</dt><dd className="mt-1 wrap-break-word text-stone-700">{request.address}</dd></div>
          <div><dt className="font-semibold">Numri i telefonit</dt><dd className="mt-1 text-stone-700">{request.phoneNumber}</dd></div>
          {request.team && <div><dt className="font-semibold">Ekipi</dt><dd className="mt-1 wrap-break-word text-stone-700">{request.team}</dd></div>}
          {request.scheduledAt && <div><dt className="font-semibold">Vizita e planifikuar</dt><dd className="mt-1 text-stone-700">{appointmentFormat.format(request.scheduledAt)}</dd></div>}
          {request.rejectionReason && <div className="min-w-0 sm:col-span-2"><dt className="font-semibold">Arsyeja e refuzimit</dt><dd className="mt-1 wrap-break-word whitespace-pre-wrap text-stone-700">{request.rejectionReason}</dd></div>}
          {request.completionNote && <div className="min-w-0 sm:col-span-2"><dt className="font-semibold">Shënimi i përfundimit</dt><dd className="mt-1 wrap-break-word whitespace-pre-wrap text-stone-700">{request.completionNote}</dd></div>}
        </dl>
        {request.hasImage && (
          <div className="relative aspect-video overflow-hidden rounded-xl bg-stone-100">
            <Image src={`/api/requests/${request.id}/image`} alt="Fotografia e bashkëngjitur kërkesës" fill unoptimized className="object-contain" />
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
