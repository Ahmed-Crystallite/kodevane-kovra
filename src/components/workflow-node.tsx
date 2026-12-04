"use client";

import { NodeToolbar } from "@xyflow/react";
import { PlayIcon, Settings2Icon, Trash2Icon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

interface WorkflowNodeProps {
  children: ReactNode;
  showToolbar?: boolean;
  onDelete?: () => void;
  onSettings?: () => void;
  onTest?: () => void;
  name?: string;
  description?: string;
}

export function WorkflowNode({
  children,
  showToolbar = true,
  onDelete,
  onSettings,
  onTest,
  name,
  description,
}: WorkflowNodeProps) {
  const isUnconfigured = description === "Not configured";

  return (
    <>
      {showToolbar && (
        <NodeToolbar offset={10}>
          <div className="flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-lg">
            <Button
              size="icon"
              variant="ghost"
              className="size-7 text-muted-foreground hover:text-foreground"
              onClick={onSettings}
              aria-label="Node settings"
            >
              <Settings2Icon className="size-3.5" />
            </Button>
            {onTest && (
              <Button
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-foreground"
                onClick={onTest}
                aria-label="Test this step"
                title="Test this step"
              >
                <PlayIcon className="size-3.5" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="size-7 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              onClick={onDelete}
              aria-label="Delete node"
            >
              <Trash2Icon className="size-3.5" />
            </Button>
          </div>
        </NodeToolbar>
      )}
      <div className="relative">
        {children}
        {/* Label lives inside the node so it scales with zoom and never overlaps neighbours */}
        {name && (
          <div className="pointer-events-none absolute left-1/2 top-full mt-2.5 w-[150px] -translate-x-1/2 text-center">
            <p className="truncate text-xs font-medium text-foreground">
              {name}
            </p>
            {description && (
              <p
                className={cn(
                  "mt-0.5 truncate text-[11px]",
                  isUnconfigured ? "text-warning/90" : "text-muted-foreground",
                )}
              >
                {description}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
