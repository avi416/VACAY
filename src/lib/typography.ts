/**
 * Rendering rule for headings and card titles (design-spec v2.5 Q2): a no-break space before " · " keeps the dot
 * with the word before it, so a line never starts with "·". Display only; the content strings stay as written.
 */
export function keepSeparator(text: string): string {
  return text.replace(/ · /g, " · ");
}
