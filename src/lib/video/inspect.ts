// Video upload inspection (cruises hero video, 2026-12): the same rules as images/inspect.ts. The type comes from the
// bytes, never from the file name or MIME; size, duration and resolution are read from the container headers only
// (nothing is decoded on the server). MP4 must carry H.264 (avc1/avc3); WebM must carry VP8, VP9 or AV1.
// shortcut: the duration is the one the header declares; the 15MB cap bounds a file whose header lies.
export const MAX_VIDEO_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 30;
/** The long and the short side: 1920x1080, landscape or portrait. */
export const MAX_VIDEO_LONG = 1920;
export const MAX_VIDEO_SHORT = 1080;
/** The browser sends the file in pieces of this size (the host limits one request body to a few MB). */
export const VIDEO_CHUNK_BYTES = 3 * 1024 * 1024;
export const MAX_VIDEO_CHUNKS = Math.ceil(MAX_VIDEO_BYTES / VIDEO_CHUNK_BYTES);

export type VideoType = "mp4" | "webm";
export type VideoError = "type" | "size" | "dimensions" | "duration";
export type VideoInspection = { ok: true; type: VideoType; width: number; height: number; seconds: number } | { ok: false; error: VideoError };

type Found = { width: number; height: number; seconds: number } | null;

const ascii = (bytes: Uint8Array, start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));

/** The start of `bytes` is an MP4 (`ftyp` first) or a WebM/Matroska EBML header; null for anything else. */
export function sniffVideo(bytes: Uint8Array): VideoType | null {
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === "ftyp") return "mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "webm";
  return null;
}

// ---- MP4 (ISO BMFF) ----

type Box = { type: string; start: number; end: number };

/** The boxes that fill [start, end) exactly, or null when one overruns (a truncated file or a polyglot tail). */
function boxes(bytes: Uint8Array, view: DataView, start: number, end: number): Box[] | null {
  const found: Box[] = [];
  let offset = start;
  while (offset < end) {
    if (offset + 8 > end) return null;
    let size = view.getUint32(offset);
    let header = 8;
    if (size === 1) {
      if (offset + 16 > end || view.getUint32(offset + 8) !== 0) return null; // over 4GB is not ours
      size = view.getUint32(offset + 12);
      header = 16;
    } else if (size === 0) size = end - offset;
    if (size < header || offset + size > end) return null;
    found.push({ type: ascii(bytes, offset + 4, offset + 8), start: offset + header, end: offset + size });
    offset += size;
  }
  return found;
}

const H264 = new Set(["avc1", "avc3"]);

function readMp4(bytes: Uint8Array, view: DataView): Found {
  const top = boxes(bytes, view, 0, bytes.length);
  const moov = top?.find((box) => box.type === "moov");
  if (!top || top[0]?.type !== "ftyp" || !moov) return null;
  const inside = (box: Box | undefined) => (box ? boxes(bytes, view, box.start, box.end) : null);
  const movie = inside(moov);
  const mvhd = movie?.find((box) => box.type === "mvhd");
  if (!movie || !mvhd || mvhd.end - mvhd.start < 20) return null;
  const long = bytes[mvhd.start] === 1;
  if (long && mvhd.end - mvhd.start < 32) return null;
  const timescale = view.getUint32(mvhd.start + (long ? 20 : 12));
  const duration = long ? view.getUint32(mvhd.start + 24) * 2 ** 32 + view.getUint32(mvhd.start + 28) : view.getUint32(mvhd.start + 16);
  if (!timescale || !duration) return null;
  let size: { width: number; height: number } | null = null;
  for (const trak of movie.filter((box) => box.type === "trak")) {
    const mdia = inside(inside(trak)?.find((box) => box.type === "mdia"));
    const hdlr = mdia?.find((box) => box.type === "hdlr");
    if (!mdia || !hdlr || hdlr.end - hdlr.start < 12 || ascii(bytes, hdlr.start + 8, hdlr.start + 12) !== "vide") continue;
    const stbl = inside(inside(mdia.find((box) => box.type === "minf"))?.find((box) => box.type === "stbl"));
    const stsd = stbl?.find((box) => box.type === "stsd");
    // stsd: version/flags (4), entry count (4), then the first sample entry: size (4), format (4), 24 bytes, width, height.
    if (!stsd || stsd.end - stsd.start < 8 + 36) return null;
    const entry = stsd.start + 8;
    if (!H264.has(ascii(bytes, entry + 4, entry + 8))) return null; // a video track that is not H.264
    if (size) return null; // one video track only
    size = { width: view.getUint16(entry + 32), height: view.getUint16(entry + 34) };
  }
  return size && { ...size, seconds: duration / timescale };
}

// ---- WebM (EBML) ----

type Element = { id: number; start: number; end: number };

