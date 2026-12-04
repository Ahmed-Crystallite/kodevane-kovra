import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { ExecutionStatus } from "@/generated/prisma";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  ExecutionStatus,
  { label: string; badge: string; tile: string; icon: React.ReactNode }
> = {
  [ExecutionStatus.SUCCESS]: {
    label: "Success",
    badge: "bg-success/10 text-success ring-success/20",
    tile: "bg-success/10 text-success border-success/20",
    icon: <CheckIcon className="size-4" strokeWidth={2.5} />,
  },
  [ExecutionStatus.FAILED]: {
    label: "Failed",
    badge: "bg-destructive/10 text-destructive ring-destructive/25",
    tile: "bg-destructive/10 text-destructive border-destructive/25",
    icon: <XIcon className="size-4" strokeWidth={2.5} />,
  },
  [ExecutionStatus.RUNNING]: {
    label: "Running",
    badge: "bg-info/10 text-info ring-info/20",
    tile: "bg-info/10 text-info border-info/20",
    icon: <Loader2Icon className="size-4 animate-spin" />,
  },
};

export const ExecutionStatusBadge = ({
  status,
  className,
}: {
  status: ExecutionStatus;
  className?: string;
}) => {
  const config = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        config.badge,
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  );
};

export const ExecutionStatusIcon = ({
  status,
  className,
}: {
  status: ExecutionStatus;
  className?: string;
}) => {
  const config = statusConfig[status];
  return (
    <div
      className={cn(
        "flex size-9 items-center justify-center rounded-lg border",
        config.tile,
        className,
      )}
    >
      {config.icon}
    </div>
  );
};

export const formatDuration = (
  startedAt: Date | string,
  completedAt?: Date | string | null,
) => {
  if (!completedAt) {
    return null;
  }
  const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime();
  if (ms < 1000) {
    return `${ms}ms`;
  }
  const seconds = ms / 1000;
  if (seconds < 60) {
    return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${Math.round(seconds % 60)}s`;
};
