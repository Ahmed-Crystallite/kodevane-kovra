import { createHash } from "node:crypto";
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

type DeployData = {
  variableName?: string;
  credentialId?: string;
  siteName?: string;
  html?: string;
};

const API = "https://api.netlify.com/api/v1";

/** AI often wraps HTML in a markdown fence; keep only the document. */
const cleanHtml = (raw: string) => {
  const fenced = raw.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const html = (fenced ? fenced[1] : raw).trim();
  const start = html.search(/<!doctype html|<html/i);
  return start > 0 ? html.slice(start) : html;
};

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

export const netlifyDeployExecutor: NodeExecutor<DeployData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Netlify", data.variableName);
    if (!data.html?.trim()) fail("Netlify", "HTML is required");

    return step.run(`netlify-deploy-${nodeId}`, async () => {
      const token = await getCredentialSecret(
        "Netlify",
        data.credentialId,
        userId,
        CredentialType.NETLIFY,
      );
      const headers = { Authorization: `Bearer ${token}` };
      const html = cleanHtml(renderTemplate(data.html, context));
      if (!/<html|<body|<div/i.test(html))
        fail("Netlify", "The content doesn't look like HTML");

      const wanted = slug(renderTemplate(data.siteName, context));

      try {
        // Reuse the site if it exists (same lead redeployed), else create it
        let site:
          | { id: string; ssl_url: string; url: string; name: string }
          | undefined;
        if (wanted) {
          const found = await ky
            .get(`${API}/sites`, {
              headers,
              searchParams: { name: wanted, filter: "all" },
            })
            .json<
              { id: string; ssl_url: string; url: string; name: string }[]
            >();
          site = found.find(
            (s) => s.name === wanted || s.name.startsWith(`${wanted}-`),
          );
        }
        if (!site) {
          site = await ky
            .post(`${API}/sites`, {
              headers,
              json: wanted
                ? { name: `${wanted}-${Date.now().toString(36).slice(-4)}` }
                : {},
            })
            .json();
        }
        const created = site as {
          id: string;
          ssl_url: string;
          url: string;
          name: string;
        };

        const sha1 = createHash("sha1").update(html).digest("hex");
        const deploy = await ky
          .post(`${API}/sites/${created.id}/deploys`, {
            headers,
            json: { files: { "/index.html": sha1 } },
          })
          .json<{ id: string; required?: string[] }>();

        if (deploy.required?.includes(sha1)) {
          await ky.put(`${API}/deploys/${deploy.id}/files/index.html`, {
            headers: { ...headers, "Content-Type": "application/octet-stream" },
            body: html,
          });
        }

        return {
          ...context,
          [variableName]: {
            url: created.ssl_url || created.url,
            siteId: created.id,
            siteName: created.name,
            deployId: deploy.id,
          },
        };
      } catch (error) {
        if (error instanceof HTTPError) {
          const body = (await error.response.json().catch(() => ({}))) as {
            message?: string;
          };
          return fail(
            "Netlify",
            body.message ?? `Netlify returned ${error.response.status}`,
          );
        }
        throw error;
      }
    });
  });
};
