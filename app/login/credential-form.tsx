"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { readCredentials } from "@/lib/credential-input";

const input = "mt-1.5 block min-h-11 w-full rounded-xl border border-stone-300 px-3 py-2 text-base font-normal focus:outline-teal-800";

// Submit only to NextAuth and continue to the server-validated destination.
export function CredentialForm({ register, destination }: { register: boolean; destination: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const next = destination === "/" ? "" : `?next=${encodeURIComponent(destination)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const fields = readCredentials(form, register);
    if ("error" in fields) {
      setError(fields.error);
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await signIn("credentials", {
        ...Object.fromEntries(form),
        intent: register ? "register" : "login",
        callbackUrl: destination,
        redirect: false,
      });
      if (result?.ok && !result.error && result.url) {
        window.location.replace(destination);
        return;
      }
      if (result?.error === "RateLimited") {
        setError("Shumë përpjekje. Provoni përsëri pas 15 minutash.");
      } else if (result?.error === "CredentialsSignin") {
        setError(register
          ? "Regjistrimi nuk u krye. Kontrolloni të dhënat ose kyçuni nëse keni llogari."
          : "Numri i telefonit ose fjalëkalimi nuk është i saktë.");
      } else {
        setError("Shërbimi nuk është i disponueshëm. Provoni përsëri.");
      }
    } catch {
      setError("Kontrolloni lidhjen me internetin dhe provoni përsëri.");
    }
    setPending(false);
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4 text-sm">
      {register && (
        <>
          <label className="block font-medium">
            Emri
            <input name="firstName" required maxLength={80} autoComplete="given-name" className={input} />
          </label>
          <label className="block font-medium">
            Mbiemri
            <input name="lastName" required maxLength={80} autoComplete="family-name" className={input} />
          </label>
        </>
      )}
      <label className="block font-medium">
        Numri i telefonit
        <input name="phoneNumber" type="tel" required maxLength={64} autoComplete="username" className={input} />
      </label>
      <label className="block font-medium">
        Fjalëkalimi
        <input name="password" type="password" required minLength={8}
          autoComplete={register ? "new-password" : "current-password"} className={input} />
      </label>
      {register && (
        <label className="block font-medium">
          Konfirmo fjalëkalimin
          <input name="confirmation" type="password" required minLength={8}
            autoComplete="new-password" className={input} />
        </label>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button type="submit" disabled={pending}
        className="min-h-12 w-full rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900 disabled:opacity-70">
        {pending ? "Po përpunohet…" : register ? "Regjistrohu" : "Kyçu"}
      </button>
      <p className="text-center">
        {register ? "Ke llogari? " : "Nuk ke llogari? "}
        <Link href={(register ? "/login" : "/register") + next} className="font-semibold text-teal-800 underline">
          {register ? "Kyçu" : "Regjistrohu"}
        </Link>
      </p>
    </form>
  );
}
