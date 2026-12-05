"use client";

import { signIn, signOut } from "next-auth/react";
import { useState } from "react";

// Start the OAuth flow or clear the session from the browser.
export function AuthButton({ action }: { action: "sign-in" | "sign-out" }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const signingIn = action === "sign-in";
  const label = signingIn ? "Sign in with GitHub" : "Sign out";
  const pendingLabel = signingIn ? "Opening GitHub…" : "Signing out…";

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
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? pendingLabel : label}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {signingIn ? "Could not start sign-in." : "Could not sign out."} Please try again.
        </p>
      )}
    </div>
  );
}
