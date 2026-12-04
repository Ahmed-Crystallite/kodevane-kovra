import { CheckIcon, Loader2Icon, XIcon } from "lucide-react";
import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import type { NodeStatus } from "./node-status-indicator";

interface BaseNodeProps extends HTMLAttributes<HTMLDivElement> {
  status?: NodeStatus;
}

const StatusDot = ({ status }: { status?: NodeStatus }) => {
  if (!status || status === "initial") {
    return null;
  }

  return (
    <span
      className={cn(
        "absolute -right-1.5 -bottom-1.5 z-10 flex size-[18px] items-center justify-center rounded-full border-2 border-background",
        status === "success" && "bg-success text-background",
        status === "error" && "bg-destructive text-white",
        status === "loading" && "bg-info text-background",
      )}
    >
      {status === "success" && (
        <CheckIcon className="size-2.5" strokeWidth={4} />
      )}
      {status === "error" && <XIcon className="size-2.5" strokeWidth={4} />}
      {status === "loading" && (
        <Loader2Icon className="size-2.5 animate-spin" strokeWidth={3.5} />
      )}
    </span>
  );
};

export const BaseNode = forwardRef<HTMLDivElement, BaseNodeProps>(
  ({ className, status, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="base-node"
      className={cn(
        "relative rounded-xl border border-input bg-card text-card-foreground shadow-[0_1px_0_0_oklch(1_0_0/0.04)_inset,0_8px_24px_-12px_oklch(0_0_0/0.6)] transition-[border-color,box-shadow,background-color] hover:border-muted-foreground/50",
        className,
      )}
      tabIndex={0}
      {...props}
    >
      {props.children}
      <StatusDot status={status} />
    </div>
  ),
);
BaseNode.displayName = "BaseNode";

/**
 * A container for a consistent header layout intended to be used inside the
 * `<BaseNode />` component.
 */
export const BaseNodeHeader = forwardRef<
  HTMLElement,
  HTMLAttributes<HTMLElement>
>(({ className, ...props }, ref) => (
  <header
    ref={ref}
    {...props}
    className={cn(
      "mx-0 my-0 -mb-1 flex flex-row items-center justify-between gap-2 px-3 py-2",
      className,
    )}
  />
));
BaseNodeHeader.displayName = "BaseNodeHeader";

/**
 * The title text for the node. To maintain a native application feel, the title
 * text is not selectable.
 */
export const BaseNodeHeaderTitle = forwardRef<
  HTMLHeadingElement,
  HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    data-slot="base-node-title"
    className={cn("user-select-none flex-1 font-semibold", className)}
    {...props}
  />
));
BaseNodeHeaderTitle.displayName = "BaseNodeHeaderTitle";

export const BaseNodeContent = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="base-node-content"
    className={cn(
      "flex size-16 flex-col items-center justify-center",
      className,
    )}
    {...props}
  />
));
BaseNodeContent.displayName = "BaseNodeContent";

export const BaseNodeFooter = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="base-node-footer"
    className={cn(
      "flex flex-col items-center gap-y-2 border-t px-3 pb-3 pt-2",
      className,
    )}
    {...props}
  />
));
BaseNodeFooter.displayName = "BaseNodeFooter";
