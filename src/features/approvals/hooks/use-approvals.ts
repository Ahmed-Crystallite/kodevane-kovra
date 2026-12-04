import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";

export const useApprovals = (status: "PENDING" | "DONE") => {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.approvals.getMany.queryOptions({ status }),
    refetchInterval: status === "PENDING" ? 15_000 : false,
  });
};

export const usePendingApprovalCount = () => {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.approvals.pendingCount.queryOptions(),
    refetchInterval: 30_000,
  });
};

export const useDecideApproval = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return useMutation(
    trpc.approvals.decide.mutationOptions({
      onSuccess: (_data, variables) => {
        toast.success(
          variables.decision === "approved"
            ? "Approved. The workflow carries on."
            : "Rejected. The workflow takes the rejected path.",
        );
        queryClient.invalidateQueries(trpc.approvals.getMany.pathFilter());
        queryClient.invalidateQueries(trpc.approvals.pendingCount.pathFilter());
      },
      onError: (error) => toast.error(error.message),
    }),
  );
};
