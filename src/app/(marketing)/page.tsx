import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import { headers } from "next/headers";
import { Bento } from "@/components/landing/bento";
import { Debugging } from "@/components/landing/debugging";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { Marquee } from "@/components/landing/marquee";
import { NodeCatalogue } from "@/components/landing/node-catalogue";
import { Pipeline } from "@/components/landing/pipeline";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteNav } from "@/components/landing/site-nav";
import { BRAND } from "@/config/brand";
import { auth } from "@/lib/auth";
import "./landing.css";

const serif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

// Open Graph and Twitter tags (including the image) come from the root layout;
// setting openGraph here would replace them and drop the image.
export const metadata: Metadata = {
  description: BRAND.description,
};

async function isSignedIn() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    return Boolean(session);
  } catch {
    // The landing page should still render if the auth backend is unreachable.
    return false;
  }
}

export default async function LandingPage() {
  const signedIn = await isSignedIn();

  return (
    <div className={`lp ${serif.variable} min-h-screen text-white antialiased`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-black"
      >
        Skip to content
      </a>
      <div aria-hidden className="lp-grain" />
      <SiteNav signedIn={signedIn} />
      <main id="main" className="overflow-x-clip">
        <Hero signedIn={signedIn} />
        <Marquee />
        <Bento />
        <Pipeline />
        <NodeCatalogue />
        <Debugging />
        <FinalCta signedIn={signedIn} />
      </main>
      <SiteFooter />
    </div>
  );
}
