import { cn } from "@/lib/styles";

/** Soft gold light. Position it with logical utilities (e.g. "-start-80 top-0"). */
export function Glow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -z-10 rounded-full bg-[radial-gradient(closest-side,var(--alpha-gold-glow-19),transparent)]",
        className,
      )}
    />
  );
}
