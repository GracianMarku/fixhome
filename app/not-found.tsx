import Link from "next/link";

// Provide an Albanian fallback for addresses that do not match a page.
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-100 px-5 py-12 font-sans text-stone-950">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-7 sm:p-10">
        <h1 className="text-2xl font-semibold">Faqja nuk u gjet</h1>
        <p className="mt-3 text-sm text-stone-600">Kontrolloni adresën ose kthehuni në ballinë.</p>
        <Link href="/" className="mt-5 inline-block font-semibold text-teal-800 underline underline-offset-4">Kthehu në ballinë</Link>
      </div>
    </main>
  );
}
