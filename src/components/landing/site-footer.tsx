import Link from "next/link";
import { BRAND } from "@/config/brand";
import { Container } from "./section";
import { BrandMark } from "./site-nav";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "#product", label: "Overview" },
      { href: "#pipeline", label: "Lead hunter" },
      { href: "#nodes", label: "Nodes" },
      { href: "#runs", label: "Run history" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/signup", label: "Create account" },
      { href: "/login", label: "Sign in" },
      { href: "/workflows", label: "Open app" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] pt-16">
      <Container className="grid gap-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          <BrandMark />
          <p className="mt-4 text-[14.5px] leading-relaxed text-white/45">
            {BRAND.description}
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="font-mono text-[11px] tracking-[0.14em] text-white/35 uppercase">
              {col.title}
            </p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-[14.5px] text-white/65 transition-colors hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="mt-14 flex flex-col gap-2 border-t border-white/[0.06] py-6 font-mono text-[11px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {new Date().getFullYear()} {BRAND.name}
        </span>
        <span>Made for people who'd rather be building.</span>
      </Container>
    </footer>
  );
}
