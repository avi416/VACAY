import Link from "next/link";
import { ArrowLeft, Phone } from "lucide-react";
import { BrandIcon } from "@/components/ui/Icon";
import { routes } from "@/lib/links";

type Props = { whatsappHref: string; tel: string; labels: { barWhatsapp: string; barCall: string; barOffer: string } };

/** Phones only: the three things a visitor does, always under the thumb. */
export function MobileBar({ whatsappHref, tel, labels }: Props) {
  const item = "flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-semibold text-navy-800";
  return (
    <nav aria-label="פעולות מהירות" className="fixed inset-x-0 bottom-[var(--consent-offset)] z-[60] grid grid-cols-[1fr_1fr_1.5fr] border-t border-navy-800/15 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-18px_rgb(2_50_81/0.45)] lg:hidden">
      {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={item}><BrandIcon name="whatsapp" className="size-6 text-[#128c4b]" />{labels.barWhatsapp}</a> : <span />}
      {tel ? <a href={tel} className={`${item} border-s border-navy-800/10`}><Phone className="size-5" aria-hidden="true" />{labels.barCall}</a> : <span />}
      <Link href={routes.contact} className="flex min-h-16 items-center justify-center gap-2 bg-navy-800 px-3 text-base font-semibold text-white">{labels.barOffer}<ArrowLeft className="size-4" aria-hidden="true" /></Link>
    </nav>
  );
}
