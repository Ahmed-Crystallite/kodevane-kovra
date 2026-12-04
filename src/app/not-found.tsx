import { ArrowLeftIcon, SearchXIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border bg-card">
        <SearchXIcon className="size-5 text-muted-foreground" />
      </div>
      <div>
        <h1 className="text-lg font-semibold">Not found</h1>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          This page doesn&apos;t exist, or what it pointed to was deleted.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/workflows">
          <ArrowLeftIcon className="size-4" />
          Back to workflows
        </Link>
      </Button>
    </div>
  );
}
