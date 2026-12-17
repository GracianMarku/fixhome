"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { NotificationItem } from "@/lib/notifications";
import type { UserRole } from "@/types/next-auth";
import { useNotifications } from "./use-notifications";

const NotificationContext = createContext<{
  items: NotificationItem[] | null;
  unread: number;
  failed: boolean;
  role: UserRole;
  refresh: () => void;
} | null>(null);

const dateFormat = new Intl.DateTimeFormat("sq", {
  timeZone: "Europe/Belgrade", dateStyle: "medium", timeStyle: "short",
});

// Share one feed between the workspace header, history and authorized request pages.
export function NotificationCenter({ identity, role, initialVersion, children }: {
  identity: string;
  role: UserRole;
  initialVersion: string;
  children: ReactNode;
}) {
  const { toasts, setToasts, ...feed } = useNotifications(identity, initialVersion);
  const current = toasts[0];

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => setToasts(queue => queue.slice(1)), 5000);
    return () => window.clearTimeout(timer);
  }, [current, setToasts]);

  return (
    <NotificationContext.Provider value={{ ...feed, role }}>
      {children}
      <div role="status" aria-live="polite" className="fixed left-[calc(var(--safe-left)+1rem)] right-[calc(var(--safe-right)+1rem)] bottom-[calc(var(--safe-bottom)+1.25rem)] z-50 sm:left-auto sm:w-96">
        {current && (
          <div key={current.id} className="flex items-center gap-3 rounded-xl bg-teal-950 p-4 text-sm text-white shadow-lg">
            <p className="flex-1">#{current.requestId} · {current.message}</p>
            <button aria-label="Mbyll njoftimin" className="size-9 text-xl" onClick={() => setToasts(queue => queue.slice(1))}>×</button>
          </div>
        )}
      </div>
    </NotificationContext.Provider>
  );
}

// Render the same accessible links in the bell panel and the full history.
function NotificationList({ recent = false, unreadOnly = false, close }: {
  recent?: boolean;
  unreadOnly?: boolean;
  close?: () => void;
}) {
  const { items, role, failed, refresh } = useContext(NotificationContext)!;
  const visible = recent ? items?.slice(0, 5) : unreadOnly ? items?.filter(item => !item.readAt) : items;
  const base = role === "Admin" ? "/admin/requests" : "/requests";

  return (
    <>
      {failed && (
        <p role="status" className="p-4 text-sm text-amber-900">
          Njoftimet nuk u përditësuan. <button onClick={refresh} className="font-semibold underline">Provo përsëri</button>
        </p>
      )}
      {!items && !failed && <p role="status" className="p-4 text-sm">Po ngarkohen njoftimet…</p>}
      {visible?.length === 0 && (
        <p className="p-5 text-sm text-stone-600">{unreadOnly ? "Nuk keni njoftime të palexuara." : "Nuk keni ende njoftime."}</p>
      )}
      <ul className="divide-y divide-stone-200">
        {visible?.map(item => (
          <li key={item.id}>
            <Link href={`${base}/${item.requestId}?notification=${item.id}`} prefetch={false} onClick={close}
              className={`block space-y-1 p-4 text-sm hover:bg-stone-100 focus-visible:outline-offset-[-3px] ${item.readAt ? "" : "bg-teal-50"}`}>
              <span className="flex flex-wrap justify-between gap-1 text-xs text-stone-600">
                <time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time>
                {item.readAt ? "I lexuar" : <strong className="text-teal-900">● I palexuar</strong>}
              </span>
              <span className={item.readAt ? "block" : "block font-semibold"}>{item.message}</span>
              <span className="block font-medium text-teal-800 underline underline-offset-2">Shiko kërkesën #{item.requestId}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

// Reuse the bell's polling state in the customer account menu.
export function UnreadCount() {
  const { unread } = useContext(NotificationContext)!;
  return <span className="rounded-full bg-teal-50 px-2 py-1 text-xs text-teal-900">{unread}</span>;
}

// Opening the panel never changes read state.
export function NotificationBell() {
  const { unread, failed } = useContext(NotificationContext)!;
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  return (
    <div ref={panel} className="relative shrink-0" onKeyDown={event => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={open ? "notification-panel" : undefined}
        aria-label={`Njoftimet, ${unread} të palexuara`} onClick={() => setOpen(!open)}
        className="relative grid size-11 place-items-center rounded-xl border border-stone-200 text-teal-900 hover:bg-teal-50">
        <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 6-2.5 8h17C20.5 15 18 15 18 9ZM10 20a2.5 2.5 0 0 0 4 0M12 2v1" />
        </svg>
        {(unread > 0 || failed) && (
          <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-teal-800 px-1.5 text-xs font-bold leading-5 text-white">
            {unread || "!"}
          </span>
        )}
      </button>
      {open && (
        <section id="notification-panel" aria-label="Njoftimet e fundit"
          className="fixed inset-x-3 top-[calc(var(--safe-top)+4rem)] z-40 max-h-[min(75dvh,var(--safe-height)-4rem)] overflow-auto rounded-2xl border border-stone-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-13 sm:w-96">
          <h2 className="border-b border-stone-200 p-4 font-semibold">Njoftimet e fundit</h2>
          <NotificationList recent close={() => setOpen(false)} />
          <Link href="/notifications" prefetch={false} onClick={() => setOpen(false)}
            className="block border-t border-stone-200 p-4 text-center text-sm font-semibold text-teal-800 underline">
            Shiko të gjitha njoftimet
          </Link>
        </section>
      )}
    </div>
  );
}

// Filter the persistent history locally without starting another poll.
export function NotificationHistory() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { unread } = useContext(NotificationContext)!;
  return (
    <section className="list-page max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Njoftimet</h1>
      <div className="my-5 flex flex-wrap gap-2">
        {["Të gjitha", `Të palexuara (${unread})`].map((label, index) => (
          <button key={index} aria-pressed={unreadOnly === Boolean(index)} onClick={() => setUnreadOnly(Boolean(index))}
            className="min-h-11 rounded-xl border border-teal-200 bg-white px-4 text-sm font-semibold text-teal-900 aria-pressed:bg-teal-800 aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      <div key={unreadOnly ? "unread" : "all"} className="list-scroll overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <NotificationList unreadOnly={unreadOnly} />
      </div>
    </section>
  );
}

// This component mounts only after the server successfully authorized and loaded the details.
export function NotificationReceipt({ requestId }: { requestId: number }) {
  const { items, refresh } = useContext(NotificationContext)!;
  const selected = useSearchParams().get("notification");
  const item = items?.find(entry => String(entry.id) === selected && entry.requestId === requestId);
  const unreadId = item && !item.readAt ? item.id : null;
  const [failedId, setFailedId] = useState<number>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!unreadId) return;
    const controller = new AbortController();
    async function markRead(id: number) {
      if (!navigator.onLine) {
        setFailedId(id);
        return;
      }
      try {
        const response = await fetch(`/api/notifications/${id}?requestId=${requestId}`, {
          method: "PATCH", signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) throw new Error();
        if (!controller.signal.aborted) refresh();
      } catch {
        if (!controller.signal.aborted) setFailedId(id);
      }
    }
    void markRead(unreadId);
    return () => controller.abort();
  }, [unreadId, requestId, refresh, attempt]);

  if (!item || item.readAt || failedId !== item.id) return null;
  return (
    <p role="alert" className="mb-3 text-sm text-amber-900">
      Leximi i njoftimit nuk u konfirmua. Kontrolloni lidhjen.{" "}
      <button className="underline" onClick={() => setAttempt(value => value + 1)}>Provo përsëri</button>
    </p>
  );
}
