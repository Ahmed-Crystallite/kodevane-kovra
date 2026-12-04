"use client";

import { type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useEffect, useState } from "react";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { BaseTriggerNode } from "@/features/triggers/components/base-trigger-node";
import { NODE_STATUS_CHANNEL_NAME } from "@/inngest/channels/node-status";
import { fetchNodeStatusRealtimeToken } from "../actions";
import { getNodeDefinition } from "../definitions";
import { GenericNodeDialog } from "./generic-dialog";

/** One component for every node described in NODE_DEFINITIONS. */
export const GenericNode = memo((props: NodeProps) => {
  const definition = getNodeDefinition(props.type);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const data = (props.data ?? {}) as Record<string, unknown>;

  const status = useNodeStatus({
    nodeId: props.id,
    channel: NODE_STATUS_CHANNEL_NAME,
    topic: "status",
    refreshToken: fetchNodeStatusRealtimeToken,
  });

  const updateData = (values: Record<string, unknown>) => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === props.id
          ? { ...node, data: { ...node.data, ...values } }
          : node,
      ),
    );
  };

  // Generate one-time values (e.g. webhook secret) as soon as the node exists
  // biome-ignore lint/correctness/useExhaustiveDependencies: run once per node
  useEffect(() => {
    if (!definition?.init) return;
    const initial = definition.init();
    const missing = Object.fromEntries(
      Object.entries(initial).filter(
        ([key]) => data[key] === undefined || data[key] === "",
      ),
    );
    if (Object.keys(missing).length) {
      updateData(missing);
    }
  }, [props.id]);

  if (!definition) {
    return null;
  }

  const open = () => setDialogOpen(true);
  const description = definition.summary(data) ?? "Not configured";
  const Base =
    definition.kind === "trigger" ? BaseTriggerNode : BaseExecutionNode;

  return (
    <>
      <GenericNodeDialog
        definition={definition}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        data={data}
        onSubmit={updateData}
      />
      <Base
        {...props}
        icon={definition.icon}
        name={definition.label}
        description={description}
        status={status}
        onSettings={open}
        onDoubleClick={open}
        {...(definition.outputs ? { outputs: definition.outputs } : {})}
      />
    </>
  );
});

GenericNode.displayName = "GenericNode";
