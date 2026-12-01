import type { IconType } from "react-icons";
import { FaInstagram, FaSquareFacebook, FaTiktok, FaYoutube } from "react-icons/fa6";
import { dialogCopy } from "@/content/shared";
import type { SocialNetwork } from "@/lib/content/types";

type Social = Partial<Record<SocialNetwork, string>>;

/* Owner 2026-12-01: the brand marks from react-icons (Font Awesome 6, currentColor); kept out of Icon.tsx, which carries no
   brand marks (tests/page-structure). */
const marks: Record<SocialNetwork, IconType> = { facebook: FaSquareFacebook, instagram: FaInstagram, tiktok: FaTiktok, youtube: FaYoutube };

/** Hebrew names of the managed networks (settings.social); the footer and the contact card share them. */
export const SOCIAL_LABELS: Record<SocialNetwork, string> = { facebook: "פייסבוק", instagram: "אינסטגרם", tiktok: "טיקטוק", youtube: "יוטיוב" };

/** The networks the owner filled, in SOCIAL_LABELS order (the settings schema allows https only). */
export function filledSocials(social: Social = {}): { network: SocialNetwork; href: string }[] {
  return (Object.keys(SOCIAL_LABELS) as SocialNetwork[]).flatMap((network) => social[network] ? [{ network, href: social[network] }] : []);
}

type Props = { social?: Social; className?: string };

/** One row of icon links, 44x44 each; renders nothing when no network is filled. */
export function SocialLinks({ social, className = "" }: Props) {
  const socials = filledSocials(social);
  if (socials.length === 0) return null;
  return (
    <ul aria-label="רשתות חברתיות" className={`flex flex-wrap items-center justify-center gap-3xs ${className}`}>
      {socials.map(({ network, href }) => {
        const Mark = marks[network];
        return (
          <li key={network}>
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${SOCIAL_LABELS[network]} (${dialogCopy.newTab})`} className="inline-grid size-11 place-items-center rounded-full [--icon-size:1.375rem]">
              <Mark className="size-(--icon-size) shrink-0" aria-hidden="true" focusable="false" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
