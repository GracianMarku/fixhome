import { randomUUID } from "node:crypto";
import { getCategories, getCustomerProfile } from "@/lib/customer-requests";
import { categoryLabel } from "@/lib/request-labels";
import { CustomerForm } from "../../customer-form";
import { requireWorkspaceUser } from "../../workspace-access";

const inputClass = "mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base";

// Prefill the customer's phone and give each form an independent submission ID.
export default async function NewRequestPage() {
  const user = await requireWorkspaceUser("Customer");
  const [categories, profile] = await Promise.all([getCategories(), getCustomerProfile(user.id)]);

  return (
    <section className="max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Kërkesë e re</h1>
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <CustomerForm endpoint="/api/requests" label="Dërgo kërkesën" openNewRequest>
          <input type="hidden" name="submissionId" value={randomUUID()} />
          <label className="block text-sm font-medium">
            Kategoria
            <select name="categoryId" required defaultValue="" className={inputClass}>
              <option value="" disabled>Zgjidhni kategorinë</option>
              {categories.map(({ id, name }) => <option key={id} value={id}>{categoryLabel(name)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Titulli
            <input name="title" required maxLength={120} className={inputClass} />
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
            <input name="phoneNumber" type="tel" autoComplete="tel" required defaultValue={profile?.phoneNumber} className={inputClass} />
          </label>
          <label className="block text-sm font-medium">
            Fotografia (opsionale)
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="image-hint" className={inputClass} />
            <span id="image-hint" className="mt-1 block font-normal text-stone-600">Një fotografi JPEG, PNG ose WebP, deri në 2 MB.</span>
          </label>
        </CustomerForm>
      </div>
    </section>
  );
}
