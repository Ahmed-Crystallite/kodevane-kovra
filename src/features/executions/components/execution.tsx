"use client";

import {
  AlertOctagonIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  CircleDashedIcon,
  CopyIcon,
  GitForkIcon,
  Loader2Icon,
  RotateCcwIcon,
  XCircleIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LocalTime, TimeAgo } from "@/components/time";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  useRetryExecution,
  useSuspenseExecution,
} from "@/features/executions/hooks/use-executions";
import { getNodeMeta } from "@/features/nodes/node-meta";
import type { ExecutionStepLog } from "@/inngest/functions";
import { cn } from "@/lib/utils";
import {
  ExecutionStatusBadge,
  ExecutionStatusIcon,
  formatDuration,
} from "./execution-status";

const MetaItem = ({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={cn("min-w-0 px-4 py-3", className)}>
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="mt-1 truncate text-sm">{children}</dd>
  </div>
);

const CopyButton = ({ value }: { value: string }) => {
  const [copied, setCopied] = useState(false);

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-7 gap-1.5 text-xs text-muted-foreground"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? (
        <CheckIcon className="size-3.5" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
};

const StepRow = ({
  step,
  index,
}: {
  step: ExecutionStepLog;
  index: number;
}) => {
  const [open, setOpen] = useState(step.status === "error");
  const meta = getNodeMeta(step.type);
  const Icon = meta.icon;
  const hasOutput = !!step.output && Object.keys(step.output).length > 0;
  const expandable = hasOutput || !!step.error;
  const output = hasOutput ? JSON.stringify(step.output, null, 2) : "";

  return (
    <li className={cn(step.status === "skipped" && "opacity-55")}>
      <button
        type="button"
        disabled={!expandable}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors enabled:hover:bg-accent/40"
      >
        <span className="w-4 shrink-0 text-right font-mono text-[11px] text-muted-foreground">
          {index + 1}
        </span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-background/60">
          {typeof Icon === "string" ? (
            <Image src={Icon} alt="" width={14} height={14} />
          ) : (
            <Icon className="size-3.5 text-foreground/80" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {meta.label}
          </span>
          {step.status === "skipped" && (
            <span className="block text-xs text-muted-foreground">
              Skipped: not on the path this run took
            </span>
          )}
          {step.status === "error" && step.error && (
            <span className="block truncate text-xs text-destructive">
              {step.error}
            </span>
          )}
        </span>
        {typeof step.iteration === "number" && (
          <span
            className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
            title="Loop item"
          >
            item {step.iteration + 1}
          </span>
        )}
        {step.branch && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
            <GitForkIcon className="size-3" /> {step.branch}
          </span>
        )}
        {step.status === "success" && (
          <CheckCircle2Icon className="size-4 shrink-0 text-success" />
        )}
        {step.status === "error" && (
          <XCircleIcon className="size-4 shrink-0 text-destructive" />
        )}
        {step.status === "skipped" && (
          <CircleDashedIcon className="size-4 shrink-0 text-muted-foreground" />
        )}
        {expandable && (
          <ChevronDownIcon
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        )}
      </button>
      {open && expandable && (
        <div className="border-t bg-background/40">
          {hasOutput ? (
            <>
              <div className="flex items-center justify-between px-4 pt-2">
                <span className="text-xs text-muted-foreground">Output</span>
                <CopyButton value={output} />
              </div>
              <pre className="max-h-72 overflow-auto px-4 pb-3 font-mono text-xs leading-relaxed text-foreground/85">
                {output}
              </pre>
            </>
          ) : (
            <p className="px-4 py-3 font-mono text-xs text-destructive">
              {step.error}
            </p>
          )}
        </div>
      )}
    </li>
  );
};

export const ExecutionView = ({ executionId }: { executionId: string }) => {
  const { data: execution } = useSuspenseExecution(executionId);
  const [showStackTrace, setShowStackTrace] = useState(false);
  const retry = useRetryExecution();
  const steps = (execution.steps ?? []) as unknown as ExecutionStepLog[];

  const duration = formatDuration(execution.startedAt, execution.completedAt);
  const output = execution.output
    ? JSON.stringify(execution.output, null, 2)
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <ExecutionStatusIcon status={execution.status} className="size-11" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight">
                {execution.workflow.name}
              </h1>
              <ExecutionStatusBadge status={execution.status} />
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Started <TimeAgo date={execution.startedAt} />
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {execution.status !== "RUNNING" && (
            <Button
              variant="outline"
              size="sm"
              className="whitespace-nowrap"
              disabled={retry.isPending}
              onClick={() => retry.mutate({ id: execution.id })}
              title="Start a new run with the same trigger input"
            >
              {retry.isPending ? (
                <Loader2Icon className="size-3.5 animate-spin" />
              ) : (
                <RotateCcwIcon className="size-3.5" />
              )}
              Run again
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            asChild
            className="whitespace-nowrap"
          >
            <Link prefetch href={`/workflows/${execution.workflowId}`}>
              Open workflow
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
        <MetaItem label="Started">
          {<LocalTime date={execution.startedAt} />}
        </MetaItem>
        <MetaItem label="Completed">
          {execution.completedAt ? (
            <LocalTime date={execution.completedAt} />
          ) : (
            "—"
          )}
        </MetaItem>
        <MetaItem label="Duration">{duration ?? "—"}</MetaItem>
        <MetaItem label="Event ID">
          <span className="font-mono text-xs" title={execution.inngestEventId}>
            {execution.inngestEventId}
          </span>
        </MetaItem>
      </dl>

      {execution.error && (
        <section className="overflow-hidden rounded-xl border border-destructive/30 bg-destructive/5">
          <div className="flex items-start gap-3 p-4">
            <AlertOctagonIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-destructive">
                This run failed
              </p>
              <p className="mt-1 break-words font-mono text-sm text-foreground/90">
                {execution.error}
              </p>
            </div>
          </div>
          {execution.errorStack && (
            <Collapsible open={showStackTrace} onOpenChange={setShowStackTrace}>
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center gap-1.5 border-t border-destructive/20 px-4 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ChevronDownIcon
                    className={cn(
                      "size-3.5 transition-transform",
                      showStackTrace && "rotate-180",
                    )}
                  />
                  {showStackTrace ? "Hide stack trace" : "Show stack trace"}
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <pre className="max-h-80 overflow-auto border-t border-destructive/20 bg-background/60 p-4 font-mono text-xs leading-relaxed text-muted-foreground">
                  {execution.errorStack}
                </pre>
              </CollapsibleContent>
            </Collapsible>
          )}
        </section>
      )}

      {steps.length > 0 && (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <h2 className="text-sm font-medium">Steps</h2>
            <span className="text-xs text-muted-foreground">
              {steps.filter((s) => s.status === "success").length} of{" "}
              {steps.length} ran
            </span>
          </div>
          <ol className="divide-y">
            {steps.map((step, index) => (
              <StepRow
                key={`${step.nodeId}-${step.iteration ?? "x"}-${index}`}
                step={step}
                index={index}
              />
            ))}
          </ol>
        </section>
      )}

      {output && (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <h2 className="text-sm font-medium">Final data</h2>
            <CopyButton value={output} />
          </div>
          <pre className="max-h-[480px] overflow-auto p-4 font-mono text-xs leading-relaxed text-foreground/85">
            {output}
          </pre>
        </section>
      )}
    </div>
  );
};
