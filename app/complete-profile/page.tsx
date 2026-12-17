import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthButton } from "@/app/auth-button";
import { getCurrentUser } from "@/lib/auth";
import { requestDestination } from "@/lib/customer-requests";
import { ProfileForm } from "./profile-form";

// Keep profile details out of the static shell.
export default function CompleteProfilePage({ searchParams }: PageProps<"/complete-profile">) {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-100 px-5 py-10 font-sans text-stone-950">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-sm sm:p-10">
        <Suspense fallback={<p className="text-sm text-stone-600">Po ngarkohet profili…</p>}>
          <ProfileContent searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

// Show the form only to signed-in customers whose profile is incomplete.
async function ProfileContent({ searchParams }: Pick<PageProps<"/complete-profile">, "searchParams">) {
  const user = await getCurrentUser();
  const destination = requestDestination((await searchParams).next);
  if (!user) redirect(destination === "/" ? "/login" : destination);
  if (user.role === "Admin") redirect("/dashboard");
  if (user.profileComplete) redirect(destination);

  return (
    <>
      <p className="mb-4 font-semibold text-teal-800">FixHome</p>
      <h1 className="text-3xl font-semibold tracking-tight">Plotësoni profilin</h1>
      <p className="mt-3 text-sm leading-6 text-stone-600">Shtoni të dhënat tuaja për të vazhduar.</p>
      <ProfileForm email={user.email} destination={destination} />
      <div className="mt-4"><AuthButton action="sign-out" /></div>
    </>
  );
}
