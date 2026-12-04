"use client";

import { CheckIcon, PlayIcon, ShieldCheckIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ICONS, type NodeIcon } from "./catalogue";
import { NodeGlyph } from "./node-glyph";

const STAGE_W = 1120;
const STAGE_H = 620;
const CANVAS_W = 790;
const NODE = 58;

type FlowNode = {
  id: string;
  label: string;
  sub: string;
  icon: NodeIcon;
  x: number;
  y: number;
  ms: number;
  out: string;
};

const NODES: FlowNode[] = [
  {
    id: "sched",
    label: "Every weekday",
    sub: "09:00 Austin",
    icon: ICONS.schedule,
    x: 70,
    y: 210,
    ms: 4,
    out: "fired 09:00:00",
  },
  {
    id: "maps",
    label: "Google Maps",
    sub: "dentist in Austin",
    icon: ICONS.maps,
    x: 200,
    y: 210,
    ms: 1240,
    out: "20 places · 6 no site",
  },
  {
    id: "loop",
    label: "Each lead",
    sub: "loop · 20",
    icon: ICONS.loop,
    x: 330,
    y: 210,
    ms: 2,
    out: "lead 1 of 20",
  },
  {
    id: "audit",
    label: "Site audit",
    sub: "speed · mobile · SEO",
    icon: ICONS.audit,
    x: 470,
    y: 120,
    ms: 2310,
    out: "score 38 · 5 issues",
  },
  {
    id: "ai",
    label: "Write pitch",
    sub: "Claude Sonnet 5.5",
    icon: ICONS.anthropic,
    x: 600,
    y: 120,
    ms: 3890,
    out: "112 words",
  },
  {
    id: "send",
    label: "Gmail",
    sub: "send",
    icon: ICONS.gmail,
    x: 725,
    y: 120,
    ms: 610,
    out: "sent to dr.ruiz@…",
  },
  {
    id: "wait",
    label: "Wait 3 days",
    sub: "then check",
    icon: ICONS.wait,
    x: 470,
    y: 320,
    ms: 0,
    out: "resumed",
  },
  {
    id: "if",
    label: "Replied?",
    sub: "if · false",
    icon: ICONS.ifNode,
    x: 600,
    y: 320,
    ms: 3,
    out: "no reply → follow up",
  },
  {
    id: "follow",
    label: "Follow-up",
    sub: "same thread",
    icon: ICONS.gmail,
    x: 725,
    y: 320,
    ms: 540,
    out: "sent, threaded",
  },
];

const EDGES: [string, string, string?][] = [
  ["sched", "maps"],
  ["maps", "loop"],
  ["loop", "audit", "each"],
  ["audit", "ai"],
  ["ai", "send"],
  ["loop", "wait", "done"],
  ["wait", "if"],
  ["if", "follow", "false"],
];

const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

const edgePath = (from: FlowNode, to: FlowNode) => {
  const x1 = from.x + NODE / 2;
  const y1 = from.y;
  const x2 = to.x - NODE / 2;
  const y2 = to.y;
  const mid = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
};

const formatMs = (ms: number) =>
  ms === 0 ? "3d" : ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

/** Steps through the nodes on a loop, like a real run. */
const useRunCycle = () => {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(reduce ? NODES.length : 0);

  useEffect(() => {
    if (reduce) return;
    const delay = step >= NODES.length ? 2600 : step === 0 ? 900 : 780;
    const t = setTimeout(
      () => setStep((s) => (s >= NODES.length ? 0 : s + 1)),
      delay,
    );
    return () => clearTimeout(t);
  }, [step, reduce]);

  return step;
};

