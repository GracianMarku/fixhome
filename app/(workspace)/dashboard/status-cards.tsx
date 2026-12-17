"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { StatusPreview } from "@/lib/admin-requests";
import { appointmentFormat, categoryLabel, requestDate, statusLabels, type RequestStatus } from "@/lib/request-labels";

type Count = { status: RequestStatus; count: number };
type Preview = { status: RequestStatus; requests: StatusPreview[] };

// Resolve the action from a fresh authorized result, even if polling has not caught up.
export function StatusCards({ counts }: { counts: Count[] }) {
  const router = useRouter();
  const active = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState<RequestStatus | null>(null);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => () => {
    active.current?.abort();
    active.current = null;
    setLoading(null);
    setPreview(null);
  }, []);

  async function selectStatus({ status, count }: Count) {
    if (!count || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setLoading(status);
    setMessage("");

    try {
      const response = await fetch(`/api/admin/requests?status=${status}&preview=1`, {
        cache: "no-store", signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const { requests }: { requests: StatusPreview[] } = await response.json();
      if (controller.signal.aborted) return;
      if (!Array.isArray(requests) || requests.some(item => item.status !== status)) throw new Error();

      const total = requests[0]?.total ?? 0;
      if (total !== count) router.refresh();
      if (!requests.length) {
        setMessage(`Nuk ka më kërkesa me gjendjen “${statusLabels[status]}”.`);
      } else if (total === 1) {
        router.push(`/admin/requests/${requests[0].id}`);
      } else {
        setPreview({ status, requests });
      }
    } catch {
      if (!controller.signal.aborted) setMessage("Kërkesat nuk u ngarkuan. Provoni përsëri.");
    } finally {
      if (active.current === controller) {
        active.current = null;
        setLoading(null);
      }
    }
  }

  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {counts.map(item => (
          <button key={item.status} type="button" disabled={!item.count} aria-disabled={!item.count || !!loading}
            onClick={event => {
              // Safari does not always focus a button on pointer activation.
              event.currentTarget.focus({ preventScroll: true });
              void selectStatus(item);
            }}
            className="rounded-xl border border-stone-200 p-3 text-left transition-colors enabled:cursor-pointer enabled:hover:border-teal-500 enabled:hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:bg-stone-50">
            <span className="block text-sm font-medium text-stone-700">{statusLabels[item.status]}</span>
            <span className="mt-1 flex items-center justify-between text-xl font-semibold text-teal-900">
              {item.count}
              {item.count > 0 && <span aria-hidden="true" className="text-base text-teal-700">{loading === item.status ? "…" : "→"}</span>}
            </span>
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm text-stone-700 empty:hidden">
        {loading ? "Po ngarkohen kërkesat…" : message}
      </p>
      {preview && <StatusDialog {...preview} dismiss={() => setPreview(null)} />}
    </>
  );
}

// Keep Tab inside the dialog even when the browser would focus its address bar.
function wrapFocus(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const first = event.currentTarget.querySelector("button");
  const last = event.currentTarget.querySelector<HTMLAnchorElement>("footer a");
  if (event.target === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

// Close before unmount so the native dialog can restore focus to its trigger.
function StatusDialog({ status, requests, dismiss }: Preview & { dismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const total = requests[0].total;

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby="status-title" onCancel={dismiss} onKeyDown={wrapFocus}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
      className="status-dialog fixed m-auto max-h-none overflow-hidden rounded-2xl bg-white p-0 text-stone-950 shadow-xl backdrop:bg-stone-950/50">
      <div className="flex max-h-[calc(var(--safe-height)-2rem)] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-stone-200 px-5 py-3">
          <div>
            <h2 id="status-title" className="text-xl font-semibold">{statusLabels[status]} ({total})</h2>
            {requests.length < total && (
              <p className="mt-1 text-sm text-stone-600">Shfaqen {requests.length} kërkesat më të fundit nga {total}.</p>
            )}
          </div>
          <button type="button" aria-label="Mbyll" onClick={dismiss}
            className="size-11 shrink-0 rounded-xl text-2xl text-teal-900 hover:bg-teal-50">×</button>
        </header>
        <ul className="min-h-0 divide-y divide-stone-200 overflow-y-auto overscroll-contain">
          {requests.map(request => (
            <li key={request.id}>
              <Link href={`/admin/requests/${request.id}`} prefetch={false} onNavigate={dismiss}
                className="block space-y-1 px-5 py-4 text-sm wrap-anywhere hover:bg-teal-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-800">
                <span className="block text-base font-semibold">#{request.id} · {request.title}</span>
                <span className="block">{request.customerName} · {categoryLabel(request.category)}</span>
                <span className="block text-stone-600">Dërguar më {requestDate(new Date(request.createdAt))}</span>
                {request.scheduledAt && (
                  <span className="block">Vizita e planifikuar · {appointmentFormat.format(new Date(request.scheduledAt))}</span>
                )}
                <span className="block font-semibold text-teal-800">Shiko kërkesën →</span>
              </Link>
            </li>
          ))}
        </ul>
        <footer className="shrink-0 border-t border-stone-200 p-4">
          <Link href={`/admin/requests?status=${status}`} prefetch={false} onNavigate={dismiss}
            className="block rounded-xl bg-teal-800 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-teal-900">
            Shiko të gjitha kërkesat
          </Link>
        </footer>
      </div>
    </dialog>
  );
}
