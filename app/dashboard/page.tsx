import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthButton } from "@/app/auth-button";
import { authorize } from "@/lib/auth";

// Render a public loading shell until the server resolves access.
export default function DashboardPage() {
  return (
    <main className="min-h-dvh bg-stone-100 px-5 py-12 font-sans text-stone-950 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <Suspense fallback={<p className="text-sm text-stone-600">Loading dashboard…</p>}>
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}

// Read private profile details only after the server has verified the session.
async function DashboardContent() {
  const { user } = await authorize();
  if (!user) redirect("/login");

  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-10">
      <p className="mb-6 font-semibold text-teal-800">FixHome</p>
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      <dl className="mb-7 mt-6 space-y-3">
        <div>
          <dt className="text-sm text-stone-600">Signed in as</dt>
          <dd className="break-words font-medium">{user.name ?? "FixHome user"}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Role</dt>
          <dd className="font-medium">{user.role}</dd>
        </div>
      </dl>
      <div className="sm:w-fit">
        <AuthButton action="sign-out" />
      </div>
    </section>
  );
}
