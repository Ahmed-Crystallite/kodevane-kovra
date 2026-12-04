"use client";

import {
  CheckIcon,
  ExternalLinkIcon,
  InboxIcon,
  Loader2Icon,
  ShieldCheckIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  EmptyView,
  EntityContainer,
  EntityHeader,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import { TimeAgo } from "@/components/time";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useApprovals, useDecideApproval } from "../hooks/use-approvals";

type Tab = "PENDING" | "DONE";

const STATUS_STYLE: Record<string, string> = {
  APPROVED: "bg-success/12 text-success",
  REJECTED: "bg-destructive/12 text-destructive",
  EXPIRED: "bg-muted text-muted-foreground",
};

const STATUS_LABEL: Record<string, string> = {
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRED: "Timed out",
};

type ApprovalItem = NonNullable<
  ReturnType<typeof useApprovals>["data"]
>[number];

const Details = ({ text }: { text: string }) => {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 420 || text.split("\n").length > 8;
  return (
    <div className="mt-3">
      <pre
        className={cn(
          "whitespace-pre-wrap break-words rounded-lg border bg-background/50 p-3 font-sans text-[13px] leading-relaxed text-foreground/85",
          long && !expanded && "max-h-40 overflow-hidden",
        )}
      >
        {text}
      </pre>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          {expanded ? "Show less" : "Show all"}
        </button>
      )}
    </div>
  );
};

const ApprovalCard = ({ approval }: { approval: ApprovalItem }) => {
  const [note, setNote] = useState("");
  const decide = useDecideApproval();
  const pending = approval.status === "PENDING";
  const busy = decide.isPending;

  const answer = (decision: "approved" | "rejected") =>
    decide.mutate({ id: approval.id, decision, note: note || undefined });

  return (
    <li className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="text-sm font-medium leading-snug">{approval.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <Link
              href={`/workflows/${approval.workflow.id}`}
              className="hover:text-foreground hover:underline"
            >
              {approval.workflow.name}
            </Link>
            {" · "}
            <TimeAgo date={approval.createdAt} />
          </p>
        </div>
        {!pending && (
          <span
            className={cn(
              "shrink-0 rounded-md px-2 py-0.5 text-xs font-medium",
              STATUS_STYLE[approval.status],
            )}
          >
            {STATUS_LABEL[approval.status]}
          </span>
        )}
      </div>

      {approval.details && <Details text={approval.details} />}

      {approval.link && (
        <a
          href={approval.link}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex max-w-full items-center gap-1.5 truncate text-sm text-primary hover:underline"
        >
          <ExternalLinkIcon className="size-3.5 shrink-0" />
          <span className="truncate">{approval.link}</span>
        </a>
      )}

      {pending ? (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note for the workflow (optional)"
            className="h-9 sm:flex-1"
            disabled={busy}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-9 flex-1 sm:flex-none"
              disabled={busy}
              onClick={() => answer("rejected")}
            >
              <XIcon className="size-3.5" />
              Reject
            </Button>
            <Button
              size="sm"
              className="h-9 flex-1 sm:flex-none"
              disabled={busy}
              onClick={() => answer("approved")}
            >
              {busy ? (
                <Loader2Icon className="size-3.5 animate-spin" />
              ) : (
                <CheckIcon className="size-3.5" />
              )}
              Approve
            </Button>
          </div>
        </div>
      ) : (
        approval.note && (
          <p className="mt-3 text-xs text-muted-foreground">
            Note: <span className="text-foreground/80">{approval.note}</span>
          </p>
        )
      )}
    </li>
  );
};

export const ApprovalsView = () => {
  const [tab, setTab] = useState<Tab>("PENDING");
  const { data, isLoading, isError } = useApprovals(tab);

  return (
    <EntityContainer
      header={
        <EntityHeader
          title="Approvals"
          description="Workflows paused at a “Wait for approval” step. Your answer sends them down the approved or rejected path."
        />
      }
      search={
        <div className="inline-flex rounded-lg border bg-card p-0.5">
          {(
            [
              ["PENDING", "Waiting"],
              ["DONE", "Answered"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm transition-colors",
                tab === value
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {isLoading ? (
        <LoadingView message="Loading approvals..." />
      ) : isError ? (
        <ErrorView message="Couldn't load approvals" />
      ) : !data?.length ? (
        <EmptyView
          icon={tab === "PENDING" ? ShieldCheckIcon : InboxIcon}
          title={
            tab === "PENDING" ? "Nothing waiting on you" : "No answers yet"
          }
          message={
            tab === "PENDING"
              ? "Add a “Wait for approval” step before anything you want to check first, like sending a demo to a client."
              : "Requests you approve or reject show up here."
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((approval) => (
            <ApprovalCard key={approval.id} approval={approval} />
          ))}
        </ul>
      )}
    </EntityContainer>
  );
};