/** A variable-length integer at `offset`: `[value, bytes read]`; -1 = the "unknown size" marker; null when it does not fit. */
function vint(bytes: Uint8Array, offset: number, keepMarker: boolean): [number, number] | null {
  const first = bytes[offset];
  if (first === undefined || first === 0) return null;
  const length = Math.clz32(first) - 23;
  if (length > 8 || offset + length > bytes.length) return null;
  let value = keepMarker ? first : first & (0xff >> length);
  let ones = (first | (0xff << (8 - length))) & 0xff;
  for (let i = 1; i < length; i += 1) {
    value = value * 256 + bytes[offset + i];
    ones &= bytes[offset + i];
  }
  if (!keepMarker && ones === 0xff) return [-1, length];
  return Number.isSafeInteger(value) ? [value, length] : null;
}

/** The elements in [start, end); an element of unknown size runs to `end`. Null when one overruns. */
function elements(bytes: Uint8Array, start: number, end: number): Element[] | null {
  const found: Element[] = [];
  let offset = start;
  while (offset < end) {
    const id = vint(bytes, offset, true);
    const size = id && vint(bytes, offset + id[1], false);
    if (!id || !size) return null;
    const data = offset + id[1] + size[1];
    const next = size[0] === -1 ? end : data + size[0];
    if (next > end) return null;
    found.push({ id: id[0], start: data, end: next });
    offset = next;
  }
  return found;
}

const uint = (bytes: Uint8Array, { start, end }: Element) => {
  let value = 0;
  for (let i = start; i < end && i < start + 6; i += 1) value = value * 256 + bytes[i];
  return value;
};
const text = (bytes: Uint8Array, { start, end }: Element) => ascii(bytes, start, end).replace(/\0+$/, "");
const WEBM_CODECS = new Set(["V_VP8", "V_VP9", "V_AV1"]);

function readWebm(bytes: Uint8Array, view: DataView): Found {
  const top = elements(bytes, 0, bytes.length);
  if (!top || top.length !== 2 || top[0].id !== 0x1a45dfa3 || top[1].id !== 0x18538067) return null;
  const docType = elements(bytes, top[0].start, top[0].end)?.find((item) => item.id === 0x4282);
  if (!docType || text(bytes, docType) !== "webm") return null;
  const segment = elements(bytes, top[1].start, top[1].end);
  const info = segment?.find((item) => item.id === 0x1549a966);
  const tracks = segment?.find((item) => item.id === 0x1654ae6b);
  const infoItems = info && elements(bytes, info.start, info.end);
  const entries = tracks && elements(bytes, tracks.start, tracks.end)?.filter((item) => item.id === 0xae);
  if (!infoItems || !entries) return null;
  const scaleAt = infoItems.find((item) => item.id === 0x2ad7b1);
  const durationAt = infoItems.find((item) => item.id === 0x4489);
  const length = durationAt ? durationAt.end - durationAt.start : 0;
  // No duration (a recording that was never finalized): the limit cannot be checked, so the file is refused.
  const ticks = durationAt && length === 4 ? view.getFloat32(durationAt.start) : durationAt && length === 8 ? view.getFloat64(durationAt.start) : Number.NaN;
  const seconds = (ticks * (scaleAt ? uint(bytes, scaleAt) : 1_000_000)) / 1e9;
  let size: { width: number; height: number } | null = null;
  for (const entry of entries) {
    const fields = elements(bytes, entry.start, entry.end);
    const type = fields?.find((item) => item.id === 0x83);
    if (!fields || !type || uint(bytes, type) !== 1) continue;
    const codec = fields.find((item) => item.id === 0x86);
    const video = fields.find((item) => item.id === 0xe0);
    const pixels = video && elements(bytes, video.start, video.end);
    const width = pixels?.find((item) => item.id === 0xb0);
    const height = pixels?.find((item) => item.id === 0xba);
    if (!codec || !WEBM_CODECS.has(text(bytes, codec)) || !width || !height || size) return null;
    size = { width: uint(bytes, width), height: uint(bytes, height) };
  }
  return size && { ...size, seconds };
}

/** MP4 (H.264) or WebM only, up to MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS and 1920x1080. Anything unreadable is `type`. */
export function inspectVideo(bytes: Uint8Array): VideoInspection {
  if (bytes.length > MAX_VIDEO_BYTES) return { ok: false, error: "size" };
  const type = sniffVideo(bytes);
  if (!type) return { ok: false, error: "type" };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let found: Found;
  try {
    found = type === "mp4" ? readMp4(bytes, view) : readWebm(bytes, view);
  } catch {
    found = null; // a read past the end of a malformed file
  }
  if (!found || found.width < 1 || found.height < 1) return { ok: false, error: "type" };
  if (!(found.seconds > 0) || found.seconds > MAX_VIDEO_SECONDS) return { ok: false, error: "duration" };
  if (Math.max(found.width, found.height) > MAX_VIDEO_LONG || Math.min(found.width, found.height) > MAX_VIDEO_SHORT) return { ok: false, error: "dimensions" };
  return { ok: true, type, width: found.width, height: found.height, seconds: found.seconds };
}
