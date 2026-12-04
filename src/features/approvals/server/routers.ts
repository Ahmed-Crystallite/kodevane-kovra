import z from "zod";
import { APPROVAL_EVENT } from "@/features/nodes/executors/approval";
import { inngest } from "@/inngest/client";
import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const approvalsRouter = createTRPCRouter({
  getMany: protectedProcedure
    .input(z.object({ status: z.enum(["PENDING", "DONE"]) }))
    .query(({ ctx, input }) =>
      prisma.approval.findMany({
        where: {
          workflow: { userId: ctx.auth.user.id },
          status: input.status === "PENDING" ? "PENDING" : { not: "PENDING" },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { workflow: { select: { id: true, name: true } } },
      }),
    ),
  pendingCount: protectedProcedure.query(({ ctx }) =>
    prisma.approval.count({
      where: { workflow: { userId: ctx.auth.user.id }, status: "PENDING" },
    }),
  ),
  decide: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        decision: z.enum(["approved", "rejected"]),
        note: z.string().max(2000).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const approval = await prisma.approval.findFirst({
        where: { id: input.id, workflow: { userId: ctx.auth.user.id } },
      });
      if (!approval) throw new Error("Approval not found");
      if (approval.status !== "PENDING") {
        throw new Error("This request was already answered");
      }
      // Claim it first so a double click can't send two events
      const { count } = await prisma.approval.updateMany({
        where: { id: approval.id, status: "PENDING" },
        data: {
          status: input.decision === "approved" ? "APPROVED" : "REJECTED",
          note: input.note?.trim() || null,
          decidedAt: new Date(),
        },
      });
      if (count === 0) throw new Error("This request was already answered");

      await inngest.send({
        name: APPROVAL_EVENT,
        data: {
          approvalId: approval.id,
          decision: input.decision,
          note: input.note?.trim() ?? "",
        },
      });
      return { id: approval.id };
    }),
});
