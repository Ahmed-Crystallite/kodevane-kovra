import type { NodeExecutor } from "@/features/executions/types";
import { safeFetch } from "@/lib/safe-fetch";
import { requireVariableName, withNodeStatus } from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type AuditData = {
  variableName?: string;
  url?: string;
  findEmails?: boolean;
  pageSpeed?: boolean;
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const IGNORED_EMAIL =
  /(example\.|sentry|wixpress|\.png|\.jpg|\.webp|\.gif|@2x|domain\.com|email\.com)/i;

const fetchPage = async (url: string) => {
  const started = Date.now();
  const response = await safeFetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(15_000),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; SiteAudit/1.0)",
      Accept: "text/html",
    },
  });
  const html = (await response.text()).slice(0, 2_000_000);
  return { response, html, ms: Date.now() - started };
};

const pick = (html: string, re: RegExp) =>
  html.match(re)?.[1]?.replace(/\s+/g, " ").trim() ?? "";

const findEmails = (html: string) =>
  [...new Set((html.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase()))].filter(
    (e) => !IGNORED_EMAIL.test(e),
  );

export const auditWebsite = async (
  rawUrl: string,
  opts: { findEmails: boolean; pageSpeed: boolean },
) => {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      url: "",
      hasWebsite: false,
      reachable: false,
      score: 0,
      issues: ["No website"],
      emails: [] as string[],
    };
  }
  const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const issues: string[] = [];

  let page: Awaited<ReturnType<typeof fetchPage>>;
  try {
    page = await fetchPage(url);
  } catch (error) {
    return {
      url,
      hasWebsite: true,
      reachable: false,
      score: 0,
      issues: [
        `Website does not load (${error instanceof Error ? error.name : "error"})`,
      ],
      emails: [] as string[],
    };
  }

  const { response, html, ms } = page;
  const finalUrl = response.url || url;
  const lower = html.toLowerCase();

  if (!response.ok) issues.push(`Returns HTTP ${response.status}`);
  if (!finalUrl.startsWith("https://"))
    issues.push("No HTTPS (browsers mark it 'Not secure')");
  if (ms > 3000)
    issues.push(`Slow first response (${(ms / 1000).toFixed(1)}s)`);
  if (!/<meta[^>]+name=["']viewport/i.test(html))
    issues.push("Not mobile-friendly (no viewport tag)");

  const title = pick(html, /<title[^>]*>([^<]*)<\/title>/i);
  const description = pick(
    html,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i,
  );
  if (!title) issues.push("Missing page title");
  if (!description) issues.push("Missing meta description (weak on Google)");
  if (!/<h1[\s>]/i.test(html)) issues.push("No main heading (H1)");

  const years = [
    ...html.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi),
  ].map((m) => Number(m[1]));
  const copyrightYear = years.length ? Math.max(...years) : null;
  if (copyrightYear && copyrightYear < new Date().getFullYear() - 1) {
    issues.push(`Footer says © ${copyrightYear} (looks unmaintained)`);
  }
  if (!/(book|appointment|schedule|calendly|contact)/i.test(lower))
    issues.push("No clear booking or contact call-to-action");
  if (/(wix\.com|weebly|godaddysites|site123)/i.test(lower))
    issues.push("Built on a basic site builder");
  if (html.length > 1_500_000) issues.push("Very heavy page");

  let emails = opts.findEmails ? findEmails(html) : [];
  if (opts.findEmails && emails.length === 0) {
    for (const path of ["/contact", "/contact-us", "/about"]) {
      try {
        const extra = await fetchPage(new URL(path, finalUrl).toString());
        emails = findEmails(extra.html);
        if (emails.length) break;
      } catch {
        // try the next page
      }
    }
  }

  let performance: number | null = null;
  if (opts.pageSpeed) {
    try {
      const psi = (await (
        await fetch(
          `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&url=${encodeURIComponent(finalUrl)}`,
          { signal: AbortSignal.timeout(60_000) },
        )
      ).json()) as {
        lighthouseResult?: {
          categories?: { performance?: { score?: number } };
        };
      };
      const s = psi.lighthouseResult?.categories?.performance?.score;
      if (typeof s === "number") {
        performance = Math.round(s * 100);
        if (performance < 50)
          issues.push(`Poor mobile speed score (${performance}/100)`);
      }
    } catch {
      // PageSpeed is optional
    }
  }

  const score = Math.max(0, 100 - issues.length * 12);
  return {
    url: finalUrl,
    hasWebsite: true,
    reachable: response.ok,
    status: response.status,
    loadMs: ms,
    title,
    description,
    copyrightYear,
    performance,
    score,
    issues,
    emails,
    email: emails[0] ?? "",
  };
};

export const websiteAuditExecutor: NodeExecutor<AuditData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName(
      "Website audit",
      data.variableName,
    );
    return step.run(`website-audit-${nodeId}`, async () => {
      const result = await auditWebsite(renderTemplate(data.url, context), {
        findEmails: data.findEmails ?? true,
        pageSpeed: data.pageSpeed ?? false,
      });
      return {
        ...context,
        [variableName]: { ...result, summary: result.issues.join("; ") },
      };
    });
  });
};
