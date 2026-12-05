import { NodeType } from "@/generated/prisma";
import { OUTREACH_TEMPLATES } from "./outreach-templates";

type TemplateNode = {
  key: string;
  type: NodeType;
  x: number;
  y: number;
  data?: Record<string, unknown>;
};

type TemplateEdge = [from: string, to: string, output?: string];

export type WorkflowTemplate = {
  id: string;
  name: string;
  summary: string;
  needs: string[];
  nodes: TemplateNode[];
  edges: TemplateEdge[];
};

const PITCH_SYSTEM = `You write short cold emails for a freelance web developer.
Rules: under 110 words, plain text, no subject line, no buzzwords, no fake compliments.
Mention one or two concrete problems from the audit in plain language and why they cost the business patients or customers.
Offer to build a free demo of a better homepage. End with a simple yes/no question. Sign off with just a first name.`;

const FOLLOW_UP_SYSTEM = `You write a 2–3 sentence friendly follow-up to a cold email that got no reply.
Plain text, no pressure, no "just checking in". Restate the free demo offer in one line.`;

const DEMO_SITE_SYSTEM = `You are a senior web designer. Reply with one complete, self-contained HTML file and nothing else.
Use inline CSS only, no external scripts. Mobile-first, fast, accessible, with a clear booking or contact call to action.
Use the business details and wishes from the email. Use neutral placeholder text where details are missing.`;

