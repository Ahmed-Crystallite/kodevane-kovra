import type { NodeExecutor } from "@/features/executions/types";
import { withNodeStatus } from "../lib/runtime";

/** Schedule and webhook triggers just pass their initial data through. */
export const passThroughTriggerExecutor: NodeExecutor = async ({
  nodeId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () =>
    step.run(`trigger-${nodeId}`, async () => context),
  );
};
