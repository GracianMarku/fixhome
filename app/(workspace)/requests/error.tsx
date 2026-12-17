"use client";

// Offer a retry without displaying private database diagnostics.
export default function RequestsError({ retry }: { retry: () => void }) {
  return (
    <section className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Të dhënat e kërkesave nuk u ngarkuan</h1>
      <button onClick={retry} className="mt-5 rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white">
        Provo përsëri
      </button>
    </section>
  );
}
