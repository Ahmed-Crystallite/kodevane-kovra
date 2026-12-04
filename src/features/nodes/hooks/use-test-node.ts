import { useMutation, useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export const useTestNode = () => {
  const trpc = useTRPC();
  return useMutation(trpc.nodes.test.mutationOptions());
};

export const useLatestRunOutput = (workflowId: string, enabled: boolean) => {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.executions.getLatestOutput.queryOptions({ workflowId }),
    enabled,
  });
};
