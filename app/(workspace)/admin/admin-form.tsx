"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { offlineMessage, unconfirmedMessage } from "@/lib/connection";

export const button = "min-h-11 rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50";
export const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-stone-300 bg-white p-2.5";

type Props = {
  endpoint: string;
  method: "PATCH" | "POST" | "DELETE";
  children: ReactNode;
  confirmation?: string;
  onSuccess?: (message: string) => void;
};

// Lock all related actions until the server response and refreshed view arrive.
export function AdminForm({ endpoint, method, children, confirmation, onSuccess }: Props) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const locked = useRef(false);
  const [feedback, setFeedback] = useState({ message: "", error: false });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    if (!navigator.onLine) {
      setFeedback({ message: offlineMessage, error: true });
      return;
    }
    if (confirmation && !window.confirm(confirmation)) return;
    const form = event.currentTarget;
    const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    locked.current = true;
    startTransition(async () => {
      try {
        const response = await fetch(endpoint, { method, body: data });
        const result = await response.json();
        if (response.ok && !result.message) throw new Error();
        setFeedback({ message: result.error ?? result.message ?? unconfirmedMessage, error: !response.ok });
        if (response.ok) onSuccess?.(result.message);
        if (response.ok && method === "POST") form.reset();
        if (response.ok || response.status === 409) startTransition(() => router.refresh());
      } catch {
        setFeedback({ message: unconfirmedMessage, error: true });
      } finally {
        locked.current = false;
      }
    });
  }

  return (
    <form onSubmit={submit} className="min-w-0">
      <fieldset disabled={busy} className="min-w-0 space-y-3">{children}</fieldset>
      <p role="status" className={`mt-2 text-sm empty:hidden ${feedback.error ? "text-red-800" : "text-teal-800"}`}>
        {busy ? "Po ruhet…" : feedback.message}
      </p>
    </form>
  );
}
