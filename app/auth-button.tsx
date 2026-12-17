"use client";

import { signIn, signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import type { AuthProvider } from "@/types/next-auth";

type AuthButtonProps = { action: "sign-in"; provider: AuthProvider; requestUrl?: string } | { action: "sign-out" };

// Start the OAuth flow or clear the session from the browser.
export function AuthButton(props: AuthButtonProps) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const provider = props.action === "sign-in" ? props.provider : null;
  const requestUrl = props.action === "sign-in" ? props.requestUrl : undefined;
  const button = useRef<HTMLButtonElement>(null);
  const started = useRef(false);

  // A direct service selection starts Google once, with a manual retry if it fails.
  useEffect(() => {
    if (requestUrl && !started.current) {
      started.current = true;
      button.current?.click();
    }
  }, [requestUrl]);
  const providerLabel = provider === "google" ? "Google" : "GitHub";
  const label = provider ? `Kyçu me ${providerLabel}` : "Dil";
  const pendingLabel = provider ? `Po hapet ${providerLabel}…` : "Po dilni…";

  // Prevent repeat clicks while NextAuth is preparing the redirect.
  async function handleClick() {
    if (!navigator.onLine) {
      setFailed(true);
      return;
    }
    setPending(true);
    setFailed(false);

    try {
      if (provider) {
        await signIn(provider, { callbackUrl: requestUrl ?? "/" });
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
        ref={button}
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={`inline-flex w-full items-center justify-center rounded-xl text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 disabled:cursor-wait disabled:opacity-70 ${
          provider === "google"
            ? "min-h-12 bg-teal-800 px-5 py-3 text-white hover:bg-teal-900"
            : "min-h-11 border border-stone-200 px-3 text-teal-900 hover:border-teal-700 hover:bg-teal-50"
        }`}
      >
        {pending ? pendingLabel : label}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {provider ? "Kyçja nuk mund të niste." : "Nuk mund të dilnit nga llogaria."} Provoni përsëri.
        </p>
      )}
    </div>
  );
}
