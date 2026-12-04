import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ExecutionView } from "@/features/executions/components/execution";
import {
  ExecutionsError,
  ExecutionsLoading,
} from "@/features/executions/components/executions";
import { prefetchExecution } from "@/features/executions/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/db";
import { HydrateClient } from "@/trpc/server";

interface PageProps {
  params: Promise<{
    executionId: string;
  }>;
}

const Page = async ({ params }: PageProps) => {
  const session = await requireAuth();

  const { executionId } = await params;

  // Deleted, or not yours: show a 404 instead of crashing the prefetch
  const exists = await prisma.execution.findFirst({
    where: { id: executionId, workflow: { userId: session.user.id } },
    select: { id: true },
  });
  if (!exists) {
    notFound();
  }

  prefetchExecution(executionId);

  return (
    <div className="h-full px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto w-full max-w-3xl flex flex-col gap-y-6 h-full">
        <HydrateClient>
          <ErrorBoundary fallback={<ExecutionsError />}>
            <Suspense fallback={<ExecutionsLoading />}>
              <ExecutionView executionId={executionId} />
            </Suspense>
          </ErrorBoundary>
        </HydrateClient>
      </div>
    </div>
  );
};

export default Page;
