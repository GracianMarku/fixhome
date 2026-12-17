import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { AuthButton } from "@/app/auth-button";
import { authorize } from "@/lib/auth";
import { getAvailableCategories, getCustomerProfile, parseId } from "@/lib/customer-requests";
import { categoryLabel } from "@/lib/request-labels";
import { CustomerForm } from "../../customer-form";

const inputClass = "mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base";

// Prefill the customer's phone and give each form an independent submission ID.
export default async function NewRequestPage({ searchParams }: PageProps<"/requests/new">) {
  const access = await authorize("Customer");
  if (access.status === 403) redirect("/dashboard");

  const { category } = await searchParams;
  const categories = await getAvailableCategories();
  const selected = categories.find(item => item.id === parseId(category));
  if (category !== undefined && !selected) redirect("/requests/new");
  const requestUrl = selected ? `/requests/new?category=${selected.id}` : "/requests/new";
  if (access.status === 401) {
    return (
      <section className="max-w-md">
        <h1 className="mb-5 text-2xl font-semibold">Kyçuni për të kërkuar shërbim</h1>
        <AuthButton action="sign-in" provider="google" requestUrl={requestUrl} />
      </section>
    );
  }
  if (access.status === 428) redirect(`/complete-profile?next=${encodeURIComponent(requestUrl)}`);
  const profile = await getCustomerProfile(access.user.id);

  return (
    <section className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Kërkesë e re</h1>
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <CustomerForm key={requestUrl} endpoint="/api/requests" label="Dërgo kërkesën" openNewRequest>
          <input type="hidden" name="submissionId" value={randomUUID()} />
          <label className="block text-sm font-medium">
            Kategoria
            <select name="categoryId" required defaultValue={selected?.id ?? ""} className={inputClass}>
              <option value="" disabled>Zgjidhni kategorinë</option>
              {categories.map(({ id, name }) => <option key={id} value={id}>{categoryLabel(name)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Titulli (opsional)
            <input name="title" maxLength={120} placeholder="Nëse lihet bosh, përdoret emri i kategorisë." className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Përshkrimi
            <textarea name="description" required maxLength={2000} rows={5} className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Adresa
            <input name="address" autoComplete="street-address" required maxLength={240} className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Numri i telefonit
            <input name="phoneNumber" type="tel" autoComplete="tel" required maxLength={64} defaultValue={profile?.phoneNumber} className={inputClass} />
          </label>
        </CustomerForm>
      </div>
    </section>
  );
}
