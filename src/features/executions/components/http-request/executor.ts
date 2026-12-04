import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import ky, { type Options as KyOptions } from "ky";
import type { NodeExecutor } from "@/features/executions/types";
import { httpRequestChannel } from "@/inngest/channels/http-request";
import { safeFetch } from "@/lib/safe-fetch";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context ?? null, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type HttpRequestData = {
  variableName?: string;
  endpoint?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: string;
  headers?: string;
  authType?: "none" | "bearer" | "basic";
  authToken?: string;
  authUsername?: string;
  authPassword?: string;
};

export const httpRequestExecutor: NodeExecutor<HttpRequestData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  await publish(
    httpRequestChannel().status({
      nodeId,
      status: "loading",
    }),
  );

  try {
    const result = await step.run("http-request", async () => {
      if (!data.endpoint) {
        await publish(
          httpRequestChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError(
          "HTTP Request node: No endpoint configured",
        );
      }

      if (!data.variableName) {
        await publish(
          httpRequestChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError(
          "HTTP Request node: Variable name not configured",
        );
      }

      if (!data.method) {
        await publish(
          httpRequestChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError("HTTP Request node: Method not configured");
      }

      const endpoint = Handlebars.compile(data.endpoint)(context);
      const method = data.method;

      const headers: Record<string, string> = {};

      if (data.headers?.trim()) {
        const rendered = Handlebars.compile(data.headers, { noEscape: true })(
          context,
        );
        let parsed: unknown;
        try {
          parsed = JSON.parse(rendered);
        } catch {
          throw new NonRetriableError(
            "HTTP Request node: Headers must be a JSON object",
          );
        }
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          throw new NonRetriableError(
            "HTTP Request node: Headers must be a JSON object",
          );
        }
        for (const [key, value] of Object.entries(parsed)) {
          headers[key] = String(value);
        }
      }

      if (data.authType === "bearer" && data.authToken) {
        headers.Authorization = `Bearer ${Handlebars.compile(data.authToken, { noEscape: true })(context)}`;
      } else if (data.authType === "basic" && data.authUsername) {
        const user = Handlebars.compile(data.authUsername, { noEscape: true })(
          context,
        );
        const pass = Handlebars.compile(data.authPassword ?? "", {
          noEscape: true,
        })(context);
        headers.Authorization = `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
      }

      const options: KyOptions = {
        method,
        headers,
        timeout: 30_000,
        fetch: safeFetch,
      };

      if (["POST", "PUT", "PATCH"].includes(method)) {
        const resolved = Handlebars.compile(data.body || "{}")(context);
        try {
          JSON.parse(resolved);
        } catch {
          throw new NonRetriableError(
            "HTTP Request node: Body is not valid JSON after filling in variables",
          );
        }
        options.body = resolved;
        if (
          !Object.keys(headers).some((h) => h.toLowerCase() === "content-type")
        ) {
          headers["Content-Type"] = "application/json";
        }
      }

      const response = await ky(endpoint, options);
      const contentType = response.headers.get("content-type");
      const responseData = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

      const responsePayload = {
        httpResponse: {
          status: response.status,
          statusText: response.statusText,
          data: responseData,
        },
      };

      return {
        ...context,
        [data.variableName]: responsePayload,
      };
    });

    await publish(
      httpRequestChannel().status({
        nodeId,
        status: "success",
      }),
    );

    return result;
  } catch (error) {
    await publish(
      httpRequestChannel().status({
        nodeId,
        status: "error",
      }),
    );
    throw error;
  }
};
