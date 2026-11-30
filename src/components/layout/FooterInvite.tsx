"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { routes } from "@/lib/links";

type Props = { title: string; text: string; button: string };

/**
 * An invitation to the questionnaire at the top of the footer, on every page: one line and a button,
 * instead of a band of its own. Not on the contact page, where the questionnaire already is.
 */
export function FooterInvite({ title, text, button }: Props) {
  const pathname = usePathname();
  if (!title || pathname === routes.contact) return null;
  return (
    <div className="border-b border-white/15">
      <div className="shell flex flex-col gap-6 py-12 sm:py-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:py-16">
        <div>
          <h2 className="text-[clamp(1.9rem,3.6vw,3rem)] leading-tight text-white">{title}</h2>
          {text ? <p className="mt-2 text-lg leading-relaxed text-white/85">{text}</p> : null}
        </div>
        {button ? (
          <Link href={routes.contact} className="btn btn-light group w-full shrink-0 sm:w-auto">
            {button}<ArrowLeft className="size-5 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
