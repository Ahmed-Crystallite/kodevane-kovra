import {
  CalendarClockIcon,
  CodeXmlIcon,
  FileScanIcon,
  FolderOpenIcon,
  GitForkIcon,
  HourglassIcon,
  type LucideIcon,
  RepeatIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
  WebhookIcon,
} from "lucide-react";
import { CredentialType, NodeType } from "@/generated/prisma";

/* ---------------------------------- Fields --------------------------------- */

type FieldBase = {
  name: string;
  label: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  /** Only show (and validate) when another field has one of these values */
  showWhen?: { field: string; in: string[] };
};

export type NodeField =
  | (FieldBase & { type: "text" | "textarea" | "code" | "json" | "number" })
  | (FieldBase & { type: "variable" })
  | (FieldBase & {
      type: "select";
      options: { label: string; value: string }[];
      defaultValue: string;
    })
  | (FieldBase & { type: "credential"; credentialType: CredentialType })
  | (FieldBase & { type: "switch"; defaultValue?: boolean })
  | (FieldBase & { type: "timezone" })
  | (FieldBase & { type: "webhook-url" });

export type NodeDefinition = {
  type: NodeType;
  kind: "trigger" | "action";
  label: string;
  /** Text shown in the node picker */
  description: string;
  keywords?: string;
  icon: LucideIcon | string;
  /** Default variable name suggestion */
  variablePrefix?: string;
  fields: NodeField[];
  /** Extra source handles; default is one output */
  outputs?: { id: string; label: string }[];
  /** Variables later nodes can use, shown in the dialog */
  hints?: (data: Record<string, unknown>) => string[];
  summary: (data: Record<string, unknown>) => string | undefined;
  /** Generated on first open (e.g. secrets) */
  init?: () => Record<string, unknown>;
};

const variableField = (description?: string): NodeField => ({
  type: "variable",
  name: "variableName",
  label: "Variable name",
  required: true,
  description,
});

const str = (v: unknown) => (typeof v === "string" ? v : "");
const clip = (v: string, n = 40) => (v.length > n ? `${v.slice(0, n)}…` : v);

/* -------------------------------- Schedule ---------------------------------- */

export const SCHEDULE_PRESETS = [
  { label: "Every 5 minutes", value: "*/5 * * * *" },
  { label: "Every 15 minutes", value: "*/15 * * * *" },
  { label: "Every hour", value: "0 * * * *" },
  { label: "Every day at 09:00", value: "0 9 * * *" },
  { label: "Weekdays at 09:00", value: "0 9 * * 1-5" },
  { label: "Every Monday at 09:00", value: "0 9 * * 1" },
  { label: "First of the month at 09:00", value: "0 9 1 * *" },
  { label: "Custom cron expression", value: "custom" },
];

export const resolveSchedule = (data: Record<string, unknown>) => {
  const schedule = str(data.schedule) || SCHEDULE_PRESETS[3].value;
  return schedule === "custom" ? str(data.cron).trim() : schedule;
};

/* -------------------------------- Registry ---------------------------------- */

