import type { NodeTypes } from "@xyflow/react";
import { InitialNode } from "@/components/initial-node";
import { AnthropicNode } from "@/features/executions/components/anthropic/node";
import { DiscordNode } from "@/features/executions/components/discord/node";
import { GeminiNode } from "@/features/executions/components/gemini/node";
import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { OpenAiNode } from "@/features/executions/components/openai/node";
import { SlackNode } from "@/features/executions/components/slack/node";
import { GenericNode } from "@/features/nodes/components/generic-node";
import { GoogleFormTrigger } from "@/features/triggers/components/google-form-trigger/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { StripeTriggerNode } from "@/features/triggers/components/stripe-trigger/node";
import { NodeType } from "@/generated/prisma";

export const nodeComponents = {
  [NodeType.INITIAL]: InitialNode,
  [NodeType.HTTP_REQUEST]: HttpRequestNode,
  [NodeType.MANUAL_TRIGGER]: ManualTriggerNode,
  [NodeType.GOOGLE_FORM_TRIGGER]: GoogleFormTrigger,
  [NodeType.STRIPE_TRIGGER]: StripeTriggerNode,
  [NodeType.GEMINI]: GeminiNode,
  [NodeType.OPENAI]: OpenAiNode,
  [NodeType.ANTHROPIC]: AnthropicNode,
  [NodeType.DISCORD]: DiscordNode,
  [NodeType.SLACK]: SlackNode,
  [NodeType.SCHEDULE_TRIGGER]: GenericNode,
  [NodeType.WEBHOOK_TRIGGER]: GenericNode,
  [NodeType.IF]: GenericNode,
  [NodeType.CODE]: GenericNode,
  [NodeType.WAIT]: GenericNode,
  [NodeType.TELEGRAM]: GenericNode,
  [NodeType.EMAIL]: GenericNode,
  [NodeType.GOOGLE_SHEETS]: GenericNode,
  [NodeType.LOOP]: GenericNode,
  [NodeType.APPROVAL]: GenericNode,
  [NodeType.GMAIL]: GenericNode,
  [NodeType.GMAIL_TRIGGER]: GenericNode,
  [NodeType.GOOGLE_MAPS]: GenericNode,
  [NodeType.WEBSITE_AUDIT]: GenericNode,
  [NodeType.READ_FILE_AI]: GenericNode,
  [NodeType.READ_FOLDER]: GenericNode,
  [NodeType.NETLIFY_DEPLOY]: GenericNode,
} as const satisfies NodeTypes;

export type RegisteredNodeType = keyof typeof nodeComponents;
