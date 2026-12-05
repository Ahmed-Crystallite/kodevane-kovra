import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import {
  isGmailServer,
  parseGmailCredential,
  searchGmail,
  sendGmail,
} from "../lib/gmail";
import {
  fail,
  getCredentialSecret,
  requireVariableName,
  withNodeStatus,
} from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type GmailData = {
  variableName?: string;
  credentialId?: string;
  operation?: "send" | "search";
  to?: string;
  subject?: string;
  body?: string;
  format?: "text" | "html";
  fromName?: string;
  inReplyTo?: string;
  searchFrom?: string;
  searchSubject?: string;
  sinceDays?: number | string;
  unreadOnly?: boolean;
};

export const gmailExecutor: NodeExecutor<GmailData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Gmail", data.variableName);
    const operation = data.operation ?? "send";
    if (operation === "send" && !data.to)
      fail("Gmail", "Recipient is required");

    return step.run(`gmail-${operation}-${nodeId}`, async () => {
      const secret = await getCredentialSecret(
        "Gmail",
        data.credentialId,
        userId,
        CredentialType.GMAIL,
      );
      let account: ReturnType<typeof parseGmailCredential>;
      try {
        account = parseGmailCredential(secret);
      } catch (error) {
        return fail(
          "Gmail",
          error instanceof Error ? error.message : "Invalid credential",
        );
      }

      try {
        if (operation === "search") {
          const messages = await searchGmail(account, {
            from: renderTemplate(data.searchFrom, context).trim() || undefined,
            subject:
              renderTemplate(data.searchSubject, context).trim() || undefined,
            sinceDays: Number(data.sinceDays) || undefined,
            unreadOnly: data.unreadOnly ?? false,
          });
          return {
            ...context,
            [variableName]: {
              found: messages.length > 0,
              count: messages.length,
              messages,
              latest: messages[0] ?? null,
            },
          };
        }

        const body = renderTemplate(data.body, context);
        const sent = await sendGmail(account, {
          to: renderTemplate(data.to, context).trim(),
          subject: renderTemplate(data.subject, context),
          ...(data.format === "html" ? { html: body } : { text: body }),
          fromName: renderTemplate(data.fromName, context).trim() || undefined,
          inReplyTo:
            renderTemplate(data.inReplyTo, context).trim() || undefined,
        });
        return {
          ...context,
          [variableName]: { ...sent, sentAt: new Date().toISOString() },
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (/invalid login|auth/i.test(message)) {
          return fail(
            "Gmail",
            isGmailServer(account)
              ? "Gmail rejected the login. Use an App Password (Google Account → Security → App passwords), not your normal password."
              : `${account.smtp.host} rejected the login. Check the email, password and servers in this credential.`,
          );
        }
        throw error;
      }
    });
  });
};
