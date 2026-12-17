"use client";

import { useActionState, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { offlineMessage, unconfirmedMessage } from "@/lib/connection";
import { completeProfile } from "./actions";

const inputClass = "mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base text-stone-950 focus:border-teal-700 focus:outline-2 focus:outline-teal-700";

// Keep the controlled fields intact on network failure and let Next handle redirects.
async function saveProfile(previous: string | null, data: FormData) {
  if (!navigator.onLine) return offlineMessage;
  try {
    return await completeProfile(previous, data);
  } catch (error) {
    unstable_rethrow(error);
    return unconfirmedMessage;
  }
}

// Preserve the customer's entries when server validation asks for a correction.
export function ProfileForm({ email, destination }: { email: string | null; destination: string }) {
  const [error, action, pending] = useActionState(saveProfile, null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  return (
    <form action={action} noValidate className="mt-6 space-y-4">
      <input type="hidden" name="next" value={destination} />
      {email && (
        <label className="block text-sm font-medium">
          Emaili i verifikuar nga Google
          <input type="email" value={email} readOnly className={`${inputClass} bg-stone-100`} />
        </label>
      )}

      <label className="block text-sm font-medium">
        Emri
        <input name="firstName" autoComplete="given-name" required maxLength={80} value={firstName}
          onChange={(event) => setFirstName(event.target.value)} className={inputClass} />
      </label>

      <label className="block text-sm font-medium">
        Mbiemri
        <input name="lastName" autoComplete="family-name" required maxLength={80} value={lastName}
          onChange={(event) => setLastName(event.target.value)} className={inputClass} />
      </label>

      <label className="block text-sm font-medium">
        Numri i telefonit
        <input name="phoneNumber" type="tel" autoComplete="tel" required value={phoneNumber}
          onChange={(event) => setPhoneNumber(event.target.value)} className={inputClass} />
      </label>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:opacity-70">
        {pending ? "Po ruhen të dhënat…" : "Ruaj dhe vazhdo"}
      </button>
    </form>
  );
}
