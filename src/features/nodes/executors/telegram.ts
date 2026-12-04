import ky, { HTTPError } from "ky";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import {
  fail,
  getCredentialSecret,
  requireVariableName,
  withNodeStatus,
} from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type TelegramData = {
  variableName?: string;
  credentialId?: string;
  chatId?: string;
  text?: string;
  parseMode?: "none" | "HTML" | "MarkdownV2";
  silent?: boolean;
};

export const telegramExecutor: NodeExecutor<TelegramData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Telegram", data.variableName);
    if (!data.chatId) fail("Telegram", "Chat ID is required");
    if (!data.text) fail("Telegram", "Message text is required");

    return step.run(`telegram-${nodeId}`, async () => {
      const token = await getCredentialSecret(
        "Telegram",
        data.credentialId,
        userId,
        CredentialType.TELEGRAM,
      );
      const text = renderTemplate(data.text, context).slice(0, 4096);
      const chatId = renderTemplate(data.chatId, context).trim();

      try {
        const response = await ky
          .post(`https://api.telegram.org/bot${token}/sendMessage`, {
            json: {
              chat_id: chatId,
              text,
              ...(data.parseMode && data.parseMode !== "none"
                ? { parse_mode: data.parseMode }
                : {}),
              disable_notification: data.silent ?? false,
            },
          })
          .json<{ result: { message_id: number; chat: { id: number } } }>();

        return {
          ...context,
          [variableName]: {
            messageId: response.result.message_id,
            chatId: response.result.chat.id,
            text,
          },
        };
      } catch (error) {
        if (error instanceof HTTPError) {
          const body = (await error.response.json().catch(() => ({}))) as {
            description?: string;
          };
          return fail(
            "Telegram",
            body.description ?? `Request failed (${error.response.status})`,
          );
        }
        throw error;
      }
    });
  });
};
