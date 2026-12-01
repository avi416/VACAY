// Natural pixel size of a local WebP or PNG, read from the file header (no dependency).
import { readFileSync } from "node:fs";

export default function imageSize(file) {
  const b = readFileSync(file);
  if (file.endsWith(".svg")) return svgSize(file, b.toString("utf8"));
  if (b.toString("ascii", 1, 4) === "PNG") return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") throw new Error(`${file}: not PNG/WebP`);
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (chunk === "VP8L") { const v = b.readUInt32LE(21); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 }; }
  if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}

/** An SVG's size: the root width/height, else its viewBox, rounded to whole px. */
function svgSize(file, text) {
  const root = text.match(/<svg\b[^>]*>/)?.[0] ?? "";
  const attr = (name) => root.match(new RegExp(`\\s${name}=["']([\\d.]+)`))?.[1];
  const box = root.match(/viewBox=["'][\d.\s-]+?([\d.]+)\s+([\d.]+)["']/);
  const width = Number(attr("width") ?? box?.[1]);
  const height = Number(attr("height") ?? box?.[2]);
  if (!width || !height) throw new Error(`${file}: no SVG size`);
  return { width: Math.round(width), height: Math.round(height) };
}
