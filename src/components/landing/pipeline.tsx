"use client";

import {
  ArrowUpRightIcon,
  CheckIcon,
  ClockIcon,
  LockIcon,
  StarIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ICONS, type NodeIcon } from "./catalogue";
import { NodeGlyph } from "./node-glyph";
import { Accent, Container, SectionHeading } from "./section";

/* ---------------------------------- Mocks ---------------------------------- */

function Frame({
  icon,
  label,
  meta,
  children,
}: {
  icon: NodeIcon;
  label: string;
  meta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="lp-glass overflow-hidden rounded-3xl">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <NodeGlyph
            icon={icon}
            size="sm"
            className="border-white/10 bg-white/[0.04]"
          />
          <span className="text-[13px] font-medium text-white/90">{label}</span>
        </div>
        <span className="font-mono text-[11px] text-white/40">{meta}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

const MapsMock = () => (
  <Frame icon={ICONS.maps} label="Google Maps" meta="20 results · 1.2s">
    <table className="w-full text-left text-[12.5px]">
      <thead className="font-mono text-[10.5px] text-white/35 uppercase">
        <tr>
          <th className="pb-2 font-normal">Business</th>
          <th className="pb-2 font-normal">Rating</th>
          <th className="pb-2 text-right font-normal">Website</th>
        </tr>
      </thead>
      <tbody className="text-white/80">
        {[
          ["Riverside Dental Studio", "4.6", "riversidedental.com"],
          ["Lamar Family Dentistry", "4.8", null],
          ["South Congress Dental", "4.4", "socodental.net"],
          ["Mueller Dental Care", "4.9", "muellerdc.com"],
          ["Hyde Park Smiles", "4.2", null],
        ].map(([name, rating, site]) => (
          <tr key={name} className="border-t border-white/[0.05]">
            <td className="py-2.5 pr-3">{name}</td>
            <td className="py-2.5">
              <span className="inline-flex items-center gap-1">
                <StarIcon className="size-3 fill-[var(--lp-gold)] text-[var(--lp-gold)]" />
                {rating}
              </span>
            </td>
            <td className="py-2.5 text-right font-mono text-[11px]">
              {site ? (
                <span className="text-white/50">{site}</span>
              ) : (
                <span className="rounded bg-[oklch(0.7_0.19_28/0.15)] px-1.5 py-0.5 text-[oklch(0.8_0.14_30)]">
                  none
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </Frame>
);

const AuditMock = () => (
  <Frame icon={ICONS.audit} label="Website audit" meta="riversidedental.com">
    <div className="flex items-end gap-3">
      <span className="text-6xl font-semibold tracking-tight text-white">
        38
      </span>
      <span className="mb-2 font-mono text-xs text-white/40">/ 100</span>
      <span className="mb-2 ml-auto rounded-full bg-[oklch(0.7_0.19_28/0.15)] px-2.5 py-1 text-[11px] font-medium text-[oklch(0.8_0.14_30)]">
        Needs work
      </span>
    </div>
    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
      <div className="h-full w-[38%] rounded-full bg-gradient-to-r from-[var(--lp-coral)] to-[var(--lp-gold)]" />
    </div>
    <ul className="mt-5 space-y-2.5 text-[13px]">
      {[
        ["High", "Page takes 4.8s to load on mobile"],
        ["High", "No way to book an appointment online"],
        ["Medium", "Not set up for phones (no viewport tag)"],
        ["Low", "Footer still says © 2019"],
      ].map(([sev, text]) => (
        <li key={text} className="flex items-start gap-3">
          <span
            className={cn(
              "mt-0.5 w-14 shrink-0 rounded px-1.5 py-0.5 text-center font-mono text-[10px]",
              sev === "High"
                ? "bg-[oklch(0.7_0.19_28/0.15)] text-[oklch(0.8_0.14_30)]"
                : sev === "Medium"
                  ? "bg-[oklch(0.86_0.14_85/0.12)] text-[var(--lp-gold)]"
                  : "bg-white/[0.06] text-white/50",
            )}
          >
            {sev}
          </span>
          <span className="text-white/75">{text}</span>
        </li>
      ))}
    </ul>
    <p className="mt-5 border-t border-white/[0.06] pt-4 font-mono text-[11px] text-white/45">
      contact found → hello@riversidedental.com
    </p>
  </Frame>
);

const PitchMock = () => (
  <Frame icon={ICONS.gmail} label="Gmail · send" meta="written by Claude">
    <dl className="space-y-1.5 text-[12.5px]">
      <div className="flex gap-3">
        <dt className="w-14 text-white/35">To</dt>
        <dd className="text-white/80">hello@riversidedental.com</dd>
      </div>
      <div className="flex gap-3">
        <dt className="w-14 text-white/35">Subject</dt>
        <dd className="text-white/80">Two quick fixes for Riverside's site</dd>
      </div>
    </dl>
    <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4 text-[13.5px] leading-relaxed text-white/75">
      <p>Hi Dr. Ruiz,</p>
      <p>
        Your reviews are great, but on a phone your site takes almost five
        seconds to open and there's no way to book online. Most people searching
        "dentist near me" won't wait that long.
      </p>
      <p>
        I'd like to build you a free demo of a faster homepage with booking
        built in. Want me to send it over?
      </p>
      <p className="text-white/50">Sara</p>
    </div>
  </Frame>
);

const FollowMock = () => (
  <Frame icon={ICONS.ifNode} label="Replied?" meta="checked after 3 days">
    <div className="space-y-3">
      <div className="rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.03] p-3.5 text-[12.5px] text-white/55">
        Two quick fixes for Riverside's site
        <span className="mt-1 block font-mono text-[10.5px] text-white/30">
          Mon 09:04
        </span>
      </div>
      <div className="flex items-center justify-center gap-2 py-1 font-mono text-[11px] text-white/40">
        <ClockIcon className="size-3.5" />
        no reply in 3 days · branch: false
      </div>
      <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md border border-[oklch(0.86_0.14_85/0.3)] bg-[oklch(0.74_0.17_52/0.08)] p-3.5 text-[13px] leading-relaxed text-white/85">
        Hi Dr. Ruiz, the offer still stands: a free homepage demo with online
        booking, no strings. Happy to send it whenever suits.
        <span className="mt-1.5 block font-mono text-[10.5px] text-white/40">
          Thu 09:04 · same thread
        </span>
      </div>
    </div>
  </Frame>
);

const DemoMock = () => (
  <Frame
    icon={ICONS.netlify}
    label="Publish to Netlify"
    meta="built from their reply"
  >
    <div className="overflow-hidden rounded-2xl border border-white/10">
      <div className="flex items-center gap-2 border-b border-white/10 bg-black/30 px-3 py-2">
        <LockIcon className="size-3 text-white/40" />
        <span className="truncate font-mono text-[11px] text-white/60">
          riverside-dental-demo.netlify.app
        </span>
      </div>
      <div className="bg-[linear-gradient(160deg,oklch(0.96_0.02_200),oklch(0.9_0.03_210))] p-6 text-[oklch(0.25_0.04_230)]">
        <div className="flex items-center justify-between text-[10px] font-semibold">
          <span>Riverside Dental</span>
          <span className="rounded-full bg-[oklch(0.45_0.12_220)] px-2.5 py-1 text-white">
            Book a visit
          </span>
        </div>
        <p className="mt-7 max-w-[14rem] text-[22px] leading-[1.05] font-semibold tracking-tight">
          Gentle dentistry on the river.
        </p>
        <p className="mt-2 max-w-[15rem] text-[11px] opacity-70">
          Same-week appointments, Saturday hours, most insurance taken.
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {["Cleanings", "Whitening", "Implants"].map((s) => (
            <div
              key={s}
              className="rounded-lg bg-white/70 px-2 py-2 text-[10px] font-medium"
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    </div>
  </Frame>
);

const ApproveMock = () => (
  <Frame icon={ICONS.approval} label="Approvals" meta="1 waiting">
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
      <p className="text-[14px] font-medium text-white">
        Send the demo to Riverside Dental?
      </p>
      <p className="mt-1 text-[12.5px] text-white/50">
        "Yes please, we mostly want online booking and Saturday hours on the
        front page."
      </p>
      <span className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] text-[var(--lp-gold)]">
        riverside-dental-demo.netlify.app{" "}
        <ArrowUpRightIcon className="size-3" />
      </span>
      <div className="mt-4 flex gap-2">
        <span className="flex-1 rounded-xl border border-white/10 py-2 text-center text-[12.5px] text-white/55">
          Reject
        </span>
        <span className="flex-1 rounded-xl bg-[var(--lp-live)] py-2 text-center text-[12.5px] font-semibold text-black">
          Approved
        </span>
      </div>
    </div>
    <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-white/[0.06] px-4 py-3 text-[12.5px] text-white/70">
      <span className="flex size-5 items-center justify-center rounded-full bg-[var(--lp-live)] text-black">
        <CheckIcon className="size-3" strokeWidth={3.5} />
      </span>
      Demo link sent in the same thread · 09:41
    </div>
  </Frame>
);

/* ---------------------------------- Steps ---------------------------------- */

const STEPS = [
  {
    title: "Find",
    body: "Google Maps returns every dentist in Austin with a website, phone and rating.",
    Mock: MapsMock,
  },
  {
    title: "Audit",
    body: "Each site gets scored. Slow pages, no booking, broken mobile: all of it, in plain words.",
    Mock: AuditMock,
  },
  {
    title: "Pitch",
    body: "Claude writes a short email about their real problems, not a template, and Gmail sends it.",
    Mock: PitchMock,
  },
  {
    title: "Follow up",
    body: "Three days of silence? A polite follow-up goes out in the same thread. Replies stop the chase.",
    Mock: FollowMock,
  },
  {
    title: "Build",
    body: "When someone replies, AI builds a demo homepage from what they asked for and puts it live.",
    Mock: DemoMock,
  },
  {
    title: "Approve",
    body: "You check the demo from your Approvals inbox. One click and the link goes to the client.",
    Mock: ApproveMock,
  },
];

export function Pipeline() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(Number((entry.target as HTMLElement).dataset.index));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const el of refs.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="pipeline"
      aria-labelledby="pipeline-title"
      className="relative scroll-mt-20 py-28 sm:py-36"
    >
      <div
        aria-hidden
        className="absolute top-1/3 left-0 -z-10 h-[600px] w-[600px] rounded-full bg-[oklch(0.74_0.17_52/0.08)] blur-[140px]"
      />
      <Container>
        <SectionHeading
          id="pipeline-title"
          index="02"
          eyebrow="One workflow"
          title={
            <>
              From a map pin to a <Accent>signed client.</Accent>
            </>
          }
        >
          This is the Lead hunter template, start to finish. Add your keys and
          it runs every weekday morning.
        </SectionHeading>

        <div className="mt-16 grid gap-12 lg:mt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
          {/* Sticky step list (desktop) */}
          <div className="hidden lg:block">
            <ol className="sticky top-32 space-y-1">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() =>
                      refs.current[i]?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      })
                    }
                    className={cn(
                      "group flex w-full items-start gap-5 rounded-2xl px-5 py-4 text-left transition-all duration-500",
                      i === active
                        ? "bg-white/[0.04]"
                        : "hover:bg-white/[0.02]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1 font-mono text-[12px] transition-colors",
                        i === active
                          ? "text-[var(--lp-ember)]"
                          : "text-white/25",
                      )}
                    >
                      0{i + 1}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block text-2xl font-semibold tracking-tight transition-colors duration-500",
                          i === active ? "text-white" : "text-white/25",
                        )}
                      >
                        {s.title}
                      </span>
                      <span
                        className={cn(
                          "grid transition-all duration-500",
                          i === active
                            ? "mt-2 grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <span className="overflow-hidden text-[15px] leading-relaxed text-white/55">
                          {s.body}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* Mocks */}
          <div className="space-y-10 lg:space-y-0">
            {STEPS.map(({ title, body, Mock }, i) => (
              <div
                key={title}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-index={i}
                className="lg:flex lg:min-h-[78vh] lg:items-center"
              >
                <div
                  className={cn(
                    "w-full transition-all duration-700 lg:origin-left",
                    i === active
                      ? "lg:scale-100 lg:opacity-100"
                      : "lg:scale-[0.96] lg:opacity-40",
                  )}
                >
                  <div className="mb-4 lg:hidden">
                    <p className="font-mono text-[12px] text-[var(--lp-ember)]">
                      0{i + 1}
                    </p>
                    <h3 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                      {title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-white/55">
                      {body}
                    </p>
                  </div>
                  <Mock />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
