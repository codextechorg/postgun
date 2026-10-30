// Thin Mailgun HTTP API client. Shared by the Next.js app and the worker.

export type Region = "us" | "eu";

export type MailgunCredentials = {
  apiKey: string;
  domain: string;
  region: Region;
};

export type Attachment = { filename: string; data: Blob };

export type SendParams = {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Attachment[];
  headers?: Record<string, string>;
  // Batch sending: one entry per recipient, keyed by email.
  recipientVariables?: Record<string, Record<string, string>>;
  tags?: string[];
  variables?: Record<string, string>;
};

export class MailgunError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }

  // Errors that will never succeed on retry.
  get permanent() {
    return this.status >= 400 && this.status < 500 && this.status !== 429;
  }
}

export function apiBase(region: Region) {
  // MAILGUN_API_BASE points every request at a mock server in local testing.
  if (process.env.MAILGUN_API_BASE) return process.env.MAILGUN_API_BASE;
  return region === "eu" ? "https://api.eu.mailgun.net" : "https://api.mailgun.net";
}

function authHeader(apiKey: string) {
  return "Basic " + Buffer.from(`api:${apiKey}`).toString("base64");
}

async function request(creds: MailgunCredentials, path: string, init: RequestInit = {}) {
  const res = await fetch(apiBase(creds.region) + path, {
    ...init,
    headers: { Authorization: authHeader(creds.apiKey), ...init.headers },
    signal: init.signal ?? AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    const body = await res.text();
    let message = body;
    try {
      message = JSON.parse(body).message ?? body;
    } catch {}
    throw new MailgunError(`Mailgun ${res.status}: ${message}`.slice(0, 500), res.status);
  }
  return res.json();
}

// Confirms the key works for the domain in the chosen region.
export async function verifyDomain(creds: MailgunCredentials) {
  const data = await request(creds, `/v3/domains/${encodeURIComponent(creds.domain)}`);
  return data.domain as { name: string; state: string };
}

export async function sendMessage(creds: MailgunCredentials, p: SendParams) {
  const form = new FormData();
  form.append("from", p.from);
  for (const to of Array.isArray(p.to) ? p.to : [p.to]) form.append("to", to);
  form.append("subject", p.subject);
  form.append("html", p.html);
  if (p.replyTo) form.append("h:Reply-To", p.replyTo);
  for (const [name, value] of Object.entries(p.headers ?? {})) form.append(`h:${name}`, value);
  if (p.recipientVariables) form.append("recipient-variables", JSON.stringify(p.recipientVariables));
  for (const tag of p.tags ?? []) form.append("o:tag", tag);
  for (const [name, value] of Object.entries(p.variables ?? {})) form.append(`v:${name}`, value);
  for (const a of p.attachments ?? []) form.append("attachment", a.data, a.filename);

  const data = await request(creds, `/v3/${encodeURIComponent(creds.domain)}/messages`, {
    method: "POST",
    body: form,
  });
  return data.id as string;
}

export type SuppressionKind = "bounces" | "complaints" | "unsubscribes";

// Walks Mailgun's paginated suppression lists.
export async function fetchSuppressions(creds: MailgunCredentials, kind: SuppressionKind) {
  const emails: string[] = [];
  let path: string | null = `/v3/${encodeURIComponent(creds.domain)}/${kind}?limit=1000`;
  for (let page = 0; path && page < 500; page++) {
    const data: { items: { address: string }[]; paging?: { next?: string } } = await request(creds, path);
    if (!data.items?.length) break;
    emails.push(...data.items.map((i) => i.address.toLowerCase()));
    const next = data.paging?.next;
    path = next ? new URL(next).pathname + new URL(next).search : null;
  }
  return emails;
}
