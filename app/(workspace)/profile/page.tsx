import { notFound } from "next/navigation";
import { getCustomerProfile } from "@/lib/customer-requests";
import { CustomerForm } from "../customer-form";
import { requireWorkspaceUser } from "../workspace-access";

const inputClass = "mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base";

// Show editable fields only to customers and keep the verified email read-only.
export default async function ProfilePage() {
  const user = await requireWorkspaceUser();
  if (user.role === "Admin") {
    return (
      <section className="max-w-lg">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Profili im</h1>
        <dl className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 wrap-anywhere sm:p-7">
          <div>
            <dt className="text-sm font-medium text-stone-600">Emri</dt>
            <dd>{user.name ?? "Emri nuk është dhënë"}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-stone-600">Roli</dt>
            <dd>Administrator</dd>
          </div>
          {user.email && (
            <div>
              <dt className="text-sm font-medium text-stone-600">Emaili i verifikuar</dt>
              <dd>{user.email}</dd>
            </div>
          )}
        </dl>
      </section>
    );
  }

  const profile = await getCustomerProfile(user.id);
  if (!profile) notFound();

  return (
    <section className="max-w-lg">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Profili im</h1>
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <CustomerForm endpoint="/api/profile" method="PATCH" label="Ruaj ndryshimet" successMessage="Të dhënat u ruajtën.">
          {user.email && (
            <label className="block text-sm font-medium">
              Emaili i verifikuar
              <input type="email" value={user.email} readOnly className={`${inputClass} bg-stone-100`} />
            </label>
          )}
          <label className="block text-sm font-medium">
            Emri
            <input name="firstName" autoComplete="given-name" defaultValue={profile.firstName} maxLength={80} required className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Mbiemri
            <input name="lastName" autoComplete="family-name" defaultValue={profile.lastName} maxLength={80} required className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            {profile.loginPhone ? "Numri i kontaktit" : "Numri i telefonit"}
            <input name="phoneNumber" type="tel" autoComplete="tel" defaultValue={profile.phoneNumber} required className={inputClass} />
          </label>
          {profile.loginPhone && (
            <p className="text-sm text-stone-600">
              Numri për kyçje është {profile.loginPhone}. Ndryshimi i kontaktit nuk e ndryshon numrin për kyçje.
            </p>
          )}
        </CustomerForm>
      </div>
    </section>
  );
}
