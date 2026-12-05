import { NodeType } from "@/generated/prisma";
import type { WorkflowTemplate } from "./templates";

/*
 * Daily outreach that never sends without you. Each weekday morning it finds
 * new businesses, audits their sites and drafts short emails plus any
 * follow-ups that are due. Everything waits in Approvals as one batch: approve
 * to send, or write numbers in the note to skip those emails.
 *
 * A Google Sheet tab called "Log" is the record of who was emailed. Header row:
 *   Date | Market | PlaceId | Business | Email | Event | MessageId | Subject | Note
 */

const LOG_RANGE = "Log";

const PITCH_SYSTEM = `You write short, honest cold emails for a small web and AI studio.
Rules:
- 70 to 110 words, plain text. No subject line.
- Start with "Hi" plus the business name, or "Hi there".
- No sign-off and no signature: one is added after your text.
- No buzzwords, no flattery, no invented facts, numbers or clients.
- Name one or two real problems from the website audit in plain words, and say why they cost the business patients or customers.
- Then make the offer in one sentence and offer a free demo built for them.
- End with one simple yes/no question.`;

const FOLLOW_UP_SYSTEM = `You write a short follow-up to a cold email that got no reply.
Rules: plain text, 2 to 4 sentences, no subject line, no signature, no pressure, never "just checking in" or "bumping this".
Follow-up 1: add one new useful point about their website problem and restate the free demo offer in one line.
Follow-up 2: a polite last note. Say you won't email again, and that the offer stays open if they ever want it.`;

const PLAN_CODE = `// ===== Edit once, then turn the workflow on =====
const CONFIG = {
  sender: "Your first name",  // signs every email
  agency: "Your agency",
  website: "https://example.com",
  address: "",                // postal address; required by law for US emails
  market: "UK",
  cities: ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Liverpool",
    "Bristol", "Sheffield", "Edinburgh", "Leicester", "Nottingham", "Cardiff",
    "Newcastle upon Tyne", "Brighton", "Southampton", "Reading", "Oxford",
    "Cambridge", "Milton Keynes", "Coventry"],
  niches: [
    { name: "dental clinic", offer: "a fast website with online booking, plus an AI receptionist that answers calls and books appointments day and night" },
    { name: "aesthetic clinic", offer: "a fast website with online booking, plus an AI receptionist that answers enquiries and books consultations day and night" },
  ],
  auditsPerDay: 12,      // websites checked per day (about half list an email)
  newEmailsPerDay: 6,    // first emails per day, at most
  followUpsPerDay: 6,    // follow-ups per day, at most
};
// ================================================

if (CONFIG.sender === "Your first name" || CONFIG.agency === "Your agency" || CONFIG.website === "https://example.com") {
  throw new Error("Open the Plan step and fill in CONFIG (sender, agency, website) first");
}
// A different niche and city every day, so each search brings new businesses
const day = Math.floor(Date.now() / 86400000);
const i = day % (CONFIG.niches.length * CONFIG.cities.length);
const niche = CONFIG.niches[i % CONFIG.niches.length];
const city = CONFIG.cities[Math.floor(i / CONFIG.niches.length) % CONFIG.cities.length];
return {
  market: CONFIG.market,
  niche: niche.name,
  offer: niche.offer,
  city,
  query: niche.name + " in " + city,
  today: new Date().toISOString().slice(0, 10),
  auditsPerDay: CONFIG.auditsPerDay,
  newEmailsPerDay: CONFIG.newEmailsPerDay,
  followUpsPerDay: CONFIG.followUpsPerDay,
  sender: CONFIG.sender,
  agency: CONFIG.agency,
  signature: CONFIG.sender + "\\n" + CONFIG.agency + " · " + CONFIG.website +
    (CONFIG.address.trim() ? "\\n" + CONFIG.address.trim() : "") +
    "\\n\\nNot relevant? Just reply \\"no\\" and I won't email you again.",
};`;

const FRESH_CODE = `// Businesses with a website that are not in the Log yet
const log = ($input.crm && $input.crm.records) || [];
const seenPlaces = {};
const seenEmails = {};
for (const r of log) {
  if (r.PlaceId) seenPlaces[r.PlaceId] = true;
  const e = String(r.Email || "").trim().toLowerCase();
  if (e) seenEmails[e] = true;
}
const places = ($input.myMaps.places || []).filter((p) => p.hasWebsite && !seenPlaces[p.placeId]);
return { places: places.slice(0, $input.plan.result.auditsPerDay), seenEmails };`;

