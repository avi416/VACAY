import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/styles";
import styles from "./button.module.css";

/** `bare`: the shared focus ring and disabled state without the pill look; typography is inherited (e.g. a title that opens a dialog). */
type Variant = "primary" | "outline" | "gold" | "ghost" | "bare";

type Size = "default" | "hero" | "compact" | "header" | "submit" | "filter" | "navigation" | "iconOnly" | "field";

export function buttonClass(variant: Variant = "primary", className?: string, size: Size = "default"): string {
  return cn(styles.button, styles[variant], size !== "default" && styles[size], className);
}

export function ButtonArrow() {
  return (
    <svg className={styles.arrow} width="25" height="25" viewBox="0 0 25 25" aria-hidden="true" focusable="false" fill="none">
      <path fillRule="evenodd" clipRule="evenodd" d="M3.1582 12.5328L9.18008 6.5125L10.2848 7.61719L6.15039 11.7516L20.2801 11.7516V13.3141L6.15039 13.3141L10.2848 17.45L9.18008 18.5547L3.1582 12.5328Z" fill="currentColor" />
    </svg>
  );
}

export function ButtonContent({ children, arrow = true }: { children: ReactNode; arrow?: boolean }) {
  return <span className={styles.content}>
    {arrow ? <span className={styles.icon}><ButtonArrow /></span> : null}
    <span className={styles.label}>{children}</span>
  </span>;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & {
  variant?: Variant;
  size?: Size;
  className?: string;
  arrow?: boolean;
  children: ReactNode;
};

/** A navigation button with the reference's horizontal RTL arrow. */
export function ButtonLink({ variant = "primary", size = "default", className, arrow = true, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, className, size)} {...props}>
      <ButtonContent arrow={arrow}>{children}</ButtonContent>
    </Link>
  );
}
