import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthButton } from "@/app/auth-button";
import { getCurrentUser } from "@/lib/auth";

// Keep the login shell static while checking the session on the server.
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-100 px-5 py-12 font-sans text-stone-950">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-10">
        <p className="mb-6 font-semibold text-teal-800">FixHome</p>
        <h1 className="text-3xl font-semibold tracking-tight">Sign in to FixHome</h1>
        <Suspense fallback={<p className="mt-7 text-sm text-stone-600">Checking your session…</p>}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

// Send signed-in users to the dashboard and show OAuth failures generically.
async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if (await getCurrentUser()) redirect("/dashboard");

  const { error } = await searchParams;

  return (
    <div className="mt-7 space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">Sign-in did not complete. Please try again.</p>}
      <AuthButton action="sign-in" />
    </div>
  );
}
