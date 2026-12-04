import { channel, topic } from "@inngest/realtime";

/** One shared status channel for every node built on the generic node framework. */
export const NODE_STATUS_CHANNEL_NAME = "node-status";

export const nodeStatusChannel = channel(NODE_STATUS_CHANNEL_NAME).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>(),
);
