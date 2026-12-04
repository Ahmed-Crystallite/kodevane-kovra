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

type EmailData = {
  variableName?: string;
  credentialId?: string;
  from?: string;
  to?: string;
  subject?: string;
  body?: string;
  format?: "text" | "html";
};

export const emailExecutor: NodeExecutor<EmailData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Email", data.variableName);
    if (!data.from) fail("Email", "From address is required");
    if (!data.to) fail("Email", "To address is required");
    if (!data.subject) fail("Email", "Subject is required");

    return step.run(`email-${nodeId}`, async () => {
      const apiKey = await getCredentialSecret(
        "Email",
        data.credentialId,
        userId,
        CredentialType.RESEND,
      );
      const to = renderTemplate(data.to, context)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const subject = renderTemplate(data.subject, context);
      const body = renderTemplate(data.body, context);

      try {
        const response = await ky
          .post("https://api.resend.com/emails", {
            headers: { Authorization: `Bearer ${apiKey}` },
            json: {
              from: renderTemplate(data.from, context),
              to,
              subject,
              ...(data.format === "html" ? { html: body } : { text: body }),
            },
          })
          .json<{ id: string }>();

        return {
          ...context,
          [variableName]: { id: response.id, to, subject },
        };
      } catch (error) {
        if (error instanceof HTTPError) {
          const err = (await error.response.json().catch(() => ({}))) as {
            message?: string;
          };
          return fail(
            "Email",
            err.message ?? `Resend returned ${error.response.status}`,
          );
        }
        throw error;
      }
    });
  });
};
