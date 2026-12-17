"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { offlineMessage, unconfirmedMessage } from "@/lib/connection";
import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { RequestPhoto, type PhotoState } from "./requests/new/request-photo";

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
  const [createdId, setCreatedId] = useState<number | null>(null);
  const submissionId = useRef<string | null>(null);
  const [photo, setPhoto] = useState<PhotoState>({ photos: [] });
  const blocked = pending || photo.processing || Boolean(photo.error);

  // Next.js can hide a submitted form and restore it on a later visit.
  useLayoutEffect(() => () => {
    if (createdId) setCreatedId(null);
  }, [createdId]);

  // Keep the same identifier for retries until the server confirms creation.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked) return;
    setSaved(false);
    if (!navigator.onLine) {
      setError(offlineMessage);
      return;
    }
    setPending(true);
    setError("");

    try {
      const body = children ? new FormData(event.currentTarget) : undefined;
      if (openNewRequest && body) {
        submissionId.current ??= String(body.get("submissionId"));
        body.set("submissionId", submissionId.current);
      }
      photo.photos.forEach((blob, index) => body?.append("image", blob, `foto-${index + 1}.jpg`));
      const response = await fetch(endpoint, { method, body });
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
        submissionId.current = crypto.randomUUID();
        setCreatedId(result.id);
        setPhoto({ photos: [] });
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

  if (createdId) {
    return (
      <div role="status" className="space-y-5">
        <h2 className="text-xl font-semibold text-teal-900">Kërkesa #{createdId} u dërgua me sukses.</h2>
        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-teal-800">
          <Link href={`/requests/${createdId}`} className="rounded-xl bg-teal-800 px-4 py-3 text-white">Shiko kërkesën</Link>
          <Link href="/requests" className="underline">Kërkesat e mia</Link>
          <Link href="/" className="underline">Kthehu në ballinë</Link>
        </div>
      </div>
    );
  }

  return (
    <form action={endpoint} method="post" encType="multipart/form-data" noValidate onSubmit={submit} className="space-y-4">
      {children}
      {openNewRequest && <RequestPhoto photo={photo} onChange={setPhoto} disabled={pending} />}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {saved && successMessage && <p role="status" className="text-sm text-teal-800">{successMessage}</p>}
      <button type="submit" disabled={blocked || (saved && !children)} className="min-h-11 rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:opacity-60">
        {pending ? "Po përpunohet…" : label}
      </button>
    </form>
  );
}
