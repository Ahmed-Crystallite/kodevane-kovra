"use client";

import { type NodeProps, Position, useReactFlow } from "@xyflow/react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { memo, type ReactNode, useState } from "react";
import { BaseHandle } from "@/components/react-flow/base-handle";
import { BaseNode, BaseNodeContent } from "@/components/react-flow/base-node";
import {
  type NodeStatus,
  NodeStatusIndicator,
} from "@/components/react-flow/node-status-indicator";
import { WorkflowNode } from "@/components/workflow-node";
import { TestNodeDialog } from "@/features/nodes/components/test-node-dialog";

interface BaseExecutionNodeProps extends NodeProps {
  icon: LucideIcon | string;
  name: string;
  description?: string;
  children?: ReactNode;
  status?: NodeStatus;
  onSettings?: () => void;
  onDoubleClick?: () => void;
  /** Several labelled outputs instead of one (e.g. IF true/false) */
  outputs?: { id: string; label: string }[];
}

export const BaseExecutionNode = memo(
  ({
    id,
    icon: Icon,
    name,
    description,
    children,
    status = "initial",
    onSettings,
    onDoubleClick,
    outputs,
  }: BaseExecutionNodeProps) => {
    const { setNodes, setEdges } = useReactFlow();
    const [testOpen, setTestOpen] = useState(false);
    const handleDelete = () => {
      setNodes((currentNodes) => {
        const updatedNodes = currentNodes.filter((node) => node.id !== id);
        return updatedNodes;
      });

      setEdges((currentEdges) => {
        const updatedEdges = currentEdges.filter(
          (edge) => edge.source !== id && edge.target !== id,
        );
        return updatedEdges;
      });
    };

    return (
      <>
        <TestNodeDialog
          nodeId={id}
          name={name}
          open={testOpen}
          onOpenChange={setTestOpen}
        />
        <WorkflowNode
          name={name}
          description={description}
          onDelete={handleDelete}
          onSettings={onSettings}
          onTest={() => setTestOpen(true)}
        >
          <NodeStatusIndicator status={status} variant="border">
            <BaseNode status={status} onDoubleClick={onDoubleClick}>
              <BaseNodeContent>
                {typeof Icon === "string" ? (
                  <Image
                    src={Icon}
                    alt={name}
                    width={28}
                    height={28}
                    className="size-7 object-contain"
                  />
                ) : (
                  <Icon
                    className="size-7 text-foreground/80"
                    strokeWidth={1.5}
                  />
                )}
                {children}
                <BaseHandle
                  id="target-1"
                  type="target"
                  position={Position.Left}
                />
                {outputs?.length ? (
                  outputs.map((output, index) => {
                    const top = `${((index + 1) / (outputs.length + 1)) * 100}%`;
                    return (
                      <BaseHandle
                        key={output.id}
                        id={output.id}
                        type="source"
                        position={Position.Right}
                        style={{ top }}
                      >
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                          {output.label}
                        </span>
                      </BaseHandle>
                    );
                  })
                ) : (
                  <BaseHandle
                    id="source-1"
                    type="source"
                    position={Position.Right}
                  />
                )}
              </BaseNodeContent>
            </BaseNode>
          </NodeStatusIndicator>
        </WorkflowNode>
      </>
    );
  },
);

BaseExecutionNode.displayName = "BaseExecutionNode";
