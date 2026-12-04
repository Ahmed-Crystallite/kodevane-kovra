"use client";

import {
  DatabaseIcon,
  KeyRoundIcon,
  MousePointer2Icon,
  RotateCcwIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { GlowingEffect } from "@/components/aceternity/glowing-effect";
import { cn } from "@/lib/utils";
import { ICONS } from "./catalogue";
import { NodeGlyph } from "./node-glyph";
import { Accent, Container, SectionHeading } from "./section";

/* --------------------------------- Shell ---------------------------------- */

function Cell({
  className,
  title,
  body,
  children,
}: {
  className?: string;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <li className={cn("relative list-none rounded-[28px] p-[3px]", className)}>
      <GlowingEffect
        spread={42}
        glow
        disabled={false}
        proximity={72}
        inactiveZone={0.01}
        borderWidth={2}
      />
      <div className="relative flex h-full flex-col overflow-hidden rounded-[25px] border border-white/[0.07] bg-[linear-gradient(180deg,oklch(0.19_0.007_265),oklch(0.155_0.006_265))] shadow-[inset_0_1px_0_oklch(1_0_0/0.05)]">
        <div aria-hidden className="relative flex-1">
          {children}
        </div>
        <div className="relative px-6 pt-2 pb-6">
          <h3 className="text-lg font-semibold tracking-tight text-white">
            {title}
          </h3>
          <p className="mt-1.5 max-w-md text-[14.5px] leading-relaxed text-white/50">
            {body}
          </p>
        </div>
      </div>
    </li>
  );
}

/** Restarts a cycle each time it comes back into view. */
function useTicker(length: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20% 0px" });
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(reduce ? length - 1 : 0);

  useEffect(() => {
    if (!inView || reduce) return;
    const t = setInterval(() => setTick((v) => (v + 1) % length), ms);
    return () => clearInterval(t);
  }, [inView, reduce, length, ms]);

  return { ref, tick };
}

/* ------------------------------- Lead radar -------------------------------- */

const PLACES = [
  { name: "Riverside Dental Studio", x: 28, y: 34, tag: "Score 38", hot: true },
  {
    name: "Lamar Family Dentistry",
    x: 62,
    y: 22,
    tag: "No website",
    hot: true,
  },
  { name: "Bright Smile Austin", x: 74, y: 58, tag: "Score 81", hot: false },
  { name: "South Congress Dental", x: 40, y: 70, tag: "No HTTPS", hot: true },
  { name: "Barton Creek Ortho", x: 18, y: 60, tag: "Score 92", hot: false },
  { name: "Mueller Dental Care", x: 56, y: 44, tag: "Slow · 5.1s", hot: true },
];

const STREETS = [
  "M0 30 L100 26",
  "M0 52 L100 58",
  "M0 78 L100 72",
  "M22 0 L26 100",
  "M48 0 L44 100",
  "M70 0 L76 100",
  "M0 10 L40 0",
  "M60 100 L100 84",
];

function LeadRadar() {
  const { ref, tick } = useTicker(PLACES.length + 3, 900);
  const shown = Math.min(tick + 1, PLACES.length);

  return (
    <div
      ref={ref}
      className="grid h-full min-h-[320px] grid-cols-1 sm:grid-cols-[1.25fr_1fr]"
    >
      <div className="relative overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          {STREETS.map((d) => (
            <path
              key={d}
              d={d}
              stroke="oklch(1 0 0 / 0.07)"
              strokeWidth={0.5}
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path
            d="M0 92 C30 80 50 96 100 88"
            stroke="oklch(0.6 0.08 230 / 0.25)"
            strokeWidth={6}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* radar sweep */}
        <div className="absolute top-1/2 left-1/2 size-[140%] -translate-x-1/2 -translate-y-1/2">
          <div className="size-full animate-[spin_6s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,oklch(0.74_0.17_52/0.18)_50deg,transparent_60deg)] motion-reduce:animate-none" />
        </div>
        {PLACES.slice(0, shown).map((p) => (
          <motion.span
            key={p.name}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
          >
            <span
              className={cn(
                "lp-ping absolute -inset-1 rounded-full",
                p.hot ? "bg-[var(--lp-coral)]" : "bg-white/40",
              )}
            />
            <span
              className={cn(
                "relative block size-2.5 rounded-full ring-2 ring-black/40",
                p.hot ? "bg-[var(--lp-coral)]" : "bg-white/70",
              )}
            />
          </motion.span>
        ))}
        <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1 font-mono text-[11px] text-white/70 backdrop-blur">
          <NodeGlyph
            icon={ICONS.maps}
            size="sm"
            className="size-4 border-0 bg-transparent [&_img]:size-3.5"
          />
          dentist in Austin, TX
        </div>
      </div>
      <ul className="hidden flex-col justify-center gap-1.5 border-l border-white/[0.06] p-4 sm:flex">
        {PLACES.map((p, i) => (
          <li
            key={p.name}
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition-all duration-500",
              i < shown
                ? "bg-white/[0.035] opacity-100"
                : "translate-x-2 opacity-0",
            )}
          >
            <span className="truncate text-[12.5px] text-white/80">
              {p.name}
            </span>
            <span
              className={cn(
                "shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px]",
                p.hot
                  ? "bg-[oklch(0.7_0.19_28/0.15)] text-[oklch(0.8_0.14_30)]"
                  : "bg-white/[0.06] text-white/45",
              )}
            >
              {p.tag}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------- Audit ring -------------------------------- */

const ISSUES = [
  "No HTTPS redirect",
  "Not mobile friendly",
  "4.8s to first paint",
  "No booking button",
];

function AuditRing() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  const [score, setScore] = useState(0);
  const R = 46;
  const C = 2 * Math.PI * R;

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, 38, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setScore(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView]);

  return (
    <div
      ref={ref}
      className="flex h-full min-h-[240px] items-center gap-6 px-6 pt-6"
    >
      <div className="relative size-32 shrink-0">
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="size-full -rotate-90"
        >
          <circle
            cx="60"
            cy="60"
            r={R}
            stroke="oklch(1 0 0 / 0.07)"
            strokeWidth="9"
            fill="none"
          />
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            stroke="url(#lp-audit)"
            strokeDasharray={C}
            strokeDashoffset={C - (C * score) / 100}
          />
          <defs>
            <linearGradient id="lp-audit" x1="0" x2="1">
              <stop offset="0%" stopColor="oklch(0.7 0.19 28)" />
              <stop offset="100%" stopColor="oklch(0.86 0.14 85)" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-semibold tracking-tight text-white tabular-nums">
            {score}
          </span>
          <span className="font-mono text-[10px] text-white/40">/ 100</span>
        </div>
      </div>
      <ul className="min-w-0 space-y-2">
        {ISSUES.map((issue, i) => (
          <motion.li
            key={issue}
            initial={{ opacity: 0, x: 8 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.4 + i * 0.15 }}
            className="flex items-center gap-2 text-[12.5px] text-white/70"
          >
            <span className="size-1.5 shrink-0 rounded-full bg-[var(--lp-coral)]" />
            <span className="truncate">{issue}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------- Approval --------------------------------- */

function ApprovalDemo() {
  const { ref, tick } = useTicker(4, 1100);
  const approved = tick >= 2;

  return (
    <div
      ref={ref}
      className="relative flex h-full min-h-[240px] items-center justify-center px-6 pt-6"
    >
      <div className="lp-glass relative w-full max-w-[280px] rounded-2xl p-4">
        <div className="flex items-center gap-2 text-[11px] text-white/50">
          <ShieldCheckIcon className="size-3.5 text-[var(--lp-ember)]" />
          {approved ? "Answered just now" : "Waiting for you"}
        </div>
        <p className="mt-2 text-[13.5px] font-medium leading-snug text-white">
          Send the demo to Lamar Family Dentistry?
        </p>
        <div className="mt-3 h-14 overflow-hidden rounded-lg border border-white/10 bg-[linear-gradient(135deg,oklch(0.3_0.03_200),oklch(0.22_0.02_240))] p-2">
          <div className="h-1.5 w-12 rounded bg-white/50" />
          <div className="mt-1.5 h-1 w-24 rounded bg-white/25" />
          <div className="mt-2 h-3 w-14 rounded bg-[var(--lp-ember)]/80" />
        </div>
        <div className="mt-3 flex gap-2">
          <span className="flex-1 rounded-lg border border-white/10 py-1.5 text-center text-[12px] text-white/55">
            Reject
          </span>
          <span
            className={cn(
              "flex-1 rounded-lg py-1.5 text-center text-[12px] font-medium transition-all duration-300",
              approved
                ? "bg-[var(--lp-live)] text-black"
                : "bg-white text-black",
              tick === 1 && "scale-95",
            )}
          >
            {approved ? "Approved ✓" : "Approve"}
          </span>
        </div>
        <MousePointer2Icon
          className={cn(
            "absolute size-5 fill-white text-black drop-shadow transition-all duration-700 ease-out",
            tick === 0
              ? "right-[-24px] bottom-[-30px] opacity-0"
              : "right-[18%] bottom-[10px] opacity-100",
            tick === 3 && "opacity-0",
          )}
        />
      </div>
    </div>
  );
}

/* --------------------------------- Models ---------------------------------- */

const MODELS = [
  { name: "Claude Opus 5.5", use: "writing the pitch", icon: ICONS.anthropic },
  { name: "Claude Haiku 5.5", use: "sorting replies", icon: ICONS.anthropic },
  { name: "GPT-4.1", use: "tagging leads", icon: ICONS.openai },
  { name: "Gemini 2.5 Pro", use: "reading receipts", icon: ICONS.gemini },
];

function ModelPicker() {
  const { ref, tick } = useTicker(MODELS.length, 1400);
  return (
    <div
      ref={ref}
      className="flex h-full min-h-[240px] flex-col justify-center gap-1 px-5 pt-6"
    >
      {MODELS.map((m, i) => (
        <div
          key={m.name}
          className={cn(
            "relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-500",
            i === tick ? "text-white" : "text-white/40",
          )}
        >
          {i === tick && (
            <motion.span
              layoutId="lp-model-hl"
              className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.06]"
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
          )}
          <NodeGlyph
            icon={m.icon}
            size="sm"
            className="relative border-white/10 bg-transparent"
          />
          <span className="relative flex-1 text-[13px] font-medium">
            {m.name}
          </span>
          <span className="relative font-mono text-[10.5px] text-white/40">
            {m.use}
          </span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Loops ----------------------------------- */

function LoopDemo() {
  const { ref, tick } = useTicker(5, 800);
  return (
    <div
      ref={ref}
      className="flex h-full min-h-[240px] items-center justify-center gap-5 px-6 pt-6"
    >
      <div className="flex flex-col items-center gap-1.5">
        <NodeGlyph
          icon={ICONS.loop}
          className="size-12 rounded-2xl border-white/15 bg-white/[0.04] [&_svg]:size-5"
        />
        <span className="font-mono text-[10.5px] text-white/45">20 leads</span>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-[var(--lp-ember)]">
            each
          </span>
          <div className="relative h-11 w-28">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  "absolute inset-0 flex items-center gap-2 rounded-xl border px-2.5 transition-all duration-500",
                  i === tick % 3
                    ? "z-10 translate-x-0 border-[oklch(0.86_0.14_85/0.6)] bg-[oklch(0.24_0.03_60)]"
                    : "border-white/10 bg-[oklch(0.2_0.006_265)]",
                )}
                style={{
                  transform:
                    i === tick % 3
                      ? undefined
                      : `translate(${(i + 1) * 4}px, ${(i + 1) * -4}px)`,
                }}
              >
                <NodeGlyph
                  icon={ICONS.audit}
                  size="sm"
                  className="border-0 bg-transparent"
                />
                <span className="font-mono text-[10.5px] text-white/70">
                  lead {(tick % 3) + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-white/40">done</span>
          <div className="flex h-11 w-28 items-center gap-2 rounded-xl border border-white/10 bg-[oklch(0.2_0.006_265)] px-2.5">
            <NodeGlyph
              icon={ICONS.ifNode}
              size="sm"
              className="border-0 bg-transparent"
            />
            <span className="text-[11px] text-white/60">true / false</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- Terminal --------------------------------- */

const LINES = [
  { t: "$ npm install", dim: false },
  { t: "$ npx prisma migrate deploy", dim: false },
  { t: "  ✓ Database schema is up to date", dim: true },
  { t: "$ npm run dev", dim: false },
  { t: "  ▲ Ready on http://localhost:3000", dim: true },
  { t: "  ● Inngest connected · 3 functions", dim: true },
];

function Terminal() {
  const { ref, tick } = useTicker(LINES.length + 3, 650);
  const shown = Math.min(tick + 1, LINES.length);
  return (
    <div ref={ref} className="grid h-full gap-6 p-6 lg:grid-cols-[1.3fr_1fr]">
      <div className="rounded-2xl border border-white/[0.08] bg-black/40 font-mono text-[12.5px] leading-7">
        <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="ml-3 text-[11px] text-white/35">~/kovra</span>
        </div>
        <div className="min-h-[200px] px-4 py-3">
          {LINES.slice(0, shown).map((l) => (
            <div
              key={l.t}
              className={cn(
                "whitespace-pre",
                l.dim ? "text-[var(--lp-live)]/80" : "text-white/85",
              )}
            >
              {l.t}
            </div>
          ))}
          <span className="lp-caret inline-block h-4 w-2 translate-y-0.5 bg-[var(--lp-ember)]" />
        </div>
      </div>
      <ul className="flex flex-col justify-center gap-5">
        {[
          {
            icon: DatabaseIcon,
            title: "Your Postgres",
            body: "Workflows, runs and logs live in a database you own.",
          },
          {
            icon: KeyRoundIcon,
            title: "Keys encrypted",
            body: "API keys are encrypted before they are saved and never sent back to the browser.",
          },
          {
            icon: RotateCcwIcon,
            title: "Durable runs",
            body: "Each step is checkpointed, so a three-day wait survives a restart.",
          },
        ].map((f) => (
          <li key={f.title} className="flex gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
              <f.icon className="size-4 text-[var(--lp-ember)]" />
            </span>
            <div>
              <p className="text-[15px] font-medium text-white">{f.title}</p>
              <p className="mt-0.5 text-[13.5px] leading-relaxed text-white/50">
                {f.body}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------- Section --------------------------------- */

export function Bento() {
  return (
    <section aria-labelledby="bento-title" className="relative py-28 sm:py-36">
      <Container>
        <SectionHeading
          id="bento-title"
          index="01"
          eyebrow="What it does"
          title={
            <>
              The busywork of an agency, <Accent>on autopilot.</Accent>
            </>
          }
        >
          Every block below is a real node you drag onto the canvas. Chain them
          and the run takes care of itself.
        </SectionHeading>

        <ul className="mt-16 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
          <Cell
            className="md:col-span-2 lg:col-span-4"
            title="Find businesses that need you"
            body="Search Google Maps by trade and city. Every result comes back with its website, phone and rating, and the ones without a site are flagged."
          >
            <LeadRadar />
          </Cell>
          <Cell
            className="lg:col-span-2"
            title="Audit before you pitch"
            body="Speed, mobile, HTTPS, SEO basics and a booking button, scored out of 100."
          >
            <AuditRing />
          </Cell>
          <Cell
            className="lg:col-span-2"
            title="You stay in the loop"
            body="Pause on any step until you approve it from your inbox. Nothing goes to a client unseen."
          >
            <ApprovalDemo />
          </Cell>
          <Cell
            className="lg:col-span-2"
            title="Any model, per step"
            body="Claude, GPT or Gemini, chosen per node. A cheap one for sorting, the best one for writing."
          >
            <ModelPicker />
          </Cell>
          <Cell
            className="md:col-span-2 lg:col-span-2"
            title="Loops and branches"
            body="Run steps once per lead, then branch on what came back."
          >
            <LoopDemo />
          </Cell>
          <Cell
            className="md:col-span-2 lg:col-span-6"
            title="Runs on your machine, or your server"
            body="One Next.js app. Clone it, point it at Postgres and it's yours. No per-task pricing."
          >
            <Terminal />
          </Cell>
        </ul>
      </Container>
    </section>
  );
}
