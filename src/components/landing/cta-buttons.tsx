"use client";

import Link from "next/link";
import { HoverBorderGradient } from "@/components/aceternity/hover-border-gradient";
import { cn } from "@/lib/utils";

const focus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-gold)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lp-bg)]";

export function PrimaryCta({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <HoverBorderGradient
      as={Link}
      href={href}
      duration={1.2}
      containerClassName={cn(
        "group rounded-full shadow-[0_10px_40px_-8px_oklch(0.74_0.17_52/0.7)]",
        className,
      )}
      className="flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,oklch(0.8_0.16_60),oklch(0.7_0.18_45))] px-6 py-3 text-[15px] font-semibold text-[oklch(0.18_0.03_50)] shadow-[inset_0_1px_0_oklch(1_0_0/0.45)] [&_svg]:transition-transform group-hover:[&_svg]:translate-x-0.5"
    >
      {children}
    </HoverBorderGradient>
  );
}

export function SecondaryCta({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-6 py-3 text-[15px] font-medium text-white/90 backdrop-blur transition-colors hover:border-white/20 hover:bg-white/[0.08]",
        focus,
        className,
      )}
    >
      {children}
    </Link>
  );
}
