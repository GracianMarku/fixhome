"use client";

import { signIn, signOut } from "next-auth/react";
import { useState } from "react";

// Start the OAuth flow or clear the session from the browser.
export function AuthButton({ action }: { action: "sign-in" | "sign-out" }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const signingIn = action === "sign-in";
  const label = signingIn ? "Kyçu me GitHub" : "Dil";
  const pendingLabel = signingIn ? "Po hapet GitHub…" : "Po dilni…";

  // Prevent repeat clicks while NextAuth is preparing the redirect.
  async function handleClick() {
    setPending(true);
    setFailed(false);

    try {
      if (signingIn) {
        await signIn("github", { callbackUrl: "/dashboard" });
      } else {
        await signOut({ callbackUrl: "/login" });
      }
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={`inline-flex w-full items-center justify-center rounded-xl text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:cursor-wait disabled:opacity-70 ${
          signingIn
            ? "min-h-12 bg-teal-800 px-5 py-3 text-white hover:bg-teal-900"
            : "min-h-11 border border-stone-200 px-3 text-teal-900 hover:border-teal-700 hover:bg-teal-50"
        }`}
      >
        {pending ? pendingLabel : label}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {signingIn ? "Kyçja nuk mund të niste." : "Nuk mund të dilnit nga llogaria."} Provoni përsëri.
        </p>
      )}
    </div>
  );
}
