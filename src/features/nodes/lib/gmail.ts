import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import nodemailer from "nodemailer";

export type GmailAccount = { email: string; appPassword: string };

export const parseGmailCredential = (secret: string): GmailAccount => {
  const parsed = JSON.parse(secret) as Partial<GmailAccount>;
  if (!parsed.email || !parsed.appPassword) {
    throw new Error("Gmail credential needs an email and an app password");
  }
  return {
    email: parsed.email,
    appPassword: parsed.appPassword.replace(/\s+/g, ""),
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
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: account.email, pass: account.appPassword },
  });
  const info = await transport.sendMail({
    from: mail.fromName
      ? `"${mail.fromName.replace(/"/g, "")}" <${account.email}>`
      : account.email,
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
    host: "imap.gmail.com",
    port: 993,
    secure: true,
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
