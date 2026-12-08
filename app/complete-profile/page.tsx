import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthButton } from "@/app/auth-button";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForm } from "./profile-form";

// Keep profile details out of the static shell.
export default function CompleteProfilePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-100 px-5 py-10 font-sans text-stone-950">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-10">
        <Suspense fallback={<p className="text-sm text-stone-600">Po ngarkohet profili…</p>}>
          <ProfileContent />
        </Suspense>
      </section>
    </main>
  );
}

// Show the form only to signed-in customers whose profile is incomplete.
async function ProfileContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "Customer" || user.profileComplete) redirect("/dashboard");

  return (
    <>
      <p className="mb-4 font-semibold text-teal-800">FixHome</p>
      <h1 className="text-3xl font-semibold tracking-tight">Plotësoni profilin</h1>
      <p className="mt-3 text-sm leading-6 text-stone-600">Shtoni të dhënat tuaja për të vazhduar te paneli.</p>
      <ProfileForm email={user.email} />
      <div className="mt-4"><AuthButton action="sign-out" /></div>
    </>
  );
}