const IS_NEW_CODE = `// An email found on the site that we have never written to (or been asked to stop)
const e = String($input.audit.email || "").trim().toLowerCase();
return {
  ok: !!e && !$input.fresh.result.seenEmails[e],
  email: e,
  subject: "Question about " + $input.lead.item.name + "'s website",
};`;

const DRAFT_CODE = `return {
  event: "sent",
  to: $input.isNew.result.email,
  business: $input.lead.item.name,
  placeId: $input.lead.item.placeId,
  subject: $input.isNew.result.subject,
  body: String($input.pitch.text || "").trim(),
  inReplyTo: "",
  note: $input.audit.summary,
};`;

const DUE_CODE = `// Follow-ups due today: 3 days after the first email, then 4 days after follow-up 1
const p = $input.plan.result;
const STOP = ["replied", "not_interested", "unsubscribed", "bounced"];
const byEmail = {};
for (const r of ($input.crm.records || [])) {
  const e = String(r.Email || "").trim().toLowerCase();
  if (!e) continue;
  (byEmail[e] = byEmail[e] || []).push(r);
}
const out = [];
for (const email of Object.keys(byEmail)) {
  const rows = byEmail[email];
  if (rows.some((r) => STOP.includes(r.Event))) continue;
  const first = rows.find((r) => r.Event === "sent");
  if (!first || first.Market !== p.market || !first.MessageId) continue;
  const last = rows[rows.length - 1];
  const days = (Date.now() - Date.parse(last.Date)) / 86400000;
  let stage = 0;
  if (last.Event === "sent" && days >= 3) stage = 1;
  else if (last.Event === "followup1" && days >= 4) stage = 2;
  if (stage) {
    out.push({
      email,
      stage,
      business: first.Business,
      placeId: first.PlaceId,
      messageId: first.MessageId,
      subject: first.Subject,
      note: first.Note,
    });
  }
}
return out.slice(0, p.followUpsPerDay);`;

const FOLLOW_DRAFT_CODE = `const f = $input.fu.item;
return {
  event: "followup" + f.stage,
  to: f.email,
  business: f.business,
  placeId: f.placeId,
  subject: "Re: " + f.subject,
  body: String($input.followAi.text || "").trim(),
  inReplyTo: f.messageId,
  note: f.note,
};`;

const BATCH_CODE = `// Today's new emails and follow-ups, numbered for the approval
const p = $input.plan.result;
const pick = (results, key) =>
  (results || []).map((r) => r[key] && r[key].result).filter((d) => d && d.to && d.body);
const drafts = pick($input.lead.results, "draft")
  .slice(0, p.newEmailsPerDay)
  .concat(pick($input.fu.results, "followDraft"))
  .map((d, i) => Object.assign({ n: i + 1 }, d));
const text = drafts
  .map((d) => "#" + d.n + " " + (d.event === "sent" ? "NEW" : d.event.toUpperCase()) +
    ": " + d.business + " <" + d.to + ">\\nSubject: " + d.subject + "\\n\\n" + d.body)
  .join("\\n\\n----------\\n\\n");
return { count: drafts.length, drafts, text };`;

const APPROVED_CODE = `// Numbers written in the approval note are skipped
const skip = String(($input.review && $input.review.note) || "").match(/\\d+/g) || [];
return $input.batch.result.drafts.filter((d) => !skip.includes(String(d.n)));`;

/** Sheet row; dates are written as text ('2026-12-05) so Sheets never reformats them. */
const logRow = (cells: string[]) => `[${cells.join(", ")}]`;