export const NODE_DEFINITIONS: Partial<Record<NodeType, NodeDefinition>> = {
  [NodeType.SCHEDULE_TRIGGER]: {
    type: NodeType.SCHEDULE_TRIGGER,
    kind: "trigger",
    label: "Schedule",
    description: "Run on a timetable, from every few minutes to monthly.",
    keywords: "cron timer interval every daily hourly",
    icon: CalendarClockIcon,
    fields: [
      {
        type: "select",
        name: "schedule",
        label: "Runs",
        options: SCHEDULE_PRESETS,
        defaultValue: SCHEDULE_PRESETS[3].value,
      },
      {
        type: "text",
        name: "cron",
        label: "Cron expression",
        placeholder: "30 8 * * 1-5",
        required: true,
        description:
          "minute hour day month weekday. Example: 30 8 * * 1-5 is 08:30 on weekdays.",
        showWhen: { field: "schedule", in: ["custom"] },
      },
      {
        type: "timezone",
        name: "timezone",
        label: "Time zone",
        required: true,
      },
    ],
    hints: () => ["{{schedule.firedAt}}"],
    summary: (data) => {
      const cron = resolveSchedule(data);
      const preset = SCHEDULE_PRESETS.find((p) => p.value === cron);
      return preset ? preset.label : cron ? `Cron: ${cron}` : undefined;
    },
  },
  [NodeType.WEBHOOK_TRIGGER]: {
    type: NodeType.WEBHOOK_TRIGGER,
    kind: "trigger",
    label: "Webhook",
    description: "Start from any app that can call a URL.",
    keywords: "http api callback post url endpoint",
    icon: WebhookIcon,
    fields: [
      {
        type: "webhook-url",
        name: "token",
        label: "Webhook URL",
        description:
          "Send a GET or POST request here. Keep it private: the token in it is the password.",
      },
    ],
    hints: () => [
      "{{webhook.body}}",
      "{{webhook.query}}",
      "{{webhook.headers}}",
      "{{webhook.method}}",
    ],
    init: () => ({ token: crypto.randomUUID().replaceAll("-", "") }),
    summary: () => "On incoming request",
  },
  [NodeType.IF]: {
    type: NodeType.IF,
    kind: "action",
    label: "If",
    description: "Split the flow: true goes one way, false the other.",
    keywords: "condition filter branch switch compare",
    icon: GitForkIcon,
    outputs: [
      { id: "true", label: "true" },
      { id: "false", label: "false" },
    ],
    fields: [
      {
        type: "text",
        name: "left",
        label: "Value",
        placeholder: "{{myHttp.httpResponse.status}}",
        required: true,
      },
      {
        type: "select",
        name: "operator",
        label: "Condition",
        defaultValue: "equals",
        options: [
          { label: "equals", value: "equals" },
          { label: "does not equal", value: "not_equals" },
          { label: "contains", value: "contains" },
          { label: "does not contain", value: "not_contains" },
          { label: "starts with", value: "starts_with" },
          { label: "is greater than", value: "greater_than" },
          { label: "is less than", value: "less_than" },
          { label: "is empty", value: "is_empty" },
          { label: "is not empty", value: "is_not_empty" },
          { label: "is true", value: "is_true" },
        ],
      },
      {
        type: "text",
        name: "right",
        label: "Compare with",
        placeholder: "200",
        showWhen: {
          field: "operator",
          in: [
            "equals",
            "not_equals",
            "contains",
            "not_contains",
            "starts_with",
            "greater_than",
            "less_than",
          ],
        },
      },
      {
        type: "switch",
        name: "caseSensitive",
        label: "Case sensitive",
        defaultValue: false,
      },
    ],
    summary: (data) =>
      data.left
        ? clip(
            `${str(data.left)} ${str(data.operator).replaceAll("_", " ")} ${str(data.right)}`,
          )
        : undefined,
  },
  [NodeType.CODE]: {
    type: NodeType.CODE,
    kind: "action",
    label: "Code",
    description: "Transform data with a few lines of JavaScript.",
    keywords: "javascript js function script transform",
    icon: CodeXmlIcon,
    variablePrefix: "myCode",
    fields: [
      variableField(),
      {
        type: "code",
        name: "code",
        label: "JavaScript",
        required: true,
        placeholder:
          "const items = $input.myHttp.httpResponse.data;\nreturn items.filter((i) => i.active).length;",
        description:
          "Earlier results are in $input. Return a value; console.log works. Runs in a sandbox with no network: use the HTTP Request node for web calls. 5 second limit.",
      },
    ],
    hints: (d) => [`{{${str(d.variableName) || "myCode"}.result}}`],
    summary: (data) => (data.code ? "Runs JavaScript" : undefined),
  },
  [NodeType.WAIT]: {
    type: NodeType.WAIT,
    kind: "action",
    label: "Wait",
    description: "Pause before the next step, from seconds to days.",
    keywords: "delay sleep pause timer",
    icon: HourglassIcon,
    fields: [
      {
        type: "number",
        name: "amount",
        label: "Duration",
        required: true,
        placeholder: "10",
      },
      {
        type: "select",
        name: "unit",
        label: "Unit",
        defaultValue: "m",
        options: [
          { label: "Seconds", value: "s" },
          { label: "Minutes", value: "m" },
          { label: "Hours", value: "h" },
          { label: "Days", value: "d" },
        ],
      },
    ],
    summary: (data) => {
      if (!data.amount) return undefined;
      const units: Record<string, string> = {
        s: "sec",
        m: "min",
        h: "hr",
        d: "day",
      };
      return `Wait ${data.amount} ${units[str(data.unit) || "m"]}`;
    },
  },
  [NodeType.TELEGRAM]: {
    type: NodeType.TELEGRAM,
    kind: "action",
    label: "Telegram",
    description: "Send a message from your Telegram bot.",
    keywords: "bot chat message notify",
    icon: "/logos/telegram.svg",
    variablePrefix: "myTelegram",
    fields: [
      variableField(),
      {
        type: "credential",
        name: "credentialId",
        label: "Bot token",
        credentialType: CredentialType.TELEGRAM,
        required: true,
      },
      {
        type: "text",
        name: "chatId",
        label: "Chat ID",
        placeholder: "123456789 or @channelname",
        required: true,
        description:
          "Message your bot, then open api.telegram.org/bot<token>/getUpdates to find the chat id.",
      },
      {
        type: "textarea",
        name: "text",
        label: "Message",
        placeholder: "New signup: {{webhook.body.email}}",
        required: true,
      },
      {
        type: "select",
        name: "parseMode",
        label: "Formatting",
        defaultValue: "none",
        options: [
          { label: "Plain text", value: "none" },
          { label: "HTML", value: "HTML" },
          { label: "MarkdownV2", value: "MarkdownV2" },
        ],
      },
      {
        type: "switch",
        name: "silent",
        label: "Send silently",
        defaultValue: false,
      },
    ],
    hints: (d) => [`{{${str(d.variableName) || "myTelegram"}.messageId}}`],
    summary: (data) =>
      data.text ? `Send: ${clip(str(data.text))}` : undefined,
  },
  [NodeType.EMAIL]: {
    type: NodeType.EMAIL,
    kind: "action",
    label: "Email",
    description: "Send an email through Resend.",
    keywords: "mail resend smtp send notify",
    icon: "/logos/email.svg",
    variablePrefix: "myEmail",
    fields: [
      variableField(),
      {
        type: "credential",
        name: "credentialId",
        label: "Resend API key",
        credentialType: CredentialType.RESEND,
        required: true,
      },
      {
        type: "text",
        name: "from",
        label: "From",
        placeholder: "Your Name <hello@yourdomain.com>",
        required: true,
        description:
          "Must be on a domain you verified in Resend (onboarding@resend.dev works for testing).",
      },
      {
        type: "text",
        name: "to",
        label: "To",
        placeholder: "you@example.com, {{googleForm.respondentEmail}}",
        required: true,
        description: "Separate several addresses with commas.",
      },
      {
        type: "text",
        name: "subject",
        label: "Subject",
        required: true,
        placeholder: "Daily report",
      },
      {
        type: "select",
        name: "format",
        label: "Format",
        defaultValue: "text",
        options: [
          { label: "Plain text", value: "text" },
          { label: "HTML", value: "html" },
        ],
      },
      {
        type: "textarea",
        name: "body",
        label: "Body",
        placeholder: "{{myAi.text}}",
      },
    ],
    hints: (d) => [`{{${str(d.variableName) || "myEmail"}.id}}`],
    summary: (data) =>
      data.subject ? `Subject: ${clip(str(data.subject))}` : undefined,
  },
  [NodeType.GOOGLE_SHEETS]: {
    type: NodeType.GOOGLE_SHEETS,
    kind: "action",
    label: "Google Sheets",
    description: "Add a row to a sheet or read its rows.",
    keywords: "spreadsheet google sheet row append table",
    icon: "/logos/googlesheets.svg",
    variablePrefix: "mySheet",
    fields: [
      variableField(),
      {
        type: "credential",
        name: "credentialId",
        label: "Service account",
        credentialType: CredentialType.GOOGLE_SERVICE_ACCOUNT,
        required: true,
        description:
          "Share the sheet with the service account's email as an Editor.",
      },
      {
        type: "select",
        name: "operation",
        label: "Action",
        defaultValue: "append",
        options: [
          { label: "Append a row", value: "append" },
          { label: "Read rows", value: "read" },
        ],
      },
      {
        type: "text",
        name: "spreadsheetId",
        label: "Spreadsheet",
        placeholder: "Paste the sheet URL or its id",
        required: true,
      },
      {
        type: "text",
        name: "range",
        label: "Sheet / range",
        placeholder: "Sheet1 or Sheet1!A:D",
      },
      {
        type: "json",
        name: "values",
        label: "Row values",
        placeholder: '["{{googleForm.respondentEmail}}", "{{myAi.text}}"]',
        required: true,
        description: "A JSON array, one item per column.",
        showWhen: { field: "operation", in: ["append"] },
      },
    ],
    hints: (d) =>
      d.operation === "read"
        ? [
            `{{json ${str(d.variableName) || "mySheet"}.records}}`,
            `{{${str(d.variableName) || "mySheet"}.count}}`,
          ]
        : [`{{${str(d.variableName) || "mySheet"}.updatedRange}}`],
    summary: (data) =>
      data.spreadsheetId
        ? data.operation === "read"
          ? "Read rows"
          : "Append a row"
        : undefined,
  },
  [NodeType.GMAIL_TRIGGER]: {
    type: NodeType.GMAIL_TRIGGER,
    kind: "trigger",
    label: "Email received",
    description: "Start when a new email lands in a Gmail inbox.",
    keywords: "gmail inbox reply incoming mail imap",
    icon: "/logos/gmail.svg",
    fields: [
      {
        type: "credential",
        name: "credentialId",
        label: "Gmail account",
        credentialType: CredentialType.GMAIL,
        required: true,
      },
      {
        type: "text",
        name: "fromContains",
        label: "From contains",
        placeholder: "@clinic.com (optional)",
      },
      {
        type: "text",
        name: "subjectContains",
        label: "Subject contains",
        placeholder: "Re: (optional)",
      },
      {
        type: "switch",
        name: "repliesOnly",
        label: "Only replies to emails I sent",
        defaultValue: false,
      },
    ],
    hints: () => [
      "{{email.from}}",
      "{{email.fromName}}",
      "{{email.subject}}",
      "{{email.text}}",
      "{{email.messageId}}",
    ],
    summary: (data) =>
      data.credentialId
        ? data.fromContains
          ? `From ${clip(str(data.fromContains), 28)}`
          : "Checks every 2 minutes"
        : undefined,
  },
  [NodeType.LOOP]: {
    type: NodeType.LOOP,
    kind: "action",
    label: "Loop",
    description:
      'Run the steps on "each" once per item, then continue on "done".',
    keywords: "for each iterate list array repeat batch",
    icon: RepeatIcon,
    variablePrefix: "lead",
    outputs: [
      { id: "each", label: "each" },
      { id: "done", label: "done" },
    ],
    fields: [
      variableField(
        "Inside the loop this holds the current item; after it, all results.",
      ),
      {
        type: "textarea",
        name: "items",
        label: "Items",
        placeholder: "{{json myMaps.places}}",
        required: true,
        description: "A JSON array, or plain text with one item per line.",
      },
      {
        type: "number",
        name: "limit",
        label: "Max items",
        placeholder: "100",
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "lead";
      return [`{{${v}.item}}`, `{{${v}.index}}`, `{{${v}.count}}`];
    },
    summary: (data) =>
      data.items ? `Each of ${clip(str(data.items), 30)}` : undefined,
  },
  [NodeType.APPROVAL]: {
    type: NodeType.APPROVAL,
    kind: "action",
    label: "Wait for approval",
    description: "Pause until you approve or reject it in the Approvals inbox.",
    keywords: "human review confirm manual check pause gate",
    icon: ShieldCheckIcon,
    variablePrefix: "review",
    outputs: [
      { id: "approved", label: "approved" },
      { id: "rejected", label: "rejected" },
    ],
    fields: [
      variableField(),
      {
        type: "text",
        name: "title",
        label: "What needs approval",
        placeholder: "Send demo to {{email.fromName}}?",
        required: true,
      },
      {
        type: "textarea",
        name: "details",
        label: "Details",
        placeholder: "{{myAi.text}}",
        description:
          "Shown in the inbox so you can decide without opening the run.",
      },
      {
        type: "text",
        name: "link",
        label: "Link to check",
        placeholder: "{{mySite.url}}",
      },
      {
        type: "select",
        name: "timeout",
        label: "If nobody answers",
        defaultValue: "7d",
        options: [
          { label: "Reject after 1 day", value: "1d" },
          { label: "Reject after 3 days", value: "3d" },
          { label: "Reject after 7 days", value: "7d" },
          { label: "Reject after 30 days", value: "30d" },
        ],
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "review";
      return [`{{${v}.decision}}`, `{{${v}.note}}`];
    },
    summary: (data) => (data.title ? clip(str(data.title)) : undefined),
  },
  [NodeType.GMAIL]: {
    type: NodeType.GMAIL,
    kind: "action",
    label: "Gmail",
    description: "Send from your Gmail, or search the inbox for replies.",
    keywords: "gmail email send mail search inbox reply outreach",
    icon: "/logos/gmail.svg",
    variablePrefix: "myGmail",
    fields: [
      variableField(),
      {
        type: "credential",
        name: "credentialId",
        label: "Gmail account",
        credentialType: CredentialType.GMAIL,
        required: true,
      },
      {
        type: "select",
        name: "operation",
        label: "Action",
        defaultValue: "send",
        options: [
          { label: "Send an email", value: "send" },
          { label: "Search the inbox", value: "search" },
        ],
      },
      {
        type: "text",
        name: "to",
        label: "To",
        placeholder: "{{audit.email}}",
        required: true,
        showWhen: { field: "operation", in: ["send"] },
      },
      {
        type: "text",
        name: "subject",
        label: "Subject",
        placeholder: "Quick note about {{lead.item.name}}'s website",
        required: true,
        showWhen: { field: "operation", in: ["send"] },
      },
      {
        type: "select",
        name: "format",
        label: "Format",
        defaultValue: "text",
        options: [
          { label: "Plain text", value: "text" },
          { label: "HTML", value: "html" },
        ],
        showWhen: { field: "operation", in: ["send"] },
      },
      {
        type: "textarea",
        name: "body",
        label: "Body",
        placeholder: "{{pitch.text}}",
        required: true,
        showWhen: { field: "operation", in: ["send"] },
      },
      {
        type: "text",
        name: "fromName",
        label: "Sender name",
        placeholder: "Sara from Brightline",
        showWhen: { field: "operation", in: ["send"] },
      },
      {
        type: "text",
        name: "inReplyTo",
        label: "Reply to message id",
        placeholder: "{{firstEmail.messageId}}",
        description: "Keeps a follow-up in the same thread.",
        showWhen: { field: "operation", in: ["send"] },
      },
      {
        type: "text",
        name: "searchFrom",
        label: "From",
        placeholder: "{{audit.email}}",
        showWhen: { field: "operation", in: ["search"] },
      },
      {
        type: "text",
        name: "searchSubject",
        label: "Subject contains",
        showWhen: { field: "operation", in: ["search"] },
      },
      {
        type: "number",
        name: "sinceDays",
        label: "Look back (days)",
        placeholder: "7",
        showWhen: { field: "operation", in: ["search"] },
      },
      {
        type: "switch",
        name: "unreadOnly",
        label: "Unread only",
        defaultValue: false,
        showWhen: { field: "operation", in: ["search"] },
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "myGmail";
      return d.operation === "search"
        ? [`{{${v}.count}}`, `{{${v}.found}}`, `{{json ${v}.messages}}`]
        : [`{{${v}.messageId}}`, `{{${v}.sentAt}}`];
    },
    summary: (data) =>
      data.operation === "search"
        ? data.searchFrom
          ? `Search from ${clip(str(data.searchFrom), 26)}`
          : "Search inbox"
        : data.subject
          ? `Send: ${clip(str(data.subject), 30)}`
          : undefined,
  },
  [NodeType.GOOGLE_MAPS]: {
    type: NodeType.GOOGLE_MAPS,
    kind: "action",
    label: "Google Maps",
    description: "Find businesses by search, with website, phone and rating.",
    keywords: "places leads local business search scrape prospect",
    icon: "/logos/googlemaps.svg",
    variablePrefix: "myMaps",
    fields: [
      variableField(),
      {
        type: "credential",
        name: "credentialId",
        label: "Google Maps API key",
        credentialType: CredentialType.GOOGLE_MAPS,
        required: true,
      },
      {
        type: "text",
        name: "query",
        label: "Search",
        placeholder: "dentist in Austin, TX",
        required: true,
      },
      {
        type: "number",
        name: "maxResults",
        label: "Max results",
        placeholder: "20",
        description: "Up to 60.",
      },
      {
        type: "switch",
        name: "onlyWithoutWebsite",
        label: "Only businesses without a website",
        defaultValue: false,
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "myMaps";
      return [
        `{{json ${v}.places}}`,
        `{{${v}.count}}`,
        `{{${v}.withoutWebsite}}`,
      ];
    },
    summary: (data) => (data.query ? clip(str(data.query)) : undefined),
  },
  [NodeType.WEBSITE_AUDIT]: {
    type: NodeType.WEBSITE_AUDIT,
    kind: "action",
    label: "Website audit",
    description: "Check a site for speed, mobile, SEO and booking problems.",
    keywords: "seo audit check site lighthouse pagespeed issues email finder",
    icon: ScanSearchIcon,
    variablePrefix: "audit",
    fields: [
      variableField(),
      {
        type: "text",
        name: "url",
        label: "Website",
        placeholder: "{{lead.item.website}}",
        description: "Leave empty results in hasWebsite = false.",
      },
      {
        type: "switch",
        name: "findEmails",
        label: "Find contact emails",
        defaultValue: true,
      },
      {
        type: "switch",
        name: "pageSpeed",
        label: "Run Google PageSpeed (slower)",
        defaultValue: false,
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "audit";
      return [
        `{{${v}.score}}`,
        `{{${v}.hasWebsite}}`,
        `{{${v}.email}}`,
        `{{${v}.summary}}`,
        `{{json ${v}.issues}}`,
      ];
    },
    summary: (data) => (data.url ? clip(str(data.url)) : undefined),
  },
  [NodeType.READ_FILE_AI]: {
    type: NodeType.READ_FILE_AI,
    kind: "action",
    label: "Read file with AI",
    description: "Pull text or fields out of an image or PDF.",
    keywords: "ocr pdf image scan extract invoice receipt document vision",
    icon: FileScanIcon,
    variablePrefix: "doc",
    fields: [
      variableField(),
      {
        type: "select",
        name: "provider",
        label: "AI provider",
        defaultValue: "anthropic",
        options: [
          { label: "Anthropic (Claude)", value: "anthropic" },
          { label: "Google Gemini", value: "gemini" },
          { label: "OpenAI", value: "openai" },
        ],
      },
      {
        type: "credential",
        name: "credentialId",
        label: "Anthropic key",
        credentialType: CredentialType.ANTHROPIC,
        required: true,
        showWhen: { field: "provider", in: ["anthropic"] },
      },
      {
        type: "credential",
        name: "geminiCredentialId",
        label: "Gemini key",
        credentialType: CredentialType.GEMINI,
        required: true,
        showWhen: { field: "provider", in: ["gemini"] },
      },
      {
        type: "credential",
        name: "openaiCredentialId",
        label: "OpenAI key",
        credentialType: CredentialType.OPENAI,
        required: true,
        showWhen: { field: "provider", in: ["openai"] },
      },
      {
        type: "text",
        name: "model",
        label: "Model",
        placeholder: "Provider default",
      },
      {
        type: "text",
        name: "source",
        label: "File",
        placeholder: "{{file.item.path}} or https://…/invoice.pdf",
        required: true,
        description: "A URL, or a local path when local files are enabled.",
      },
      {
        type: "textarea",
        name: "instructions",
        label: "What to extract",
        placeholder:
          "Return JSON with vendor, date, total and a list of line items.",
        description: "Ask for JSON and it is parsed for you.",
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "doc";
      return [`{{${v}.text}}`, `{{json ${v}.json}}`, `{{${v}.file}}`];
    },
    summary: (data) => (data.source ? clip(str(data.source)) : undefined),
  },
  [NodeType.READ_FOLDER]: {
    type: NodeType.READ_FOLDER,
    kind: "action",
    label: "Read folder",
    description: "List the images and PDFs in a folder on this machine.",
    keywords: "local files directory disk scan pdf images",
    icon: FolderOpenIcon,
    variablePrefix: "folder",
    fields: [
      variableField(),
      {
        type: "text",
        name: "folder",
        label: "Folder path",
        placeholder: "C:/Users/me/Documents/receipts",
        required: true,
        description:
          "Works when the server runs on your machine with ALLOW_LOCAL_FILES=true.",
      },
      {
        type: "switch",
        name: "recursive",
        label: "Include subfolders",
        defaultValue: false,
      },
      {
        type: "number",
        name: "limit",
        label: "Max files",
        placeholder: "100",
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "folder";
      return [`{{json ${v}.files}}`, `{{${v}.count}}`];
    },
    summary: (data) => (data.folder ? clip(str(data.folder)) : undefined),
  },
  [NodeType.NETLIFY_DEPLOY]: {
    type: NodeType.NETLIFY_DEPLOY,
    kind: "action",
    label: "Publish to Netlify",
    description: "Put an HTML page live on a public URL.",
    keywords: "deploy host publish website live url demo netlify",
    icon: "/logos/netlify.svg",
    variablePrefix: "mySite",
    fields: [
      variableField(),
      {
        type: "credential",
        name: "credentialId",
        label: "Netlify token",
        credentialType: CredentialType.NETLIFY,
        required: true,
      },
      {
        type: "text",
        name: "siteName",
        label: "Site name",
        placeholder: "{{lead.item.name}}-demo",
        required: true,
        description: "Same name updates the same site.",
      },
      {
        type: "textarea",
        name: "html",
        label: "HTML",
        placeholder: "{{siteAi.text}}",
        required: true,
        description: "Code fences from AI output are removed for you.",
      },
    ],
    hints: (d) => {
      const v = str(d.variableName) || "mySite";
      return [`{{${v}.url}}`, `{{${v}.siteName}}`];
    },
    summary: (data) => (data.siteName ? clip(str(data.siteName)) : undefined),
  },
};

export const getNodeDefinition = (type?: string | null) =>
  type ? NODE_DEFINITIONS[type as NodeType] : undefined;

export const isFieldVisible = (
  field: NodeField,
  values: Record<string, unknown>,
) => {
  if (!field.showWhen) return true;
  return field.showWhen.in.includes(String(values[field.showWhen.field] ?? ""));
};
