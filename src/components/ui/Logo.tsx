import Image from "next/image";

/**
 * A logo at its own proportions, its size set in CSS. It goes through the image optimizer like the photographs,
 * so a 2,000-pixel PNG reaches the browser as a small AVIF or WebP at the width it is shown.
 * The width and height only give its shape until the file arrives; the browser then keeps the file's own proportions.
 */
export function Logo({ src, sizes, eager = false, className }: { src: string; sizes: string; eager?: boolean; className?: string }) {
  return <Image src={src} alt="" width={1945} height={464} sizes={sizes} quality={85} loading={eager ? "eager" : "lazy"} className={className} />;
}
