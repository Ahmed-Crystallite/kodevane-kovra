import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { useExecutionsParams } from "./use-executions-params";

/**
 * Hook to fetch all executions using suspense
 */
export const useSuspenseExecutions = () => {
  const trpc = useTRPC();
  const [params] = useExecutionsParams();

  return useSuspenseQuery(trpc.executions.getMany.queryOptions(params));
};

/**
 * Hook to fetch a single execution using suspense
 */
export const useSuspenseExecution = (id: string) => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.executions.getOne.queryOptions({ id }));
};

/**
 * Hook to run a past execution again with the same trigger input
 */
export const useRetryExecution = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return useMutation(
    trpc.executions.retry.mutationOptions({
      onSuccess: () => {
        toast.success("Run started again with the same input", {
          description: "It will appear at the top of Executions in a moment.",
        });
        setTimeout(() => {
          queryClient.invalidateQueries(trpc.executions.getMany.queryFilter());
        }, 1500);
      },
      onError: (error) => {
        toast.error(`Retry failed: ${error.message}`);
      },
    }),
  );
};
