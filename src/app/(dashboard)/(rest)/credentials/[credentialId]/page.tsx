import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { CredentialView } from "@/features/credentials/components/credential";
import {
  CredentialsError,
  CredentialsLoading,
} from "@/features/credentials/components/credentials";
import { prefetchCredential } from "@/features/credentials/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/db";
import { HydrateClient } from "@/trpc/server";

interface PageProps {
  params: Promise<{
    credentialId: string;
  }>;
}

const Page = async ({ params }: PageProps) => {
  const session = await requireAuth();

  const { credentialId } = await params;

  // Deleted, or not yours: show a 404 instead of crashing the prefetch
  const exists = await prisma.credential.findFirst({
    where: { id: credentialId, userId: session.user.id },
    select: { id: true },
  });
  if (!exists) {
    notFound();
  }

  prefetchCredential(credentialId);

  return (
    <div className="h-full px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto w-full max-w-3xl flex flex-col gap-y-6 h-full">
        <HydrateClient>
          <ErrorBoundary fallback={<CredentialsError />}>
            <Suspense fallback={<CredentialsLoading />}>
              <CredentialView credentialId={credentialId} />
            </Suspense>
          </ErrorBoundary>
        </HydrateClient>
      </div>
    </div>
  );
};

export default Page;
