import type { NodeExecutor } from "@/features/executions/types";
import { fail, withNodeStatus } from "../lib/runtime";

type WaitData = {
  amount?: number | string;
  unit?: "s" | "m" | "h" | "d";
};

export const waitExecutor: NodeExecutor<WaitData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  const amount = Number(data.amount);
  const unit = data.unit ?? "m";

  if (!Number.isFinite(amount) || amount <= 0) {
    return fail("Wait", "Duration must be a positive number");
  }

  return withNodeStatus(publish, nodeId, async () => {
    await step.sleep(`wait-${nodeId}`, `${Math.round(amount)}${unit}`);
    return context;
  });
};
