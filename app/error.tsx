"use client";

// Display a localized recovery action without exposing technical errors.
export default function RouteError({ retry }: { retry: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-stone-100 px-5 py-12 font-sans text-stone-950">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-7 sm:p-10">
        <h1 className="text-2xl font-semibold">Faqja nuk u ngarkua</h1>
        <button type="button" onClick={retry} className="mt-5 rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900">
          Provo përsëri
        </button>
      </div>
    </main>
  );
}
