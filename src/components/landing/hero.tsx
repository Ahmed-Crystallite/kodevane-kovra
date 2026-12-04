"use client";

import { ArrowRightIcon } from "lucide-react";
import { ContainerScroll } from "@/components/aceternity/container-scroll-animation";
import { FlipWords } from "@/components/aceternity/flip-words";
import { BRAND } from "@/config/brand";
import { PrimaryCta, SecondaryCta } from "./cta-buttons";
import { HeroCanvas } from "./hero-canvas";

const VERBS = [
  "find clients",
  "audit websites",
  "write the pitch",
  "follow up",
  "ship the demo",
];

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      id="product"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-20"
    >
      {/* Light: two slow aurora blobs and a perspective floor */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="lp-aurora-a absolute top-[-20%] left-[10%] h-[620px] w-[620px] rounded-full bg-[oklch(0.74_0.17_52/0.28)] blur-[140px]" />
        <div className="lp-aurora-b absolute top-[-10%] right-[5%] h-[520px] w-[520px] rounded-full bg-[oklch(0.62_0.2_20/0.22)] blur-[140px]" />
        <div className="absolute inset-x-0 top-0 h-[900px] overflow-hidden">
          <div className="lp-horizon" />
        </div>
        <div className="absolute inset-x-0 top-[640px] h-[400px] bg-gradient-to-b from-transparent to-[var(--lp-bg)]" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <ContainerScroll
          titleComponent={
            <div className="flex flex-col items-center">
              <a
                href="#pipeline"
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-white/10 bg-white/[0.04] py-1 pr-3 pl-1 text-[13px] text-white/70 backdrop-blur transition-colors hover:border-white/20"
              >
                <span className="lp-shimmer absolute inset-0" aria-hidden />
                <span className="rounded-full bg-[var(--lp-ember)] px-2 py-0.5 text-[11px] font-semibold text-[oklch(0.2_0.03_52)]">
                  New
                </span>
                Lead hunter template: Maps to signed client
                <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </a>

              <h1
                id="hero-title"
                className="mt-8 text-[clamp(2.75rem,8.2vw,7.25rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-white"
              >
                <span className="block">Automations that</span>
                <span className="relative mt-1 block h-[1.08em] sm:mt-2">
                  <FlipWords
                    words={VERBS}
                    duration={2600}
                    className="lp-serif lp-ember-solid pr-[0.08em] font-normal italic tracking-[-0.02em]"
                  />
                </span>
              </h1>

              <p className="mx-auto mt-8 max-w-xl text-pretty text-[17px] leading-relaxed text-white/55 sm:text-lg">
                {BRAND.name} puts triggers, AI and the apps you already pay for
                on one canvas, then runs the whole chain on its own. You only
                step in to say yes.
              </p>

              <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
                {signedIn ? (
                  <PrimaryCta href="/workflows">
                    Open your workflows
                    <ArrowRightIcon className="size-4" />
                  </PrimaryCta>
                ) : (
                  <PrimaryCta href="/signup">
                    Start building free
                    <ArrowRightIcon className="size-4" />
                  </PrimaryCta>
                )}
                <SecondaryCta href="#pipeline">
                  See a real pipeline
                </SecondaryCta>
              </div>

              <p className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11.5px] tracking-wide text-white/40 uppercase">
                <span>Self-hosted</span>
                <span className="size-1 rounded-full bg-white/20" />
                <span>Your keys, encrypted</span>
                <span className="size-1 rounded-full bg-white/20" />
                <span>Every step logged</span>
              </p>
            </div>
          }
        >
          <HeroCanvas />
        </ContainerScroll>
      </div>
    </section>
  );
}
