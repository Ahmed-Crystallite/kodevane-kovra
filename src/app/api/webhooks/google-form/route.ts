import { type NextRequest, NextResponse } from "next/server";
import { findTriggerNodes, safeEqual } from "@/features/nodes/lib/webhooks";
import { NodeType } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/utils";

export async function POST(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const workflowId = url.searchParams.get("workflowId");
    const token = url.searchParams.get("token") ?? "";

    if (!workflowId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required query parameter: workflowId",
        },
        { status: 400 },
      );
    }

    const found = await findTriggerNodes(
      workflowId,
      NodeType.GOOGLE_FORM_TRIGGER,
    );
    if (!found || found.nodes.length === 0) {
      return NextResponse.json(
        { success: false, error: "Not found" },
        { status: 404 },
      );
    }

    // Nodes saved with a secret only accept requests that carry it
    const node = found.nodes.find((n) => {
      const secret = typeof n.data.token === "string" ? n.data.token : "";
      return secret ? !!token && safeEqual(secret, token) : true;
    });
    if (!node) {
      return NextResponse.json(
        { success: false, error: "Invalid token" },
        { status: 401 },
      );
    }
    if (!found.active) {
      return NextResponse.json(
        { success: false, error: "Workflow is switched off" },
        { status: 409 },
      );
    }

    const body = await request.json();

    const formData = {
      formId: body.formId,
      formTitle: body.formTitle,
      responseId: body.responseId,
      timestamp: body.timestamp,
      respondentEmail: body.respondentEmail,
      responses: body.responses,
      raw: body,
    };

    await sendWorkflowExecution({
      workflowId,
      triggerType: NodeType.GOOGLE_FORM_TRIGGER,
      triggerNodeId: node.id,
      initialData: {
        googleForm: formData,
      },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Google form webhook error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process Google Form submission" },
      { status: 500 },
    );
  }
}
