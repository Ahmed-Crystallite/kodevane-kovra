"use client";

import { ArrowUpRightIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

const ANCHORS = [
  { id: "product", label: "Product" },
  { id: "pipeline", label: "Pipeline" },
  { id: "nodes", label: "Nodes" },
  { id: "runs", label: "Runs" },
];

const focus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-gold)]";

export function BrandMark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "flex items-center gap-1.5 rounded-full font-semibold tracking-tight",
        focus,
        className,
      )}
    >
      <Image src={BRAND.logo} alt="" width={40} height={40} priority />
      <span className="text-[22px] text-white">{BRAND.name}</span>
    </Link>
  );
}

/** Which section is in the middle of the screen right now. */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const sections = ANCHORS.map((a) => document.getElementById(a.id)).filter(
      (el): el is HTMLElement => !!el,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const s of sections) observer.observe(s);
    return () => observer.disconnect();
  }, []);

  return active;
}

function NavCta({
  signedIn,
  className,
}: {
  signedIn: boolean;
  className?: string;
}) {
  return (
    <Link
      href={signedIn ? "/workflows" : "/signup"}
      className={cn(
        "group inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(180deg,oklch(0.8_0.16_60),oklch(0.7_0.18_45))] pr-3 pl-4 text-[13.5px] font-semibold text-[oklch(0.18_0.03_50)] shadow-[inset_0_1px_0_oklch(1_0_0/0.45),0_6px_20px_-6px_oklch(0.74_0.17_52/0.8)] transition-[filter] hover:brightness-110",
        focus,
        className,
      )}
    >
      {signedIn ? "Open app" : "Get started"}
      <ArrowUpRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection();
  const highlight = hovered ?? active;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-5">
      <div className="pointer-events-auto relative w-full max-w-[680px]">
        <nav
          aria-label="Main"
          className={cn(
            "relative flex h-[52px] items-center justify-between gap-2 rounded-full pr-1.5 pl-4 ring-1 ring-white/[0.09] backdrop-blur-xl transition-[background-color,box-shadow] duration-500",
            scrolled
              ? "bg-[oklch(0.16_0.006_265/0.86)] shadow-[inset_0_1px_0_oklch(1_0_0/0.07),0_18px_50px_-18px_rgba(0,0,0,0.9)]"
              : "bg-[oklch(0.2_0.008_265/0.45)] shadow-[inset_0_1px_0_oklch(1_0_0/0.07)]",
          )}
        >
          {/* Ember rim light along the top edge */}
          <span
            aria-hidden
            className="pointer-events-none absolute -top-px left-1/2 h-px w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-[oklch(0.86_0.14_85/0.75)] to-transparent"
          />

          <BrandMark />

          <ul
            className="isolate hidden items-center md:flex"
            onMouseLeave={() => setHovered(null)}
          >
            {ANCHORS.map((a) => {
              const isOn = highlight === a.id;
              return (
                <li key={a.id}>
                  <a
                    href={`#${a.id}`}
                    onMouseEnter={() => setHovered(a.id)}
                    onFocus={() => setHovered(a.id)}
                    onBlur={() => setHovered(null)}
                    aria-current={active === a.id ? "location" : undefined}
                    className={cn(
                      "relative block rounded-full px-3.5 py-1.5 text-[13.5px] transition-colors duration-200",
                      isOn ? "text-white" : "text-white/55 hover:text-white",
                      focus,
                    )}
                  >
                    {isOn && (
                      <motion.span
                        layoutId="lp-nav-pill"
                        aria-hidden
                        className="absolute inset-0 -z-10 rounded-full bg-white/[0.08] ring-1 ring-white/[0.06]"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                      />
                    )}
                    {a.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1">
            {!signedIn && (
              <Link
                href="/login"
                className={cn(
                  "hidden h-9 items-center rounded-full px-3 text-[13.5px] text-white/60 transition-colors hover:text-white sm:inline-flex",
                  focus,
                )}
              >
                Sign in
              </Link>
            )}
            <NavCta signedIn={signedIn} className="hidden sm:inline-flex" />
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="lp-mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
              className={cn(
                "flex size-10 flex-col items-center justify-center gap-[5px] rounded-full bg-white/[0.06] ring-1 ring-white/[0.08] md:hidden",
                focus,
              )}
            >
              <span
                className={cn(
                  "h-[1.5px] w-4 rounded bg-white transition-transform duration-300",
                  menuOpen && "translate-y-[3.25px] rotate-45",
                )}
              />
              <span
                className={cn(
                  "h-[1.5px] w-4 rounded bg-white transition-transform duration-300",
                  menuOpen && "-translate-y-[3.25px] -rotate-45",
                )}
              />
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="lp-mobile-menu"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 top-[60px] origin-top rounded-3xl bg-[oklch(0.16_0.006_265/0.94)] p-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/[0.09] backdrop-blur-xl md:hidden"
            >
              <ul>
                {ANCHORS.map((a, i) => (
                  <li key={a.id}>
                    <a
                      href={`#${a.id}`}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-2xl px-4 py-3.5 text-[17px] font-medium transition-colors",
                        active === a.id
                          ? "bg-white/[0.06] text-white"
                          : "text-white/75 hover:bg-white/[0.04]",
                        focus,
                      )}
                    >
                      {a.label}
                      <span className="font-mono text-[11px] text-white/30">
                        0{i + 1}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-2 border-t border-white/[0.06] p-2 pt-3">
                {!signedIn && (
                  <Link
                    href="/login"
                    className={cn(
                      "flex h-11 flex-1 items-center justify-center rounded-full text-[14px] text-white/75 ring-1 ring-white/10",
                      focus,
                    )}
                  >
                    Sign in
                  </Link>
                )}
                <NavCta signedIn={signedIn} className="h-11 flex-1" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
