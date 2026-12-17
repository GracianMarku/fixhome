"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import type { NotificationItem } from "@/lib/notifications";

type Update = {
  identity: string;
  notifications?: NotificationItem[];
  unreadCount: number;
  version: string;
  requestVersion: string | null;
};

const requestPage = /^\/(dashboard|(?:admin\/)?requests(?:\/\d+)?)$/;

// Check the actual fields so a correction back to the original value releases the refresh.
function editingRequest() {
  const match = /^\/admin\/requests\/(\d+)$/.exec(window.location.pathname);
  if (!match) return false;
  const form = document.querySelector<HTMLFormElement>(`[data-request-id="${match[1]}"] form`);
  if (!form) return false;
  if (form.querySelector("fieldset:disabled, textarea:focus, input:focus, select:focus")) return true;
  return Array.from(form.elements).some(input => {
    if (input instanceof HTMLSelectElement) {
      return Array.from(input.options).some(option => option.selected !== option.defaultSelected);
    }
    if (input instanceof HTMLTextAreaElement || input instanceof HTMLInputElement) {
      return input.value !== input.defaultValue;
    }
    return false;
  });
}

// One polling loop per authenticated shell. Only the initial successful load establishes the baseline.
export function useNotifications(identity: string, initialVersion: string) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [failed, setFailed] = useState(false);
  const [toasts, setToasts] = useState<NotificationItem[]>([]);
  const wake = useRef<() => void>(() => {});
  const refresh = useCallback(() => wake.current(), []);
  const requestVersion = useRef(initialVersion);

  // Keep a pending version until it is safe to merge fresh Server Components.
  const syncRequests = useEffectEvent((version: string | null) => {
    if (!version || requestVersion.current === version || refreshing || editingRequest()) return;
    requestVersion.current = version;
    startTransition(() => router.refresh());
  });

  useEffect(() => {
    let stopped = false;
    let queued = false;
    let timer: number;
    let active: AbortController | null = null;
    let version = "";
    const seen = new Set<number>();

    function canPoll() {
      return !stopped && navigator.onLine && !document.hidden;
    }

    // Keep the feed and seen IDs while the app is hidden or offline.
    function pause() {
      queued = false;
      window.clearTimeout(timer);
      active?.abort();
    }

    // Coalesce simultaneous visibility and connection events into one refresh.
    function resume() {
      if (!canPoll()) return pause();
      if (active) {
        if (active.signal.aborted) queued = true;
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(poll, 0);
    }

    function stop() {
      stopped = true;
      pause();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", pause);
    }

    function endSession(path: string) {
      stop();
      setItems(null);
      setUnread(0);
      setToasts([]);
      window.location.replace(path);
    }

    // Serialize reconnects and read receipts with normal polling.
    async function poll() {
      if (!canPoll()) return;
      if (active) {
        queued = true;
        return;
      }
      window.clearTimeout(timer);
      const controller = new AbortController();
      active = controller;
      const timeout = window.setTimeout(() => controller.abort(), 15000);
      const path = window.location.pathname;
      try {
        const response = await fetch("/api/notifications", {
          cache: "no-store",
          signal: controller.signal,
          headers: {
            "X-Notification-Version": version,
            "X-Sync-Requests": requestPage.test(path) ? "1" : "0",
          },
        });
        if (stopped || controller.signal.aborted) return;
        if (response.status === 401) return endSession("/login");
        if (response.status === 428) return endSession("/complete-profile");
        if (!response.ok) throw new Error();
        const data: Update = await response.json();
        if (stopped || controller.signal.aborted) return;
        if (data.identity !== identity) return endSession("/dashboard");

        if (data.notifications) {
          const fresh = data.notifications.filter(item => !item.readAt && !seen.has(item.id));
          if (version && fresh.length) setToasts(previous => [...previous, ...fresh.reverse()]);
          for (const item of data.notifications) seen.add(item.id);
          setItems(data.notifications);
          setUnread(data.unreadCount);
        }
        version = data.version;
        setFailed(false);
        if (path === window.location.pathname) syncRequests(data.requestVersion);
      } catch {
        if (canPoll() && !queued) setFailed(true);
      } finally {
        window.clearTimeout(timeout);
        active = null;
        if (canPoll()) timer = window.setTimeout(poll, queued ? 0 : 5000);
        queued = false;
      }
    }

    wake.current = poll;
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("offline", pause);
    resume();
    return stop;
  }, [identity]);

  return { items, unread, failed, refresh, toasts, setToasts };
}
