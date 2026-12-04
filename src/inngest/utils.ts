import { createId } from "@paralleldrive/cuid2";
import toposort from "toposort";
import type { Connection, Node } from "@/generated/prisma";
import { inngest } from "./client";

export const topologicalSort = (
  nodes: Node[],
  connections: Connection[],
): Node[] => {
  if (connections.length === 0) {
    return nodes;
  }

  const edges: [string, string][] = connections.map((conn) => [
    conn.fromNodeId,
    conn.toNodeId,
  ]);

  // toposort.array keeps unconnected nodes too (self-edges would count as cycles)
  let sortedNodeIds: string[];
  try {
    sortedNodeIds = toposort.array(
      nodes.map((n) => n.id),
      edges,
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("Cyclic")) {
      throw new Error("Workflow contains a cycle");
    }
    throw error;
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  return sortedNodeIds
    .map((id) => nodeMap.get(id))
    .filter((n): n is Node => !!n);
};

export type WorkflowExecutionEvent = {
  workflowId: string;
  /** NodeType of the trigger that started the run (only matching roots run) */
  triggerType?: string;
  /** Exact trigger node, when several of the same type exist */
  triggerNodeId?: string | null;
  initialData?: Record<string, unknown>;
};

export const sendWorkflowExecution = async (
  data: WorkflowExecutionEvent,
  id: string = createId(),
) => {
  return inngest.send({
    name: "workflows/execute.workflow",
    data,
    id,
  });
};
