import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import nodemailer from "nodemailer";

type MailServer = { host: string; port: number };

export type GmailAccount = {
  email: string;
  appPassword: string;
  /** Address shown as the sender, e.g. an alias of this mailbox */
  fromEmail?: string;
  smtp: MailServer;
  imap: MailServer;
};

const GMAIL_SMTP: MailServer = { host: "smtp.gmail.com", port: 465 };
const GMAIL_IMAP: MailServer = { host: "imap.gmail.com", port: 993 };

/** "smtp.example.com" or "smtp.example.com:587"; empty means Gmail. */
const parseServer = (
  value: unknown,
  fallback: MailServer,
  label: string,
): MailServer => {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return fallback;
  const match = raw.match(/^([a-z0-9.-]+)(?::(\d{1,5}))?$/i);
  const port = match?.[2] ? Number(match[2]) : fallback.port;
  if (!match || port < 1 || port > 65_535) {
    throw new Error(
      `${label} server must look like mail.example.com or mail.example.com:${fallback.port}`,
    );
  }
  return { host: match[1].toLowerCase(), port };
};

export const isGmailServer = (account: GmailAccount) =>
  account.smtp.host === GMAIL_SMTP.host;

export const parseGmailCredential = (secret: string): GmailAccount => {
  const parsed = JSON.parse(secret) as Record<string, unknown>;
  const email = typeof parsed.email === "string" ? parsed.email.trim() : "";
  const password =
    typeof parsed.appPassword === "string" ? parsed.appPassword : "";
  if (!email || !password) {
    throw new Error("Email credential needs an email and a password");
  }
  const smtp = parseServer(parsed.smtpServer, GMAIL_SMTP, "SMTP");
  const imap = parseServer(parsed.imapServer, GMAIL_IMAP, "IMAP");
  const fromEmail =
    typeof parsed.fromEmail === "string" ? parsed.fromEmail.trim() : "";
  if (fromEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
    throw new Error("Send-as address is not a valid email");
  }
  return {
    email,
    // Google shows app passwords in groups of four; real passwords keep their spaces
    appPassword:
      smtp.host === GMAIL_SMTP.host ? password.replace(/\s+/g, "") : password,
    fromEmail: fromEmail || undefined,
    smtp,
    imap,
  };
};

export const sendGmail = async (
  account: GmailAccount,
  mail: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
    fromName?: string;
    inReplyTo?: string;
  },
) => {
  const transport = nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    // 465 is TLS from the start; other ports must upgrade with STARTTLS
    secure: account.smtp.port === 465,
    requireTLS: account.smtp.port !== 465,
    auth: { user: account.email, pass: account.appPassword },
  });
  const sender = account.fromEmail ?? account.email;
  const info = await transport.sendMail({
    from: mail.fromName
      ? `"${mail.fromName.replace(/"/g, "")}" <${sender}>`
      : sender,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    ...(mail.inReplyTo
      ? { inReplyTo: mail.inReplyTo, references: mail.inReplyTo }
      : {}),
  });
  return { messageId: info.messageId, accepted: info.accepted.map(String) };
};

export type MailSummary = {
  uid: number;
  messageId: string;
  from: string;
  fromName: string;
  to: string;
  subject: string;
  date: string;
  text: string;
  inReplyTo?: string;
};

const withInbox = async <T>(
  account: GmailAccount,
  fn: (client: ImapFlow) => Promise<T>,
) => {
  const client = new ImapFlow({
    host: account.imap.host,
    port: account.imap.port,
    // 993 is TLS from the start; other ports must upgrade with STARTTLS
    secure: account.imap.port === 993,
    doSTARTTLS: account.imap.port === 993 ? undefined : true,
    auth: { user: account.email, pass: account.appPassword },
    logger: false,
  });
  await client.connect();
  const lock = await client.getMailboxLock("INBOX");
  try {
    return await fn(client);
  } finally {
    lock.release();
    await client.logout().catch(() => undefined);
  }
};

const summarise = async (uid: number, source: Buffer): Promise<MailSummary> => {
  const mail = await simpleParser(source);
  const from = mail.from?.value?.[0];
  const toValue = Array.isArray(mail.to) ? mail.to[0] : mail.to;
  return {
    uid,
    messageId: mail.messageId ?? "",
    from: from?.address ?? "",
    fromName: from?.name ?? "",
    to: toValue?.text ?? "",
    subject: mail.subject ?? "",
    date: (mail.date ?? new Date()).toISOString(),
    // Drop the quoted thread below a reply so AI steps see only the new text
    text: (mail.text ?? "")
      .split(/\n(?:On .+wrote:|>)/)[0]
      .trim()
      .slice(0, 20_000),
    inReplyTo: typeof mail.inReplyTo === "string" ? mail.inReplyTo : undefined,
  };
};

export const searchGmail = async (
  account: GmailAccount,
  query: {
    from?: string;
    subject?: string;
    sinceDays?: number;
    unreadOnly?: boolean;
    limit?: number;
  },
) =>
  withInbox(account, async (client) => {
    const criteria: Record<string, unknown> = {};
    if (query.from) criteria.from = query.from;
    if (query.subject) criteria.subject = query.subject;
    if (query.sinceDays)
      criteria.since = new Date(Date.now() - query.sinceDays * 86_400_000);
    if (query.unreadOnly) criteria.seen = false;

    const uids =
      (await client.search(
        Object.keys(criteria).length ? criteria : { all: true },
        { uid: true },
      )) || [];
    const latest = uids.slice(-(query.limit ?? 10));
    const messages: MailSummary[] = [];
    for (const uid of latest) {
      const msg = await client.fetchOne(
        String(uid),
        { source: true },
        { uid: true },
      );
      const source = msg ? msg.source : undefined;
      if (source) messages.push(await summarise(uid, source));
    }
    return messages.reverse();
  });

/** New messages after `afterUid`; returns the newest uid seen. */
export const fetchNewGmail = async (
  account: GmailAccount,
  afterUid: number,
  limit = 10,
) =>
  withInbox(account, async (client) => {
    const status =
      client.mailbox && typeof client.mailbox === "object"
        ? client.mailbox
        : null;
    const uidNext = status?.uidNext ?? 1;
    if (afterUid <= 0) {
      // First poll: start from now, don't replay the whole inbox
      return { messages: [] as MailSummary[], lastUid: uidNext - 1 };
    }
    const uids = (
      (await client.search({ uid: `${afterUid + 1}:*` }, { uid: true })) || []
    ).filter((u) => u > afterUid);
    const messages: MailSummary[] = [];
    for (const uid of uids.slice(0, limit)) {
      const msg = await client.fetchOne(
        String(uid),
        { source: true },
        { uid: true },
      );
      const source = msg ? msg.source : undefined;
      if (source) messages.push(await summarise(uid, source));
    }
    const lastUid = uids.length ? Math.max(...uids.slice(0, limit)) : afterUid;
    return { messages, lastUid };
  });
