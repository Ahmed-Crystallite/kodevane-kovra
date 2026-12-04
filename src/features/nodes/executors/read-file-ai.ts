import { readFile } from "node:fs/promises";
import path from "node:path";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { extractText, resolveModel } from "@/features/executions/lib/ai-models";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { safeFetch } from "@/lib/safe-fetch";
import { localFilesAllowed, MIME_BY_EXT } from "../lib/local-files";
import {
  fail,
  getCredentialSecret,
  requireVariableName,
  withNodeStatus,
} from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type ReadFileData = {
  variableName?: string;
  provider?: "anthropic" | "gemini" | "openai";
  credentialId?: string;
  geminiCredentialId?: string;
  openaiCredentialId?: string;
  model?: string;
  source?: string;
  instructions?: string;
};

const MAX_BYTES = 20 * 1024 * 1024;

const loadFile = async (source: string) => {
  if (/^https?:\/\//i.test(source)) {
    const res = await safeFetch(source, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok)
      throw new Error(`Could not download the file (HTTP ${res.status})`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    const ext = path.extname(new URL(source).pathname).toLowerCase();
    return {
      bytes,
      mediaType: MIME_BY_EXT[ext] ?? type,
      name: path.basename(new URL(source).pathname),
    };
  }
  if (!localFilesAllowed()) {
    throw new Error(
      "Local files are off. Set ALLOW_LOCAL_FILES=true in .env (only on your own computer).",
    );
  }
  const bytes = new Uint8Array(await readFile(source));
  return {
    bytes,
    mediaType: MIME_BY_EXT[path.extname(source).toLowerCase()] ?? "",
    name: path.basename(source),
  };
};

export const readFileAiExecutor: NodeExecutor<ReadFileData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Read file", data.variableName);
    if (!data.source?.trim()) fail("Read file", "File URL or path is required");
    const provider = data.provider ?? "anthropic";

    return step.run(`read-file-ai-${nodeId}`, async () => {
      const source = renderTemplate(data.source, context).trim();
      let file: Awaited<ReturnType<typeof loadFile>>;
      try {
        file = await loadFile(source);
      } catch (error) {
        return fail(
          "Read file",
          error instanceof Error ? error.message : String(error),
        );
      }
      if (file.bytes.byteLength > MAX_BYTES)
        fail("Read file", "File is larger than 20 MB");
      if (
        !file.mediaType.startsWith("image/") &&
        file.mediaType !== "application/pdf"
      ) {
        fail(
          "Read file",
          `Only images and PDFs are supported (got ${file.mediaType || "unknown type"})`,
        );
      }

      const credentialTypes = {
        anthropic: [CredentialType.ANTHROPIC, data.credentialId],
        gemini: [CredentialType.GEMINI, data.geminiCredentialId],
        openai: [CredentialType.OPENAI, data.openaiCredentialId],
      } as const;
      const [credType, credId] = credentialTypes[provider];
      const apiKey = await getCredentialSecret(
        "Read file",
        credId,
        userId,
        credType,
      );
      const model =
        provider === "anthropic"
          ? createAnthropic({ apiKey })(resolveModel("anthropic", data.model))
          : provider === "gemini"
            ? createGoogleGenerativeAI({ apiKey })(
                resolveModel("gemini", data.model || "gemini-2.5-flash"),
              )
            : createOpenAI({ apiKey })(
                resolveModel("openai", data.model || "gpt-4o"),
              );

      const instructions =
        renderTemplate(data.instructions, context).trim() ||
        "Extract all the text from this file. Keep the reading order. Return plain text only.";

      const filePart = file.mediaType.startsWith("image/")
        ? {
            type: "image" as const,
            image: file.bytes,
            mediaType: file.mediaType,
          }
        : {
            type: "file" as const,
            data: file.bytes,
            mediaType: file.mediaType,
            filename: file.name,
          };

      const result = await generateText({
        model,
        messages: [
          {
            role: "user",
            content: [filePart, { type: "text", text: instructions }],
          },
        ],
      });
      const text = extractText(result.steps as never) || result.text;

      // If the instructions asked for JSON, hand back the parsed object too
      let json: unknown = null;
      const candidate = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
      if (candidate.startsWith("{") || candidate.startsWith("[")) {
        try {
          json = JSON.parse(candidate);
        } catch {
          json = null;
        }
      }

      return {
        ...context,
        [variableName]: {
          file: file.name,
          mediaType: file.mediaType,
          text,
          json,
        },
      };
    });
  });
};