const EXTRACT_INSTRUCTIONS = `Read this document and return JSON only, with these keys:
"date" (YYYY-MM-DD or empty), "vendor", "total" (number or empty), "currency", "summary" (one sentence).`;

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "lead-hunter",
    name: "Lead hunter",
    summary:
      "Find local businesses on Google Maps, audit their websites, email a pitch about the real problems, follow up after 3 days, and when someone replies, build and publish a demo site for your approval.",
    needs: [
      "Google Maps API key",
      "Gmail App Password",
      "Anthropic key",
      "Netlify token",
    ],
    nodes: [
      { key: "start", type: NodeType.MANUAL_TRIGGER, x: 0, y: 0 },
      {
        key: "maps",
        type: NodeType.GOOGLE_MAPS,
        x: 220,
        y: 0,
        data: {
          variableName: "myMaps",
          query: "dentist in Austin, TX",
          maxResults: 20,
        },
      },
      {
        key: "leads",
        type: NodeType.LOOP,
        x: 440,
        y: 0,
        data: {
          variableName: "lead",
          items: "{{json myMaps.places}}",
          limit: 20,
        },
      },
      {
        key: "audit",
        type: NodeType.WEBSITE_AUDIT,
        x: 680,
        y: -140,
        data: {
          variableName: "audit",
          url: "{{lead.item.website}}",
          findEmails: true,
          pageSpeed: false,
        },
      },
      {
        key: "hasEmail",
        type: NodeType.IF,
        x: 900,
        y: -140,
        data: {
          left: "{{audit.email}}",
          operator: "is_not_empty",
          right: "",
          caseSensitive: false,
        },
      },
      {
        key: "pitch",
        type: NodeType.ANTHROPIC,
        x: 1120,
        y: -200,
        data: {
          variableName: "pitch",
          model: "claude-sonnet-5-5",
          systemPrompt: PITCH_SYSTEM,
          userPrompt:
            "Business: {{lead.item.name}} ({{lead.item.address}})\nWebsite: {{audit.url}}\nAudit score: {{audit.score}}/100\nProblems found:\n{{audit.summary}}",
        },
      },
      {
        key: "firstEmail",
        type: NodeType.GMAIL,
        x: 1340,
        y: -200,
        data: {
          variableName: "firstEmail",
          operation: "send",
          to: "{{audit.email}}",
          subject: "A few fixes for {{lead.item.name}}'s website",
          format: "text",
          body: "{{pitch.text}}",
        },
      },
      {
        key: "wait",
        type: NodeType.WAIT,
        x: 680,
        y: 140,
        data: { amount: 3, unit: "d" },
      },
      {
        key: "sentLoop",
        type: NodeType.LOOP,
        x: 900,
        y: 140,
        data: { variableName: "sent", items: "{{json lead.results}}" },
      },
      {
        key: "wasSent",
        type: NodeType.IF,
        x: 1120,
        y: 200,
        data: {
          left: "{{sent.item.firstEmail.messageId}}",
          operator: "is_not_empty",
          right: "",
          caseSensitive: false,
        },
      },
      {
        key: "replyCheck",
        type: NodeType.GMAIL,
        x: 1340,
        y: 140,
        data: {
          variableName: "replyCheck",
          operation: "search",
          searchFrom: "{{sent.item.audit.email}}",
          sinceDays: 4,
          unreadOnly: false,
        },
      },
      {
        key: "noReply",
        type: NodeType.IF,
        x: 1560,
        y: 140,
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
        x: 1780,
        y: 80,
        data: {
          variableName: "followAi",
          model: "claude-haiku-5-5",
          systemPrompt: FOLLOW_UP_SYSTEM,
          userPrompt:
            "Website: {{sent.item.audit.url}}\nMain problems: {{sent.item.audit.summary}}",
        },
      },
      {
        key: "followUp",
        type: NodeType.GMAIL,
        x: 2000,
        y: 80,
        data: {
          variableName: "followUp",
          operation: "send",
          to: "{{sent.item.audit.email}}",
          subject: "Re: a few fixes for your website",
          format: "text",
          body: "{{followAi.text}}",
          inReplyTo: "{{sent.item.firstEmail.messageId}}",
        },
      },
      // Replies: build a demo, check it, send it
      {
        key: "reply",
        type: NodeType.GMAIL_TRIGGER,
        x: 0,
        y: 520,
        data: { repliesOnly: true },
      },
      {
        key: "siteAi",
        type: NodeType.ANTHROPIC,
        x: 220,
        y: 520,
        data: {
          variableName: "siteAi",
          model: "claude-opus-5-5",
          systemPrompt: DEMO_SITE_SYSTEM,
          userPrompt:
            "Reply from {{email.fromName}} <{{email.from}}>:\n\n{{email.text}}",
        },
      },
      {
        key: "deploy",
        type: NodeType.NETLIFY_DEPLOY,
        x: 440,
        y: 520,
        data: {
          variableName: "mySite",
          siteName: "{{email.fromName}} demo",
          html: "{{siteAi.text}}",
        },
      },
      {
        key: "review",
        type: NodeType.APPROVAL,
        x: 660,
        y: 520,
        data: {
          variableName: "review",
          title: "Send the demo to {{email.fromName}}?",
          details: "{{email.text}}",
          link: "{{mySite.url}}",
          timeout: "7d",
        },
      },
      {
        key: "sendDemo",
        type: NodeType.GMAIL,
        x: 900,
        y: 460,
        data: {
          variableName: "demoEmail",
          operation: "send",
          to: "{{email.from}}",
          subject: "Re: {{email.subject}}",
          format: "text",
          body: "Hi {{email.fromName}},\n\nHere is the demo, live now: {{mySite.url}}\n\nHappy to change anything. If you like it, I can move it to your domain this week.\n\n{{review.note}}",
          inReplyTo: "{{email.messageId}}",
        },
      },
    ],
    edges: [
      ["start", "maps"],
      ["maps", "leads"],
      ["leads", "audit", "each"],
      ["audit", "hasEmail"],
      ["hasEmail", "pitch", "true"],
      ["pitch", "firstEmail"],
      ["leads", "wait", "done"],
      ["wait", "sentLoop"],
      ["sentLoop", "wasSent", "each"],
      ["wasSent", "replyCheck", "true"],
      ["replyCheck", "noReply"],
      ["noReply", "followAi", "true"],
      ["followAi", "followUp"],
      ["reply", "siteAi"],
      ["siteAi", "deploy"],
      ["deploy", "review"],
      ["review", "sendDemo", "approved"],
    ],
  },
  {
    id: "folder-to-sheet",
    name: "Folder to Sheet",
    summary:
      "Read every image and PDF in a folder, pull out the date, vendor and total with AI, add one row per file to a Google Sheet, then email you when it's done.",
    needs: [
      "Anthropic key",
      "Google service account",
      "Gmail App Password",
      "ALLOW_LOCAL_FILES=true",
    ],
    nodes: [
      { key: "start", type: NodeType.MANUAL_TRIGGER, x: 0, y: 0 },
      {
        key: "folder",
        type: NodeType.READ_FOLDER,
        x: 220,
        y: 0,
        data: {
          variableName: "folder",
          folder: "C:/Users/you/Documents/receipts",
          recursive: false,
          limit: 100,
        },
      },
      {
        key: "files",
        type: NodeType.LOOP,
        x: 440,
        y: 0,
        data: { variableName: "file", items: "{{json folder.files}}" },
      },
      {
        key: "read",
        type: NodeType.READ_FILE_AI,
        x: 680,
        y: -110,
        data: {
          variableName: "doc",
          provider: "anthropic",
          model: "claude-sonnet-5-5",
          source: "{{file.item.path}}",
          instructions: EXTRACT_INSTRUCTIONS,
        },
      },
      {
        key: "row",
        type: NodeType.GOOGLE_SHEETS,
        x: 900,
        y: -110,
        data: {
          variableName: "mySheet",
          operation: "append",
          range: "Sheet1",
          values:
            "[{{json file.item.name}}, {{json doc.json.date}}, {{json doc.json.vendor}}, {{json doc.json.total}}, {{json doc.json.currency}}, {{json doc.json.summary}}]",
        },
      },
      {
        key: "notify",
        type: NodeType.GMAIL,
        x: 680,
        y: 110,
        data: {
          variableName: "notify",
          operation: "send",
          to: "you@example.com",
          subject: "{{file.count}} files added to your sheet",
          format: "text",
          body: "Done. {{file.count}} files from {{folder.folder}} were read and added as rows.",
        },
      },
    ],
    edges: [
      ["start", "folder"],
      ["folder", "files"],
      ["files", "read", "each"],
      ["read", "row"],
      ["files", "notify", "done"],
    ],
  },
  ...OUTREACH_TEMPLATES,
];
