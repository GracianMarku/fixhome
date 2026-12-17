"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

// Keep protected photos inside the signed-in browser or installed app.
export function PhotoGallery({ requestId, count }: { requestId: number; count: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(1);
  const base = `/api/requests/${requestId}/image?photo=`;

  useLayoutEffect(() => {
    const current = dialog.current;
    return () => current?.close();
  }, []);

  return (
    <div className={count === 1 ? "" : "grid grid-cols-2 gap-3 sm:grid-cols-3"}>
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" aria-label={`Zmadho fotografinë ${i + 1}`} aria-haspopup="dialog"
          className="relative block aspect-video w-full cursor-zoom-in overflow-hidden rounded-xl bg-stone-100"
          onClick={() => {
            setSelected(i + 1);
            dialog.current?.showModal();
          }}>
          <Image src={base + (i + 1)} alt={`Fotografia ${i + 1}`} fill unoptimized className="object-contain" />
        </button>
      ))}
      <dialog ref={dialog} aria-label="Fotografia e zmadhuar"
        className="m-auto w-[min(64rem,90vw)] rounded-2xl bg-white p-3 backdrop:bg-black/70">
        <div className="mb-2 flex items-center justify-between">
          <span>Fotografia {selected}/{count}</span>
          <button type="button" className="min-h-11 px-3 font-semibold text-teal-800" onClick={() => dialog.current?.close()}>
            Mbyll
          </button>
        </div>
        <div className="relative h-[min(75dvh,var(--safe-height)-7rem)]">
          <Image key={selected} src={base + selected} alt={`Fotografia ${selected}`} fill unoptimized className="object-contain" />
        </div>
      </dialog>
    </div>
  );
}
