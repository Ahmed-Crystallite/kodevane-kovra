"use client";

import { useAtomValue } from "jotai";
import { Loader2Icon, PlayIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useExecuteWorkflow,
  useUpdateWorkflow,
} from "@/features/workflows/hooks/use-workflows";
import { editorAtom } from "../store/atoms";

export const ExecuteWorkflowButton = ({
  workflowId,
}: {
  workflowId: string;
}) => {
  const editor = useAtomValue(editorAtom);
  const saveWorkflow = useUpdateWorkflow({ silent: true });
  const executeWorkflow = useExecuteWorkflow();

  const isBusy = saveWorkflow.isPending || executeWorkflow.isPending;

  // Run what is on the canvas, not the last saved copy.
  const handleExecute = async () => {
    if (editor) {
      try {
        await saveWorkflow.mutateAsync({
          id: workflowId,
          nodes: editor.getNodes(),
          edges: editor.getEdges(),
        });
      } catch {
        return;
      }
    }
    executeWorkflow.mutate({ id: workflowId });
  };

  return (
    <Button
      size="lg"
      onClick={handleExecute}
      disabled={isBusy}
      className="h-10 whitespace-nowrap rounded-full px-5 shadow-[0_10px_30px_-10px_var(--primary)]"
    >
      {isBusy ? (
        <Loader2Icon className="size-4 animate-spin" />
      ) : (
        <PlayIcon className="size-4 fill-current" />
      )}
      {saveWorkflow.isPending ? "Saving…" : "Run workflow"}
    </Button>
  );
};
