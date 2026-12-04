import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

/** Pro status decided on the server: PRO_EMAILS list first, then Polar. */
export const useHasActiveSubscription = () => {
  const trpc = useTRPC();
  const { data, isLoading, ...rest } = useQuery(
    trpc.subscriptions.status.queryOptions(),
  );

  return {
    hasActiveSubscription: data?.isPro ?? false,
    source: data?.source,
    isLoading,
    ...rest,
  };
};
