import { approvalExecutor } from "@/features/nodes/executors/approval";
import { codeExecutor } from "@/features/nodes/executors/code";
import { emailExecutor } from "@/features/nodes/executors/email";
import { gmailExecutor } from "@/features/nodes/executors/gmail";
import { googleMapsExecutor } from "@/features/nodes/executors/google-maps";
import { googleSheetsExecutor } from "@/features/nodes/executors/google-sheets";
import { ifExecutor } from "@/features/nodes/executors/if";
import { loopExecutor } from "@/features/nodes/executors/loop";
import { netlifyDeployExecutor } from "@/features/nodes/executors/netlify-deploy";
import { readFileAiExecutor } from "@/features/nodes/executors/read-file-ai";
import { readFolderExecutor } from "@/features/nodes/executors/read-folder";
import { telegramExecutor } from "@/features/nodes/executors/telegram";
import { passThroughTriggerExecutor } from "@/features/nodes/executors/triggers";
import { waitExecutor } from "@/features/nodes/executors/wait";
import { websiteAuditExecutor } from "@/features/nodes/executors/website-audit";
import { googleFormTriggerExecutor } from "@/features/triggers/components/google-form-trigger/executor";
import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import { stripeTriggerExecutor } from "@/features/triggers/components/stripe-trigger/executor";
import { NodeType } from "@/generated/prisma";
import { anthropicExecutor } from "../components/anthropic/executor";
import { discordExecutor } from "../components/discord/executor";
import { geminiExecutor } from "../components/gemini/executor";
import { httpRequestExecutor } from "../components/http-request/executor";
import { openAiExecutor } from "../components/openai/executor";
import { slackExecutor } from "../components/slack/executor";
import type { NodeExecutor } from "../types";

export const executorRegistry: Record<NodeType, NodeExecutor> = {
  [NodeType.INITIAL]: manualTriggerExecutor,
  [NodeType.MANUAL_TRIGGER]: manualTriggerExecutor,
  [NodeType.HTTP_REQUEST]: httpRequestExecutor,
  [NodeType.GOOGLE_FORM_TRIGGER]: googleFormTriggerExecutor,
  [NodeType.STRIPE_TRIGGER]: stripeTriggerExecutor,
  [NodeType.GEMINI]: geminiExecutor,
  [NodeType.ANTHROPIC]: anthropicExecutor,
  [NodeType.OPENAI]: openAiExecutor,
  [NodeType.DISCORD]: discordExecutor,
  [NodeType.SLACK]: slackExecutor,
  [NodeType.SCHEDULE_TRIGGER]: passThroughTriggerExecutor,
  [NodeType.WEBHOOK_TRIGGER]: passThroughTriggerExecutor,
  [NodeType.IF]: ifExecutor as NodeExecutor,
  [NodeType.CODE]: codeExecutor as NodeExecutor,
  [NodeType.WAIT]: waitExecutor as NodeExecutor,
  [NodeType.TELEGRAM]: telegramExecutor as NodeExecutor,
  [NodeType.EMAIL]: emailExecutor as NodeExecutor,
  [NodeType.GOOGLE_SHEETS]: googleSheetsExecutor as NodeExecutor,
  [NodeType.LOOP]: loopExecutor as NodeExecutor,
  [NodeType.APPROVAL]: approvalExecutor as NodeExecutor,
  [NodeType.GMAIL]: gmailExecutor as NodeExecutor,
  [NodeType.GMAIL_TRIGGER]: passThroughTriggerExecutor,
  [NodeType.GOOGLE_MAPS]: googleMapsExecutor as NodeExecutor,
  [NodeType.WEBSITE_AUDIT]: websiteAuditExecutor as NodeExecutor,
  [NodeType.READ_FILE_AI]: readFileAiExecutor as NodeExecutor,
  [NodeType.READ_FOLDER]: readFolderExecutor as NodeExecutor,
  [NodeType.NETLIFY_DEPLOY]: netlifyDeployExecutor as NodeExecutor,
};

export const getExecutor = (type: NodeType): NodeExecutor => {
  const executor = executorRegistry[type];
  if (!executor) {
    throw new Error(`No executor found for node type: ${type}`);
  }

  return executor;
};
