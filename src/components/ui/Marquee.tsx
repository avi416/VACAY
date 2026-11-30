/** A slow line of words crossing the screen. Decorative: the same words appear as real links elsewhere on the page. */
export function Marquee({ words, dark = false }: { words: string[]; dark?: boolean }) {
  const list = words.filter(Boolean);
  if (list.length < 3) return null;
  const row = (
    <span className="flex shrink-0 items-center">
      {list.map((word, index) => (
        <span key={index} className="flex items-center">
          <span className={`px-5 font-display sm:px-8 text-[clamp(2.25rem,8vw,7.5rem)] leading-none ${index % 2 ? (dark ? "outline-text-light" : "outline-text") : dark ? "text-white" : "text-navy-800"}`}>{word}</span>
          <span className={`size-2.5 rounded-full ${dark ? "bg-teal-300" : "bg-teal-500"}`} />
        </span>
      ))}
    </span>
  );
  return (
    <div aria-hidden="true" dir="ltr" className={`overflow-hidden py-10 ${dark ? "bg-navy-900" : "bg-white"}`}>
      <div className="marquee-track flex w-max">{row}{row}</div>
    </div>
  );
}
