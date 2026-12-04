import { Handle, type HandleProps } from "@xyflow/react";
import { forwardRef } from "react";

import { cn } from "@/lib/utils";

export type BaseHandleProps = HandleProps;

export const BaseHandle = forwardRef<HTMLDivElement, BaseHandleProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <Handle
        ref={ref}
        {...props}
        className={cn(
          "h-3! w-3! rounded-full! border-2! border-muted-foreground/70! bg-background! transition-[background-color,border-color,transform] hover:scale-125 hover:border-primary! hover:bg-primary!",
          className,
        )}
      >
        {children}
      </Handle>
    );
  },
);

BaseHandle.displayName = "BaseHandle";
