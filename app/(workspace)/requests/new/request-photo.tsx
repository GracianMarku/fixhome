import Image from "next/image";
import { useEffect, useRef, type ChangeEvent } from "react";
import { compressPhoto, PhotoError } from "./compress-photo";

export type PhotoState = { processing?: boolean; error?: string; blob?: Blob; preview?: string };
type Props = { photo: PhotoState; onChange: (photo: PhotoState) => void; disabled: boolean };

// Keep the original picker unnamed so FormData can never include the camera file.
export function RequestPhoto({ photo, onChange, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const preview = photo.preview;
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // Lock selection until the preview and upload refer to the same JPEG.
  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return onChange({});
    onChange({ processing: true });
    try {
      const blob = await compressPhoto(file);
      if (input.current) onChange({ blob, preview: URL.createObjectURL(blob) });
    } catch (error) {
      const message = error instanceof PhotoError ? error.message : "Fotografia nuk u përpunua. Provoni me një fotografi tjetër.";
      onChange({ error: message });
    }
  }

  return (
    <div className="space-y-2 text-sm">
      <label className="block font-medium">
        Fotografia (opsionale)
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          disabled={disabled || photo.processing} onChange={selectPhoto} aria-describedby="image-hint"
          className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2.5 text-base" />
      </label>
      <p id="image-hint" className="text-stone-600">
        Deri në 25 MB. JPEG, PNG, WebP ose HEIC/HEIF në pajisjet që e mbështesin. Fotografia zvogëlohet automatikisht.
      </p>
      {photo.processing && <p role="status">Po përpunohet fotografia…</p>}
      {photo.error && <p role="alert" className="text-red-700">{photo.error}</p>}
      {preview && (
        <div className="relative h-48 rounded-lg bg-stone-100">
          <Image src={preview} alt="Fotografia që do të dërgohet" fill unoptimized className="object-contain" />
        </div>
      )}
      {(preview || photo.error) && (
        <button type="button" disabled={disabled} className="min-h-11 font-semibold text-teal-800 underline"
          onClick={() => {
            if (input.current) input.current.value = "";
            onChange({});
          }}>
          Hiq fotografinë
        </button>
      )}
    </div>
  );
}
