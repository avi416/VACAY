// "Fast start" for an uploaded MP4 (2026-12-02). Many cameras and editors write the index of the file (the `moov` box)
// at its END. A browser then has to fetch the start, discover that, fetch the end, and only then can it show a frame:
// one more round trip to the storage before the hero video starts (measured on the live site: about 0.7s). Here the
// index is moved to the front, right after `ftyp`, and the chunk offsets inside it are shifted by its size, so the
// video itself is byte-for-byte the same. Anything unexpected returns the file unchanged: it still plays, only later.
type Box = { type: string; start: number; data: number; end: number };

const ascii = (bytes: Uint8Array, start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));

/** The boxes that fill [start, end) exactly, or null. */
function boxes(bytes: Uint8Array, view: DataView, start: number, end: number): Box[] | null {
  const found: Box[] = [];
  let offset = start;
  while (offset < end) {
    if (offset + 8 > end) return null;
    let size = view.getUint32(offset);
    let header = 8;
    if (size === 1) {
      if (offset + 16 > end || view.getUint32(offset + 8) !== 0) return null;
      size = view.getUint32(offset + 12);
      header = 16;
    } else if (size === 0) size = end - offset;
    if (size < header || offset + size > end) return null;
    found.push({ type: ascii(bytes, offset + 4, offset + 8), start: offset, data: offset + header, end: offset + size });
    offset += size;
  }
  return found;
}

const CONTAINERS = new Set(["trak", "mdia", "minf", "stbl", "edts", "udta", "mvex"]);

/** Adds `shift` to every chunk offset (stco: 32-bit, co64: 64-bit) under the box range; false when one cannot be read. */
function shiftOffsets(bytes: Uint8Array, view: DataView, start: number, end: number, shift: number): boolean {
  const inner = boxes(bytes, view, start, end);
  if (!inner) return false;
  for (const box of inner) {
    if (box.type === "stco" || box.type === "co64") {
      if (box.end - box.data < 8) return false;
      const count = view.getUint32(box.data + 4);
      const wide = box.type === "co64";
      if (box.data + 8 + count * (wide ? 8 : 4) > box.end) return false;
      for (let i = 0; i < count; i += 1) {
        const at = box.data + 8 + i * (wide ? 8 : 4);
        if (wide) {
          const value = view.getUint32(at) * 2 ** 32 + view.getUint32(at + 4) + shift;
          view.setUint32(at, Math.floor(value / 2 ** 32));
          view.setUint32(at + 4, value % 2 ** 32);
        } else {
          const value = view.getUint32(at) + shift;
          if (value > 0xffffffff) return false;
          view.setUint32(at, value);
        }
      }
    } else if (CONTAINERS.has(box.type) && !shiftOffsets(bytes, view, box.data, box.end, shift)) return false;
  }
  return true;
}

/** The same MP4 with its `moov` right after `ftyp`. Returns the input itself when there is nothing to do. */
export function fastStartMp4(bytes: Uint8Array): Uint8Array {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const top = boxes(bytes, view, 0, bytes.length);
    if (!top || top[0]?.type !== "ftyp") return bytes;
    const moovAt = top.findIndex((box) => box.type === "moov");
    const mdatAt = top.findIndex((box) => box.type === "mdat");
    // Already in front, a fragmented file (no single index to move), or more than one of either: left as it is.
    if (moovAt < 0 || mdatAt < 0 || moovAt < mdatAt) return bytes;
    if (top.filter((box) => box.type === "moov" || box.type === "mdat").length !== 2 || top.some((box) => box.type === "moof")) return bytes;
    const moov = top[moovAt];
    const size = moov.end - moov.start;
    const index = bytes.slice(moov.start, moov.end);
    // Everything between `ftyp` and the old `moov` moves down by the size of `moov`.
    if (!shiftOffsets(index, new DataView(index.buffer), 8, index.length, size)) return bytes;
    const out = new Uint8Array(bytes.length);
    const ftypEnd = top[0].end;
    out.set(bytes.subarray(0, ftypEnd), 0);
    out.set(index, ftypEnd);
    out.set(bytes.subarray(ftypEnd, moov.start), ftypEnd + size);
    out.set(bytes.subarray(moov.end), moov.start + size);
    return out;
  } catch {
    return bytes;
  }
}
