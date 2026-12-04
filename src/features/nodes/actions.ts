"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { nodeStatusChannel } from "@/inngest/channels/node-status";
import { inngest } from "@/inngest/client";

export type NodeStatusToken = Realtime.Token<
  typeof nodeStatusChannel,
  ["status"]
>;

export async function fetchNodeStatusRealtimeToken(): Promise<NodeStatusToken> {
  return getSubscriptionToken(inngest, {
    channel: nodeStatusChannel(),
    topics: ["status"],
  });
}
