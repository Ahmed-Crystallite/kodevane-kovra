import { CredentialType } from "@/generated/prisma";

type CredentialMeta = {
  label: string;
  logo: string;
  valueLabel: string;
  placeholder: string;
  help?: string;
  multiline?: boolean;
  /** Several inputs, saved together as one JSON secret */
  fields?: {
    name: string;
    label: string;
    placeholder: string;
    secret?: boolean;
    optional?: boolean;
  }[];
};

export const credentialMeta: Record<CredentialType, CredentialMeta> = {
  [CredentialType.OPENAI]: {
    label: "OpenAI",
    logo: "/logos/openai.svg",
    valueLabel: "API key",
    placeholder: "sk-...",
  },
  [CredentialType.ANTHROPIC]: {
    label: "Anthropic",
    logo: "/logos/anthropic.svg",
    valueLabel: "API key",
    placeholder: "sk-ant-...",
  },
  [CredentialType.GEMINI]: {
    label: "Gemini",
    logo: "/logos/gemini.svg",
    valueLabel: "API key",
    placeholder: "AIza...",
  },
  [CredentialType.TELEGRAM]: {
    label: "Telegram bot",
    logo: "/logos/telegram.svg",
    valueLabel: "Bot token",
    placeholder: "123456789:AA...",
    help: "Create a bot with @BotFather in Telegram and paste the token it gives you.",
  },
  [CredentialType.RESEND]: {
    label: "Resend (email)",
    logo: "/logos/email.svg",
    valueLabel: "API key",
    placeholder: "re_...",
    help: "resend.com → API Keys. Free plan sends 100 emails a day.",
  },
  [CredentialType.GOOGLE_SERVICE_ACCOUNT]: {
    label: "Google service account",
    logo: "/logos/googlesheets.svg",
    valueLabel: "Service account JSON key",
    placeholder:
      '{ "type": "service_account", "client_email": "...", "private_key": "..." }',
    help: "Google Cloud console → IAM → Service accounts → Keys → Add key (JSON). Enable the Google Sheets API, then share your sheet with the account's email.",
    multiline: true,
  },
  [CredentialType.GMAIL]: {
    label: "Gmail or other mailbox",
    logo: "/logos/gmail.svg",
    valueLabel: "Email account",
    placeholder: "",
    help: "Gmail: leave the servers empty and use a Google App Password (Google Account → Security → 2-Step Verification → App passwords). Other providers: use the mailbox password and their servers, e.g. Hostinger: smtp.hostinger.com:465 and imap.hostinger.com:993. Sends over SMTP and reads the inbox over IMAP.",
    fields: [
      { name: "email", label: "Email address", placeholder: "you@gmail.com" },
      {
        name: "appPassword",
        label: "Password (app password for Gmail)",
        placeholder: "abcd efgh ijkl mnop",
        secret: true,
      },
      {
        name: "smtpServer",
        label: "SMTP server",
        placeholder: "smtp.hostinger.com:465 (empty for Gmail)",
        optional: true,
      },
      {
        name: "imapServer",
        label: "IMAP server",
        placeholder: "imap.hostinger.com:993 (empty for Gmail)",
        optional: true,
      },
      {
        name: "fromEmail",
        label: "Send as",
        placeholder: "An alias of this mailbox, e.g. sales@yourdomain.com",
        optional: true,
      },
    ],
  },
  [CredentialType.GOOGLE_MAPS]: {
    label: "Google Maps",
    logo: "/logos/googlemaps.svg",
    valueLabel: "API key",
    placeholder: "AIza...",
    help: "Google Cloud console → APIs & Services → enable Places API (New) → Credentials → Create API key.",
  },
  [CredentialType.NETLIFY]: {
    label: "Netlify",
    logo: "/logos/netlify.svg",
    valueLabel: "Personal access token",
    placeholder: "nfp_...",
    help: "Netlify → User settings → Applications → Personal access tokens → New access token.",
  },
};

export const credentialLogos = Object.fromEntries(
  Object.entries(credentialMeta).map(([type, meta]) => [type, meta.logo]),
) as Record<CredentialType, string>;

export const credentialLabels = Object.fromEntries(
  Object.entries(credentialMeta).map(([type, meta]) => [type, meta.label]),
) as Record<CredentialType, string>;
