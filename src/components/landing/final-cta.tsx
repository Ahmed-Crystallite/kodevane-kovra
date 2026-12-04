import { ArrowRightIcon } from "lucide-react";
import { PrimaryCta, SecondaryCta } from "./cta-buttons";
import { Accent, Container } from "./section";

export function FinalCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      aria-labelledby="cta-title"
      className="relative isolate overflow-hidden py-32 sm:py-44"
    >
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute top-1/2 left-1/2 h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[oklch(0.74_0.17_52/0.2)] blur-[150px]" />
        <div className="absolute inset-x-0 bottom-0 h-full overflow-hidden">
          <div className="lp-horizon" />
        </div>
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[var(--lp-bg)] to-transparent" />
      </div>
      <Container className="text-center">
        <h2
          id="cta-title"
          className="mx-auto max-w-5xl text-balance text-[clamp(2.75rem,7.5vw,6.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-white"
        >
          Let the pipeline <Accent>do the chasing.</Accent>
        </h2>
        <p className="mx-auto mt-8 max-w-lg text-[17px] leading-relaxed text-white/55">
          Start from the Lead hunter template, add your keys, and tomorrow
          morning the first emails go out without you.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {signedIn ? (
            <PrimaryCta href="/workflows">
              Open your workflows
              <ArrowRightIcon className="size-4" />
            </PrimaryCta>
          ) : (
            <>
              <PrimaryCta href="/signup">
                Start building free
                <ArrowRightIcon className="size-4" />
              </PrimaryCta>
              <SecondaryCta href="/login">I have an account</SecondaryCta>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
