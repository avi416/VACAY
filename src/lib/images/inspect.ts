// Upload inspection (architecture-E4 §5, baseline UPL-01/02/04): the type comes from the bytes, never from the file
// name or MIME; size and dimensions are read from the header only (no pixel decoding on the server).
export const MAX_IMAGE_BYTES = 900 * 1024;
export const MAX_IMAGE_SIDE = 2400;

export type ImageType = "png" | "webp";
export type Inspection = { ok: true; type: ImageType; width: number; height: number } | { ok: false; error: "type" | "size" | "dimensions" };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// Metadata chunks are rejected, not stripped: the browser re-encodes through canvas, which drops them (UPL-04).
const PNG_METADATA = new Set(["eXIf", "tEXt", "zTXt", "iTXt"]);
const WEBP_METADATA = new Set(["EXIF", "XMP "]);

type Header = { type: ImageType; width: number; height: number } | null;

const ascii = (bytes: Uint8Array, start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));

/** A PNG whose chunks run cleanly from IHDR to a final IEND, with nothing appended (no polyglot tail). */
function readPng(bytes: Uint8Array, view: DataView): Header {
  if (bytes.length < 33 || PNG_SIGNATURE.some((byte, i) => bytes[i] !== byte)) return null;
  if (view.getUint32(8) !== 13 || ascii(bytes, 12, 16) !== "IHDR") return null;
  for (let offset = 8; offset + 12 <= bytes.length; ) {
    const length = view.getUint32(offset);
    const type = ascii(bytes, offset + 4, offset + 8);
    const next = offset + 12 + length;
    if (next > bytes.length || PNG_METADATA.has(type)) return null;
    if (type === "IEND") return next === bytes.length ? { type: "png", width: view.getUint32(16), height: view.getUint32(20) } : null;
    offset = next;
  }
  return null;
}

function webpSize(bytes: Uint8Array, view: DataView, chunk: string, data: number): { width: number; height: number } | null {
  if (chunk === "VP8X" && data + 10 <= bytes.length) {
    const side = (at: number) => 1 + (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16));
    return { width: side(data + 4), height: side(data + 7) };
  }
  if (chunk === "VP8L" && data + 5 <= bytes.length && bytes[data] === 0x2f) {
    const bits = view.getUint32(data + 1, true);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 " && data + 10 <= bytes.length && bytes[data + 3] === 0x9d && bytes[data + 4] === 0x01 && bytes[data + 5] === 0x2a) {
    return { width: view.getUint16(data + 6, true) & 0x3fff, height: view.getUint16(data + 8, true) & 0x3fff };
  }
  return null;
}

/** A RIFF/WEBP file whose declared size is exactly the byte count and whose chunks fit, without EXIF or XMP. */
function readWebp(bytes: Uint8Array, view: DataView): Header {
  if (bytes.length < 30 || ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 12) !== "WEBP") return null;
  if (view.getUint32(4, true) + 8 !== bytes.length) return null;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunk = ascii(bytes, offset, offset + 4);
    const size = view.getUint32(offset + 4, true);
    const next = offset + 8 + size + (size % 2);
    if (next > bytes.length || WEBP_METADATA.has(chunk)) return null;
    offset = next;
  }
  if (offset !== bytes.length) return null;
  const size = webpSize(bytes, view, ascii(bytes, 12, 16), 20);
  return size && { type: "webp", ...size };
}

/** PNG or WebP only (JPEG, SVG, HTML, GIF and anything else -> `type`), up to MAX_IMAGE_BYTES and MAX_IMAGE_SIDE. */
export function inspectImage(bytes: Uint8Array): Inspection {
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, error: "size" };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const header = readPng(bytes, view) ?? readWebp(bytes, view);
  if (!header || header.width < 1 || header.height < 1) return { ok: false, error: "type" };
  if (header.width > MAX_IMAGE_SIDE || header.height > MAX_IMAGE_SIDE) return { ok: false, error: "dimensions" };
  return { ok: true, ...header };
}
