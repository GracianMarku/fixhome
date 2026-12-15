"use client";

import { useRouter } from "next/navigation";
import { offlineMessage, unconfirmedMessage } from "@/lib/connection";
import { useState, type FormEvent, type ReactNode } from "react";

type FormProps = {
  endpoint: string;
  method?: "POST" | "PATCH";
  label: string;
  children?: ReactNode;
  openNewRequest?: boolean;
  successMessage?: string;
};

// Submit a customer form and keep its entries available if the server rejects it.
export function CustomerForm({ endpoint, method = "POST", label, children, openNewRequest, successMessage }: FormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Navigate only after the authenticated endpoint confirms the mutation.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSaved(false);
    if (!navigator.onLine) {
      setError(offlineMessage);
      return;
    }
    setPending(true);
    setError("");

    try {
      const response = await fetch(endpoint, { method, body: children ? new FormData(event.currentTarget) : undefined });
      if (response.status === 401 || response.status === 428) {
        router.replace(response.status === 401 ? "/login" : "/complete-profile");
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || unconfirmedMessage);
        return;
      }
      if (method === "PATCH" ? !result.updated : !Number.isInteger(result.id)) {
        setError(unconfirmedMessage);
        return;
      }
      if (openNewRequest) {
        router.push(`/requests/${result.id}`);
      } else {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setError(unconfirmedMessage);
    } finally {
      setPending(false);
    }
  }

  return (
    <form action={endpoint} method="post" encType="multipart/form-data" noValidate onSubmit={submit} className="space-y-4">
      {children}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {saved && successMessage && <p role="status" className="text-sm text-teal-800">{successMessage}</p>}
      <button type="submit" disabled={pending || (saved && !children)} className="min-h-11 rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:opacity-60">
        {pending ? "Po përpunohet…" : label}
      </button>
    </form>
  );
}
