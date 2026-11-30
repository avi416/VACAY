"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { routes } from "@/lib/links";

type Props = { title: string; text: string; button: string };

/**
 * The closing invitation on every page, at the top of the footer: one centred line and a button to the questionnaire.
 * Not on the contact page, where the questionnaire already is.
 */
export function FooterInvite({ title, text, button }: Props) {
  const pathname = usePathname();
  if (!title || pathname === routes.contact) return null;
  return (
    <div className="shell flex flex-col items-center py-14 text-center sm:py-20">
      <h2 className="text-metal text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.15]">{title}</h2>
      {text ? <p className="mt-3 max-w-xl text-lg leading-relaxed text-slate">{text}</p> : null}
      {button ? (
        <Link href={routes.contact} className="btn btn-primary group mt-7">
          {button}<ArrowLeft className="size-5 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
