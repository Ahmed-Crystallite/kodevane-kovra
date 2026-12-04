import type { Realtime } from "@inngest/realtime";
import { TRPCError } from "@trpc/server";
import z from "zod";
import { getExecutor } from "@/features/executions/lib/executor-registry";
import type { StepTools, WorkflowContext } from "@/features/executions/types";
import { NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { BRANCH_KEY } from "../lib/runtime";

/** Step tools that just run things inline: a test run has no Inngest state. */
const inlineStep = {
  run: async (
    _id: string,
    fn: (...args: unknown[]) => unknown,
    ...args: unknown[]
  ) => fn(...args),
  // A test should not actually wait
  sleep: async () => undefined,
  sleepUntil: async () => undefined,
  ai: {
    wrap: async (
      _id: string,
      fn: (...args: unknown[]) => unknown,
      ...args: unknown[]
    ) => fn(...args),
  },
} as unknown as StepTools;

const noopPublish = (async () => undefined) as unknown as Realtime.PublishFn;

const NOT_TESTABLE = new Set<string>([NodeType.INITIAL]);

export const nodesRouter = createTRPCRouter({
  test: protectedProcedure
    .input(
      z.object({
        workflowId: z.string(),
        nodeId: z.string(),
        type: z.enum(NodeType),
        data: z.record(z.string(), z.any()),
        input: z.record(z.string(), z.any()).default({}),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await prisma.workflow.findUniqueOrThrow({
        where: { id: input.workflowId, userId: ctx.auth.user.id },
        select: { id: true },
      });

      if (NOT_TESTABLE.has(input.type)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This step can't be tested",
        });
      }

      const startedAt = Date.now();
      try {
        const before = input.input as WorkflowContext;
        const result = await getExecutor(input.type)({
          data: input.data,
          nodeId: input.nodeId,
          userId: ctx.auth.user.id,
          context: before,
          step: inlineStep,
          publish: noopPublish,
        });

        const output: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(result)) {
          if (key === BRANCH_KEY) continue;
          if (JSON.stringify(before[key]) !== JSON.stringify(value))
            output[key] = value;
        }

        return {
          ok: true as const,
          output,
          branch:
            typeof result[BRANCH_KEY] === "string"
              ? (result[BRANCH_KEY] as string)
              : null,
          durationMs: Date.now() - startedAt,
        };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error ? error.message : String(error),
          durationMs: Date.now() - startedAt,
        };
      }
    }),
});
