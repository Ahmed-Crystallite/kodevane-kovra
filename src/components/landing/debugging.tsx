"use client";

import {
  CheckIcon,
  FlaskConicalIcon,
  GitForkIcon,
  ListTreeIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ICONS, type NodeIcon } from "./catalogue";
import { NodeGlyph } from "./node-glyph";
import { Accent, Container, SectionHeading } from "./section";

interface LogStep {
  node: string;
  icon: NodeIcon;
  ms: number;
  status: "ok" | "failed";
  branch?: string;
  input: string;
  output: string;
}

const RUN: LogStep[] = [
  {
    node: "Schedule",
    icon: ICONS.schedule,
    ms: 4,
    status: "ok",
    input: "{}",
    output: `{
  "firedAt": "2026-12-03T09:00:00-06:00",
  "timezone": "America/Chicago"
}`,
  },
  {
    node: "Google Maps",
    icon: ICONS.maps,
    ms: 1240,
    status: "ok",
    input: `{
  "query": "dentists in Austin"
}`,
    output: `{
  "count": 20,
  "places": [
    {
      "name": "Riverside Dental Studio",
      "hasWebsite": true,
      "rating": 4.6
    },
    ...
  ]
}`,
  },
  {
    node: "Website audit",
    icon: ICONS.audit,
    ms: 2810,
    status: "ok",
    input: `{
  "url": "{{loop.item.website}}"
}`,
    output: `{
  "score": 64,
  "issues": [
    "No HTTPS (browsers mark it 'Not secure')",
    "Not mobile-friendly (no viewport tag)",
    "Footer says © 2019 (looks unmaintained)"
  ]
}`,
  },
  {
    node: "If",
    icon: ICONS.ifNode,
    ms: 1,
    status: "ok",
    branch: "true",
    input: `{
  "value": "{{loop.item.hasWebsite}}",
  "condition": "is true"
}`,
    output: `{
  "result": true
}`,
  },
  {
    node: "Claude",
    icon: ICONS.anthropic,
    ms: 4120,
    status: "ok",
    input: `{
  "prompt": "Write a short email to {{loop.item.name}}.
Problems found: {{audit.summary}}"
}`,
    output: `{
  "text": "Hi,\\n\\nI came across your practice while
looking at dentists in Austin. Your site loads
without HTTPS, so Chrome labels it..."
}`,
  },
  {
    node: "Gmail",
    icon: ICONS.gmail,
    ms: 380,
    status: "failed",
    input: `{
  "action": "send",
  "subject": "Chrome shows your site as \\"Not secure\\"",
  "body": "{{claude.text}}"
}`,
    output: `Gmail: 535 Username and Password not accepted

Gmail rejected the login. Use an App Password (Google Account → Security → App passwords), not your normal password. Then run it again.`,
  },
];

const POINTS = [
  {
    icon: ListTreeIcon,
    title: "A log for every run",
    body: "Each step records its input, its output and how long it took.",
  },
  {
    icon: FlaskConicalIcon,
    title: "Test one step",
    body: "Run a single node with sample data before you wire up the rest.",
  },
  {
    icon: RotateCcwIcon,
    title: "Re-run a failed run",
    body: "Fix the step that broke, then run the same run again.",
  },
  {
    icon: GitForkIcon,
    title: "See the branch taken",
    body: "Every If shows whether that run went true or false.",
  },
];

const formatMs = (ms: number) =>
  ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

function RunLog() {
  const [selected, setSelected] = useState(RUN.length - 1);
  const [tab, setTab] = useState<"input" | "output">("output");
  const step = RUN[selected];
  const failed = step.status === "failed";
  const panelId = "landing-runlog-panel";

  return (
    <div className="lp-glass overflow-hidden rounded-3xl [&_.border-b]:border-white/[0.06] [&_.border-r]:border-white/[0.06]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">Dentist outreach</p>
          <p className="font-mono text-xs text-muted-foreground">
            <span className="text-destructive">Failed</span> at Gmail · 9:00:08
          </p>
        </div>
        <div aria-hidden className="flex gap-2 text-xs">
          <span className="flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-muted-foreground">
            <FlaskConicalIcon className="size-3.5" />
            Test step
          </span>
          <span className="flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 font-semibold text-primary-foreground">
            <RotateCcwIcon className="size-3.5" />
            Run again
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <ul
          aria-label="Steps in this run"
          className="border-b p-2 md:border-r md:border-b-0"
        >
          {RUN.map((s, i) => (
            <li key={s.node + s.ms}>
              <button
                type="button"
                aria-pressed={i === selected}
                aria-controls={panelId}
                onClick={() => setSelected(i)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  i === selected
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <NodeGlyph icon={s.icon} size="sm" />
                <span className="min-w-0 flex-1 truncate">{s.node}</span>
                {s.branch ? (
                  <span className="rounded border border-success/40 px-1 font-mono text-[10px] text-success">
                    {s.branch}
                  </span>
                ) : null}
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatMs(s.ms)}
                </span>
                {s.status === "ok" ? (
                  <CheckIcon
                    aria-label="succeeded"
                    className="size-3.5 text-success"
                    strokeWidth={3}
                  />
                ) : (
                  <XIcon
                    aria-label="failed"
                    className="size-3.5 text-destructive"
                    strokeWidth={3}
                  />
                )}
              </button>
            </li>
          ))}
        </ul>

        <div id={panelId} className="min-w-0">
          <div
            role="tablist"
            aria-label="Step data"
            className="flex gap-1 border-b px-3 pt-2"
          >
            {(["input", "output"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "-mb-px border-b-2 px-2.5 pb-2 text-xs capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  tab === t
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t === "output" && failed ? "error" : t}
              </button>
            ))}
          </div>
          <pre
            role="tabpanel"
            className={cn(
              "h-64 overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed",
              tab === "output" && failed
                ? "text-destructive"
                : "text-muted-foreground",
            )}
          >
            {tab === "input" ? step.input : step.output}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function Debugging() {
  return (
    <section
      id="runs"
      aria-labelledby="debugging-title"
      className="relative scroll-mt-20 py-28 sm:py-36"
    >
      <div
        aria-hidden
        className="absolute top-1/4 right-0 -z-10 h-[560px] w-[560px] rounded-full bg-[oklch(0.62_0.2_20/0.07)] blur-[140px]"
      />
      <Container className="grid items-center gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <SectionHeading
            id="debugging-title"
            index="04"
            eyebrow="Every run"
            title={
              <>
                When it breaks, <Accent>you see why.</Accent>
              </>
            }
          >
            Each run keeps the input and output of every step. Fix the one that
            failed, test it alone, and run the whole thing again.
          </SectionHeading>
          <ul className="mt-12 space-y-7">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                  <p.icon
                    aria-hidden
                    className="size-4 text-[var(--lp-ember)]"
                  />
                </span>
                <div>
                  <h3 className="font-medium text-white">{p.title}</h3>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-white/50">
                    {p.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <RunLog />
          <p className="mt-4 text-center font-mono text-[11px] tracking-wide text-white/35 uppercase">
            Click a step · it's interactive
          </p>
        </div>
      </Container>
    </section>
  );
}
