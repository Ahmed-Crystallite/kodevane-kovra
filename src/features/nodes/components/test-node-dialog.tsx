"use client";

import { useReactFlow } from "@xyflow/react";
import {
  AlertOctagonIcon,
  CheckCircle2Icon,
  GitForkIcon,
  HistoryIcon,
  Loader2Icon,
  PlayIcon,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { NodeType } from "@/generated/prisma";
import { useLatestRunOutput, useTestNode } from "../hooks/use-test-node";

interface TestNodeDialogProps {
  nodeId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Runs one step on its own with input data you choose, using the step's current (unsaved) settings. */
export const TestNodeDialog = ({
  nodeId,
  name,
  open,
  onOpenChange,
}: TestNodeDialogProps) => {
  const params = useParams();
  const workflowId = params.workflowId as string;
  const { getNode } = useReactFlow();
  const testNode = useTestNode();
  const latest = useLatestRunOutput(workflowId, open);

  const [input, setInput] = useState("{}");
  const [inputError, setInputError] = useState<string | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when the dialog opens
  useEffect(() => {
    if (open) {
      testNode.reset();
      setInputError(null);
    }
  }, [open]);

  const loadLatest = () => {
    if (latest.data?.output) {
      setInput(JSON.stringify(latest.data.output, null, 2));
      setInputError(null);
    }
  };

  const run = () => {
    const node = getNode(nodeId);
    if (!node?.type) return;

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(input || "{}");
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        throw new Error("Input must be a JSON object");
      }
    } catch (error) {
      setInputError(error instanceof Error ? error.message : "Invalid JSON");
      return;
    }
    setInputError(null);

    testNode.mutate({
      workflowId,
      nodeId,
      type: node.type as NodeType,
      data: (node.data ?? {}) as Record<string, unknown>,
      input: parsed,
    });
  };

  const result = testNode.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Test “{name}”</DialogTitle>
          <DialogDescription>
            Runs only this step, with its current settings. It really runs:
            messages get sent and rows get written.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`test-input-${nodeId}`}>Input data</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 text-xs text-muted-foreground"
                onClick={loadLatest}
                disabled={!latest.data?.output}
                title={latest.data ? undefined : "No successful run yet"}
              >
                <HistoryIcon className="size-3.5" />
                Use last run
              </Button>
            </div>
            <Textarea
              id={`test-input-${nodeId}`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              className="h-64 resize-none font-mono text-xs leading-relaxed"
            />
            {inputError ? (
              <p className="text-xs text-destructive">{inputError}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                What earlier steps would have produced, e.g.{" "}
                {'{"webhook": {"body": {}}}'}
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-2">
            <Label>Result</Label>
            <div className="h-64 overflow-auto rounded-md border bg-background/60">
              {testNode.isPending ? (
                <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2Icon className="size-4 animate-spin" />
                  Running…
                </div>
              ) : !result ? (
                <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted-foreground">
                  Run the step to see what it returns.
                </div>
              ) : result.ok ? (
                <div className="p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-success">
                      <CheckCircle2Icon className="size-3.5" /> Succeeded
                    </span>
                    <span className="text-muted-foreground">
                      {result.durationMs} ms
                    </span>
                    {result.branch && (
                      <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                        <GitForkIcon className="size-3" /> {result.branch}{" "}
                        branch
                      </span>
                    )}
                  </div>
                  <pre className="font-mono text-xs leading-relaxed text-foreground/85">
                    {Object.keys(result.output).length
                      ? JSON.stringify(result.output, null, 2)
                      : "No new data (this step passes its input through)."}
                  </pre>
                </div>
              ) : (
                <div className="flex gap-2 p-3 text-sm">
                  <AlertOctagonIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <p className="break-words font-mono text-xs text-foreground/90">
                    {result.error}
                  </p>
                </div>
              )}
            </div>
            {testNode.error && (
              <p className="text-xs text-destructive">
                {testNode.error.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={run} disabled={testNode.isPending}>
            {testNode.isPending ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <PlayIcon className="size-4" />
            )}
            Run step
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
