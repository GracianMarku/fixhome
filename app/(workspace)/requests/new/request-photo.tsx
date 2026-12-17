import { useEffect, useRef, type ChangeEvent } from "react";
import { maxPhotos } from "@/lib/photo-limits";
import { compressPhoto, PhotoError } from "./compress-photo";

export type PhotoState = { photos: Blob[]; processing?: boolean; error?: string };
type Props = { photo: PhotoState; onChange: (photo: PhotoState) => void; disabled: boolean };

// Release each local preview when it is replaced, hidden or removed.
function PhotoPreview({ blob, number }: { blob: Blob; number: number }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  // eslint-disable-next-line @next/next/no-img-element -- A local blob must never reach the image optimizer.
  return <img ref={ref} alt={`Fotografia ${number}`} className="aspect-square w-full rounded-xl bg-stone-100 object-contain" />;
}

// Unnamed inputs keep both camera and gallery originals out of FormData.
export function RequestPhoto({ photo, onChange, disabled }: Props) {
  const { photos, processing, error } = photo;
  const locked = disabled || processing;
  const picker = "inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-teal-200 px-3 font-semibold text-teal-900 focus-within:outline-2 hover:bg-teal-50";

  // Decode one image at a time to limit peak memory on phones.
  async function selectPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (photos.length + files.length > maxPhotos) {
      onChange({ photos, error: "Mund të bashkëngjitni deri në 3 fotografi. Zgjidhni më pak skedarë." });
      return;
    }

    onChange({ photos, processing: true });
    try {
      const next = [...photos];
      for (const file of files) next.push(await compressPhoto(file));
      onChange({ photos: next });
    } catch (error) {
      const message = error instanceof PhotoError ? error.message : "Fotografia nuk u përpunua. Provoni me një fotografi tjetër.";
      onChange({ photos, error: message });
    }
  }

  return (
    <fieldset disabled={locked} className="min-w-0 space-y-3 text-sm">
      <legend className="mb-2 font-medium">Fotografitë (opsionale)</legend>
      <p aria-live="polite">{photos.length}/{maxPhotos} fotografi</p>
      {photos.length < maxPhotos && (
        <div className="flex flex-wrap gap-2">
          <label className={picker}>
            Zgjidh fotografi
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              onChange={selectPhotos} className="sr-only" />
          </label>
          <label className={picker}>
            Bëj fotografi
            <input type="file" capture="environment" accept="image/*" onChange={selectPhotos} className="sr-only" />
          </label>
        </div>
      )}
      <p className="text-stone-600">Deri në 25 MB secila. JPEG, PNG, WebP ose HEIC/HEIF kur pajisja e mbështet. Fotografitë zvogëlohen automatikisht.</p>
      {processing && <p role="status">Po përpunohen fotografitë…</p>}
      {error && (
        <p role="alert" className="text-red-700">
          {error} <button type="button" onClick={() => onChange({ photos })} className="underline">Mbyll</button>
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {photos.map((blob, index) => (
          <div key={index}>
            <PhotoPreview blob={blob} number={index + 1} />
            <button type="button" className="min-h-11 w-full font-semibold text-teal-800 underline"
              aria-label={`Hiq fotografinë ${index + 1}`}
              onClick={() => onChange({ photos: photos.filter(item => item !== blob) })}>
              Hiq
            </button>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