const Stage = ({ step }: { step: number }) => {
  const done = step >= NODES.length;
  const activeId = done ? null : NODES[step]?.id;
  const finished = new Set(NODES.slice(0, step).map((n) => n.id));

  return (
    <div
      className="relative font-sans"
      style={{ width: STAGE_W, height: STAGE_H }}
    >
      {/* App chrome */}
      <div className="flex h-12 items-center justify-between border-b border-white/[0.06] px-4">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-white/10" />
            <span className="size-2.5 rounded-full bg-white/10" />
            <span className="size-2.5 rounded-full bg-white/10" />
          </div>
          <span className="text-[13px] text-white/40">Workflows</span>
          <span className="text-white/20">/</span>
          <span className="text-[13px] font-medium text-white/90">
            Dentist outreach · Austin
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 text-[12px] text-white/55">
            <span className="relative flex size-2">
              <span className="lp-ping absolute inset-0 rounded-full bg-[var(--lp-live)]" />
              <span className="relative size-2 rounded-full bg-[var(--lp-live)]" />
            </span>
            Active
          </span>
          <span className="flex items-center gap-1.5 rounded-lg bg-[var(--lp-ember)] px-3 py-1.5 text-[12px] font-medium text-[oklch(0.2_0.03_52)]">
            <PlayIcon className="size-3 fill-current" />
            Run
          </span>
        </div>
      </div>

      <div className="flex" style={{ height: STAGE_H - 48 }}>
        {/* Canvas */}
        <div
          className="relative"
          style={{
            width: CANVAS_W,
            backgroundImage:
              "radial-gradient(oklch(1 0 0 / 0.07) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <svg
            className="absolute inset-0"
            width={CANVAS_W}
            height={STAGE_H - 48}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="lp-edge-hot" x1="0" x2="1">
                <stop offset="0%" stopColor="oklch(0.86 0.14 85)" />
                <stop offset="100%" stopColor="oklch(0.7 0.19 28)" />
              </linearGradient>
              <filter id="lp-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            {EDGES.map(([a, b, label]) => {
              const from = byId[a];
              const to = byId[b];
              const d = edgePath(from, to);
              const hot =
                finished.has(a) && (finished.has(b) || activeId === b);
              return (
                <g key={`${a}-${b}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke="oklch(1 0 0 / 0.1)"
                    strokeWidth={1.5}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="url(#lp-edge-hot)"
                    strokeWidth={1.75}
                    style={{
                      opacity: hot ? 1 : 0,
                      transition: "opacity 400ms ease",
                    }}
                  />
                  {hot && (
                    <circle
                      r={3.5}
                      fill="oklch(0.93 0.1 85)"
                      filter="url(#lp-glow)"
                    >
                      <animateMotion
                        dur="1.4s"
                        repeatCount="indefinite"
                        path={d}
                      />
                    </circle>
                  )}
                  {label && (
                    <text
                      x={(from.x + to.x) / 2 + 6}
                      y={(from.y + to.y) / 2 + (to.y > from.y ? 14 : -8)}
                      className="fill-white/35 font-mono"
                      fontSize={10}
                    >
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {NODES.map((n) => {
            const active = n.id === activeId;
            const ok = finished.has(n.id);
            return (
              <div
                key={n.id}
                className="absolute flex flex-col items-center"
                style={{
                  left: n.x - NODE / 2,
                  top: n.y - NODE / 2,
                  width: NODE,
                }}
              >
                <div
                  className={cn(
                    "relative flex items-center justify-center rounded-2xl border transition-all duration-500",
                    active
                      ? "scale-110 border-[oklch(0.86_0.14_85/0.8)] bg-[oklch(0.26_0.03_60)] shadow-[0_0_0_4px_oklch(0.74_0.17_52/0.18),0_0_40px_oklch(0.74_0.17_52/0.55)]"
                      : ok
                        ? "border-white/15 bg-[oklch(0.21_0.008_265)]"
                        : "border-white/[0.08] bg-[oklch(0.18_0.006_265)]",
                  )}
                  style={{ width: NODE, height: NODE }}
                >
                  <NodeGlyph
                    icon={n.icon}
                    className="size-9 border-0 bg-transparent [&_img]:size-5 [&_svg]:size-5"
                  />
                  {ok && (
                    <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-[var(--lp-live)] text-[oklch(0.2_0.05_135)]">
                      <CheckIcon className="size-2.5" strokeWidth={4} />
                    </span>
                  )}
                </div>
                <p className="mt-2 whitespace-nowrap text-[11.5px] font-medium text-white/85">
                  {n.label}
                </p>
                <p className="whitespace-nowrap text-[10px] text-white/40">
                  {n.sub}
                </p>
              </div>
            );
          })}

          {/* Floating approval card */}
          <div
            className={cn(
              "lp-glass absolute bottom-6 left-6 w-[264px] rounded-2xl p-3.5 transition-all duration-700",
              done ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
            )}
          >
            <div className="flex items-center gap-2 text-[11px] text-white/50">
              <ShieldCheckIcon className="size-3.5 text-[var(--lp-ember)]" />
              Waiting for you
            </div>
            <p className="mt-1.5 text-[13px] font-medium leading-snug text-white/90">
              Send the demo site to Riverside Dental?
            </p>
            <div className="mt-3 flex gap-2">
              <span className="flex-1 rounded-lg border border-white/10 py-1.5 text-center text-[11.5px] text-white/60">
                Reject
              </span>
              <span className="flex-1 rounded-lg bg-white py-1.5 text-center text-[11.5px] font-medium text-black">
                Approve
              </span>
            </div>
          </div>
        </div>

        {/* Run inspector */}
        <div className="flex flex-1 flex-col border-l border-white/[0.06] bg-[oklch(0.155_0.006_265)]">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <div>
              <p className="text-[12.5px] font-medium text-white/90">
                Run #1842
              </p>
              <p className="text-[11px] text-white/40">
                {done ? "Succeeded · 9 steps" : "Running…"}
              </p>
            </div>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 font-mono text-[10.5px]",
                done
                  ? "bg-[oklch(0.86_0.19_135/0.15)] text-[var(--lp-live)]"
                  : "bg-[oklch(0.74_0.17_52/0.15)] text-[var(--lp-ember)]",
              )}
            >
              {done ? "SUCCESS" : "RUNNING"}
            </span>
          </div>
          <ol className="flex-1 space-y-0.5 overflow-hidden p-2">
            {NODES.map((n, i) => {
              const state =
                i < step ? "ok" : i === step && !done ? "run" : "todo";
              return (
                <li
                  key={n.id}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2 py-[7px] transition-colors duration-300",
                    state === "run" && "bg-white/[0.05]",
                    state === "todo" && "opacity-35",
                  )}
                >
                  <NodeGlyph
                    icon={n.icon}
                    size="sm"
                    className="border-white/10 bg-white/[0.03]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] text-white/85">
                      {n.label}
                    </p>
                    <p className="truncate font-mono text-[10.5px] text-white/40">
                      {state === "ok"
                        ? n.out
                        : state === "run"
                          ? "running"
                          : "queued"}
                    </p>
                  </div>
                  {state === "ok" ? (
                    <span className="font-mono text-[10.5px] text-white/40">
                      {formatMs(n.ms)}
                    </span>
                  ) : state === "run" ? (
                    <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-[var(--lp-ember)] border-t-transparent" />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
};

const MobileFlow = ({ step }: { step: number }) => {
  const done = step >= NODES.length;
  return (
    <div className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium text-white/90">Dentist outreach</p>
        <span
          className={cn(
            "rounded-md px-2 py-0.5 font-mono text-[10px]",
            done
              ? "bg-[oklch(0.86_0.19_135/0.15)] text-[var(--lp-live)]"
              : "bg-[oklch(0.74_0.17_52/0.15)] text-[var(--lp-ember)]",
          )}
        >
          {done ? "SUCCESS" : "RUNNING"}
        </span>
      </div>
      <ol className="relative space-y-1.5 before:absolute before:top-4 before:bottom-4 before:left-[19px] before:w-px before:bg-white/10">
        {NODES.map((n, i) => {
          const state = i < step ? "ok" : i === step && !done ? "run" : "todo";
          return (
            <li
              key={n.id}
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-1.5 py-1.5 transition-all duration-300",
                state === "run" && "bg-white/[0.05]",
                state === "todo" && "opacity-40",
              )}
            >
              <NodeGlyph
                icon={n.icon}
                className={cn(
                  "relative z-10 bg-[oklch(0.18_0.006_265)]",
                  state === "run" &&
                    "border-[oklch(0.86_0.14_85/0.8)] shadow-[0_0_18px_oklch(0.74_0.17_52/0.6)]",
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] text-white/90">{n.label}</p>
                <p className="truncate font-mono text-[10.5px] text-white/45">
                  {state === "ok" ? n.out : n.sub}
                </p>
              </div>
              {state === "ok" && (
                <CheckIcon
                  className="size-3.5 text-[var(--lp-live)]"
                  strokeWidth={3}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export function HeroCanvas() {
  const step = useRunCycle();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / STAGE_W));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      role="img"
      aria-label="A workflow running: find dentists on Google Maps, audit each website, write and send a pitch, then follow up after three days."
    >
      <div
        ref={wrapRef}
        className="hidden sm:block"
        style={{ height: STAGE_H * scale }}
      >
        <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
          <Stage step={step} />
        </div>
      </div>
      <div className="sm:hidden">
        <MobileFlow step={step} />
      </div>
    </div>
  );
}
