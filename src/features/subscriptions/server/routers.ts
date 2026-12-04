import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { getProAccess } from "./access";

export const subscriptionsRouter = createTRPCRouter({
  status: protectedProcedure.query(({ ctx }) => getProAccess(ctx.auth.user)),
});
