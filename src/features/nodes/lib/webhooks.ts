import { createHmac, timingSafeEqual } from "node:crypto";
import type { NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";

export const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

/** Trigger nodes of `type` in the workflow, plus whether the workflow is switched on. */
export const findTriggerNodes = async (workflowId: string, type: NodeType) => {
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    select: {
      active: true,
      nodes: { where: { type }, select: { id: true, data: true } },
    },
  });
  if (!workflow) return null;
  return {
    active: workflow.active,
    nodes: workflow.nodes.map((n) => ({
      id: n.id,
      data: (n.data ?? {}) as Record<string, unknown>,
    })),
  };
};

/**
 * Verify a `Stripe-Signature` header (t=…,v1=…) against the raw body.
 * Rejects events older than `toleranceSec` to stop replays.
 */
export const verifyStripeSignature = (
  payload: string,
  header: string | null,
  secret: string,
  toleranceSec = 300,
) => {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.split("="));
  const timestamp = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!timestamp || signatures.length === 0) return false;

  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > toleranceSec)
    return false;

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return signatures.some((sig) => safeEqual(sig, expected));
};

const DROPPED_HEADERS = new Set([
  "cookie",
  "authorization",
  "proxy-authorization",
  "x-forwarded-for",
]);

export const pickHeaders = (headers: Headers) => {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    if (!DROPPED_HEADERS.has(key.toLowerCase())) result[key] = value;
  });
  return result;
};
