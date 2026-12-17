import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthButton } from "@/app/auth-button";
import { CredentialForm } from "./credential-form";
import { requestDestination } from "@/lib/customer-requests";
import { getCurrentUser } from "@/lib/auth";

// Keep the login shell static while checking the session on the server.
export function AuthPage({ searchParams, register = false }: {
  searchParams: PageProps<"/login">["searchParams"];
  register?: boolean;
}) {
  return (
    <main className="grid min-h-(--safe-height) place-items-center bg-stone-100 px-5 py-6 font-sans text-stone-950">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 text-teal-800">
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold hover:underline">FixHome</Link>
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium hover:underline">
            ← Kthehu në ballinë
          </Link>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{register ? "Regjistrohu në FixHome" : "Kyçu në FixHome"}</h1>
        <Suspense fallback={<p className="mt-7 text-sm text-stone-600">Po kontrollohet sesioni…</p>}>
          <LoginContent register={register} searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

// Resolve signed-in visitors by role and show OAuth failures generically.
async function LoginContent({ searchParams, register }: Pick<PageProps<"/login">, "searchParams"> & { register: boolean }) {
  const { error, next } = await searchParams;
  const destination = requestDestination(next);
  const user = await getCurrentUser();
  if (user) redirect(user.role === "Admin" ? "/dashboard" : destination);

  return (
    <div className="mt-7 space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">Kyçja nuk u krye. Provoni përsëri.</p>}
      <CredentialForm register={register} destination={destination} />
      {!register && (
        <div className="space-y-3 border-t border-stone-200 pt-4">
          <AuthButton action="sign-in" provider="google" requestUrl={destination} />
          <AuthButton action="sign-in" provider="github" requestUrl={destination} />
        </div>
      )}
    </div>
  );
}