const dailyOutreach: WorkflowTemplate = {
  id: "daily-outreach",
  name: "Daily outreach (you approve)",
  summary:
    "Every weekday morning: find new businesses on Google Maps, skip anyone already in your Log sheet, audit their websites, and draft short personal emails plus follow-ups on day 3 and day 7. Nothing is sent until you approve the day's batch; note numbers to skip any email. Every send is logged to the sheet.",
  needs: [
    "Google Maps API key",
    "Email account (Gmail or SMTP)",
    "Anthropic key",
    "Google service account",
  ],
  nodes: [
    {
      key: "schedule",
      type: NodeType.SCHEDULE_TRIGGER,
      x: 0,
      y: 0,
      data: {
        schedule: "custom",
        cron: "30 8 * * 1-5",
        timezone: "Europe/London",
      },
    },
    {
      key: "plan",
      type: NodeType.CODE,
      x: 220,
      y: 0,
      data: { variableName: "plan", code: PLAN_CODE },
    },
    {
      key: "maps",
      type: NodeType.GOOGLE_MAPS,
      x: 440,
      y: 0,
      data: {
        variableName: "myMaps",
        query: "{{plan.result.query}}",
        maxResults: 60,
      },
    },
    {
      key: "crm",
      type: NodeType.GOOGLE_SHEETS,
      x: 660,
      y: 0,
      data: { variableName: "crm", operation: "read", range: LOG_RANGE },
    },
    {
      key: "fresh",
      type: NodeType.CODE,
      x: 880,
      y: 0,
      data: { variableName: "fresh", code: FRESH_CODE },
    },
    {
      key: "leads",
      type: NodeType.LOOP,
      x: 1100,
      y: 0,
      data: {
        variableName: "lead",
        items: "{{json fresh.result.places}}",
        limit: 60,
      },
    },
    {
      key: "audit",
      type: NodeType.WEBSITE_AUDIT,
      x: 1340,
      y: -160,
      data: {
        variableName: "audit",
        url: "{{lead.item.website}}",
        findEmails: true,
        pageSpeed: false,
      },
    },
    {
      key: "isNew",
      type: NodeType.CODE,
      x: 1560,
      y: -160,
      data: { variableName: "isNew", code: IS_NEW_CODE },
    },
    {
      key: "ifNew",
      type: NodeType.IF,
      x: 1780,
      y: -160,
      data: {
        left: "{{isNew.result.ok}}",
        operator: "is_true",
        right: "",
        caseSensitive: false,
      },
    },
    {
      key: "pitch",
      type: NodeType.ANTHROPIC,
      x: 2000,
      y: -220,
      data: {
        variableName: "pitch",
        model: "claude-sonnet-5-5",
        systemPrompt: PITCH_SYSTEM,
        userPrompt:
          "Business: {{lead.item.name}}, a {{plan.result.niche}} in {{plan.result.city}}\nRating: {{lead.item.rating}} from {{lead.item.reviews}} Google reviews\nWebsite: {{audit.url}}\nAudit score: {{audit.score}}/100\nProblems found: {{audit.summary}}\nWhat we offer: {{plan.result.offer}}",
      },
    },
    {
      key: "draft",
      type: NodeType.CODE,
      x: 2220,
      y: -220,
      data: { variableName: "draft", code: DRAFT_CODE },
    },
    {
      key: "due",
      type: NodeType.CODE,
      x: 1340,
      y: 180,
      data: { variableName: "due", code: DUE_CODE },
    },
    {
      key: "followLoop",
      type: NodeType.LOOP,
      x: 1560,
      y: 180,
      data: { variableName: "fu", items: "{{json due.result}}", limit: 60 },
    },
    {
      key: "replyCheck",
      type: NodeType.GMAIL,
      x: 1780,
      y: 240,
      data: {
        variableName: "replyCheck",
        operation: "search",
        searchFrom: "{{fu.item.email}}",
        sinceDays: 14,
        unreadOnly: false,
      },
    },
    {
      key: "noReply",
      type: NodeType.IF,
      x: 2000,
      y: 240,
      data: {
        left: "{{replyCheck.found}}",
        operator: "equals",
        right: "false",
        caseSensitive: false,
      },
    },
    {
      key: "followAi",
      type: NodeType.ANTHROPIC,
      x: 2220,
      y: 180,
      data: {
        variableName: "followAi",
        model: "claude-haiku-5-5",
        systemPrompt: FOLLOW_UP_SYSTEM,
        userPrompt:
          "This is follow-up {{fu.item.stage}} of 2.\nBusiness: {{fu.item.business}}\nProblems we found on their website: {{fu.item.note}}\nWhat we offer: {{plan.result.offer}}",
      },
    },
    {
      key: "followDraft",
      type: NodeType.CODE,
      x: 2440,
      y: 180,
      data: { variableName: "followDraft", code: FOLLOW_DRAFT_CODE },
    },
    {
      key: "logReplied",
      type: NodeType.GOOGLE_SHEETS,
      x: 2220,
      y: 340,
      data: {
        variableName: "logReplied",
        operation: "append",
        range: LOG_RANGE,
        values: logRow([
          `"'{{plan.result.today}}"`,
          "{{json plan.result.market}}",
          "{{json fu.item.placeId}}",
          "{{json fu.item.business}}",
          "{{json fu.item.email}}",
          `"replied"`,
          `""`,
          "{{json fu.item.subject}}",
          `"Reply found before follow-up {{fu.item.stage}}"`,
        ]),
      },
    },
    {
      key: "batch",
      type: NodeType.CODE,
      x: 1780,
      y: 520,
      data: { variableName: "batch", code: BATCH_CODE },
    },
    {
      key: "hasBatch",
      type: NodeType.IF,
      x: 2000,
      y: 520,
      data: {
        left: "{{batch.result.count}}",
        operator: "greater_than",
        right: "0",
        caseSensitive: false,
      },
    },
    {
      key: "review",
      type: NodeType.APPROVAL,
      x: 2220,
      y: 520,
      data: {
        variableName: "review",
        title:
          "Send {{batch.result.count}} outreach emails ({{plan.result.query}})",
        details:
          "{{batch.result.text}}\n\n==========\nYour signature is added under each email.\nApprove to send them all. To skip some, write their numbers in the note, e.g. 2, 5. Reject sends nothing.",
        timeout: "8h",
      },
    },
    {
      key: "approved",
      type: NodeType.CODE,
      x: 2440,
      y: 520,
      data: { variableName: "approved", code: APPROVED_CODE },
    },
    {
      key: "sendLoop",
      type: NodeType.LOOP,
      x: 2660,
      y: 520,
      data: {
        variableName: "out",
        items: "{{json approved.result}}",
        limit: 60,
      },
    },
    {
      key: "send",
      type: NodeType.GMAIL,
      x: 2880,
      y: 460,
      data: {
        variableName: "sent",
        operation: "send",
        to: "{{out.item.to}}",
        subject: "{{out.item.subject}}",
        format: "text",
        fromName: "{{plan.result.sender}} from {{plan.result.agency}}",
        body: "{{out.item.body}}\n\n{{plan.result.signature}}",
        inReplyTo: "{{out.item.inReplyTo}}",
      },
    },
    {
      key: "logSend",
      type: NodeType.GOOGLE_SHEETS,
      x: 3100,
      y: 460,
      data: {
        variableName: "logSend",
        operation: "append",
        range: LOG_RANGE,
        values: logRow([
          `"'{{plan.result.today}}"`,
          "{{json plan.result.market}}",
          "{{json out.item.placeId}}",
          "{{json out.item.business}}",
          "{{json out.item.to}}",
          "{{json out.item.event}}",
          "{{json sent.messageId}}",
          "{{json out.item.subject}}",
          "{{json out.item.note}}",
        ]),
      },
    },
  ],
  edges: [
    ["schedule", "plan"],
    ["plan", "maps"],
    ["maps", "crm"],
    ["crm", "fresh"],
    ["fresh", "leads"],
    ["leads", "audit", "each"],
    ["audit", "isNew"],
    ["isNew", "ifNew"],
    ["ifNew", "pitch", "true"],
    ["pitch", "draft"],
    ["leads", "due", "done"],
    ["due", "followLoop"],
    ["followLoop", "replyCheck", "each"],
    ["replyCheck", "noReply"],
    ["noReply", "followAi", "true"],
    ["followAi", "followDraft"],
    ["noReply", "logReplied", "false"],
    ["followLoop", "batch", "done"],
    ["batch", "hasBatch"],
    ["hasBatch", "review", "true"],
    ["review", "approved", "approved"],
    ["approved", "sendLoop"],
    ["sendLoop", "send", "each"],
    ["send", "logSend"],
  ],
};

export const OUTREACH_TEMPLATES: WorkflowTemplate[] = [dailyOutreach];
