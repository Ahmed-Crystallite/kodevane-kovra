import { type NextRequest, NextResponse } from "next/server";
import {
  findTriggerNodes,
  verifyStripeSignature,
} from "@/features/nodes/lib/webhooks";
import { NodeType } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/utils";

export async function POST(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const workflowId = url.searchParams.get("workflowId");

    if (!workflowId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required query parameter: workflowId",
        },
        { status: 400 },
      );
    }

    const found = await findTriggerNodes(workflowId, NodeType.STRIPE_TRIGGER);
    if (!found || found.nodes.length === 0) {
      return NextResponse.json(
        { success: false, error: "Not found" },
        { status: 404 },
      );
    }

    // Signature is checked against the raw body, so read it as text first
    const payload = await request.text();
    const signature = request.headers.get("stripe-signature");

    const node = found.nodes.find((n) => {
      const secret =
        typeof n.data.signingSecret === "string"
          ? n.data.signingSecret.trim()
          : "";
      return secret ? verifyStripeSignature(payload, signature, secret) : true;
    });
    if (!node) {
      return NextResponse.json(
        { success: false, error: "Invalid signature" },
        { status: 401 },
      );
    }
    if (!found.active) {
      return NextResponse.json(
        { success: false, error: "Workflow is switched off" },
        { status: 409 },
      );
    }

    const body = JSON.parse(payload);

    const stripeData = {
      eventId: body.id,
      eventType: body.type,
      timestamp: body.created,
      livemode: body.livemode,
      raw: body.data?.object,
    };

    await sendWorkflowExecution({
      workflowId,
      triggerType: NodeType.STRIPE_TRIGGER,
      triggerNodeId: node.id,
      initialData: {
        stripe: stripeData,
      },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process Stripe event" },
      { status: 500 },
    );
  }
}
