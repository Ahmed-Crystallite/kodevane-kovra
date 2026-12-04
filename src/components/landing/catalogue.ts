import {
  CalendarClockIcon,
  CodeXmlIcon,
  FileScanIcon,
  GaugeIcon,
  GitForkIcon,
  GlobeIcon,
  HourglassIcon,
  type LucideIcon,
  MousePointerClickIcon,
  RepeatIcon,
  UserCheckIcon,
  WebhookIcon,
} from "lucide-react";

export type NodeIcon = LucideIcon | string;

export interface CatalogueNode {
  name: string;
  detail: string;
  icon: NodeIcon;
}

export interface CatalogueGroup {
  id: string;
  title: string;
  blurb: string;
  nodes: CatalogueNode[];
}

export const ICONS = {
  manual: MousePointerClickIcon,
  schedule: CalendarClockIcon,
  webhook: WebhookIcon,
  googleForm: "/logos/googleform.svg",
  stripe: "/logos/stripe.svg",
  inbox: "/logos/gmail.svg",
  http: GlobeIcon,
  anthropic: "/logos/anthropic.svg",
  openai: "/logos/openai.svg",
  gemini: "/logos/gemini.svg",
  readFile: FileScanIcon,
  maps: "/logos/googlemaps.svg",
  audit: GaugeIcon,
  gmail: "/logos/gmail.svg",
  resend: "/logos/email.svg",
  telegram: "/logos/telegram.svg",
  slack: "/logos/slack.svg",
  discord: "/logos/discord.svg",
  sheets: "/logos/googlesheets.svg",
  netlify: "/logos/netlify.svg",
  ifNode: GitForkIcon,
  loop: RepeatIcon,
  approval: UserCheckIcon,
  code: CodeXmlIcon,
  wait: HourglassIcon,
} satisfies Record<string, NodeIcon>;

export const CATALOGUE: CatalogueGroup[] = [
  {
    id: "triggers",
    title: "Triggers",
    blurb: "What starts a run.",
    nodes: [
      {
        name: "Manual",
        detail: "Run it yourself from the editor",
        icon: ICONS.manual,
      },
      {
        name: "Schedule",
        detail: "Cron with presets and a time zone",
        icon: ICONS.schedule,
      },
      {
        name: "Webhook",
        detail: "A secret URL any app can call",
        icon: ICONS.webhook,
      },
      {
        name: "Google Form",
        detail: "Runs on each new response",
        icon: ICONS.googleForm,
      },
      {
        name: "Stripe",
        detail: "Events with the signature verified",
        icon: ICONS.stripe,
      },
      {
        name: "Email received",
        detail: "New mail in your Gmail",
        icon: ICONS.inbox,
      },
    ],
  },
  {
    id: "actions",
    title: "Actions",
    blurb: "The work each step does.",
    nodes: [
      {
        name: "HTTP Request",
        detail: "Headers, bearer or basic auth",
        icon: ICONS.http,
      },
      {
        name: "Claude",
        detail: "Pick the model per step",
        icon: ICONS.anthropic,
      },
      { name: "OpenAI", detail: "Pick the model per step", icon: ICONS.openai },
      { name: "Gemini", detail: "Pick the model per step", icon: ICONS.gemini },
      {
        name: "Read file with AI",
        detail: "Images and PDFs to text",
        icon: ICONS.readFile,
      },
      {
        name: "Google Maps search",
        detail: "Places with phone and website",
        icon: ICONS.maps,
      },
      {
        name: "Website audit",
        detail: "HTTPS, mobile, speed, contact",
        icon: ICONS.audit,
      },
      {
        name: "Gmail",
        detail: "Send or search your mailbox",
        icon: ICONS.gmail,
      },
      {
        name: "Email via Resend",
        detail: "Send from your own domain",
        icon: ICONS.resend,
      },
      {
        name: "Telegram",
        detail: "Message from your bot",
        icon: ICONS.telegram,
      },
      { name: "Slack", detail: "Post to a channel", icon: ICONS.slack },
      { name: "Discord", detail: "Post to a channel", icon: ICONS.discord },
      {
        name: "Google Sheets",
        detail: "Append a row or read rows",
        icon: ICONS.sheets,
      },
      {
        name: "Deploy to Netlify",
        detail: "Publish a site, get the URL",
        icon: ICONS.netlify,
      },
    ],
  },
  {
    id: "flow",
    title: "Flow control",
    blurb: "How steps connect.",
    nodes: [
      { name: "If", detail: "True and false branches", icon: ICONS.ifNode },
      { name: "Loop", detail: "Run steps for each item", icon: ICONS.loop },
      {
        name: "Approval",
        detail: "Pause until you approve",
        icon: ICONS.approval,
      },
      { name: "Code", detail: "A few lines of JavaScript", icon: ICONS.code },
      { name: "Wait", detail: "Seconds to days", icon: ICONS.wait },
    ],
  },
];
