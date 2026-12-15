import type { Category, requestFilters } from "@/lib/customer-requests";
import { categoryLabel, statusLabels } from "@/lib/request-labels";

type Props = { categories: Category[]; filters: ReturnType<typeof requestFilters> };

// Preserve the selected options in both request lists.
export function RequestFilterForm({ categories, filters }: Props) {
  return (
    <form className="grid items-end gap-3 border-b border-stone-200 pb-4 sm:grid-cols-[1fr_1fr_auto]">
      <label className="block min-w-0 text-sm font-medium">
        Gjendja
        <select name="status" defaultValue={filters.status ?? ""} className="mt-1 block w-full rounded-lg border border-stone-300 bg-white p-2.5">
          <option value="">Të gjitha gjendjet</option>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="block min-w-0 text-sm font-medium">
        Kategoria
        <select name="category" defaultValue={filters.categoryId ?? ""} className="mt-1 block w-full rounded-lg border border-stone-300 bg-white p-2.5">
          <option value="">Të gjitha kategoritë</option>
          {categories.map(({ id, name }) => <option key={id} value={id}>{categoryLabel(name)}</option>)}
        </select>
      </label>
      <button type="submit" className="min-h-11 rounded-lg border border-teal-200 px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50">Filtro</button>
    </form>
  );
}
