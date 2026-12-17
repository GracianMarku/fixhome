import { compressedPhotoBytes } from "@/lib/photo-limits";

const maxOriginalBytes = 25 * 1024 * 1024;

export class PhotoError extends Error {}

// Use the browser's orientation-aware decoder and send only a fresh JPEG.
export async function compressPhoto(file: File): Promise<Blob> {
  if (file.size > maxOriginalBytes) {
    throw new PhotoError("Zgjidhni një fotografi deri në 25 MB.");
  }
  const heif = /^image\/hei[cf]$/.test(file.type) || /\.hei[cf]$/i.test(file.name);
  const standard = file.type ? /^image\/(jpeg|png|webp)$/.test(file.type) : /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!standard && !heif) {
    throw new PhotoError("Formati nuk mbështetet. Zgjidhni një fotografi JPEG, PNG ose WebP.");
  }

  const image = new Image();
  const url = URL.createObjectURL(file);
  const canvas = document.createElement("canvas");
  try {
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new PhotoError(heif
        ? "Kjo fotografi HEIC/HEIF nuk hapet në këtë pajisje. Ruajeni si JPEG dhe provoni përsëri."
        : "Fotografia nuk mund të lexohet. Zgjidhni një skedar tjetër.");
    }

    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const longest = Math.max(width, height);
    const context = canvas.getContext("2d");
    if (!context || !width || !height) throw new PhotoError("Fotografia nuk mund të përpunohet në këtë pajisje.");

    for (const limit of [1920, 1600, 1280, 960]) {
      const scale = Math.min(1, limit / longest);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      // Flatten transparency onto white before exporting to JPEG.
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.85, 0.77, 0.69]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
        if (!blob?.size || blob.type !== "image/jpeg") throw new PhotoError("Fotografia nuk mund të ruhet si JPEG.");
        if (blob.size <= compressedPhotoBytes) return blob;
      }
    }
    throw new PhotoError("Fotografia mbetet shumë e madhe. Zgjidhni një fotografi tjetër.");
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}
