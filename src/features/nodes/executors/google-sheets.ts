import { createSign } from "node:crypto";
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

type SheetsData = {
  variableName?: string;
  credentialId?: string;
  operation?: "append" | "read";
  spreadsheetId?: string;
  range?: string;
  values?: string;
};

type ServiceAccount = { client_email: string; private_key: string };

const base64url = (input: string | Buffer) =>
  Buffer.from(input)
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

/** Exchange a service-account key for an OAuth access token (JWT bearer flow). */
const getAccessToken = async (account: ServiceAccount) => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = base64url(signer.sign(account.private_key));

  const response = await ky
    .post("https://oauth2.googleapis.com/token", {
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${header}.${claims}.${signature}`,
      }),
    })
    .json<{ access_token: string }>();
  return response.access_token;
};

/** Accepts a sheet URL or a bare id. */
const extractSpreadsheetId = (value: string) =>
  value.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)?.[1] ?? value.trim();

export const googleSheetsExecutor: NodeExecutor<SheetsData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName(
      "Google Sheets",
      data.variableName,
    );
    if (!data.spreadsheetId) fail("Google Sheets", "Spreadsheet is required");
    const operation = data.operation ?? "append";

    return step.run(`google-sheets-${nodeId}`, async () => {
      const secret = await getCredentialSecret(
        "Google Sheets",
        data.credentialId,
        userId,
        CredentialType.GOOGLE_SERVICE_ACCOUNT,
      );
      let account: ServiceAccount;
      try {
        account = JSON.parse(secret);
      } catch {
        return fail(
          "Google Sheets",
          "Credential is not a valid service account JSON key",
        );
      }

      const spreadsheetId = extractSpreadsheetId(
        renderTemplate(data.spreadsheetId, context),
      );
      const range = renderTemplate(data.range || "Sheet1", context);
      const base = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

      try {
        const token = await getAccessToken(account);
        const headers = { Authorization: `Bearer ${token}` };

        if (operation === "read") {
          const result = await ky
            .get(base, { headers })
            .json<{ range: string; values?: string[][] }>();
          const rows = result.values ?? [];
          const [head, ...body] = rows;
          const records = head
            ? body.map((row) =>
                Object.fromEntries(head.map((key, i) => [key, row[i] ?? ""])),
              )
            : [];
          return {
            ...context,
            [variableName]: {
              range: result.range,
              rows,
              records,
              count: records.length,
            },
          };
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(renderTemplate(data.values || "[]", context));
        } catch {
          return fail(
            "Google Sheets",
            'Row values must be a JSON array, e.g. ["a", "b"]',
          );
        }
        if (!Array.isArray(parsed)) {
          return fail("Google Sheets", "Row values must be a JSON array");
        }
        const values = Array.isArray(parsed[0]) ? parsed : [parsed];

        const result = await ky
          .post(`${base}:append`, {
            headers,
            searchParams: {
              valueInputOption: "USER_ENTERED",
              insertDataOption: "INSERT_ROWS",
            },
            json: { values },
          })
          .json<{
            updates?: { updatedRange?: string; updatedRows?: number };
          }>();

        return {
          ...context,
          [variableName]: {
            updatedRange: result.updates?.updatedRange,
            updatedRows: result.updates?.updatedRows ?? 0,
          },
        };
      } catch (error) {
        if (error instanceof HTTPError) {
          const err = (await error.response.json().catch(() => ({}))) as {
            error?: { message?: string } | string;
            error_description?: string;
          };
          const message =
            typeof err.error === "object"
              ? err.error?.message
              : (err.error_description ?? err.error);
          return fail(
            "Google Sheets",
            message ?? `Google returned ${error.response.status}`,
          );
        }
        throw error;
      }
    });
  });
};
