import type { NodeExecutor } from "@/features/executions/types";
import prisma from "@/lib/db";
import {
  BRANCH_KEY,
  fail,
  requireVariableName,
  withNodeStatus,
} from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type ApprovalData = {
  variableName?: string;
  title?: string;
  details?: string;
  link?: string;
  timeout?: string;
};

export const APPROVAL_EVENT = "workflows/approval.decided";

/** Pauses the run until you approve or reject it on the Approvals page. */
export const approvalExecutor: NodeExecutor<ApprovalData> = async ({
  data,
  nodeId,
  workflowId,
  runId,
  context,
  step,
  publish,
}) => {
  const variableName = requireVariableName("Approval", data.variableName);
  if (!data.title?.trim()) fail("Approval", "Title is required");

  const approval = await withNodeStatus(publish, nodeId, () =>
    step.run(`approval-create-${nodeId}`, async () => {
      if (!workflowId || !runId) {
        // Single-step test: nothing to wait for
        return null;
      }
      return prisma.approval.create({
        data: {
          workflowId,
          nodeId,
          inngestEventId: runId,
          title: renderTemplate(data.title, context).slice(0, 300),
          details:
            renderTemplate(data.details, context).slice(0, 20_000) || null,
          link: renderTemplate(data.link, context).trim() || null,
        },
        select: { id: true },
      });
    }),
  );

  if (!approval) {
    return {
      ...context,
      [variableName]: { decision: "approved", note: "test run" },
      [BRANCH_KEY]: "approved",
    };
  }

  const event = await step.waitForEvent(`approval-wait-${nodeId}`, {
    event: APPROVAL_EVENT,
    timeout: data.timeout || "7d",
    if: `async.data.approvalId == "${approval.id}"`,
  });

  const decision = (event?.data?.decision as string | undefined) ?? "expired";
  const note = (event?.data?.note as string | undefined) ?? "";

  if (!event) {
    await step.run(`approval-expire-${nodeId}`, () =>
      prisma.approval.update({
        where: { id: approval.id },
        data: { status: "EXPIRED" },
      }),
    );
  }

  return {
    ...context,
    [variableName]: { decision, note },
    [BRANCH_KEY]: decision === "approved" ? "approved" : "rejected",
  };
};
