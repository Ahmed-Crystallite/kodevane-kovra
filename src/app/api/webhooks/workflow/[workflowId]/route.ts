import { type NextRequest, NextResponse } from "next/server";
import {
  findTriggerNodes,
  pickHeaders,
  safeEqual,
} from "@/features/nodes/lib/webhooks";
import { NodeType } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/utils";

const MAX_BODY_BYTES = 1_000_000;

const readBody = async (request: NextRequest) => {
  if (request.method === "GET" || request.method === "HEAD") return null;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error("Body too large");
  if (!text) return null;

  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    return JSON.parse(text);
  }
  if (type.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const handle = async (
  request: NextRequest,
  { params }: { params: Promise<{ workflowId: string }> },
) => {
  const { workflowId } = await params;
  const url = new URL(request.url);
  const token =
    url.searchParams.get("token") ??
    request.headers.get("x-webhook-token") ??
    "";

  const found = await findTriggerNodes(workflowId, NodeType.WEBHOOK_TRIGGER);
  const node = found?.nodes.find(
    (n) =>
      typeof n.data.token === "string" &&
      token &&
      safeEqual(n.data.token, token),
  );

  // Same answer for unknown workflow and wrong token: don't reveal which exists
  if (!found || !node) {
    return NextResponse.json(
      { ok: false, error: "Not found" },
      { status: 404 },
    );
  }
  if (!found.active) {
    return NextResponse.json(
      { ok: false, error: "Workflow is switched off" },
      { status: 409 },
    );
  }

  let body: unknown;
  try {
    body = await readBody(request);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Unreadable body",
      },
      { status: 400 },
    );
  }

  const query = Object.fromEntries(url.searchParams);
  delete query.token;

  const { ids } = await sendWorkflowExecution({
    workflowId,
    triggerType: NodeType.WEBHOOK_TRIGGER,
    triggerNodeId: node.id,
    initialData: {
      webhook: {
        method: request.method,
        body,
        query,
        headers: pickHeaders(request.headers),
        receivedAt: new Date().toISOString(),
      },
    },
  });

  return NextResponse.json({ ok: true, eventId: ids[0] }, { status: 202 });
};

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
