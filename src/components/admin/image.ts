// Client-side image preparation (architecture-E2 §4 "תמונות", T22-T25): decode, scale to at most 1600px wide (and the
// server's 2400px tall), re-encode as WebP (PNG if the browser cannot) through canvas, which also drops metadata.
// The preview is canvas.toDataURL: the admin CSP allows data: images and not blob:.
// UPL-01 amendment 2026-11-30: phone photos (JPEG, HEIC where the browser decodes it) are accepted here and always leave
// as the canvas re-encode (WebP, or PNG), never as the original file: that drops EXIF/GPS. The server still takes PNG/WebP only.
export const UPLOAD_MAX_BYTES = 921_600;
export const MAX_WIDTH = 1600;
export const MAX_HEIGHT = 2400;
const ACCEPTED = ["image/png", "image/webp", "image/jpeg", "image/heic", "image/heif"];
const SENT = ["image/webp", "image/png"];
// Desktop browsers often give a HEIC file no MIME type.
const isHeic = (file: File) => /^image\/hei[cf]$/.test(file.type) || /\.hei[cf]$/i.test(file.name);

export type Prepared = { ok: true; blob: Blob; dataUrl: string; width: number; height: number } | { ok: false; error: "type" | "size" | "heic" };

/** The scaled size: never up, at most MAX_WIDTH × MAX_HEIGHT, aspect kept. */
export function fitSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function readDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function decode(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode"));
    image.src = src;
  });
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

export async function prepareImage(file: File): Promise<Prepared> {
  if (!ACCEPTED.includes(file.type) && !isHeic(file)) return { ok: false, error: "type" };
  let image: HTMLImageElement;
  try {
    image = await decode(await readDataUrl(file));
  } catch {
    return { ok: false, error: isHeic(file) ? "heic" : "type" };
  }
  const { width, height } = fitSize(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
  for (const quality of [0.86, 0.72, 0.56]) {
    // A browser without a WebP encoder returns PNG (the spec's fallback); then quality does not matter.
    const blob = await toBlob(canvas, "image/webp", quality);
    if (!blob || !SENT.includes(blob.type)) break; // never anything but WebP or PNG to the server
    if (blob.size <= UPLOAD_MAX_BYTES) return { ok: true, blob, dataUrl: canvas.toDataURL(blob.type, quality), width, height };
    if (blob.type !== "image/webp") break;
  }
  return { ok: false, error: "size" };
}
